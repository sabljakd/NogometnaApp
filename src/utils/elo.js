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

// Učinak: koliki dio golova svoje ekipe igrač zabije ili namjesti, u odnosu na
// prosjek cijele grupe. Sami rezultati ekipe na 30-ak termina ne otkriju tko je
// jak, jer se sastavi stalno miješaju.
const PERFORMANCE_SCALE = 120;
const PERFORMANCE_PRIOR = 5; // uz malo utakmica učinak se drži bliže prosjeku
const RESULT_WEIGHT = 0.3; // koliko nosi rezultat kad su strijelci upisani

const createTracker = () => ({ results: new Map(), counts: new Map(), players: new Map(), played: 0, recorded: 0 });

const addPerformance = (tracker, match, team) => {
  const line = (name) => match.stats?.[name] || {};
  const teamGoals = team.reduce((sum, name) => sum + (Number(line(name).goals) || 0), 0);
  if (teamGoals === 0) return false; // strijelci nisu upisani
  team.forEach((name) => {
    const p = tracker.players.get(name) || { made: 0, expected: 0, matches: 0 };
    p.made += (Number(line(name).goals) || 0) + (Number(line(name).assists) || 0);
    p.expected += teamGoals / team.length;
    p.matches += 1;
    tracker.players.set(name, p);
  });
  return true;
};

const addResult = (tracker, match) => {
  const { results, counts } = tracker;
  const get = (name) => (results.has(name) ? results.get(name) : START_ELO);
  const goalsA = Number(match.scoreA) || 0;
  const goalsB = Number(match.scoreB) || 0;
  const margin = Math.min(Math.abs(goalsA - goalsB), MAX_MARGIN);
  const weight = margin > 1 ? 1 + (margin - 1) * 0.1 : 1;
  const resultA = goalsA > goalsB ? 1 : goalsA < goalsB ? 0 : 0.5;
  const eloA = average(match.teamA.map(get));
  const eloB = average(match.teamB.map(get));
  const deltaA = weight * (resultA - 1 / (1 + 10 ** ((eloB - eloA) / 400)));

  const apply = (team, delta) => {
    team.forEach((name) => {
      const count = counts.get(name) || 0;
      results.set(name, get(name) + (count < NEW_PLAYER_MATCHES ? K_NEW : K) * delta);
      counts.set(name, count + 1);
    });
  };
  apply(match.teamA, deltaA);
  apply(match.teamB, -deltaA);
};

const currentRatings = ({ results, players, played, recorded }) => {
  const all = Array.from(players.values());
  const expected = all.reduce((sum, p) => sum + p.expected, 0);
  const groupAverage = expected > 0 ? all.reduce((sum, p) => sum + p.made, 0) / expected : 0;
  // Bez upisanih strijelaca ostaje samo rezultat, i tada nosi punu težinu.
  const coverage = played > 0 ? recorded / (2 * played) : 0;
  const resultWeight = 1 - (1 - RESULT_WEIGHT) * coverage;

  return new Map(
    Array.from(results, ([name, result]) => {
      const p = players.get(name);
      const performance = p
        ? (PERFORMANCE_SCALE * (p.made / p.expected - groupAverage) * p.matches) / (p.matches + PERFORMANCE_PRIOR)
        : 0;
      return [name, START_ELO + performance + resultWeight * (result - START_ELO)];
    })
  );
};

// Odigrane utakmice s ekipama, od prve prema zadnjoj.
export const playedInOrder = (matches = [], today) =>
  matches
    .filter((m) => isPlayed(m, today) && m.teamA?.length > 0 && m.teamB?.length > 0)
    .sort((a, b) =>
      `${a.date || ''} ${a.time || ''} ${a.location || ''}`.localeCompare(`${b.date || ''} ${b.time || ''} ${b.location || ''}`)
    );

const addMatch = (tracker, match) => {
  addResult(tracker, match);
  tracker.played += 1;
  [match.teamA, match.teamB].forEach((team) => {
    if (addPerformance(tracker, match, team)) tracker.recorded += 1;
  });
};

/**
 * Kretanje ELO-a kroz sezonu: za svaku odigranu utakmicu vrijednost svakog
 * igrača nakon nje, ili null dok još nije igrao.
 */
export const eloHistory = (matches = [], today) => {
  const played = playedInOrder(matches, today);
  const tracker = createTracker();
  const values = new Map();
  played.forEach((match, index) => {
    addMatch(tracker, match);
    currentRatings(tracker).forEach((elo, name) => {
      if (!values.has(name)) values.set(name, Array(index).fill(null));
      values.get(name).push(Math.round(elo));
    });
  });
  return { matches: played, values };
};

/**
 * ELO iz odigranih utakmica: učinak igrača (golovi i asistencije u odnosu na
 * golove ekipe) i, manjim dijelom, rezultat ekipe prema jačini protivnika.
 * Vraća Map ime -> { elo, move }; move je pomak na ljestvici od zadnjeg
 * odigranog termina (+ gore, - dolje, 0 isto mjesto ili nov igrač).
 */
export const calculateElo = (matches = [], names = null, today) => {
  const known = names ? new Set(names) : null;
  const played = playedInOrder(matches, today);
  const lastDate = played.length > 0 ? played[played.length - 1].date || '' : null;

  const tracker = createTracker();
  let before = null;
  played.forEach((match) => {
    if (before === null && (match.date || '') === lastDate) before = currentRatings(tracker);
    addMatch(tracker, match);
  });
  const ratings = currentRatings(tracker);

  // Ljestvica obuhvaća samo igrače koji su još u timu.
  const inTeam = (map) => new Map(Array.from(map).filter(([name]) => !known || known.has(name)));
  const now = positions(inTeam(ratings));
  const then = positions(inTeam(before || new Map()));

  return new Map(
    Array.from(ratings, ([name, elo]) => [
      name,
      {
        elo: Math.round(elo),
        move: then.has(name) && now.has(name) ? then.get(name) - now.get(name) : 0,
      },
    ])
  );
};

/**
 * Dvije ekipe sa što bližim prosjekom ELO-a, s dva najjača igrača u suprotnim ekipama. Među podjednako dobrim podjelama
 * bira nasumično, da ekipe nisu svaki put iste.
 */
export const splitByElo = (players, random = Math.random) => {
  const eloOf = (p) => (Number.isFinite(p.elo) ? p.elo : START_ELO);
  const half = Math.ceil(players.length / 2);
  const tolerance = 5;
  const [first, second] = players.slice().sort((a, b) => eloOf(b) - eloOf(a));
  const splits = [];

  for (let i = 0; i < 4000; i += 1) {
    const list = players.slice();
    for (let j = list.length - 1; j > 0; j -= 1) {
      const k = Math.floor(random() * (j + 1));
      [list[j], list[k]] = [list[k], list[j]];
    }
    const teamA = list.slice(0, half);
    const teamB = list.slice(half);
    if (teamA.includes(first) !== teamA.includes(second)) splits.push({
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
