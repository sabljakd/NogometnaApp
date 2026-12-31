import { PAGES, pageUrl, pageSeo } from './pages';

const entries = Object.entries(PAGES).flatMap(([path, langs]) =>
  Object.entries(langs).map(([language, seo]) => [`${language} ${path}`, seo])
);

test.each(entries)('%s stane u rezultat pretrage', (_, { title, description }) => {
  expect(title.length).toBeLessThanOrEqual(60);
  expect(description.length).toBeGreaterThanOrEqual(90);
  expect(description.length).toBeLessThanOrEqual(160);
});

test('naslovi i opisi se ne ponavljaju', () => {
  expect(new Set(entries.map(([, seo]) => seo.title)).size).toBe(entries.length);
  expect(new Set(entries.map(([, seo]) => seo.description)).size).toBe(entries.length);
});

test('svaki jezik ima svoju adresu', () => {
  expect(pageUrl('/')).toBe('https://statarena.app/');
  expect(pageUrl('/', 'en')).toBe('https://statarena.app/en');
  expect(pageSeo('/generator-timova', 'en').canonical).toBe('https://statarena.app/en/generator-timova');
  expect(pageSeo('/generator-timova').alternates.en).toBe('https://statarena.app/en/generator-timova');
});
