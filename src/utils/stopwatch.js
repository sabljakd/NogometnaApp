// Štoperica, odbrojavanje i intervali. Vrijeme se računa iz sata uređaja, a ne
// iz otkucaja, pa je točno i kad se zaslon ugasi ili kartica ode u pozadinu.
export const MODES = ['up', 'down', 'interval'];
export const PREPARE_SECONDS = 5;
const MAX_DOWN = 24 * 3600 - 1;
const stopped = { elapsed: 0, startedAt: null };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const initialWatch = {
  mode: 'up',
  clocks: { up: stopped, down: stopped, interval: stopped },
  laps: [], // ukupno vrijeme na kraju svakog kruga
  seconds: 300, // odbrojavanje
  work: 20,
  rest: 10,
  rounds: 8,
  sound: true,
};

/** Koliko traje cijeli trening: priprema, serije i odmori između njih. */
export const intervalSeconds = ({ work, rest, rounds }) => PREPARE_SECONDS + rounds * work + (rounds - 1) * rest;

export const limitOf = (state) => {
  if (state.mode === 'down') return state.seconds * 1000;
  return state.mode === 'interval' ? intervalSeconds(state) * 1000 : Infinity;
};

export const elapsedOf = (state, now) => {
  const { elapsed, startedAt } = state.clocks[state.mode];
  return Math.min(limitOf(state), elapsed + (startedAt === null ? 0 : Math.max(0, now - startedAt)));
};
export const isRunning = (state) => state.clocks[state.mode].startedAt !== null;
export const isDone = (state, now) => elapsedOf(state, now) >= limitOf(state);

/** Gdje smo u treningu: { phase: prepare | work | rest | done, round, left (ms) }. */
export const intervalAt = ({ work, rest, rounds }, elapsed) => {
  let time = elapsed - PREPARE_SECONDS * 1000;
  if (time < 0) return { phase: 'prepare', round: 1, left: -time };
  for (let round = 1; round <= rounds; round += 1) {
    if (time < work * 1000) return { phase: 'work', round, left: work * 1000 - time };
    time -= work * 1000;
    if (round < rounds) {
      if (time < rest * 1000) return { phase: 'rest', round, left: rest * 1000 - time };
      time -= rest * 1000;
    }
  }
  return { phase: 'done', round: rounds, left: 0 };
};

const two = (value) => String(value).padStart(2, '0');
const clock = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  return `${hours ? `${hours}:` : ''}${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
};
export const countdownText = (left) => clock(Math.ceil(left / 1000));
export const watchText = (elapsed) => clock(Math.floor(elapsed / 1000));
export const hundredths = (elapsed) => two(Math.floor(elapsed / 10) % 100);
export const lapText = (elapsed) => `${watchText(elapsed)},${hundredths(elapsed)}`;

const withClock = (state, next) => ({ ...state, clocks: { ...state.clocks, [state.mode]: next } });
const pause = (state, now) => withClock(state, { elapsed: elapsedOf(state, now), startedAt: null });
const whole = (value, min, max) => clamp(Math.round(Number(value)) || min, min, max);

export const watchReducer = (state, action) => {
  const now = action.now === undefined ? Date.now() : action.now;
  switch (action.type) {
    case 'mode':
      return action.mode === state.mode || !MODES.includes(action.mode) ? state : { ...pause(state, now), mode: action.mode };
    case 'toggle': {
      if (isRunning(state)) return pause(state, now);
      return withClock(state, { elapsed: isDone(state, now) ? 0 : elapsedOf(state, now), startedAt: now });
    }
    case 'finish':
      return withClock(state, { elapsed: limitOf(state), startedAt: null });
    case 'reset':
      return { ...withClock(state, stopped), laps: state.mode === 'up' ? [] : state.laps };
    case 'lap':
      return state.mode === 'up' && isRunning(state) ? { ...state, laps: [...state.laps, elapsedOf(state, now)] } : state;
    // Nove postavke kreću od početka, da se trening ne zatekne na pola.
    case 'seconds':
      return { ...state, seconds: whole(action.value, 1, MAX_DOWN), clocks: { ...state.clocks, down: stopped } };
    case 'more':
      return { ...state, seconds: clamp(state.seconds + action.by, 1, MAX_DOWN) };
    case 'interval':
      return {
        ...state,
        work: whole(action.work, 1, 3600),
        rest: whole(action.rest, 0, 3600),
        rounds: whole(action.rounds, 1, 99),
        clocks: { ...state.clocks, interval: stopped },
      };
    case 'sound':
      return { ...state, sound: action.value };
    default:
      return state;
  }
};

const readClock = (value) => (value && Number.isFinite(value.elapsed) && value.elapsed >= 0
  ? { elapsed: value.elapsed, startedAt: Number.isFinite(value.startedAt) ? value.startedAt : null }
  : stopped);

export const restoreWatch = (raw, now = Date.now()) => {
  try {
    const saved = JSON.parse(raw);
    if (!saved || !saved.clocks) return initialWatch;
    const state = {
      mode: MODES.includes(saved.mode) ? saved.mode : 'up',
      clocks: MODES.reduce((all, mode) => ({ ...all, [mode]: readClock(saved.clocks[mode]) }), {}),
      laps: Array.isArray(saved.laps) ? saved.laps.filter(Number.isFinite) : [],
      seconds: whole(saved.seconds, 1, MAX_DOWN),
      work: whole(saved.work, 1, 3600),
      rest: whole(saved.rest, 0, 3600),
      rounds: whole(saved.rounds, 1, 99),
      sound: saved.sound !== false,
    };
    // Isteklo je dok je stranica bila zatvorena: pokaži kraj, bez sirene.
    return isRunning(state) && isDone(state, now) ? watchReducer(state, { type: 'finish' }) : state;
  } catch (e) {
    return initialWatch;
  }
};
