import facts from '../../site.facts.mjs';
import { fact, slip, note, work, aside, esc, table, next, tutorsOf, tutorList, nums } from '../layout.mjs';
import { slopeSVG, tableSVG } from '../../public/js/diagrams.js';
import { requestForm } from '../form.mjs';
import { subjects } from '../../courses.mjs';

const G = facts.smallGroup;

export const oneToOne = () => ({
  id: 'one-to-one', nav: 'one-to-one',
  title: 'One-to-one lessons in Physics, Chemistry and Maths',
  description: 'A four-lesson one-to-one plan in Physics, Chemistry or Maths, built around one skill, with the same named tutor from the demo onwards.',
  body: `
<section class="lead"><h1>Four lessons, one skill, the same tutor</h1><div><p>One-to-one starts with a short plan, not an open-ended subscription. You agree on one skill to build, and come back to it at the end. Physics, Chemistry or Maths.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>

<section class="scripts marked">
  <div><h2>Lesson one</h2><p class="q">Physics, forces on a slope. Find the component of the block’s weight down the slope.</p>
    <svg viewBox="0 0 236 164" role="img" aria-label="A 2.0 kilogram block on a 30 degree slope.">${slopeSVG(30, '2.0')}</svg>
    ${work([`F = mg ${slip('one', 'cos')} 30°`, '= 17 N'])}${note('one', 'Which side of the triangle runs down the slope?')}</div>
  <div><h2>Lesson four</h2><p class="q">A fresh question, on the same skill.</p>
    <svg viewBox="0 0 236 164" role="img" aria-label="A 3.0 kilogram block on a 25 degree slope.">${slopeSVG(25, '3.0')}</svg>
    ${work(['F = mg sin 25°', '= 3.0 × 9.8 × sin 25°', '= 12.4 N'])}<p class="tutor tick">Yes. And no prompt this time.</p></div>
  <p class="fine">We wrote these to show the idea, and the plan works the same way for Chemistry and Maths. They aren’t a real student’s work, and we can’t promise a mark.</p>
</section>

<section class="plain two"><h2>What happens in ${nums(facts.durations.lesson)}</h2>
  <ol class="abc"><li><b>Quick check.</b> One short question, to find out what stuck from last time.</li><li><b>Worked example.</b> The tutor solves one out loud, on a shared page.</li><li><b>Your turn.</b> The student tries one alone while the tutor holds back.</li><li><b>Exit question.</b> One last question decides where the next lesson begins.</li></ol>
</section>

<section class="plain two"><h2>What parents get</h2><div><p>After the fourth lesson, a short note says what was worked on, compares the two questions, and suggests what to do next, which may be to stop. If you’d like to talk it through, ask for a parent meeting.</p></div>${aside('Stopping is a perfectly good answer.')}</section>

<section class="plain two"><h2>Before you agree</h2>
  <div>${table('One-to-one details', [['Price', `${fact('prices.oneToOne', 'One-to-one price')} a lesson`], ['Length', nums(facts.durations.lesson)], ['Tutor', tutorList()], ['Times', 'In your own time zone, daylight saving included'], ['Moving a lesson', `You can change to another open time with enough notice (${fact('policies.changeCutoff', 'Notice period')}). If the tutor needs to move, nothing changes until you agree.`]])}</div>
</section>
${next('Meet the tutor first', 'The demo is with the person who’d teach the lessons.')}`,
});

