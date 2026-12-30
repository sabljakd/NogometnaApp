import { nextWeeklyDate, parsePlayerNames } from './schedule';

describe('nextWeeklyDate', () => {
  test('sedam dana poslije budućeg termina', () => {
    expect(nextWeeklyDate('2027-01-06', new Date(2026, 11, 31))).toBe('2027-01-13');
  });
  test('stari termin preskače na prvi budući isti dan u tjednu', () => {
    expect(nextWeeklyDate('2026-11-04', new Date(2026, 11, 31))).toBe('2027-01-06');
  });
  test('nikad ne vraća današnji dan', () => {
    expect(nextWeeklyDate('2026-12-24', new Date(2026, 11, 31))).toBe('2027-01-07');
  });
  test('radi preko promjene sata', () => {
    expect(nextWeeklyDate('2027-03-24', new Date(2027, 2, 25))).toBe('2027-03-31');
  });
  test('neispravan datum', () => {
    expect(nextWeeklyDate('', new Date())).toBeNull();
  });
});

describe('parsePlayerNames', () => {
  test('redovi, zarezi i točka-zarezi', () => {
    expect(parsePlayerNames('Luka\nIvan, Dino;Ante\n\n').names).toEqual(['Luka', 'Ivan', 'Dino', 'Ante']);
  });
  test('preskače postojeće, duplikate i emailove', () => {
    const result = parsePlayerNames('luka\nIvan\nivan\na@b.hr', ['Luka']);
    expect(result.names).toEqual(['Ivan']);
    expect(result.skipped).toEqual(['luka', 'ivan', 'a@b.hr']);
  });
});
