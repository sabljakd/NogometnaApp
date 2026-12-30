// Pristanak na analitiku. Google Analytics se učitava tek kad posjetitelj
// pristane; bez izbora ili uz odbijanje ne šalje se nijedan zahtjev Googleu.

const GA_ID = 'G-EWLCW4ZNTM';
const STORAGE_KEY = 'statarena-cookie-consent';
const OPEN_EVENT = 'statarena:cookie-settings';
const VALID_FOR_MS = 365 * 24 * 60 * 60 * 1000; // nakon godinu dana pitamo ponovno

export const readConsent = () => {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    const valid =
      stored &&
      (stored.choice === 'accepted' || stored.choice === 'rejected') &&
      Date.now() - stored.at < VALID_FOR_MS;
    return valid ? stored.choice : null;
  } catch (e) {
    return null;
  }
};

const clearAnalyticsCookies = () => {
  const host = window.location.hostname;
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
  document.cookie
    .split(';')
    .map((cookie) => cookie.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_'))
    .forEach((name) => {
      domains.forEach((domain) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`;
      });
    });
};

const startAnalytics = () => {
  window[`ga-disable-${GA_ID}`] = false;
  if (document.getElementById('ga-script')) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID);

  const script = document.createElement('script');
  script.id = 'ga-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
};

const stopAnalytics = () => {
  window[`ga-disable-${GA_ID}`] = true;
  clearAnalyticsCookies();
};

export const applyConsent = (choice) => {
  if (choice === 'accepted') startAnalytics();
  else stopAnalytics();
};

export const saveConsent = (choice) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, at: Date.now() }));
  } catch (e) {
    // Bez pohrane izbor vrijedi samo do zatvaranja stranice.
  }
  applyConsent(choice);
};

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));

export const onCookieSettingsOpen = (handler) => {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
};
