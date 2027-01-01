let countVisit;
beforeEach(() => {
  jest.resetModules();
  countVisit = require('./visits').countVisit;
});

const answer = (status, value) => ({ status, ok: status === 200, json: async () => ({ value }) });

afterEach(() => { delete global.fetch; });

test('probna stranica samo čita broj', async () => {
  global.fetch = jest.fn(async () => answer(200, 41));
  expect(await countVisit()).toBe(41);
  expect(global.fetch.mock.calls[0][0]).toContain('/get/statarena.app/posjeti');
});

test('pita servis jednom, i kad ga trebaju dvije stranice', async () => {
  global.fetch = jest.fn(async () => answer(200, 41));
  await Promise.all([countVisit(), countVisit()]);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test.each([
  ['nema mreže', async () => { throw new Error('nema mreže'); }, null],
  ['previše upita', async () => answer(429), null],
  ['još nema posjeta', async () => answer(404), 0],
])('kvar servisa ne ruši stranicu: %s', async (name, fetch, expected) => {
  global.fetch = jest.fn(fetch);
  expect(await countVisit()).toBe(expected);
});
