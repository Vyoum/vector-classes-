// The booking queue's rules. Everything that must never go wrong is here and in the
// database's own constraints: one family per slot, five seats per group, nothing
// confirmed or switched without a person deciding it.
import { DatabaseSync } from 'node:sqlite';
import { COURSES, subjects, teaches, yearsOf } from '../courses.mjs';
import { Refused, need, text } from './refused.mjs';
import { validZone, weekly } from './time.mjs';

export { Refused };

export const MIN = 3;
export const MAX = 5;
export const LESSON = 50; // minutes
export const STAGES = ['new', 'confirmed', 'attended', 'paid', 'returned'];


export const PARTNER_STAGES = ['new', 'talking', 'accepted', 'declined'];
const SEATED = `state IN ('held','accepted','paid','payment_failed')`;

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v);

/** Check an entry from the public form. Returns only the fields we keep. */
export function cleanRequest(d) {
  const r = {
    kind: d?.kind === 'demo request' ? 'demo' : d?.kind === 'small-group interest' ? 'group' : '',
    who: text(d?.who, 40), name: text(d?.name, 80), email: text(d?.email, 120), course: text(d?.course, 40),
    year: text(d?.year, 10), tutor: text(d?.tutor, 40), place: text(d?.place, 10), zone: text(d?.timeZone, 60),
    times: Array.isArray(d?.times) ? d.times.filter((t) => typeof t === 'string').slice(0, 20).map((t) => t.slice(0, 40)) : [],
    topic: text(d?.topic, 600),
  };
  need(r.kind, 'Unknown form.');
  need(['Parent or guardian', 'Student aged 18 or over'].includes(r.who), 'Tell us who is filling this in.');
  need(r.name, 'Enter your name.');
  need(isEmail(r.email), 'Check the email address.');
  need(COURSES.includes(r.course), 'Choose the course.');
  need(yearsOf(r.course).includes(r.year), 'Choose a class that takes that course.');
  need(validZone(r.zone), 'Choose where the student will join from.');
  need(r.times.length, 'Tick at least one time.');
  need(r.kind === 'demo' || r.topic, 'Tell us which topic would help.');
  return r;
}

/** The same for a teacher's application. */
export function cleanPartner(d) {
  const p = {
    name: text(d?.name, 80), email: text(d?.email, 120), base: text(d?.base, 80),
    subjects: subjects.map((s) => s.name).filter((n) => Array.isArray(d?.subjects) && d.subjects.includes(n)),
    quals: text(d?.quals, 800), taught: text(d?.taught, 800), check: text(d?.check, 20), link: text(d?.link, 200), more: text(d?.more, 800),
  };
  need(p.name, 'Enter your name.');
  need(isEmail(p.email), 'Check the email address.');
  need(p.subjects.length, 'Tick at least one subject.');
  need(p.base, 'Tell us where you teach from.');
  need(p.quals, 'Tell us your qualifications.');
  need(p.taught, 'Tell us what you’ve taught.');
  need(['Yes', 'I’ve applied', 'Not yet'].includes(p.check), 'Tell us about your Working with Children Check.');
  return p;
}

