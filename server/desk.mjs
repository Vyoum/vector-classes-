// The coordinator's pages. Plain HTML forms, no browser script, nothing public.
import { COURSES } from '../courses.mjs';
import { MAX, MIN, PARTNER_STAGES } from './queue.mjs';
import { ZONES, show } from './time.mjs';
import * as write from './messages.mjs';
import { rolls } from '../public/js/roll.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const times = (iso, zone) => {
  const rows = [...(zone ? [['Family', zone]] : []), ...Object.entries(ZONES)];
  return `<ul class="times">${rows.map(([k, z]) => `<li><b>${k}</b> ${esc(show(iso, z))}</li>`).join('')}</ul>`;
};
const button = (path, label, fields = '', quiet = false) => `<form method="post" action="${path}">${fields}<button${quiet ? ' class="quiet"' : ''}>${label}</button></form>`;
const tick = (name, label) => `<label class="tick"><input type="checkbox" name="${name}" value="yes" required> ${label}</label>`;
const options = (list) => list.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}">${esc(t)}</option>`; }).join('');
const pick = (name, label, list) => `<label>${label}<select name="${name}" required>${list.length > 1 ? '<option value="">Choose one</option>' : ''}${options(list)}</select></label>`;
const mail = (title, text) => `<details class="mail"><summary>${title}</summary><textarea readonly rows="${Math.min(16, text.split('\n').length + 3)}" aria-label="${title}">${esc(text)}</textarea></details>`;
const stage = { new: 'New', confirmed: 'Demo confirmed', attended: 'Demo attended', paid: 'First lesson paid', returned: 'Second lesson taken' };
const partnerStage = { new: 'New', talking: 'In conversation', accepted: 'Accepted', declined: 'Declined' };
const seat = { held: 'Held', accepted: 'Accepted', paid: 'Paid', payment_failed: 'Payment failed', waitlist: 'Waitlist', released: 'Released', refunded: 'Refunded', moved: 'Moved' };
const groupState = { gathering: 'Gathering families', collecting: 'Collecting payment', running: 'Going ahead', cancelled: 'Cancelled' };
const counts = (list) => `<div class="big">${list.map(([k, n]) => `<div><b>${rolls(n)}</b>${k}</div>`).join('')}</div>`;
const log = (rows) => `<h2>History</h2><ul class="log">${rows.map((l) => `<li><time>${esc(show(l.at, ZONES.Sydney))}</time> ${esc(l.what.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, (t) => `${show(t, ZONES.Sydney)}`))}</li>`).join('')}</ul>`;

const css = `*{box-sizing:border-box}body{margin:0;font:16px/1.5 Archivo,"Helvetica Neue",Arial,sans-serif;color:#141414;background:#fff}
@font-face{font-family:Archivo;src:url(/fonts/archivo.woff2) format("woff2");font-weight:400 900}
header{background:#141414;color:#fff}header>div,main{max-width:1080px;margin:auto;padding:14px 20px}header>div{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center}header b{margin-right:auto}
header a,header button{color:#fff;font-weight:600;padding:10px 0}header a[aria-current]{text-decoration-thickness:3px;text-underline-offset:6px}header a:not([aria-current]){text-decoration:none}header form{margin:0}header button{background:none;border:0;font:inherit;font-weight:600;cursor:pointer;min-height:44px}
main{padding-block:28px 80px}h1{font-size:32px;line-height:1.1;margin:0 0 18px;letter-spacing:-.02em}h2{font-size:21px;margin:34px 0 10px}p{margin:0 0 12px;max-width:68ch}ul{margin:0;padding:0;list-style:none}
.box,table{background:#fff;border-radius:0}.box{padding:20px;margin-bottom:16px}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:11px 14px;border-bottom:1px solid #b9b9b9}th{font-size:14px}
td form{display:inline-block;margin:0 6px 6px 0}form{margin:0 0 14px}label{display:block;font-weight:600;margin-bottom:12px}.tick{font-weight:400;display:flex;gap:10px;align-items:flex-start}.tick input{width:20px;height:20px;flex:none;margin-top:2px}
input:not([type=checkbox]),select,textarea{display:block;width:100%;max-width:440px;min-height:44px;margin-top:4px;padding:9px 11px;border:1px solid #141414;border-radius:0;font:inherit;background:#fff;color:inherit}textarea{max-width:none}
button{min-height:44px;padding:8px 18px;border:0;border-radius:0;background:#141414;color:#fff;font:inherit;font-weight:700;cursor:pointer}button.quiet{background:#ececec;color:#141414}:focus-visible{outline:3px solid #c4161c;outline-offset:2px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:0 24px}.err{background:#fff;border:3px solid #c4161c;padding:14px 18px;border-radius:0;font-weight:600;margin-bottom:18px}.ok{background:#ececec;padding:14px 18px;border-radius:0;font-weight:600;margin-bottom:18px}
.tag{display:inline-block;padding:1px 9px;border-radius:0;background:#ececec;font-size:14px;font-weight:600;white-space:nowrap}.tag.new,.tag.payment_failed{background:#ececec}.log li,.times li{padding:4px 0}.log time{color:#595959;font-size:14px;margin-right:8px}
.mail{margin-bottom:12px}.mail summary{font-weight:600;cursor:pointer;padding:10px 0}.big{margin-bottom:18px;display:flex;flex-wrap:wrap;gap:16px 44px}.big b{display:block;font-size:44px;line-height:1.05;letter-spacing:-.03em}dl{display:grid;grid-template-columns:130px 1fr;gap:6px 12px;margin:0}dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere;white-space:pre-line}`;

