// The coordinator's pages. Plain HTML forms, no browser script, nothing public.
import { COURSES, YEARS } from '../courses.mjs';
import { MAX, MIN, PARTNER_STAGES } from './queue.mjs';
import { ZONES, show } from './time.mjs';
import * as write from './messages.mjs';
import { rolls } from '../public/js/roll.js';
import { button, counts, esc, page, pick, tick } from './shell.mjs';
import { calendar } from './calendar.mjs';

export { page };

const times = (iso, zone) => {
  const rows = [...(zone ? [['Family', zone]] : []), ...Object.entries(ZONES)];
  return `<ul class="times">${rows.map(([k, z]) => `<li><b>${k}</b> ${esc(show(iso, z))}</li>`).join('')}</ul>`;
};
const mail = (title, text) => `<details class="mail"><summary>${title}</summary><textarea readonly rows="${Math.min(16, text.split('\n').length + 3)}" aria-label="${title}">${esc(text)}</textarea></details>`;
const stage = { new: 'New', confirmed: 'Demo confirmed', attended: 'Demo attended', paid: 'First lesson paid', returned: 'Second lesson taken' };
const partnerStage = { new: 'New', talking: 'In conversation', accepted: 'Accepted', declined: 'Declined' };
const seat = { held: 'Held', accepted: 'Accepted', paid: 'Paid', payment_failed: 'Payment failed', waitlist: 'Waitlist', released: 'Released', refunded: 'Refunded', moved: 'Moved' };
const groupState = { gathering: 'Gathering families', collecting: 'Collecting payment', running: 'Going ahead', cancelled: 'Cancelled' };
const log = (rows) => `<h2>History</h2><ul class="log">${rows.map((l) => `<li><time>${esc(show(l.at, ZONES.Sydney))}</time> ${esc(l.what.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, (t) => `${show(t, ZONES.Sydney)}`))}</li>`).join('')}</ul>`;

export const login = (error) => page('Log in', `<form method="post" action="/desk/login" class="box"><label>Desk key<input type="password" name="key" autocomplete="current-password" required autofocus></label><button>Log in</button></form>`, { error, open: false });

/** Everyone's calendar, or one teacher's, with their key. */
export function deskCalendar(q, tutors, params, opt = {}) {
  const tutor = tutors.find((t) => t.id === params.tutor);
  const extra = (e, s) => (!s ? (e.group ? `<p><a href="/desk/group/${e.group}">Open the group</a></p>` : e.kind === 'open' ? '<p><a href="/desk/slots">Open slots</a></p>' : '')
    : `<p><a href="/desk/request/${s.id}">Open the family’s request</a></p>${e.kind === 'lesson' && e.state === 'planned' ? mail('Email: lesson time', write.lessonTime(q.request(s.id), e, tutors.find((t) => t.id === e.tutor)?.name ?? e.tutor)) : ''}`);
  const foot = tutor ? `<section class="whole"><h2>${esc(tutor.name)}’s own login</h2><p>With this key ${esc(tutor.name)} can open /teacher, their own dashboard. They see their students’ first names, courses, lessons and work, never a family’s email.</p>${opt.key ? `<p class="ok" role="status">New key, shown once: <b>${esc(opt.key)}</b></p><p>Give it to them privately. We keep only a scrambled copy, so it can’t be looked up later.</p>` : button('/desk/calendar/key', q.hasKey(tutor.id) ? 'Replace the key' : 'Make a key', `<input type="hidden" name="who" value="${tutor.id}">${q.hasKey(tutor.id) ? tick('sure', 'The old key stops working at once.') : ''}`, true)}</section>` : '';
  return calendar({ tutors, entries: q.entries(), students: q.students(), listed: q.students(tutor?.id), params, now: q.now(), base: '/desk/calendar', filled: opt.filled, extra, foot }, opt);
}

