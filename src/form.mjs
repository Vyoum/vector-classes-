// One form, two uses: a demo request and the no-charge small-group interest list.
import facts from '../site.facts.mjs';
import { boards, subjects, OTHER, YEARS } from '../courses.mjs';
import { esc } from './layout.mjs';

const field = (id, label, control, hint = '') => `<div class="field" data-field="${id}">
  <label for="${id}">${label}</label>${hint ? `<p class="hint" id="${id}-hint">${hint}</p>` : ''}
  ${control}<p class="err" id="${id}-err" hidden></p></div>`;

const group = (id, legend, inner, hint = '') => `<fieldset class="field" data-field="${id}" id="${id}" tabindex="-1">
  <legend>${legend}</legend>${hint ? `<p class="hint" id="${id}-hint">${hint}</p>` : ''}
  <div class="opts">${inner}</div><p class="err" id="${id}-err" hidden></p></fieldset>`;

const pick = (type, id, name, value, text) =>
  `<label class="opt" for="${id}"><input type="${type}" id="${id}" name="${name}" value="${esc(value)}"><span>${esc(text)}</span></label>`;

const select = (id, name, options, hint) =>
  `<select id="${id}" name="${name}" aria-describedby="${hint ? `${id}-hint ` : ''}${id}-err"><option value="">Choose one</option>${options.map(([v, t, tz]) => `<option value="${v}"${tz ? ` data-tz="${tz}"` : ''}>${t}</option>`).join('')}</select>`;

const places = [
  ['IN', 'India', 'Asia/Kolkata'], ['UK', 'United Kingdom', 'Europe/London'],
  ['VIC', 'Victoria', 'Australia/Melbourne'], ['NSW', 'New South Wales', 'Australia/Sydney'],
  ['ACT', 'Australian Capital Territory', 'Australia/Sydney'], ['QLD', 'Queensland', 'Australia/Brisbane'],
  ['SA', 'South Australia', 'Australia/Adelaide'], ['WA', 'Western Australia', 'Australia/Perth'],
  ['TAS', 'Tasmania', 'Australia/Hobart'], ['NT', 'Northern Territory', 'Australia/Darwin'],
  ['Other', 'Somewhere else', 'local'],
];

const times = [
  ['Weekdays, 4 to 6 pm', 'wd1'], ['Weekdays, 6 to 9 pm', 'wd2'],
  ['Saturday morning', 'sat1'], ['Saturday afternoon', 'sat2'], ['Sunday', 'sun'],
];

const courseSelect = (id) => `<select id="${id}" name="course" aria-describedby="${id}-err"><option value="">Choose one</option>${boards.map((b) => `<optgroup label="${b.name}">${b.courses.map(([c, s, years]) => `<option value="${c}" data-subject="${s}" data-years="${years.join('|')}">${c}</option>`).join('')}</optgroup>`).join('')}<option value="${OTHER}">${OTHER}</option></select>`;

const trap = (p) => `<div class="trap" aria-hidden="true"><label for="${p}-website">Leave this empty</label><input id="${p}-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>`;
const agree = (p, text) => `<div class="field" data-field="${p}-ok"><label class="opt" for="${p}-ok"><input type="checkbox" id="${p}-ok" name="ok" aria-describedby="${p}-ok-err"><span>I’ve read the <a href="privacy.html">privacy page</a> and ${text}</span></label><p class="err" id="${p}-ok-err" hidden></p></div>`;
const open = (kind) => `<form class="request" id="${kind}-form" data-kind="${kind}" data-api="${esc(facts.api ?? '')}" novalidate>
<div class="errors" role="alert" tabindex="-1" hidden></div>`;
const close = (p) => `<noscript><p class="after">This form needs JavaScript switched on.</p></noscript>
</form>
<div class="done" id="${p}-done" tabindex="-1" hidden></div>`;
const nameAndEmail = (p) => `<div class="pair">
${field(`${p}-name`, 'Your name', `<input id="${p}-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="${p}-name-err">`)}
${field(`${p}-email`, 'Your email', `<input id="${p}-email" name="email" type="email" autocomplete="email" maxlength="120" aria-describedby="${p}-email-err">`)}
</div>`;

/** For teachers. Asks only what's needed to decide whether to talk. */
function partnerForm() {
  const p = 'partner';
  const area = (name, label, rows, hint) => field(`${p}-${name}`, label, `<textarea id="${p}-${name}" name="${name}" rows="${rows}" maxlength="800" aria-describedby="${p}-${name}-hint ${p}-${name}-err"></textarea>`, hint);
  return `${open(p)}
