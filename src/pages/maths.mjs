import { fact, frac, slip, note, work, aside, part, example, next, tutorsOf } from '../layout.mjs';
import { parabolaSVG } from '../../public/js/diagrams.js';

const int = (hi, lo) => `<span class="int"><b>∫</b><span><sup>${hi}</sup><sub>${lo}</sub></span></span>`;

export const maths = () => ({
  id: 'maths', nav: 'maths',
  title: 'Maths tutoring for VCE and NSW HSC',
  description: 'One-to-one and small-group Maths for Years 11 and 12, across the VCE and NSW HSC courses, with a marked worked example on area and integration.',
  body: `
<section class="lead"><h1>Maths</h1><div><p>For Years 11 and 12 in Victoria and New South Wales. Each state has several Maths courses, so tell us which one is on the timetable.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>

<section class="question marked">
  <div class="stem"><b class="no">1</b><p>Consider the curve <i>y</i>&nbsp;=&nbsp;<i>x</i><sup>2</sup>&nbsp;−&nbsp;4<i>x</i>&nbsp;+&nbsp;3.</p></div>
  <figure class="fig wide"><svg id="para" viewBox="0 0 600 280" role="img" aria-label="The curve y equals x squared minus 4 x plus 3. It crosses the x-axis at 1 and 3 and dips below it in between. The space between the curve and the axis is shaded from 0 to 3.">${parabolaSVG(3)}</svg></figure>
  ${part('a.', '1 mark', 'Find where the curve crosses the <i>x</i>-axis.', work(['(x − 1)(x − 3) = 0', 'x = 1 or x = 3']), '<p class="tutor note"><span class="mark" role="img" aria-label="Right."><svg viewBox="0 0 30 26"><path d="M3 15q4 3 7 8Q16 9 28 2"/></svg></span>Keep these two. You need them next.</p>')}
  ${part('b.', '3 marks', 'Find the area between the curve and the <i>x</i>-axis from <i>x</i>&nbsp;=&nbsp;0 to <i>x</i>&nbsp;=&nbsp;3.', work([`${int('3', '0')} (x<sup>2</sup> − 4x + 3) dx`, `= [ ${frac('x<sup>3</sup>', '3')} − 2x<sup>2</sup> + 3x ] from 0 to 3`, `= 9 − 18 + 9 = ${slip('b', '0')}`, 'so there is no area']), note('b', 'Your integration is perfect. But look at the picture. Has the shading gone?') + `<p class="tutor sum">0 to 1: ${frac('4', '3')} above<br>1 to 3: ${frac('4', '3')} below<br>Area = ${frac('8', '3')} square units</p>`)}
  <div class="part"><b class="no">c.</b><div class="ask"><p>Move the right-hand edge. When do the integral and the area part ways?</p></div>
    <div class="answer bench"><label for="edge">Right-hand edge <output id="edge-out">x = 3.0</output><input type="range" id="edge" min="0" max="4" step="0.1" value="3"></label>
    <dl class="boxes" id="para-out" aria-live="polite"><div><dt>Integral</dt><dd data-o="integral">0.00</dd></div><div><dt>Area</dt><dd data-o="area">2.67</dd></div></dl></div>
    <div class="margin"><p class="tutor">The integral takes away whatever is below the axis. Sketch it, then split it where it crosses.</p></div></div>
  <div class="verdict">${example}</div>
</section>

<section class="plain">
  <h2>VCE Maths courses</h2>
  <dl class="units wide">
    <div><dt>General Mathematics</dt><dd>Data analysis, recursion and financial modelling, matrices and networks. No calculus.</dd></div>
    <div><dt>Mathematical Methods</dt><dd>Functions, algebra, calculus, probability and statistics.</dd></div>
    <div><dt>Specialist Mathematics</dt><dd>Goes further than Methods: proof, complex numbers, vectors, differential equations and more. Units 3 and 4 assume you’re doing Methods Units 3 and 4, or have done them.</dd></div>
    <div><dt>Foundation Mathematics</dt><dd>The fourth VCE Maths course. Tell us if it’s yours.</dd></div>
  </dl>
</section>

<section class="plain">
  <h2>NSW Maths courses</h2>
  <dl class="units wide">
    <div><dt>Standard</dt><dd>Money, measurement, algebra, networks and statistics. In Year 12 it becomes Standard 1 or Standard 2.</dd></div>
    <div><dt>Advanced</dt><dd>Functions, trigonometry, exponentials and logarithms, calculus, statistics and financial maths.</dd></div>
    <div><dt>Extension 1</dt><dd>Taken alongside Advanced. Adds polynomials, combinatorics, induction, vectors and further calculus.</dd></div>
    <div><dt>Extension 2</dt><dd>Year 12 only. Proof, vectors, complex numbers, further integration and mechanics.</dd></div>
  </dl>
  <p class="fine">All four are on the 2024 syllabuses now, and the 2027 HSC is the first to examine them.</p>
  ${aside('Doing an old past paper? Check it against the new syllabus first.')}
</section>
<section class="plain two"><h2>Your tutor</h2><div><p>${tutorsOf('maths')}. You’ll see their name and background before you agree to a demo. Courses we can take on now: ${fact('mathsCourses', 'Maths courses offered')}.</p></div></section>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});
