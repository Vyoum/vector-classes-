// The calendar page: a teacher's week or month, one student's whole schedule, and the
// forms to add, move or cancel. It only draws what it's given; the rules are in queue.mjs.
// No Node features here: the preview runs this same file in the browser.
import { rolls } from '../public/js/roll.js';
import { counts, door, esc, options, page, tick } from './shell.mjs';
import { ZONES, addDays, show, wall } from './time.mjs';

const KIND = { lesson: 'One-to-one lesson', group: 'Small group', demo: 'Demo', meeting: 'Meeting', open: 'Open for a demo' };
const CLOCK = { India: 'India', London: 'London', Sydney: 'Sydney and Melbourne', Brisbane: 'Brisbane' };

/** Read the page's address. Anything odd falls back to this week, on India's clock. */
export function readParams(p, now) {
  const clock = Object.hasOwn(ZONES, p.get('clock') ?? '') ? p.get('clock') : 'India';
  const today = wall(now, ZONES[clock]).slice(0, 10);
  const day = p.get('day') ?? '';
  return {
    clock, zone: ZONES[clock], today,
    view: p.get('view') === 'month' ? 'month' : 'week',
    day: /^20\d\d-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day)) && addDays(day, 0) === day ? day : today,
    student: Number(p.get('student')) || 0,
    item: /^[a-z]+-\d+$/.test(p.get('item') ?? '') ? p.get('item') : '',
    tutor: p.get('tutor') ?? '',
  };
}

