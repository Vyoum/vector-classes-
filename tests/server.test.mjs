// The server from the outside: what the public form and a stranger can and can't do.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Queue } from '../server/queue.mjs';
import { makeServer } from '../server/server.mjs';

const KEY = 'a-test-key-only-for-tests';
const start = async (opt = {}) => {
  const queue = new Queue();
  const server = makeServer({ queue, deskKey: KEY, tutors: [{ id: 'rateesh', name: 'Rateesh' }], ...opt });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', redirect: 'manual', headers: { Origin: base, ...headers }, body: typeof body === 'string' ? body : new URLSearchParams(body) });
  const enquire = (over = {}, raw) => post('/api/requests', raw ?? JSON.stringify({ kind: 'demo request', who: 'Parent or guardian', name: 'Dummy <script>alert(1)</script>', email: 'dummy@example.com', course: 'VCE Physics', year: 'Year 12', tutor: 'rateesh', place: 'QLD', timeZone: 'Australia/Brisbane', times: ['Sunday'], topic: '<img src=x onerror=1>', extra: 'dropped', ...over }), { 'Content-Type': 'application/json' });
  const login = async () => (await post('/desk/login', { key: KEY })).headers.get('set-cookie').split(';')[0];
  return { queue, server, base, post, enquire, login };
};

test('the form’s entries are checked again and stored', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  assert.equal((await s.enquire()).status, 201);
  assert.equal((await s.enquire({ email: 'nope' })).status, 400);
  assert.equal((await s.enquire({ timeZone: 'Mars/Base' })).status, 400);
  assert.equal((await s.enquire({}, '{oops')).status, 400);
  assert.equal((await s.post('/api/requests', 'x', { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal(s.queue.all('SELECT * FROM requests').length, 1);
});
test('repeat requests are limited, and huge ones dropped', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  const codes = []; for (let i = 0; i < 8; i++) codes.push((await s.enquire()).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 201, 429, 429]);
  const big = await start(); t.after(() => big.server.close());
  const r = await big.enquire({ topic: 'x'.repeat(50_000) }).then((x) => x.status, () => 'dropped');
  assert.ok(r === 400 || r === 'dropped'); assert.equal(big.queue.all('SELECT * FROM requests').length, 0);
});
test('open slots are public, family details are not', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  await s.enquire(); s.queue.addSlot('rateesh', new Date(Date.now() + 864e5).toISOString());
  const slots = await (await fetch(`${s.base}/api/slots`)).json();
  assert.deepEqual(Object.keys(slots[0]), ['tutor', 'starts', 'minutes']);
  for (const p of ['/desk', '/desk/request/1', '/desk/groups', '/desk/results']) {
    const r = await fetch(s.base + p); assert.equal(r.status, 401); assert.doesNotMatch(await r.text(), /Dummy|example\.com/);
  }
  assert.equal((await s.post('/desk/request/1/forget', { sure: 'yes' })).status, 401);
  assert.equal(s.queue.all('SELECT * FROM requests').length, 1);
});
test('the desk needs its key, on its own site, with limited tries', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  assert.equal((await s.post('/desk/login', { key: KEY }, { Origin: 'https://elsewhere.example' })).status, 403);
  const c = await s.login();
  assert.equal((await s.post('/desk/slots', {}, { Cookie: c, Origin: 'https://elsewhere.example' })).status, 403);
  const page = await fetch(`${s.base}/desk`, { headers: { Cookie: c } });
  assert.equal(page.status, 200); assert.match(page.headers.get('content-security-policy'), /script-src 'none'/); assert.equal(page.headers.get('cache-control'), 'no-store');
  await s.post('/desk/logout', {}, { Cookie: c });
  assert.equal((await fetch(`${s.base}/desk`, { headers: { Cookie: c } })).status, 401);
  const codes = []; for (let i = 0; i < 9; i++) codes.push((await s.post('/desk/login', { key: 'wrong' })).status);
  assert.equal(codes[0], 401); assert.equal(codes.at(-1), 429);
  assert.throws(() => makeServer({ queue: s.queue, deskKey: 'short' }), /16/);
  const off = await start({ deskKey: '' }); t.after(() => off.server.close()); assert.equal((await fetch(`${off.base}/desk`)).status, 503);
});
test('what a family types is shown as text, never run', async (t) => {
  const s = await start(); t.after(() => s.server.close()); await s.enquire();
  const text = await (await fetch(`${s.base}/desk/request/1`, { headers: { Cookie: await s.login() } })).text();
  assert.doesNotMatch(text, /<script>alert|<img src=x/); assert.match(text, /&lt;script&gt;/);
});
test('files outside the website can’t be read', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  const { port } = s.server.address();
  for (const path of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/server/server.mjs', '/%zz']) {
    const { code, body } = await new Promise((ok) => http.get({ port, host: '127.0.0.1', path }, (r) => { let d = ''; r.on('data', (c) => { d += c; }).on('end', () => ok({ code: r.statusCode, body: d })); }));
    assert.ok([400, 404].includes(code), `${path} ${code}`); assert.doesNotMatch(body, /"engines"|createServer/);
  }
});
