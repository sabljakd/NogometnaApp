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

describe('splitByElo', () => {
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
