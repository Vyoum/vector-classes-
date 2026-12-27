// What every signed-in page shares: the frame, the look and small form pieces. No Node
// features here, because the preview runs the calendar in the browser with this file too.
import { rolls } from '../public/js/roll.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const button = (path, label, fields = '', quiet = false) => `<form method="post" action="${path}">${fields}<button${quiet ? ' class="quiet"' : ''}>${label}</button></form>`;
export const tick = (name, label) => `<label class="tick"><input type="checkbox" name="${name}" value="yes" required> ${label}</label>`;
export const options = (list) => list.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}">${esc(t)}</option>`; }).join('');
export const pick = (name, label, list) => `<label>${label}<select name="${name}" required>${list.length > 1 ? '<option value="">Choose one</option>' : ''}${options(list)}</select></label>`;
export const counts = (list) => `<div class="big">${list.map(([k, n]) => `<div><b>${rolls(n)}</b>${k}</div>`).join('')}</div>`;

export const css = `*{box-sizing:border-box}body{margin:0;font:16px/1.5 Archivo,"Helvetica Neue",Arial,sans-serif;color:#141414;background:#fff}
@font-face{font-family:Archivo;src:url(/fonts/archivo.woff2) format("woff2");font-weight:400 900}
@font-face{font-family:Vic;src:url(/fonts/edu-vic.woff2) format("woff2");font-weight:400 700}@font-face{font-family:Pen;src:url(/fonts/nanum-pen.woff2) format("woff2")}
header{background:#141414;color:#fff}header>div,main{max-width:1080px;margin:auto;padding:14px 20px}header>div{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center}header b{margin-right:auto}
header nav{display:flex;flex-wrap:wrap;gap:0 22px}@media (max-width:760px){header nav{order:3;flex-basis:100%;flex-wrap:nowrap;overflow-x:auto;margin-inline:-20px;padding-inline:20px}header nav a{white-space:nowrap}}header a,header button{color:#fff;font-weight:600;padding:10px 0}header a[aria-current]{text-decoration-thickness:3px;text-underline-offset:6px}header a:not([aria-current]){text-decoration:none}header form{margin:0}header button{background:none;border:0;font:inherit;font-weight:600;cursor:pointer;min-height:44px}
main a{color:inherit}main{padding-block:28px 80px}h1{font-size:32px;line-height:1.1;margin:0 0 18px;letter-spacing:-.02em}h2{font-size:21px;margin:34px 0 10px}p{margin:0 0 12px;max-width:68ch}ul{margin:0;padding:0;list-style:none}
.box,table{background:#fff;border-radius:0}.box{padding:20px;margin-bottom:16px}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:11px 14px;border-bottom:1px solid #b9b9b9}th{font-size:14px}
td form{display:inline-block;margin:0 6px 6px 0}form{margin:0 0 14px}label{display:block;font-weight:600;margin-bottom:12px}.tick{font-weight:400;display:flex;gap:10px;align-items:flex-start}.tick input{width:20px;height:20px;flex:none;margin-top:2px}
input:not([type=checkbox],[type=radio]),select,textarea{display:block;width:100%;max-width:440px;min-height:44px;margin-top:4px;padding:9px 11px;border:1px solid #141414;border-radius:0;font:inherit;background:#fff;color:inherit}textarea{max-width:none}
button{min-height:44px;padding:8px 18px;border:0;border-radius:0;background:#141414;color:#fff;font:inherit;font-weight:700;cursor:pointer}button.quiet{background:#ececec;color:#141414}:focus-visible{outline:3px solid #c4161c;outline-offset:2px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:0 24px}.err{background:#fff;border:3px solid #c4161c;padding:14px 18px;border-radius:0;font-weight:600;margin-bottom:18px}.ok{background:#ececec;padding:14px 18px;border-radius:0;font-weight:600;margin-bottom:18px}
.tag{display:inline-block;padding:1px 9px;border-radius:0;background:#ececec;font-size:14px;font-weight:600;white-space:nowrap}.tag.new,.tag.payment_failed{background:#ececec}.log li,.times li{padding:4px 0}.log time{color:#595959;font-size:14px;margin-right:8px}
.mail{margin-bottom:12px}.mail summary{font-weight:600;cursor:pointer;padding:10px 0}.big{margin-bottom:18px;display:flex;flex-wrap:wrap;gap:16px 44px}.big b{display:block;font-size:44px;line-height:1.05;letter-spacing:-.03em}dl{display:grid;grid-template-columns:130px 1fr;gap:6px 12px;margin:0}dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere;white-space:pre-line}`;

export const DESK = [['/desk', 'Requests'], ['/desk/calendar', 'Calendar'], ['/desk/slots', 'Slots'], ['/desk/groups', 'Groups'], ['/desk/partners', 'Partners'], ['/desk/results', 'Results']];

export const page = (title, body, { here = '', error = '', done = '', open = true, brand = 'Vector Classes desk', nav = DESK, out = '/desk/logout', style = '' } = {}) => `<!DOCTYPE html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} | ${esc(brand)}</title><link rel="stylesheet" href="/roll.css"><style>${css}${style}</style></head><body>
<header><div><b>${esc(brand)}</b>${open ? `<nav aria-label="Pages">${nav.map(([u, t]) => `<a href="${u}"${here === t ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><form method="post" action="${out}"><button>Log out</button></form>` : ''}</div></header>
<main><h1>${esc(title)}</h1>${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}${done ? `<p class="ok" role="status">${esc(done)}</p>` : ''}${body}</main></body></html>`;

