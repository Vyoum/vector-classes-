import { projectile, transmission, orbit, throwLayout, throwSVG, lineSVG, orbitSVG } from './diagrams.js';

const $ = (id) => document.getElementById(id);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/* Phone menu */
{
  const button = document.querySelector('.menu');
  const nav = $('nav');
  const set = (open) => {
    button.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
  };
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', () => set(false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); button.focus(); }
  });
}

/* In-page jumps that work the same on the live site and in the one-file preview */
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-jump]');
  if (!link) return;
  e.preventDefault();
  $(link.dataset.jump).scrollIntoView({ block: 'start' });
  $(link.dataset.jump).querySelector('input').focus({ preventScroll: true });
});

/* Physics page: throw the ball */
if ($('throw')) {
  const svg = $('throw');
  const speed = $('speed');
  const angle = $('angle');
  const draw = () => {
    const W = svg.clientWidth;
    const H = svg.clientHeight;
    if (!W || !H) return;
    const s = +speed.value;
    const a = +angle.value;
    const p = projectile(s, a);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = throwSVG(W, H, s, a);
    $('speed-out').textContent = `${s.toFixed(1)} m/s`;
    $('angle-out').textContent = `${a}°`;
    $('r-range').textContent = `${p.range.toFixed(1)} m`;
    $('r-height').textContent = `${p.height.toFixed(1)} m`;
    $('r-time').textContent = `${p.time.toFixed(1)} s`;
  };
  speed.addEventListener('input', draw);
  angle.addEventListener('input', draw);

  let held = false;
  svg.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.grip')) return;
    held = true;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('held');
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!held) return;
    const box = svg.getBoundingClientRect();
    const { x0, ground, arrowScale } = throwLayout(svg.clientWidth, svg.clientHeight);
    const dx = (e.clientX - box.left - x0) / arrowScale;
    const dy = (ground - (e.clientY - box.top)) / arrowScale;
    speed.value = clamp(Math.hypot(dx, dy), +speed.min, +speed.max);
    angle.value = clamp((Math.atan2(dy, dx) * 180) / Math.PI, +angle.min, +angle.max);
    draw();
  });
  const drop = () => { held = false; svg.classList.remove('held'); };
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);
  // While the arrow is held, the page must not scroll under the finger.
  svg.addEventListener('touchstart', (e) => { if (e.target.closest('.grip')) e.preventDefault(); }, { passive: false });
  const sizeWatch = new ResizeObserver(draw);
  sizeWatch.observe(svg);
}

/* Home: question 2, marked as you answer */
{
  const replies = {
    A: ['✗', 'That’s only the upward part. What’s pushing it back along the ground?'],
    B: ['✗', '8.6 is how fast it was going up when it left. That part is gone by the top.'],
    C: ['✓', 'Yes. 15 cos 35° is all that’s left, and nothing takes it away.'],
    D: ['✗', 'That’s at launch. It has lost some of that on the way up. Which part?'],
  };
  $('answers')?.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const other of $('answers').children) other.setAttribute('aria-pressed', other === b);
    const [mark, text] = replies[b.dataset.a];
    const p = document.createElement('p');
    p.className = 'tutor';
    const m = p.appendChild(document.createElement('span'));
    m.className = 'mark';
    m.setAttribute('role', 'img');
    m.setAttribute('aria-label', mark === '✓' ? 'Right.' : 'Not yet.');
    m.innerHTML = mark === '✓' ? '<svg viewBox="0 0 30 26"><path d="M3 15q4 3 7 8Q16 9 28 2"/></svg>' : '<svg viewBox="0 0 30 26"><path d="M5 4q9 8 19 19M24 3Q14 11 6 23"/></svg>';
    p.append(text);
    $('reply').replaceChildren(p);
  });
}

/* Home: what they write in question 3 goes into the request form */
{
  const store = (f) => { try { return f(sessionStorage); } catch { return null; } };
  const topic = $('demo-topic');
  const link = document.querySelector('[data-carry]');
  link?.addEventListener('click', () => {
    const text = $(link.dataset.carry).value.trim();
    if (!text) return;
    if (topic) topic.value = text;
    else store((s) => s.setItem('question', text));
  });
  const kept = topic && store((s) => s.getItem('question'));
  if (kept) { topic.value = kept; store((s) => s.removeItem('question')); }
}

