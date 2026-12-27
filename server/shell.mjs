// What every signed-in page shares: the website's own frame, and small form pieces. The look
// is public/styles.css with public/inside.css on top. No Node features here, because the
// preview runs the dashboards in the browser with this file too.
import { rolls } from '../public/js/roll.js';
import { logo, strip } from '../src/brand.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const button = (path, label, fields = '', quiet = false) => `<form method="post" action="${path}">${fields}<button${quiet ? ' class="quiet"' : ''}>${label}</button></form>`;
export const tick = (name, label) => `<label class="tick"><input type="checkbox" name="${name}" value="yes" required> <span>${label}</span></label>`;
export const options = (list) => list.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}">${esc(t)}</option>`; }).join('');
export const pick = (name, label, list) => `<label>${label}<select name="${name}" required>${list.length > 1 ? '<option value="">Choose one</option>' : ''}${options(list)}</select></label>`;
/** Figures in ruled boxes, like the marks table on the front of an exam. Each is [label, number] or [label, number, words after it]. */
export const counts = (list) => `<dl class="tally">${list.map(([k, n, after = '']) => `<div><dt>${k}</dt><dd>${rolls(n)}${after}</dd></div>`).join('')}</dl>`;

/* The tutor's pen */
const loop = '<path d="M22 9C44 0 90 3 96 27C100 49 68 58 43 57C15 56 1 43 5 26C9 11 33 3 63 6"/>';
/** Something ringed in red. `said` is what a screen reader hears. */
export const ring = (seen, said, big = false) => `<span class="ring${big ? ' big-ring' : ''}"><svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">${loop}</svg><span class="off">${said}</span><span aria-hidden="true">${seen}</span></span>`;
export const yes = '<svg class="pen-mark" viewBox="0 0 24 21" aria-hidden="true"><path d="M3 12Q6 14 8 18Q13 8 21 3"/></svg>';
export const no = '<svg class="pen-mark" viewBox="0 0 24 21" aria-hidden="true"><path d="M5 4Q12 10 19 18M19 3Q11 10 4 18"/></svg>';

export const DESK = [['/desk', 'Requests'], ['/desk/calendar', 'Calendar'], ['/desk/slots', 'Slots'], ['/desk/groups', 'Groups'], ['/desk/partners', 'Partners'], ['/desk/results', 'Results']];

/** On a phone, a table marked `cards` reads as one block a row, so each cell carries its column's name. */
const cards = (html) => html.replace(/<table class="cards">[\s\S]*?<\/table>/g, (t) => {
  const names = [...t.matchAll(/<th>(.*?)<\/th>/g)].map((m) => m[1]);
  return t.replace(/<tr><td[\s\S]*?<\/tr>/g, (row) => { let i = 0; return row.replace(/<td>/g, () => { const name = names[i++]; return i > 1 && name ? `<td data-l="${name}">` : '<td>'; }); });
});

/** `look` is staff, pupil or door (a login). `margin` keeps the tutor's margin down the right. */
export const page = (title, body, { here = '', error = '', done = '', open = true, role = 'Desk', nav = DESK, out = '/desk/logout', look = 'staff', margin = false } = {}) => `<!DOCTYPE html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} | Vector Classes</title><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/roll.css"><link rel="stylesheet" href="/inside.css"></head><body class="inside ${look}${margin ? '' : ' wide'}">
${strip}<header class="top"><a class="logo" href="${open ? nav[0][0] : '/'}">${logo}<span>Vector Classes</span><small>${esc(role)}</small></a>${open ? `<nav class="tabs" aria-label="Pages">${nav.map(([u, t]) => `<a href="${u}"${here === t ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><form method="post" action="${out}"><button class="as-link">Log out</button></form>` : ''}</header>
<main><h1>${esc(title)}</h1>${error ? `<p class="err-box" role="alert">${esc(error)}</p>` : ''}${done ? `<p class="ok" role="status">${yes}<span>${esc(done)}</span></p>` : ''}${cards(body)}</main></body></html>`;

/** A login, set like the front of an exam booklet. */
export const door = (title, area, label, action, rules, error) => page(title, `<form method="post" action="/${area}/login" class="cover"><label>${label}<input type="password" name="key" autocomplete="current-password" required autofocus></label><button>${action}</button></form><section><h2>Instructions</h2><ol class="abc">${rules.map((r) => `<li>${r}</li>`).join('')}</ol></section>`, { error, open: false, look: 'door', role: { desk: 'Desk', teacher: 'Teachers', student: 'Students and parents' }[area] });
