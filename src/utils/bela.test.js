import { initialBela, restoreBela, scoreHand, totalsOf, winnerOf } from './bela';

const hand = (caller, points, a = 0, b = 0, capot = null) => ({ caller, points, calls: { a, b }, capot });

test('prolaz: svatko dobije svoje bodove i zvanja', () => {
  expect(scoreHand(hand('a', 100, 20, 50))).toEqual({ a: 120, b: 112, fell: null });
  expect(scoreHand(hand('a', 82))).toEqual({ a: 82, b: 80, fell: null });
});

test('pad: bez više od pola sve ide drugoj strani', () => {
  expect(scoreHand(hand('a', 81))).toEqual({ a: 0, b: 162, fell: 'a' });
  // 90 iz karata nije dosta kad protivnik zove 50
  expect(scoreHand(hand('a', 90, 0, 50))).toEqual({ a: 0, b: 212, fell: 'a' });
  expect(scoreHand(hand('b', 100, 20, 0))).toEqual({ a: 182, b: 0, fell: 'b' });
  // zvanja mogu i spasiti
  expect(scoreHand(hand('a', 70, 50, 0))).toEqual({ a: 120, b: 92, fell: null });
});

test('štiglja: 252 i sva zvanja, dodatak se može promijeniti', () => {
  expect(scoreHand(hand('a', 162, 20, 50, 'a'))).toEqual({ a: 322, b: 0, fell: null });
  expect(scoreHand(hand('a', 0, 0, 0, 'b'), 100)).toEqual({ a: 0, b: 262, fell: 'a' });
});

test('zbroj i pobjednik', () => {
  expect(totalsOf([hand('a', 100), hand('b', 20)], 90)).toEqual({ a: 120, b: 204 });
  expect(winnerOf({ a: 1000, b: 900 }, 1001)).toBe(null);
  expect(winnerOf({ a: 1001, b: 900 }, 1001)).toBe('a');
  expect(winnerOf({ a: 1010, b: 1030 }, 1001)).toBe('b');
  expect(winnerOf({ a: 1010, b: 1010 }, 1001)).toBe(null);
});

test('pokvaren spremljeni blok ne ruši stranicu', () => {
  expect(restoreBela('nije json')).toBe(initialBela);
  expect(restoreBela(null)).toBe(initialBela);
  const saved = { ...initialBela, target: 701, hands: [hand('a', 100), { caller: 'x' }, hand('a', 999)], games: { a: 2, b: -1 } };
  expect(restoreBela(JSON.stringify(saved))).toEqual({ ...saved, hands: [hand('a', 100)], games: { a: 2, b: 0 } });
});
