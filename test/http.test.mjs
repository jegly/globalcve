import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { getJson } from '../src/lib/http.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('a dropped connection is tried again', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    if (++calls < 3) throw new TypeError('fetch failed');
    return Response.json({ ok: true });
  };
  assert.deepEqual(await getJson('https://example.test'), { ok: true });
  assert.equal(calls, 3);
});

test('an error response is not tried again', async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response('', { status: 429 });
  };
  await assert.rejects(getJson('https://example.test'), { status: 429 });
  assert.equal(calls, 1);
});
