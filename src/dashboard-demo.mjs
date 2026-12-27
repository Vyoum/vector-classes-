// The dashboards with made-up students, for the preview only. The pages and the rules are the
// real ones (server/portal.mjs, server/classroom.mjs); only the storage is a stand-in, and it
// forgets everything when the page is reloaded.
import { Classroom, memoryStore } from '../server/classroom.mjs';
import { Portal, again } from '../server/portal.mjs';
import { need } from '../server/refused.mjs';
import { ZONES, addDays, toUtc, wall, weekly } from '../server/time.mjs';

export function dashboardDemo(host, tutors) {
  const now = () => new Date();
  const IN = 'Asia/Kolkata', UK = 'Europe/London', AU = 'Australia/Melbourne';
  const students = [
    { id: 1, name: 'Asha', course: 'CBSE Physics', year: 'Class 12', zone: IN, topic: 'Refraction at a prism' },
    { id: 2, name: 'Kabir', course: 'ICSE Physics', year: 'Class 10', zone: IN, topic: 'Lenses' },
    { id: 3, name: 'Mei', course: 'A level Mathematics', year: 'Year 12', zone: UK, topic: 'Areas under curves' },
    { id: 4, name: 'Zara', course: 'ISC Chemistry', year: 'Class 11', zone: IN, topic: 'Moles' },
    { id: 5, name: 'Noah', course: 'CBSE Mathematics', year: 'Class 10', zone: IN, topic: 'Quadratics' },
    { id: 6, name: 'Ethan', course: 'VCE Physics', year: 'Year 12', zone: AU, topic: 'Why does the current halve when the voltage doubles?' },
  ];
  const events = [];
  let next = 1;
  const today = wall(now(), IN).slice(0, 10);
  const mon = addDays(today, -((new Date(`${today}T00:00Z`).getUTCDay() + 6) % 7));
  const put = (e, day, time, zone, weeks = [0]) => {
    const runs = weekly(toUtc(`${addDays(mon, day + 7 * weeks[0])}T${time}`, zone), weeks.length, zone);
    const series = weeks.length > 1 ? next : null;
    for (const starts of runs) events.push({ key: `${{ group: 'session', demo: 'slot', open: 'slot' }[e.kind] ?? 'event'}-${next++}`, minutes: 50, title: '', people: [], state: 'planned', series, ...e, starts });
  };
  const run = [-3, -2, -1, 0, 1, 2, 3, 4];
  put({ kind: 'lesson', tutor: 'rateesh', people: [1] }, 1, '17:00', IN, run);
  put({ kind: 'lesson', tutor: 'rateesh', people: [2] }, 2, '16:00', IN, run);
  put({ kind: 'lesson', tutor: 'rateesh', people: [3] }, 3, '16:30', UK, run);
  put({ kind: 'lesson', tutor: 'sachin', people: [4] }, 0, '17:00', IN, run);
  put({ kind: 'lesson', tutor: 'sachin', people: [5] }, 2, '18:00', IN, run);
  put({ kind: 'lesson', tutor: 'sachin', people: [3] }, 5, '11:00', UK, [0, 1, 2]);
  put({ kind: 'group', tutor: 'rateesh', title: 'Ray diagrams', people: [1, 2, 6] }, 5, '11:00', IN, [-1, 0, 1, 2]);
  put({ kind: 'demo', tutor: 'rateesh', people: [6] }, 4, '18:00', AU);
  put({ kind: 'open', tutor: 'rateesh' }, 4, '17:00', IN, [1]);
  put({ kind: 'open', tutor: 'sachin' }, 3, '17:00', IN, [1]);
  put({ kind: 'meeting', tutor: 'rateesh', title: 'Call with Asha’s parent', people: [1], minutes: 30 }, 3, '18:00', IN, [0, 1]);
  put({ kind: 'meeting', tutor: 'rateesh', title: 'Plan the next group', minutes: 45 }, 0, '12:00', IN, [0, 1, 2]);
  put({ kind: 'meeting', tutor: 'sachin', title: 'Call with Zara’s parent', people: [4], minutes: 30 }, 1, '18:00', IN, [1]);

  // Stands in for the queue: the same checks as queue.mjs, over a plain list.
  const free = (tutor, person, starts, minutes, skip) => {
    for (const s of starts) {
      need(s > now().toISOString(), 'That time has passed.');
      const a = Date.parse(s), b = a + minutes * 6e4;
      need(!events.some((e) => e.state !== 'cancelled' && e.key !== skip && (e.tutor === tutor || (person && e.people.includes(person))) && Date.parse(e.starts) < b && Date.parse(e.starts) + e.minutes * 6e4 > a), `That overlaps something already on the calendar on ${s}.`);
    }
  };
  const find = (id) => { const e = events.find((x) => x.key === `event-${id}`); need(e, 'That isn’t on this calendar.'); return e; };
  const book = {
    entries: () => events.filter((e) => e.kind !== 'open' || e.starts > now().toISOString()).map((e) => ({ ...e, names: e.people.map((id) => students.find((s) => s.id === id).name) })).sort((a, b) => a.starts.localeCompare(b.starts)),
    students: (tutor) => students.filter((s) => events.some((e) => e.tutor === tutor && e.people.includes(s.id))),
    addEvent({ kind, tutor, student, title, starts, minutes, weeks, zone }, { agreed }) {
      need(kind === 'meeting' || student, 'Choose the student for the lesson.');
      need(kind === 'lesson' || title.trim(), 'Say what the meeting is about.');
      need(!student || agreed, 'The family has to agree to the time first.');
      const all = weekly(starts, weeks, students.find((s) => s.id === student)?.zone ?? zone);
      free(tutor, student, all, minutes);
      const first = next;
      for (const s of all) events.push({ key: `event-${next++}`, kind, tutor, title: title.trim(), minutes, people: student ? [student] : [], state: 'planned', series: all.length > 1 ? first : null, starts: s });
      return first;
    },
    moveEvent(id, starts) { const e = find(id); free(e.tutor, e.people[0], [starts], e.minutes, e.key); e.starts = starts; },
    cancelEvent(id, { later }) { const e = find(id); for (const x of events) if (x === e || (later && e.series && x.series === e.series && x.starts > e.starts)) x.state = 'cancelled'; },
  };

  const room = new Classroom(memoryStore(), book, now);
  const soon = (n) => addDays(today, n);
  room.setRoom('rateesh', 'https://example.com/rateesh'); room.setRoom('sachin', 'https://example.com/sachin');
  const [h1] = room.setHomework('rateesh', [1], { title: 'Prism, minimum deviation', body: 'A prism has an angle of 60°. Its angle of minimum deviation is 40°.\nFind its refractive index. Take sin 50° = 0.766.', due: soon(-3) });
  room.handIn(1, h1, 'n = sin((60 + 40)/2) ÷ sin(60/2)\n= sin 50° ÷ sin 30°\n= 0.766 ÷ 0.5 = 1.53');
  room.mark('rateesh', h1, { mark: 5, outOf: 5, feedback: 'Clear working, and you halved both angles. Next time, say what the 40° is before you use it.' });
  const [h2] = room.setHomework('rateesh', [1], { title: 'Young’s double slit', body: 'Light of wavelength 600 nm falls on two slits 0.30 mm apart. The screen is 1.5 m away.\nFind the fringe width.', due: soon(2) });
  room.handIn(1, h2, 'β = λD/d\n= 600 × 10^-9 × 1.5 ÷ (0.30 × 10^-3)\n= 3.0 × 10^-3 m, so 3.0 mm');
  room.setHomework('rateesh', [1, 2], { title: 'Draw five ray diagrams', body: 'One for each object position on your sheet. Write down where the image is and whether it’s real.', due: soon(4) });
  room.setHomework('rateesh', [3], { title: 'Areas, set 2', body: 'Questions 1 to 6. Sketch each curve before you integrate.', due: soon(-1) });
  const [h3] = room.setHomework('sachin', [4], { title: 'Moles, set 1', body: 'How many moles are in 11 g of carbon dioxide? Take C = 12 and O = 16.', due: soon(1) });
  room.handIn(4, h3, 'M = 12 + 32 = 44\nn = 11 ÷ 44 = 0.25 mol');
  room.setHomework('sachin', [5], { title: 'Quadratics by factorising', body: 'Solve x² − 7x + 12 = 0, and check both answers.', due: soon(3) });
  const lenses = room.writeTest('rateesh', { title: 'Lenses, quick check', typed: 'A convex lens has a focal length of 20 cm. What’s its power?\n- +0.05 D\n* +5 D\n- +20 D\n- −5 D\n? Power is 1 over the focal length in metres: 1 ÷ 0.20 = 5.\n\nAn object sits at twice the focal length of a convex lens. The image is\n- larger and real\n* the same size and real\n- smaller and virtual\n? At 2F, the image forms at 2F on the other side, upside down and the same size.\n\nWhich lens always gives a virtual image of a real object?\n- convex\n* concave\n? A concave lens spreads the light, so the rays only seem to meet.' });
  room.giveTest('rateesh', lenses, [1, 2], soon(5));
  const sat = room.of('sitting', { student: 2 })[0]; room.sit(2, sat.id, [1, 0, 1]);
  const prism = room.writeTest('rateesh', { title: 'Refraction, quick check', typed: 'Light goes from air into glass. Its speed\n* falls\n- rises\n- stays the same\n\nWhich colour bends most in a prism?\n- red\n- green\n* violet\n? Violet has the highest refractive index in glass, so it bends most.' });
  room.giveTest('rateesh', prism, [1], soon(-5)); room.sit(1, room.of('sitting', { student: 1 }).at(-1).id, [0, 2]);
  const gas = room.writeTest('sachin', { title: 'Formulae and moles', typed: 'What’s the mass of 0.5 mol of water? Take H = 1 and O = 16.\n* 9 g\n- 18 g\n- 36 g\n? One mole is 18 g, so half a mole is 9 g.' });
  room.giveTest('sachin', gas, [4], soon(6));
  const q1 = room.ask(1, 'rateesh', 'Why is there a minimum in the deviation graph? Couldn’t it just keep falling?');
  room.answer('rateesh', q1, 'Good question. Run the ray backwards and it follows the same path. So every deviation has two angles of incidence, except at the bottom, where they’re the same.');
  room.ask(1, 'rateesh', 'If I put the double slit in water, do the fringes move closer together?');
  room.ask(4, 'sachin', 'Do I count the water in CuSO₄·5H₂O when I work out the molar mass?');
  room.share('rateesh', null, { title: 'Ray diagram sheet', url: 'https://example.com/ray-diagrams', what: 'Worksheet' });
  room.share('rateesh', 1, { title: 'Notes on interference', url: 'https://example.com/interference', what: 'Notes' });
  room.share('rateesh', 1, { title: 'Last week’s lesson', url: 'https://example.com/lesson', what: 'Recording' });
  room.share('sachin', null, { title: 'Relative atomic masses', url: 'https://example.com/masses', what: 'Worksheet' });
  for (const e of book.entries()) if (e.kind !== 'meeting' && e.kind !== 'open' && e.starts < new Date(Date.now() - 4 * 864e5).toISOString()) for (const p of e.people) room.attend(e.tutor, e.key, p, p === 2 && e.kind === 'group' ? 'missed' : 'here');
  room.writeHome('rateesh', 1, 'Asha’s working is much easier to follow now. The next step is speed, so we’ll do one timed question a week.');

  const portal = new Portal(room, book, tutors, now);
  let area = 'teacher', me = tutors[0];
  const root = host.attachShadow({ mode: 'open' });
  const looks = document.getElementById('roll-css').textContent;
  const draw = (html, focus) => {
    const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('').replace(/@font-face\{[^}]*\}/g, '').replace('body{', ':host{display:block;').replace(/(?<![.\w-])main(?=[\s{,>])/g, ':where(.as-main)'); // the preview already has a <main>
    const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<form method="post" action="\/\w+\/logout">.*?<\/form>/, '').replace('<main>', '<div class="as-main">').replace('</main>', '</div>');
    root.innerHTML = `<style>${looks}${css}</style><div class="frame">${body}</div>`;
    const at = focus && root.querySelector(focus);
    if (at) { at.tabIndex = -1; at.focus({ preventScroll: true }); at.scrollIntoView({ block: focus === 'h1' ? 'nearest' : 'center' }); }
  };
  const show = (href, opt = {}, focus = 'h1') => {
    const url = new URL(href, 'https://demo.invalid');
    const path = url.pathname.split('/').slice(2).filter(Boolean);
    try { draw(portal[area](me, path, url.searchParams, opt), url.hash || focus); } catch (e) { draw(portal[area](me, [], new URLSearchParams(), { error: e.message }), '.err'); }
  };
  root.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    if (a.target === '_blank') { const p = root.querySelector('.ok') ?? root.querySelector('h1').insertAdjacentElement('afterend', Object.assign(document.createElement('p'), { className: 'ok' })); p.setAttribute('role', 'status'); p.textContent = 'On the real site, this opens the link in a new tab.'; p.scrollIntoView({ block: 'center' }); return; }
    scrollTo(0, 0);
    show(a.getAttribute('href'));
  });
  root.addEventListener('submit', (e) => {
    e.preventDefault(); e.stopPropagation();
    const path = new URL(e.target.getAttribute('action'), 'https://demo.invalid').pathname.split('/').slice(2);
    const form = new URLSearchParams(new FormData(e.target, e.submitter));
    try { show(portal[`${area}Does`](me, path, form), { done: 'Saved in this demo only.' }, '.ok'); } catch (err) {
      const back = again(path, form);
      if (back.item) back.params.set('item', back.item);
      draw(portal[area](me, back.path, back.params, { error: err.message, filled: back.filled }), '.err');
    }
  });
  const as = (kind, id) => { area = kind; me = kind === 'teacher' ? tutors.find((t) => t.id === id) : students.find((s) => s.id === Number(id)); show(`/${kind}`); };
  show('/teacher', {}, null);
  return as;
}
