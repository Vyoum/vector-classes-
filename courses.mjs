// The boards, classes and courses on offer. The pages, the forms, the queue and the
// dashboards all read this list, so a course added here appears everywhere.
const SENIOR = ['Class 11', 'Class 12'];
const AU = ['Year 11', 'Year 12'];

/** Each course: its name, its subject's id and the classes that take it. */
export const boards = [
  {
    id: 'cbse', name: 'CBSE', courses: [
      ['CBSE Science: Physics', 'physics', ['Class 9', 'Class 10']], ['CBSE Physics', 'physics', SENIOR],
      ['CBSE Science: Chemistry', 'chemistry', ['Class 9', 'Class 10']], ['CBSE Chemistry', 'chemistry', SENIOR],
      ['CBSE Mathematics', 'maths', ['Class 9', 'Class 10', ...SENIOR]], ['CBSE Applied Mathematics', 'maths', SENIOR],
    ],
  },
  { id: 'icse', name: 'ICSE', courses: [['ICSE Physics', 'physics'], ['ICSE Chemistry', 'chemistry'], ['ICSE Mathematics', 'maths']].map((c) => [...c, ['Class 9', 'Class 10']]) },
  { id: 'isc', name: 'ISC', courses: [['ISC Physics', 'physics'], ['ISC Chemistry', 'chemistry'], ['ISC Mathematics', 'maths'], ['ISC Applied Mathematics', 'maths']].map((c) => [...c, SENIOR]) },
  {
    id: 'gcse', name: 'UK GCSE', courses: [
      ['GCSE Physics', 'physics'], ['GCSE Combined Science: Physics', 'physics'], ['GCSE Chemistry', 'chemistry'],
      ['GCSE Combined Science: Chemistry', 'chemistry'], ['GCSE Mathematics', 'maths'],
    ].map((c) => [...c, ['Year 10', 'Year 11']]),
  },
  { id: 'alevel', name: 'UK A level', courses: [['A level Physics', 'physics'], ['A level Chemistry', 'chemistry'], ['A level Mathematics', 'maths'], ['A level Further Mathematics', 'maths']].map((c) => [...c, ['Year 12', 'Year 13']]) },
  {
    id: 'vce', name: 'VCE', courses: [
      ['VCE Physics', 'physics'], ['VCE Chemistry', 'chemistry'], ['VCE General Mathematics', 'maths'],
      ['VCE Mathematical Methods', 'maths'], ['VCE Specialist Mathematics', 'maths'], ['VCE Foundation Mathematics', 'maths'],
    ].map((c) => [...c, AU]),
  },
  {
    id: 'hsc', name: 'NSW HSC', courses: [
      ['NSW HSC Physics', 'physics'], ['NSW HSC Chemistry', 'chemistry'], ['NSW Mathematics Standard', 'maths'],
      ['NSW Mathematics Advanced', 'maths'], ['NSW Mathematics Extension 1', 'maths'], ['NSW Mathematics Extension 2', 'maths'],
    ].map((c) => [...c, AU]),
  },
];

const all = boards.flatMap((b) => b.courses);
export const subjects = [['physics', 'Physics'], ['chemistry', 'Chemistry'], ['maths', 'Maths']]
  .map(([id, name]) => ({ id, name, courses: all.filter((c) => c[1] === id).map((c) => c[0]) }));
export const OTHER = 'Another course';
export const COURSES = [...all.map((c) => c[0]), OTHER];
export const YEARS = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'Year 10', 'Year 11', 'Year 12', 'Year 13'];
/** The classes that take a course. "Another course" could be any of them. */
export const yearsOf = (course) => all.find((c) => c[0] === course)?.[2] ?? (course === OTHER ? YEARS : []);
/** The subject a course belongs to, or undefined for "Another course". */
export const subjectOf = (course) => subjects.find((s) => s.courses.includes(course));
/** Can this tutor take this course? A course outside the list is for a person to judge. */
export const teaches = (tutor, course) => { const s = subjectOf(course); return !s || !tutor?.subjects || tutor.subjects.includes(s.id); };
