import { boundedFetch } from "../lib/network.js";
import { createClient } from "@supabase/supabase-js";
import { emptyWorkspace, migrateWorkspace, mutate } from "../lib/domain.js";
export const TABLE = "pebble_workspaces",
  BUCKET = "pebble-files";
export const allFiles = (s) => [
  ...s.resumes.flatMap((x) => x.versions),
  ...s.projects.flatMap((x) => x.screenshots || []),
  ...s.opportunities.flatMap((x) => x.attachments || []),
];
const dbError = (error) => {
  const setup = ["42P01", "42501", "PGRST205"].includes(error?.code);
  return Object.assign(
    Error(
      setup
        ? "Pebble’s Supabase setup is not complete. Run supabase/setup.sql in your project SQL Editor."
        : "Could not reach your saved workspace. Please try again.",
    ),
    { status: 503 },
  );
};
export function makeServices(clientFactory = createClient) {
  async function identity(request) {
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer "))
      throw Object.assign(Error("Sign in to open your private workspace."), {
        status: 401,
      });
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      if (origin && origin !== new URL(request.url).origin)
        throw Object.assign(Error("Request origin is not allowed."), {
          status: 403,
        });
    }
    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
      key =
        process.env.SUPABASE_PUBLISHABLE_KEY ||
        process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key || url.includes("YOUR_PROJECT"))
      throw Object.assign(
        Error(
          "Add the two Supabase values from .env.example, then restart or redeploy Pebble.",
        ),
        { status: 503 },
      );
    const client = clientFactory(url, key, {
      global: { headers: { Authorization: authorization }, fetch: boundedFetch((...args) => fetch(...args), 12000) },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await client.auth.getUser(authorization.slice(7));
    if (error || !data?.user)
      throw Object.assign(
        Error("Your session has expired. Please sign in again."),
        { status: 401 },
      );
    return { userId: data.user.id, client, email: data.user.email };
  }
  async function load(user) {
    let { data, error } = await user.client
      .from(TABLE)
      .select("data,revision")
      .eq("owner_id", user.userId)
      .maybeSingle();
    if (error) throw dbError(error);
    if (!data) {
      const inserted = await user.client
        .from(TABLE)
        .upsert(
          { owner_id: user.userId, data: emptyWorkspace(), revision: 0 },
          { onConflict: "owner_id", ignoreDuplicates: true },
        );
      if (inserted.error) throw dbError(inserted.error);
      ({ data, error } = await user.client
        .from(TABLE)
        .select("data,revision")
        .eq("owner_id", user.userId)
        .single());
      if (error) throw dbError(error);
    }
    return { workspace: migrateWorkspace(data.data), revision: Number(data.revision) };
  }
  async function present(user, current) {
    const files = allFiles(current.workspace).filter((f) =>
      f.file?.startsWith(user.userId + "/"),
    );
    const signedFiles = {};
    if (files.length) {
      const paths = [...new Set(files.map((f) => f.file))];
      const { data, error } = await user.client.storage
        .from(BUCKET)
        .createSignedUrls(paths, 600);
      if (!error) {
        const urls = new Map(
          data
            .filter((x) => !x.error && x.signedUrl)
            .map((x) => [x.path, x.signedUrl]),
        );
        for (const file of files) {
          const view = urls.get(file.file);
          if (view) {
            const download = new URL(view);
            download.searchParams.set("download", file.name);
            signedFiles[file.id] = { view, download: download.toString() };
          }
        }
      }
    }
    return { ...current, signedFiles };
  }
  async function save(user, revision, command, current, attempt = 0) {
    current ??= await load(user);
    if (current.workspace.recentRequests.includes(command.requestId) ||
        (command.type.startsWith("counter.") && Object.hasOwn(current.workspace.counterRequests || {}, command.requestId)))
      return current;
    const counter = ["counter.adjust", "counter.set"].includes(command.type);
    if (counter) revision = current.revision;
    if (!Number.isSafeInteger(revision) || current.revision !== revision)
      throw Object.assign(
        Error(
          "This workspace changed on another device. Your draft is safe. Load the latest changes, then save again.",
        ),
        { status: 409, current },
      );
    const workspace = mutate(current.workspace, command);
    if (Buffer.byteLength(JSON.stringify(workspace)) > 3000000)
      throw Object.assign(
        Error("Workspace is too large to save this change."),
        { status: 413 },
      );
    const { data, error } = await user.client
      .from(TABLE)
      .update({
        data: workspace,
        revision: revision + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("owner_id", user.userId)
      .eq("revision", revision)
      .select("revision")
      .maybeSingle();
    if (error) throw dbError(error);
    if (!data) {
      const latest = await load(user);
      if (counter && attempt < 8) return save(user, latest.revision, command, latest, attempt + 1);
      if (latest.workspace.recentRequests.includes(command.requestId))
        return latest;
      throw Object.assign(
        Error(
          "Another device saved while you were editing. Load the latest changes and try again.",
        ),
        { status: 409, current: latest },
      );
    }
    const after = new Set(allFiles(workspace).map((f) => f.file));
    const obsolete = allFiles(current.workspace)
      .filter((f) => !after.has(f.file) && f.file.startsWith(user.userId + "/"))
      .map((f) => f.file);
    if (obsolete.length)
      await user.client.storage
        .from(BUCKET)
        .remove(obsolete)
        .catch(() => {});
    return { workspace, revision: revision + 1 };
  }
  return { identity, load, present, save };
}
export const services = makeServices();
