// Poruke preglednika nisu dio stranice, pa ih rječnik ne vidi.
import { translateApp } from '../contexts/appTranslations';
import { languageFromPath } from './language';

const inLanguage = (text) =>
  (languageFromPath(window.location.pathname) === 'en' && translateApp(text)) || text;

export const say = (text) => window.alert(inLanguage(text));
export const ask = (text) => window.confirm(inLanguage(text));