export function requests(q, opt) {
  const rows = q.all('SELECT * FROM requests ORDER BY closed IS NOT NULL, id DESC');
  const table = (list) => `<div class="scroll"><table><tr><th>Family</th><th>Course</th><th>Wants</th><th>Where it’s up to</th></tr>${list.map((r) => `<tr><td><a href="/desk/request/${r.id}">${esc(r.name)}</a></td><td>${esc(r.course)}, ${esc(r.year)}</td><td>${r.kind === 'demo' ? 'Demo' : 'Small group'}</td><td><span class="tag ${r.stage}">${r.closed ? `Closed: ${esc(r.closed)}` : stage[r.stage]}</span></td></tr>`).join('')}</table></div>`;
  return page('Requests', rows.length ? `${counts([['new', rows.filter((r) => r.stage === 'new' && !r.closed).length], ['open', rows.filter((r) => !r.closed).length], ['in all', rows.length]])}${table(rows)}` : '<p class="box">No requests yet.</p>', { here: 'Requests', ...opt });
}

export function request(q, id, tutors, retentionDays, opt = {}) {
  const r = q.request(id);
  const name = (t) => tutors.find((x) => x.id === t)?.name ?? t;
  const slot = q.get('SELECT * FROM slots WHERE request_id = ?', id);
  const open = q.openSlots(r.tutor && r.tutor !== 'any' ? r.tutor : null).filter((s) => q.takes(s.tutor, r.course)).map((s) => [s.id, `${show(s.starts, r.zone)}, ${name(s.tutor)}`]);
  const at = `/desk/request/${id}`;
  const outside = tick('checked', 'I’ve checked the tutor’s own calendar and any outside teaching platforms, and this time is free.');
  const groups = q.all(`SELECT * FROM groups WHERE state <> 'cancelled' AND course = ? AND year = ?`, r.course, r.year);
  let act = '';
  if (!r.closed) {
    if (r.stage === 'new') act += open.length ? `<h2>Confirm a demo</h2>${button(`${at}/confirm`, 'Confirm demo', pick('slot', 'Slot, in the family’s time', open) + outside)}` : '<h2>Confirm a demo</h2><p>There are no open slots that fit. <a href="/desk/slots">Add one</a>.</p>';
    if (r.stage === 'confirmed') {
      act += `<h2>After the demo</h2>${button(`${at}/advance`, 'Mark as attended', `<input type="hidden" name="stage" value="attended">${pick('advice', 'What did the tutor recommend?', ['one-to-one', 'small group', 'nothing for now'])}`)}`;
      if (open.length) act += `<h2>Move the demo</h2>${button(`${at}/move`, 'Move demo', pick('slot', 'New slot, in the family’s time', open) + tick('agreed', 'The family has agreed to this time.') + outside, true)}`;
    }
    if (r.stage === 'attended') act += `<h2>Next step</h2>${button(`${at}/advance`, 'First lesson paid', '<input type="hidden" name="stage" value="paid">')}`;
    if (r.stage === 'paid') act += `<h2>Next step</h2>${button(`${at}/advance`, 'Second lesson taken', '<input type="hidden" name="stage" value="returned">')}`;
    if (groups.length) act += `<h2>Offer a group seat</h2>${button(`${at}/offer`, 'Offer seat', pick('group', 'Group', groups.map((g) => [g.id, `${g.topic} (${q.taken(g.id)} of ${MAX} taken)`])), true)}`;
    act += `<h2>Close it</h2>${button(`${at}/close`, 'Close request', pick('reason', 'Why?', ['not a fit', 'no reply', 'did not attend', 'family declined']), true)}`;
  }
  const mails = slot ? mail('Email: demo confirmed', write.confirmed(r, slot, name(slot.tutor))) + mail('Email: demo moved', write.moved(r, slot, name(slot.tutor))) + mail('Note for the tutor (no names)', write.tutorNote(r, slot, ZONES.India)) : '';
  return page(r.name, `<div class="cols"><div><div class="box"><dl><dt>Status</dt><dd><span class="tag ${r.stage}">${r.closed ? `Closed: ${esc(r.closed)}` : stage[r.stage]}</span></dd><dt>Email</dt><dd>${esc(r.email)}</dd><dt>Filled in by</dt><dd>${esc(r.who)}</dd><dt>Course</dt><dd>${esc(r.course)}, ${esc(r.year)}</dd><dt>Tutor</dt><dd>${esc(r.tutor === 'any' ? 'No preference, or none on offer yet' : name(r.tutor) || 'Not chosen')}</dd><dt>Joining from</dt><dd>${esc(r.place)} (${esc(r.zone)})</dd><dt>Times that suit</dt><dd>${esc(r.times.map((t) => (/^\d{4}-.*Z$/.test(t) && !Number.isNaN(Date.parse(t)) ? show(t, r.zone) : t)).join('\n'))}</dd><dt>${r.kind === 'demo' ? 'Stuck on' : 'Topic'}</dt><dd>${esc(r.topic || 'Not given')}</dd>${r.advice ? `<dt>Recommended</dt><dd>${esc(r.advice)}</dd>` : ''}<dt>Admin time</dt><dd>${rolls(r.minutes)} minutes</dd></dl></div>
${slot ? `<div class="box"><b>Demo with ${esc(name(slot.tutor))}</b>${times(slot.starts, r.zone)}</div>` : ''}${mails}${log(q.history(`request:${id}`))}</div>
<div>${act}<h2>Student’s first name</h2><p>For the teacher’s calendar. Until you add one, it says “${esc(q.label({ ...r, student: '' }))}”.</p>${button(`${at}/student`, 'Save name', `<label>First name only<input name="student" maxlength="30" value="${esc(r.student)}"></label>`, true)}${r.closed ? '' : `<p><a href="/desk/calendar?student=${id}">See their schedule or add a lesson</a></p>`}
${r.closed ? '' : `<h2>Student dashboard</h2>${opt.key ? `<p class="ok" role="status">New key, shown once: <b>${esc(opt.key)}</b></p><p>Send it to the family with the address of your site’s /student page. We keep only a scrambled copy.</p>` : button(`${at}/key`, q.hasStudentKey(id) ? 'Replace the key' : 'Make a key', q.hasStudentKey(id) ? tick('sure', 'The old key stops working at once.') : '', true)}`}
<h2>Admin time</h2>${button(`${at}/minutes`, 'Add minutes', '<label>Minutes spent<input type="number" name="minutes" min="1" max="480" required></label>', true)}
<h2>Delete</h2><p>Use this if the family asks${retentionDays ? `, or once ${retentionDays} days have passed without lessons` : ''}. It can’t be undone.</p>${button(`${at}/forget`, 'Delete their details', tick('sure', 'Delete this family’s details for good.'), true)}</div></div>`, { here: 'Requests', ...opt });
}

