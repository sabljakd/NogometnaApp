// Stanje online semafora. Sat ne broji otkucaje, nego računa iz vremena na
// uređaju, pa je točan i kad se zaslon ugasi ili kartica ode u pozadinu.

export const COLORS = ['orange', 'white', 'blue', 'green', 'yellow', 'red', 'purple'];
export const PERIODS = ['half', 'quarter', 'third', 'set'];
export const MAX_MINUTES = 120;
const HISTORY = 30;

export const initialState = {
  nameA: null,
  nameB: null,
  colorA: 'orange',
  colorB: 'white',
  scoreA: 0,
  scoreB: 0,
  yellowA: 0,
  yellowB: 0,
  redA: 0,
  redB: 0,
  period: 1,
  periodType: 'half',
  minutes: 20,
  direction: 'down',
  sound: true,
  elapsed: 0, // proteklo do zadnje pauze, u milisekundama
  startedAt: null, // kad je sat zadnji put pokrenut
  history: [],
};

const COUNTERS = ['scoreA', 'scoreB', 'yellowA', 'yellowB', 'redA', 'redB'];
const SETTINGS = ['nameA', 'nameB', 'colorA', 'colorB', 'periodType', 'direction', 'sound'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const limitOf = (state) => state.minutes * 60000;
export const elapsedAt = (state, now) =>
  clamp(state.elapsed + (state.startedAt === null ? 0 : Math.max(0, now - state.startedAt)), 0, limitOf(state));
export const isOver = (state, now) => elapsedAt(state, now) >= limitOf(state);

// Odbrojavanje pokazuje 00:00 tek na samom kraju, brojanje gore puni protekle sekunde.
export const clockText = (state, now) => {
  const elapsed = elapsedAt(state, now);
  const seconds = state.direction === 'down' ? Math.ceil((limitOf(state) - elapsed) / 1000) : Math.floor(elapsed / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};

const pick = (state, keys) => keys.reduce((result, key) => ({ ...result, [key]: state[key] }), {});
const remember = (state, keys, extra) => ({
  history: state.history.concat({ ...pick(state, keys), ...extra }).slice(-HISTORY),
});

export const reducer = (state, action) => {
  const now = action.now === undefined ? Date.now() : action.now;
  switch (action.type) {
    case 'set':
      return SETTINGS.includes(action.key) ? { ...state, [action.key]: action.value } : state;
    case 'add': {
      if (!COUNTERS.includes(action.key)) return state;
      const value = clamp(state[action.key] + action.by, 0, 999);
      if (value === state[action.key]) return state;
      return { ...state, ...remember(state, [action.key]), [action.key]: value };
    }
    case 'minutes': {
      const elapsed = elapsedAt(state, now);
      const minutes = clamp(Math.round(Number(action.value)) || 1, 1, MAX_MINUTES);
      return { ...state, minutes, elapsed: Math.min(elapsed, minutes * 60000), startedAt: state.startedAt === null ? null : now };
    }
    case 'toggle':
      if (state.startedAt !== null) return { ...state, elapsed: elapsedAt(state, now), startedAt: null };
      return isOver(state, now) ? { ...state, elapsed: 0, startedAt: now } : { ...state, startedAt: now };
    case 'finish':
      return { ...state, elapsed: limitOf(state), startedAt: null };
    // Ispravak sata: pomiče ono što piše na zaslonu.
    case 'shift': {
      const by = state.direction === 'down' ? -action.by : action.by;
      return {
        ...state,
        elapsed: clamp(elapsedAt(state, now) + by, 0, limitOf(state)),
        startedAt: state.startedAt === null ? null : now,
      };
    }
    case 'resetClock':
      return { ...state, ...remember(state, [], { elapsed: elapsedAt(state, now), startedAt: null }), elapsed: 0, startedAt: null };
    case 'period': {
      const period = clamp(state.period + action.by, 1, 9);
      if (period === state.period) return state;
      return { ...state, ...remember(state, ['period'], { elapsed: elapsedAt(state, now), startedAt: null }), period, elapsed: 0, startedAt: null };
    }
    case 'resetMatch': {
      const keys = [...COUNTERS, 'period'];
      return {
        ...state,
        ...remember(state, keys, { elapsed: elapsedAt(state, now), startedAt: null }),
        ...pick(initialState, keys),
        elapsed: 0,
        startedAt: null,
      };
    }
    case 'undo': {
      if (state.history.length === 0) return state;
      return { ...state, ...state.history[state.history.length - 1], history: state.history.slice(0, -1) };
    }
    default:
      return state;
  }
};

const text = (value) => (typeof value === 'string' ? value.slice(0, 24) : null);
const count = (value) => (Number.isInteger(value) && value >= 0 ? Math.min(value, 999) : 0);
const oneOf = (value, options, fallback) => (options.includes(value) ? value : fallback);

// Spremljeno stanje iz preglednika; sve što ne valja vraća se na početno.
export const restore = (raw) => {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch (e) {
    return initialState;
  }
  if (!saved || typeof saved !== 'object') return initialState;
  const state = {
    ...initialState,
    nameA: text(saved.nameA),
    nameB: text(saved.nameB),
    colorA: oneOf(saved.colorA, COLORS, 'orange'),
    colorB: oneOf(saved.colorB, COLORS, 'white'),
    period: clamp(count(saved.period), 1, 9),
    periodType: oneOf(saved.periodType, PERIODS, 'half'),
    minutes: clamp(count(saved.minutes) || 20, 1, MAX_MINUTES),
    direction: oneOf(saved.direction, ['down', 'up'], 'down'),
    sound: saved.sound !== false,
    elapsed: Number.isFinite(saved.elapsed) ? Math.max(0, saved.elapsed) : 0,
    startedAt: Number.isFinite(saved.startedAt) ? saved.startedAt : null,
  };
  COUNTERS.forEach((key) => {
    state[key] = count(saved[key]);
  });
  return state;
};
