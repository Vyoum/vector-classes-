// Shared page furniture: escaping, missing facts, working and marks, header, footer.
import facts from '../site.facts.mjs';
import { subjects } from '../courses.mjs';

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const missing = new Map(); // path -> { label, pages }
let currentPage = '';
export const setPage = (title) => { currentPage = title; };

/** Mark the numbers in a piece of text, so they roll into place as they come into view. */
export const nums = (text) => String(text).replace(/\d[\d,.]*\d|\d/g, (n) => `<span class="num">${n}</span>`);
const rolling = /^(prices|durations)\./;

/** Print a fact from site.facts.mjs, or a quiet TBC while it is still null. */
export function fact(path, label) {
  const value = path.split('.').reduce((o, k) => o?.[k], facts);
  if (value !== null && value !== undefined && value !== '') return rolling.test(path) ? nums(esc(value)) : esc(value);
  if (!missing.has(path)) missing.set(path, { label, pages: new Set() });
  missing.get(path).pages.add(currentPage);
  return `<abbr class="tbc" title="${esc(label)} to be confirmed">TBC</abbr>`;
}

/** The names of the tutors who take a subject, or TBC until there is one. */
export function tutorsOf(id) {
  const names = facts.tutors.filter((t) => t.subjects.includes(id)).map((t) => esc(t.name));
  if (names.length) return names.join(', ');
  const label = `${subjects.find((s) => s.id === id).name} tutor`;
  if (!missing.has(`tutors: ${id}`)) missing.set(`tutors: ${id}`, { label, pages: new Set() });
  missing.get(`tutors: ${id}`).pages.add(currentPage);
  return `<abbr class="tbc" title="${label} to be confirmed">TBC</abbr>`;
}

/** Who takes what, one subject to a line. */
export const tutorList = () => subjects.map((s) => `${s.name}: ${tutorsOf(s.id)}`).join('<br>');
/** For a subject page: who you'd have, or that you'll be told before you agree. */
export const tutorLine = (id) => (facts.tutors.some((t) => t.subjects.includes(id)) ? `<a href="tutors.html">${tutorsOf(id)}</a>, from the demo onwards.` : `${tutorsOf(id)}. You’ll see their name and background before you agree to a demo.`);

/* Working and marking. Blue is always the student's pen, red is always the tutor's. */
export const frac = (top, bottom) => `<span class="fr"><span>${top}</span><span>${bottom}</span></span>`;
/** The part of the student's working that the tutor circles. */
export const slip = (id, text) => `<span class="slip" data-slip="${id}">${text}</span>`;
/** The tutor's note. A pen line joins it to the slip with the same id on wide screens. */
export const note = (id, text) => `<p class="tutor note" data-note="${id}">${text}</p>`;
/** A tutor's aside that sits in the margin of any section. */
export const aside = (text, id = '') => `<div class="margin"><p class="tutor note"${id ? ` data-note="${id}"` : ''}>${text}</p></div>`;
/** Units in the tutor's hand: that font draws small capitals, so V and W need lifting. */
export const unit = (u) => u.replace(/[VW]/g, (c) => `<span class="up">${c}</span>`);
export const work = (lines, hand = 'vic') => `<div class="student ${hand}">${lines.map((l) => `<p>${l}</p>`).join('')}</div>`;
export const part = (letter, marks, ask, answer, margin = '') => `<div class="part"><b class="no">${letter}</b><div class="ask"><p>${ask}</p>${marks ? `<span class="marks">${nums(marks)}</span>` : ''}</div><div class="answer">${answer}</div><div class="margin">${margin}</div></div>`;
/** A heading that names the subject of the questions under it, the way exams head a section. */
export const section = (letter, name) => `<h2 class="sec">Section ${letter}: ${name}</h2>`;
export const example = '<p class="fine">We wrote this example to show how a tutor marks. It isn’t a real student’s work.</p>';

const nav = [['boards', 'Boards'], ['physics', 'Physics'], ['chemistry', 'Chemistry'], ['maths', 'Maths'], ['one-to-one', 'One-to-one'], ['small-group', 'Small group'], ['tutors', 'Tutors'], ['how-to-book', 'How to book'], ['login', 'Login']];

const logo = '<svg viewBox="0 0 30 26" width="30" height="26" aria-hidden="true"><path d="M3 3L13 23L24.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M28.5 .8L26.6 9.6L21 5.7Z" fill="currentColor"/></svg>';

export const header = (id) => `
<header class="top"><a class="skip" href="#main">Skip to content</a>
  <a class="logo" href="index.html">${logo}<span>Vector Classes</span></a>
  <nav aria-label="Main" id="nav">${nav.map(([to, t]) => `<a href="${to}.html"${to === id ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a class="ask-link" href="request-a-demo.html">Request a demo</a></nav>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
</header>`;

/** Goes in the head: hides what will animate in, and gives up after 3 seconds if js/motion.js never arrives. */
export const motionSwitch = `<script>if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&'IntersectionObserver'in self){const c=document.documentElement.classList;c.add('motion');setTimeout(()=>c.contains('ready')||c.remove('motion'),3000)}</script>`;

export const strip = '<div class="strip" aria-hidden="true"><b>V</b><b>C</b><span>Do not write in this area.</span></div>';

export const previewBar = '<aside class="preview" aria-label="Preview notice">Preview. TBC marks a detail to confirm. <a href="to-confirm.html">See the list</a></aside>';

export const footer = () => {
  setPage('Footer');
  return `<footer>
  <p class="end">End of page</p>
  <nav aria-label="More pages"><a href="cbse.html">CBSE</a><a href="icse-isc.html">ICSE and ISC</a><a href="uk.html">UK GCSE and A level</a><a href="vce-physics.html">VCE Physics</a><a href="hsc-physics.html">NSW HSC Physics</a><a href="chemistry.html">Chemistry</a><a href="maths.html">Maths</a><a href="one-to-one.html">One-to-one</a><a href="small-group.html">Small group</a><a href="tutors.html">Tutors</a><a href="how-to-book.html">How to book</a><a href="become-a-partner.html">Become a partner</a><a href="login.html">Login</a><a href="terms.html">Terms</a><a href="privacy.html">Privacy</a></nav>
  <p class="fine">Business name ${fact('business.legalName', 'Business name')}, ABN ${fact('business.abn', 'ABN')}, email ${fact('contact.email', 'Contact email')}. Vector Classes is independent and isn’t endorsed by CBSE, the CISCE, any UK exam board, the VCAA or NESA. VCE is a registered trademark of the VCAA.</p>
</footer>`;
};

export const next = (title, text, label = 'Request a demo', to = 'request-a-demo.html') => `<section class="next"><div><h2>${title}</h2><p>${text}</p></div><a class="btn" href="${to}">${label}</a></section>`;

/** A ruled table of plain facts. */
export const table = (caption, rows) => `<dl class="ruled" aria-label="${caption}">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
/** Contents lines, with a rule running out to the detail. */
export const contents = (rows) => `<ul class="contents">${rows.map(([to, name, detail]) => `<li><a href="${to}.html"><span>${name}</span><i></i><span>${detail}</span></a></li>`).join('')}</ul>`;
