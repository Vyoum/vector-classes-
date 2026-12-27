// The calendar and the two dashboards: the rules, and who can see and change what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, boards, yearsOf } from '../courses.mjs';
import { Classroom, databaseStore, memoryStore, readTest, safeLink } from '../server/classroom.mjs';
import { Queue, Refused } from '../server/queue.mjs';
import { makeServer } from '../server/server.mjs';
import { wall } from '../server/time.mjs';

const refused = (work, pattern) => assert.throws(work, (e) => e instanceof Refused && pattern.test(e.message));
const tutors = [{ id: 'one', name: 'Teacher One', subjects: ['physics', 'maths'] }, { id: 'two', name: 'Teacher Two', subjects: ['chemistry', 'maths'] }];
const setup = () => {
  const clock = { t: new Date('2027-03-01T00:00:00Z') };
  const q = new Queue(':memory:', { now: () => clock.t, tutors });
  let n = 0;
  const family = (over = {}) => q.addRequest({ kind: 'demo request', who: 'Parent or guardian', name: `Dummy Parent ${++n}`, email: `dummy${n}@example.com`, course: 'CBSE Physics', year: 'Class 12', tutor: 'any', place: 'IN', timeZone: 'Asia/Kolkata', times: ['Sunday'], ...over });
  const lesson = (student, starts, over = {}) => q.addEvent({ kind: 'lesson', tutor: 'one', student, starts, minutes: 50, zone: 'Asia/Kolkata', ...over }, { agreed: true });
  return { clock, q, family, lesson, room: new Classroom(databaseStore(q.db), q, () => clock.t) };
};

