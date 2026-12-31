import { eloHistory, calculateElo } from './elo';
import {
  findBySlug, groupByMonth, leaderOf, longDate, playerMatches, playerSlug, rankByElo, shortDate, splitSchedule,
} from './season';

const today = '2026-12-31';
const game = (date, scoreA, scoreB, teamA = ['Ivan'], teamB = ['Šime'], extra = {}) => ({ date, time: '19:00', scoreA, scoreB, teamA, teamB, ...extra });

test('datumi', () => {
  expect(shortDate('2026-12-15')).toBe('15. 12.');
  expect(longDate('2026-12-15')).toMatch(/15\. 12\.$/);
  expect(shortDate(undefined)).toBe('–');
});

test('nadolazeći termini su odvojeni, najbliži prvi', () => {
  const matches = [game('2027-01-12'), game('2026-12-15', 5, 8), game('2027-01-05', 0, 0), game('2026-12-22'), game('2026-12-31')];
  const { upcoming, past } = splitSchedule(matches, today);
  expect(upcoming.map((m) => m.date)).toEqual(['2026-12-31', '2027-01-05', '2027-01-12']);
  expect(past.map((m) => m.date)).toEqual(['2026-12-22', '2026-12-15']);
});

test('današnja utakmica s rezultatom je odigrana', () => {
  expect(splitSchedule([game(today, 3, 2)], today).past).toHaveLength(1);
});

test('grupira po mjesecima, godinu piše samo kad treba', () => {
  const one = groupByMonth([game('2026-12-15', 1, 0), game('2026-12-08', 1, 0), game('2026-11-03', 1, 0)]);
  expect(one.map((g) => g.matches.length)).toEqual([2, 1]);
  expect(one[0].title).not.toMatch(/2026/);
  expect(groupByMonth([game('2027-01-05', 1, 0), game('2026-12-15', 1, 0)])[0].title).toMatch(/2027/);
});

test('adresa igrača', () => {
  expect(playerSlug('Karlo Tušek')).toBe('karlo-tusek');
  expect(playerSlug('Đuro Šarić-Čop')).toBe('duro-saric-cop');
  expect(findBySlug(['Noel', 'Noel Radolović'], 'noel-radolovic')).toBe('Noel Radolović');
  expect(findBySlug(['Иван'], playerSlug('Иван'))).toBe('Иван');
  expect(findBySlug(['Ivan'], 'nitko')).toBe(null);
});

test('najbolji i podijeljeno prvo mjesto', () => {
  const players = [{ name: 'A', goals: 3 }, { name: 'B', goals: 3 }, { name: 'C', goals: 1 }];
  expect(leaderOf(players, 'goals')).toEqual({ value: 3, names: ['A', 'B'] });
  expect(leaderOf(players, 'assists')).toBe(null);
});

test('utakmice igrača iz njegova kuta', () => {
  const list = playerMatches('Šime', [
    game('2026-12-01', 2, 5, ['Ivan'], ['Šime'], { stats: { Šime: { goals: 4, assists: 1 } } }),
    game('2026-12-08', 3, 3), game('2027-01-05', 0, 0),
  ], today);
  expect(list.map((m) => m.result)).toEqual(['draw', 'win']);
  expect(list[1]).toMatchObject({ own: 5, other: 2, goals: 4, assists: 1 });
});

test('povijest ELO-a završava na vrijednosti iz tablice', () => {
  const matches = [game('2026-12-01', 2, 5), game('2026-12-08', 6, 1, ['Ivan', 'Ana'], ['Šime', 'Leo']), game('2026-12-15', 4, 4, ['Ana'], ['Leo'])];
  const history = eloHistory(matches, today);
  const table = calculateElo(matches, null, today);
  expect(history.matches).toHaveLength(3);
  expect(history.values.get('Ana')[0]).toBe(null);
  table.forEach(({ elo }, name) => {
    expect(history.values.get(name)).toHaveLength(3);
    expect(history.values.get(name)[2]).toBe(elo);
  });
});

test('tko nije igrao je na dnu', () => {
  expect(rankByElo([{ name: 'N', elo: 1000, matchesPlayed: 0 }, { name: 'S', elo: 900, matchesPlayed: 2 }]).map((p) => p.name)).toEqual(['S', 'N']);
});
