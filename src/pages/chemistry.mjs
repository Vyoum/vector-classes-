import { frac, slip, note, work, aside, part, example, next, tutorsOf } from '../layout.mjs';
import { buretteSVG, curveSVG } from '../../public/js/diagrams.js';

export const chemistry = () => ({
  id: 'chemistry', nav: 'chemistry',
  title: 'Chemistry tutoring for VCE and NSW HSC',
  description: 'One-to-one and small-group Chemistry for Years 11 and 12, on VCE or NSW HSC, with a marked worked example on titration.',
  body: `
<section class="lead"><h1>Chemistry</h1><div><p>For Years 11 and 12 in Victoria and New South Wales. We’ll ask which course is yours, because the topics come in a different order.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>

<section class="question marked">
  <div class="stem"><b class="no">1</b><p>A 25.0&nbsp;mL sample of sulfuric acid needs 20.0&nbsp;mL of 0.100&nbsp;mol&nbsp;L<sup>−1</sup> sodium hydroxide to neutralise it completely.</p></div>
  <figure class="fig"><svg viewBox="0 0 470 312" role="img" aria-label="A burette of sodium hydroxide, 0.100 moles per litre, over a flask holding 25.0 millilitres of sulfuric acid. 20.0 millilitres has been used.">${buretteSVG()}</svg></figure>
  ${part('a.', '1 mark', 'Write a balanced equation for the reaction.', work([`H<sub>2</sub>SO<sub>4</sub> + ${slip('a', 'NaOH')} <span class="to">→</span> Na<sub>2</sub>SO<sub>4</sub> + H<sub>2</sub>O`]), note('a', 'Count the Na on each side.') + '<p class="tutor sum">2 NaOH, and 2 H<sub>2</sub>O</p>')}
  ${part('b.', '2 marks', 'Calculate the concentration of the acid.', work(['n(NaOH) = 0.100 × 0.0200 = 2.00 × 10<sup>−3</sup> mol', `n(H<sub>2</sub>SO<sub>4</sub>) = ${slip('b', '2.00 × 10<sup>−3</sup>')} mol`, `c = ${frac('2.00 × 10<sup>−3</sup>', '0.0250')} = 0.0800 mol L<sup>−1</sup>`]), note('b', 'Each acid uses up two NaOH. So how much acid was there?') + '<p class="tutor sum">n = 1.00 × 10<sup>−3</sup> mol<br>c = 0.0400 mol L<sup>−1</sup></p>')}
  <div class="verdict"><p class="tutor">Your method in part b is right. One missing 2 in part a cost you both answers, so balance first, every time.</p>${example}</div>
</section>

<section class="question">
  <div class="stem"><b class="no">2</b><p>Now 0.100&nbsp;mol&nbsp;L<sup>−1</sup> sodium hydroxide runs into 25.0&nbsp;mL of 0.100&nbsp;mol&nbsp;L<sup>−1</sup> hydrochloric acid. Add it yourself. Where does the pH jump?</p></div>
  <figure class="fig wide"><svg id="curve" viewBox="0 0 640 312" role="img" aria-label="A graph of pH against sodium hydroxide added. It stays low, jumps steeply at 25 millilitres, then levels off.">${curveSVG(12.5)}</svg></figure>
  <div class="bench tray"><label for="vol">NaOH added <output id="vol-out">12.5 mL</output><input type="range" id="vol" min="0" max="40" step="0.5" value="12.5"></label>
  <dl class="boxes" id="curve-out" aria-live="polite"><div><dt>pH</dt><dd data-o="ph">1.48</dd></div><div><dt>Acid left</dt><dd data-o="left">50%</dd></div></dl></div>
  ${aside('At 12.5 mL, half the acid is gone and the pH has barely moved. That’s why you go drop by drop near the end.')}
</section>

<section class="plain">
  <h2>What VCE Chemistry covers</h2>
  <dl class="units">
    <div><dt>Unit 1</dt><dd><b>How can the diversity of materials be explained?</b> Metals, ionic compounds, covalent compounds and polymers, and measuring amounts.</dd></div>
    <div><dt>Unit 2</dt><dd><b>How do chemical reactions shape the natural world?</b> Reactions in water, acids and bases, redox, and analysing solutions and gases.</dd></div>
    <div><dt>Unit 3</dt><dd><b>How can design and innovation help to optimise chemical processes?</b> Fuels, cells, rates of reaction and equilibrium.</dd></div>
    <div><dt>Unit 4</dt><dd><b>How are carbon-based compounds designed for purpose?</b> Organic compounds and their reactions, food and medicines, and laboratory analysis.</dd></div>
  </dl>
  <p class="fine">Units 1 and 2 are usually Year 11, and Units 3 and 4 are usually Year 12.</p>
</section>

<section class="plain">
  <h2>What NSW HSC Chemistry covers</h2>
  <div class="scroll"><table class="exam when"><thead><tr><th scope="col">Year 11</th><th scope="col">Year 12</th></tr></thead><tbody><tr><td>Module 1: Properties and Structure of Matter<br>Module 2: Introduction to Quantitative Chemistry<br>Module 3: Reactive Chemistry<br>Module 4: Drivers of Reactions</td><td>Module 5: Equilibrium and Acid Reactions<br>Module 6: Acid/Base Reactions<br>Module 7: Organic Chemistry<br>Module 8: Applying Chemical Ideas</td></tr></tbody></table></div>
  <p class="fine">This is the 2017 syllabus, and both years stay on it in 2027. The new one starts with Year 11 in Term 1, 2028, and Year 12 in Term 4, 2028.</p>
  ${aside('Physics changes in 2027. Chemistry waits a year.')}
</section>
<section class="plain two"><h2>Your tutor</h2><div><p>${tutorsOf('chemistry')}. You’ll see their name and background before you agree to a demo.</p></div></section>
${next('Stuck on something like this?', 'Send the question and we’ll start there.')}`,
});
