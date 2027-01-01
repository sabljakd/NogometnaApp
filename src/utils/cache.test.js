import { clearCache, readCache, removeCache, writeCache } from './cache';

beforeEach(() => window.localStorage.clear());

test('pamti, briše i ne dira tuđe zapise', () => {
  window.localStorage.setItem('statarena-jezik', 'hr');
  writeCache('tim:a', { name: 'A' });
  writeCache('popis', [1]);
  expect(readCache('tim:a')).toEqual({ name: 'A' });
  removeCache('tim:a');
  expect(readCache('tim:a')).toBeNull();
  clearCache();
  expect(readCache('popis')).toBeNull();
  expect(window.localStorage.getItem('statarena-jezik')).toBe('hr');
});

test('čuva samo zadnjih nekoliko i preživi pokvaren zapis', () => {
  const now = jest.spyOn(Date, 'now');
  [1, 2, 3].forEach((n) => {
    now.mockReturnValue(n * 1000);
    writeCache(`sezona:${n}`, n, 2);
  });
  expect([1, 2, 3].map((n) => readCache(`sezona:${n}`))).toEqual([null, 2, 3]);
  now.mockReturnValue(40 * 24 * 60 * 60 * 1000);
  expect(readCache('sezona:3')).toBeNull();
  now.mockRestore();
  window.localStorage.setItem('statarena-kes1:popis', '{krivo');
  expect(readCache('popis')).toBeNull();
});
