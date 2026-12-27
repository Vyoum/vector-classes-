// The teacher's and the student's dashboards. Each page is drawn here and each button comes
// here; the rules are in classroom.mjs and queue.mjs. No Node features: the preview runs
// this same file in the browser with made-up students.
import { rolls } from '../public/js/roll.js';
import { calendar, readParams } from './calendar.mjs';
import { Refused, need } from './refused.mjs';
import { button, counts, door, esc, no, page, pick, ring, yes } from './shell.mjs';
import { ZONES, show, toUtc, wall } from './time.mjs';

const TEACHER = [['/teacher', 'Today'], ['/teacher/calendar', 'Calendar'], ['/teacher/students', 'Students'], ['/teacher/homework', 'Homework'], ['/teacher/tests', 'Tests'], ['/teacher/questions', 'Questions'], ['/teacher/library', 'Library']];
const STUDENT = [['/student', 'Today'], ['/student/schedule', 'Schedule'], ['/student/homework', 'Homework'], ['/student/tests', 'Tests'], ['/student/questions', 'Questions'], ['/student/library', 'Library'], ['/student/progress', 'Progress']];
const WHAT = { lesson: 'One-to-one lesson', group: 'Small group', demo: 'Demo', meeting: 'Meeting' };

const day = (d) => new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).format(new Date(`${d}T00:00Z`));
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const area = (name, label, rows, more = '', value = '') => `<label>${label}<textarea name="${name}" rows="${rows}" ${more}>${esc(value)}</textarea></label>`;
const input = (name, label, type = 'text', more = '') => `<label>${label}<input type="${type}" name="${name}" ${more}></label>`;
/** What someone wrote: the student's in blue on ruled lines, the teacher's in red. */
const power = (text) => esc(text).replace(/\^(-?\d+)/g, (_, n) => `<sup>${n.replace('-', '−')}</sup>`); // 10^-3 as people write it
const pen = (text) => `<div class="student vic">${text.split('\n').filter((l) => l.trim()).map((l) => `<p>${power(l)}</p>`).join('')}</div>`;
const red = (text) => `<p class="tutor">${power(text)}</p>`;
const none = (text) => `<p class="soft">${text}</p>`;
const lines = (list, numbered = true) => `<ol class="qlist${numbered ? ' numbered' : ''}">${list.map((l) => `<li>${l}</li>`).join('')}</ol>`;
const line = (href, name, detail, end = '') => `<a href="${href}"><b>${esc(name)}</b><span>${detail}</span></a>${end ? `<div class="aft">${end}</div>` : ''}`;
const leader = (url, name, detail, end = '') => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a><i></i><span>${detail}</span>${end}</li>`;
const who = (list, chosen = []) => `<fieldset><legend>Who’s it for?</legend>${list.map((s) => `<label class="tick"><input type="checkbox" name="student" value="${s.id}"${chosen.includes(s.id) ? ' checked' : ''}> <span>${esc(s.name)}, ${esc(s.course)}</span></label>`).join('')}</fieldset>`;
const more = (title, body, open = false) => `<details class="more"${open ? ' open' : ''}><summary>${title}</summary>${body}</details>`;
const join = (url) => (url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Join</a>` : '');
const outOf = (n, all, big) => ring(`${rolls(n)}/${all}`, `${n} out of ${all}`, big);
const score = (s, big) => outOf(s.score, s.outOf, big);
const markOf = (h, big) => (h.mark === null || h.mark === undefined ? (big ? '' : 'Marked') : outOf(h.mark, h.outOf, big));
const LETTERS = 'ABCDEF';

/** A test's questions. With answers, it's marked: their choice ringed in blue, the marking in red beside it. */
const paper = (test, answers) => `<ol class="paper">${test.questions.map((q, i) => `<li class="sheet"><div><p class="ask">${esc(q.ask)}</p><ul>${q.options.map((o, j) => `<li class="letter${answers?.[i] === j ? ' chose' : ''}"><b>${LETTERS[j]}</b><span>${answers?.[i] === j ? '<span class="off">Chosen: </span>' : ''}${esc(o)}</span>${j === q.right ? `${yes}<span class="off">Right answer</span>` : answers?.[i] === j ? `${no}<span class="off">Not right</span>` : ''}</li>`).join('')}</ul></div>${q.why ? `<div class="side">${red(q.why)}</div>` : ''}</li>`).join('')}</ol>`;

