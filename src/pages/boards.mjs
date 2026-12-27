import { boards } from '../../courses.mjs';
import { aside, example, frac, next, note, part, slip, work } from '../layout.mjs';

const list = (id, subject) => boards.find((b) => b.id === id).courses.filter((c) => c[1] === subject).map((c) => c[0].replace(/^(CBSE|ICSE|ISC|GCSE|A level|VCE|NSW HSC|NSW) /, '')).join('<br>');
const row = (id, name, classes, page) => `<tr><th scope="row"><a href="${page}.html">${name}</a></th><td>${classes}</td>${[['physics', 'Physics'], ['chemistry', 'Chemistry'], ['maths', 'Maths']].map(([s, n]) => `<td data-l="${n}">${list(id, s)}</td>`).join('')}</tr>`;

export const hub = () => ({
  id: 'boards', nav: 'boards', title: 'Boards and classes',
  description: 'Physics, Chemistry and Maths for Classes 9 to 12 on CBSE, ICSE, ISC and the UK curriculum, and for VCE and NSW HSC.',
  body: `
<section class="lead"><h1>Boards and classes</h1><div><p>Physics, Chemistry and Maths for Classes 9 to 12. Find your board, then the class.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>
<section class="plain"><h2>What we teach</h2>
  <div class="scroll"><table class="exam when wide-table"><thead><tr><th scope="col">Board</th><th scope="col">Classes</th><th scope="col">Physics</th><th scope="col">Chemistry</th><th scope="col">Maths</th></tr></thead><tbody>
  ${row('cbse', 'CBSE', 'Classes 9 to 12', 'cbse')}${row('icse', 'ICSE', 'Classes 9 and 10', 'icse-isc')}${row('isc', 'ISC', 'Classes 11 and 12', 'icse-isc')}${row('gcse', 'UK GCSE', 'Years 10 and 11', 'uk')}${row('alevel', 'UK A level', 'Years 12 and 13', 'uk')}
  ${row('vce', 'VCE', 'Years 11 and 12', 'vce-physics')}${row('hsc', 'NSW HSC', 'Years 11 and 12', 'hsc-physics')}
  </tbody></table></div>
  <p class="fine">Combined Science and CBSE Science also include biology, which we don’t teach yet.</p>
  ${aside('UK Year 10 is about the same age as Class 9.')}
</section>
${next('Can’t see your course?', 'Choose “Another course” in the form and tell us what it is.')}`,
});

const parallel = `<svg viewBox="0 0 460 250" role="img" aria-label="A 12 volt battery connected to a 6 ohm and a 12 ohm resistor in parallel."><path d="M70 112V40H370V84M70 128V210H370V156M230 40V84M230 156V210"/><path d="M48 112H92"/><path d="M58 128H82" style="stroke-width:5"/><rect x="214" y="84" width="32" height="72"/><rect x="354" y="84" width="32" height="72"/><circle class="solid" cx="230" cy="40" r="4"/><circle class="solid" cx="230" cy="210" r="4"/><text x="36" y="125" text-anchor="end">12 V</text><text x="258" y="125">6 Ω</text><text x="398" y="125">12 Ω</text></svg>`;