export const smallGroup = () => ({
  id: 'small-group', nav: 'small-group',
  title: 'Small groups in Physics, Chemistry and Maths (table batch)',
  description: 'A four-session small-group block in Physics, Chemistry or Maths for three to five students on the same course and topic. Join the no-charge interest list.',
  body: `
<section class="lead"><h1>Small groups, five seats at most</h1><div><p>We call it a table batch: a few students from the same year and course, working on one topic together over four sessions.</p><a class="btn" href="#interest" data-jump="batch-form">Join the interest list</a></div></section>

<section class="seating">
  <figure class="fig"><svg viewBox="0 0 560 310" role="img" aria-label="A table from above with five numbered seats and a tutor. Seats one to three are filled in. A sixth seat stands apart, marked waitlist.">${tableSVG()}</svg></figure>
  <ol class="abc"><li><b>Three to begin.</b> Once three students can make all four dates, the group goes ahead.</li><li><b>Five is full.</b> That’s a hard limit.</li><li><b>The sixth waits.</b> We’ll offer another group or one-to-one, and never switch you without asking.</li></ol>${aside('Five, so everyone gets a turn at the hard part.')}
</section>

<section class="plain two"><h2>The first group</h2>
  <div>${table('The first group', [['Topic', fact('smallGroup.topic', 'Topic')], ['Year and course', fact('smallGroup.course', 'Year and course')], ['Tutor', fact('smallGroup.tutor', 'Tutor')], ['Dates', fact('smallGroup.dates', 'All four dates')], ['Length', nums(`${G.sessions} sessions of ${esc(facts.durations.lesson)}`)], ['Price', `${fact('prices.smallGroup', 'Small-group price')} a student, per session`]])}</div>
</section>

<section class="plain two"><h2>If plans change</h2>
  <div>${table('If plans change', [['Your child misses one', 'The class still runs. You’ll get the worksheet and a short recap.'], ['The tutor cancels', 'We’ll offer a replacement date for the group, or restore the credit for that session.'], [`Fewer than ${G.min} pay`, 'We’ll tell you by the date we’ve set, and refund you or move you to another group, whichever you choose.'], ['Names', 'The group list stays between the tutor and the coordinator.']])}</div>
</section>

<section class="booklet" id="interest"><div class="brief"><h2>Join the interest list</h2><p>Tell us the topic and times that suit. When three or more students line up, we’ll email you the dates, the tutor and the price before you decide anything.</p></div><div>${requestForm('batch')}</div></section>`,
});

export const tutors = () => ({
  id: 'tutors', nav: 'tutors',
  title: 'Tutors',
  description: 'Meet the Vector Classes tutor before you commit. You choose a person by name.',
  body: `
<section class="lead"><h1>You choose a person, not a roster</h1><div><p>The tutor in your demo is the tutor in your lessons. If that ever has to change, we’ll ask you first.</p></div></section>
${facts.tutors.map((t, i) => `<section class="person" id="tutor-${t.id}">
  ${t.photo ? `<img src="${esc(t.photo)}" alt="${esc(t.name)}" width="480" height="600">` : `<div class="photo"><svg viewBox="0 0 240 300" aria-hidden="true"><path d="M24 14V44M9 29H39M216 14V44M201 29H231M24 256V286M9 271H39M216 256V286M201 271H231"/><path class="faint" d="M120 78a38 44 0 1 1 0 88a38 44 0 1 1 0-88M48 262c4-46 34-70 72-70s68 24 72 70"/></svg><span>Photograph ${fact(`tutors.${i}.photo`, 'Photo')}</span></div>`}
  <div><h2>${esc(t.name)}</h2>
  ${table(esc(t.name), [['Teaches', `${t.subjects.map((id) => subjects.find((s) => s.id === id).name).join(' and ')}. Units and years: ${fact(`tutors.${i}.teaches`, 'Units and years taught')}`], ['Qualifications', fact(`tutors.${i}.qualifications`, 'Qualifications')], ['Experience', Array.isArray(t.experience) ? `<ul>${t.experience.map((x) => `<li>${nums(esc(x))}</li>`).join('')}</ul>` : fact(`tutors.${i}.experience`, 'Experience')], ['VCE and HSC', fact(`tutors.${i}.australian`, 'VCE and HSC experience')], ['Working with children', fact(`tutors.${i}.childSafety`, 'Child-safety check')], ['In their words', fact(`tutors.${i}.bio`, 'Short introduction')]])}
  <a class="btn" href="request-a-demo.html">Request a demo with ${esc(t.name)}</a></div>
</section>`).join('')}
${subjects.some((s) => !facts.tutors.some((t) => t.subjects.includes(s.id))) ? `<section class="plain two"><h2>Other subjects</h2><div>${table('Tutors still to come', subjects.filter((s) => !facts.tutors.some((t) => t.subjects.includes(s.id))).map((s) => [s.name, tutorsOf(s.id)]))}<p class="fine">We’ll put each tutor’s name and background here before anyone can book them.</p></div></section>
` : ''}<section class="plain two"><h2>What to look for in a demo</h2>
  <ol class="abc"><li><b>Does the tutor let the student try first?</b> You learn more from a wrong attempt than from a neat explanation.</li><li><b>Can they name the snag?</b> “Needs more practice” isn’t an answer. “Mixes up velocity and acceleration” is.</li><li><b>Is the next step clear?</b> You should finish with one recommendation you can say yes or no to.</li></ol>${aside('Hold us to these.')}
</section>`,
});
