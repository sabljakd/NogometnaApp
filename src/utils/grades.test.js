import { average, closest, initialGrades, neededFor, raiseFor, restoreGrades, success, weighted } from './grades';

test('prosjek i ocjena koja mu je najbliža', () => {
  expect(average([])).toBe(null);
  expect(average([5, 4, 4])).toBe(4.33);
  expect(closest(3.5)).toBe(4);
  expect(closest(3.49)).toBe(3);
});

test('koliko ocjena još treba', () => {
  expect(neededFor([4, 4], 5, 5)).toBe(2); // 4,50
  expect(neededFor([3], 4, 4)).toBe(1); // 3,50
  expect(neededFor([1, 1], 5, 5)).toBe(14); // 72 / 16
  expect(neededFor([4], 4, 5)).toBe(null);
});

test('opći uspjeh: granice i negativna ocjena', () => {
  expect(success([5, 4])).toBe(5);
  expect(success([5, 4, 4])).toBe(4);
  expect(success([2, 2, 3])).toBe(2);
  expect(success([5, 5, 1])).toBe(null);
  expect(raiseFor([4, 4, 4, 4], 5)).toBe(2);
});

test('fakultet: ECTS bodovi kao težina', () => {
  expect(weighted([{ ects: 7, grade: 4 }, { ects: 8, grade: 2 }, { ects: 5, grade: 5 }, { ects: 5, grade: 5 }, { ects: 5, grade: 3 }, { ects: 6, grade: 0 }]))
    .toEqual({ ects: 30, count: 5, weighted: 3.63, plain: 3.8 });
  expect(weighted([{ ects: 0, grade: 5 }])).toBe(null);
});

test('pokvaren zapis ne ruši stranicu', () => {
  expect(restoreGrades('x')).toBe(initialGrades);
  expect(restoreGrades(JSON.stringify({ mode: 'y', subject: [5, 9, '4'], year: null, courses: [null, { ects: 'x', grade: 7 }] })))
    .toEqual({ mode: 'subject', subject: [5], year: [], courses: [{ name: '', ects: 0, grade: 0 }] });
});
