# Vector Classes website

The public site, its two forms, and the booking queue behind them. It isn't live, and until `api` is set in `site.facts.mjs` the forms send nothing.

You need Node 22.13 or later. There is nothing to install.

    npm run build        build the site into dist/, with gaps labelled
    npm start            serve it on http://localhost:4173
    npm test             26 checks: the worked examples, the dry run, and the server
    npm run preview      fold the site into one file, preview/index.html
    npm run build:live   build the real site; stops if a fact is missing

To try the whole thing on your own computer, desk included:

    API=/api npm run build
    DESK_KEY=choose-a-long-key npm start

Then send a request from the form and open http://localhost:4173/desk.

## Where things are

- `site.facts.mjs`: every business fact: prices, tutors, dates, contact details, policies. Start here. `null` means "not confirmed yet".
- `src/pages/`: the words on each page.
- `src/form.mjs`: both forms. `public/js/site.js` checks and sends them.
- `server/queue.mjs`: the booking rules. `server/desk.mjs` is the coordinator's pages, `server/messages.mjs` the email wording, and `server/server.mjs` the settings.
- `docs/`: the dry run, the TutorBird test, the two question posts, and the decisions still to make. These are planning notes, so git ignores the folder and they aren't in the repository.
- `public/js/diagrams.js`: the physics and the drawings.
- `public/styles.css`: the design. Colours and fonts are at the top.

## Before it goes live

1. Fill in `site.facts.mjs`. The preview's "Still to confirm" page lists what's left.
2. Have the terms and privacy pages checked. Both are drafts. The "Draft for review" note disappears in the live build, so do this first.
3. Choose a host that runs Node and keeps a disk between restarts, because the queue is one file. A host that only runs short functions won't keep it. The website itself can still live elsewhere: set `ALLOWED_ORIGIN` on the queue and its full address as `api`.
4. Set `api`, a long random `DESK_KEY`, `TRUST_PROXY=1` if the host puts a proxy in front, and `RETENTION_DAYS` to match the privacy page. Serve it over HTTPS and back up the data file somewhere private.
5. Run `npm run build:live`, then work through `docs/dry-run.md` on the real address with made-up families.

## What the queue does and doesn't do

- One family per slot, five seats per group, and no overlapping times for a tutor. The database enforces the first two itself.
- It can't see the tutor's outside calendars. The coordinator has to tick that they've checked before anything is confirmed.
- It sends no email and takes no payment. It writes each email for the coordinator to copy, and they mark payments by hand.
- One shared desk key, with no separate tutor login. Give tutors the "no names" note from the desk instead.
- New requests don't trigger an alert, so someone has to look at the desk each day.

## Review dates

- VCE: the current study design runs to the end of 2027.
- NSW: Year 11 starts the 2025 syllabus in Term 1, 2027. Year 12 stays on the 2017 syllabus until Term 4, 2027. Update `src/pages/physics.mjs` then.

## Design

The site is set like an exam paper that a tutor has marked. Black is print, blue is the student's pen (and anything a visitor types), red is the tutor's pen. Colour means nothing else, so please keep it that way. In `src/layout.mjs`, `slip()` marks the words the tutor circles and `note()` is the comment joined to them.

Fonts: Archivo, STIX Two Text, Edu VIC WA NT Beginner, Edu NSW ACT Foundation and Nanum Pen Script, all under the SIL Open Font License (see `public/fonts/`).
