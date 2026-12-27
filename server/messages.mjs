// Ready-to-send wording for the coordinator to copy into an email. Nothing here sends anything.
import { subjectOf } from '../courses.mjs';
import { show } from './time.mjs';

const first = (name) => name.split(/\s+/)[0];
const sign = '\n\nVector Classes';

export const confirmed = (r, slot, tutor) => `Hi ${first(r.name)},

Your ${subjectOf(r.course) ? `${subjectOf(r.course).name} ` : ''}demo with ${tutor} is confirmed for ${show(slot.starts, r.zone)}. It runs for ${slot.minutes} minutes.

I'll send the video link before the lesson. Have the question ready, along with some paper. If the time stops working, reply here and we'll find another.${sign}`;

export const moved = (r, slot, tutor) => `Hi ${first(r.name)},

Your demo with ${tutor} has moved, as agreed. The new time is ${show(slot.starts, r.zone)}. Please ignore the earlier one.${sign}`;

export const tutorNote = (r, slot, zone) => `Demo: ${show(slot.starts, zone)}, ${slot.minutes} minutes.
${r.course}, ${r.year}. ${r.topic ? `Stuck on: ${r.topic}` : 'No question sent yet.'}`;

export const lessonTime = (r, lesson, tutor) => `Hi ${first(r.name)},

The lesson with ${tutor} is set for ${show(lesson.starts, r.zone)}. It runs for ${lesson.minutes} minutes.

I'll send the video link before it starts. If the time stops working, reply here and we'll find another.${sign}`;

export const seatOffer = (r, g, sessions, seat, tutor) => `Hi ${first(r.name)},

A small group on ${g.topic} (${g.course}, ${g.year}) could suit you. The tutor is ${tutor}, and the price is ${g.price}. The four sessions are:

${sessions.map((s) => `- ${show(s.starts, r.zone)}`).join('\n')}

I'm holding a seat for you until ${show(seat.hold_until, r.zone)}. If you can make all four dates, reply to accept. There's nothing to pay yet: the group goes ahead once three families have accepted.${sign}`;

export const waitlisted = (r, g) => `Hi ${first(r.name)},

The small group on ${g.topic} is full, so I've put you on the waitlist. I'll write if a seat opens. I can also look for another group or a one-to-one time if you'd like that instead.${sign}`;

export const payNow = (r, g) => `Hi ${first(r.name)},

The small group on ${g.topic} has enough families to go ahead. Please pay ${g.price} by ${show(g.pay_by, r.zone)} to keep your seat: [payment link]${sign}`;

export const payFailed = (r, seat) => `Hi ${first(r.name)},

Your payment didn't go through, and nothing was taken as far as we can see. Your seat is held until ${show(seat.hold_until, r.zone)}, so you can try again with the same link: [payment link]${sign}`;

export const tooFew = (r, g) => `Hi ${first(r.name)},

Not enough families have paid for the small group on ${g.topic}, so it won't go ahead as planned. Would you like a full refund, or a place in another group? I won't move you unless you say so.${sign}`;

export const partnerTalk = (p) => `Hi ${first(p.name)},

Thanks for applying to teach ${p.subjects.replace(/, ([^,]*)$/, ' and $1')} with Vector Classes. I'd like to hear more about how you teach.

Could you send me two or three times for a short call, with your time zone? Please have one idea ready that you'd explain to a student in Class 11 or 12.${sign}`;

export const partnerNo = (p) => `Hi ${first(p.name)},

Thanks for applying to teach with Vector Classes. I won't be taking your application further this time. I appreciate the time you put into it.${sign}`;
