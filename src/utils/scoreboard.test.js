import { clockText, elapsedAt, initialState, isOver, reducer, restore } from './scoreboard';

const run = (state, ...actions) => actions.reduce(reducer, state);
const MIN = 60000;

test('sat računa iz vremena, pa ne kasni kad preglednik spava', () => {
  const s = run(initialState, { type: 'toggle', now: 1000 });
  expect(clockText(s, 1000)).toBe('20:00');
  expect(clockText(s, 1000 + 5 * MIN)).toBe('15:00');
  expect(isOver(s, 1000 + 30 * MIN)).toBe(true);
  expect(clockText(s, 1000 + 30 * MIN)).toBe('00:00');
});

test('pauza i nastavak', () => {
  const s = run(initialState, { type: 'toggle', now: 0 }, { type: 'toggle', now: 3 * MIN }, { type: 'toggle', now: 10 * MIN });
  expect(clockText(s, 11 * MIN)).toBe('16:00');
});

test('brojanje prema gore i ispravak sata', () => {
  const s = run(initialState, { type: 'set', key: 'direction', value: 'up' }, { type: 'toggle', now: 0 }, { type: 'shift', by: MIN, now: 2 * MIN });
  expect(clockText(s, 2 * MIN)).toBe('03:00');
  expect(clockText(run(initialState, { type: 'shift', by: -MIN, now: 0 }), 0)).toBe('19:00');
  expect(clockText(run(initialState, { type: 'shift', by: MIN, now: 0 }), 0)).toBe('20:00');
});

test('promjena trajanja usred utakmice čuva proteklo vrijeme', () => {
  const s = run(initialState, { type: 'toggle', now: 0 }, { type: 'minutes', value: 25, now: 5 * MIN });
  expect(clockText(s, 5 * MIN)).toBe('20:00');
  expect(clockText(s, 6 * MIN)).toBe('19:00');
});

test('poništavanje gola ne vraća sat', () => {
  const s = run(initialState, { type: 'toggle', now: 0 }, { type: 'add', key: 'scoreA', by: 1 }, { type: 'undo' });
  expect(s.scoreA).toBe(0);
  expect(elapsedAt(s, 2 * MIN)).toBe(2 * MIN);
});

test('slučajni reset utakmice može se poništiti, zajedno sa satom', () => {
  const s = run(initialState,
    { type: 'add', key: 'scoreA', by: 1 }, { type: 'add', key: 'redB', by: 1 }, { type: 'toggle', now: 0 },
    { type: 'resetMatch', now: 4 * MIN });
  expect(s).toMatchObject({ scoreA: 0, redB: 0, elapsed: 0, startedAt: null });
  expect(run(s, { type: 'undo' })).toMatchObject({ scoreA: 1, redB: 1, elapsed: 4 * MIN, startedAt: null });
});

test('novo poluvrijeme vraća sat na početak, rezultat ostaje', () => {
  const s = run(initialState, { type: 'add', key: 'scoreB', by: 1 }, { type: 'toggle', now: 0 }, { type: 'period', by: 1, now: 20 * MIN });
  expect(s).toMatchObject({ period: 2, scoreB: 1, elapsed: 0, startedAt: null });
});

test('rezultat ne ide ispod nule', () => {
  expect(run(initialState, { type: 'add', key: 'scoreA', by: -1 })).toBe(initialState);
});

test('vraća spremljenu utakmicu, a neispravno odbacuje', () => {
  const s = run(initialState, { type: 'toggle', now: 0 }, { type: 'add', key: 'scoreA', by: 3 });
  expect(clockText(restore(JSON.stringify(s)), 5 * MIN)).toBe('15:00');
  expect(restore(JSON.stringify(s)).scoreA).toBe(3);
  expect(restore('nije json')).toBe(initialState);
  expect(restore('{"scoreA":-4,"minutes":9999,"colorA":"javascript:","nameA":7}')).toMatchObject({ scoreA: 0, minutes: 120, colorA: 'orange', nameA: null });
});
