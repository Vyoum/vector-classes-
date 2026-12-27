import facts from '../../site.facts.mjs';
import { fact, slip, note, work, part, aside, example, section, contents, nums } from '../layout.mjs';
import { kickSVG } from '../../public/js/diagrams.js';

const G = facts.smallGroup;

export default () => ({
  id: 'index',
  title: 'Vector Classes: Physics, Chemistry and Maths tutoring for Classes 9 to 12',
  description: 'Physics, Chemistry and Maths tutoring for Classes 9 to 12 on CBSE, ICSE, ISC and the UK curriculum, and for VCE and NSW HSC, with a named tutor. Start by bringing one question you’re stuck on.',
  body: `
<section class="lead marked">
  <h1>Bring one question you’re ${slip('stuck', 'stuck on')}.</h1>
  ${aside('Good. That’s where we start.', 'stuck')}
  <div><p>A tutor works through it with you, live, and finds the one idea that’s in the way. Physics, Chemistry and Maths for Classes 9 to 12: CBSE, ICSE, ISC and the UK, with VCE and NSW HSC too.</p>
  <a class="btn" href="request-a-demo.html">Request a demo</a></div>
</section>

<section class="question marked">
  ${section('A', 'Physics')}
  <div class="stem"><b class="no">1</b><p>A ball is kicked from level ground at 15&nbsp;m&nbsp;s<sup>−1</sup>, at 55° to the horizontal. It passes through its highest point, <i>P</i>. Ignore air resistance and take <i>g</i>&nbsp;=&nbsp;9.8&nbsp;m&nbsp;s<sup>−2</sup>.</p></div>
  <figure class="fig"><svg viewBox="0 0 560 250" role="img" aria-label="A ball’s path from level ground. It leaves at 15 metres per second, 55 degrees above the horizontal, and its highest point is marked P, at height h.">${kickSVG()}</svg></figure>
  ${part('a.', '1 mark', 'State the ball’s acceleration at <i>P</i>.', work([`0, because it ${slip('a', 'stops')} for a moment`]), note('a', 'It stops going up. Is it still going along?'))}
  ${part('b.', '2 marks', 'Calculate the maximum height, <i>h</i>.', work(['v<sup>2</sup> = u<sup>2</sup> + 2as', `0 = ${slip('b', '15<sup>2</sup>')} − 2 × 9.8 × s`, 's = 11.5 m']), note('b', 'That’s all of the 15. How much of it points up?') + '<p class="tutor sum">15 sin 55° = 12.3<br>so h = 7.7 m</p>')}
  <div class="verdict"><p class="tutor">Same snag twice. Split the velocity into up and along before you do anything else.</p>${example}</div>
</section>

<section class="question" id="q2">
  ${section('B', 'Chemistry')}
  <div class="stem"><b class="no">2</b><p>Hydrochloric acid has a pH of 1.0. You add water until its volume is ten times what it was. What’s the pH now?</p></div>
  <div class="choices" data-mark="chemistry">
    <button type="button" data-a="A" aria-pressed="false"><b>A</b><span>0.1</span></button><button type="button" data-a="B" aria-pressed="false"><b>B</b><span>1.0</span></button><button type="button" data-a="C" aria-pressed="false"><b>C</b><span>2.0</span></button><button type="button" data-a="D" aria-pressed="false"><b>D</b><span>10</span></button>
  </div>
  <div class="reply" role="status"><p class="fine">Choose an answer and it’ll be marked.</p></div>
</section>

<section class="question" id="q3">
  ${section('C', 'Maths')}
  <div class="stem"><b class="no">3</b><p>Differentiate <i>y</i>&nbsp;=&nbsp;(3<i>x</i>&nbsp;+&nbsp;1)<sup>2</sup> with respect to <i>x</i>.</p></div>
  <div class="choices" data-mark="maths">
    <button type="button" data-a="A" aria-pressed="false"><b>A</b><span>2(3<i>x</i> + 1)</span></button><button type="button" data-a="B" aria-pressed="false"><b>B</b><span>6(3<i>x</i> + 1)</span></button><button type="button" data-a="C" aria-pressed="false"><b>C</b><span>18<i>x</i></span></button><button type="button" data-a="D" aria-pressed="false"><b>D</b><span>3(3<i>x</i> + 1)<sup>2</sup></span></button>
  </div>
  <div class="reply" role="status"><p class="fine">Choose an answer and it’ll be marked.</p></div>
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
    <tr><th scope="row">Students</th><td>${nums(1)}</td><td>${nums(`${G.min} to ${G.max}`)}</td></tr>
    <tr><th scope="row">Lessons</th><td>${nums(4)}, built around one skill</td><td>${nums(G.sessions)}, on one topic</td></tr>
    <tr><th scope="row">Each lesson</th><td>${nums(facts.durations.lesson)}</td><td>${nums(facts.durations.lesson)}</td></tr>
    <tr><th scope="row">Price per student</th><td>${fact('prices.oneToOne', 'One-to-one price')}</td><td>${fact('prices.smallGroup', 'Small-group price')}</td></tr>
  </tbody></table>
  <p class="fine">You’ll see the tutor’s name, the price and the times in your own time zone before you agree to anything.</p>
  ${aside('Not sure which? That’s what the demo is for.')}
</section>

<section class="plain">
  <h2>Contents</h2>
  ${contents([['cbse', '<b>CBSE</b>', 'Classes 9 to 12'], ['icse-isc', '<b>ICSE and ISC</b>', 'Classes 9 to 12'], ['uk', '<b>UK</b>', 'GCSE and A level'], ['physics', '<b>Physics</b>', 'VCE and NSW HSC'], ['chemistry', '<b>Chemistry</b>', 'VCE and NSW HSC'], ['maths', '<b>Maths</b>', 'VCE and NSW HSC'], ['tutors', '<b>Tutors</b>', facts.tutors.map((t) => t.name).join(', ')]])}
  ${aside('Syllabuses change. We’ll check which year’s is yours.')}
</section>

<section class="question your-turn">
  ${section('D', 'Yours')}
  <div class="stem"><b class="no">4</b><label for="ask-here">What are you stuck on? Write in the space provided.</label></div>
  <textarea class="lines" id="ask-here" rows="4" maxlength="600" ></textarea>
  ${aside('Half a question is fine. So is a wrong answer.')}
  <div class="row"><a class="btn" href="request-a-demo.html" data-carry="ask-here">Take this to a demo</a><p class="fine">It goes into the request form for you to check. You don’t need an account.</p></div>
</section>`,
});
