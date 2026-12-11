import test from 'node:test';
import assert from 'node:assert/strict';
import { makeClientRequests } from '../src/client-requests.js';
const never = () => new Promise(() => {});
const session = (token = 'token') => ({ data: { session: { access_token: token, user: { id: 'owner' } } } });
const client = () => ({ auth: { getSession: async () => session() } });
const limits = { authTimeout: 15, requestTimeout: 15, uploadTimeout: 15 };

test('stalled auth exits with a retryable draft message before calling the API', async () => {
  const c = { auth: { getSession: never } };
  let calls = 0;
  const { apiFetch } = makeClientRequests(c, () => { calls++; }, limits);
  await assert.rejects(apiFetch('/api/workspace'), /draft is still here/);
  assert.equal(calls, 0);
});

test('a connection stalled before headers is aborted instead of saving forever', async () => {
  let signal;
  const { apiFetch } = makeClientRequests(client(), (_, options) => { signal = options.signal; return never(); }, limits);
  await assert.rejects(apiFetch('/api/workspace', { method: 'POST' }), /connection took too long/);
  assert.equal(signal.aborted, true);
});

test('a response stalled after headers also times out', async () => {
  const { apiFetch } = makeClientRequests(client(), async () => ({ arrayBuffer: never }), limits);
  await assert.rejects(apiFetch('/api/workspace'), /connection took too long/);
});

test('an expired token is refreshed once and the identical save is retried', async () => {
  const c = client();
  c.auth.refreshSession = async () => session('fresh');
  const calls = [];
  const { apiFetch } = makeClientRequests(c, async (_, options) => {
    calls.push(options);
    return Response.json(calls.length === 1 ? { error: 'expired' } : { revision: 2 }, { status: calls.length === 1 ? 401 : 200 });
  });
  const body = JSON.stringify({ command: { requestId: 'same-id' } });
  const response = await apiFetch('/api/workspace', { method: 'POST', body });
  assert.equal((await response.json()).revision, 2);
  assert.deepEqual(calls.map(x => x.body), [body, body]);
  assert.deepEqual(calls.map(x => x.headers.Authorization), ['Bearer token', 'Bearer fresh']);
});

test('stalled file upload retains its request ID and retry tolerates an existing object', async () => {
  const c = client();
  let calls = 0;
  const paths = [];
  c.storage = { from: () => ({ upload: (path) => {
    paths.push(path);
    return ++calls === 1 ? never() : Promise.resolve({ error: { statusCode: '409' } });
  } }) };
  const { uploadFile } = makeClientRequests(c, undefined, limits);
  const pending = { command: { type: 'version.add', requestId: 'stable-id' } };
  const file = { name: 'resume.pdf', size: 123 };
  await assert.rejects(uploadFile(file, pending), /draft is still here/);
  assert.equal(pending.upload, undefined);
  const uploaded = await uploadFile(file, pending);
  assert.equal(uploaded.path, 'owner/stable-id.pdf');
  assert.deepEqual(paths, ['owner/stable-id.pdf', 'owner/stable-id.pdf']);
  await uploadFile(file, pending);
  assert.equal(calls, 2);
});
