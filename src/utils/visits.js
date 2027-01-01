// Brojač posjeta. Broj čuva besplatni servis Abacus, a ne naša baza.
// https://v2.jasoncameron.dev/abacus
const COUNTER = 'abacus.jasoncameron.dev';
const KEY = 'statarena.app/posjeti';
const SESSION_KEY = 'statarena-posjet';
const SITE = /^(www\.)?statarena\.app$/;

// Posjeti od prije brojača (npr. iz Google Analyticsa) dodaju se ovdje.
export const EARLIER_VISITS = 0;

// Otvorena kartica broji se jednom, pa listanje i osvježavanje ne dižu broj.
// Probne verzije stranice i roboti broj samo čitaju.
const isNewVisit = () => {
  if (!SITE.test(window.location.hostname) || navigator.webdriver) return false;
  try {
    return !window.sessionStorage.getItem(SESSION_KEY);
  } catch (e) {
    return true;
  }
};

const askCounter = async () => {
  const isNew = isNewVisit();
  try {
    const response = await fetch(`https://${COUNTER}/${isNew ? 'hit' : 'get'}/${KEY}`, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (response.status === 404) return EARLIER_VISITS; // još nitko nije došao
    if (!response.ok) return null;
    const value = Number((await response.json()).value);
    if (!Number.isFinite(value)) return null;
    if (isNew) {
      try {
        window.sessionStorage.setItem(SESSION_KEY, '1');
      } catch (e) {
        // Bez pohrane se svako otvaranje broji kao novi posjet.
      }
    }
    return EARLIER_VISITS + value;
  } catch (e) {
    return null;
  }
};

let answer = null;

/** Ukupan broj posjeta, ili null ako servis ne odgovori. Pita se jednom po učitavanju. */
export const countVisit = () => {
  if (!answer) answer = askCounter();
  return answer;
};
