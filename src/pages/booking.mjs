import facts from '../../site.facts.mjs';
import { fact, table, next, aside, esc, tutorList, nums, part, work, slip, note, frac, example } from '../layout.mjs';
import { requestForm } from '../form.mjs';


export const howToBook = () => ({
  id: 'how-to-book', nav: 'how-to-book',
  title: 'How to book',
  description: 'From first question to first lesson: request a demo, get a confirmed time, then decide.',
  body: `
<section class="lead"><h1>Ask first. Decide after the demo.</h1><div><p>You don’t need an account to ask, and we’ll only talk about regular lessons once you’ve met the tutor.</p><a class="btn" href="request-a-demo.html">Request a demo</a></div></section>
<section class="question marked">
  <div class="stem"><b class="no">1</b><p>In the request form, tell us what the student is stuck on. It doesn’t have to be neat. Two lines will do.</p></div>
  ${part('', '', 'Write the topic, or the question itself.', work(['Moments. I balance the forces', `but the ${slip('a', 'answer’s always double')}.`]), note('a', 'That tells us exactly where to begin.'))}
  <div class="verdict"><p class="fine">We wrote this example. It isn’t from a real student.</p></div>
</section>
<section class="plain two"><h2>One-to-one</h2>
  <ol class="abc">
    <li><b>Send a request.</b> Choose the tutor, your course and the times that suit. It takes a couple of minutes.</li>
    <li><b>We check the calendar.</b> Your request isn’t a booking yet. We make sure the time is really free before we promise it.</li>
    <li><b>You get a confirmed time.</b> By email, in your own time zone. Reply time: ${fact('contact.replyTime', 'Reply time')}.</li>
    <li><b>Do the demo.</b> The student works on a real question. You get one recommendation.</li>
    <li><b>Agree on a regular time.</b> Only if you’d like to go on. We confirm the tutor, the time and the price in writing.</li>
    <li><b>Pay and get your login.</b> We email a payment link, then send the key to the student’s dashboard.</li>
  </ol>
</section>
<section class="plain two"><h2>Small group</h2>
  <ol class="abc">
    <li><b>Join the interest list.</b> No charge, and no seat reserved yet.</li>
    <li><b>We line up the dates.</b> When at least ${facts.smallGroup.min} students on the same course can make the same four, we send you the details.</li>
    <li><b>Accept, then pay.</b> In that order. <a href="small-group.html">See small group</a></li>
  </ol>
  ${aside('Joining the list costs nothing.')}
</section>
<section class="plain"><h2>What it costs</h2>
  <div class="scroll"><table class="exam"><thead><tr><td></td><th scope="col">Length</th><th scope="col">Price per student</th></tr></thead><tbody>
    <tr><th scope="row">Demo</th><td>${fact('durations.demo', 'Demo length')}</td><td>${fact('prices.demo', 'Demo price')}</td></tr>
    <tr><th scope="row">One-to-one lesson</th><td>${nums(facts.durations.lesson)}</td><td>${fact('prices.oneToOne', 'Price')}</td></tr>
    <tr><th scope="row">Small-group session</th><td>${nums(facts.durations.lesson)}</td><td>${fact('prices.smallGroup', 'Price')}</td></tr>
  </tbody></table></div>
</section>
<section class="plain two"><h2>Materials allowed</h2><div><p>A computer or tablet with a camera and microphone, a steady connection, and paper. We’ll send a video link before the lesson. Lessons aren’t recorded.</p></div></section>
${next('Ready when you are', 'One question is enough to begin.')}`,
});

export const request = () => ({
  id: 'request-a-demo', nav: 'how-to-book',
  title: 'Request a demo',
  description: 'Request a demo in Physics, Chemistry or Maths with a named tutor. No login needed, and a request is not a confirmed booking.',
  body: `
<section class="lead"><h1>Request a demo</h1><div><p>Tell us the course, the times that suit and what’s got them stuck. We’ll check the tutor’s calendar and email you back.</p></div></section>
<section class="booklet"><div class="brief">${table('Demo details', [['Tutor', tutorList()], ['Length', fact('durations.demo', 'Demo length')], ['Cost', fact('prices.demo', 'Demo price')], ['Reply', fact('contact.replyTime', 'Reply time')]])}</div><div>${requestForm('demo')}</div>${aside('The tutor you choose is the tutor you’ll meet.')}</section>`,
});

