import { averageElo, calculateElo, isPlayed, splitByElo } from './elo';
import { calculateRosterStats } from './roster';

const today = '2026-12-31';
const game = (date, teamA, teamB, scoreA, scoreB) => ({ date, time: '20:00', teamA, teamB, scoreA, scoreB });

describe('isPlayed', () => {
  test('budući termin sa spremljenih 0:0 se ne broji', () => {
    expect(isPlayed(game('2027-01-06', ['A'], ['B'], 0, 0), today)).toBe(false);
  });
  test('prošli termin bez upisanog rezultata se ne broji', () => {
    expect(isPlayed(game('2026-12-23', ['A'], ['B']), today)).toBe(false);
  });
  test('prošlih 0:0 je pravi remi', () => {
    expect(isPlayed(game('2026-12-23', ['A'], ['B'], 0, 0), today)).toBe(true);
  });
});

describe('calculateElo', () => {
  test('izjednačene ekipe: pobjednik dobije koliko gubitnik izgubi', () => {
    const elo = calculateElo([game('2026-12-01', ['A', 'B'], ['C', 'D'], 3, 2)], null, today);
    expect(elo.get('A').elo).toBe(1016);
    expect(elo.get('B').elo).toBe(1016);
    expect(elo.get('C').elo).toBe(984);
  });
  test('remi izjednačenih ne mijenja ništa', () => {
    const elo = calculateElo([game('2026-12-01', ['A'], ['B'], 2, 2)], null, today);
    expect(elo.get('A').elo).toBe(1000);
  });
  test('veća razlika nosi više, ali do granice', () => {
    const win = (a) => calculateElo([game('2026-12-01', ['A'], ['B'], a, 0)], null, today).get('A').elo;
    expect(win(3)).toBeGreaterThan(win(1));
    expect(win(20)).toBe(win(6));
  });
  test('favorit za pobjedu dobije manje nego što izgubi za poraz', () => {
    const wins = ['01', '02', '03', '04', '05', '06'].map((d) => game(`2026-11-${d}`, ['A'], ['B'], 1, 0));
    const base = calculateElo(wins, null, today).get('A').elo;
    const up = calculateElo([...wins, game('2026-12-01', ['A'], ['B'], 1, 0)], null, today).get('A').elo - base;
    const down = base - calculateElo([...wins, game('2026-12-01', ['A'], ['B'], 0, 1)], null, today).get('A').elo;
    expect(up).toBeGreaterThan(0);
    expect(down).toBeGreaterThan(up);
  });
  test('redoslijed upisa nije važan, računa se po datumu', () => {
    const list = [game('2026-11-01', ['A'], ['B'], 1, 0), game('2026-11-08', ['A', 'C'], ['B', 'D'], 0, 4)];
    expect(calculateElo(list, null, today)).toEqual(calculateElo(list.slice().reverse(), null, today));
  });
  test('pomak na ljestvici nakon zadnjeg termina', () => {
    const elo = calculateElo([
      game('2026-12-01', ['A', 'B'], ['C', 'D'], 1, 0),
      game('2026-12-08', ['C', 'D'], ['A', 'B'], 6, 0),
    ], null, today);
    expect(elo.get('C').move).toBeGreaterThan(0);
    expect(elo.get('A').move).toBeLessThan(0);
  });
  test('prvi termin: nitko se nije ni popeo ni pao', () => {
    const elo = calculateElo([game('2026-12-01', ['A'], ['B'], 1, 0)], null, today);
    expect(elo.get('A').move).toBe(0);
    expect(elo.get('B').move).toBe(0);
  });
});

describe('učinak igrača', () => {
  const stats = { Zvijezda: { goals: 4, assists: 2 }, Drugi: { goals: 1, assists: 0 }, C: { goals: 3, assists: 1 }, D: { goals: 3, assists: 1 } };
  const list = ['03', '10', '17'].map((d) => ({ ...game(`2026-11-${d}`, ['Zvijezda', 'Drugi'], ['C', 'D'], 5, 6), stats }));
  test('tko nosi ekipu ima viši ELO iako ekipa gubi', () => {
    const elo = calculateElo(list, null, today);
    expect(elo.get('Zvijezda').elo).toBeGreaterThan(elo.get('C').elo);
    expect(elo.get('C').elo).toBeGreaterThan(elo.get('Drugi').elo);
  });
  test('uz isti učinak bolji je onaj tko pobjeđuje', () => {
    const even = { A: { goals: 2 }, B: { goals: 2 }, C: { goals: 2 }, D: { goals: 2 } };
    const elo = calculateElo([{ ...game('2026-11-03', ['A', 'B'], ['C', 'D'], 5, 4), stats: even }], null, today);
    expect(elo.get('A').elo).toBeGreaterThan(elo.get('C').elo);
  });
  test('više utakmica s istim učinkom daje veći odmak od prosjeka', () => {
    const once = calculateElo(list.slice(0, 1), null, today).get('Zvijezda').elo;
    expect(calculateElo(list, null, today).get('Zvijezda').elo).toBeGreaterThan(once);
  });
});

describe('splitByElo', () => {
  test('dva najjača igrača nikad nisu zajedno', () => {
    for (let i = 0; i < 20; i += 1) {
      const { teamA } = splitByElo(players);
      expect(teamA.some((p) => p.key === 0)).toBe(!teamA.some((p) => p.key === 1));
    }
  });
  const players = [1200, 1150, 1100, 1050, 1000, 1000, 950, 900, 850, 800].map((elo, i) => ({ key: i, elo }));
  test('podjednake ekipe, svaki igrač točno jednom', () => {
    const { teamA, teamB } = splitByElo(players);
    expect(teamA).toHaveLength(5);
    expect(teamB).toHaveLength(5);
    expect(new Set([...teamA, ...teamB].map((p) => p.key)).size).toBe(10);
    expect(Math.abs(averageElo(teamA) - averageElo(teamB))).toBeLessThanOrEqual(15);
  });
  test('neparan broj i samo dvoje igrača', () => {
    expect(splitByElo(players.slice(0, 7)).teamA).toHaveLength(4);
    expect(splitByElo(players.slice(0, 2)).teamB).toHaveLength(1);
  });
});

describe('tablica', () => {
  test('budući termin ne daje remi ni odigranu utakmicu', () => {
    const stats = calculateRosterStats([{ name: 'A' }, { name: 'X' }], [
      game('2020-01-01', ['A'], ['B'], 1, 0),
      game('2999-01-01', ['A', 'X'], ['B'], 0, 0),
    ]);
    expect(stats[0]).toMatchObject({ matchesPlayed: 1, wins: 1, draws: 0 });
    expect(stats[1]).toMatchObject({ matchesPlayed: 0, draws: 0, elo: 1000 });
  });
});
