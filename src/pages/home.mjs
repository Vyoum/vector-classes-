import facts from '../../site.facts.mjs';
import { fact, slip, note, work, part, aside, example, contents } from '../layout.mjs';
import { kickSVG } from '../../public/js/diagrams.js';

const G = facts.smallGroup;

export default () => ({
  id: 'index',
  title: 'Vector Classes: Physics tutoring for Years 11 and 12',
  description: 'Senior Physics tutoring for VCE and NSW HSC students, with a named tutor. Start by bringing one question you’re stuck on.',
  body: `
<section class="lead marked">
  <h1>Bring one Physics question you’re ${slip('stuck', 'stuck on')}.</h1>
  ${aside('Good. That’s where we start.', 'stuck')}
  <div><p>A tutor works through it with you, live, and finds the one idea that’s in the way. For VCE and NSW HSC students in Years 11 and 12.</p>
  <a class="btn" href="request-a-demo.html">Request a demo</a></div>
</section>

<section class="question marked" aria-labelledby="q1">
  <div class="stem"><b class="no" id="q1">1</b><p>A ball is kicked from level ground at 15&nbsp;m&nbsp;s<sup>−1</sup>, at 55° to the horizontal. It passes through its highest point, <i>P</i>. Ignore air resistance and take <i>g</i>&nbsp;=&nbsp;9.8&nbsp;m&nbsp;s<sup>−2</sup>.</p></div>
  <figure class="fig"><svg viewBox="0 0 560 250" role="img" aria-label="A ball’s path from level ground. It leaves at 15 metres per second, 55 degrees above the horizontal, and its highest point is marked P, at height h.">${kickSVG()}</svg></figure>
  ${part('a.', '1 mark', 'State the ball’s acceleration at <i>P</i>.', work([`0, because it ${slip('a', 'stops')} for a moment`]), note('a', 'It stops going up. Is it still going along?'))}
  ${part('b.', '2 marks', 'Calculate the maximum height, <i>h</i>.', work(['v<sup>2</sup> = u<sup>2</sup> + 2as', `0 = ${slip('b', '15<sup>2</sup>')} − 2 × 9.8 × s`, 's = 11.5 m']), note('b', 'That’s all of the 15. How much of it points up?') + '<p class="tutor sum">15 sin 55° = 12.3<br>so h = 7.7 m</p>')}
  <div class="verdict"><p class="tutor">Same snag twice. Split the velocity into up and along before you do anything else. Now try question 2.</p>${example}</div>
</section>

<section class="question" id="q2">
  <div class="stem"><b class="no">2</b><p>The ball is kicked again at 15&nbsp;m&nbsp;s<sup>−1</sup>, this time at 35° to the horizontal. What is its <strong>speed</strong> at the highest point?</p></div>
  <div class="choices" id="answers">
    ${[['A', '0 m s<sup>−1</sup>'], ['B', '8.6 m s<sup>−1</sup>'], ['C', '12.3 m s<sup>−1</sup>'], ['D', '15 m s<sup>−1</sup>']].map(([k, v]) => `<button type="button" data-a="${k}" aria-pressed="false"><b>${k}</b><span>${v}</span></button>`).join('')}
  </div>
  <div class="reply" id="reply" role="status"><p class="fine">Choose an answer and it’ll be marked.</p></div>
</section>

<section class="plain two">
  <h2>That’s what a demo is.</h2>
  <div><p>The student has a go first, while the tutor watches how they think. Then the tutor works on the one thing that’s tripping them up, not the whole chapter.</p>
  <p>You finish with one recommendation: one-to-one, a small group, or nothing more for now.</p>
  <p><a href="how-to-book.html">How to book</a></p></div>
</section>

<section class="plain">
  <h2>Lessons</h2>
  <table class="exam"><thead><tr><td></td><th scope="col"><a href="one-to-one.html">One-to-one</a></th><th scope="col"><a href="small-group.html">Small group</a></th></tr></thead><tbody>
    <tr><th scope="row">Students</th><td>1</td><td>${G.min} to ${G.max}</td></tr>
    <tr><th scope="row">Lessons</th><td>4, built around one skill</td><td>${G.sessions}, on one topic</td></tr>
    <tr><th scope="row">Each lesson</th><td>${facts.durations.lesson}</td><td>${facts.durations.lesson}</td></tr>
    <tr><th scope="row">Price per student</th><td>${fact('prices.oneToOne', 'One-to-one price')}</td><td>${fact('prices.smallGroup', 'Small-group price')}</td></tr>
  </tbody></table>
  <p class="fine">You’ll see the tutor’s name, the price and the times in your own time zone before you agree to anything.</p>
  ${aside('Not sure which? That’s what the demo is for.')}
</section>

<section class="plain">
  <h2>Contents</h2>
  ${contents([['vce-physics', '<b>VCE Physics</b>', 'Units 1 to 4'], ['hsc-physics', '<b>NSW HSC Physics</b>', 'Years 11 and 12'], ['tutors', '<b>Your tutor</b>', facts.tutors.map((t) => t.name).join(', ')]])}
  ${aside('NSW has two syllabuses in 2027. We’ll check which one is yours.')}
</section>

<section class="question your-turn">
  <div class="stem"><b class="no">3</b><label for="ask-here">What are you stuck on? Write in the space provided.</label></div>
  <textarea class="lines" id="ask-here" rows="4" maxlength="600" ></textarea>
  ${aside('Half a question is fine. So is a wrong answer.')}
  <div class="row"><a class="btn" href="request-a-demo.html" data-carry="ask-here">Take this to a demo</a><p class="fine">It goes into the request form for you to check. You don’t need an account.</p></div>
</section>`,
});
