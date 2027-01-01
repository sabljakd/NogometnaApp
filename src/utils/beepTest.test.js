import { COUNTDOWN_MS, LEVELS, TRACK, beepReducer, completedAt, initialBeep, isRunning, restoreBeep, scoreOf, vo2max } from './beepTest';

test('tablica razina odgovara objavljenoj', () => {
  expect(LEVELS[0].speed).toBe(8);
  expect(LEVELS[1].speed).toBe(9);
  expect(LEVELS[20].speed).toBe(18.5);
  expect(TRACK).toHaveLength(247);
  // kraj razine u sekundama: 1:03, 4:12, 8:28, 10:32
  const end = (level) => TRACK.filter((s) => s.level === level).pop().end / 1000;
  expect(Math.round(end(1))).toBe(63);
  expect(Math.round(end(4))).toBe(252);
  expect(Math.round(end(8))).toBe(508);
  expect(Math.round(end(10))).toBeGreaterThanOrEqual(632);
  expect(scoreOf(247)).toMatchObject({ level: 21, shuttle: 16, meters: 4940 });
  expect(scoreOf(8)).toMatchObject({ level: 2, shuttle: 1, meters: 160 });
});

test('broje se samo završene dionice', () => {
  expect(completedAt(8999)).toBe(0);
  expect(completedAt(9000)).toBe(1);
  expect(completedAt(1e9)).toBe(247);
  expect(scoreOf(0)).toMatchObject({ level: 1, shuttle: 0, meters: 0 });
});

test('procjena kondicije: odrasli se računaju s 18 godina', () => {
  const tenth = TRACK.findIndex((s) => s.level === 10) + 1;
  expect(vo2max(tenth, 18)).toBeCloseTo(50.6, 1);
  expect(vo2max(tenth, 40)).toBe(vo2max(tenth, 18));
  expect(vo2max(tenth, 12)).toBeGreaterThan(vo2max(tenth, 18));
});

test('više trkača: ispadanje, ispravak i kraj', () => {
  const at = (ms) => COUNTDOWN_MS + ms;
  let state = beepReducer(initialBeep, { type: 'start', runners: ['Ana', 'Ivo'], now: 0 });
  state = beepReducer(state, { type: 'out', name: 'Ana', now: 100 });
  expect(state.results).toEqual({}); // tijekom pripreme se ne može ispasti
  state = beepReducer(state, { type: 'out', name: 'Ana', now: at(20000) });
  expect(state.results).toEqual({ Ana: 2 });
  state = beepReducer(state, { type: 'out', name: 'Ana', now: at(21000) });
  expect(state.results).toEqual({});
  state = beepReducer(state, { type: 'out', name: 'Ana', now: at(28000) });
  expect(isRunning(state)).toBe(true);
  const back = restoreBeep(JSON.stringify(state), at(30000));
  expect(back.results).toEqual({ Ana: 3 });
  expect(isRunning(restoreBeep(JSON.stringify(state), 1e8))).toBe(false);
  state = beepReducer(state, { type: 'out', name: 'Ivo', now: at(64000) });
  expect(isRunning(state)).toBe(false);
  expect(state.results).toEqual({ Ana: 3, Ivo: 7 });
  expect(restoreBeep('{')).toBe(initialBeep);
});
