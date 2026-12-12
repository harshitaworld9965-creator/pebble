import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { makeServices } from "../server/services.js";
import { makeRoutes } from "../server/routes.js";
const A = "11111111-1111-4111-8111-111111111111",
  B = "22222222-2222-4222-8222-222222222222";
const json = (value, status = 200) => Response.json(value, { status });
function harness() {
  const rows = new Map(),
    objects = new Map();
  process.env.VITE_SUPABASE_URL = "https://pebble-tests.supabase.co";
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
  const storage = { signingUnavailable: false, signingCalls: 0 };
  const fetch = async (url, options = {}) => {
    const request = new Request(url, options),
      u = new URL(request.url),
      token = request.headers.get("authorization")?.replace("Bearer ", ""),
      owner = token === "token-a" ? A : token === "token-b" ? B : null;
    if (u.pathname === "/auth/v1/user")
      return owner
        ? json({
            id: owner,
            email: "test@example.test",
            role: "authenticated",
            app_metadata: {},
            user_metadata: {},
          })
        : json({ message: "Invalid JWT" }, 401);
    if (!owner) return json({ message: "Not authenticated" }, 401);
    if (u.pathname === "/rest/v1/pebble_workspaces") {
      if (request.method === "POST") {
        const body = await request.json();
        if (body.owner_id !== owner)
          return json({ message: "RLS violation" }, 403);
        if (!rows.has(owner)) rows.set(owner, structuredClone(body));
        return json([]);
      }
      const selected = u.searchParams.get("owner_id")?.replace("eq.", "");
      if (selected !== owner) return json([]);
      if (request.method === "GET") {
        const row = rows.get(owner);
        return json(
          request.headers.get("accept")?.includes("vnd.pgrst.object")
            ? row
              ? structuredClone(row)
              : null
            : row
              ? [structuredClone(row)]
              : [],
        );
      }
      if (request.method === "PATCH") {
        const revision = Number(
          u.searchParams.get("revision").replace("eq.", ""),
        );
        const body = await request.json();
        const row = rows.get(owner);
        if (!row || row.revision !== revision)
          return json(
            request.headers.get("accept")?.includes("vnd.pgrst.object")
              ? null
              : [],
          );
        rows.set(owner, { ...row, ...body });
        return json(
          request.headers.get("accept")?.includes("vnd.pgrst.object")
            ? { revision: body.revision }
            : [{ revision: body.revision }],
        );
      }
    }
    const prefix = "/storage/v1/object/";
    if (u.pathname.startsWith(prefix + "sign/pebble-files")) {
      storage.signingCalls++;
      if (storage.signingUnavailable) throw Error("Storage signing unavailable");
      const body = await request.json();
      return json(
        body.paths.map((path) => ({
          path,
          error:
            path.startsWith(owner + "/") && objects.has(path)
              ? null
              : "Not found",
          signedURL:
            path.startsWith(owner + "/") && objects.has(path)
              ? "/object/sign/pebble-files/" + path + "?token=test-signed"
              : null,
        })),
      );
    }
    if (u.pathname.startsWith(prefix + "pebble-files/")) {
      const path = decodeURIComponent(
        u.pathname.slice((prefix + "pebble-files/").length),
      );
      if (!path.startsWith(owner + "/") || !objects.has(path))
        return json({ message: "Not found" }, 404);
      return new Response(objects.get(path), {
        headers: { "content-type": "application/pdf" },
      });
    }
    if (u.pathname === prefix + "pebble-files" && request.method === "DELETE") {
      const body = await request.json();
      for (const path of body.prefixes)
        if (path.startsWith(owner + "/")) objects.delete(path);
      return json([]);
    }
    throw Error(
      "Unexpected Supabase request: " + request.method + " " + u.pathname,
    );
  };
  const services = makeServices((url, key, options) =>
    createClient(url, key, {
      ...options,
      global: { ...options.global, fetch },
    }),
  );
  const routes = makeRoutes(services);
  const call = async (
    kind,
    method,
    token = "token-a",
    body,
    origin = "https://pebble.example",
  ) => {
    const request = new Request("https://pebble.example/api/" + kind, {
      method,
      headers: {
        ...(token ? { authorization: "Bearer " + token } : {}),
        "content-type": "application/json",
        origin,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const response = await routes[kind][method](request);
    return { status: response.status, ...(await response.json()) };
  };
  return { call, objects, rows, storage };
}
const command = (type, id, data) => ({
  type,
  id,
  data,
  requestId: crypto.randomUUID(),
});
test("Supabase getUser authenticates every request; ChatGPT headers are not an auth bypass", async () => {
  const h = harness();
  assert.equal((await h.call("workspace", "GET", null)).status, 401);
  assert.equal((await h.call("workspace", "GET", "invalid")).status, 401);
  assert.equal((await h.call("workspace", "GET")).status, 200);
});
test("PostgREST persistence is owner scoped and CAS rejects competing stale edits", async () => {
  const h = harness();
  const first = await h.call("workspace", "GET");
  const c = command("project.save", "p", { name: "My project" });
  const saved = await h.call("workspace", "POST", "token-a", {
    revision: first.revision,
    command: c,
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.workspace.projects[0].name, "My project");
  assert.equal(
    (await h.call("workspace", "GET", "token-b")).workspace.projects.length,
    0,
  );
  const results = await Promise.all([
    h.call("workspace", "POST", "token-a", {
      revision: saved.revision,
      command: command("role.save", "r1", { name: "A" }),
    }),
    h.call("workspace", "POST", "token-a", {
      revision: saved.revision,
      command: command("role.save", "r2", { name: "B" }),
    }),
  ]);
  assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
});
test("retry after successful but lost response creates only one history entry", async () => {
  const h = harness();
  const initial = await h.call("workspace", "GET");
  const c = command("opportunity.save", "o", {
    title: "Role",
    company: "Company",
    status: "Applied",
  });
  const body = { revision: initial.revision, command: c };
  const one = await h.call("workspace", "POST", "token-a", body),
    two = await h.call("workspace", "POST", "token-a", body);
  assert.equal(one.revision, two.revision);
  assert.equal(two.workspace.opportunities[0].history.length, 1);
});
test("uploaded files are validated, linked immutably and signed only for their owner", async () => {
  const h = harness();
  let current = await h.call("workspace", "GET");
  const c = {
    ...command("version.add", "v1", { name: "My résumé" }),
    familyId: "resume",
  };
  const path = A + "/" + c.requestId + ".pdf",
    bytes = new TextEncoder().encode("%PDF-1.4\nvalid test fixture");
  h.objects.set(path, bytes);
  current = await h.call("files", "POST", "token-a", {
    revision: current.revision,
    command: c,
    file: { path, name: "resume.pdf", size: bytes.length },
  });
  assert.equal(current.status, 200, JSON.stringify(current));
  assert.equal(current.workspace.resumes[0].versions[0].id, "v1");
  assert.equal(current.signedFiles, undefined);
  const links = await h.call("workspace", "GET");
  assert.ok(links.signedFiles.v1.view.includes("/storage/v1/object/sign/"));
  assert.ok(links.signedFiles.v1.download.includes("download=resume.pdf"));
  // Storage URL outages must not delay or turn a committed metadata save into an error.
  const calls = h.storage.signingCalls;
  h.storage.signingUnavailable = true;
  const edited = await h.call("workspace", "POST", "token-a", {
    revision: current.revision,
    command: command("resume.save", "resume", { name: "Edited résumé", notes: "Updated description" }),
  });
  assert.equal(edited.status, 200, JSON.stringify(edited));
  assert.equal(edited.workspace.resumes[0].notes, "Updated description");
  assert.equal(h.storage.signingCalls, calls);
  const duplicate = await h.call("files", "POST", "token-a", {
    revision: 0,
    command: c,
    file: { path, name: "resume.pdf", size: bytes.length },
  });
  assert.equal(duplicate.workspace.resumes[0].versions.length, 1);
  const other = await h.call("workspace", "GET", "token-b");
  assert.deepEqual(other.signedFiles, {});
  const forged = {
    ...command("version.add", "bad", { name: "Bad" }),
    familyId: "bad",
  };
  const wrongOwner = await h.call("files", "POST", "token-b", {
    revision: other.revision,
    command: forged,
    file: { path, name: "resume.pdf", size: bytes.length },
  });
  assert.equal(wrongOwner.status, 400);
});
test("invalid file signature and forged trusted-file command are rejected", async () => {
  const h = harness();
  const current = await h.call("workspace", "GET");
  const c = {
    ...command("version.add", "v", { name: "Invalid" }),
    familyId: "r",
  };
  const path = A + "/" + c.requestId + ".pdf",
    bytes = new TextEncoder().encode("not a PDF");
  h.objects.set(path, bytes);
  assert.equal(
    (
      await h.call("files", "POST", "token-a", {
        revision: current.revision,
        command: c,
        file: { path, name: "file.pdf", size: bytes.length },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await h.call("workspace", "POST", "token-a", {
        revision: current.revision,
        command: { ...c, trustedFile: path },
      })
    ).status,
    400,
  );
});
test("cross-origin writes rejected and ordinary API refuses file finalization commands", async () => {
  const h = harness();
  const current = await h.call("workspace", "GET");
  const body = {
    revision: current.revision,
    command: command("role.save", "r", { name: "Role" }),
  };
  assert.equal(
    (
      await h.call(
        "workspace",
        "POST",
        "token-a",
        body,
        "https://other.example",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await h.call("workspace", "POST", "token-a", {
        ...body,
        command: command("version.add", "v", { name: "Bad" }),
      })
    ).status,
    400,
  );
});

test("simultaneous counter increments merge atomically and a lost reply retry counts once", async () => {
  const h = harness();
  const initial = await h.call("workspace", "GET");
  const date = "2026-12-01";
  const commands = [1, 5, 10].map(delta => command("counter.adjust", undefined, { date, delta }));
  const results = await Promise.all(commands.map(c => h.call("workspace", "POST", "token-a", { revision: initial.revision, command: c })));
  assert.deepEqual(results.map(r => r.status), [200, 200, 200]);
  assert.equal((await h.call("workspace", "GET")).workspace.dailyApplications[date], 16);
  const retried = await h.call("workspace", "POST", "token-a", { revision: initial.revision, command: commands[0] });
  assert.equal(retried.workspace.dailyApplications[date], 16);
  assert.equal((await h.call("workspace", "GET", "token-b")).workspace.dailyApplications[date], undefined);
});

test("manual counter edits merge unrelated work and reject concurrent changes to the same day", async () => {
  const h = harness();
  let s = await h.call("workspace", "GET");
  const date = "2026-12-01";
  const unrelated = await h.call("workspace", "POST", "token-a", { revision: s.revision, command: command("role.save", "r", { name: "Data" }) });
  const edited = await h.call("workspace", "POST", "token-a", { revision: s.revision, command: command("counter.set", undefined, { date, expectedCount: 0, count: 25 }) });
  assert.equal(edited.status, 200);
  assert.equal(edited.workspace.roles[0].name, unrelated.workspace.roles[0].name);
  const results = await Promise.all([30, 40].map(count => h.call("workspace", "POST", "token-a", { revision: edited.revision, command: command("counter.set", undefined, { date, expectedCount: 25, count }) })));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const final = await h.call("workspace", "GET");
  assert.ok([30, 40].includes(final.workspace.dailyApplications[date]));
});