test('each course is taken only by its own classes', () => {
  assert.deepEqual(yearsOf('ICSE Physics'), ['Class 9', 'Class 10']); assert.deepEqual(yearsOf('ISC Chemistry'), ['Class 11', 'Class 12']);
  assert.deepEqual(yearsOf('GCSE Mathematics'), ['Year 10', 'Year 11']); assert.deepEqual(yearsOf('A level Physics'), ['Year 12', 'Year 13']);
  for (const c of COURSES) assert.ok(yearsOf(c).length, c);
  assert.equal(boards.flatMap((b) => b.courses).length + 1, COURSES.length);
  const { family } = setup();
  assert.ok(family({ course: 'ICSE Physics', year: 'Class 9' }));
  refused(() => family({ course: 'ICSE Physics', year: 'Class 12' }), /class that takes that course/);
});
test('questions on the board pages', () => {
  assert.ok(Math.abs(1 / (1 / 6 + 1 / 12) - 4) < 1e-12); assert.equal(12 / 6 + 12 / 12, 3); assert.equal(12 / 0.25, 48);
  assert.ok(Math.abs((6.5 / 65) * 22.4 - 2.24) < 1e-12);
  for (const x of [7, -2]) assert.equal(x * x - 5 * x, 14);
  assert.notEqual(19 * 19 - 5 * 19, 14);
});
test('weekly lessons stay at the same time on the student’s clock', () => {
  const { q, family } = setup();
  const s = family({ course: 'GCSE Physics', year: 'Year 11', place: 'UK', timeZone: 'Europe/London' });
  q.addEvent({ kind: 'lesson', tutor: 'one', student: s, starts: '2027-03-22T17:00:00.000Z', minutes: 50, weeks: 3, zone: 'Asia/Kolkata' }, { agreed: true });
  const all = q.entries(); // the UK's clocks go forward on 28 March 2027
  assert.deepEqual(all.map((e) => wall(new Date(e.starts), 'Europe/London').slice(11)), ['17:00', '17:00', '17:00']);
  assert.deepEqual(all.map((e) => wall(new Date(e.starts), 'Asia/Kolkata').slice(11)), ['22:30', '21:30', '21:30']);
});
test('the calendar never double-books a teacher or a student', () => {
  const { q, family, lesson } = setup(); const a = family(); const b = family({ course: 'CBSE Mathematics' });
  const id = lesson(a, '2027-03-02T11:00:00.000Z', { weeks: 4 });
  refused(() => lesson(b, '2027-03-09T11:30:00.000Z'), /overlaps something already on the calendar/);
  refused(() => lesson(b, '2027-03-09T11:30:00.000Z', { weeks: 2 }), /on the calendar on 2027-03-09/);
  refused(() => q.addSlot('one', '2027-03-16T11:20:00.000Z'), /overlaps/);
  refused(() => lesson(b, '2027-03-15T11:00:00.000Z', { weeks: 2, tutor: 'two' }) && lesson(b, '2027-03-15T11:30:00.000Z'), /already has something/);
  refused(() => q.addEvent({ kind: 'lesson', tutor: 'two', student: a, starts: '2027-03-03T11:00:00.000Z', minutes: 50 }, { agreed: true }), /doesn’t take this subject/);
  refused(() => q.addEvent({ kind: 'lesson', tutor: 'one', student: a, starts: '2027-03-03T11:00:00.000Z', minutes: 50 }), /agree/);
  refused(() => q.moveEvent(id, '2027-03-09T11:00:00.000Z', { agreed: true }), /overlaps/);
  q.moveEvent(id, '2027-03-02T11:20:00.000Z', { agreed: true }); // over its own old time is fine
  assert.equal(q.doubleBookings(), 0);
  assert.equal(q.cancelEvent(id + 1, { later: true, told: true }), 3);
  assert.deepEqual(q.entries().filter((e) => e.people.includes(a)).map((e) => e.state), ['planned', 'cancelled', 'cancelled', 'cancelled']);
  assert.ok(lesson(b, '2027-03-09T11:30:00.000Z', { tutor: 'one' })); // the freed time can be used
});
test('closing or deleting a family clears what’s theirs', () => {
  const { q, family, lesson, room } = setup(); const a = family(); lesson(a, '2027-03-02T11:00:00.000Z');
  room.setHomework('one', [a], { title: 'T', body: 'B', due: '2027-03-05' }); q.setStudentKey(a, 'hash');
  q.close(a, 'family declined'); assert.equal(q.entries()[0].state, 'cancelled'); assert.equal(q.studentWith('hash'), null);
  q.forget(a);
  for (const t of ['events', 'records', 'families']) assert.equal(q.get(`SELECT COUNT(*) n FROM ${t}`).n, 0, t);
});
for (const [where, make] of [['database', (q) => databaseStore(q.db)], ['memory', () => memoryStore()]]) {
  test(`homework, tests and questions, kept in the ${where}`, () => {
    const { clock, q, family, lesson } = setup(); const room = new Classroom(make(q), q, () => clock.t);
    const a = family(); const b = family(); lesson(a, '2027-03-02T11:00:00.000Z');
    refused(() => room.setHomework('one', [b], { title: 'T', body: 'B', due: '2027-03-05' }), /isn’t on your calendar/);
    const [h] = room.setHomework('one', [a], { title: 'T', body: 'B', due: '2027-03-05' });
    refused(() => room.mark('one', h, { mark: 3, outOf: 5 }), /haven’t handed/);
    refused(() => room.handIn(b, h, 'x'), /isn’t here/); refused(() => room.handIn(a, h, ' '), /Write your answer/);
    room.handIn(a, h, 'my working'); refused(() => room.mark('two', h, { mark: 3, outOf: 5 }), /isn’t here/);
    refused(() => room.mark('one', h, { mark: 6, outOf: 5 }), /Check the mark/);
    room.mark('one', h, { mark: 3.5, outOf: 5, feedback: 'ok' }); refused(() => room.handIn(a, h, 'again'), /has been marked/);
    room.mark('one', h, { mark: '', feedback: 'words only' }); assert.ok(room.own(h, 'homework', {}).mark == null);
    const t = room.writeTest('one', { title: 'Quick', typed: 'One?\n- a\n* b\n\nTwo?\n* c\n- d\n? because' });
    room.giveTest('one', t, [a], '2027-03-06'); refused(() => room.giveTest('one', t, [a], '2027-03-06'), /already has/);
    const [s] = room.of('sitting', { student: a }); refused(() => room.sit(a, s.id, [1, -1]), /every question/);
    room.sit(a, s.id, [1, 1]); assert.equal(room.own(s.id, 'sitting', {}).score, 1); refused(() => room.sit(a, s.id, [1, 0]), /already done/);
    refused(() => room.ask(a, 'two', 'hi'), /one of your teachers/); const ask = room.ask(a, 'one', 'why?');
    refused(() => room.answer('two', ask, 'x'), /isn’t here/); room.answer('one', ask, 'because');
    refused(() => room.attend('one', 'event-1', a, 'here'), /hasn’t started/); clock.t = new Date('2027-03-02T11:05:00Z');
    room.attend('one', 'event-1', a, 'missed'); room.attend('one', 'event-1', a, 'here'); refused(() => room.attend('two', 'event-1', a, 'here'), /isn’t on your calendar/);
    room.share('one', a, { title: 'mine', url: 'https://example.com/a', what: 'Notes' }); room.share('one', null, { title: 'all', url: 'https://example.com/b', what: 'Notes' }); room.share('two', null, { title: 'other', url: 'https://example.com/c', what: 'Notes' });
    assert.deepEqual(room.library(a).map((r) => r.title), ['all', 'mine']); assert.deepEqual(room.library(b), []);
    assert.deepEqual(room.progress(a), { roll: ['here'], attended: 1, lessons: 1, attendance: 100, handed: 1, set: 1, tests: 1, average: 50 });
  });
}
test('a typed test is read carefully, and links must be https', () => {
  assert.deepEqual(readTest('What?\nMore\n- x\n* y\n? why'), [{ ask: 'What?\nMore', options: ['x', 'y'], right: 1, why: 'why' }]);
  refused(() => readTest('What?\n- x\n- y'), /star in front/); refused(() => readTest('What?\n* x\n* y'), /two answers/); refused(() => readTest('What?\n* x'), /between 2 and 6/); refused(() => readTest(''), /between 1 and 30/); refused(() => readTest('* x\n- y'), /needs its question/);
  for (const bad of ['javascript:alert(1)', 'http://example.com', 'https://a:b@example.com', 'example.com', '']) refused(() => safeLink(bad), /https/);
});

