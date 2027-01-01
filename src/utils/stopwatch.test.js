import {
  countdownText, elapsedOf, initialWatch, intervalAt, intervalSeconds, isDone, isRunning, lapText, restoreWatch, watchReducer,
} from './stopwatch';

const run = (actions, state = initialWatch) => actions.reduce(watchReducer, state);

test('štoperica: pauza, nastavak i krugovi', () => {
  const state = run([
    { type: 'toggle', now: 1000 }, { type: 'lap', now: 3500 }, { type: 'toggle', now: 5000 },
    { type: 'lap', now: 6000 }, { type: 'toggle', now: 9000 }, { type: 'lap', now: 10000 },
  ]);
  expect(state.laps).toEqual([2500, 5000]);
  expect(elapsedOf(state, 11000)).toBe(6000);
  expect(run([{ type: 'reset' }], state)).toMatchObject({ laps: [], clocks: { up: { elapsed: 0, startedAt: null } } });
  expect(lapText(3723456)).toBe('1:02:03,45');
});

test('odbrojavanje stane na nuli i kreće ispočetka', () => {
  let state = run([{ type: 'mode', mode: 'down', now: 0 }, { type: 'seconds', value: 60 }, { type: 'toggle', now: 0 }]);
  expect(countdownText(60000 - elapsedOf(state, 500))).toBe('01:00');
  expect(isDone(state, 59999)).toBe(false);
  expect(isDone(state, 60000)).toBe(true);
  state = run([{ type: 'more', by: 60 }], state);
  expect(isDone(state, 60000)).toBe(false);
  state = run([{ type: 'finish' }, { type: 'toggle', now: 200000 }], state);
  expect(elapsedOf(state, 200000)).toBe(0);
});

test('intervali: priprema, serije, odmor i kraj bez zadnjeg odmora', () => {
  const plan = { work: 20, rest: 10, rounds: 2 };
  expect(intervalSeconds(plan)).toBe(55);
  expect(intervalAt(plan, 0)).toEqual({ phase: 'prepare', round: 1, left: 5000 });
  expect(intervalAt(plan, 5000)).toEqual({ phase: 'work', round: 1, left: 20000 });
  expect(intervalAt(plan, 25000)).toEqual({ phase: 'rest', round: 1, left: 10000 });
  expect(intervalAt(plan, 35000)).toEqual({ phase: 'work', round: 2, left: 20000 });
  expect(intervalAt(plan, 55000).phase).toBe('done');
  expect(intervalAt({ ...plan, rest: 0 }, 25000)).toEqual({ phase: 'work', round: 2, left: 20000 });
});

test('promjena načina zaustavi sat, a osvježavanje ga sačuva', () => {
  const running = run([{ type: 'toggle', now: 1000 }]);
  const other = run([{ type: 'mode', mode: 'interval', now: 4000 }], running);
  expect(other.clocks.up).toEqual({ elapsed: 3000, startedAt: null });
  const back = restoreWatch(JSON.stringify(running), 9000);
  expect(isRunning(back)).toBe(true);
  expect(elapsedOf(back, 9000)).toBe(8000);
  const down = run([{ type: 'mode', mode: 'down', now: 0 }, { type: 'toggle', now: 0 }]);
  expect(isRunning(restoreWatch(JSON.stringify(down), 1e9))).toBe(false);
  expect(restoreWatch('{')).toBe(initialWatch);
});