${nameAndEmail(p)}
${group(`${p}-subjects`, 'What would you teach?', subjects.map((s) => pick('checkbox', `${p}-s-${s.id}`, 'subjects', s.name, s.name)).join(''), 'Tick all that apply.')}
${field(`${p}-base`, 'Where do you teach from?', `<input id="${p}-base" name="base" type="text" maxlength="80" aria-describedby="${p}-base-hint ${p}-base-err">`, 'City and country, so we can work out the time difference.')}
${area('quals', 'Your qualifications', 3, 'Degrees and any teaching qualification or registration. No registration numbers, please.')}
${area('taught', 'What have you taught?', 4, 'Boards, classes and roughly how long, such as CBSE Class 12 for five years. Leave out students’ names.')}
${group(`${p}-check`, 'Do you hold a current Working with Children Check?', ['Yes', 'I’ve applied', 'Not yet'].map((t, i) => pick('radio', `${p}-c-${i}`, 'check', t, t)).join(''), 'Tick one. It has different names, such as a DBS check in the UK or a WWCC in Australia.')}
${field(`${p}-link`, 'A link we can look at <small>Optional</small>', `<input id="${p}-link" name="link" type="text" inputmode="url" maxlength="200" aria-describedby="${p}-link-hint ${p}-link-err">`, 'A teaching profile or a sample lesson.')}
${area('topic', 'Anything else? <small>Optional</small>', 3, 'The times you could teach, or how you’d explain one hard idea.')}
${trap(p)}
${agree(p, 'I’m happy for you to reply by email.')}
<button class="btn" type="submit">Send application</button>
<p class="after">Sending this doesn’t commit you to anything.</p>
${close(p)}`;
}

/** kind is 'demo', 'batch' or 'partner'. */
export function requestForm(kind) {
  if (kind === 'partner') return partnerForm();
  const p = kind; // id prefix, so both forms can share a page
  const demo = kind === 'demo';
  const tutors = facts.tutors.map(({ id, name, subjects: takes }) => ({ id, name, takes }));

  return `${open(p)}
${group(`${p}-who`, 'Who is filling this in?',
    pick('radio', `${p}-who-parent`, 'who', 'Parent or guardian', 'Parent or guardian') +
    pick('radio', `${p}-who-adult`, 'who', 'Student aged 18 or over', 'Student aged 18 or over'),
    'Tick one. If you’re under 18, please ask a parent or guardian to send this.')}
${nameAndEmail(p)}
<div class="pair">
${field(`${p}-course`, 'Course', courseSelect(`${p}-course`))}
${field(`${p}-year`, 'Class', select(`${p}-year`, 'year', YEARS.map((y) => [y, y])))}
</div>
<div class="pair">
${demo ? field(`${p}-tutor`, 'Tutor', `<select id="${p}-tutor" name="tutor" aria-describedby="${p}-tutor-err" data-tutors="${esc(JSON.stringify(tutors))}"><option value="">Choose the course first</option></select>`) : ''}
${field(`${p}-place`, 'Where will the student join from?', select(`${p}-place`, 'place', places))}
</div>
${group(`${p}-times`, 'Which times usually suit?', times.map(([t, k]) => pick('checkbox', `${p}-t-${k}`, 'times', t, t)).join(''), '<span data-zone>In your own local time. Tick any that work.</span>')}
${demo
    ? field(`${p}-topic`, 'What question are they stuck on? <small>Optional</small>', `<textarea id="${p}-topic" name="topic" rows="4" maxlength="600" aria-describedby="${p}-topic-hint ${p}-topic-err"></textarea>`, 'Type the question or just the topic. Please leave out the student’s name and school.')
    : field(`${p}-topic`, 'Which topic would help most?', `<input id="${p}-topic" name="topic" type="text" maxlength="120" aria-describedby="${p}-topic-hint ${p}-topic-err">`, 'For example, circular motion, titration or integration by substitution.')}
${trap(p)}
${agree(p, 'I’m happy for you to reply by email.')}
<button class="btn" type="submit">${demo ? 'Send demo request' : 'Join the interest list'}</button>
<p class="after">${demo ? 'This is a request, not a booking. Nothing is confirmed until you hear back with a time.' : 'No charge and no commitment. Joining the list doesn’t reserve a seat.'}</p>
${close(p)}`;
}