const zonePick = pick('zone', 'On a clock in', Object.entries(ZONES).map(([k, v]) => [v, k]));
export function slots(q, tutors, opt) {
  const rows = q.all('SELECT s.*, r.name FROM slots s LEFT JOIN requests r ON r.id = s.request_id WHERE s.starts > ? ORDER BY s.starts', q.iso());
  return page('Slots', `<div class="cols"><div><h2>Add a slot</h2><form method="post" action="/desk/slots" class="box">${pick('tutor', 'Tutor', tutors.map((t) => [t.id, t.name]))}<label>Date and time<input type="datetime-local" name="starts" required></label>${zonePick}<label>Minutes<input type="number" name="minutes" value="50" min="10" max="180" required></label><button>Add slot</button></form></div>
<div><h2>Before you add one</h2><p>Only add times kept for Vector Classes. This page can’t see the tutor’s outside calendars, so you’ll be asked to check them again before confirming a family.</p></div></div>
<h2>Coming up</h2>${rows.length ? `<div class="scroll"><table><tr><th>When</th><th>Tutor</th><th>Status</th><th></th></tr>${rows.map((s) => `<tr><td>${times(s.starts)}</td><td>${esc(tutors.find((t) => t.id === s.tutor)?.name ?? s.tutor)}</td><td>${s.request_id ? `<a href="/desk/request/${s.request_id}">${esc(s.name)}</a>` : '<span class="tag">Open</span>'}</td><td>${s.request_id ? '' : button(`/desk/slots/${s.id}/remove`, 'Remove', '', true)}</td></tr>`).join('')}</table></div>` : '<p class="box">No slots yet.</p>'}`, { here: 'Slots', ...opt });
}