export class Queue {
  /** Pass `tutors` (from site.facts.mjs) so nobody is booked with a tutor who doesn't take their subject. */
  constructor(path = ':memory:', { now = () => new Date(), holdHours = 48, tutors = [] } = {}) {
    this.tutors = tutors;
    this.now = now;
    this.holdHours = holdHours;
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON;
      CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY, kind TEXT NOT NULL, who TEXT, name TEXT NOT NULL, email TEXT NOT NULL, course TEXT, year TEXT,
        tutor TEXT, place TEXT, zone TEXT NOT NULL, times TEXT NOT NULL, topic TEXT, stage TEXT NOT NULL DEFAULT 'new',
        advice TEXT, closed TEXT, minutes INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS slots (
        id INTEGER PRIMARY KEY, tutor TEXT NOT NULL, starts TEXT NOT NULL, minutes INTEGER NOT NULL,
        request_id INTEGER UNIQUE REFERENCES requests(id) ON DELETE SET NULL, UNIQUE (tutor, starts));
      CREATE TABLE IF NOT EXISTS groups (
        id INTEGER PRIMARY KEY, topic TEXT NOT NULL, course TEXT NOT NULL, year TEXT NOT NULL, tutor TEXT NOT NULL,
        price TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'gathering', pay_by TEXT, created TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE, starts TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'planned');
      CREATE TABLE IF NOT EXISTS seats (
        id INTEGER PRIMARY KEY, group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
        request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE, state TEXT NOT NULL, hold_until TEXT,
        credits INTEGER NOT NULL DEFAULT 0, UNIQUE (group_id, request_id));
      CREATE TRIGGER IF NOT EXISTS five_seats_insert BEFORE INSERT ON seats
        WHEN NEW.${SEATED} AND (SELECT COUNT(*) FROM seats WHERE group_id = NEW.group_id AND ${SEATED}) >= ${MAX}
        BEGIN SELECT RAISE(ABORT, 'The group is full.'); END;
      CREATE TRIGGER IF NOT EXISTS five_seats_update BEFORE UPDATE OF state ON seats
        WHEN NEW.${SEATED} AND NOT OLD.${SEATED} AND (SELECT COUNT(*) FROM seats WHERE group_id = NEW.group_id AND ${SEATED}) >= ${MAX}
        BEGIN SELECT RAISE(ABORT, 'The group is full.'); END;
      CREATE TABLE IF NOT EXISTS partners (
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, base TEXT NOT NULL, subjects TEXT NOT NULL,
        quals TEXT NOT NULL, taught TEXT NOT NULL, wwcc TEXT NOT NULL, link TEXT, more TEXT, note TEXT NOT NULL DEFAULT '',
        stage TEXT NOT NULL DEFAULT 'new', created TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('lesson','meeting')), tutor TEXT NOT NULL,
        request_id INTEGER REFERENCES requests(id) ON DELETE CASCADE, title TEXT NOT NULL DEFAULT '', starts TEXT NOT NULL,
        minutes INTEGER NOT NULL, series INTEGER, state TEXT NOT NULL DEFAULT 'planned', created TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS teachers (tutor TEXT PRIMARY KEY, key TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS families (request_id INTEGER PRIMARY KEY REFERENCES requests(id) ON DELETE CASCADE, key TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS log (id INTEGER PRIMARY KEY, at TEXT NOT NULL, about TEXT NOT NULL, what TEXT NOT NULL);`);
    if (!this.all('PRAGMA table_info(requests)').some((c) => c.name === 'student')) this.db.exec(`ALTER TABLE requests ADD COLUMN student TEXT NOT NULL DEFAULT ''`);
  }

  /* Plumbing */
  get(sql, ...a) { return this.db.prepare(sql).get(...a); }
  all(sql, ...a) { return this.db.prepare(sql).all(...a); }
  run(sql, ...a) { return this.db.prepare(sql).run(...a); }
  iso(addHours = 0) { return new Date(this.now().getTime() + addHours * 36e5).toISOString(); }
  note(about, what) { this.run('INSERT INTO log (at, about, what) VALUES (?,?,?)', this.iso(), about, what); }
  tx(work) {
    this.db.exec('BEGIN IMMEDIATE');
    try { this.sweep(); const out = work(); this.db.exec('COMMIT'); return out; } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  request(id) { const r = this.get('SELECT * FROM requests WHERE id = ?', id); need(r, 'That request isn’t here.'); return { ...r, times: JSON.parse(r.times) }; }
  slot(id) { const s = this.get('SELECT * FROM slots WHERE id = ?', id); need(s, 'That slot isn’t here.'); return s; }
  group(id) { const g = this.get('SELECT * FROM groups WHERE id = ?', id); need(g, 'That group isn’t here.'); return g; }
  seat(id) { const s = this.get('SELECT * FROM seats WHERE id = ?', id); need(s, 'That seat isn’t here.'); return s; }
  history(about) { return this.all('SELECT at, what FROM log WHERE about = ? ORDER BY id DESC', about); }

  /** Let go of holds that have run out. Runs before every change and every group page. */
  sweep() {
    for (const s of this.all(`SELECT id, group_id FROM seats WHERE state IN ('held','payment_failed') AND hold_until <= ?`, this.iso())) {
      this.run(`UPDATE seats SET state = 'released', hold_until = NULL WHERE id = ?`, s.id);
      this.note(`group:${s.group_id}`, `Seat ${s.id} released: the hold ran out.`);
    }
  }

  /* Requests */
  addRequest(input) {
    const r = cleanRequest(input);
    return this.tx(() => {
      const { lastInsertRowid } = this.run(`INSERT INTO requests (kind, who, name, email, course, year, tutor, place, zone, times, topic, created)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, r.kind, r.who, r.name, r.email, r.course, r.year, r.tutor, r.place, r.zone, JSON.stringify(r.times), r.topic, this.iso());
      const id = Number(lastInsertRowid);
      this.note(`request:${id}`, 'Request arrived.');
      return id;
    });
  }

  /** Does this time clash with anything else the tutor has here? */
  clash(tutor, starts, minutes, ignore = {}) {
    const a = Date.parse(starts);
    const b = a + minutes * 6e4;
    const hits = (rows, mins) => rows.some((x) => Date.parse(x.starts) < b && Date.parse(x.starts) + (x.minutes ?? mins) * 6e4 > a);
    return hits(this.all('SELECT starts, minutes FROM slots WHERE tutor = ? AND id IS NOT ?', tutor, ignore.slot ?? null))
      || hits(this.all(`SELECT s.starts FROM sessions s JOIN groups g ON g.id = s.group_id
          WHERE g.tutor = ? AND s.state = 'planned' AND g.state <> 'cancelled' AND s.id IS NOT ?`, tutor, ignore.session ?? null), LESSON)
      || hits(this.all(`SELECT starts, minutes FROM events WHERE tutor = ? AND state = 'planned' AND id IS NOT ?`, tutor, ignore.event ?? null));
  }

  addSlot(tutor, starts, minutes = LESSON) {
    return this.tx(() => {
      need(tutor, 'Choose the tutor.');
      need(minutes >= 10 && minutes <= 180, 'A slot is between 10 and 180 minutes.');
      need(starts > this.iso(), 'That time has passed.');
      need(!this.clash(tutor, starts, minutes), 'That overlaps something the tutor already has here.');
      return Number(this.run('INSERT INTO slots (tutor, starts, minutes) VALUES (?,?,?)', tutor, starts, minutes).lastInsertRowid);
    });
  }
  removeSlot(id) {
    return this.tx(() => { need(this.slot(id).request_id === null, 'A family has that slot. Move or close their request first.'); this.run('DELETE FROM slots WHERE id = ?', id); });
  }
  takes(tutorId, course) { return teaches(this.tutors.find((t) => t.id === tutorId), course); }
  openSlots(tutor) {
    return this.all('SELECT * FROM slots WHERE request_id IS NULL AND starts > ? AND (? IS NULL OR tutor = ?) ORDER BY starts', this.iso(), tutor ?? null, tutor ?? null);
  }

  /** Confirm a demo, once a person has checked the tutor's outside calendars. */
  confirm(id, slotId, { checked } = {}) {
    return this.tx(() => {
      const r = this.request(id);
      need(r.stage === 'new' && !r.closed, 'This request has already been dealt with.');
      need(checked === true, 'Check the tutor’s other calendars first, then tick the box.');
      this.take(slotId, r);
      this.run(`UPDATE requests SET stage = 'confirmed' WHERE id = ?`, id);
      this.note(`request:${id}`, `Demo confirmed for ${this.slot(slotId).starts}. Outside calendars checked.`);
    });
  }
  take(slotId, r) {
    const s = this.slot(slotId);
    need(s.starts > this.iso(), 'That slot has passed.');
    need(!r.tutor || r.tutor === 'any' || r.tutor === s.tutor, 'That slot is with a different tutor. Ask the family first.');
    need(this.takes(s.tutor, r.course), 'That tutor doesn’t take this subject.');
    need(this.run('UPDATE slots SET request_id = ? WHERE id = ? AND request_id IS NULL', r.id, slotId).changes === 1, 'Another family has just taken that slot.');
  }

  /** Move a confirmed demo. The old slot opens again only if the new one is free. */
  move(id, slotId, { agreed, checked } = {}) {
    return this.tx(() => {
      const r = this.request(id);
      need(r.stage === 'confirmed' && !r.closed, 'Only a confirmed demo can be moved.');
      need(agreed === true, 'The family has to agree to the new time first.');
      need(checked === true, 'Check the tutor’s other calendars first, then tick the box.');
      const old = this.get('SELECT * FROM slots WHERE request_id = ?', id);
      need(old?.id !== slotId, 'They already have that slot.');
      this.run('UPDATE slots SET request_id = NULL WHERE request_id = ?', id);
      this.take(slotId, r);
      this.note(`request:${id}`, `Moved from ${old?.starts} to ${this.slot(slotId).starts}. The family agreed.`);
      return { from: old?.starts, to: this.slot(slotId).starts };
    });
  }

  /** Step along: confirmed → attended → paid (first lesson) → returned (second lesson). */
  advance(id, stage, { advice } = {}) {
    return this.tx(() => {
      const r = this.request(id);
      need(!r.closed, 'This request is closed.');
      need(stage !== 'confirmed' && STAGES.indexOf(stage) === STAGES.indexOf(r.stage) + 1, 'That step comes later.');
      if (stage === 'attended') need(['one-to-one', 'small group', 'nothing for now'].includes(advice), 'Record the one recommendation the tutor gave.');
      this.run('UPDATE requests SET stage = ?, advice = COALESCE(?, advice) WHERE id = ?', stage, advice ?? null, id);
      this.note(`request:${id}`, { attended: `Demo attended. Recommended: ${advice}.`, paid: 'First lesson paid.', returned: 'Second lesson taken.' }[stage]);
    });
  }
  close(id, reason) {
    return this.tx(() => {
      need(['not a fit', 'no reply', 'did not attend', 'family declined'].includes(reason), 'Choose a reason.');
      need(!this.request(id).closed, 'This request is already closed.');
      this.run('UPDATE slots SET request_id = NULL WHERE request_id = ? AND starts > ?', id, this.iso());
      this.run(`UPDATE events SET state = 'cancelled' WHERE request_id = ? AND starts > ?`, id, this.iso());
      this.run('UPDATE requests SET closed = ? WHERE id = ?', reason, id);
      this.note(`request:${id}`, `Closed: ${reason}.`);
    });
  }
  addMinutes(id, minutes) {
    need(Number.isInteger(minutes) && minutes > 0 && minutes <= 480, 'Enter the minutes as a whole number.');
    this.request(id);
    this.run('UPDATE requests SET minutes = minutes + ? WHERE id = ?', minutes, id);
  }
  /** Remove a family's details for good, for a privacy request or the retention limit. */
  forget(id) {
    return this.tx(() => {
      this.request(id);
      need(!this.get(`SELECT 1 FROM seats WHERE request_id = ? AND state IN ('accepted','paid','payment_failed')`, id), 'They have a seat in a group. Refund or release it first.');
      this.run('DELETE FROM requests WHERE id = ?', id);
      this.run('DELETE FROM log WHERE about = ?', `request:${id}`);
    });
  }
  stale(days) {
    return this.all(`SELECT id FROM requests WHERE created < ? AND stage NOT IN ('paid','returned') AND id NOT IN (SELECT request_id FROM seats WHERE state IN ('held','accepted','paid','payment_failed','waitlist')) AND id NOT IN (SELECT request_id FROM events WHERE kind = 'lesson' AND request_id IS NOT NULL)`, this.iso(-24 * days)).map((r) => r.id);
  }

  /* Groups */
  addGroup({ topic, course, year, tutor, price, starts }) {
    return this.tx(() => {
      need(topic && tutor && price, 'Fill in the topic, tutor and price.');
      need(COURSES.includes(course) && yearsOf(course).includes(year), 'Choose a class that takes that course.');
      need(this.takes(tutor, course), 'That tutor doesn’t take this subject.');
      need(starts.length === 4 && new Set(starts).size === 4, 'Set all four dates.');
      const id = Number(this.run('INSERT INTO groups (topic, course, year, tutor, price, created) VALUES (?,?,?,?,?,?)', topic, course, year, tutor, price, this.iso()).lastInsertRowid);
      for (const s of [...starts].sort()) {
        need(s > this.iso(), 'One of those dates has passed.');
        need(!this.clash(tutor, s, LESSON), 'One of those dates overlaps something the tutor already has here.');
        this.run('INSERT INTO sessions (group_id, starts) VALUES (?,?)', id, s);
      }
      this.note(`group:${id}`, 'Group set up.');
      return id;
    });
  }
  sessions(groupId) { return this.all('SELECT * FROM sessions WHERE group_id = ? ORDER BY starts', groupId); }
  roster(groupId) {
    this.sweep();
    return this.all('SELECT s.*, r.name, r.email, r.zone FROM seats s JOIN requests r ON r.id = s.request_id WHERE s.group_id = ? ORDER BY s.id', groupId);
  }
  count(groupId, ...states) {
    return this.get(`SELECT COUNT(*) n FROM seats WHERE group_id = ? AND state IN (${states.map(() => '?').join(',')})`, groupId, ...states).n;
  }
  taken(groupId) { return this.count(groupId, 'held', 'accepted', 'paid', 'payment_failed'); }

  /** Offer a seat. The sixth family goes on the waitlist instead. */
  offer(groupId, requestId) {
    return this.tx(() => {
      const g = this.group(groupId);
      const r = this.request(requestId);
      need(g.state !== 'cancelled', 'That group was cancelled.');
      need(r.course === g.course && r.year === g.year, 'Their course or year doesn’t match this group.');
      need(!r.closed, 'That request is closed.');
      const had = this.get('SELECT * FROM seats WHERE group_id = ? AND request_id = ?', groupId, requestId);
      need(!had || ['released', 'refunded'].includes(had.state), 'They’re already in this group.');
      const state = this.taken(groupId) < MAX ? 'held' : 'waitlist';
      const until = state === 'held' ? this.iso(this.holdHours) : null;
      if (had) this.run('UPDATE seats SET state = ?, hold_until = ? WHERE id = ?', state, until, had.id);
      else this.run('INSERT INTO seats (group_id, request_id, state, hold_until) VALUES (?,?,?,?)', groupId, requestId, state, until);
      this.note(`group:${groupId}`, state === 'held' ? `Seat held for request ${requestId} until ${until}.` : `Request ${requestId} joined the waitlist.`);
      return state;
    });
  }
  /** Offer a freed seat to someone waiting. A person decides; nobody is moved up by itself. */
  promote(seatId) {
    return this.tx(() => {
      const s = this.seat(seatId);
      need(s.state === 'waitlist', 'They aren’t on the waitlist.');
      need(this.taken(s.group_id) < MAX, 'The group is still full.');
      this.run(`UPDATE seats SET state = 'held', hold_until = ? WHERE id = ?`, this.iso(this.holdHours), seatId);
      this.note(`group:${s.group_id}`, `Seat ${seatId} offered from the waitlist.`);
    });
  }
  accept(seatId) {
    return this.tx(() => {
      const s = this.seat(seatId);
      need(s.state === 'held', s.state === 'released' ? 'The hold ran out. Offer the seat again if there’s room.' : 'Only a held seat can be accepted.');
      this.run(`UPDATE seats SET state = 'accepted', hold_until = NULL WHERE id = ?`, seatId);
      this.note(`group:${s.group_id}`, `Seat ${seatId}: the family accepted all the dates.`);
    });
  }
  /** Three families have accepted: ask for payment, with a deadline. */
  collect(groupId, payBy) {
    return this.tx(() => {
      const g = this.group(groupId);
      need(g.state === 'gathering', 'Payment has already been asked for.');
      need(this.count(groupId, 'accepted') >= MIN, `At least ${MIN} families must accept the dates first.`);
      need(payBy > this.iso(), 'Set a payment deadline in the future.');
      need(payBy < this.sessions(groupId)[0].starts, 'The payment deadline must be before the first session.');
      this.run(`UPDATE groups SET state = 'collecting', pay_by = ? WHERE id = ?`, payBy, groupId);
      this.note(`group:${groupId}`, `Payment requested, due ${payBy}.`);
    });
  }
  paid(seatId) {
    return this.tx(() => {
      const s = this.seat(seatId);
      need(['collecting', 'running'].includes(this.group(s.group_id).state), 'Payment hasn’t been asked for yet.');
      need(['accepted', 'payment_failed'].includes(s.state), 'Only an accepted seat can be marked paid.');
      this.run(`UPDATE seats SET state = 'paid', hold_until = NULL WHERE id = ?`, seatId);
      this.run(`UPDATE requests SET stage = 'paid' WHERE id = ? AND stage IN ('new','attended')`, s.request_id); // a demo still to come is recorded first
      this.note(`group:${s.group_id}`, `Seat ${seatId} paid.`);
    });
  }
  /** A payment didn't go through: keep the seat for one more hold, then let it go. */
  paymentFailed(seatId) {
    return this.tx(() => {
      const s = this.seat(seatId);
      need(s.state === 'accepted' && ['collecting', 'running'].includes(this.group(s.group_id).state), 'Only a seat waiting on payment can fail.');
      this.run(`UPDATE seats SET state = 'payment_failed', hold_until = ? WHERE id = ?`, this.iso(this.holdHours), seatId);
      this.note(`group:${s.group_id}`, `Seat ${seatId}: payment failed. The seat is kept until the new hold ends.`);
    });
  }
  /** Start the group once enough families have paid. */
  start(groupId) {
    return this.tx(() => {
      need(this.group(groupId).state === 'collecting', 'This group isn’t collecting payment.');
      need(this.count(groupId, 'paid') >= MIN, `At least ${MIN} families must have paid.`);
      this.run(`UPDATE groups SET state = 'running' WHERE id = ?`, groupId);
      this.note(`group:${groupId}`, 'Group is going ahead.');
    });
  }
  /** The deadline passed with too few paid. Every paid family now needs a choice. */
  short(groupId) {
    const g = this.group(groupId);
    return g.state === 'collecting' && g.pay_by <= this.iso() && this.count(groupId, 'paid') < MIN;
  }
  cancelGroup(groupId) {
    return this.tx(() => {
      need(this.group(groupId).state !== 'cancelled', 'Already cancelled.');
      need(this.count(groupId, 'paid') === 0, 'Refund or move every paid family first.');
      this.run(`UPDATE seats SET state = 'released', hold_until = NULL WHERE group_id = ? AND state NOT IN ('refunded','moved')`, groupId);
      this.run(`UPDATE groups SET state = 'cancelled' WHERE id = ?`, groupId);
      this.note(`group:${groupId}`, 'Group cancelled.');
    });
  }
  release(seatId) {
    return this.tx(() => {
      const s = this.seat(seatId);
      need(['held', 'accepted', 'payment_failed', 'waitlist'].includes(s.state), 'A paid seat has to be refunded, not released.');
      this.run(`UPDATE seats SET state = 'released', hold_until = NULL WHERE id = ?`, seatId);
      this.note(`group:${s.group_id}`, `Seat ${seatId} released.`);
    });
  }
  refund(seatId) {
    return this.tx(() => {
      const s = this.seat(seatId);
      need(s.state === 'paid', 'Only a paid seat can be refunded.');
      this.run(`UPDATE seats SET state = 'refunded', credits = 0 WHERE id = ?`, seatId);
      this.note(`group:${s.group_id}`, `Seat ${seatId} refunded.`);
    });
  }
  transfer(seatId, toGroup, { consent } = {}) {
    return this.tx(() => {
      const s = this.seat(seatId);
      const to = this.group(toGroup);
      need(s.state === 'paid', 'Only a paid seat can be moved to another group.');
      need(consent === true, 'The family has to agree to the other group first.');
      need(to.id !== s.group_id && to.state !== 'cancelled', 'Choose another group.');
      need(this.taken(toGroup) < MAX, 'That group is full.');
      need(!this.get('SELECT 1 FROM seats WHERE group_id = ? AND request_id = ?', toGroup, s.request_id), 'They already have a place on that group’s list.');
      this.run(`UPDATE seats SET state = 'moved' WHERE id = ?`, seatId);
      this.run(`INSERT INTO seats (group_id, request_id, state, credits) VALUES (?,?,'paid',?)`, toGroup, s.request_id, s.credits);
      this.note(`group:${s.group_id}`, `Seat ${seatId} moved to group ${toGroup}, with the family’s agreement.`);
      this.note(`group:${toGroup}`, `Request ${s.request_id} joined from group ${s.group_id}, already paid.`);
    });
  }
  /** The tutor can't make a session: set a replacement, or give each paid family a credit. */
  cancelSession(sessionId, replacement) {
    return this.tx(() => {
      const s = this.get('SELECT * FROM sessions WHERE id = ?', sessionId);
      need(s?.state === 'planned', 'That session isn’t planned.');
      const g = this.group(s.group_id);
      if (replacement) {
        need(replacement > this.iso(), 'That time has passed.');
        need(!this.clash(g.tutor, replacement, LESSON, { session: sessionId }), 'That overlaps something the tutor already has here.');
        this.run('UPDATE sessions SET starts = ? WHERE id = ?', replacement, sessionId);
        this.note(`group:${g.id}`, `Session moved from ${s.starts} to ${replacement}.`);
      } else {
        this.run(`UPDATE sessions SET state = 'cancelled' WHERE id = ?`, sessionId);
        this.run(`UPDATE seats SET credits = credits + 1 WHERE group_id = ? AND state = 'paid'`, g.id);
        this.note(`group:${g.id}`, `Session on ${s.starts} cancelled. One credit restored to each paid family.`);
      }
    });
  }

  /* The calendar: one-to-one lessons and meetings, beside the demos and groups above */

  /** What the tutor calls the student. The website never asks for it, so it starts as "Priya’s student". */
  label(r) { return r.student || (r.who === 'Parent or guardian' ? `${r.name}’s student` : r.name); }
  setStudent(id, name) { this.request(id); this.run('UPDATE requests SET student = ? WHERE id = ?', text(name, 30), id); }

  /** Everything with a time on it, in one shape. `people` are the request ids it involves. */
  entries() {
    const people = {};
    const label = Object.fromEntries(this.all('SELECT id, who, name, student FROM requests').map((r) => [r.id, this.label(r)]));
    for (const s of this.all(`SELECT group_id, request_id FROM seats WHERE state IN ('accepted','paid','payment_failed')`)) (people[s.group_id] ??= []).push(s.request_id);
    return [
      ...this.all('SELECT * FROM slots').filter((s) => s.request_id || s.starts > this.iso()).map((s) => ({ key: `slot-${s.id}`, kind: s.request_id ? 'demo' : 'open', tutor: s.tutor, starts: s.starts, minutes: s.minutes, title: '', people: s.request_id ? [s.request_id] : [], state: 'planned' })),
      ...this.all(`SELECT s.*, g.topic, g.tutor, g.state gs FROM sessions s JOIN groups g ON g.id = s.group_id WHERE g.state <> 'cancelled'`).map((s) => ({ key: `session-${s.id}`, kind: 'group', tutor: s.tutor, starts: s.starts, minutes: LESSON, title: s.topic, group: s.group_id, people: people[s.group_id] ?? [], state: s.state === 'planned' && s.gs !== 'running' ? 'unsure' : s.state })),
      ...this.all('SELECT * FROM events').map((e) => ({ key: `event-${e.id}`, kind: e.kind, tutor: e.tutor, starts: e.starts, minutes: e.minutes, title: e.title, people: e.request_id ? [e.request_id] : [], series: e.series, state: e.state })),
    ].map((e) => ({ ...e, names: e.people.map((id) => label[id]) })).sort((a, b) => a.starts.localeCompare(b.starts));
  }
  /** The students a tutor has a demo, group seat, lesson or meeting with. All of them if no tutor is given. */
  students(tutor) {
    const mine = new Set(this.entries().filter((e) => !tutor || e.tutor === tutor).flatMap((e) => e.people));
    return this.all('SELECT * FROM requests WHERE closed IS NULL').filter((r) => !tutor || mine.has(r.id))
      .map((r) => ({ id: r.id, name: this.label(r), course: r.course, year: r.year, zone: r.zone, topic: r.topic }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  /** The whole run of dates is free for the tutor and the student, or none of it is booked. */
  free(tutor, requestId, starts, minutes, ignore) {
    need(Number.isInteger(minutes) && minutes >= 10 && minutes <= 180, 'Choose between 10 and 180 minutes.');
    const theirs = requestId ? this.entries().filter((e) => e.people.includes(requestId) && e.state !== 'cancelled' && e.key !== `event-${ignore}`) : [];
    for (const s of starts) {
      need(s > this.iso(), 'That time has passed.');
      const where = starts.length > 1 ? ` on ${s}` : '';
      need(!this.clash(tutor, s, minutes, { event: ignore }), `That overlaps something already on the calendar${where}.`);
      need(!theirs.some((e) => Date.parse(e.starts) < Date.parse(s) + minutes * 6e4 && Date.parse(e.starts) + e.minutes * 6e4 > Date.parse(s)), `The student already has something then${where}.`);
    }
  }
  /** Add a one-to-one lesson or a meeting, once or weekly at the same time on the student's clock. */
  addEvent({ kind, tutor, student, title, starts, minutes, weeks = 1, zone }, { agreed } = {}) {
    return this.tx(() => {
      need(['lesson', 'meeting'].includes(kind), 'Choose a lesson or a meeting.');
      need(tutor, 'Choose the tutor.');
      need(kind === 'meeting' || student, 'Choose the student for the lesson.');
      const about = text(title, 80);
      need(kind === 'lesson' || about, 'Say what the meeting is about.');
      need(Number.isInteger(weeks) && weeks >= 1 && weeks <= 12, 'Repeat for up to 12 weeks.');
      const r = student ? this.request(student) : null;
      if (r) {
        need(!r.closed, 'That request is closed.');
        need(kind === 'meeting' || this.takes(tutor, r.course), 'That tutor doesn’t take this subject.');
        need(agreed === true, 'The family has to agree to the time first.');
      }
      let all;
      try { all = weekly(starts, weeks, r?.zone ?? zone); } catch (e) { throw new Refused(e.message); }
      this.free(tutor, r?.id, all, minutes);
      const ids = all.map((s) => Number(this.run('INSERT INTO events (kind, tutor, request_id, title, starts, minutes, created) VALUES (?,?,?,?,?,?,?)', kind, tutor, r?.id ?? null, about, s, minutes, this.iso()).lastInsertRowid));
      if (ids.length > 1) for (const id of ids) this.run('UPDATE events SET series = ? WHERE id = ?', ids[0], id);
      if (r) this.note(`request:${r.id}`, `${kind === 'lesson' ? 'Lesson' : 'Meeting'} added for ${all[0]}${weeks > 1 ? `, weekly for ${weeks} weeks` : ''}.`);
      return ids[0];
    });
  }
  /** Pass `tutor` when a teacher is asking, so they can only change their own. */
  event(id, tutor) {
    const e = this.get('SELECT * FROM events WHERE id = ?', id);
    need(e && (!tutor || e.tutor === tutor), 'That isn’t on this calendar.');
    need(e.state === 'planned', 'That’s already cancelled.');
    need(e.starts > this.iso(), 'That has already happened.');
    return e;
  }
  moveEvent(id, starts, { agreed, tutor } = {}) {
    return this.tx(() => {
      const e = this.event(id, tutor);
      need(!e.request_id || agreed === true, 'The family has to agree to the new time first.');
      this.free(e.tutor, e.request_id, [starts], e.minutes, id);
      this.run('UPDATE events SET starts = ? WHERE id = ?', starts, id);
      if (e.request_id) this.note(`request:${e.request_id}`, `${e.kind === 'lesson' ? 'Lesson' : 'Meeting'} moved from ${e.starts} to ${starts}. The family agreed.`);
    });
  }
  /** Cancel one, or it and every later one in its weekly run. Returns how many. */
  cancelEvent(id, { later = false, told, tutor } = {}) {
    return this.tx(() => {
      const e = this.event(id, tutor);
      need(!e.request_id || told === true, 'Tell the family first, then tick the box.');
      const n = Number(later && e.series
        ? this.run(`UPDATE events SET state = 'cancelled' WHERE series = ? AND starts >= ? AND state = 'planned'`, e.series, e.starts).changes
        : this.run(`UPDATE events SET state = 'cancelled' WHERE id = ?`, id).changes);
      if (e.request_id) this.note(`request:${e.request_id}`, `${e.kind === 'lesson' ? 'Lesson' : 'Meeting'} on ${e.starts} cancelled${n > 1 ? `, with ${n - 1} after it` : ''}.`);
      return n;
    });
  }

  /* Each teacher's and family's own key. Only its hash is kept, so a lost key is replaced, never looked up. */
  setTeacherKey(tutor, hash) {
    need(this.tutors.some((t) => t.id === tutor), 'Choose the tutor.');
    this.run('INSERT INTO teachers (tutor, key) VALUES (?,?) ON CONFLICT (tutor) DO UPDATE SET key = excluded.key', tutor, hash);
  }
  teacherWith(hash) { const t = this.get('SELECT tutor FROM teachers WHERE key = ?', hash)?.tutor; return this.tutors.find((x) => x.id === t) ?? null; }
  setStudentKey(id, hash) {
    need(!this.request(id).closed, 'That request is closed.');
    this.run('INSERT INTO families (request_id, key) VALUES (?,?) ON CONFLICT (request_id) DO UPDATE SET key = excluded.key', id, hash);
  }
  /** One student, as their own dashboard knows them. Closing the request shuts it. */
  student(id) { return this.students().find((s) => s.id === id) ?? null; }
  studentWith(hash) { return this.student(this.get('SELECT request_id id FROM families WHERE key = ?', hash)?.id); }
  hasStudentKey(id) { return !!this.get('SELECT 1 FROM families WHERE request_id = ?', id); }
  hasKey(tutor) { return !!this.get('SELECT 1 FROM teachers WHERE tutor = ?', tutor); }

  /* Teachers who've applied to become a partner */
  addPartner(input) {
    const p = cleanPartner(input);
    return this.tx(() => {
      const id = Number(this.run(`INSERT INTO partners (name, email, base, subjects, quals, taught, wwcc, link, more, created) VALUES (?,?,?,?,?,?,?,?,?,?)`,
        p.name, p.email, p.base, p.subjects.join(', '), p.quals, p.taught, p.check, p.link, p.more, this.iso()).lastInsertRowid);
      this.note(`partner:${id}`, 'Application arrived.');
      return id;
    });
  }
  partners() { return this.all(`SELECT * FROM partners ORDER BY stage = 'declined', id DESC`); }
  partner(id) { const p = this.get('SELECT * FROM partners WHERE id = ?', id); need(p, 'That application isn’t here.'); return p; }
  setPartner(id, stage) {
    return this.tx(() => {
      need(PARTNER_STAGES.includes(stage), 'Choose a status.');
      need(this.partner(id).stage !== stage, 'It already has that status.');
      this.run('UPDATE partners SET stage = ? WHERE id = ?', stage, id);
      this.note(`partner:${id}`, { new: 'Marked as new.', talking: 'In conversation.', accepted: 'Accepted.', declined: 'Declined.' }[stage]);
    });
  }
  notePartner(id, note) { this.partner(id); this.run('UPDATE partners SET note = ? WHERE id = ?', text(note, 2000), id); }
  forgetPartner(id) {
    return this.tx(() => { this.partner(id); this.run('DELETE FROM partners WHERE id = ?', id); this.run('DELETE FROM log WHERE about = ?', `partner:${id}`); });
  }
  stalePartners(days) { return this.all(`SELECT id FROM partners WHERE created < ? AND stage IN ('new','declined')`, this.iso(-24 * days)).map((p) => p.id); }

  /* Evidence for the 30-day checkpoint */
  doubleBookings() {
    const busy = [
      ...this.all('SELECT tutor, starts, minutes FROM slots WHERE request_id IS NOT NULL'),
      ...this.all(`SELECT g.tutor, s.starts, ${LESSON} minutes FROM sessions s JOIN groups g ON g.id = s.group_id WHERE s.state = 'planned' AND g.state <> 'cancelled'`),
      ...this.all(`SELECT tutor, starts, minutes FROM events WHERE state = 'planned'`),
    ].sort((a, b) => a.starts.localeCompare(b.starts));
    let n = 0;
    busy.forEach((x, i) => { for (const y of busy.slice(i + 1)) if (x.tutor === y.tutor && Date.parse(y.starts) < Date.parse(x.starts) + x.minutes * 6e4) n++; });
    return n;
  }
  results() {
    this.sweep();
    const rows = this.all(`SELECT course, stage, advice FROM requests WHERE closed IS NULL OR closed <> 'not a fit'`);
    const reached = (list, stage) => list.filter((r) => STAGES.indexOf(r.stage) >= STAGES.indexOf(stage)).length;
    const funnel = (list) => ({ enquiries: list.length, attended: list.filter((r) => r.advice).length, paid: reached(list, 'paid'), returned: reached(list, 'returned') });
    const out = {
      all: funnel(rows),
      byCourse: Object.fromEntries(COURSES.map((c) => [c, funnel(rows.filter((r) => r.course === c))])),
      minutes: this.get('SELECT COALESCE(SUM(minutes),0) n FROM requests').n,
      doubleBookings: this.doubleBookings(),
      groups: this.all('SELECT * FROM groups ORDER BY id').map((g) => ({ ...g, matched: this.count(g.id, 'accepted', 'paid', 'payment_failed') })),
    };
    out.ready = out.all.enquiries >= 10;
    out.passed = out.ready && out.doubleBookings === 0 && out.all.returned >= 2;
    return out;
  }
}
