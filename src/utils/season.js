// Prikaz sezone iz utakmica: datumi, grupiranje, najbolji i adrese igrača.
import { isPlayed } from './elo';
import { toDateString } from './schedule';

const toDate = (date) => {
  const [y, m, d] = (date || '').split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const locale = (language) => (language === 'en' ? 'en-GB' : 'hr-HR');

export const shortDate = (date, language = 'hr') => {
  const value = toDate(date);
  if (!value) return date || '–';
  return language === 'en'
    ? value.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    : `${value.getDate()}. ${value.getMonth() + 1}.`;
};

export const longDate = (date, language = 'hr') => {
  const value = toDate(date);
  if (!value) return date || '–';
  return `${value.toLocaleDateString(locale(language), { weekday: 'long' })}, ${shortDate(date, language)}`;
};

export const newestFirst = (matches) =>
  matches.slice().sort((a, b) =>
    `${b.date || ''} ${b.time || ''} ${b.location || ''}`.localeCompare(`${a.date || ''} ${a.time || ''} ${a.location || ''}`)
  );

// Budući termini (najbliži prvi) i sve ostalo (najnovije prvo).
export const splitSchedule = (matches = [], today = toDateString(new Date())) => {
  const isAhead = (m) => m.date && m.date >= today && !isPlayed(m, today);
  const sorted = newestFirst(matches);
  return { upcoming: sorted.filter(isAhead).reverse(), past: sorted.filter((m) => !isAhead(m)) };
};

// Mjeseci sezone; godina se piše samo kad ih ima više.
export const groupByMonth = (matches, language = 'hr') => {
  const years = new Set(matches.map((m) => (m.date || '').slice(0, 4)));
  const groups = [];
  matches.forEach((match) => {
    const key = (match.date || '').slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.matches.push(match);
      return;
    }
    const value = toDate(`${key}-01`);
    const month = value ? capital(value.toLocaleDateString(locale(language), { month: 'long' })) : '–';
    groups.push({ key, title: years.size > 1 && value ? `${month} ${key.slice(0, 4)}` : month, matches: [match] });
  });
  return groups;
};

export const totalGoals = (matches) =>
  matches.reduce((sum, m) => sum + (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0), 0);

// Najbolji po nekom polju, s podijeljenim prvim mjestom; null dok nitko nema ništa.
export const leaderOf = (players, key) => {
  const best = Math.max(0, ...players.map((p) => Number(p[key]) || 0));
  if (best <= 0) return null;
  return { value: best, names: players.filter((p) => Number(p[key]) === best).map((p) => p.name) };
};

// Poredak kao u tablici: po ELO-u, a tko nije igrao ide na dno.
export const rankByElo = (players) =>
  players.slice().sort((a, b) => {
    const played = Number(b.matchesPlayed > 0) - Number(a.matchesPlayed > 0);
    return played || (b.elo || 0) - (a.elo || 0);
  });

export const playerSlug = (name) =>
  (name || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || (name || '').trim();

export const findBySlug = (names, slug) => names.find((name) => playerSlug(name) === slug) || null;

// Utakmice jednog igrača iz njegova kuta: njegovi golovi prvi, ishod i učinak.
export const playerMatches = (name, matches, today) =>
  newestFirst(matches.filter((m) => isPlayed(m, today)))
    .filter((m) => m.teamA?.includes(name) || m.teamB?.includes(name))
    .map((match) => {
      const inA = match.teamA?.includes(name);
      const own = Number(inA ? match.scoreA : match.scoreB) || 0;
      const other = Number(inA ? match.scoreB : match.scoreA) || 0;
      return {
        match,
        own,
        other,
        result: own > other ? 'win' : own < other ? 'loss' : 'draw',
        goals: Number(match.stats?.[name]?.goals) || 0,
        assists: Number(match.stats?.[name]?.assists) || 0,
      };
    });