/** A ruler from 0 to 100, with the average marked on it in red. */
const ruler = (value) => `<svg class="ruler" viewBox="0 0 400 44" role="img" aria-label="${value} percent">${`<path d="M8 26H392"/><path d="${Array.from({ length: 21 }, (_, i) => `M${8 + i * 19.2} 26V${i % 10 === 0 ? 14 : i % 2 === 0 ? 18 : 21}`).join('')}"/>`}<text x="8" y="41" text-anchor="middle">0</text><text x="200" y="41" text-anchor="middle">50</text><text x="388" y="41" text-anchor="middle">100</text><path class="at" d="M${(8 + value * 3.84).toFixed(1)} 3q1.5 11-.6 24"/></svg>`;
const progress = (p) => `<dl class="report"><div><dt>Lessons attended</dt><dd>${p.lessons ? `<span class="ticks" aria-hidden="true">${p.roll.slice(-16).map((s) => (s === 'here' ? yes : no)).join('')}</span><span>${rolls(p.attended)} of ${p.lessons}</span>` : '<span class="soft">None recorded yet</span>'}</dd></div>
<div><dt>Homework handed in</dt><dd>${p.set ? `<span class="ticks" aria-hidden="true">${Array.from({ length: Math.min(p.set, 16) }, (_, i) => `<u>${i < p.handed ? yes : ''}</u>`).join('')}</span><span>${rolls(p.handed)} of ${p.set}</span>` : '<span class="soft">None set yet</span>'}</dd></div>
<div><dt>Test average</dt><dd>${p.average === null ? '<span class="soft">No tests yet</span>' : `${ruler(p.average)}<span>${rolls(p.average)}% over ${plural(p.tests, 'test')}</span>`}</dd></div></dl>`;

export class Portal {
  /** `room` is a Classroom; `book` adds, moves and cancels lessons (the queue, or the preview's stand-in). */
  constructor(room, book, tutors, now) { Object.assign(this, { room, book, tutors, now }); }
  tutor(id) { return this.tutors.find((t) => t.id === id)?.name ?? id; }

