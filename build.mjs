// Builds the website from src/, public/ and site.facts.mjs. Needs Node 22.13 or later and nothing else.
//   node build.mjs          the preview: gaps are labelled and search engines are kept out
//   node build.mjs --live   the real site: refuses to build while a fact is missing
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import facts from './site.facts.mjs';

facts.live = process.argv.includes('--live');
facts.api = process.env.API ?? facts.api; // API=/api node build.mjs, to try the queue on your own computer
const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');

const { header, footer, strip, previewBar, aside, missing, setPage, esc, nums, motionSwitch } = await import('./src/layout.mjs');
const [home, physics, { chemistry }, { maths }, lessons, booking, boards] = await Promise.all(['home', 'physics', 'chemistry', 'maths', 'lessons', 'booking', 'boards'].map((f) => import(`./src/pages/${f}.mjs`)));

const makers = [home.default, boards.hub, boards.cbse, boards.icse, boards.uk, physics.physics, physics.vce, physics.hsc, chemistry, maths, lessons.oneToOne, lessons.smallGroup, lessons.tutors,
  booking.howToBook, booking.request, booking.partner, booking.login, booking.termsPage, booking.privacy, booking.notFound];
const pages = makers.map((make) => { setPage(''); const p = make(); return p; });
// Second pass, now that titles are known, so each gap is listed against its page.
missing.clear();
const short = { index: 'Home', boards: 'Boards', cbse: 'CBSE', 'icse-isc': 'ICSE and ISC', uk: 'UK', physics: 'Physics', 'vce-physics': 'VCE Physics', 'hsc-physics': 'NSW HSC Physics', chemistry: 'Chemistry', maths: 'Maths', 'become-a-partner': 'Become a partner', 'one-to-one': 'One-to-one', 'small-group': 'Small group', tutors: 'Tutors' };
makers.forEach((make, i) => { setPage(short[pages[i].id] ?? pages[i].title); pages[i] = make(); });
const foot = footer();

const names = {
  'prices.oneToOne': 'One-to-one price, per lesson', 'prices.smallGroup': 'Small-group price, per student per session',
  'smallGroup.topic': 'First group: topic', 'smallGroup.course': 'First group: year and course', 'smallGroup.tutor': 'First group: tutor', 'smallGroup.dates': 'First group: all four dates',
  'policies.changeCutoff': 'Notice needed to move a lesson', 'policies.dataStored': 'Where form entries are stored', 'policies.dataKept': 'How long form entries are kept',
};
const gaps = [...missing].map(([path, m]) => {
  const tutor = path.match(/^tutors\.(\d+)\./);
  return { path, label: names[path] ?? (tutor ? `${facts.tutors[tutor[1]].name}: ${m.label.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}` : m.label), pages: [...m.pages] };
});
if (!facts.siteUrl) gaps.push({ path: 'siteUrl', label: 'Web address', pages: ['Search and sharing links'] });
if (!facts.api) gaps.push({ path: 'api', label: 'Where form entries go', pages: ['Request a demo', 'Small group', 'Become a partner'] });

if (facts.live && gaps.length) {
  console.error(`Not built. ${gaps.length} facts in site.facts.mjs are still missing:\n${gaps.map((x) => `  ${x.path}  (${x.label})`).join('\n')}`);
  process.exit(1);
}

if (!facts.live) {
  pages.push({
    id: 'to-confirm', title: 'Still to confirm', description: 'Details to settle before the site goes live.',
    body: `<section class="prose"><div><h1>Still to confirm</h1><p>These ${nums(gaps.length)} details are missing from the launch draft, so the site prints TBC instead of a guess. This page is part of the preview only.</p>${aside('Send them in any order. Each one replaces its TBC.')}<ul class="todos">${gaps.map((x) => `<li><b>${esc(x.label)}</b><small>Used on: ${esc(x.pages.join(', '))}</small></li>`).join('')}</ul></div></section>`,
  });
}

const doc = (p) => `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.id === 'index' ? p.title : `${p.title} | Vector Classes`)}</title>
<meta name="description" content="${esc(p.description)}">
${facts.live && p.id !== '404' ? `<link rel="canonical" href="${facts.siteUrl}/${p.id === 'index' ? '' : `${p.id}.html`}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:type" content="website">` : '<meta name="robots" content="noindex,nofollow">'}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="roll.css">
<link rel="stylesheet" href="motion.css">
${motionSwitch}
<script type="module" src="js/site.js"></script>
</head>
<body>
${facts.live ? '' : previewBar}${strip}${header(p.nav ?? p.id)}
<main id="main" tabindex="-1">${p.body}
</main>
${foot}
</body>
</html>
`;

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'public'), dist, { recursive: true });
for (const p of pages) writeFileSync(join(dist, `${p.id}.html`), doc(p));
writeFileSync(join(dist, 'robots.txt'), facts.live ? `User-agent: *\nAllow: /\nSitemap: ${facts.siteUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
if (facts.live) {
  const urls = pages.filter((p) => p.id !== '404').map((p) => `<url><loc>${facts.siteUrl}/${p.id === 'index' ? '' : `${p.id}.html`}</loc></url>`);
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`);
}
console.log(`Built ${pages.length} pages into dist/. ${gaps.length ? `${gaps.length} facts still to confirm.` : 'No gaps.'}`);

export { pages, foot, facts };
