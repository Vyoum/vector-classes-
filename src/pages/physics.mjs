import { fact, frac, slip, note, work, unit, part, example, contents, next } from '../layout.mjs';
import { lineSVG, orbitSVG, throwSVG } from '../../public/js/diagrams.js';

export const physics = () => ({
  id: 'physics', nav: 'physics',
  title: 'Senior Physics by syllabus',
  description: 'VCE and NSW HSC Physics for Years 11 and 12, taught to the syllabus your school uses.',
  body: `
<section class="lead"><h1>Senior Physics, by syllabus</h1><div><p>The physics is the same in every state. The wording, the data sheet and the way marks are given aren’t, so lessons stay on your course.</p></div></section>
<section class="plain">
  <h2>Courses</h2>
  ${contents([['vce-physics', '<b>VCE Physics</b><small>Why power lines run at high voltage</small>', 'Units 1 to 4'], ['hsc-physics', '<b>NSW HSC Physics</b><small>Gravity on a spacecraft in orbit</small>', 'Years 11 and 12']])}
  <p class="fine">On another senior course, or the IB? Choose “Another senior course” on the <a href="request-a-demo.html">request form</a> and we’ll tell you whether we can cover it.</p>
</section>
<section class="plain toy">
  <h2>No marks for this one. Drag the arrow.</h2>
  <figure class="fig wide"><svg id="throw" viewBox="0 0 1000 420" aria-hidden="true">${throwSVG(1000, 420, 15, 55)}</svg></figure>
  <div class="controls">
    <label for="speed">Launch speed <output id="speed-out">15.0 m/s</output><input id="speed" type="range" min="12" max="17" step="0.5" value="15"></label>
    <label for="angle">Launch angle <output id="angle-out">55°</output><input id="angle" type="range" min="35" max="70" step="1" value="55"></label>
    <dl><div><dt>Range</dt><dd id="r-range">21.6 m</dd></div><div><dt>Greatest height</dt><dd id="r-height">7.7 m</dd></div><div><dt>Time in the air</dt><dd id="r-time">2.5 s</dd></div></dl>
  </div>
  <p>Watch the two arrows at the top of the path. The one along the ground changes with your kick. The one pointing down never does.</p>
</section>
${next('Not sure where the gap is?', 'Bring the question that shows it.')}`,
});

