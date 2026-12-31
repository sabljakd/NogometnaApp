import {
  averageStrength, findDuplicates, formatTeams, movePlayer, parseNames, splitByStrength, splitRandom, swapPlayers, uniqueNames,
} from './teamSplit';

const people = (strengths) => strengths.map((strength, id) => ({ id, name: `Igrač ${id}`, strength }));
const ids = (teams) => teams.flat().map((p) => p.id).sort((a, b) => a - b);

test('čita popis kako ga ljudi šalju u grupu', () => {
  expect(parseNames('1. Ivan ✅\n2) Marko\n- Luka  Horvat\n\n• Ante; Josip, Mate\n10.\n')).toEqual([
    'Ivan', 'Marko', 'Luka Horvat', 'Ante', 'Josip', 'Mate',
  ]);
  expect(parseNames('Ana-Marija\nIvan 2')).toEqual(['Ana-Marija', 'Ivan 2']);
});

test('nalazi i miče ponovljena imena', () => {
  expect(findDuplicates(['Ivan', 'Luka', 'ivan', 'Šime', 'ŠIME'])).toEqual(['Ivan', 'Šime']);
  expect(uniqueNames(['Ivan', 'Luka', 'ivan'])).toEqual(['Ivan', 'Luka']);
});

test.each([[2, 11], [3, 10], [8, 30]])('%i timova od %i igrača: svi su raspoređeni, razlika najviše jedan', (count, n) => {
  const players = people(Array.from({ length: n }, (_, i) => 1 + (i % 5)));
  [splitRandom, splitByStrength].forEach((split) => {
    const teams = split(players, count);
    const sizes = teams.map((t) => t.length);
    expect(ids(teams)).toEqual(players.map((p) => p.id));
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  });
});

test('po jačini daje izjednačene ekipe i razdvaja najjače', () => {
  const players = people([5, 5, 4, 4, 3, 3, 2, 2, 1, 1]);
  for (let i = 0; i < 30; i += 1) {
    const [a, b] = splitByStrength(players, 2);
    expect(Math.abs(averageStrength(a) - averageStrength(b))).toBeLessThan(0.41);
    expect(a.filter((p) => p.strength === 5)).toHaveLength(1);
  }
});

test('ponovno miješanje po jačini daje i drugačije ekipe', () => {
  const players = people([5, 5, 4, 4, 3, 3, 3, 3, 2, 2]);
  const seen = new Set(Array.from({ length: 30 }, () => ids([splitByStrength(players, 2).find((t) => t.some((p) => p.id === 0))]).join()));
  expect(seen.size).toBeGreaterThan(3);
});

test('100 igrača podijeli brzo', () => {
  const start = Date.now();
  splitByStrength(people(Array.from({ length: 100 }, (_, i) => 1 + ((i * 7) % 5))), 8);
  expect(Date.now() - start).toBeLessThan(1500);
});

test('zamjena, prebacivanje i ispis', () => {
  const [a, b, c] = people([3, 3, 3]);
  expect(swapPlayers([[a, b], [c]], { team: 0, index: 0 }, { team: 1, index: 0 })).toEqual([[c, b], [a]]);
  expect(movePlayer([[a, b], [c]], { team: 0, index: 1 }, 1)).toEqual([[a], [c, b]]);
  expect(formatTeams([[a], [c]], ['Crveni', 'Bijeli'], 'kraj', '*')).toBe('*Crveni*\nIgrač 0\n\n*Bijeli*\nIgrač 2\n\nkraj');
});