export const page = (title, body, { here = '', error = '', done = '', open = true } = {}) => `<!DOCTYPE html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} | Vector Classes desk</title><link rel="stylesheet" href="/roll.css"><style>${css}</style></head><body>
<header><div><b>Vector Classes desk</b>${open ? `${[['/desk', 'Requests'], ['/desk/slots', 'Slots'], ['/desk/groups', 'Groups'], ['/desk/partners', 'Partners'], ['/desk/results', 'Results']].map(([u, t]) => `<a href="${u}"${here === t ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<form method="post" action="/desk/logout"><button>Log out</button></form>` : ''}</div></header>
<main><h1>${esc(title)}</h1>${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}${done ? `<p class="ok" role="status">${esc(done)}</p>` : ''}${body}</main></body></html>`;

export const login = (error) => page('Log in', `<form method="post" action="/desk/login" class="box"><label>Desk key<input type="password" name="key" autocomplete="current-password" required autofocus></label><button>Log in</button></form>`, { error, open: false });

export function requests(q, opt) {
  const rows = q.all('SELECT * FROM requests ORDER BY closed IS NOT NULL, id DESC');
  const table = (list) => `<div class="scroll"><table><tr><th>Family</th><th>Course</th><th>Wants</th><th>Where it’s up to</th></tr>${list.map((r) => `<tr><td><a href="/desk/request/${r.id}">${esc(r.name)}</a></td><td>${esc(r.course)}, ${esc(r.year)}</td><td>${r.kind === 'demo' ? 'Demo' : 'Small group'}</td><td><span class="tag ${r.stage}">${r.closed ? `Closed: ${esc(r.closed)}` : stage[r.stage]}</span></td></tr>`).join('')}</table></div>`;
  return page('Requests', rows.length ? `${counts([['new', rows.filter((r) => r.stage === 'new' && !r.closed).length], ['open', rows.filter((r) => !r.closed).length], ['in all', rows.length]])}${table(rows)}` : '<p class="box">No requests yet.</p>', { here: 'Requests', ...opt });
}

export function request(q, id, tutors, retentionDays, opt) {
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
<div>${act}<h2>Admin time</h2>${button(`${at}/minutes`, 'Add minutes', '<label>Minutes spent<input type="number" name="minutes" min="1" max="480" required></label>', true)}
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
<h2>Set up a group</h2><form method="post" action="/desk/groups" class="box"><div class="cols"><div><label>Topic<input name="topic" maxlength="80" required></label>${pick('course', 'Course', COURSES)}${pick('year', 'Year', ['Year 11', 'Year 12'])}${pick('tutor', 'Tutor', tutors.map((t) => [t.id, t.name]))}<label>Price, as families will read it<input name="price" maxlength="80" required></label></div><div>${next}${zonePick}</div></div><button>Set up group</button></form>`, { here: 'Groups', ...opt });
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
