// The launch draft's "days 1 to 7" dry run, with made-up families. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Queue, Refused, MAX } from '../server/queue.mjs';
import { show, toUtc, ZONES } from '../server/time.mjs';
import * as write from '../server/messages.mjs';

const Syd = ZONES.Sydney;
const at = (local, zone = Syd) => toUtc(local, zone);
const setup = (start = '2027-01-20T09:00') => {
  const clock = { t: new Date(at(start)) };
  const q = new Queue(':memory:', { now: () => clock.t });
  let n = 0;
  const family = (over = {}) => q.addRequest({ kind: 'demo request', who: 'Parent or guardian', name: `Dummy Parent ${++n}`, email: `dummy${n}@example.com`, course: 'VCE Physics', year: 'Year 12', tutor: 'rateesh', place: 'VIC', timeZone: 'Australia/Melbourne', times: ['Sunday'], topic: '', ...over });
  const group = (over = {}) => q.addGroup({ topic: 'Circular motion', course: 'VCE Physics', year: 'Year 12', tutor: 'rateesh', price: 'TEST PRICE', starts: ['2027-02-10T18:00', '2027-02-17T18:00', '2027-02-24T18:00', '2027-03-03T18:00'].map((t) => at(t)), ...over });
  const hours = (h) => { clock.t = new Date(clock.t.getTime() + h * 36e5); };
  return { q, family, group, hours };
};
const refused = (work, pattern) => assert.throws(work, (e) => (e instanceof Refused || /full/.test(e.message)) && pattern.test(e.message));
const ok = { checked: true };

test('two named tutors keep separate calendars', () => {
  const { q, family } = setup();
  const a = q.addSlot('rateesh', at('2027-02-03T18:00'));
  const b = q.addSlot('second', at('2027-02-03T18:00'));
  const one = family(); const two = family({ tutor: 'second' });
  refused(() => q.confirm(two, a, ok), /different tutor/);
  q.confirm(one, a, ok); q.confirm(two, b, ok);
  assert.equal(q.doubleBookings(), 0);
});

test('a demo is confirmed only after outside calendars are checked', () => {
  const { q, family } = setup();
  const s = q.addSlot('rateesh', at('2027-02-03T18:00')); const id = family();
  refused(() => q.confirm(id, s), /other calendars/);
  assert.equal(q.request(id).stage, 'new');
});

test('two requests for the last slot: one gets it, the other is told', () => {
  const { q, family } = setup();
  const s = q.addSlot('rateesh', at('2027-02-03T18:00')); const [a, b] = [family(), family()];
  q.confirm(a, s, ok);
  refused(() => q.confirm(b, s, ok), /just taken/);
  assert.equal(q.request(b).stage, 'new');
  assert.equal(q.openSlots('rateesh').length, 0);
});

test('overlapping times are refused, between demos and groups too', () => {
  const { q, group } = setup();
  q.addSlot('rateesh', at('2027-02-03T18:00'));
  refused(() => q.addSlot('rateesh', at('2027-02-03T18:30')), /overlaps/);
  q.addSlot('rateesh', at('2027-02-03T18:50')); // back to back is fine
  group();
  refused(() => q.addSlot('rateesh', at('2027-02-10T17:30')), /overlaps/);
});

test('moving a demo needs the family’s agreement, and frees the old slot', () => {
  const { q, family } = setup();
  const a = q.addSlot('rateesh', at('2027-02-03T18:00')); const b = q.addSlot('rateesh', at('2027-02-04T18:00')); const id = family();
  q.confirm(id, a, ok);
  refused(() => q.move(id, b, { checked: true }), /agree/);
  q.move(id, b, { checked: true, agreed: true });
  assert.deepEqual(q.openSlots('rateesh').map((s) => s.id), [a]);
  const slot = q.slot(b);
  assert.match(write.moved(q.request(id), slot, 'Rateesh'), /Thu,? 4 Feb 2027,? 6:00/);
  assert.match(write.tutorNote(q.request(id), slot, ZONES.India), /12:30 pm/);
  assert.doesNotMatch(write.tutorNote(q.request(id), slot, ZONES.India), /Dummy|example\.com/);
});
test('a move onto a taken slot changes nothing', () => {
  const { q, family } = setup();
  const a = q.addSlot('rateesh', at('2027-02-03T18:00')); const b = q.addSlot('rateesh', at('2027-02-04T18:00')); const [x, y] = [family(), family()];
  q.confirm(x, a, ok); q.confirm(y, b, ok);
  refused(() => q.move(x, b, { checked: true, agreed: true }), /just taken/);
  assert.equal(q.slot(a).request_id, x); assert.equal(q.slot(b).request_id, y);
});

