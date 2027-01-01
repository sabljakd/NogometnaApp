// Zadnje viđeno stanje u ovom pregledniku, da se stranica pokaže odmah dok
// svježi podaci stižu. Nikad nije izvor istine i briše se kod odjave.
// Promijeni broj u PREFIX-u kad se promijeni oblik spremljenih podataka.
const PREFIX = 'statarena-kes1:';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

const ownKeys = (start = '') =>
  Object.keys(window.localStorage).filter((key) => key.startsWith(PREFIX + start));

export const readCache = (key) => {
  try {
    const entry = JSON.parse(window.localStorage.getItem(PREFIX + key));
    return entry && Date.now() - entry.at < MAX_AGE ? entry.value : null;
  } catch (e) {
    return null;
  }
};

export const clearCache = (start = '') => {
  try {
    ownKeys(start).forEach((key) => window.localStorage.removeItem(key));
  } catch (e) {
    // Bez pohrane nema ni što obrisati.
  }
};

export const removeCache = (key) => {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch (e) {
    // Bez pohrane nema ni što obrisati.
  }
};

/** `keep` ograniči broj zapisa iste vrste (dio ključa do dvotočke). */
export const writeCache = (key, value, keep = 0) => {
  const text = JSON.stringify({ at: Date.now(), value });
  try {
    window.localStorage.setItem(PREFIX + key, text);
    if (keep > 0) {
      const age = (k) => JSON.parse(window.localStorage.getItem(k)).at;
      ownKeys(`${key.split(':')[0]}:`)
        .sort((a, b) => age(b) - age(a))
        .slice(keep)
        .forEach((k) => window.localStorage.removeItem(k));
    }
  } catch (e) {
    // Puna pohrana: naše brišemo, da ne smeta ostatku stranice.
    clearCache();
  }
};