/* The tutor's pen: a ring round each slip, joined to its note in the margin. */
{
  // Repeatable wobble, so a redraw on resize doesn't change the handwriting.
  const wobble = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2; };
  const f = (x) => x.toFixed(1);
  function ring(x, y, w, h, r) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const pts = [];
    for (let i = 0; i <= 15; i++) { // a little past a full turn, the way a pen overshoots
      const t = -2.2 + (i / 14) * Math.PI * 2;
      const out = 1 + (i / 15) * 0.09 + r() * 0.025;
      pts.push([cx + (w / 2) * out * Math.cos(t), cy + (h / 2) * out * Math.sin(t)]);
    }
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f((pts[i][0] + pts[i + 1][0]) / 2)} ${f((pts[i][1] + pts[i + 1][1]) / 2)}`;
    return d;
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = !calm && 'IntersectionObserver' in window
    ? new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.closest('.marked').classList.add('inked'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -25% 0px' }) : null;

  for (const area of document.querySelectorAll('.marked')) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'pen');
    svg.setAttribute('aria-hidden', 'true');
    area.append(svg);
    area.classList.add('ringed');
    const draw = () => {
      const box = area.getBoundingClientRect();
      if (!box.width) return;
      let d = '';
      area.querySelectorAll('.slip').forEach((slip, i) => {
        const r = wobble(97 + i * 1311);
        const s = slip.getBoundingClientRect();
        const x = s.left - box.left - 9;
        const y = s.top - box.top - 1;
        const w = s.width + 18;
        const h = s.height + 2;
        d += `<path pathLength="1" style="--i:${i * 2}" d="${ring(x, y, w, h, r)}"/>`;
        const n = area.querySelector(`[data-note="${slip.dataset.slip}"]`)?.getBoundingClientRect();
        if (!n || n.left < s.right + 40) return;
        const nx = n.left - box.left - 10;
        const ny = n.top - box.top + 13;
        const big = h > 45; // the headline: leave from the side, where the line is clear
        const sx = x + w * (big ? 1.05 : 0.9);
        const sy = y + h * (big ? 0.5 : 0.12);
        d += `<path pathLength="1" style="--i:${i * 2 + 1}" d="M${f(sx)} ${f(sy)}C${f(sx + (nx - sx) * 0.25)} ${f(sy - (big ? 4 : 16))} ${f(sx + (nx - sx) * 0.7)} ${f(ny - (big ? 0 : 9))} ${f(nx)} ${f(ny)}"/>`;
      });
      svg.innerHTML = d;
    };
    new ResizeObserver(draw).observe(area);
    document.fonts?.ready.then(draw);
    if (seen) seen.observe(area.querySelector('.slip'));
    if (seen) area.classList.add('pending');
  }
}

/* VCE: the power line */
for (const input of document.querySelectorAll('input[name=volts]')) {
  input.addEventListener('change', () => {
    const t = transmission(+input.value);
    $('line').innerHTML = lineSVG(+input.value);
    const out = (k, v) => { $('line-out').querySelector(`[data-o=${k}]`).textContent = v; };
    out('current', `${t.current < 10 ? t.current.toFixed(1) : t.current} A`);
    out('loss', `${t.loss < 10 ? t.loss.toFixed(1) : t.loss} W`);
    out('share', `${(t.share * 100).toFixed(1)}%`);
  });
}

/* HSC: the orbit */
$('alt')?.addEventListener('input', (e) => {
  const o = orbit(+e.target.value);
  $('orbit').innerHTML = orbitSVG(+e.target.value);
  $('alt-out').textContent = `${e.target.value} km`;
  const out = (k, v) => { $('orbit-out').querySelector(`[data-o=${k}]`).textContent = v; };
  out('field', `${o.field.toFixed(1)} N/kg`);
  out('v', `${(o.v / 1000).toFixed(1)} km/s`);
  out('lap', `${Math.round(o.minutes)} min`);
});

/* Forms */
const zoneOf = (form) => {
  const tz = form.elements.place.selectedOptions[0]?.dataset.tz;
  return tz === 'local' ? Intl.DateTimeFormat().resolvedOptions().timeZone : tz;
};
const inZone = (iso, timeZone) =>
  new Intl.DateTimeFormat('en-AU', { timeZone, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(iso));

// Each check returns the message to show, or '' when the answer is fine.
const need = (ok, message) => (ok ? '' : message);
const checks = {
  who: (f) => need(f.elements.who.value, 'Tell us who is filling this in.'),
  name: (f) => need(f.elements.name.value.trim(), 'Enter your name.'),
  email: (f) => {
    const v = f.elements.email.value.trim();
    if (!v) return 'Enter your email, so we can reply.';
    return need(/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v), 'Check the email address. It should look like name@example.com.');
  },
  course: (f) => need(f.elements.course.value, 'Choose the course.'),
  year: (f) => need(f.elements.year.value, 'Choose the year level.'),
  tutor: (f) => need(!f.elements.tutor || f.elements.tutor.value, 'Choose a tutor.'),
  place: (f) => need(f.elements.place.value, 'Choose where the student will join from.'),
  times: (f) => need(f.querySelector('[name=times]:checked'), 'Tick at least one time.'),
  topic: (f) => need(f.dataset.kind === 'demo' || f.elements.topic.value.trim(), 'Tell us which topic would help.'),
  ok: (f) => need(f.elements.ok.checked, 'Tick the box so we can use your email to reply.'),
};

function check(form, name) {
  const message = checks[name]?.(form) ?? '';
  const id = `${form.dataset.kind}-${name}`;
  const box = form.querySelector(`[data-field="${id}"]`);
  if (!box) return '';
  const err = $(`${id}-err`);
  err.textContent = message;
  err.hidden = !message;
  box.classList.toggle('bad', !!message);
  for (const el of box.querySelectorAll('input,select,textarea')) {
    if (message) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
  }
  return message;
}

function summary(form, data) {
  const dl = document.createElement('dl');
  const rows = [
    ['Name', data.name], ['Reply to', data.email], ['Filled in by', data.who],
    ['Course', `${data.course}, ${data.year}`], ['Tutor', data.tutorName], ['Joining from', data.placeName],
    ['Times', data.timesText.join('\n')], [form.dataset.kind === 'demo' ? 'Stuck on' : 'Topic', data.topic],
  ];
  for (const [k, v] of rows) {
    if (!v) continue;
    const row = dl.appendChild(document.createElement('div'));
    row.appendChild(document.createElement('dt')).textContent = k;
    row.appendChild(document.createElement('dd')).textContent = v;
  }
  return dl;
}

for (const form of document.querySelectorAll('form.request')) {
  const demo = form.dataset.kind === 'demo';
  const box = form.querySelector('.errors');
  const done = $(`${form.dataset.kind}-done`);
  const button = form.querySelector('[type=submit]');
  let tried = false;

  // With the queue running, offer the tutor's real open slots in place of general times.
  const api = form.dataset.api;
  const usual = form.querySelector('[data-field$="-times"] .opts').innerHTML;
  let slots = [];
  const showSlots = () => {
    if (!demo) return;
    const tutor = form.elements.tutor.value;
    const mine = slots.filter((s) => !tutor || tutor === 'any' || s.tutor === tutor);
    const opts = form.querySelector('[data-field$="-times"] .opts');
    form.querySelector('[data-field$="-times"] legend').textContent = mine.length ? 'Which times could work?' : 'Which times usually suit?';
    opts.innerHTML = mine.length ? '' : usual;
    mine.forEach((s, i) => {
      const label = opts.appendChild(document.createElement('label'));
      label.className = 'opt';
      const input = label.appendChild(document.createElement('input'));
      Object.assign(input, { type: 'checkbox', name: 'times', value: s.starts, id: `demo-slot-${i}` });
      label.htmlFor = input.id;
      label.appendChild(document.createElement('span')).dataset.slot = s.starts;
    });
    showZone();
  };
  const loadSlots = () => { if (api && demo) fetch(`${api}/slots`).then((r) => r.json()).then((list) => { slots = list; showSlots(); }).catch(() => {}); };

  const showZone = () => {
    const zone = zoneOf(form);
    const name = form.elements.place.selectedOptions[0]?.textContent;
    const note = form.querySelector('[data-zone]');
    const shown = form.querySelectorAll('[data-slot]');
    for (const s of shown) s.textContent = inZone(s.dataset.slot, zone);
    if (!zone) return;
    const where = form.elements.place.value === 'Other' ? 'this device’s time zone' : `${name} time`;
    note.textContent = shown.length ? `Shown in ${where}. Tick any that work.` : `In ${where}. Tick any that work.`;
  };
  form.elements.place.addEventListener('change', showZone);
  form.elements.tutor?.addEventListener('change', showSlots);
  showZone();
  loadSlots();

  // On input, not on change: clearing a message as a text box loses focus would move the
  // page under the click that took the focus away.
  form.addEventListener('input', (e) => { if (tried) check(form, e.target.name); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    tried = true;
    const problems = Object.keys(checks).map((k) => [k, check(form, k)]).filter(([, m]) => m);
    box.hidden = !problems.length;
    box.replaceChildren();
    if (problems.length) {
      const p = box.appendChild(document.createElement('p'));
      p.textContent = problems.length === 1 ? 'One thing needs fixing:' : `${problems.length} things need fixing:`;
      const ul = box.appendChild(document.createElement('ul'));
      for (const [k, m] of problems) {
        const a = ul.appendChild(document.createElement('li')).appendChild(document.createElement('a'));
        a.href = `#${form.dataset.kind}-${k}`;
        a.textContent = m;
        a.addEventListener('click', (ev) => {
          ev.preventDefault();
          const field = form.querySelector(`[data-field="${form.dataset.kind}-${k}"]`);
          field.querySelector('input,select,textarea').focus();
          field.scrollIntoView({ block: 'center' });
        });
      }
      box.focus();
      return;
    }

    const v = new FormData(form);
    const zone = zoneOf(form);
    const picked = v.getAll('times');
    const data = {
      kind: demo ? 'demo request' : 'small-group interest',
      who: v.get('who'), name: v.get('name').trim(), email: v.get('email').trim(),
      course: v.get('course'), year: v.get('year'),
      tutor: v.get('tutor') ?? '', tutorName: form.elements.tutor?.selectedOptions[0].textContent ?? '',
      place: v.get('place'), placeName: form.elements.place.selectedOptions[0].textContent, timeZone: zone,
      times: picked, timesText: picked.map((t) => (/^\d{4}-/.test(t) ? inZone(t, zone) : t)),
      topic: v.get('topic').trim(),
    };

    if (api && !v.get('website')) { // the hidden field is only ever filled in by bots
      button.disabled = true;
      button.dataset.label = button.textContent;
      button.textContent = 'Sending…';
      let sent = false;
      try {
        const res = await fetch(`${api}/requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        sent = res.ok;
      } catch { /* handled below */ }
      button.disabled = false;
      button.textContent = button.dataset.label;
      if (!sent) {
        box.hidden = false;
        box.appendChild(document.createElement('p')).textContent = 'That didn’t send. Everything you typed is still here, so please try again in a minute.';
        box.focus();
        return;
      }
    }

    done.replaceChildren();
    const h = done.appendChild(document.createElement('h2'));
    const p = done.appendChild(document.createElement('p'));
    if (api) {
      h.textContent = demo ? 'We’ve got your request.' : 'You’re on the interest list.';
      p.textContent = demo ? 'It isn’t a booking yet. We’ll check the tutor’s calendar and email you to confirm a time.' : 'We’ll email you if a group lines up with your topic and times. You haven’t reserved a seat or agreed to pay anything.';
    } else {
      h.textContent = 'This is a preview, so nothing was sent.';
      p.textContent = demo ? 'On the live site, this is where a family would see that their request arrived, and that it isn’t a booking until you confirm a time.' : 'On the live site, this is where a family would see that they’re on the list, with no seat reserved and nothing to pay.';
    }
    done.append(summary(form, data));
    const again = done.appendChild(document.createElement('button'));
    again.type = 'button';
    again.className = 'btn';
    again.textContent = 'Start again';
    again.addEventListener('click', () => { done.hidden = true; form.hidden = false; form.querySelector('input').focus(); });
    form.reset();
    loadSlots();
    tried = false;
    showZone();
    form.hidden = true;
    done.hidden = false;
    done.focus();
    done.scrollIntoView({ block: 'center' });
  });
}
