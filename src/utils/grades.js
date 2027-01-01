// Prosjek ocjena. Prosjek se uvijek zaokružuje na dvije decimale, kao u školi.
export const GRADES = [1, 2, 3, 4, 5];
const round2 = (sum, count) => Math.round((sum * 100) / count) / 100;
const sumOf = (list) => list.reduce((sum, value) => sum + value, 0);

export const average = (grades) => (grades.length ? round2(sumOf(grades), grades.length) : null);

/** 3,50 je 4, a 3,49 je 3. */
export const closest = (value) => Math.floor(value + 0.5);

/** Koliko još ocjena `grade` treba da prosjek dosegne `target` (npr. 4,50 za 5). */
export const neededFor = (grades, grade, target) => {
  const sum = sumOf(grades);
  for (let n = 1; n <= 50; n += 1) {
    if (round2(sum + grade * n, grades.length + n) >= target - 0.5) return n;
  }
  return null;
};

/** Opći uspjeh: 5, 4, 3, 2 ili null dok neka ocjena nije prolazna. */
export const success = (grades) => (grades.length === 0 || grades.includes(1) ? null : closest(average(grades)));

/** Za koliko treba podići zbroj istih predmeta za sljedeći uspjeh. */
export const raiseFor = (grades, target) => {
  const sum = sumOf(grades);
  for (let n = 1; n <= grades.length * 4; n += 1) {
    if (round2(sum + n, grades.length) >= target - 0.5) return n;
  }
  return null;
};

/** Kolegiji: { ects, grade }. Nepotpuni redovi se preskaču. */
export const weighted = (courses) => {
  const full = courses.filter(({ ects, grade }) => ects > 0 && grade >= 2);
  if (!full.length) return null;
  const ects = sumOf(full.map((course) => course.ects));
  return {
    ects,
    count: full.length,
    weighted: round2(sumOf(full.map((course) => course.ects * course.grade)), ects),
    plain: average(full.map((course) => course.grade)),
  };
};

const EMPTY_COURSE = { name: '', ects: 0, grade: 0 };
export const initialGrades = { mode: 'subject', subject: [], year: [], courses: [EMPTY_COURSE, EMPTY_COURSE, EMPTY_COURSE] };
export const MODES = ['subject', 'year', 'college'];

const readList = (list) => (Array.isArray(list) ? list.filter((grade) => GRADES.includes(grade)).slice(0, 60) : []);

export const restoreGrades = (raw) => {
  try {
    const saved = JSON.parse(raw);
    if (!saved) return initialGrades;
    const courses = (Array.isArray(saved.courses) ? saved.courses : []).filter(Boolean).slice(0, 80).map((course) => ({
      name: typeof course.name === 'string' ? course.name.slice(0, 60) : '',
      ects: course.ects > 0 && course.ects <= 60 ? Number(course.ects) : 0,
      grade: [2, 3, 4, 5].includes(course.grade) ? course.grade : 0,
    }));
    return {
      mode: MODES.includes(saved.mode) ? saved.mode : 'subject',
      subject: readList(saved.subject),
      year: readList(saved.year),
      courses: courses.length ? courses : initialGrades.courses,
    };
  } catch (e) {
    return initialGrades;
  }
};
