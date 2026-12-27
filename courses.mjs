// The subjects and courses the site offers. The pages, both forms, the queue and the desk
// all read this list, so a course added here appears everywhere.
export const subjects = [
  { id: 'physics', name: 'Physics', courses: ['VCE Physics', 'NSW HSC Physics'] },
  { id: 'chemistry', name: 'Chemistry', courses: ['VCE Chemistry', 'NSW HSC Chemistry'] },
  {
    id: 'maths', name: 'Maths', courses: [
      'VCE General Mathematics', 'VCE Mathematical Methods', 'VCE Specialist Mathematics', 'VCE Foundation Mathematics',
      'NSW Mathematics Standard', 'NSW Mathematics Advanced', 'NSW Mathematics Extension 1', 'NSW Mathematics Extension 2',
    ],
  },
];
export const OTHER = 'Another senior course';
export const COURSES = [...subjects.flatMap((s) => s.courses), OTHER];
/** The subject a course belongs to, or undefined for "Another senior course". */
export const subjectOf = (course) => subjects.find((s) => s.courses.includes(course));
/** Can this tutor take this course? A course outside the list is for a person to judge. */
export const teaches = (tutor, course) => { const s = subjectOf(course); return !s || !tutor?.subjects || tutor.subjects.includes(s.id); };
