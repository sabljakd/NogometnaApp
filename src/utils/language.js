// Jezik određuje adresa: statarena.app je hrvatski, statarena.app/en engleski.
// Tako Google vidi dvije zasebne stranice, a ne jednu koja se mijenja.

export const CHOICE_KEY = 'statarena-jezik';

export const languageFromPath = (pathname) => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'hr');

export const pathForLanguage = (pathname, language) => {
  const path = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  if (language !== 'en') return path;
  return path === '/' ? '/en' : `/en${path}`;
};

// Izbor se pamti samo kad ga korisnik sam napravi. Skripta u public/index.html
// po njemu vraća korisnika na engleski i kad otvori link bez /en.
export const switchLanguage = (language) => {
  try {
    window.localStorage.setItem(CHOICE_KEY, language);
  } catch (e) {
    // Bez pohrane vrijedi jezik iz adrese.
  }
  const { pathname, search, hash } = window.location;
  window.location.assign(`${pathForLanguage(pathname, language)}${search}${hash}`);
};
