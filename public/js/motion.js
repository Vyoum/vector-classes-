// The page writes itself as you scroll: print rises in, diagrams are drawn, the student's
// working is written line by line, then the tutor circles the slip and adds a note.
//
// Everything is in the page from the start. A one-line script in the head adds `motion` to
// <html> (never for people who've asked for less motion) and takes it off again if this file
// doesn't arrive, so nothing can stay hidden. The styles are in motion.css.
import { rollNumbers } from './roll.js';

// What comes in as one piece. Lists come in a line at a time.
const PIECES = `.sec,.stem,.question>.fig,.part>.no,.ask,.choices button,.reply,.bench,.tray,.row,textarea.lines,.verdict,.alone,
.plain>h2,.plain>p,.plain>.fig,.plain>.controls,.plain>.scroll,.plain>.exam,.two>div>p,.two>div>.fine,.ruled>div,.units>div,.abc>li,.contents>li,
.next,.person>.photo,.person>img,.person h2,.person .btn,.brief>h2,.brief>p,.field,.request>.btn,.after,
.seating>.fig,.scripts h2,.scripts .q,.scripts svg:not(.pen),.scripts>.fine,.prose h1,.prose h2,.prose p,.todos>li`;
const LINE = 0.6; // seconds between one line of working and the next
const WRITE = 1; // seconds to write a line

/** Draw a diagram's lines. The finished drawing is what's in the page; this only plays over it. */
function drawFigure(svg) {
  const shapes = [...svg.querySelectorAll('path,circle,ellipse,rect,text')].filter((s) => !s.closest('.hit'));
  shapes.forEach((s, i) => {
    const delay = 200 + (i / shapes.length) * 1300;
    const single = s.tagName !== 'text' && !s.matches('.dash,.faint,.wait,.solid,.thin,.heat') && (s.getAttribute('d')?.match(/M/g)?.length ?? 1) < 4;
    if (single) {
      const L = s.getTotalLength();
      s.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 1100, delay, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'backwards' });
    } else s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay, fill: 'backwards' });
  });
}

/** `onSlip(slip)` is told when the pen reaches a slip, so the ring can be drawn. */
export function startMotion(onSlip) {
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return false;
  const later = (seconds, work) => setTimeout(work, seconds * 1000);

  const pieces = [...document.querySelectorAll(PIECES)];
  // A block of working and the tutor's reply to it: written in order, as one performance.
  const scripts = [...document.querySelectorAll('.part,.scripts>div')].map((el) => ({ el, lines: [...el.querySelectorAll('.student>p')], notes: [...el.querySelectorAll('.tutor')] }));
  const asides = [...document.querySelectorAll('.tutor')].filter((n) => !n.closest('.part,.scripts>div,.reply,.lead'));

  for (const p of pieces) p.classList.add('piece');
  for (const s of scripts) for (const x of [...s.lines, ...s.notes]) x.classList.add('written');
  for (const n of asides) n.classList.add('written');

  const show = (el, wait = 0) => {
    if (el.classList.contains('in')) return;
    el.style.setProperty('--wait', `${wait}s`);
    el.classList.add('in');
    later(wait + 0.25, () => rollNumbers(el));
  };
  const perform = new Map();
  for (const s of scripts) perform.set(s.el, () => {
    s.lines.forEach((l, i) => show(l, 0.5 + i * LINE));
    const slip = s.el.querySelector('.slip');
    const at = slip ? 0.5 + s.lines.findIndex((l) => l.contains(slip)) * LINE + WRITE : 0.5 + s.lines.length * LINE;
    if (slip) later(at, () => onSlip(slip));
    s.notes.forEach((n, i) => show(n, at + (slip ? 0.9 : 0) + i * 0.9));
  });
  for (const n of asides) perform.set(n, () => show(n, 0.4));

  // Things that arrive together follow one another in, in reading order.
  let queue = 0;
  let last = 0;
  const done = new Set();
  const begin = (el, gone) => {
    seen.unobserve(el);
    done.add(el);
    if (gone) el.classList.add('still');
    if (perform.has(el)) { perform.get(el)(); return; }
    show(el, gone ? 0 : Math.min(queue++, 7) * 0.12);
    const svg = el.matches('svg') ? el : el.querySelector(':scope>svg');
    if (svg && !gone) drawFigure(svg);
  };
  const seen = new IntersectionObserver((list) => {
    const now = performance.now() / 1000;
    if (now - last > 0.3) queue = 0;
    last = now;
    for (const e of list) {
      const el = e.target;
      const gone = e.boundingClientRect.bottom < 0; // scrolled past already: just be there
      if (!e.isIntersecting && !gone) continue;
      begin(el, gone);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  const all = [...pieces, ...perform.keys()];
  for (const el of all) seen.observe(el);
  // The strip at the foot of the window that waits for a little more scrolling must not
  // hold anything back once there's nothing left to scroll.
  const atEnd = () => {
    if (scrollY + innerHeight < root.scrollHeight - 4) return;
    for (const el of all) {
      const box = el.getBoundingClientRect();
      if (box.height && box.top < innerHeight && !el.matches('.in') && !done.has(el)) begin(el);
    }
  };
  addEventListener('scroll', atEnd, { passive: true });
  addEventListener('resize', atEnd);
  later(0.5, atEnd);

  // Rules under and over sections are drawn too.
  const rules = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.classList.add('ruled-in'); rules.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of document.querySelectorAll('.plain,.person,.booklet,.sec')) rules.observe(el);

  const lead = document.querySelectorAll('.lead .slip');
  if (lead.length) {
    const heads = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { heads.unobserve(e.target); later(1.3, () => onSlip(e.target)); } });
    for (const s of lead) heads.observe(s);
  }
  // Someone tabbing ahead of the scroll shouldn't land on something they can't see.
  document.addEventListener('focusin', (e) => { const p = e.target.closest?.('.piece:not(.in)'); if (p) show(p); });
  root.classList.add('ready');
  return true;
}