export const partner = () => ({
  id: 'become-a-partner', nav: 'become-a-partner',
  title: 'Become a partner',
  description: 'For teachers of Physics, Chemistry and Maths who’d like to teach Classes 9 to 12 with Vector Classes.',
  body: `
<section class="lead"><h1>Become a partner</h1><div><p>For teachers of Physics, Chemistry or Maths who’d like to teach Classes 9 to 12 online, one-to-one or in groups of up to five.</p></div></section>
<section class="plain two"><h2>What happens next</h2>
  <ol class="abc"><li><b>You apply.</b> The form below takes a few minutes.</li><li><b>We read it.</b> If it looks like a fit, we’ll email you to arrange a conversation. Reply time: ${fact('contact.replyTime', 'Reply time')}.</li><li><b>We talk it through.</b> That’s when we’d go over subjects, times, checks and terms together.</li></ol>
  ${aside('Show us how you’d explain one hard idea.')}
</section>
<section class="booklet"><div class="brief"><h2>Your application</h2><p>Applying isn’t an offer of work, and we can’t promise lessons or a rate of pay. Please leave out identity, bank and tax numbers. We don’t need them here.</p></div><div>${requestForm('partner')}</div></section>`,
});

export const login = () => ({
  id: 'login', nav: 'login',
  title: 'Login',
  description: 'The student and teacher dashboards, for enrolled Vector Classes families and their teachers.',
  body: `
<section class="lead"><h1>Login comes with your first lesson</h1><div><p>Once you’ve agreed on a time, we’ll email the family a key to the student’s dashboard. There’s nothing to sign in to before then.</p>${facts.api ? `<a class="btn" href="${esc(facts.api.replace(/\/api$/, '/student'))}">Open my dashboard</a>` : '<a class="btn" href="request-a-demo.html">Request a demo</a>'}</div></section>
<section class="question marked">
  <div class="stem"><b class="no">1</b><p>Homework comes back like this, inside the dashboard. Light of wavelength 600&nbsp;nm falls on two slits 0.30&nbsp;mm apart, and the screen is 1.5&nbsp;m away.</p></div>
  ${part('', '3 marks', 'Find the fringe spacing.', work([`spacing = ${frac('λD', 'd')}`, `= ${frac('600 × 10<sup>−9</sup> × 1.5', '0.30 × 10<sup>−3</sup>')}`, `= ${slip('a', '3.0 × 10<sup>−3</sup> m')}`]), note('a', 'Right, and in metres. 3 out of 3.'))}
  <div class="verdict">${example}</div>
</section>
<section class="plain two"><h2>What’s in it</h2><div><p>Your next lessons with the link to join, homework and tests with their marks, questions to your teacher, worksheets and recordings, and notes home. Parents see everything the student sees.</p></div></section>
<section class="plain two"><h2>Can’t get in?</h2><div><p>If you’re already enrolled, write to ${fact('contact.email', 'Contact email')} from the address you enrolled with.</p></div></section>${facts.api ? `
<section class="plain two"><h2>Teachers</h2><div><p><a href="${esc(facts.api.replace(/\/api$/, '/teacher'))}">Open your dashboard</a> with the key we gave you.</p></div></section>` : ''}`,
});

const draft = '<p class="draft"><b>Draft for review.</b> This is a starting point written with the website, not legal advice. Have it checked before the site goes live.</p>';

export const termsPage = () => ({
  id: 'terms', title: 'Terms', description: 'Terms for Vector Classes lessons.',
  body: `
<section class="prose"><div><h1>Terms</h1>${facts.live ? '' : draft}
<h2>Who we are</h2><p>Vector Classes is run by ${fact('business.legalName', 'Business name')}, ABN ${fact('business.abn', 'ABN')}. You can reach us at ${fact('contact.email', 'Contact email')}.</p>
<div class="clause"><h2>Who can enrol</h2><p>A parent or guardian enrols a student under 18, and is the person we deal with about times, payments and changes. Students aged 18 or over can enrol themselves.</p>${aside('Under 18? A parent or guardian enrols you.')}</div>
<div class="clause"><h2>Requests and bookings</h2><p>Sending a demo request or joining the interest list doesn’t book a lesson, reserve a seat or create a charge. A lesson is booked when we confirm the tutor, date and time by email.</p>${aside('In short: nothing’s booked until we email you.')}</div>
<h2>Prices and payment</h2><p>We’ll give you the full price and its currency, in writing, before you pay. One-to-one lessons are ${fact('prices.oneToOne', 'Price')}. Small-group sessions are ${fact('prices.smallGroup', 'Price')} per student.</p>
<div class="clause"><h2>Changing a one-to-one lesson</h2><p>You can move a lesson to another open time if you tell us with enough notice (${fact('policies.changeCutoff', 'Notice period')}). If the tutor needs to move a lesson, we’ll suggest another time, and it changes only when you agree.</p>${aside('If we need to move it, we’ll ask first.')}</div>
<div class="clause"><h2>Small groups</h2><p>A group needs at least ${facts.smallGroup.min} students and never has more than ${facts.smallGroup.max}. We publish all ${facts.smallGroup.sessions} dates before you pay. If too few students join by the date we’ve given, you can choose a refund or a place in another group. If a student misses a session, it still goes ahead, and we’ll send the worksheet and a recap.</p>${aside('Three to begin, five at most.')}</div>
<h2>If we cancel</h2><p>We’ll offer a replacement time or restore the credit for that lesson.</p>
<h2>Refunds</h2><p>${fact('policies.refunds', 'Refund rule')}. Nothing in these terms limits your rights under the Australian Consumer Law.</p>
<h2>Lessons and materials</h2><p>Lessons are for the enrolled student only. Worksheets are for that student’s own study, so please don’t publish or resell them. Lessons aren’t recorded by us, and we ask you not to record them without everyone’s agreement.</p>
<div class="clause"><h2>Results</h2><p>We’ll work on the skill we agreed. We can’t promise a mark, a rank or an ATAR.</p>${aside('We mean it. No promises on marks.')}</div>
</div></section>`,
});

