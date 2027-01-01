import { countVisit } from './visits';

const answer = (status, value) => ({ status, ok: status === 200, json: async () => ({ value }) });

afterEach(() => { delete global.fetch; });

test('probna stranica samo čita broj', async () => {
  global.fetch = jest.fn(async () => answer(200, 41));
  expect(await countVisit()).toBe(41);
  expect(global.fetch.mock.calls[0][0]).toContain('/get/statarena.app/posjeti');
});

test('kvar servisa ne ruši stranicu', async () => {
  global.fetch = jest.fn(async () => { throw new Error('nema mreže'); });
  expect(await countVisit()).toBe(null);
  global.fetch = jest.fn(async () => answer(429));
  expect(await countVisit()).toBe(null);
  global.fetch = jest.fn(async () => answer(404));
  expect(await countVisit()).toBe(0);
});