const monday = (day) => addDays(day, -((new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7));
const nice = (day, opts) => new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', ...opts }).format(new Date(`${day}T00:00Z`));
const clockTime = (iso, zone) => new Intl.DateTimeFormat('en-AU', { timeZone: zone, hour: 'numeric', minute: '2-digit' }).format(new Date(iso)).replace(/[\s\u202f]/g, ' ');
const mins = (iso, zone) => { const [h, m] = wall(new Date(iso), zone).slice(11).split(':'); return h * 60 + +m; };
const end = (e) => new Date(Date.parse(e.starts) + e.minutes * 6e4).toISOString();
const hours = (list) => String(Math.round(list.reduce((n, e) => n + e.minutes, 0) / 6) / 10);

/** Side by side, when two teachers' entries share a time. */
function lanes(list) {
  const out = new Map();
  let run = []; let until = 0;
  const close = () => { const n = Math.max(0, ...run.map((e) => out.get(e).lane)) + 1; for (const e of run) out.get(e).of = n; run = []; };
  for (const e of list) {
    const a = Date.parse(e.starts);
    if (a >= until) close();
    const busy = new Set(run.filter((x) => Date.parse(end(x)) > a).map((x) => out.get(x).lane));
    let lane = 0; while (busy.has(lane)) lane++;
    out.set(e, { lane, of: 1 }); run.push(e); until = Math.max(until, Date.parse(end(e)));
  }
  close();
  return out;
}

/**
 * @param me      the teacher looking, or null at the desk
 * @param pupil   the student looking: only their own lessons, on their own clock, with nothing to change
 * @param entries everything from queue.entries(); this picks what to show
 * @param students the ones this person may book; `listed` is the shorter list beside the calendar
 * @param base    '/teacher' or '/desk/calendar'
 * @param filled  what was typed, after an error
 */
export function calendar({ me = null, pupil = null, tutors, entries, students, listed = students, params: at, now, base, filled = {}, extra = () => '', foot = '' }, opt = {}) {
  const { zone, clock, view, today } = at;
  const iso = now.toISOString();
  const who = Object.fromEntries(students.map((s) => [s.id, s]));
  const student = who[at.student] ?? null;
  const tutor = me ?? tutors.find((t) => t.id === at.tutor) ?? null; // null at the desk: everyone
  const teacher = (id) => tutors.find((t) => t.id === id)?.name ?? id;
  const link = (over) => {
    const q = { clock: clock === 'India' ? '' : clock, view: view === 'week' ? '' : view, day: at.day === today ? '' : at.day, student: student?.id ?? '', tutor: me ? '' : tutor?.id ?? '', ...over };
    const text = new URLSearchParams(Object.entries(q).filter(([, v]) => v)).toString();
    return esc(text ? `${base}?${text}` : base);
  };
  const query = link({}).split('?')[1] ?? '';
  const back = `<input type="hidden" name="back" value="${query}">`;

  // A teacher's own entries, plus the chosen student's lessons with anyone else (to look at, not to change).
  const theirs = (e) => student && e.people.includes(student.id);
  const seen = entries.filter((e) => !tutor || e.tutor === tutor.id || theirs(e));
  const shown = seen.filter((e) => e.state !== 'cancelled' && (!student || theirs(e) || (e.kind === 'meeting' && !e.people.length)));
  const other = (e) => me && e.tutor !== me.id;
  const title = (e) => {
    if (pupil) return e.kind === 'group' ? `Group: ${e.title}` : e.kind === 'meeting' ? e.title : e.kind === 'demo' ? 'Demo' : 'Lesson';
    if (other(e)) return `${KIND[e.kind]} with ${teacher(e.tutor)}`;
    if (e.kind === 'open') return KIND.open;
    if (e.kind === 'group') return `Group: ${e.title}`;
    if (e.kind === 'demo') return `Demo: ${e.names[0]}`;
    if (e.kind === 'meeting') return e.title;
    return e.names[0];
  };
  const course = (e) => (e.kind === 'lesson' || e.kind === 'demo' ? who[e.people[0]]?.course ?? '' : '');
  const entry = (e, style = '', long = 60) => {
    const more = [course(e), !tutor && `${pupil ? 'With ' : ''}${teacher(e.tutor)}`, e.state === 'unsure' && 'Not confirmed yet'].filter(Boolean).join(', ');
    return `<a class="ev ${e.kind}${student && !theirs(e) ? ' aside' : ''}${e.starts < iso ? ' past' : ''}${long < 40 ? ' short' : ''}${long < 25 ? ' tiny' : ''}${at.item === e.key ? ' on' : ''}"${style ? ` style="${style}"` : ''} href="${link({ item: e.key })}#item"><b>${esc(title(e))}</b><time datetime="${e.starts}">${clockTime(e.starts, zone)}<i> to ${clockTime(end(e), zone)}</i></time>${more ? `<small>${esc(more)}</small>` : ''}</a>`;
  };

  const first = view === 'week' ? monday(at.day) : monday(`${at.day.slice(0, 7)}-01`);
  const nextMonth = addDays(`${at.day.slice(0, 7)}-28`, 4).slice(0, 7);
  const count = view === 'week' ? 7 : Math.ceil((Date.parse(`${nextMonth}-01`) - Date.parse(first)) / 6048e5) * 7;
  const days = Array.from({ length: count }, (_, i) => addDays(first, i));
  const byDay = Object.fromEntries(days.map((d) => [d, []]));
  for (const e of shown) byDay[wall(new Date(e.starts), zone).slice(0, 10)]?.push(e);
  const inView = view === 'week' ? days.flatMap((d) => byDay[d]) : days.filter((d) => d.startsWith(at.day.slice(0, 7))).flatMap((d) => byDay[d]);
  const teaching = inView.filter((e) => e.kind !== 'meeting' && e.kind !== 'open');
  const meetings = inView.filter((e) => e.kind === 'meeting');

  const head = (d) => `<h2${d === today ? ' class="today"' : ''}><span>${nice(d, { weekday: 'short' })}</span> <b>${Number(d.slice(8))}${d === today ? '<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M22 9C44 0 90 3 96 27C100 49 68 58 43 57C15 56 1 43 5 26C9 11 33 3 63 6"/></svg>' : ''}</b><span class="long"> ${nice(d, { month: 'long' })}</span>${d === today ? '<span class="off"> (today)</span>' : ''}</h2>`;
  let grid;
  if (view === 'week') {
    const all = days.flatMap((d) => byDay[d]);
    let from = Math.min(10 * 60, ...all.map((e) => mins(e.starts, zone)));
    let to = Math.max(17 * 60, ...all.map((e) => Math.min(1440, mins(e.starts, zone) + e.minutes)));
    from = Math.floor(from / 60); to = Math.ceil(to / 60);
    grid = `<div class="week" style="--rows:${to - from}"><div class="hours" aria-hidden="true">${Array.from({ length: to - from }, (_, i) => `<span>${((from + i + 11) % 12) + 1} ${from + i < 12 ? 'am' : 'pm'}</span>`).join('')}</div>${days.map((d) => {
      const side = lanes(byDay[d]);
      return `<section class="day${byDay[d].length ? '' : ' none'}">${head(d)}<div class="lines">${byDay[d].map((e) => { const a = mins(e.starts, zone); const { lane, of } = side.get(e); return entry(e, `--top:${((a - from * 60) / 60).toFixed(3)};--long:${(Math.min(e.minutes, 1440 - a) / 60).toFixed(3)};--lane:${lane};--of:${of}`, e.minutes); }).join('')}</div></section>`;
    }).join('')}</div>`;
  } else {
    grid = `<div class="month">${days.map((d) => `<section class="day${byDay[d].length ? '' : ' none'}${d.startsWith(at.day.slice(0, 7)) ? '' : ' out'}">${head(d)}${byDay[d].map((e) => entry(e)).join('')}</section>`).join('')}</div>`;
  }
  const empty = days.some((d) => byDay[d].length) ? '' : `<p class="nothing">Nothing on this ${view}${student ? ` for ${esc(student.name)}` : ''}.</p>`;

  const step = (n) => (view === 'week' ? addDays(at.day, 7 * n) : n > 0 ? `${nextMonth}-01` : `${addDays(`${at.day.slice(0, 7)}-01`, -1).slice(0, 7)}-01`);
  const last = days.at(-1);
  const span = view === 'month' ? nice(at.day, { month: 'long', year: 'numeric' })
    : first.slice(0, 7) === last.slice(0, 7) ? `${Number(first.slice(8))} to ${nice(last, { day: 'numeric', month: 'long', year: 'numeric' })}`
      : `${nice(first, { day: 'numeric', month: 'long', ...(first.slice(0, 4) === last.slice(0, 4) ? {} : { year: 'numeric' }) })} to ${nice(last, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const on = (yes) => (yes ? ' aria-current="true"' : '');
  const bar = `<nav class="bar" aria-label="Dates"><p class="span">${span}</p><p><a href="${link({ day: step(-1) })}">Earlier</a><a href="${link({ day: '' })}">Today</a><a href="${link({ day: step(1) })}">Later</a></p><p><a href="${link({ view: '' })}"${on(view === 'week')}>Week</a><a href="${link({ view: 'month' })}"${on(view === 'month')}>Month</a></p></nav>`;
  const clocks = `<nav class="clocks" aria-label="Clock"><span>Times shown for</span>${Object.entries(CLOCK).map(([k, t]) => `<a href="${link({ clock: k === 'India' ? '' : k })}"${on(k === clock)}>${t}</a>`).join('')}</nav>`;

  const field = (label, name, type, more = '') => `<label>${label}<input type="${type}" name="${name}" ${more}></label>`;
  const choose = (label, name, list, value) => `<label>${label}<select name="${name}">${options(list).replace(`value="${esc(value ?? '')}"`, (m) => `${m} selected`)}</select></label>`;
  const agree = '<label class="tick"><input type="checkbox" name="agreed" value="yes"';

  /* The entry that was tapped */
  let item = '';
  const e = seen.find((x) => x.key === at.item);
  if (e) {
    const [, id] = e.key.split('-');
    const mine = !pupil && e.key.startsWith('event-') && !other(e);
    const s = who[e.people[0]];
    const word = e.kind === 'lesson' ? 'lesson' : 'meeting';
    const rows = [
      ['What', KIND[e.kind]], [pupil ? 'When' : `${CLOCK[clock]} time`, `${show(e.starts, zone).replace(/,? [^ ]+$/, '')}, for ${e.minutes} minutes`],
      ...(s && !pupil && e.people.length === 1 ? [['Student’s clock', show(e.starts, s.zone)]] : []),
      ...(tutor && !other(e) ? [] : [['Teacher', teacher(e.tutor)]]),
      ...(course(e) ? [['Course', `${course(e)}, ${s.year}`]] : []),
      ...(s?.topic && e.kind === 'demo' ? [['Stuck on', s.topic]] : []),
    ];
    const people = e.people.filter((p) => who[p]);
    item = `<section class="item" id="item"><h2>${esc(title(e))}</h2>${e.state === 'cancelled' ? '<p><b>Cancelled.</b></p>' : e.state === 'unsure' ? '<p>This group isn’t confirmed yet.</p>' : ''}<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}${people.length ? `<dt>${people.length > 1 ? 'Students' : 'Student'}</dt><dd>${people.map((p) => `<a href="${link({ student: p, item: '' })}">${esc(who[p].name)}</a>`).join(', ')}</dd>` : ''}</dl>
${mine && e.state === 'planned' && e.starts > iso ? `<details class="more"><summary>Move it</summary><form method="post" action="${base}/move">${back}<input type="hidden" name="id" value="${id}">${field(`New date and time, ${CLOCK[clock]}`, 'starts', 'datetime-local', `value="${wall(new Date(e.starts), zone)}" required`)}${s ? tick('agreed', 'The family has agreed to the new time.') : ''}<button>Move ${word}</button></form></details>
<details class="more"><summary>Cancel it</summary><form method="post" action="${base}/cancel">${back}<input type="hidden" name="id" value="${id}">${e.series ? '<label class="tick"><input type="checkbox" name="later" value="yes"> <span>Cancel every later one in this weekly run too.</span></label>' : ''}${s ? tick('told', 'I’ve told the family.') : ''}<button>Cancel ${word}</button></form></details>`
    : !mine && me ? `<p class="fine">${other(e) ? 'Only their teacher can change this.' : e.kind === 'open' ? 'Families can ask for this time.' : 'The booking desk changes this one.'}</p>` : ''}${extra(e, s)}<p class="go"><a href="${link({})}">Close</a></p></section>`;
  }

  const list = `<nav class="who" aria-label="Students"><h2>Students</h2><ul><li><a href="${link({ student: '' })}"${on(!student)}><span>Everyone</span></a></li>${listed.map((s) => `<li><a href="${link({ student: s.id })}"${on(s === student)}><span>${esc(s.name)}</span><small>${esc(s.course)}</small></a></li>`).join('')}</ul></nav>`;
  const f = filled;
  const add = `<details class="more add"${f.kind ? ' open' : ''}><summary>Add a lesson or meeting</summary><form method="post" action="${base}/add">${back}
${choose('What is it?', 'kind', [['lesson', 'One-to-one lesson'], ['meeting', 'Meeting']], f.kind)}${me ? '' : choose('Teacher', 'who', tutors.map((t) => [t.id, t.name]), f.who ?? tutor?.id)}
${choose('Student', 'student', [['', 'No student (meetings only)'], ...students.map((s) => [s.id, `${s.name}, ${s.course}`])], String(f.student ?? student?.id ?? ''))}
${field('What the meeting’s about', 'title', 'text', `maxlength="80" value="${esc(f.title)}"`)}${field(`Date and time, ${CLOCK[clock]}`, 'starts', 'datetime-local', `value="${esc(f.starts)}" required`)}
${field('Minutes', 'minutes', 'number', `min="10" max="180" value="${esc(f.minutes ?? 50)}" required`)}${choose('Repeat', 'weeks', [['1', 'Just once'], ...[2, 4, 6, 8, 10, 12].map((n) => [String(n), `Weekly, ${n} times`])], f.weeks)}
<p class="fine">Weekly lessons stay at the same time on the student’s clock when daylight saving changes.</p>${agree}> <span>The family has agreed, if a student’s involved.</span></label><button>Add to calendar</button></form></details>`;

  /* One student's whole schedule, past and future */
  let whole = '';
  if (student) {
    const rows = entries.filter(theirs);
    const status = (x) => (x.state === 'cancelled' ? 'Cancelled' : x.starts < iso ? 'Past' : x.state === 'unsure' ? 'Not confirmed' : 'Coming up');
    const line = (x) => `<tr${x.state === 'cancelled' ? ' class="gone"' : ''}><td><a href="${link({ item: x.key, day: wall(new Date(x.starts), zone).slice(0, 10) })}#item">${esc(show(x.starts, zone).replace(/,? [^ ]+$/, ''))}</a></td><td>${esc(show(x.starts, student.zone))}</td><td>${esc(other(x) || x.kind === 'demo' || x.kind === 'lesson' ? KIND[x.kind] : title(x))}${tutor && x.tutor === tutor.id ? '' : `, ${esc(teacher(x.tutor))}`}</td><td>${x.minutes} min</td><td>${status(x)}</td></tr>`;
    const next = rows.filter((x) => x.starts >= iso); const past = rows.filter((x) => x.starts < iso).reverse();
    const taught = (l) => l.filter((x) => x.kind !== 'meeting' && x.state !== 'cancelled');
    whole = `<section class="whole"><h2>${esc(student.name)}’s whole schedule</h2><p>${esc(student.course)}, ${esc(student.year)}.${student.topic ? ` Asked about: ${esc(student.topic)}` : ''}</p>${counts([['Lessons to come', taught(next).length], ['Lessons so far', taught(past).length], ['Meetings', rows.filter((x) => x.kind === 'meeting' && x.state !== 'cancelled').length]])}
<div class="scroll" tabindex="0" role="region" aria-label="Schedule"><table class="cards"><tr><th>${CLOCK[clock]} time</th><th>Student’s clock</th><th>What</th><th>Length</th><th>Status</th></tr>${[...next, ...past].map(line).join('')}</table></div></section>`;
  }

  const own = pupil ? 'Schedule' : student ? `${student.name}’s calendar` : me || tutor ? `${(me ?? tutor).name}’s calendar` : 'Calendar';
  const pickTutor = me || pupil ? '' : `<nav class="clocks" aria-label="Teacher"><span>Calendar for</span>${[['', 'Everyone'], ...tutors.map((t) => [t.id, t.name])].map(([v, t]) => `<a href="${link({ tutor: v })}"${on(v === (tutor?.id ?? ''))}>${esc(t)}</a>`).join('')}</nav>`;
  const error = opt.error?.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, (t) => show(t, zone));
  return page(own, `${pickTutor}${pupil ? '' : clocks}<div class="cal${pupil ? ' solo' : ''}"><div class="main">${bar}${counts([[`Lessons this ${view}`, teaching.length], ['Meetings', meetings.length], ['Hours', hours([...teaching, ...meetings])]])}${empty}${grid}
<p class="key" aria-label="Key"><span class="ev lesson">One-to-one</span><span class="ev group">Small group</span><span class="ev demo">Demo</span><span class="ev meeting">Meeting</span>${pupil ? '' : '<span class="ev open">Open slot</span>'}</p></div>${pupil && !item ? '' : `<aside>${item}${pupil ? '' : `${list}${add}`}</aside>`}</div>${whole}${foot}`,
  { ...(me ? { role: 'Teacher', out: '/teacher/logout' } : pupil ? { role: 'Student', look: 'pupil', out: '/student/logout' } : {}), here: pupil ? 'Schedule' : 'Calendar', ...opt, error });
}

export const teacherLogin = (error) => door('Your classes', 'teacher', 'Your key', 'Open my dashboard', ['Use the key Vector Classes gave you. Each teacher has their own.', 'You’ll see your own students, and nobody else’s.', 'Lost it? Ask for a new one. The old one stops working at once.'], error);