export function groups(q, tutors, opt) {
  q.sweep();
  const rows = q.all('SELECT * FROM groups ORDER BY id DESC');
  const next = [1, 2, 3, 4].map((i) => `<label>Session ${i}<input type="datetime-local" name="starts" required></label>`).join('');
  return page('Groups', `${rows.length ? `<div class="scroll"><table><tr><th>Topic</th><th>Course</th><th>Seats taken</th><th>Status</th></tr>${rows.map((g) => `<tr><td><a href="/desk/group/${g.id}">${esc(g.topic)}</a></td><td>${esc(g.course)}, ${esc(g.year)}</td><td>${rolls(q.taken(g.id))} of ${MAX}</td><td><span class="tag">${groupState[g.state]}</span></td></tr>`).join('')}</table></div>` : '<p class="box">No groups yet.</p>'}
<h2>Set up a group</h2><form method="post" action="/desk/groups" class="box"><div class="cols"><div><label>Topic<input name="topic" maxlength="80" required></label>${pick('course', 'Course', COURSES)}${pick('year', 'Class', YEARS)}${pick('tutor', 'Tutor', tutors.map((t) => [t.id, t.name]))}<label>Price, as families will read it<input name="price" maxlength="80" required></label></div><div>${next}${zonePick}</div></div><button>Set up group</button></form>`, { here: 'Groups', ...opt });
}