test('Sydney, Brisbane and India see the right local time, in and out of daylight saving', () => {
  const summer = at('2027-02-03T18:00'); const winter = at('2027-06-02T18:00');
  assert.match(show(summer, ZONES.Brisbane), /5:00/); assert.match(show(summer, ZONES.India), /12:30/);
  assert.match(show(winter, ZONES.Brisbane), /6:00/); assert.match(show(winter, ZONES.India), /1:30/);
  assert.equal(at('2027-02-03T12:30', ZONES.India), summer);
  assert.throws(() => at('2027-10-03T02:30'), /doesn’t exist/); // the hour skipped when clocks go forward
});

test('the sixth family is waitlisted, and never moved up without a person', () => {
  const { q, family, group } = setup();
  const g = group(); const ids = Array.from({ length: 6 }, () => family());
  assert.deepEqual(ids.map((id) => q.offer(g, id)), ['held', 'held', 'held', 'held', 'held', 'waitlist']);
  const six = q.roster(g)[5];
  refused(() => q.promote(six.id), /full/);
  q.release(q.roster(g)[0].id);
  assert.equal(q.seat(six.id).state, 'waitlist');
  q.promote(six.id);
  assert.equal(q.taken(g), MAX);
});
test('the database itself refuses a sixth seat', () => {
  const { q, family, group } = setup();
  const g = group(); for (let i = 0; i < 6; i++) q.offer(g, family());
  assert.throws(() => q.run(`UPDATE seats SET state = 'paid' WHERE id = ?`, q.roster(g)[5].id), /full/);
  const extra = family();
  assert.throws(() => q.run(`INSERT INTO seats (group_id, request_id, state) VALUES (?,?,'held')`, g, extra), /full/);
});
test('holds run out and free the seat', () => {
  const { q, family, group, hours } = setup();
  const g = group(); const id = family(); q.offer(g, id); const s = q.roster(g)[0].id;
  hours(47); assert.equal(q.roster(g)[0].state, 'held');
  hours(2); assert.equal(q.roster(g)[0].state, 'released');
  refused(() => q.accept(s), /ran out/);
  assert.equal(q.offer(g, id), 'held');
});
test('a group only takes families from its own course and year', () => {
  const { q, family, group } = setup();
  refused(() => q.offer(group(), family({ course: 'NSW HSC Physics' })), /doesn’t match/);
});

