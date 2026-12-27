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
    email: 'rateeshagarwal@gmail.com',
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

  // Add a tutor by copying the block. The tutor page, the subject pages and the request
  // form pick them up. `subjects` uses the ids in courses.mjs, and a family is only ever
  // offered a tutor who takes their subject. Only add someone who has agreed to be named.
  tutors: [
    {
      id: 'rateesh',
      name: 'Rateesh Agarwal',
      subjects: ['physics', 'maths'],
      photo: null,          // a file in public/, e.g. 'rateesh.jpg'
      teaches: null,        // units and years, e.g. 'VCE Units 3 and 4, NSW HSC Year 12'
      qualifications: 'BTech and MTech',
      experience: [         // only what you can show evidence for
        'More than 15 years of teaching',
        'Lead teacher, Turito',
        'More than 1,000 hours of lessons on Preply, a tutoring website',
        'More than 2,000 students taught for JEE Main and Advanced, India’s entrance exams for engineering colleges',
      ],
      australian: null,     // experience with VCE or the HSC. Families here will look for it
      childSafety: null,    // e.g. which Working With Children Check is held
      bio: null,            // two or three sentences in the tutor's own words
    },
    {
      id: 'sachin',
      name: 'Sachin Agarwal',
      subjects: ['chemistry', 'maths'],
      photo: null,
      teaches: null,
      qualifications: null,
      experience: null,
      australian: null,
      childSafety: null,
      bio: null,
    },
  ],

  mathsCourses: null,       // the Maths courses you can take on now, e.g. 'Methods and Advanced'

  smallGroup: {
    min: 3,
    max: 5,
    sessions: 4,
    topic: null,            // e.g. 'Projectile and circular motion'
    course: null,           // e.g. 'Year 12, VCE Unit 3'
    tutor: null,            // e.g. 'Rateesh Agarwal'
    dates: null,            // e.g. 'Tuesdays 3, 10, 17 and 24 February, 6 pm Melbourne time'
  },

  policies: {
    changeCutoff: null,     // notice needed to move a lesson, e.g. '24 hours'
    refunds: null,          // one sentence on when money is returned
    dataKept: null,         // how long enquiry details are kept, e.g. '6 months'
    dataStored: null,       // which service holds them, and in which country
  },

  // Where the booking queue runs. '/api' when server/server.mjs also serves the website, or
  // its full address, e.g. 'https://queue.example.com/api'. While this is null, the forms
  // send and store nothing: they only show the family what they entered.
  api: null,
};
