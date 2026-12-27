// One form, two uses: a demo request and the no-charge small-group interest list.
import facts from '../site.facts.mjs';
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
  ['VIC', 'Victoria', 'Australia/Melbourne'], ['NSW', 'New South Wales', 'Australia/Sydney'],
  ['ACT', 'Australian Capital Territory', 'Australia/Sydney'], ['QLD', 'Queensland', 'Australia/Brisbane'],
  ['SA', 'South Australia', 'Australia/Adelaide'], ['WA', 'Western Australia', 'Australia/Perth'],
  ['TAS', 'Tasmania', 'Australia/Hobart'], ['NT', 'Northern Territory', 'Australia/Darwin'],
  ['Other', 'Outside Australia', 'local'],
];

const times = [
  ['Weekdays, 4 to 6 pm', 'wd1'], ['Weekdays, 6 to 9 pm', 'wd2'],
  ['Saturday morning', 'sat1'], ['Saturday afternoon', 'sat2'], ['Sunday', 'sun'],
];

export function requestForm(kind) {
  const p = kind; // id prefix, so both forms can share a page
  const demo = kind === 'demo';
  const tutors = facts.tutors.map((t) => [t.id, t.name]);

  return `<form class="request" id="${p}-form" data-kind="${kind}" data-api="${esc(facts.api ?? '')}" novalidate>
<div class="errors" role="alert" tabindex="-1" hidden></div>
${group(`${p}-who`, 'Who is filling this in?',
    pick('radio', `${p}-who-parent`, 'who', 'Parent or guardian', 'Parent or guardian') +
    pick('radio', `${p}-who-adult`, 'who', 'Student aged 18 or over', 'Student aged 18 or over'),
    'Tick one. If you’re under 18, please ask a parent or guardian to send this.')}
<div class="pair">
${field(`${p}-name`, 'Your name', `<input id="${p}-name" name="name" type="text" autocomplete="name" maxlength="80" aria-describedby="${p}-name-err">`)}
${field(`${p}-email`, 'Your email', `<input id="${p}-email" name="email" type="email" autocomplete="email" maxlength="120" aria-describedby="${p}-email-err">`)}
</div>
<div class="pair">
${field(`${p}-course`, 'Course', select(`${p}-course`, 'course', [['VCE Physics', 'VCE Physics'], ['NSW HSC Physics', 'NSW HSC Physics'], ['Another senior course', 'Another senior course']]))}
${field(`${p}-year`, 'Year level', select(`${p}-year`, 'year', [['Year 11', 'Year 11'], ['Year 12', 'Year 12']]))}
</div>
<div class="pair">
${demo ? field(`${p}-tutor`, 'Tutor', select(`${p}-tutor`, 'tutor', [...tutors, ...(tutors.length > 1 ? [['any', 'No preference']] : [])]).replace(tutors.length === 1 ? `value="${tutors[0][0]}"` : '\0', `value="${tutors[0][0]}" selected`)) : ''}
${field(`${p}-place`, 'Where will the student join from?', select(`${p}-place`, 'place', places))}
</div>
${group(`${p}-times`, 'Which times usually suit?', times.map(([t, k]) => pick('checkbox', `${p}-t-${k}`, 'times', t, t)).join(''), '<span data-zone>In your own local time. Tick any that work.</span>')}
${demo
    ? field(`${p}-topic`, 'What question are they stuck on? <small>Optional</small>', `<textarea id="${p}-topic" name="topic" rows="4" maxlength="600" aria-describedby="${p}-topic-hint ${p}-topic-err"></textarea>`, 'Type the question or just the topic. Please leave out the student’s name and school.')
    : field(`${p}-topic`, 'Which topic would help most?', `<input id="${p}-topic" name="topic" type="text" maxlength="120" aria-describedby="${p}-topic-hint ${p}-topic-err">`, 'For example, circular motion or the photoelectric effect.')}
<div class="trap" aria-hidden="true"><label for="${p}-website">Leave this empty</label><input id="${p}-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
<div class="field" data-field="${p}-ok"><label class="opt" for="${p}-ok"><input type="checkbox" id="${p}-ok" name="ok" aria-describedby="${p}-ok-err"><span>I’ve read the <a href="privacy.html">privacy page</a> and I’m happy for you to reply by email.</span></label><p class="err" id="${p}-ok-err" hidden></p></div>
<button class="btn" type="submit">${demo ? 'Send demo request' : 'Join the interest list'}</button>
<p class="after">${demo ? 'This is a request, not a booking. Nothing is confirmed until you hear back with a time.' : 'No charge and no commitment. Joining the list doesn’t reserve a seat.'}</p>
<noscript><p class="after">This form needs JavaScript switched on.</p></noscript>
</form>
<div class="done" id="${p}-done" tabindex="-1" hidden></div>`;
}
