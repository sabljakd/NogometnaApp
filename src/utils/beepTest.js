// Beep test na 20 m: razine i broj dionica iz najčešće verzije testa.
// https://www.topendsports.com/testing/beep-table.htm
export const SHUTTLE_METERS = 20;
export const COUNTDOWN_MS = 5000;
const SHUTTLES = [7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 13, 13, 13, 14, 14, 15, 15, 16, 16];

// 8 km/h, zatim 9 i dalje po pola.
const speedOf = (level) => (level === 1 ? 8 : 8 + level * 0.5);

export const LEVELS = SHUTTLES.map((shuttles, i) => ({ level: i + 1, shuttles, speed: speedOf(i + 1) }));

/** Sve dionice redom: { level, number, of, speed, start, end } u ms od starta. */
export const TRACK = LEVELS.reduce((track, { level, shuttles, speed }) => {
  const length = (SHUTTLE_METERS / (speed / 3.6)) * 1000;
  for (let number = 1; number <= shuttles; number += 1) {
    const start = track.length ? track[track.length - 1].end : 0;
    track.push({ level, number, of: shuttles, speed, start, end: start + length });
  }
  return track;
}, []);

/** Koliko je dionica završeno nakon `ms` trčanja. */
export const completedAt = (ms) => {
  const index = TRACK.findIndex((shuttle) => ms < shuttle.end);
  return index === -1 ? TRACK.length : index;
};

/** Rezultat za broj završenih dionica. */
export const scoreOf = (completed) => {
  if (completed <= 0) return { level: 1, shuttle: 0, speed: 8, meters: 0, time: 0 };
  const last = TRACK[Math.min(completed, TRACK.length) - 1];
  return { level: last.level, shuttle: last.number, speed: last.speed, meters: completed * SHUTTLE_METERS, time: last.end };
};

/**
 * Procjena VO2max (ml/kg/min), Léger i sur. 1988: brzina zadnje razine i dob.
 * Formula je rađena na djeci od 8 do 19 godina, a za odrasle se uzima dob 18.
 */
export const vo2max = (completed, age) => {
  const { speed } = scoreOf(completed);
  const years = Math.min(18, Math.max(8, age));
  return 31.025 + 3.238 * speed - 3.248 * years + 0.1536 * speed * years;
};

export const initialBeep = { namesText: '', age: 18, sound: true, runners: [], startedAt: null, endedAt: null, results: {} };

const SOLO = '';
export const isRunning = (state) => state.startedAt !== null && state.endedAt === null;
const ranFor = (state, now) => now - state.startedAt - COUNTDOWN_MS;

export const beepReducer = (state, action) => {
  const now = action.now === undefined ? Date.now() : action.now;
  switch (action.type) {
    case 'set':
      return { ...state, ...action.changes };
    case 'start':
      return { ...state, runners: action.runners.length ? action.runners : [SOLO], startedAt: now, endedAt: null, results: {} };
    // Trkač je stao. Drugi dodir ga vraća u test, ako je dodirnut greškom.
    case 'out': {
      if (!isRunning(state) || ranFor(state, now) < 0) return state;
      const results = { ...state.results };
      if (action.name in results) delete results[action.name];
      else results[action.name] = completedAt(ranFor(state, now));
      const over = state.runners.every((name) => name in results);
      return { ...state, results, endedAt: over ? now : null };
    }
    case 'finish': {
      if (!isRunning(state)) return state;
      const completed = completedAt(ranFor(state, now));
      const results = state.runners.reduce((all, name) => ({ ...all, [name]: name in state.results ? state.results[name] : completed }), {});
      return { ...state, results, endedAt: now };
    }
    case 'reset':
      return { ...state, runners: [], startedAt: null, endedAt: null, results: {} };
    default:
      return state;
  }
};

export const restoreBeep = (raw, now = Date.now()) => {
  try {
    const saved = JSON.parse(raw);
    if (!saved) return initialBeep;
    const base = {
      ...initialBeep,
      namesText: typeof saved.namesText === 'string' ? saved.namesText : '',
      age: Number.isInteger(saved.age) && saved.age >= 6 && saved.age <= 99 ? saved.age : 18,
      sound: saved.sound !== false,
    };
    const valid = Number.isFinite(saved.startedAt) && Array.isArray(saved.runners) && saved.runners.length > 0
      && saved.runners.every((name) => typeof name === 'string') && Boolean(saved.results);
    if (!valid) return base;
    const results = saved.runners.reduce((all, name) => (
      Number.isInteger(saved.results[name]) ? { ...all, [name]: saved.results[name] } : all
    ), {});
    const state = { ...base, runners: saved.runners, startedAt: saved.startedAt, endedAt: Number.isFinite(saved.endedAt) ? saved.endedAt : null, results };
    // Test traje najviše 22 minute; zaboravljen se ne nastavlja.
    return isRunning(state) && ranFor(state, now) > TRACK[TRACK.length - 1].end ? base : state;
  } catch (e) {
    return initialBeep;
  }
};