export const vce = () => ({
  id: 'vce-physics', nav: 'physics',
  title: 'VCE Physics tutoring, Units 1 to 4',
  description: 'One-to-one and small-group VCE Physics for Years 11 and 12, with a marked worked example on power loss in transmission lines.',
  body: `
<section class="lead"><h1>VCE Physics</h1><div><p>For Years 11 and 12 in Victoria. Lessons follow the current study design, which runs to the end of 2027.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>

<section class="question marked">
  <div class="stem"><b class="no">1</b><p>A farm generator sends 4.0&nbsp;kW at 250&nbsp;V along lines with a total resistance of 1.5&nbsp;Ω.</p></div>
  <figure class="fig wide"><svg id="line" viewBox="0 0 640 250" role="img" aria-label="A generator feeding a farmhouse through a power line on four poles.">${lineSVG(250)}</svg></figure>
  ${part('a.', '2 marks', 'Calculate the power lost in the lines.', work([`P = ${frac('V<sup>2</sup>', 'R')}`, `= ${frac(`${slip('a', '250<sup>2</sup>')}`, '1.5')}`, '= 42 000 W']), note('a', `42 ${unit('kW')} lost, from a 4 ${unit('kW')} generator? The 250 ${unit('V')} is across the whole circuit. What do you know about the lines alone?`) + `<p class="tutor sum">I = ${frac('4000', '250')} = 16 A<br>P = I<sup>2</sup>R = 384 ${unit('W')}</p>`)}
  <div class="part"><b class="no">b.</b><div class="ask"><p>The voltage can be stepped up before the lines. Try it.</p></div>
    <div class="answer bench"><fieldset class="switch"><legend>Send it at</legend><label for="v250"><input type="radio" name="volts" id="v250" value="250" checked><span>250 V</span></label><label for="v2500"><input type="radio" name="volts" id="v2500" value="2500"><span>2500 V</span></label></fieldset>
    <dl class="boxes" id="line-out" aria-live="polite"><div><dt>Current</dt><dd data-o="current">16 A</dd></div><div><dt>Power lost</dt><dd data-o="loss">384 W</dd></div><div><dt>Share lost</dt><dd data-o="share">9.6%</dd></div></dl></div>
    <div class="margin"><p class="tutor">Ten times the voltage, a tenth of the current, a hundredth of the loss.</p></div></div>
  <div class="verdict">${example}</div>
</section>

<section class="plain">
  <h2>What the course covers</h2>
  <dl class="units">
    <div><dt>Unit 1</dt><dd><b>How is energy useful to society?</b> Light and heat, nuclear energy, electric circuits.</dd></div>
    <div><dt>Unit 2</dt><dd><b>How does physics help us to understand the world?</b> Forces and motion, one topic chosen from a list, and a practical investigation.</dd></div>
    <div><dt>Unit 3</dt><dd><b>How do fields explain motion and electricity?</b> Motion in two dimensions, gravitational, electric and magnetic fields, generating and moving electricity.</dd></div>
    <div><dt>Unit 4</dt><dd><b>How have creative ideas and investigation revolutionised thinking in physics?</b> Light and matter as waves and particles, special relativity, a student-designed investigation.</dd></div>
  </dl>
  <p class="fine">Units 1 and 2 are usually Year 11, and Units 3 and 4 are usually Year 12. Units we can take on now: ${fact('tutors.0.teaches', 'Courses taught')}.</p>
</section>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});

export const hsc = () => ({
  id: 'hsc-physics', nav: 'physics',
  title: 'NSW HSC Physics tutoring, Years 11 and 12',
  description: 'One-to-one and small-group HSC Physics for NSW, including which syllabus applies in 2027 and a marked worked example on gravity in orbit.',
  body: `
<section class="lead"><h1>NSW HSC Physics</h1><div><p>For Years 11 and 12 in New South Wales. In 2027 the two years follow different syllabuses, so we’ll always ask which one is yours.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>

<section class="plain">
  <h2>Which syllabus is yours?</h2>
  <div class="scroll"><table class="exam when"><thead><tr><td></td><th scope="col">Year 11</th><th scope="col">Year 12</th></tr></thead><tbody>
    <tr><th scope="row">Term&nbsp;1, 2027</th><td><b>New: Physics 11–12 (2025)</b><br>Fundamentals of mechanics<br>Waves<br>Electricity and magnetism</td><td>Physics Stage 6 (2017)<br>Module 5: Advanced Mechanics<br>Module 6: Electromagnetism<br>Module 7: The Nature of Light<br>Module 8: From the Universe to the Atom</td></tr>
    <tr><th scope="row">Term&nbsp;4, 2027</th><td>New syllabus</td><td><b>The new Year 12 course begins</b></td></tr>
    <tr><th scope="row">2028</th><td>New syllabus</td><td>First HSC exam on the new syllabus</td></tr>
  </tbody></table></div>
</section>

<section class="question marked">
  <div class="stem"><b class="no">1</b><p>A crew floats in a spacecraft 400&nbsp;km above Earth’s surface.</p></div>
  <figure class="fig wide"><svg id="orbit" viewBox="0 0 640 262" role="img" aria-label="A spacecraft above Earth, drawn to scale. One arrow shows its velocity, along the orbit. The other shows gravity, towards Earth.">${orbitSVG(400)}</svg></figure>
  ${part('a.', '2 marks', 'Calculate the gravitational field strength at the spacecraft.', work([`g = ${slip('a', '0')}, since they are weightless`], 'nsw'), note('a', 'Then what bends its path into a circle?') + `<p class="tutor sum">r = 6.371 × 10<sup>6</sup> + 0.4 × 10<sup>6</sup> m<br>g = ${frac('GM', 'r<sup>2</sup>')} = 8.7 N/kg</p>`)}
  <div class="part"><b class="no">b.</b><div class="ask"><p>Change the altitude. What happens to <i>g</i>, and to the speed needed to stay in orbit?</p></div>
    <div class="answer bench"><label for="alt">Altitude <output id="alt-out">400 km</output><input type="range" id="alt" min="200" max="2000" step="50" value="400"></label>
    <dl class="boxes" id="orbit-out" aria-live="polite"><div><dt>Field strength</dt><dd data-o="field">8.7 N/kg</dd></div><div><dt>Speed</dt><dd data-o="v">7.7 km/s</dd></div><div><dt>One lap</dt><dd data-o="lap">92 min</dd></div></dl></div>
    <div class="margin"><p class="tutor">At 400 km it’s still 89% of its strength on the ground. Floating is falling, with the craft falling beside you.</p></div></div>
  <div class="verdict">${example}</div>
</section>
<p class="fine alone">Years we can take on now: ${fact('tutors.0.teaches', 'Courses taught')}.</p>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});
