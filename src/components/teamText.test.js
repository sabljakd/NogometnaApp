import fs from 'fs';
import path from 'path';
import TEXT from './teamText';

// Tekst koji stranica koristi, a ne postoji, sruši cijelu stranicu tima.
test('svaki tekst koji stranice tima koriste postoji na oba jezika', () => {
  const files = fs.readdirSync(__dirname).filter((file) => file.endsWith('.js') && !file.endsWith('.test.js'));
  const missing = [];
  files.forEach((file) => {
    const code = fs.readFileSync(path.join(__dirname, file), 'utf8');
    if (!code.includes('useTeamText')) return;
    (code.match(/\btext\.\w+/g) || []).forEach((use) => {
      const key = use.slice(5);
      ['hr', 'en'].forEach((language) => {
        if (TEXT[language][key] === undefined) missing.push(`${file}: ${language}.${key}`);
      });
    });
  });
  expect(missing).toEqual([]);
});