const start = async () => {
  const s = setup(); const server = makeServer({ queue: s.q, deskKey: 'a-test-key-only-for-tests', tutors });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body, Cookie = '') => fetch(base + path, { method: 'POST', redirect: 'manual', headers: { Origin: base, Cookie }, body: new URLSearchParams(body) });
  const read = async (path, Cookie = '') => { const r = await fetch(base + path, { headers: { Cookie } }); return { status: r.status, text: await r.text() }; };
  const login = async (area, key) => (await post(`/${area}/login`, { key })).headers.get('set-cookie')?.split(';')[0];
  return { ...s, server, base, post, read, login };
};
test('each person opens only their own dashboard', async (t) => {
  const s = await start(); t.after(() => s.server.close());
  const a = s.family({ name: 'Dummy <b>Parent</b>' }); const b = s.family({ course: 'CBSE Chemistry' });
  s.lesson(a, '2027-03-02T11:00:00.000Z'); s.lesson(b, '2027-03-03T11:00:00.000Z', { tutor: 'two' }); s.q.setStudent(a, 'Asha<i>');
  const desk = await s.login('desk', 'a-test-key-only-for-tests');
  const make = async (path, body) => (await (await s.post(path, body, desk)).text()).match(/<b>((?:[a-f0-9]{8}-){3}[a-f0-9]{8})<\/b>/)[1];
  const one = await s.login('teacher', await make('/desk/calendar/key', { who: 'one', back: 'tutor=one' }));
  const famKey = await make(`/desk/request/${a}/key`, {}); const fam = await s.login('student', famKey);
  assert.ok(one && fam);
  for (const path of ['/teacher', '/teacher/calendar', '/teacher/students', '/student', '/student/homework', '/desk/calendar']) for (const cookie of ['', path.startsWith('/teacher') ? fam.replace('student=', 'teacher=') : one.replace('teacher=', path.startsWith('/student') ? 'student=' : 'desk=')]) assert.equal((await s.read(path, cookie)).status, 401, path);
  const cal = (await s.read('/teacher/calendar?day=2027-03-02', one)).text;
  assert.match(cal, /Asha&lt;i&gt;/); assert.doesNotMatch(cal, /dummy\d@example|Dummy Parent 2/);
  assert.equal((await s.read(`/teacher/students/${b}`, one)).status, 404);
  assert.equal((await s.post('/teacher/calendar/add', { kind: 'lesson', student: b, starts: '2027-03-04T17:00', minutes: 50, weeks: 1, agreed: 'yes', back: '' }, one)).status, 409);
  assert.equal((await s.post('/teacher/calendar/cancel', { id: 2, told: 'yes', back: '' }, one)).status, 409); assert.equal(s.q.entries()[1].state, 'planned');
  const added = await s.post('/teacher/calendar/add', { kind: 'lesson', student: a, starts: '2027-03-04T17:00', minutes: 50, weeks: 1, agreed: 'yes', back: 'view=month&evil=https://x' }, one);
  assert.equal(added.status, 303); assert.equal(added.headers.get('location'), '/teacher/calendar?view=month&day=2027-03-04&item=event-3&saved=1');
  assert.equal(s.q.entries()[2].starts, '2027-03-04T11:30:00.000Z');
  await s.post('/teacher/homework/new/set', { student: a, title: 'Set 1', body: '<script>1</script>', due: '2027-03-05' }, one);
  const [h] = s.room.of('homework', {}); assert.match((await s.read(`/student/homework/${h.id}`, fam)).text, /&lt;script&gt;/);
  assert.equal((await s.post(`/student/homework/${h.id}/hand-in`, { answer: 'दो + दो = चार '.repeat(250) }, fam)).status, 303);
  assert.equal((await s.post(`/teacher/homework/${h.id}/mark`, { mark: 4, outOf: 5, feedback: 'good' }, one)).status, 303);
  assert.match((await s.read('/student', fam)).text, /Homework marked/);
  assert.equal((await s.post('/teacher/library/new/share', { title: 'x', url: 'javascript:alert(1)', what: 'Notes' }, one)).status, 409);
  assert.equal((await s.post('/teacher/__proto__/x/constructor', {}, one)).status, 409);
  const again = await s.post(`/desk/request/${a}/key`, {}, desk); assert.equal(again.status, 409);
  await make(`/desk/request/${a}/key`, { sure: 'yes' }); assert.equal((await s.read('/student', fam)).status, 401); assert.equal(await s.login('student', famKey), undefined);
});
test('every page of both dashboards opens, on odd addresses too', async (t) => {
  const s = await start(); t.after(() => s.server.close()); const a = s.family(); s.lesson(a, '2027-03-02T11:00:00.000Z');
  const { createHash } = await import('node:crypto'); const h = (k) => createHash('sha256').update(k).digest('hex');
  s.q.setTeacherKey('one', h('k1')); s.q.setStudentKey(a, h('k2')); const one = await s.login('teacher', 'k1'); const fam = await s.login('student', 'k2');
  for (const p of ['', '/calendar', '/calendar?view=month&day=2027-02-30&student=99&item=event-1&clock=Mars', `/calendar?student=${a}`, '/students', `/students/${a}`, '/homework', '/tests', '/questions', '/library']) assert.equal((await s.read(`/teacher${p}`, one)).status, 200, p);
  for (const p of ['', '/schedule', '/schedule?view=month&item=event-1', '/homework', '/tests', '/questions', '/library', '/progress']) assert.equal((await s.read(`/student${p}`, fam)).status, 200, p);
  for (const p of ['/nowhere', '/homework/99', '/tests/abc']) { assert.equal((await s.read(`/teacher${p}`, one)).status, 404, p); assert.equal((await s.read(`/student${p}`, fam)).status, 404, p); }
});