  /* ---------- Teacher ---------- */
  teacher(me, path, params, opt = {}) {
    const { room, book } = this;
    const now = this.now(); const iso = now.toISOString();
    const [section = '', idText] = path;
    const id = Number(idText);
    const students = book.students(me.id);
    const name = (s) => students.find((x) => x.id === s)?.name ?? 'A former student';
    const at = readParams(params, now);
    const entries = book.entries();
    const frame = (title, body, here, margin = false) => page(title, body, { role: 'Teacher', nav: TEACHER, out: '/teacher/logout', here, margin, ...opt });
    const f = opt.filled ?? {};

    if (section === 'calendar') {
      const marks = room.register();
      const extra = (e) => (e.tutor !== me.id || e.state === 'cancelled' || e.kind === 'open' ? '' : e.starts > iso ? join(room.room(me.id)) : e.kind === 'meeting' ? '' : this.register(e, marks, '/teacher/calendar', params));
      return calendar({ me, tutors: this.tutors, entries, students, params: at, now, base: '/teacher/calendar', filled: opt.filled, extra }, { nav: TEACHER, ...opt });
    }
    if (section === 'students' && idText) {
      const s = students.find((x) => x.id === id);
      need(s, 'That student isn’t on your calendar.');
      const mine = { tutor: me.id, student: s.id };
      const work = room.of('homework', mine).reverse(); const sat = room.of('sitting', mine).reverse(); const asked = room.of('question', mine).reverse(); const notes = room.of('note', mine).reverse();
      const next = entries.find((e) => e.tutor === me.id && e.people.includes(s.id) && e.starts > iso && e.state !== 'cancelled');
      return frame(s.name, `<p class="lede">${esc(s.course)}, ${esc(s.year)}. ${next ? `Next lesson ${esc(show(next.starts, at.zone))}.` : 'Nothing booked yet.'}</p>
<div class="sheet"><section><h2>Progress</h2>${progress(room.progress(s.id))}<p class="go"><a href="/teacher/calendar?student=${s.id}">See the whole schedule</a></p></section>
<div class="side">${notes[0] ? `<p class="by">Last note home, ${day(wall(new Date(notes[0].created), at.zone).slice(0, 10))}</p>${red(notes[0].text)}` : '<p class="by">No notes home yet.</p>'}</div></div>
<div class="two"><section><h2>Homework</h2>${work.length ? lines(work.map((h) => line(`/teacher/homework/${h.id}`, h.title, `Due ${day(h.due)}`, h.state === 'marked' ? markOf(h) : h.state === 'handed' ? '<b class="hot">To mark</b>' : 'Not in yet'))) : none('None set yet.')}<p class="go"><a href="/teacher/homework?for=${s.id}">Set homework</a></p></section>
<section><h2>Tests</h2>${sat.length ? lines(sat.map((t) => line(`/teacher/tests/${t.test}`, t.title, t.state === 'done' ? 'Done' : `Due ${day(t.due)}`, t.state === 'done' ? score(t) : 'Not done yet'))) : none('None given yet.')}</section></div>
${asked.length ? `<section><h2>Questions</h2>${lines(asked.map((q) => line('/teacher/questions', q.text, q.answer ? 'Answered' : 'Waiting for you')))}</section>` : ''}
<section><h2>Write a note home</h2>${button(`/teacher/students/${s.id}/note`, 'Send note', area('text', 'The family sees it on the student’s dashboard', 3, 'class="red" maxlength="2000" required'))}${notes.length > 1 ? more('Earlier notes', `<div>${notes.slice(1).map((n) => `<div class="block"><p class="by">${day(wall(new Date(n.created), at.zone).slice(0, 10))}</p>${red(n.text)}</div>`).join('')}</div>`) : ''}</section>`, 'Students', true);
    }
    if (section === 'students') return frame('Students', students.length ? `<div class="scroll" tabindex="0" role="region" aria-label="Students"><table class="cards"><tr><th>Student</th><th>Course</th><th>Next lesson</th><th>Attended</th><th>Homework in</th><th>Test average</th></tr>${students.map((s) => {
      const p = room.progress(s.id); const next = entries.find((e) => e.tutor === me.id && e.people.includes(s.id) && e.starts > iso && e.state !== 'cancelled' && e.kind !== 'meeting');
      return `<tr><td><a href="/teacher/students/${s.id}">${esc(s.name)}</a></td><td>${esc(s.course)}, ${esc(s.year)}</td><td>${next ? esc(show(next.starts, at.zone)) : 'None booked'}</td><td>${p.lessons ? `${rolls(p.attended)} of ${p.lessons}` : ''}</td><td>${p.set ? `${rolls(p.handed)} of ${p.set}` : ''}</td><td>${p.average === null ? '' : `${rolls(p.average)}%`}</td></tr>`;
    }).join('')}</table></div>` : none('Students appear here once they have a demo, lesson or group with you.'), 'Students');

    if (section === 'homework' && idText) {
      const h = room.own(id, 'homework', { tutor: me.id });
      return frame(h.title, `<p class="lede">For ${esc(name(h.student))}, due ${day(h.due)}.</p><section><h2>What you set</h2><p class="text">${esc(h.body)}</p></section>
<div class="sheet"><section><h2>${esc(name(h.student))}’s answer</h2>${h.answer ? pen(h.answer) : none('Not handed in yet.')}</section>
${h.state === 'set' ? '' : `<div class="side">${h.state === 'marked' ? `<div class="grade">${markOf(h, true)}</div>${h.feedback ? red(h.feedback) : ''}` : ''}${((form) => (h.state === 'marked' ? more('Change the marking', form) : form))(button(`/teacher/homework/${h.id}/mark`, 'Save marking', `${area('feedback', 'Your feedback', 5, 'class="red" maxlength="4000"', h.feedback)}<div class="pair marks-in">${input('mark', 'Mark (optional)', 'number', `min="0" max="200" step="0.5" value="${esc(h.mark ?? '')}"`)}${input('outOf', 'Out of', 'number', `min="1" max="200" value="${esc(h.outOf ?? 10)}"`)}</div>`))}</div>`}</div>`, 'Homework', true);
    }
    if (section === 'homework') {
      const all = room.of('homework', { tutor: me.id }).reverse();
      const show3 = (list, end) => lines(list.map((h) => line(`/teacher/homework/${h.id}`, h.title, `${esc(name(h.student))}, due ${day(h.due)}`, end(h))));
      const [todo, out, done] = ['handed', 'set', 'marked'].map((s) => all.filter((h) => h.state === s));
      return frame('Homework', `${counts([['To mark', todo.length], ['Not in yet', out.length], ['Marked', done.length]])}
<section><h2>To mark</h2>${todo.length ? show3(todo, () => '<b class="hot">To mark</b>') : none('Nothing’s waiting.')}</section>
${more('Set homework', students.length ? button('/teacher/homework/new/set', 'Set homework', `${who(students, [Number(params.get('for')) || 0, ...(f.student ?? []).map(Number)])}${input('title', 'Title', 'text', `maxlength="100" value="${esc(f.title)}" required`)}${area('body', 'What to do', 6, 'maxlength="4000" required', f.body)}${input('due', 'Due', 'date', `value="${esc(f.due)}" required`)}`) : none('You need a student first.'), !!params.get('for') || !!f.title)}
${out.length ? `<section><h2>Not in yet</h2>${show3(out, (h) => (h.due < at.today ? 'Late' : ''))}</section>` : ''}${done.length ? `<section><h2>Marked</h2>${show3(done, markOf)}</section>` : ''}`, 'Homework');
    }
    if (section === 'tests' && idText) {
      const t = room.own(id, 'test', { tutor: me.id });
      const given = room.of('sitting', { tutor: me.id }).filter((s) => s.test === t.id);
      const left = students.filter((s) => !given.some((g) => g.student === s.id));
      return frame(t.title, `<p class="lede">${plural(t.questions.length, 'question')}. It marks itself as soon as a student finishes.</p>
<section><h2>Results</h2>${given.length ? lines(given.map((g) => line(`/teacher/students/${g.student}`, name(g.student), g.state === 'done' ? `Done${g.score < g.outOf ? `. Missed question${g.outOf - g.score > 1 ? 's' : ''} ${t.questions.map((q, i) => (q.right === g.answers[i] ? 0 : i + 1)).filter(Boolean).join(', ')}` : ''}` : `Due ${day(g.due)}`, g.state === 'done' ? score(g) : 'Not done yet'))) : none('Nobody has this test yet.')}</section>
${left.length ? more('Give this test', button(`/teacher/tests/${t.id}/give`, 'Give test', `${who(left)}${input('due', 'Due', 'date', 'required')}`), !given.length) : ''}
<section><h2>The questions</h2>${paper(t)}</section>`, 'Tests', true);
    }
    if (section === 'tests') {
      const tests = room.of('test', { tutor: me.id }).reverse(); const sat = room.of('sitting', { tutor: me.id });
      return frame('Tests', `${tests.length ? lines(tests.map((t) => { const g = sat.filter((s) => s.test === t.id); return line(`/teacher/tests/${t.id}`, t.title, plural(t.questions.length, 'question'), g.length ? `${rolls(g.filter((s) => s.state === 'done').length)} of ${g.length} done` : 'Not given yet'); })) : none('No tests yet.')}
${more('Write a test', `<p>Type each question, then its answers on lines that start with a dash. Put a star on the right one. A line that starts with a question mark explains the answer. Leave a blank line between questions.</p>${button('/teacher/tests/new/write', 'Save test', `${input('title', 'Title', 'text', `maxlength="100" value="${esc(f.title)}" required`)}${area('typed', 'Questions', 12, 'maxlength="12000" required spellcheck="true"', f.typed ?? '')}`)}<p>For example:</p><pre>What’s the SI unit of force?\n- joule\n* newton\n- watt\n? A joule is a newton metre, so it’s energy.</pre>`, !tests.length || !!f.typed)}`, 'Tests');
    }
    if (section === 'questions') {
      const all = room.of('question', { tutor: me.id }).reverse();
      const waiting = all.filter((q) => !q.answer).reverse(); const done = all.filter((q) => q.answer);
      return frame('Questions', `<p class="lede">What students have asked between lessons. The family can read these too.</p><section><h2>Waiting for you</h2>${waiting.length ? waiting.map((q) => `<div class="sheet block"><div><p class="by">${esc(name(q.student))}</p>${pen(q.text)}</div><div class="side">${button(`/teacher/questions/${q.id}/answer`, 'Send answer', area('text', 'Your answer', 3, 'class="red" maxlength="4000" required'))}</div></div>`).join('') : none('Nothing’s waiting.')}</section>
${done.length ? `<section><h2>Answered</h2>${done.map((q) => `<div class="sheet block"><div><p class="by">${esc(name(q.student))}</p>${pen(q.text)}</div><div class="side">${red(q.answer)}</div></div>`).join('')}</section>` : ''}`, 'Questions', true);
    }
    if (section === 'library') {
      const all = room.of('resource', { tutor: me.id }).reverse(); const url = room.room(me.id);
      return frame('Library', `<section><h2>Your video room</h2><p>${url ? `Students join your lessons at <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(new URL(url).host)}</a>.` : 'Add the link to your Zoom, Google Meet or Teams room, and a Join button appears beside every lesson.'} Keep the waiting room on, so you choose who comes in.</p>${more(url ? 'Change the link' : 'Add the link', button('/teacher/library/room/room', 'Save link', input('url', 'Meeting link', 'url', `maxlength="400" placeholder="https://" value="${esc(url)}"`)), !url)}</section>
<section><h2>Worksheets, notes and recordings</h2>${all.length ? `<ul class="leaders">${all.map((r) => leader(r.url, r.title, `${r.what}, ${r.student ? `for ${esc(name(r.student))}` : 'for everyone'}`, `<form method="post" action="/teacher/library/${r.id}/remove"><button class="as-link" aria-label="Remove ${esc(r.title)}">Remove</button></form>`)).join('')}</ul>` : none('Nothing shared yet.')}
${more('Share something', `<p>Put the file in your Drive or OneDrive, then paste its link here. Share it with only the people it’s for.</p>${button('/teacher/library/new/share', 'Share', `${input('title', 'Title', 'text', 'maxlength="100" required')}${pick('what', 'What is it?', ['Worksheet', 'Notes', 'Recording'])}${input('url', 'Link', 'url', 'maxlength="400" placeholder="https://" required')}<label>Who’s it for?<select name="student"><option value="">All my students</option>${students.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>`)}`)}</section>`, 'Library');
    }
    need(!section, 'That page isn’t here.');

