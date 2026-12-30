// Datumi termina su 'YYYY-MM-DD' u lokalnom vremenu.

const pad = (n) => String(n).padStart(2, '0');

const parse = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};

export const toDateString = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Isti dan u tjednu, prvi put poslije zadanog termina i poslije današnjeg dana.
export const nextWeeklyDate = (value, today = new Date()) => {
  const date = parse(value);
  if (!date) return null;
  const now = toDateString(today);
  do {
    date.setDate(date.getDate() + 7);
  } while (toDateString(date) <= now);
  return toDateString(date);
};

export const formatDay = (value, language = 'hr') => {
  const date = parse(value);
  if (!date) return value || '';
  if (language === 'hr') {
    const day = date.toLocaleDateString('hr-HR', { weekday: 'long' });
    return `${day}, ${date.getDate()}. ${date.getMonth() + 1}.`;
  }
  return date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
};

// Popis imena iz teksta: novi red, zarez ili točka-zarez. Preskače prazno,
// duplikate, imena koja već postoje i email adrese (njima treba drugi unos).
export const parsePlayerNames = (text, existingNames = []) => {
  const seen = new Set(existingNames.map((name) => (name || '').trim().toLowerCase()));
  const names = [];
  const skipped = [];
  (text || '')
    .split(/[\n,;]+/)
    .map((name) => name.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .forEach((name) => {
      const key = name.toLowerCase();
      if (seen.has(key) || name.includes('@')) {
        skipped.push(name);
        return;
      }
      seen.add(key);
      names.push(name);
    });
  return { names, skipped };
};
