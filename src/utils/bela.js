// Bodovanje bele za dvije strane. Dijeljenja se pamte onako kako su upisana,
// a bodovi se uvijek računaju iz njih, pa ispravak ne može pokvariti zbroj.
export const CARD_POINTS = 162; // sve karte + zadnji štih
export const TARGETS = [1001, 701, 501];
export const CAPOT_BONUSES = [90, 100];
export const CALLS = [20, 50, 100, 150, 200];
const SIDES = ['a', 'b'];
export const otherSide = (side) => (side === 'a' ? 'b' : 'a');

/**
 * hand: { caller, points (bodovi iz karata strane a), calls: { a, b }, capot: 'a' | 'b' | null }
 * Tko je zvao adut mora imati više od pola svih bodova, sa zvanjima. Inače sve
 * ide drugoj strani. Kod štiglje sve i dodatak dobiva strana s osam štihova.
 */
export const scoreHand = (hand, capotBonus = 90) => {
  const calls = hand.calls.a + hand.calls.b;
  const total = CARD_POINTS + calls;
  const all = (side, bonus) => ({ a: side === 'a' ? total + bonus : 0, b: side === 'b' ? total + bonus : 0 });
  if (hand.capot) {
    return { ...all(hand.capot, capotBonus), fell: hand.caller === hand.capot ? null : hand.caller };
  }
  const own = { a: hand.points + hand.calls.a, b: CARD_POINTS - hand.points + hand.calls.b };
  if (own[hand.caller] * 2 <= total) return { ...all(otherSide(hand.caller), 0), fell: hand.caller };
  return { ...own, fell: null };
};

export const totalsOf = (hands, capotBonus) =>
  hands.reduce((sum, hand) => {
    const score = scoreHand(hand, capotBonus);
    return { a: sum.a + score.a, b: sum.b + score.b };
  }, { a: 0, b: 0 });

/** Pobjednik: cilj je prijeđen i nije izjednačeno. Ako ga prijeđu obje, više bodova. */
export const winnerOf = (totals, target) => {
  if (Math.max(totals.a, totals.b) < target || totals.a === totals.b) return null;
  return totals.a > totals.b ? 'a' : 'b';
};

export const initialBela = {
  names: { a: '', b: '' }, // prazno = Mi i Vi
  target: 1001,
  capotBonus: 90,
  hands: [],
  games: { a: 0, b: 0 },
};

const isHand = (hand) => Boolean(hand) && SIDES.includes(hand.caller)
  && Number.isInteger(hand.points) && hand.points >= 0 && hand.points <= CARD_POINTS
  && Boolean(hand.calls) && SIDES.every((side) => Number.isInteger(hand.calls[side]) && hand.calls[side] >= 0)
  && (hand.capot === null || SIDES.includes(hand.capot));
const count = (value) => (Number.isInteger(value) && value >= 0 ? value : 0);
const name = (value) => (typeof value === 'string' ? value.slice(0, 16) : '');

export const restoreBela = (raw) => {
  try {
    const saved = JSON.parse(raw);
    if (!saved) return initialBela;
    return {
      names: { a: name((saved.names || {}).a), b: name((saved.names || {}).b) },
      target: TARGETS.includes(saved.target) ? saved.target : 1001,
      capotBonus: CAPOT_BONUSES.includes(saved.capotBonus) ? saved.capotBonus : 90,
      hands: Array.isArray(saved.hands) ? saved.hands.filter(isHand) : [],
      games: { a: count((saved.games || {}).a), b: count((saved.games || {}).b) },
    };
  } catch (e) {
    return initialBela;
  }
};