export const privacy = () => ({
  id: 'privacy', title: 'Privacy', description: 'What Vector Classes collects from families and teachers, why, and how to have it removed.',
  body: `
<section class="prose"><div><h1>Privacy</h1>${facts.live ? '' : draft}
<h2>If you’re asking about lessons</h2><p>Your name and email, whether you’re a parent, guardian or adult student, the course and year level, the state or territory the student will join from, the times that suit, and the topic or question. For a demo, we also ask which tutor you’d like.</p>
<h2>If you’re applying to teach</h2><p>Your name and email, where you teach from, your subjects, qualifications and teaching experience, and whether you hold a Working with Children Check. You can add a link and a note if you like. We use these only to decide whether to talk with you about teaching. Please don’t send identity, bank or tax numbers, or documents.</p>
<div class="clause"><h2>What we don’t ask for</h2><p>We don’t ask for the student’s name, school, date of birth, photo or marks on this website. Please leave them out of the question box too.</p>${aside('Leave the student’s name out.')}</div>
<div class="clause"><h2>Once lessons begin</h2><p>We keep the student’s first name, the times of their lessons and meetings, whether they came, their homework, test answers and questions, and what the teacher wrote back. That’s what fills the student’s dashboard and their teacher’s.</p>${aside('First name only, even then.')}</div>
<div class="clause"><h2>Why we ask</h2><p>To check whether we can teach the course, find a time, and reply to you. We don’t sell your details or use them for advertising.</p>${aside('To reply to you. That’s all.')}</div>
<h2>Who sees it</h2><p>The person who handles bookings, and, for a lesson request, the tutor you’ve asked for. The tutor’s dashboard shows the student’s first name, course, lessons and work, but not your email. Teaching applications are seen only by the people who choose tutors. Both are kept in ${fact('policies.dataStored', 'Storage service and country')}.</p>
<h2>How long we keep it</h2><p>If you don’t go on to lessons, we delete your request after ${fact('policies.dataKept', 'Retention period')}. The same goes for an application to teach that we don’t take further. You can ask us to delete it sooner.</p>
<div class="clause"><h2>Cookies and tracking</h2><p>This website sets no cookies and uses no analytics or advertising trackers.</p>${aside('None. Nothing to accept.')}</div>
<div class="clause"><h2>Seeing, fixing or removing your details</h2><p>Write to ${fact('contact.email', 'Contact email')}. If you’re not happy with how we handle a privacy concern, you can contact the Office of the Australian Information Commissioner.</p>${aside('Ask, and we’ll delete it.')}</div>
</div></section>`,
});

export const notFound = () => ({
  id: '404', title: 'Page not found', description: 'That page isn’t here.',
  body: `<section class="lead"><h1>That page isn’t here</h1><div><p>The link may be old. The home page is a good place to start again.</p><a class="btn" href="index.html">Go to the home page</a></div></section>
<section class="question marked">
  <div class="stem"><b class="no">1</b><p>Error 404. A visitor follows a link at constant velocity. No page acts on them.</p></div>
  ${part('a.', '1 mark', 'State where the page is now.', work([`${slip('a', 'Not here')}`]), note('a', 'Correct. Sorry about that.'))}
</section>`,
});
