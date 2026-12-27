// Builds the site, then folds every page into one self-contained file, preview/index.html,
// for sharing a private preview. The real site is dist/; nothing here is deployed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, foot, facts } from './build.mjs';
import { header, motionSwitch, strip, previewBar } from './src/layout.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const read = (f, enc = 'utf8') => readFileSync(join(root, 'public', f), enc);
const route = (id) => (id === 'index' ? 'home' : id);
const links = (html) => html.replace(/href="([a-z0-9-]+)\.html"/g, (_, id) => `href="#${route(id)}"`);

const css = `${read('styles.css')}\n${read('roll.css')}\n${read('motion.css')}`.replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${read(f, 'base64')})`);
const js = `${['diagrams', 'roll', 'motion'].map((f) => read(`js/${f}.js`).replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n')}\n${read('js/site.js').replace(/^import .*$/gm, '')}`;
const tutors = facts.tutors.map(({ id, name }) => ({ id, name }));
// The dashboards, run in the browser with made-up students. The real ones need the server.
const demo = ['server/refused.mjs', 'src/brand.mjs', 'server/shell.mjs', 'server/time.mjs', 'server/calendar.mjs', 'server/classroom.mjs', 'server/portal.mjs', 'src/dashboard-demo.mjs'].map((f) => readFileSync(join(root, f), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n').replace(/<\/(?=script|style)/g, '<\\/');
const demoBar = `<div class="demobar"><p><b>Demo with made-up students.</b> Changes last until you reload.</p><p>See it as ${[...tutors.map((t) => ['teacher', t.id, `${t.name.split(' ')[0]}, teacher`]), ['student', '1', 'Asha, student']].map(([k, id, t], i) => `<button type="button" data-as="${k}" data-id="${id}" aria-pressed="${!i}">${t}</button>`).join('')}<a href="#home">Back to the website</a></p></div><div id="dashboard-demo"></div>`;
const shown = pages.filter((p) => p.id !== '404');

const router = `
const titles = ${JSON.stringify(Object.fromEntries([...shown, { id: 'dashboards', title: 'Dashboards' }].map((p) => [route(p.id), [p.id === 'index' ? p.title : `${p.title} | Vector Classes`, p.nav ?? p.id]])))};
let now = '';
let seeAs;
for (const b of document.querySelectorAll('[data-as]')) b.onclick = () => { seeAs(b.dataset.as, b.dataset.id); for (const x of document.querySelectorAll('[data-as]')) x.setAttribute('aria-pressed', x === b); };
function show(first) {
  const id = location.hash.slice(1) || 'home';
  if (!titles[id] || id === now) return;
  now = id;
  document.body.classList.toggle('desk-demo', id === 'dashboards');
  if (id === 'dashboards') seeAs ??= dashboardDemo(document.getElementById('dashboard-demo'), ${JSON.stringify(tutors)});
  for (const page of document.querySelectorAll('.page')) page.hidden = page.id !== 'page-' + id;
  for (const a of document.querySelectorAll('#nav a')) a.toggleAttribute('aria-current', a.hash === '#' + titles[id][1]);
  document.querySelectorAll('#nav a[aria-current]').forEach((a) => a.setAttribute('aria-current', 'page'));
  document.title = titles[id][0];
  if (first !== true) { scrollTo(0, 0); document.getElementById(id === 'dashboards' ? 'page-dashboards' : 'main').focus({ preventScroll: true }); }
}
addEventListener('hashchange', show);
show(true);
document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); document.getElementById('main').focus(); });`;

// Puts typed answers back if the preview is updated while someone has it open.
const keep = `<script type="module">const h=self.claude?.hot,$=i=>document.getElementById(i),v=e=>/checkbox|radio/.test(e.type)?e.checked:e.value,was={},t={},L=new Promise(r=>addEventListener('DOMContentLoaded',r)).then(()=>document.querySelectorAll('input,textarea,select').forEach(e=>{if(/^[cr]|-o/.test(e.type)||!/[^a-z](file|select-m.*|pass(wd|words?|code|phrase|port)?|pwd|[a-z]*(secret|token)|(api|private)[\\W_]*keys?|cc(n.*)?|(credit|debit)?card(n.*)?|cv[vc]|security[\\W_]*(code|num.*)|ssn|iban|pin(code)?|t?otp|(account|routing)[\\W_]*n(um(ber)?|o)|one-time)[^a-z]/i.test(['',e.type,e.id,e.name,e.autocomplete,e.ariaLabel,e.placeholder,e.labels?.[0]?.textContent,''].join().replace(/[A-Z]+/g,c=>' '+c)))was[e.id]=v(e)}));let n=0;for(const x of['keydown','pointerdown'])addEventListener(x,e=>e.isTrusted&&(n=0),true);addEventListener('input',e=>{t[e.target.id]=1;h?.snapshot(()=>({_:Object.keys(t).filter(i=>i in was&&$(i)).map(i=>[i,was[i],v($(i))]),n:n+1}))},true);h?.ready(async d=>{await L;if((n=d.n|0)<9)d._?.forEach(([i,a,b])=>{const e=$(i),c=e&&v(e);if(e&&was[i]===a&&c!==b)if(b===!!b)e.click();else if(e.value=b,e.value!==b)e.value=c;else for(const x of['input','change'])e.dispatchEvent(new Event(x,{bubbles:true}))})})</script>`;

const html = `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vector Classes website preview</title>
<meta name="claude:search" content="A clickable private preview of a tutoring website for senior high school Physics, Chemistry and Maths in Australia. Set like a marked exam paper: black print, a student’s blue working and a tutor’s red pen. Visitors answer a question, change a power line’s voltage, run a titration, move the edge of an integral, and fill in a demo request or teacher application that sends nothing. Also: tutoring site mock-up, website draft.">
<meta name="robots" content="noindex,nofollow">
${motionSwitch}
<style id="site-css">${css}</style>
<style id="inside-css" media="not all">${read('inside.css')}</style>
<style>
.page[hidden]{display:none}
.desk-demo>:is(.strip,.preview,.top,main,footer){display:none}#page-dashboards:focus{outline:none}.demobar{margin-left:var(--strip-w);display:flex;flex-wrap:wrap;gap:0 28px;justify-content:space-between;align-items:center;padding:8px 20px;border-bottom:1px solid #141414;font-size:15px}.demobar p{margin:0;display:flex;flex-wrap:wrap;gap:0 16px;align-items:center;max-width:none}.demobar button{border:0;background:none;font:inherit;color:inherit;min-height:44px;padding:0;cursor:pointer}.demobar button[aria-pressed=true]{font-weight:700;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:6px}.demobar a{display:inline-flex;align-items:center;min-height:44px}</style>
</head>
<body>
${links(previewBar.replace('</aside>', ' <a href="#dashboards">Try the dashboards</a></aside>') + strip + header(''))}
<main id="main" tabindex="-1">
${shown.map((p) => `<div class="page" id="page-${route(p.id)}"${p.id === 'index' ? '' : ' hidden'}>${links(p.id === 'login' ? p.body.replace('</section>', '</section><section class="plain two"><h2>In this preview</h2><div><p><a href="#dashboards">Try the dashboards</a> as a teacher or a student, with made-up lessons.</p></div></section>') : p.body)}</div>`).join('\n')}
</main>
<div class="page" id="page-dashboards" tabindex="-1" hidden>${demoBar}</div>
${links(foot)}
<script type="module">{
${js}
const dashboardDemo = (() => {
${demo}
return dashboardDemo; })();
${router}
}</script>
${keep}
</body>
</html>
`;
mkdirSync(join(root, 'preview'), { recursive: true });
writeFileSync(join(root, 'preview', 'index.html'), html);
console.log(`Preview: preview/index.html, ${Math.round(html.length / 1024)} KB`);
