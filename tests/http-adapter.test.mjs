import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { asNodeFunction, json } from "../server/http.js";
async function invoke(handler, options = {}) {
  const req = Readable.from(options.raw ? [Buffer.from(options.raw)] : []);
  Object.assign(req, {
    method: options.method || "GET",
    url: "/api/test",
    headers: {
      host: "pebble.example",
      "x-forwarded-proto": "https",
      authorization: "Bearer test",
      ...options.headers,
    },
    ...(options.body ? { body: options.body } : {}),
  });
  let payload;
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    end(v) {
      payload = v;
    },
  };
  await handler(req, res);
  return {
    status: res.statusCode,
    headers: res.headers,
    body: payload ? JSON.parse(payload.toString()) : null,
  };
}
test("Vercel parsed JSON and local streamed JSON use the same route contract", async () => {
  const handler = asNodeFunction({
    POST: async (request) =>
      json({
        body: await request.json(),
        auth: request.headers.get("authorization"),
        origin: new URL(request.url).origin,
      }),
  });
  for (const options of [
    { body: { name: "Pebble" } },
    { raw: JSON.stringify({ name: "Pebble" }) },
  ]) {
    const result = await invoke(handler, { method: "POST", ...options });
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.body, { name: "Pebble" });
    assert.equal(result.body.origin, "https://pebble.example");
    assert.equal(result.body.auth, "Bearer test");
    assert.equal(result.headers["cache-control"], "private, no-store");
  }
});
test("Node adapter rejects unsupported methods and oversized metadata before route execution", async () => {
  let called = false;
  const handler = asNodeFunction({
    POST: async () => {
      called = true;
      return json({ ok: true });
    },
  });
  assert.equal((await invoke(handler)).status, 405);
  assert.equal(
    (await invoke(handler, { method: "POST", raw: "x".repeat(170000) })).status,
    413,
  );
  assert.equal(called, false);
});
