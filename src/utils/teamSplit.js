// Logika javnog generatora timova: čitanje popisa, podjela i ispis za slanje.

export const MAX_TEAMS = 8;
export const DEFAULT_STRENGTH = 3;

const NUMBERING = /^\s*(?:\d{1,3}\s*[.):-]|[-–•*·])\s*/;
const CHECKMARKS = /(?:✅|✔️|✔|☑️|☑|👍)/g;

// Prima i popis zalijepljen iz grupe: "1. Ivan ✅", "- Marko", "Luka, Ante".
export const parseNames = (text) =>
  text
    .split(/[\r\n,;]+/)
    .map((line) => line.replace(CHECKMARKS, ' ').replace(NUMBERING, '').replace(/\s+/g, ' ').trim())
    .filter((name) => /[^\d\s.):-]/.test(name));

export const nameKey = (name) => name.toLocaleLowerCase('hr');

export const uniqueNames = (names) => {
  const seen = new Set();
  return names.filter((name) => !seen.has(nameKey(name)) && seen.add(nameKey(name)));
};

export const findDuplicates = (names) => {
  const count = new Map();
  names.forEach((name) => count.set(nameKey(name), (count.get(nameKey(name)) || 0) + 1));
  return uniqueNames(names).filter((name) => count.get(nameKey(name)) > 1);
};

export const shuffle = (list, random = Math.random) => {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const splitRandom = (players, teamCount, random = Math.random) => {
  const teams = Array.from({ length: teamCount }, () => []);
  shuffle(players, random).forEach((player, i) => teams[i % teamCount].push(player));
  return teams;
};

const average = (list, value) => list.reduce((sum, item) => sum + value(item), 0) / list.length;
const strength = (player) => player.strength;
const squared = (player) => player.strength ** 2;

export const averageStrength = (team) => average(team, strength);

// Koliko podjela odstupa od ravnoteže. Kvadrati paze da ekipa s dvije zvijezde
// i dva početnika ne prođe kao jednaka ekipi od četiri prosječna igrača.
const imbalance = (team, target) =>
  (average(team, strength) - target.mean) ** 2 + 0.02 * (average(team, squared) - target.square) ** 2;

const improve = (teams, target) => {
  let changed = true;
  while (changed) {
    changed = false;
    for (let a = 0; a < teams.length; a += 1) {
      for (let b = a + 1; b < teams.length; b += 1) {
        for (let i = 0; i < teams[a].length; i += 1) {
          for (let j = 0; j < teams[b].length; j += 1) {
            if (teams[a][i].strength !== teams[b][j].strength) {
              const before = imbalance(teams[a], target) + imbalance(teams[b], target);
              const swap = () => {
                [teams[a][i], teams[b][j]] = [teams[b][j], teams[a][i]];
              };
              swap();
              if (imbalance(teams[a], target) + imbalance(teams[b], target) < before - 1e-9) changed = true;
              else swap();
            }
          }
        }
      }
    }
  }
  return teams;
};

/**
 * Podjednako jake ekipe: krene od nasumične podjele i mijenja igrače dok ima
 * napretka. Ponovi više puta i nasumično odabere jednu od najboljih, pa svako
 * miješanje daje drugačije, a jednako poštene ekipe.
 */
export const splitByStrength = (players, teamCount, random = Math.random) => {
  const target = { mean: average(players, strength), square: average(players, squared) };
  const attempts = players.length > 40 ? 4 : 30;
  const options = Array.from({ length: attempts }, () => {
    const teams = improve(splitRandom(players, teamCount, random), target);
    return { teams, cost: teams.reduce((sum, team) => sum + imbalance(team, target), 0) };
  });
  const best = Math.min(...options.map((option) => option.cost));
  const good = options.filter((option) => option.cost <= best + 1e-9);
  return shuffle(good[Math.floor(random() * good.length)].teams.map((team) => shuffle(team, random)), random)
    .sort((a, b) => b.length - a.length);
};

export const swapPlayers = (teams, from, to) => {
  const next = teams.map((team) => team.slice());
  [next[from.team][from.index], next[to.team][to.index]] = [next[to.team][to.index], next[from.team][from.index]];
  return next;
};

export const movePlayer = (teams, from, toTeam) => {
  const next = teams.map((team) => team.slice());
  const [player] = next[from.team].splice(from.index, 1);
  next[toTeam].push(player);
  return next;
};

export const formatTeams = (teams, teamNames, footer = '', bold = '') =>
  teams
    .map((team, i) => `${bold}${teamNames[i]}${bold}\n${team.map((player) => player.name).join('\n')}`)
    .concat(footer || [])
    .join('\n\n');
