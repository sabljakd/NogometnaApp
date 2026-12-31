import { languageFromPath, pathForLanguage } from './language';

test('jezik se čita iz adrese', () => {
  expect(languageFromPath('/')).toBe('hr');
  expect(languageFromPath('/generator-timova')).toBe('hr');
  expect(languageFromPath('/en')).toBe('en');
  expect(languageFromPath('/en/t/ekipa')).toBe('en');
  expect(languageFromPath('/enciklopedija')).toBe('hr');
});

test('ista stranica na drugom jeziku', () => {
  expect(pathForLanguage('/', 'en')).toBe('/en');
  expect(pathForLanguage('/en', 'hr')).toBe('/');
  expect(pathForLanguage('/en/', 'hr')).toBe('/');
  expect(pathForLanguage('/t/ekipa', 'en')).toBe('/en/t/ekipa');
  expect(pathForLanguage('/en/t/ekipa', 'en')).toBe('/en/t/ekipa');
  expect(pathForLanguage('/en/t/ekipa', 'hr')).toBe('/t/ekipa');
});
