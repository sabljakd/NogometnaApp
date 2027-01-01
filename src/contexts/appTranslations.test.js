import { APP_TEXT, translateApp } from './appTranslations';

test('cijeli tekst, s emojijem i s podacima u sredini', () => {
  expect(translateApp('💾 Spremi utakmicu')).toBe('💾 Save match');
  expect(translateApp('+ Kreiraj tim')).toBe('+ Create team');
  expect(translateApp('Dodano igrača: 3. Preskočeno: Luka, x@y.hr.')).toBe('Players added: 3. Skipped: Luka, x@y.hr.');
  expect(translateApp('Obrisati igrača "Šime"?\n\nOvo briše samo zapis')).toMatch(/^Delete player "Šime"\?/);
  expect(translateApp(' u 20:00')).toBe('at 20:00');
});

test('imena i nepoznat tekst ostaju kakvi jesu', () => {
  ['Tim', 'Igrač Utakmic', 'Moji timovi FC', 'Ana u 5', ''].forEach((name) => expect(translateApp(name)).toBeNull());
});

test('u engleskom tekstu nema hrvatskih slova', () => {
  expect(Object.values(APP_TEXT).filter((text) => /[čćšžđ]/i.test(text))).toEqual([]);
});