const paidGroup = (e, families, paid) => {
  const g = e.group(); const ids = Array.from({ length: families }, () => e.family()); ids.forEach((id) => e.q.offer(g, id));
  const seats = e.q.roster(g).map((s) => s.id); seats.forEach((s) => e.q.accept(s));
  e.q.collect(g, at('2027-02-05T17:00')); seats.slice(0, paid).forEach((s) => e.q.paid(s));
  return { g, ids, seats };
};
test('payment opens at three acceptances, and the group starts at three payments', () => {
  const e = setup(); const g = e.group(); const ids = [e.family(), e.family(), e.family()];
  ids.slice(0, 2).forEach((id) => e.q.offer(g, id)); e.q.roster(g).forEach((s) => e.q.accept(s.id));
  refused(() => e.q.collect(g, at('2027-02-05T17:00')), /At least 3/);
  refused(() => e.q.paid(e.q.roster(g)[0].id), /hasn’t been asked/);
  e.q.offer(g, ids[2]); e.q.accept(e.q.roster(g)[2].id);
  refused(() => e.q.collect(g, at('2027-02-12T17:00')), /before the first session/);
  e.q.collect(g, at('2027-02-05T17:00'));
  e.q.paid(e.q.roster(g)[0].id); e.q.paid(e.q.roster(g)[1].id);
  refused(() => e.q.start(g), /At least 3/);
  e.q.paid(e.q.roster(g)[2].id); e.q.start(g);
  assert.equal(e.q.group(g).state, 'running');
});
test('a failed payment keeps the seat for one more hold, then lets it go', () => {
  const e = setup(); const { g, seats } = paidGroup(e, 4, 3);
  e.q.paymentFailed(seats[3]);
  assert.equal(e.q.taken(g), 4);
  e.q.paid(seats[3]); assert.equal(e.q.seat(seats[3]).state, 'paid');
  const f = setup(); const two = paidGroup(f, 4, 3); f.q.paymentFailed(two.seats[3]); f.hours(49);
  assert.equal(f.q.roster(two.g)[3].state, 'released');
});
test('too few paid by the deadline: refund or move, only with consent', () => {
  const e = setup(); const { g, seats } = paidGroup(e, 3, 2);
  assert.equal(e.q.short(g), false);
  e.hours(24 * 17); assert.equal(e.q.short(g), true);
  const other = e.group({ topic: 'Fields', starts: ['2027-04-10T10:00', '2027-04-17T10:00', '2027-04-24T10:00', '2027-05-01T10:00'].map((t) => at(t)) });
  refused(() => e.q.cancelGroup(g), /Refund or move/);
  refused(() => e.q.transfer(seats[0], other), /agree/);
  e.q.transfer(seats[0], other, { consent: true }); e.q.refund(seats[1]); e.q.cancelGroup(g);
  assert.equal(e.q.roster(other)[0].state, 'paid');
  assert.equal(e.q.seat(seats[1]).state, 'refunded');
  refused(() => e.q.release(e.q.roster(other)[0].id), /refunded, not released/);
});
test('the tutor cancels: a replacement date, or a credit for each paid family', () => {
  const e = setup(); const { g } = paidGroup(e, 4, 3); const [first, second] = e.q.sessions(g);
  e.q.cancelSession(first.id, at('2027-02-11T18:00'));
  assert.ok(e.q.roster(g).every((s) => s.credits === 0));
  refused(() => e.q.cancelSession(second.id, at('2027-02-24T18:20')), /overlaps/);
  e.q.cancelSession(second.id);
  assert.deepEqual(e.q.roster(g).map((s) => s.credits), [1, 1, 1, 0]);
});

test('the 30-day checkpoint counts what happened', () => {
  const { q, family } = setup();
  const ids = Array.from({ length: 10 }, (_, i) => family({ course: i % 2 ? 'NSW HSC Physics' : 'VCE Physics' }));
  ids.slice(0, 4).forEach((id, i) => {
    q.confirm(id, q.addSlot('rateesh', at(`2027-02-0${i + 1}T18:00`)), ok);
    refused(() => q.advance(id, 'paid'), /later/);
    refused(() => q.advance(id, 'attended'), /recommendation/);
    q.advance(id, 'attended', { advice: 'one-to-one' });
  });
  ids.slice(0, 3).forEach((id) => q.advance(id, 'paid')); q.advance(ids[0], 'returned'); q.addMinutes(ids[0], 25);
  let r = q.results();
  assert.deepEqual(r.all, { enquiries: 10, attended: 4, paid: 3, returned: 1 });
  assert.equal(r.byCourse['VCE Physics'].paid, 2); assert.equal(r.minutes, 25); assert.equal(r.doubleBookings, 0);
  assert.equal(r.ready, true); assert.equal(r.passed, false);
  q.advance(ids[1], 'returned'); assert.equal(q.results().passed, true);
  q.close(ids[9], 'not a fit'); r = q.results(); assert.equal(r.all.enquiries, 9); assert.equal(r.ready, false);
});
test('a family’s details can be deleted, and old enquiries found', () => {
  const { q, family, hours } = setup();
  const id = family(); const s = q.addSlot('rateesh', at('2027-02-03T18:00')); q.confirm(id, s, ok);
  hours(24 * 100); assert.deepEqual(q.stale(90), [id]);
  q.forget(id);
  assert.equal(q.all('SELECT * FROM requests').length, 0); assert.equal(q.history(`request:${id}`).length, 0); assert.equal(q.slot(s).request_id, null);
});