    /* Today */
    const marks = room.register(); const url = room.room(me.id);
    const mine = entries.filter((e) => e.tutor === me.id && e.state !== 'cancelled' && e.kind !== 'open');
    const dayOf = (e) => wall(new Date(e.starts), at.zone).slice(0, 10);
    const ending = (e) => new Date(Date.parse(e.starts) + e.minutes * 6e4).toISOString();
    const today = mine.filter((e) => dayOf(e) === at.today); const later = mine.filter((e) => dayOf(e) > at.today).slice(0, 5);
    const toMark = room.of('homework', { tutor: me.id }).filter((h) => h.state === 'handed'); const asked = room.of('question', { tutor: me.id }).filter((q) => !q.answer);
    const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString();
    const roll = mine.filter((e) => e.kind !== 'meeting' && e.starts <= iso && e.starts > weekAgo && e.people.some((p) => !marks[`${e.key} ${p}`])).reverse();
    const what = (e) => (e.kind === 'meeting' ? e.title : e.kind === 'group' ? `Group: ${e.title}` : `${e.kind === 'demo' ? 'Demo: ' : ''}${e.names[0]}`);
    const row = (e, end) => line(`/teacher/calendar?day=${dayOf(e)}&amp;item=${e.key}#item`, what(e), `${esc(show(e.starts, at.zone))}, ${e.minutes} minutes`, end);
    return frame(day(at.today), `${counts([['On today', today.length], ['To mark', toMark.length], ['Questions', asked.length]])}
<div class="two"><section><h2>Today</h2>${today.length ? lines(today.map((e) => row(e, ending(e) > iso ? join(url) : 'Done')), false) : none('Nothing on today.')}<h2>Next</h2>${later.length ? lines(later.map((e) => row(e)), false) : none('Nothing booked after today.')}<p class="go"><a href="/teacher/calendar">Open the calendar</a></p></section>
<section><h2>Waiting for you</h2>${toMark.length + asked.length ? lines([...toMark.map((h) => line(`/teacher/homework/${h.id}`, h.title, `${esc(name(h.student))} handed this in`, '<b class="hot">To mark</b>')), ...asked.map((q) => line('/teacher/questions', q.text, `${esc(name(q.student))} asked`, '<b class="hot">To answer</b>'))]) : none('Nothing’s waiting.')}
${roll.length ? `<h2>Who came?</h2>${roll.slice(0, 6).map((e) => `<div class="block"><p class="by">${esc(what(e))}, ${esc(show(e.starts, at.zone))}</p>${this.register(e, marks, '/teacher', params)}</div>`).join('')}` : ''}</section></div>`, 'Today');
  }

  /** Here or missed, for each student in a lesson that has started. */
  register(e, marks, back, params) {
    return `<ul class="roll-call">${e.people.map((p, i) => { const is = marks[`${e.key} ${p}`]; return `<li><span>${esc(e.names[i])}</span><form method="post" action="/teacher/attendance/${e.key}/mark"><input type="hidden" name="student" value="${p}"><input type="hidden" name="to" value="${esc(back)}"><input type="hidden" name="back" value="${esc(params.toString())}"><button name="state" value="here" class="quiet"${is === 'here' ? ' aria-pressed="true"' : ''}>${is === 'here' ? yes : ''}Here</button><button name="state" value="missed" class="quiet"${is === 'missed' ? ' aria-pressed="true"' : ''}>${is === 'missed' ? no : ''}Missed</button></form></li>`; }).join('')}</ul>`;
  }

  /** Do what a teacher's button asks, and say where to go next. */
  teacherDoes(me, path, form) {
    const { room, book } = this;
    const [section, idText, action] = path;
    const id = Number(idText); const get = (k) => form.get(k) ?? ''; const yes = (k) => form.get(k) === 'yes';
    const students = form.getAll('student').map(Number).filter(Boolean);
    if (section === 'calendar') return this.calendarDoes(me, idText, form, '/teacher/calendar');
    const does = {
      homework: {
        set: () => { room.setHomework(me.id, students, { title: get('title'), body: get('body'), due: get('due') }); return '/teacher/homework'; },
        mark: () => { room.mark(me.id, id, { mark: get('mark'), outOf: get('outOf'), feedback: get('feedback') }); return `/teacher/homework/${id}`; },
      },
      tests: {
        write: () => `/teacher/tests/${room.writeTest(me.id, { title: get('title'), typed: get('typed') })}`,
        give: () => { room.giveTest(me.id, id, students, get('due')); return `/teacher/tests/${id}`; },
      },
      questions: { answer: () => { room.answer(me.id, id, get('text')); return '/teacher/questions'; } },
      library: {
        share: () => { room.share(me.id, students[0], { title: get('title'), url: get('url'), what: get('what') }); return '/teacher/library'; },
        remove: () => { room.unshare(me.id, id); return '/teacher/library'; },
        room: () => { room.setRoom(me.id, get('url')); return '/teacher/library'; },
      },
      students: { note: () => { room.writeHome(me.id, id, get('text')); return `/teacher/students/${id}`; } },
      attendance: { mark: () => { room.attend(me.id, idText, students[0], get('state')); return get('to') === '/teacher/calendar' ? `/teacher/calendar?${new URLSearchParams(get('back'))}` : '/teacher'; } },
    };
    need(Object.hasOwn(does, section ?? '') && Object.hasOwn(does[section], action ?? ''), 'That page isn’t here.');
    return does[section][action]();
  }

  /** The calendar's three buttons, for a teacher and for the desk (which has no `me`). */
  calendarDoes(me, action, form, base) {
    const { book } = this;
    const asked = new URLSearchParams(form.get('back') ?? '');
    const at = readParams(asked, this.now());
    const yes = (k) => form.get(k) === 'yes'; const id = Number(form.get('id'));
    const starts = () => { try { return toUtc(form.get('starts') ?? '', at.zone); } catch (e) { throw new Refused(e.message); } };
    let item = '';
    if (action === 'add') {
      const student = Number(form.get('student')) || null;
      need(!me || !student || book.students(me.id).some((s) => s.id === student), 'That student isn’t on your calendar.');
      item = `event-${book.addEvent({ kind: form.get('kind'), tutor: me?.id ?? this.tutors.find((t) => t.id === form.get('who'))?.id, student, title: form.get('title'), starts: starts(), minutes: Number(form.get('minutes')), weeks: Number(form.get('weeks')), zone: at.zone }, { agreed: yes('agreed') })}`;
    } else if (action === 'move') { book.moveEvent(id, starts(), { agreed: yes('agreed'), tutor: me?.id }); item = `event-${id}`; }
    else if (action === 'cancel') book.cancelEvent(id, { later: yes('later'), told: yes('told'), tutor: me?.id });
    else throw new Refused('That page isn’t here.');
    const to = new URLSearchParams();
    for (const k of ['clock', 'view', 'day', 'student', 'tutor']) if (asked.get(k)) to.set(k, asked.get(k));
    if (item) { to.set('day', form.get('starts').slice(0, 10)); to.set('item', item); }
    return `${base}?${to}`;
  }

  /* ---------- Student ---------- */
  student(me, path, params, opt = {}) {
    const { room, book } = this;
    const now = this.now(); const iso = now.toISOString();
    const [section = '', idText] = path;
    const id = Number(idText);
    const mine = { student: me.id };
    const entries = book.entries().filter((e) => e.people.includes(me.id));
    const teachers = [...new Set(entries.map((e) => e.tutor))].map((t) => [t, this.tutor(t)]);
    const today = wall(now, me.zone).slice(0, 10);
    const frame = (title, body, here, margin = false) => page(title, body, { role: 'Student', nav: STUDENT, out: '/student/logout', look: 'pupil', here, margin, ...opt });
    const f = opt.filled ?? {};

    if (section === 'schedule') return calendar({ pupil: me, tutors: this.tutors, entries, students: [], params: { ...readParams(params, now), zone: me.zone, today, day: params.get('day') ? readParams(params, now).day : today }, now, base: '/student/schedule', extra: (e) => (e.starts > iso && e.state !== 'cancelled' ? join(room.room(e.tutor)) : '') }, { nav: STUDENT, ...opt });
    if (section === 'homework' && idText) {
      const h = room.own(id, 'homework', mine);
      return frame(h.title, `<p class="lede">From ${esc(this.tutor(h.tutor))}, due ${day(h.due)}.</p><section><h2>What to do</h2><p class="text">${esc(h.body)}</p></section>
${h.state === 'marked' ? `<div class="sheet"><section><h2>Your answer</h2>${pen(h.answer)}</section><div class="side"><div class="grade">${markOf(h, true)}</div>${h.feedback ? red(h.feedback) : ''}</div></div>`
    : `<section><h2>Your answer</h2>${h.state === 'handed' ? '<p>Handed in. You can still change it until it’s marked.</p>' : ''}${button(`/student/homework/${h.id}/hand-in`, h.state === 'handed' ? 'Hand in again' : 'Hand in', area('answer', 'Show your working', 9, 'class="blue" maxlength="8000" required', f.answer ?? h.answer))}</section>`}`, 'Homework', h.state === 'marked');
    }
    if (section === 'homework') {
      const all = room.of('homework', mine).reverse();
      const todo = all.filter((h) => h.state === 'set').sort((a, b) => a.due.localeCompare(b.due)); const rest = all.filter((h) => h.state !== 'set');
      return frame('Homework', `<section><h2>To do</h2>${todo.length ? lines(todo.map((h) => line(`/student/homework/${h.id}`, h.title, `Due ${day(h.due)}`, h.due < today ? '<b class="hot">Late</b>' : ''))) : red('All done.')}</section>${rest.length ? `<section><h2>Handed in</h2>${lines(rest.map((h) => line(`/student/homework/${h.id}`, h.title, `Due ${day(h.due)}`, h.state === 'marked' ? markOf(h) : 'Being marked')))}</section>` : ''}`, 'Homework');
    }
    if (section === 'tests' && idText) {
      const s = room.own(id, 'sitting', mine); const t = room.store.get(s.test);
      if (s.state === 'done') return frame(s.title, `<div class="grade">${score(s, true)}</div>${paper(t, s.answers)}`, 'Tests', true);
      return frame(s.title, `<p class="lede">${plural(t.questions.length, 'question')}, due ${day(s.due)}. There’s no clock, and you can only send it once.</p><form method="post" action="/student/tests/${s.id}/finish"><ol class="paper">${t.questions.map((q, i) => `<li><fieldset><legend class="ask">${esc(q.ask)}</legend>${q.options.map((o, j) => `<label class="letter"><input type="radio" name="q${i}" value="${j}" required${f[`q${i}`] === String(j) ? ' checked' : ''}><b aria-hidden="true">${LETTERS[j]}</b><span>${esc(o)}</span></label>`).join('')}</fieldset></li>`).join('')}</ol><button>Finish and mark it</button></form>`, 'Tests');
    }
    if (section === 'tests') {
      const all = room.of('sitting', mine).reverse(); const todo = all.filter((s) => s.state === 'set'); const done = all.filter((s) => s.state === 'done');
      return frame('Tests', `<section><h2>To do</h2>${todo.length ? lines(todo.map((s) => line(`/student/tests/${s.id}`, s.title, `${plural(s.outOf, 'question')}, due ${day(s.due)}`))) : none('No tests waiting.')}</section>${done.length ? `<section><h2>Results</h2>${lines(done.map((s) => line(`/student/tests/${s.id}`, s.title, 'See the answers', score(s))))}</section>` : ''}`, 'Tests');
    }
    if (section === 'questions') {
      const all = room.of('question', mine).reverse();
      return frame('Questions', `<p class="lede">Stuck between lessons? Ask here, and your teacher will write back.</p>${teachers.length ? button('/student/questions/new/ask', 'Ask', `${teachers.length > 1 ? pick('tutor', 'Who’s it for?', teachers) : `<input type="hidden" name="tutor" value="${teachers[0][0]}">`}${area('text', 'Your question', 4, 'class="blue" maxlength="2000" required', f.text ?? '')}`) : none('You can ask once your first lesson is booked.')}
${all.length ? `<section><h2>What you’ve asked</h2>${all.map((q) => `<div class="sheet block"><div><p class="by">To ${esc(this.tutor(q.tutor))}</p>${pen(q.text)}</div><div class="side">${q.answer ? red(q.answer) : none('Waiting for an answer.')}</div></div>`).join('')}</section>` : ''}`, 'Questions', true);
    }
    if (section === 'library') {
      const all = room.library(me.id);
      return frame('Library', all.length ? ['Worksheet', 'Notes', 'Recording'].filter((w) => all.some((r) => r.what === w)).map((w) => `<section><h2>${{ Worksheet: 'Worksheets', Notes: 'Notes', Recording: 'Recordings' }[w]}</h2><ul class="leaders">${all.filter((r) => r.what === w).map((r) => leader(r.url, r.title, esc(this.tutor(r.tutor)))).join('')}</ul></section>`).join('') : none('Your teacher hasn’t shared anything yet.'), 'Library');
    }
    if (section === 'progress') {
      const done = room.of('sitting', mine).filter((s) => s.state === 'done'); const notes = room.of('note', mine).reverse();
      return frame('Progress', `<div class="sheet"><section><h2>So far</h2>${progress(room.progress(me.id))}</section><div class="side">${notes.length ? notes.map((n) => `<p class="by">${esc(this.tutor(n.tutor))}, ${day(wall(new Date(n.created), me.zone).slice(0, 10))}</p>${red(n.text)}`).join('') : '<p class="by">Notes home from your teacher appear here.</p>'}</div></div>${done.length ? `<section><h2>Test by test</h2>${lines(done.map((s) => line(`/student/tests/${s.id}`, s.title, `Done ${day(wall(new Date(s.done), me.zone).slice(0, 10))}`, score(s))))}</section>` : ''}`, 'Progress', true);
    }
    need(!section, 'That page isn’t here.');

    /* Today */
    const over = (e) => new Date(Date.parse(e.starts) + e.minutes * 6e4).toISOString() <= iso;
    const next = entries.filter((e) => e.state !== 'cancelled' && !over(e));
    const homework = room.of('homework', mine).filter((h) => h.state === 'set').sort((a, b) => a.due.localeCompare(b.due)); const tests = room.of('sitting', mine).filter((s) => s.state === 'set');
    const back = [...room.of('homework', mine).filter((h) => h.state === 'marked').map((h) => [h.marked, line(`/student/homework/${h.id}`, h.title, 'Homework marked', markOf(h))]), ...room.of('question', mine).filter((q) => q.answer).map((q) => [q.answered, line('/student/questions', q.text, `${esc(this.tutor(q.tutor))} answered`)])].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 3);
    const label = (e) => (e.kind === 'meeting' ? e.title : e.kind === 'group' ? `Group: ${e.title}` : WHAT[e.kind]);
    const n = next[0]; const note = room.of('note', mine).at(-1);
    return frame(`Hello, ${me.name}`, `<div class="sheet"><section class="next-up"><h2>${n ? 'Next up' : 'Nothing booked yet'}</h2>${n ? `<p class="when">${esc(show(n.starts, me.zone))}</p><p>${esc(label(n))} with ${esc(this.tutor(n.tutor))}, ${n.minutes} minutes.</p>${join(room.room(n.tutor))}` : '<p>Your next lesson shows here as soon as it’s booked.</p>'}</section>
<div class="side">${note ? `<p class="by">From ${esc(this.tutor(note.tutor))}</p>${red(note.text)}` : ''}</div></div>
<div class="two"><section><h2>To do</h2>${homework.length + tests.length ? lines([...homework.map((h) => line(`/student/homework/${h.id}`, h.title, `Homework, due ${day(h.due)}`, h.due < today ? '<b class="hot">Late</b>' : '')), ...tests.map((s) => line(`/student/tests/${s.id}`, s.title, `Test, due ${day(s.due)}`))]) : red('Nothing to do. Enjoy it.')}</section>
<section><h2>Back from your teacher</h2>${back.length ? lines(back.map((b) => b[1])) : none('Nothing new.')}</section></div>
${next.length > 1 ? `<section><h2>After that</h2>${lines(next.slice(1, 5).map((e) => line('/student/schedule', label(e), `${esc(show(e.starts, me.zone))}, with ${esc(this.tutor(e.tutor))}`)), false)}<p class="go"><a href="/student/schedule">See the whole schedule</a></p></section>` : ''}`, 'Today', true);
  }

  studentDoes(me, path, form) {
    const [section, idText, action] = path; const id = Number(idText);
    const does = {
      homework: { 'hand-in': () => { this.room.handIn(me.id, id, form.get('answer')); return `/student/homework/${id}`; } },
      tests: { finish: () => { const n = this.room.own(id, 'sitting', { student: me.id }).outOf; this.room.sit(me.id, id, Array.from({ length: n }, (_, i) => (form.get(`q${i}`) === null ? -1 : Number(form.get(`q${i}`))))); return `/student/tests/${id}`; } },
      questions: { ask: () => { this.room.ask(me.id, form.get('tutor'), form.get('text')); return '/student/questions'; } },
    };
    need(Object.hasOwn(does, section ?? '') && Object.hasOwn(does[section], action ?? ''), 'That page isn’t here.');
    return does[section][action]();
  }
}

/** Which page to show again when something typed was refused, with the words still in it. */
export function again(path, form) {
  const [section, id, action] = path;
  const filled = Object.fromEntries([...form.keys()].map((k) => [k, k === 'student' ? form.getAll(k) : form.get(k)]));
  if (section === 'calendar') return { path: ['calendar'], params: new URLSearchParams(form.get('back') ?? ''), filled: id === 'add' ? { ...filled, student: form.get('student') } : undefined, item: id === 'add' ? '' : `event-${Number(form.get('id'))}` };
  return { path: ['new', 'room'].includes(id) || ['answer', 'remove'].includes(action) || section === 'attendance' ? (section === 'attendance' ? [] : [section]) : [section, id], params: new URLSearchParams(), filled };
}

export const studentLogin = (error) => door('Your lessons', 'student', 'Your key', 'Open my dashboard', ['Use the key we emailed when your lessons were booked.', 'Parents and students share it, so a parent can see everything here.', 'Lost it? Email us and we’ll send a new one.'], error);
