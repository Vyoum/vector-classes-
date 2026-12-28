# Vector Classes website

The public site for Physics, Chemistry and Maths, its forms for families and teachers, and the booking queue behind them. It isn't live, and until `api` is set in `site.facts.mjs` the forms send nothing.

You need Node 22.13 or later. There is nothing to install.

    npm run build        build the site into dist/, with gaps labelled
    npm start            serve it on http://localhost:4173
    npm test             builds the site, then 49 checks: the worked examples, the dry run, the calendar, both dashboards and the server
    npm run preview      fold the site into one file, preview/index.html
    npm run build:live   build the real site; stops if a fact is missing

To try the whole thing on your own computer, desk included:

    API=/api npm run build
    DESK_KEY=choose-a-long-key npm start

Then send a request from the form and open http://localhost:4173/desk. From there, make a key for a teacher (Calendar, then their name) and for a family (on their request), and use them at /teacher and /student.

## The three signed-in areas

- `/desk`, for whoever runs bookings: requests, everyone's calendar, slots, groups, teacher applications and results.
- `/teacher`, for each teacher, with their own key: today, a calendar of each student's lessons and meetings, homework to set and mark, tests that mark themselves, questions, a library of links, and notes home. A teacher sees only their own students, and never a family's email.
- `/student`, for each family, with their own key: the next lesson and its Join link, schedule, homework, tests, questions, library and progress. Parents share it.

Live video, recordings and files stay in the services you already use (Zoom, Meet, Drive). The dashboards only link to them. Nothing here sends email or takes payment.

## Where things are

- `site.facts.mjs`: every business fact: prices, tutors, dates, contact details, policies. Start here. `null` means "not confirmed yet".
- `courses.mjs`: the boards, courses and classes on offer. The pages, forms, queue and desk all read it.
- `src/pages/`: the words on each page.
- `src/form.mjs`: the demo, small-group and teacher forms. `public/js/site.js` checks and sends them.
- `server/queue.mjs`: the booking rules. `server/desk.mjs` is the coordinator's pages, `server/messages.mjs` the email wording, and `server/server.mjs` the settings.
- `server/calendar.mjs` draws the calendar. `server/portal.mjs` draws both dashboards, and `server/classroom.mjs` holds their rules. `src/dashboard-demo.mjs` runs all three in the preview with made-up students.
- `docs/`: the dry run, the TutorBird test, the two question posts, and the decisions still to make. These are planning notes, so git ignores the folder and they aren't in the repository.
- `public/js/diagrams.js`: the physics, chemistry, maths and drawings.
- `public/js/roll.js` and `public/roll.css`: the rolling numbers. Wrap text in `nums()` from `src/layout.mjs` to make its numbers roll. Numbers inside exam questions stay still on purpose, so people can read them.
- `public/styles.css`: the design. Colours and fonts are at the top. `public/inside.css` adds what the dashboards, desk and logins need, and `server/shell.mjs` draws their shared frame.

## Before it goes live

1. Fill in `site.facts.mjs`. The preview's "Still to confirm" page lists what's left.
2. Have the terms and privacy pages checked. Both are drafts. The "Draft for review" note disappears in the live build, so do this first.
3. Choose a host that runs Node and keeps a disk between restarts, because the queue is one file. A host that only runs short functions won't keep it. The website itself can still live elsewhere: set `ALLOWED_ORIGIN` on the queue and its full address as `api`.
4. Set `api`, a long random `DESK_KEY`, `TRUST_PROXY=1` if the host puts a proxy in front, and `RETENTION_DAYS` to match the privacy page. Serve it over HTTPS and back up the data file somewhere private.
5. Run `npm run build:live`, then work through `docs/dry-run.md` on the real address with made-up families.

## On Vercel

`vercel.json` tells Vercel to run `npm run build` and serve `dist/`. Without it, Vercel serves `public/`, which has no home page, and shows a 404. Vercel can host the website only. The queue, desk and dashboards need the kind of host in step 3 above, so the forms send nothing until that exists. For the final site, change the build command to `npm run build:live`.

## What the queue does and doesn't do

- One family per slot, five seats per group, and no overlapping times for a tutor. The database enforces the first two itself.
- It won't book a family with a tutor who doesn't take their subject. Each tutor's `subjects` are in `site.facts.mjs`.
- Teachers who fill in "Become a partner" appear on the desk's Partners page, with a status, a private note and a delete button. Accepting one there doesn't put them on the website.
- It can't see the tutor's outside calendars. The coordinator has to tick that they've checked before anything is confirmed.
- It sends no email and takes no payment. It writes each email for the coordinator to copy, and they mark payments by hand.
- One shared desk key, with no separate tutor login. Give tutors the "no names" note from the desk instead.
- New requests don't trigger an alert, so someone has to look at the desk each day.

## Review dates

- VCE Physics: the current study design runs to the end of 2027. Check Chemistry and Maths on the VCAA's site at the same time.
- NSW Physics: Year 11 starts the 2025 syllabus in Term 1, 2027. Year 12 stays on the 2017 syllabus until Term 4, 2027. Update `src/pages/physics.mjs` then.
- NSW Chemistry: Year 11 starts its 2025 syllabus in Term 1, 2028, and Year 12 in Term 4, 2028.
- NSW Maths: on the 2024 syllabuses, first examined in the 2027 HSC.

## Design

The site is set like an exam paper that a tutor has marked. Black is print, blue is the student's pen (and anything a visitor types), red is the tutor's pen. Colour means nothing else, so please keep it that way. In `src/layout.mjs`, `slip()` marks the words the tutor circles and `note()` is the comment joined to them.

The page writes itself as people scroll: `public/js/motion.js` and `public/motion.css`. Text rises in, diagrams are drawn, and the student's working is written before the tutor marks it. It's off for anyone whose device asks for less motion, and if the script doesn't load, everything simply shows. `LINE` and `WRITE` at the top of `motion.js` set the pace.

Fonts: Archivo, STIX Two Text, Edu VIC WA NT Beginner, Edu NSW ACT Foundation and Nanum Pen Script, all under the SIL Open Font License (see `public/fonts/`).
