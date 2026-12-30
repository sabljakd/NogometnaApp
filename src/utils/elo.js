import { toDateString } from './schedule';

export const START_ELO = 1000;
const K = 20;
const K_NEW = 32; // novi igrači brže dođu na svoje mjesto
const NEW_PLAYER_MATCHES = 5;
const MAX_MARGIN = 6;

const isSet = (value) => value !== undefined && value !== null && value !== '';

// Utakmica se broji tek kad je termin prošao i rezultat je upisan. Ekipe
// složene unaprijed, za budući termin, ne smiju ući u tablicu kao 0:0.
export const isPlayed = (match, today = toDateString(new Date())) =>
  Boolean(match) &&
  (!match.date || match.date <= today) &&
  isSet(match.scoreA) &&
  isSet(match.scoreB);

const average = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;

// Pozicije 1, 2, 2, 4... prema zaokruženom ELO-u.
const positions = (ratings) => {
  const entries = Array.from(ratings, ([name, elo]) => [name, Math.round(elo)]);
  return new Map(entries.map(([name, elo]) => [name, 1 + entries.filter((e) => e[1] > elo).length]));
};

/**
 * ELO iz odigranih utakmica, redom po datumu. Svi u ekipi imaju isti očekivani
 * ishod (prosjek ekipe protiv prosjeka protivnika), a golovi pojedinca se ne broje.
 * Vraća Map ime -> { elo, change, move }:
 *   change - promjena ELO-a na zadnjem odigranom terminu
 *   move   - pomak na ljestvici od tada (+ gore, - dolje, 0 isto ili nov igrač)
 */
export const calculateElo = (matches = [], names = null, today) => {
  const known = names ? new Set(names) : null;
  const played = matches
    .filter((m) => isPlayed(m, today) && m.teamA?.length > 0 && m.teamB?.length > 0)
    .sort((a, b) => `${a.date || ''} ${a.time || ''}`.localeCompare(`${b.date || ''} ${b.time || ''}`));

  const ratings = new Map();
  const counts = new Map();
  const lastDate = played.length > 0 ? played[played.length - 1].date || '' : null;
  let before = null;

  const get = (name) => (ratings.has(name) ? ratings.get(name) : START_ELO);

  played.forEach((match) => {
    if (before === null && (match.date || '') === lastDate) before = new Map(ratings);

    const goalsA = Number(match.scoreA) || 0;
    const goalsB = Number(match.scoreB) || 0;
    const margin = Math.min(Math.abs(goalsA - goalsB), MAX_MARGIN);
    const weight = margin > 1 ? 1 + (margin - 1) * 0.1 : 1;
    const resultA = goalsA > goalsB ? 1 : goalsA < goalsB ? 0 : 0.5;
    const eloA = average(match.teamA.map(get));
    const eloB = average(match.teamB.map(get));
    const expectedA = 1 / (1 + 10 ** ((eloB - eloA) / 400));
    const deltaA = weight * (resultA - expectedA);

    const apply = (team, delta) => {
      team.forEach((name) => {
        const count = counts.get(name) || 0;
        ratings.set(name, get(name) + (count < NEW_PLAYER_MATCHES ? K_NEW : K) * delta);
        counts.set(name, count + 1);
      });
    };
    apply(match.teamA, deltaA);
    apply(match.teamB, -deltaA);
  });

  // Ljestvica obuhvaća samo igrače koji su još u timu.
  const inTeam = (map) => new Map(Array.from(map).filter(([name]) => !known || known.has(name)));
  const now = positions(inTeam(ratings));
  const then = positions(inTeam(before || new Map()));

  return new Map(
    Array.from(ratings, ([name, elo]) => [
      name,
      {
        elo: Math.round(elo),
        change: before && before.has(name) ? Math.round(elo) - Math.round(before.get(name)) : Math.round(elo) - START_ELO,
        move: then.has(name) && now.has(name) ? then.get(name) - now.get(name) : 0,
      },
    ])
  );
};

/**
 * Dvije ekipe sa što bližim prosjekom ELO-a. Među podjednako dobrim podjelama
 * bira nasumično, da ekipe nisu svaki put iste.
 */
export const splitByElo = (players, random = Math.random) => {
  const eloOf = (p) => (Number.isFinite(p.elo) ? p.elo : START_ELO);
  const half = Math.ceil(players.length / 2);
  const tolerance = 5;
  const splits = [];

  for (let i = 0; i < 4000; i += 1) {
    const list = players.slice();
    for (let j = list.length - 1; j > 0; j -= 1) {
      const k = Math.floor(random() * (j + 1));
      [list[j], list[k]] = [list[k], list[j]];
    }
    const teamA = list.slice(0, half);
    const teamB = list.slice(half);
    splits.push({
      teamA,
      teamB,
      difference: Math.abs(average(teamA.map(eloOf)) - average(teamB.map(eloOf))),
    });
  }
  const best = splits.reduce((min, split) => Math.min(min, split.difference), Infinity);
  const options = splits.filter((split) => split.difference <= best + tolerance);
  const { teamA, teamB } = options[Math.floor(random() * options.length)];
  const byElo = (a, b) => eloOf(b) - eloOf(a);
  return { teamA: teamA.sort(byElo), teamB: teamB.sort(byElo) };
};

export const averageElo = (players) =>
  Math.round(average(players.map((p) => (Number.isFinite(p.elo) ? p.elo : START_ELO))));
