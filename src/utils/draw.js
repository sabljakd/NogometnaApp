// Logika ždrijeba: raspored se izvuče odjednom, a stranica ga otkriva
// kuglicu po kuglicu.
import { shuffle } from './teamSplit';

export const MAX_ENTRIES = 64;
export const MAX_GROUPS = 12;

const LETTERS = 'ABCDEFGHIJKL';
export const groupLetter = (index) => LETTERS[index];

// Math.random nije predvidljiv ljudima, ali pošten ždrijeb zaslužuje
// generator kojem se ništa ne može prigovoriti.
export const fairRandom = () => {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    return window.crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  }
  return Math.random();
};

/** Šeširi redom s popisa: prvih `groupCount` imena je prvi šešir. */
export const potsOf = (names, groupCount) => {
  const pots = [];
  for (let i = 0; i < names.length; i += groupCount) pots.push(names.slice(i, i + groupCount));
  return pots;
};

/**
 * Redoslijed izvlačenja: [{ name, box, pot }].
 * Grupe se pune redom A, B, C..., pa se veličine razlikuju najviše za jedan.
 * Sa šeširima svaka grupa dobije najviše jedno ime iz svakog šešira; kad
 * zadnji šešir nije pun, izvuče se i koje grupe ostaju bez njega.
 */
export const drawGroups = (names, groupCount, usePots = false, random = fairRandom) => {
  if (!usePots) return shuffle(names, random).map((name, i) => ({ name, box: i % groupCount, pot: null }));
  const boxes = Array.from({ length: groupCount }, (_, i) => i);
  return potsOf(names, groupCount).flatMap((pot, p) => {
    const targets = pot.length < groupCount
      ? shuffle(boxes, random).slice(0, pot.length).sort((a, b) => a - b)
      : boxes;
    return shuffle(pot, random).map((name, i) => ({ name, box: targets[i], pot: p }));
  });
};

/** Parovi; kod neparnog broja zadnji izvučeni je slobodan. */
export const drawPairs = (names, random = fairRandom) =>
  shuffle(names, random).map((name, i) => ({ name, box: Math.floor(i / 2), pot: null }));

/** Što je dosad izvučeno, po grupama ili parovima. */
export const boxesAfter = (steps, shown, boxCount) => {
  const boxes = Array.from({ length: boxCount }, () => []);
  steps.slice(0, shown).forEach(({ name, box }) => boxes[box].push(name));
  return boxes;
};

export const formatDraw = (boxes, { pairs, title, group, free, footer }, bold = '') => {
  const body = pairs
    ? boxes.map(([a, b], i) => `${i + 1}. ${b === undefined ? `${a} (${free})` : `${a} - ${b}`}`).join('\n')
    : boxes.map((names, i) => `${bold}${group} ${groupLetter(i)}${bold}\n${names.join('\n')}`).join('\n\n');
  return `${bold}${title}${bold}\n\n${body}\n\n${footer}`;
};