export const cbse = () => ({
  id: 'cbse', nav: 'boards', title: 'CBSE Physics, Chemistry and Maths, Classes 9 to 12',
  description: 'One-to-one and small-group Physics, Chemistry and Maths for CBSE Classes 9 to 12, with a marked Class 10 example on electricity.',
  body: `
<section class="lead"><h1>CBSE, Classes 9 to 12</h1><div><p>Physics, Chemistry and Maths, from the Class 9 Science paper to the Class 12 boards.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>
<section class="question marked">
  <div class="stem"><b class="no">1</b><p>Class 10 Science. A 6&nbsp;Ω and a 12&nbsp;Ω resistor are joined in parallel across a 12&nbsp;V battery.</p></div>
  <figure class="fig">${parallel}</figure>
  ${part('a.', '2 marks', 'Find the total resistance.', work([`${frac('1', 'R')} = ${frac('1', '6')} + ${frac('1', '12')} = ${frac('3', '12')}`, `R = ${slip('a', '0.25')} Ω`]), note('a', 'That’s still 1 over R. Turn it over.') + '<p class="tutor sum">R = 4 Ω</p>')}
  ${part('b.', '1 mark', 'Find the current from the battery.', work([`I = ${frac('12', '0.25')} = ${slip('b', '48 A')}`]), note('b', 'Check it one branch at a time. 2 A and 1 A.') + '<p class="tutor sum">I = 3 A</p>')}
  <div class="verdict"><p class="tutor">You set it up perfectly. Write “R =” before you finish, and the last step won’t slip past you.</p>${example}</div>
</section>
<section class="plain"><h2>Classes 9 and 10</h2>
  <dl class="units">
    <div><dt>Class 9</dt><dd><b>Science and Mathematics.</b> From 2026-27, everyone sits the standard papers. There’s also an optional Advanced paper in each, one hour long and worth 25 marks.</dd></div>
    <div><dt>Class 10</dt><dd><b>Science and Mathematics.</b> In 2026-27, Class 10 stays on the earlier plan, with Mathematics at Standard or Basic level. The Advanced papers reach Class 10 in 2027-28.</dd></div>
  </dl>
  <p class="fine">We teach the physics and chemistry in Science. Biology isn’t something we offer yet.</p>
  ${aside('Taking an Advanced paper? Say so in the form.')}
</section>
<section class="plain"><h2>Classes 11 and 12</h2>
  <dl class="units">
    <div><dt>042</dt><dd><b>Physics</b></dd></div><div><dt>043</dt><dd><b>Chemistry</b></dd></div>
    <div><dt>041</dt><dd><b>Mathematics</b></dd></div><div><dt>241</dt><dd><b>Applied Mathematics.</b> You take this or Mathematics, not both.</dd></div>
  </dl>
  <p class="fine">Codes and options are from CBSE’s 2026-27 curriculum.</p>
</section>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});

export const icse = () => ({
  id: 'icse-isc', nav: 'boards', title: 'ICSE and ISC Physics, Chemistry and Maths',
  description: 'One-to-one and small-group Physics, Chemistry and Maths for ICSE Classes 9 and 10 and ISC Classes 11 and 12, with a marked Chemistry example.',
  body: `
<section class="lead"><h1>ICSE and ISC</h1><div><p>ICSE for Classes 9 and 10, then ISC for Classes 11 and 12. Both are set by the CISCE, and we teach Physics, Chemistry and Maths for each.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>
<section class="question marked">
  <div class="stem"><b class="no">1</b><p>Class 10 Chemistry. 6.5&nbsp;g of zinc reacts completely with excess dilute hydrochloric acid. Take Zn&nbsp;=&nbsp;65, and one mole of gas as 22.4&nbsp;litres at STP.</p></div>
  ${part('a.', '1 mark', 'Write a balanced equation.', work(['Zn + 2HCl <span class="to">→</span> ZnCl<sub>2</sub> + H<sub>2</sub>']), '<p class="tutor note">Balanced. Good.</p>')}
  ${part('b.', '2 marks', 'What volume of hydrogen forms at STP?', work([`moles of Zn = ${frac('6.5', '65')} = 0.1`, `moles of H<sub>2</sub> = ${slip('b', '2 × 0.1')} = 0.2`, 'volume = 0.2 × 22.4 = 4.48 litres']), note('b', 'The 2 belongs to the HCl. How many H₂ does one Zn give?'.replace('H₂', 'H<sub>2</sub>')) + '<p class="tutor sum">0.1 × 22.4<br>= 2.24 litres</p>')}
  <div class="verdict"><p class="tutor">Your method is right. Before you multiply, put a finger on the two things you’re comparing in the equation.</p>${example}</div>
</section>
<section class="plain"><h2>What each covers</h2>
  <div class="scroll"><table class="exam when"><thead><tr><th scope="col">ICSE, Classes 9 and 10</th><th scope="col">ISC, Classes 11 and 12</th></tr></thead><tbody><tr><td>Physics<br>Chemistry<br>Mathematics</td><td>Physics (861)<br>Chemistry (862)<br>Mathematics (860)<br>Applied Mathematics (885)</td></tr></tbody></table></div>
  <p class="fine">In ICSE, Physics and Chemistry are separate papers within Science. The exams come at the end of Class 10 and Class 12.</p>
  ${aside('Tell us your exam year. The syllabus is set year by year.')}
</section>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});

export const uk = () => ({
  id: 'uk', nav: 'boards', title: 'GCSE and A level Physics, Chemistry and Maths',
  description: 'One-to-one and small-group Physics, Chemistry and Maths for GCSE in Years 10 and 11 and A level in Years 12 and 13, with a marked Maths example.',
  body: `
<section class="lead"><h1>UK GCSE and A level</h1><div><p>Physics, Chemistry and Maths for GCSE in Years 10 and 11, and A level in Years 12 and 13.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>
<section class="question marked">
  <div class="stem"><b class="no">1</b><p>GCSE Mathematics, Higher tier.</p></div>
  ${part('a.', '3 marks', 'Solve <i>x</i><sup>2</sup> − 5<i>x</i> = 14.', work([`x(x − 5) = ${slip('a', '14')}`, 'x = 14 or x − 5 = 14', 'x = 14 or x = 19']), note('a', 'This only works when the answer is 0. Why?') + '<p class="tutor sum">x<sup>2</sup> − 5x − 14 = 0<br>(x − 7)(x + 2) = 0<br>x = 7 or x = −2</p>')}
  <div class="verdict"><p class="tutor">Two numbers can multiply to 14 in lots of ways. To make 0, one of them has to be 0. Put your answers back in to check.</p>${example}</div>
</section>
<section class="plain"><h2>Which course is yours?</h2>
  <dl class="units">
    <div><dt>GCSE sciences</dt><dd><b>Separate or combined.</b> Physics and Chemistry can each be a GCSE of their own, or part of Combined Science, which is worth two GCSEs.</dd></div>
    <div><dt>GCSE tiers</dt><dd><b>Foundation or Higher.</b> Maths and the sciences come in two tiers. Tell us which one the school has entered.</dd></div>
    <div><dt>A level</dt><dd><b>Physics, Chemistry, Mathematics and Further Mathematics.</b></dd></div>
  </dl>
  <p class="fine">Year groups and tiers are as in England. Scotland has its own courses, so choose “Another course” in the form if you’re there.</p>
  ${aside('Tell us the exam board too: AQA, OCR, Edexcel or another.')}
</section>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});
