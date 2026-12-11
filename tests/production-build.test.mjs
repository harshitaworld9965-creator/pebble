import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'vite';

// Production minification previously resolved the default fetcher against a
// renamed local binding. Source-only tests with an injected fetcher missed it.
test('minified browser transport uses native fetch when no fetcher is injected', async () => {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: true, lib: {
      entry: new URL('../src/client-requests.js', import.meta.url).pathname,
      formats: ['es'],
    } },
  });
  const code = result[0].output.find(x => x.type === 'chunk').code;
  const compiled = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return Response.json({ workspace: { resumes: [] }, revision: 18 });
  };
  try {
    const client = { auth: { getSession: async () => ({
      data: { session: { access_token: 'test-token' } },
    }) } };
    const { apiFetch } = compiled.makeClientRequests(client);
    const loaded = await apiFetch('/api/workspace');
    assert.equal((await loaded.json()).revision, 18);
    const body = JSON.stringify({ revision: 18, command: { requestId: 'retry-safe' } });
    await apiFetch('/api/workspace', { method: 'POST', body });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
    assert.equal(calls[1].options.body, body);
  } finally {
    globalThis.fetch = original;
  }
});
