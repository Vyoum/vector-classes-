// Teachers applying to become a partner: what the public form can do, and what the desk sees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Queue } from '../server/queue.mjs';
import { makeServer } from '../server/server.mjs';

const KEY = 'a-test-key-only-for-tests';
const start = async () => {
  const clock = { t: new Date('2027-01-20T00:00:00Z') };
  const queue = new Queue(':memory:', { now: () => clock.t });
  const server = makeServer({ queue, deskKey: KEY, tutors: [] });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', redirect: 'manual', headers: { Origin: base, ...headers }, body });
  const apply = (over = {}) => post('/api/partners', JSON.stringify({ kind: 'partner application', name: 'Dummy <b>Teacher</b>', email: 'teacher@example.com', subjects: ['Chemistry', 'Juggling', 'Maths'], base: 'Pune, India', quals: 'MSc', taught: 'Year 12 Chemistry, five years', check: 'Not yet', link: 'javascript:alert(1)', more: '', taxNumber: 'dropped', ...over }), { 'Content-Type': 'application/json' });
  const cookie = async () => (await post('/desk/login', new URLSearchParams({ key: KEY }))).headers.get('set-cookie').split(';')[0];
  return { queue, server, base, post, apply, cookie, clock };
};

test('an application is checked, and only what the form asks for is kept', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  assert.equal((await s.apply()).status, 201);
  const [p] = s.queue.partners();
  assert.equal(p.subjects, 'Chemistry, Maths'); assert.equal(p.stage, 'new'); assert.doesNotMatch(JSON.stringify(p), /dropped|Juggling/);
  assert.equal((await s.apply({ subjects: ['Juggling'] })).status, 400);
  assert.equal((await s.apply({ quals: ' ' })).status, 400);
  assert.equal(s.queue.partners().length, 1);
});
test('bots and floods are turned away', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  assert.equal((await s.apply({ website: 'https://spam.example' })).status, 201); // told it worked
  assert.equal(s.queue.partners().length, 0); // but nothing is kept
  const codes = []; for (let i = 0; i < 4; i++) codes.push((await s.apply()).status);
  assert.deepEqual(codes, [201, 201, 429, 429]);
  assert.equal(s.queue.partners().length, 2);
});
test('applications can be read only from the desk', async (t) => {
  const s = await start(); t.after(() => s.server.close()); await s.apply();
  for (const path of ['/desk/partners', '/desk/partner/1', '/api/partners']) {
    const r = await fetch(s.base + path); assert.ok([401, 404].includes(r.status)); assert.doesNotMatch(await r.text(), /teacher@example|Pune/);
  }
  assert.equal((await s.post('/desk/partner/1/forget', new URLSearchParams({ sure: 'yes' }))).status, 401);
  const Cookie = await s.cookie();
  const page = async (path) => (await fetch(s.base + path, { headers: { Cookie } })).text();
  assert.match(await page('/desk/partners'), /Pune, India/);
  const one = await page('/desk/partner/1');
  assert.match(one, /Dummy &lt;b&gt;Teacher/); assert.doesNotMatch(one, /href="javascript/); // links are shown as text
  const act = (what, body) => s.post(`/desk/partner/1/${what}`, new URLSearchParams(body), { Cookie });
  assert.equal((await act('stage', { stage: 'talking' })).status, 303);
  assert.equal((await act('stage', { stage: 'hired' })).status, 409);
  assert.equal((await act('note', { note: 'Good explanation of Le Chatelier' })).status, 303);
  assert.match(await page('/desk/partner/1'), /In conversation[\s\S]*Le Chatelier/);
  assert.equal((await act('forget', {})).status, 409);
  assert.equal((await act('forget', { sure: 'yes' })).status, 303);
  assert.equal(s.queue.partners().length, 0); assert.equal(s.queue.history('partner:1').length, 0);
});
test('old applications go, unless you’re talking or have accepted', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  const entry = { name: 'Dummy', email: 'd@example.com', subjects: ['Maths'], base: 'Perth', quals: 'BSc', taught: 'Methods', check: 'Yes' };
  const [, b, c, d] = [1, 2, 3, 4].map(() => s.queue.addPartner(entry));
  s.queue.setPartner(b, 'talking'); s.queue.setPartner(c, 'accepted'); s.queue.setPartner(d, 'declined');
  s.clock.t = new Date('2027-06-20T00:00:00Z');
  assert.deepEqual(s.queue.stalePartners(90), [1, d]); assert.deepEqual(s.queue.stalePartners(400), []);
});
