// Every fact about the business lives here. Nothing else in the code needs to change
// when one of them is settled.
//
//   null  = not confirmed yet. The preview prints TBC in its place,
//           and `node build.mjs --live` refuses to build until it is filled in.
//
// Never put tutor pay, margins or any student's details in this file: it is public.

export default {
  // The web address, without a trailing slash, e.g. 'https://example.com'
  siteUrl: null,

  contact: {
    email: null,            // where families can write to you
    replyTime: null,        // e.g. 'within one working day'
  },

  business: {
    legalName: null,        // the person or company families contract with
    abn: null,
  },

  // Prices as families should read them, in Australian dollars, e.g. 'A$00 per lesson'.
  prices: {
    demo: null,             // e.g. 'No charge'
    oneToOne: null,         // per 50-minute lesson
    smallGroup: null,       // per student, per session
  },

  durations: {
    lesson: '50 minutes',
    demo: null,             // e.g. '20 minutes'
  },

  // Add a second or third tutor by copying the block. The tutor page and the request
  // form pick them up. Only add someone who has agreed to be named.
  tutors: [
    {
      id: 'rateesh',
      name: 'Rateesh',
      photo: null,          // a file in public/, e.g. 'rateesh.jpg'
      teaches: null,        // e.g. 'VCE Units 3 and 4, NSW HSC Year 12'
      qualifications: null,
      experience: null,     // only what you can show evidence for
      childSafety: null,    // e.g. which Working With Children Check is held
      bio: null,            // two or three sentences in the tutor's own words
    },
  ],

  smallGroup: {
    min: 3,
    max: 5,
    sessions: 4,
    topic: null,            // e.g. 'Projectile and circular motion'
    course: null,           // e.g. 'Year 12, VCE Unit 3'
    tutor: null,            // e.g. 'Rateesh'
    dates: null,            // e.g. 'Tuesdays 3, 10, 17 and 24 February, 6 pm Melbourne time'
  },

  policies: {
    changeCutoff: null,     // notice needed to move a lesson, e.g. '24 hours'
    refunds: null,          // one sentence on when money is returned
    dataKept: null,         // how long enquiry details are kept, e.g. '6 months'
    dataStored: null,       // which service holds them, and in which country
  },

  // Set once the learner portal exists. Until then the login page explains what happens.
  portalUrl: null,

  // Where the booking queue runs. '/api' when server/server.mjs also serves the website, or
  // its full address, e.g. 'https://queue.example.com/api'. While this is null, the forms
  // send and store nothing: they only show the family what they entered.
  api: null,
};