export function group(q, id, tutors, opt) {
  const g = q.group(id);
  const seats = q.roster(id);
  const sessions = q.sessions(id);
  const tutor = tutors.find((t) => t.id === g.tutor)?.name ?? g.tutor;
  const short = q.short(id);
  const others = q.all(`SELECT * FROM groups WHERE id <> ? AND state <> 'cancelled'`, id);
  const at = (s, what) => `/desk/seat/${s.id}/${what}`;
  const acts = (s) => {
    const b = [];
    if (s.state === 'held') b.push(button(at(s, 'accept'), 'Accepted dates'));
    if (['accepted', 'payment_failed'].includes(s.state) && ['collecting', 'running'].includes(g.state)) b.push(button(at(s, 'paid'), 'Mark paid'));
    if (s.state === 'accepted' && ['collecting', 'running'].includes(g.state)) b.push(button(at(s, 'failed'), 'Payment failed', '', true));
    if (s.state === 'waitlist' && q.taken(id) < MAX) b.push(button(at(s, 'promote'), 'Offer the free seat'));
    if (['held', 'accepted', 'payment_failed', 'waitlist'].includes(s.state)) b.push(button(at(s, 'release'), 'Release', '', true));
    if (s.state === 'paid') {
      b.push(button(at(s, 'refund'), 'Mark refunded', '', true));
      if (others.length) b.push(button(at(s, 'transfer'), 'Move', pick('group', 'To', others.map((o) => [o.id, o.topic])) + tick('consent', 'The family agreed to this group.'), true));
    }
    return b.join('');
  };
  const mails = (s) => (s.state === 'held' ? mail('Email: seat offer', write.seatOffer(s, g, sessions, s, tutor)) : s.state === 'waitlist' ? mail('Email: waitlist', write.waitlisted(s, g)) : short && s.state === 'paid' ? mail('Email: refund or move', write.tooFew(s, g)) : s.state === 'accepted' && g.state === 'collecting' ? mail('Email: payment', write.payNow(s, g)) : s.state === 'payment_failed' ? mail('Email: payment failed', write.payFailed(s, s)) : '');
  const accepted = q.count(id, 'accepted');
  const paid = q.count(id, 'paid');
  return page(g.topic, `<p>${esc(g.course)}, ${esc(g.year)}, with ${esc(tutor)}. ${esc(g.price)}. <span class="tag">${groupState[g.state]}</span></p>
<div class="box big"><div><b>${rolls(q.taken(id))} of ${MAX}</b>seats taken</div><div><b>${rolls(accepted + paid)}</b>accepted, needs ${MIN}</div><div><b>${rolls(paid)}</b>paid</div><div><b>${rolls(q.count(id, 'waitlist'))}</b>waiting</div></div>
${short ? `<p class="err">The payment deadline has passed with fewer than ${MIN} families paid. Ask each paid family whether they want a refund or another group. Nobody moves without agreeing.</p>` : ''}
<h2>Families</h2><p>Keep this list private. Families in a group don’t see each other’s names from us.</p>${seats.length ? `<div class="scroll"><table><tr><th>Family</th><th>Seat</th><th>What next</th></tr>${seats.map((s) => `<tr><td><a href="/desk/request/${s.request_id}">${esc(s.name)}</a>${s.credits ? `<br>${s.credits} credit${s.credits > 1 ? 's' : ''}` : ''}</td><td><span class="tag ${s.state}">${seat[s.state]}</span>${s.hold_until ? `<br>until ${esc(show(s.hold_until, ZONES.Sydney))}` : ''}</td><td>${acts(s)}${mails(s)}</td></tr>`).join('')}</table></div>` : '<p class="box">Nobody yet. Open a request to offer a seat.</p>'}
${g.state === 'gathering' ? `<h2>Ask for payment</h2>${accepted >= MIN ? button(`/desk/group/${id}/collect`, 'Ask for payment', `<label>Pay by<input type="datetime-local" name="payBy" required></label>${zonePick}`) : `<p>This opens once ${MIN} families have accepted all four dates.</p>`}` : ''}
${g.state === 'collecting' ? `<h2>Go ahead</h2><p>Payment is due ${esc(show(g.pay_by, ZONES.Sydney))}.</p>${paid >= MIN ? button(`/desk/group/${id}/start`, 'Group goes ahead') : `<p>This opens once ${MIN} families have paid.</p>`}` : ''}
<h2>Sessions</h2><div class="scroll"><table><tr><th>When</th><th>If the tutor can’t make it</th></tr>${sessions.map((s) => `<tr><td>${times(s.starts)}</td><td>${s.state === 'cancelled' ? 'Cancelled, credits restored' : g.state === 'cancelled' ? '' : button(`/desk/session/${s.id}/replace`, 'Set new date', `<label>New date<input type="datetime-local" name="starts" required></label>${zonePick}`, true) + button(`/desk/session/${s.id}/cancel`, 'Cancel and restore credits', '', true)}</td></tr>`).join('')}</table></div>
${g.state !== 'cancelled' ? `<h2>Cancel the group</h2>${button(`/desk/group/${id}/cancel`, 'Cancel group', tick('sure', 'Every paid family has been refunded or moved.'), true)}` : ''}${log(q.history(`group:${id}`))}`, { here: 'Groups', ...opt });
}

export function partners(q, opt) {
  const rows = q.partners();
  return page('Partners', `<p>Teachers who’ve applied through the website.</p>${rows.length ? `${counts([['new', rows.filter((p) => p.stage === 'new').length], ['in conversation', rows.filter((p) => p.stage === 'talking').length], ['accepted', rows.filter((p) => p.stage === 'accepted').length]])}<div class="scroll"><table><tr><th>Teacher</th><th>Subjects</th><th>Based in</th><th>Children check</th><th>Status</th></tr>${rows.map((p) => `<tr><td><a href="/desk/partner/${p.id}">${esc(p.name)}</a></td><td>${esc(p.subjects)}</td><td>${esc(p.base)}</td><td>${esc(p.wwcc)}</td><td><span class="tag ${p.stage}">${partnerStage[p.stage]}</span></td></tr>`).join('')}</table></div>` : '<p class="box">No applications yet.</p>'}`, { here: 'Partners', ...opt });
}

