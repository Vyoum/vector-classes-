// Everything between lessons: homework, tests, questions, the library, attendance and notes
// home. The rules live here once. The server keeps the records in the queue's database and
// the preview keeps them in memory, so this file must stay free of Node features.
import { Refused, need, text } from './refused.mjs';

/** Records in the queue's database. Deleting a family deletes everything of theirs. */
export function databaseStore(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY, kind TEXT NOT NULL, tutor TEXT NOT NULL DEFAULT '',
    student INTEGER REFERENCES requests(id) ON DELETE CASCADE, data TEXT NOT NULL, created TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS records_kind ON records (kind, student)`);
  const read = (r) => r && { ...JSON.parse(r.data), id: r.id, kind: r.kind, tutor: r.tutor, student: r.student, created: r.created };
  return {
    list: (kind) => db.prepare('SELECT * FROM records WHERE kind = ? ORDER BY id').all(kind).map(read),
    get: (id) => read(db.prepare('SELECT * FROM records WHERE id = ?').get(id)),
    add: (kind, tutor, student, data, created) => Number(db.prepare('INSERT INTO records (kind, tutor, student, data, created) VALUES (?,?,?,?,?)').run(kind, tutor, student, JSON.stringify(data), created).lastInsertRowid),
    save: (id, data) => { db.prepare('UPDATE records SET data = json_patch(data, ?) WHERE id = ?').run(JSON.stringify(data), id); },
    remove: (id) => { db.prepare('DELETE FROM records WHERE id = ?').run(id); },
  };
}
export function memoryStore() {
  const rows = [];
  return {
    list: (kind) => rows.filter((r) => r.kind === kind),
    get: (id) => rows.find((r) => r.id === id),
    add: (kind, tutor, student, data, created) => { rows.push({ ...data, id: (rows.at(-1)?.id ?? 0) + 1, kind, tutor, student, created }); return rows.at(-1).id; },
    save: (id, data) => { Object.assign(rows.find((r) => r.id === id), data); },
    remove: (id) => { rows.splice(rows.findIndex((r) => r.id === id), 1); },
  };
}

/**
 * Read a test typed as plain text: a question, then its answers on lines that start with
 * "-", with "*" on the right one and "?" on a line that explains it. A blank line between questions.
 */
export function readTest(typed) {
  const blocks = text(typed, 12000).replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  need(blocks.length && blocks.length <= 30, 'Write between 1 and 30 questions.');
  return blocks.map((block, i) => {
    const n = `Question ${i + 1}`;
    const q = { ask: '', options: [], right: -1, why: '' };
    for (const line of block.split('\n').map((l) => l.trim()).filter(Boolean)) {
      if (/^[-*]\s/.test(line)) {
        if (line[0] === '*') { need(q.right < 0, `${n} has two answers marked right.`); q.right = q.options.length; }
        q.options.push(line.slice(1).trim());
      } else if (/^\?\s/.test(line)) q.why = line.slice(1).trim();
      else { need(!q.options.length, `${n}: leave a blank line before the next question.`); q.ask += `${q.ask ? '\n' : ''}${line}`; }
    }
    need(q.ask, `${n} needs its question first.`);
    need(q.options.length >= 2 && q.options.length <= 6, `${n} needs between 2 and 6 answers, each on a line starting with a dash.`);
    need(q.right >= 0, `${n}: put a star in front of the right answer.`);
    return q;
  });
}

/** Only a plain web address on https goes on a page as a link. */
export function safeLink(value) {
  let url;
  try { url = new URL(text(value, 400)); } catch { throw new Refused('Enter the whole link, starting with https://'); }
  need(url.protocol === 'https:' && !url.username && !url.password, 'Links have to start with https://');
  return url.href;
}

const dayOk = (d) => /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));

export class Classroom {
  /** `book` knows who teaches whom and when: students(tutor) and entries(). */
  constructor(store, book, now = () => new Date()) { this.store = store; this.book = book; this.now = now; }

  iso() { return this.now().toISOString(); }
  mine(tutor, student) {
    need(this.book.students(tutor).some((s) => s.id === student), 'That student isn’t on your calendar.');
    return student;
  }
  /** A record, but only for the teacher or student it belongs to. */
  own(id, kind, who) {
    const r = this.store.get(id);
    need(r && r.kind === kind && (who.tutor === undefined || r.tutor === who.tutor) && (who.student === undefined || r.student === who.student), 'That isn’t here.');
    return r;
  }
  of(kind, who) { return this.store.list(kind).filter((r) => (who.tutor === undefined || r.tutor === who.tutor) && (who.student === undefined || r.student === who.student)); }

  /* Homework: set, handed in, marked */
  setHomework(tutor, students, { title, body, due }) {
    const work = { title: text(title, 100), body: text(body, 4000), due: text(due, 10), state: 'set', answer: '', mark: null, outOf: null, feedback: '' };
    need(students.length, 'Tick at least one student.');
    need(work.title && work.body, 'Give it a title and say what to do.');
    need(dayOk(work.due), 'Choose the day it’s due.');
    for (const s of students) this.mine(tutor, s);
    return students.map((s) => this.store.add('homework', tutor, s, work, this.iso()));
  }
  handIn(student, id, answer) {
    const h = this.own(id, 'homework', { student });
    need(h.state !== 'marked', 'This has been marked, so it can’t change now.');
    const written = text(answer, 8000);
    need(written, 'Write your answer first.');
    this.store.save(id, { state: 'handed', answer: written, handed: this.iso() });
  }
  mark(tutor, id, { mark, outOf, feedback }) {
    const h = this.own(id, 'homework', { tutor });
    need(h.state !== 'set', 'They haven’t handed it in yet.');
    const got = mark === '' || mark === null || mark === undefined ? null : Number(mark);
    const all = got === null ? null : Number(outOf);
    need(got === null || (Number.isFinite(got) && Number.isInteger(all) && all > 0 && all <= 200 && got >= 0 && got <= all), 'Check the mark and what it’s out of.');
    const words = text(feedback, 4000);
    need(words || got !== null, 'Give a mark, some feedback, or both.');
    this.store.save(id, { state: 'marked', mark: got, outOf: all, feedback: words, marked: this.iso() });
  }

  /* Tests: written once, given to anyone, marked at once */
  writeTest(tutor, { title, typed }) {
    const name = text(title, 100);
    need(name, 'Give the test a title.');
    return this.store.add('test', tutor, null, { title: name, questions: readTest(typed) }, this.iso());
  }
  giveTest(tutor, id, students, due) {
    const t = this.own(id, 'test', { tutor });
    need(students.length, 'Tick at least one student.');
    need(dayOk(due), 'Choose the day it’s due.');
    const has = new Set(this.store.list('sitting').filter((s) => s.test === id).map((s) => s.student));
    for (const s of students) { this.mine(tutor, s); need(!has.has(s), 'One of them already has this test.'); }
    for (const s of students) this.store.add('sitting', tutor, s, { test: id, title: t.title, due, state: 'set', answers: [], score: null, outOf: t.questions.length }, this.iso());
  }
  sit(student, id, answers) {
    const s = this.own(id, 'sitting', { student });
    need(s.state === 'set', 'You’ve already done this test.');
    const { questions } = this.store.get(s.test);
    need(answers.length === questions.length && answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < questions[i].options.length), 'Answer every question first.');
    this.store.save(id, { state: 'done', answers, score: questions.filter((q, i) => q.right === answers[i]).length, done: this.iso() });
  }

  /* Questions between lessons */
  ask(student, tutor, words) {
    need(this.book.entries().some((e) => e.tutor === tutor && e.people.includes(student)), 'Choose one of your teachers.');
    const asked = text(words, 2000);
    need(asked, 'Write your question first.');
    need(this.of('question', { student }).filter((q) => !q.answer).length < 10, 'You have ten questions waiting. Your teacher will get to them.');
    return this.store.add('question', tutor, student, { text: asked, answer: '' }, this.iso());
  }
  answer(tutor, id, words) {
    this.own(id, 'question', { tutor });
    const said = text(words, 4000);
    need(said, 'Write the answer first.');
    this.store.save(id, { answer: said, answered: this.iso() });
  }

  /* The library: worksheets, notes and recordings kept elsewhere, linked from here */
  share(tutor, student, { title, url, what }) {
    const name = text(title, 100);
    need(name, 'Give it a title.');
    need(['Worksheet', 'Notes', 'Recording'].includes(what), 'Choose what it is.');
    if (student) this.mine(tutor, student);
    return this.store.add('resource', tutor, student || null, { title: name, url: safeLink(url), what }, this.iso());
  }
  unshare(tutor, id) { this.own(id, 'resource', { tutor }); this.store.remove(id); }
  /** What one student can open: theirs, and what each of their teachers shares with everyone. */
  library(student) {
    const teachers = new Set(this.book.entries().filter((e) => e.people.includes(student)).map((e) => e.tutor));
    return this.store.list('resource').filter((r) => r.student === student || (r.student === null && teachers.has(r.tutor))).reverse();
  }

  /* The teacher's own video room */
  room(tutor) { return this.store.list('room').find((r) => r.tutor === tutor)?.url ?? ''; }
  setRoom(tutor, url) {
    const old = this.store.list('room').find((r) => r.tutor === tutor);
    const link = text(url, 400) ? safeLink(url) : '';
    if (old) this.store.save(old.id, { url: link }); else this.store.add('room', tutor, null, { url: link }, this.iso());
  }

  /* Attendance, once a lesson has started */
  attend(tutor, key, student, state) {
    const e = this.book.entries().find((x) => x.key === key && x.tutor === tutor && x.people.includes(student));
    need(e && e.state !== 'cancelled' && e.kind !== 'meeting', 'That lesson isn’t on your calendar.');
    need(e.starts <= this.iso(), 'That lesson hasn’t started yet.');
    need(['here', 'missed'].includes(state), 'Choose here or missed.');
    const old = this.store.list('attendance').find((a) => a.key === key && a.student === student);
    if (old) this.store.save(old.id, { state }); else this.store.add('attendance', tutor, student, { key, state }, this.iso());
  }
  register() { return Object.fromEntries(this.store.list('attendance').map((a) => [`${a.key} ${a.student}`, a.state])); }

  /* A note for the family */
  writeHome(tutor, student, words) {
    this.mine(tutor, student);
    const said = text(words, 2000);
    need(said, 'Write the note first.');
    return this.store.add('note', tutor, student, { text: said }, this.iso());
  }

  /** The figures on the progress page. Averages are null until there's something to average. */
  progress(student) {
    const here = this.of('attendance', { student });
    const work = this.of('homework', { student });
    const tests = this.of('sitting', { student }).filter((s) => s.state === 'done');
    const percent = (a, b) => (b ? Math.round((100 * a) / b) : null);
    const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
    return {
      roll: here.map((a) => a.state),
      attended: here.filter((a) => a.state === 'here').length, lessons: here.length,
      attendance: percent(here.filter((a) => a.state === 'here').length, here.length),
      handed: work.filter((h) => h.state !== 'set').length, set: work.length,
      tests: tests.length, average: percent(sum(tests, (t) => t.score), sum(tests, (t) => t.outOf)),
    };
  }
}
