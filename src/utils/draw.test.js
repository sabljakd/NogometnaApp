import { boxesAfter, drawGroups, drawPairs, fairRandom, formatDraw, groupLetter, MAX_GROUPS, potsOf } from './draw';

const names = (n) => Array.from({ length: n }, (_, i) => `E${i + 1}`);

test('svatko je izvučen točno jednom, grupe su podjednake', () => {
  for (let n = 4; n <= 20; n += 1) {
    const steps = drawGroups(names(n), 4);
    expect(steps.map((s) => s.name).sort()).toEqual(names(n).sort());
    const sizes = boxesAfter(steps, n, 4).map((b) => b.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  }
});

test('šeširi: iz svakog najviše jedan u grupi, i kad zadnji nije pun', () => {
  for (let run = 0; run < 200; run += 1) {
    const list = names(14);
    const steps = drawGroups(list, 4, true);
    const pots = potsOf(list, 4);
    boxesAfter(steps, 14, 4).forEach((box) => pots.forEach((pot) => {
      expect(box.filter((name) => pot.includes(name)).length).toBeLessThanOrEqual(1);
    }));
    expect(steps.slice(0, 4).every((s) => s.pot === 0)).toBe(true);
  }
});

test('ždrijeb je pošten: svaka ekipa podjednako često u svakoj grupi', () => {
  const count = [0, 0, 0, 0];
  for (let run = 0; run < 8000; run += 1) count[drawGroups(names(10), 4).find((s) => s.name === 'E1').box] += 1;
  // 10 ekipa u 4 grupe: A i B imaju 3 mjesta, C i D dva.
  [0.3, 0.3, 0.2, 0.2].forEach((share, i) => expect(Math.abs(count[i] / 8000 - share)).toBeLessThan(0.03));
});

test('parovi, slobodan i tekst za slanje', () => {
  const steps = drawPairs(names(5));
  const boxes = boxesAfter(steps, 5, 3);
  expect(boxes.map((b) => b.length)).toEqual([2, 2, 1]);
  const labels = { pairs: true, title: 'Ždrijeb', group: 'Grupa', free: 'slobodan', footer: 'x' };
  expect(formatDraw([['A', 'B'], ['C']], labels)).toBe('Ždrijeb\n\n1. A - B\n2. C (slobodan)\n\nx');
  expect(formatDraw([['A'], ['B']], { ...labels, pairs: false }, '*')).toBe('*Ždrijeb*\n\n*Grupa A*\nA\n\n*Grupa B*\nB\n\nx');
  expect(groupLetter(MAX_GROUPS - 1)).toBe('L');
  expect(fairRandom()).toBeLessThan(1);
});