export function partner(q, id, retentionDays, opt) {
  const p = q.partner(id);
  const at = `/desk/partner/${id}`;
  const row = (k, v) => `<dt>${k}</dt><dd>${esc(v || 'Not given')}</dd>`;
  const others = PARTNER_STAGES.filter((s) => s !== p.stage && s !== 'new').map((s) => [s, partnerStage[s]]);
  return page(p.name, `<div class="cols"><div><div class="box"><dl><dt>Status</dt><dd><span class="tag ${p.stage}">${partnerStage[p.stage]}</span></dd>${row('Email', p.email)}${row('Subjects', p.subjects)}${row('Based in', p.base)}${row('Qualifications', p.quals)}${row('Has taught', p.taught)}${row('Children check', p.wwcc)}${row('Link', p.link)}${row('Also', p.more)}</dl></div>
${p.stage === 'declined' ? '' : mail('Email: arrange a call', write.partnerTalk(p))}${mail('Email: not this time', write.partnerNo(p))}${log(q.history(`partner:${id}`))}</div>
<div><h2>Change the status</h2>${button(`${at}/stage`, 'Save status', pick('stage', 'Status', others))}
<h2>Private note</h2>${button(`${at}/note`, 'Save note', `<label>Only seen here<textarea name="note" rows="4" maxlength="2000">${esc(p.note)}</textarea></label>`, true)}
<h2>Before they teach</h2><p>Everything here is what the teacher typed. See their qualifications and Working with Children Check yourself, and open a link only if you trust it. Accepting someone here doesn’t put them on the website: add them to site.facts.mjs once they’ve agreed to be named.</p>
<h2>Delete</h2><p>Use this if the teacher asks${retentionDays ? `. Applications not taken further go after ${retentionDays} days` : ''}. It can’t be undone.</p>${button(`${at}/forget`, 'Delete application', tick('sure', 'Delete this teacher’s details for good.'), true)}</div></div>`, { here: 'Partners', ...opt });
}

export function results(q, opt) {
  const r = q.results();
  const row = (name, f) => `<tr><td>${name}</td><td>${rolls(f.enquiries)}</td><td>${rolls(f.attended)}</td><td>${rolls(f.paid)}</td><td>${rolls(f.returned)}</td></tr>`;
  const verdict = !r.ready ? `${r.all.enquiries} of about 10 enquiries so far. It’s too early to judge.` : r.passed ? 'The checkpoint is met: no double bookings, and at least two learners came back.' : `The checkpoint isn’t met yet: ${[r.doubleBookings && `${r.doubleBookings} double bookings`, r.all.returned < 2 && `${r.all.returned} learners came back, and it needs 2`].filter(Boolean).join('; ')}.`;
  return page('Results', `<p class="box">${verdict}</p><div class="box big"><div><b>${rolls(r.doubleBookings)}</b>double bookings here</div><div><b>${rolls(r.minutes)}</b>admin minutes</div><div><b>${rolls(r.groups.reduce((m, g) => Math.max(m, g.matched), 0))}</b>most learners matched in one group</div></div>
<h2>From enquiry to second lesson</h2><div class="scroll"><table><tr><th></th><th>Enquiries</th><th>Demo attended</th><th>First lesson paid</th><th>Second lesson</th></tr>${row('<b>All</b>', r.all)}${Object.entries(r.byCourse).filter(([, f]) => f.enquiries).map(([c, f]) => row(esc(c), f)).join('')}</table></div>
<p>Requests closed as “not a fit” aren’t counted. Small-group families can pay without a demo. Double bookings are the ones this desk can see, so record any clash with an outside platform yourself.</p>`, { here: 'Results', ...opt });
}
