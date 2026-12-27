// Chemistry and Maths: the numbers printed on the site, and who can be booked for what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, subjectOf, teaches } from '../courses.mjs';
import { parabola, titration } from '../public/js/diagrams.js';
import { rolls } from '../public/js/roll.js';
import { confirmed } from '../server/messages.mjs';
import { Queue, Refused } from '../server/queue.mjs';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const refused = (work, pattern) => assert.throws(work, (e) => e instanceof Refused && pattern.test(e.message));

test('Chemistry question 1: H₂SO₄ + 2 NaOH', () => {
  const base = 0.1 * 0.02;
  near(base, 2.0e-3, 1e-12); near(base / 0.025, 0.08, 1e-12); // the student's slip
  near(base / 2 / 0.025, 0.04, 1e-12); // two NaOH to each acid
  const left = { Na: 2, S: 1, O: 4 + 2, H: 2 + 2 }; const right = { Na: 2, S: 1, O: 4 + 2, H: 4 };
  assert.deepEqual(left, right);
});
test('Chemistry question 2: the titration curve', () => {
  near(titration(0).pH, 1, 1e-9); near(titration(12.5).pH, 1.48, 0.005); near(titration(12.5).acidLeft, 0.5, 1e-9);
  assert.equal(titration(25).pH, 7); near(titration(40).pH, 14 + Math.log10(0.0015 / 0.065), 1e-9);
  for (let v = 0; v < 40; v += 0.5) assert.ok(titration(v + 0.5).pH > titration(v).pH); // always climbs
});
test('home, Chemistry: ten times the volume moves the pH by one', () => { near(-Math.log10(0.1 / 10), 2, 1e-12); });
test('home, Maths: the derivative of (3x + 1)²', () => {
  const f = (x) => (3 * x + 1) ** 2; const h = 1e-6;
  for (const x of [-2, 0, 0.7, 3]) near((f(x + h) - f(x - h)) / (2 * h), 6 * (3 * x + 1), 1e-5);
});
test('Maths question 1: the integral is 0 and the area is 8/3', () => {
  near(parabola(1).integral, 4 / 3, 1e-9); near(parabola(3).integral, 0, 1e-9); near(parabola(3).area, 8 / 3, 1e-9); near(parabola(4).area, 4, 1e-9);
  for (const b of [0, 0.5, 1, 2.2, 3, 3.6, 4]) { // against adding up thin strips
    let i = 0; let a = 0; const n = 20000;
    for (let k = 0; k < n; k++) { const x = ((k + 0.5) * b) / n; const y = (x * x - 4 * x + 3) * (b / n); i += y; a += Math.abs(y); }
    near(parabola(b).integral, i, 1e-4); near(parabola(b).area, a, 1e-4);
  }
});

const tutors = [{ id: 'rateesh', subjects: ['physics'] }, { id: 'second', subjects: ['chemistry', 'maths'] }];
const setup = () => {
  const now = new Date('2027-01-20T00:00:00Z');
  const q = new Queue(':memory:', { now: () => now, tutors });
  const family = (course, tutor = 'any') => q.addRequest({ kind: 'demo request', who: 'Parent or guardian', name: 'Dummy Parent', email: 'dummy@example.com', course, year: 'Year 12', tutor, place: 'VIC', timeZone: 'Australia/Melbourne', times: ['Sunday'] });
  return { q, family };
};
test('every course belongs to a subject, except “Another senior course”', () => {
  assert.equal(COURSES.length, new Set(COURSES).size);
  assert.deepEqual(COURSES.filter((c) => !subjectOf(c)), ['Another senior course']);
  assert.equal(subjectOf('NSW Mathematics Extension 1').id, 'maths');
  assert.ok(!teaches(tutors[0], 'VCE Chemistry')); assert.ok(teaches(tutors[0], 'Another senior course'));
});
test('a family is never booked with a tutor who doesn’t take their subject', () => {
  const { q, family } = setup();
  const physics = q.addSlot('rateesh', '2027-02-03T07:00:00.000Z'); const other = q.addSlot('second', '2027-02-03T07:00:00.000Z');
  const chem = family('VCE Chemistry'); const maths = family('NSW Mathematics Advanced', 'rateesh');
  refused(() => q.confirm(chem, physics, { checked: true }), /doesn’t take this subject/);
  refused(() => q.confirm(maths, physics, { checked: true }), /doesn’t take this subject/);
  q.confirm(chem, other, { checked: true });
  const starts = ['10', '17', '24', '28'].map((d) => `2027-02-${d}T07:00:00.000Z`);
  const group = { topic: 'Titration', year: 'Year 12', price: 'TEST PRICE', starts };
  refused(() => q.addGroup({ ...group, course: 'VCE Chemistry', tutor: 'rateesh' }), /doesn’t take this subject/);
  assert.ok(q.addGroup({ ...group, course: 'VCE Chemistry', tutor: 'second' }));
});
test('emails name the family’s subject', () => {
  const r = { name: 'Dummy Parent', zone: 'Australia/Sydney' }; const slot = { starts: '2027-02-03T07:00:00.000Z', minutes: 50 };
  assert.match(confirmed({ ...r, course: 'VCE Mathematical Methods' }, slot, 'A'), /Your Maths demo/);
  assert.match(confirmed({ ...r, course: 'Another senior course' }, slot, 'A'), /Your demo/);
});
test('a rolling number still reads as the number', () => {
  const html = rolls('2,000');
  assert.match(html, /<span class="said">2,000<\/span>/); assert.equal(html.match(/class="wheel"/g).length, 4);
  assert.match(html, /class="seen" aria-hidden="true"/);
});
