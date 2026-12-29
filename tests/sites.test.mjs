import test from 'node:test';
import assert from 'node:assert/strict';
import handler, { isOff } from '../api/sites.mjs';

const H = (o = {}) => new Headers(o);
test('a website is off when it is gone, broken, or refuses to be framed', () => {
  assert.equal(isOff(200, H()), false);
  for (const status of [404, 410, 500, 502, 503, 522]) assert.equal(isOff(status, H()), true);
  for (const status of [401, 403, 429]) assert.equal(isOff(status, H({ 'x-frame-options': 'SAMEORIGIN' })), false);   // turns away automatic visitors only
  assert.equal(isOff(503, H({ 'cf-mitigated': 'challenge' })), false);
  assert.equal(isOff(200, H({ 'x-frame-options': 'DENY' })), true);
  assert.equal(isOff(200, H({ 'content-security-policy': "default-src 'self'; frame-ancestors 'self'" })), true);
  assert.equal(isOff(200, H({ 'x-frame-options': 'DENY', 'content-security-policy': 'frame-ancestors https://www.blancanvas.id' })), false);
  assert.equal(isOff(200, H({ 'content-security-policy': 'frame-ancestors *' })), false);
});

test('only the portfolio\'s own addresses are looked at, and a hiccup is tried again', async () => {
  const real = globalThis.fetch, asked = [];
  let hiccup = true;
  globalThis.fetch = async (url) => {
    asked.push(url);
    if (hiccup) { hiccup = false; throw new Error('once'); }
    return new Response('', { status: 200 });
  };
  const call = async (method, url) => { const out = {}; await handler({ method, url }, { writeHead: (status, headers) => Object.assign(out, { status, headers }), end: (body) => { out.body = body; } }); return out; };
  try {
    const res = await call('GET', '/api/sites?url=https://evil.example/');
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(res.body), { off: [] });
    assert.ok(asked.every((u) => /^https:\/\//.test(u) && !u.includes('evil')));
    assert.equal((await call('POST', '/api/sites')).status, 405);
  } finally { globalThis.fetch = real; }
});
