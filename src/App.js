import React, { useEffect } from 'react';
import { BrowserRouter, Route, Switch } from 'react-router-dom';
// Svi stilovi su ovdje, ovim redom, jer se teme oslanjaju na redoslijed.
// Kod stranica se učitava odvojeno, a stil je uvijek spreman.
import './fonts/fonts.css';
import './App.css';
import './components/LandingPitch.css';
import './components/AuthPage.css';
import './components/NavDropdown.css';
import './components/ToolPage.css';
import './components/LandingPage.css';
import './components/FaqItem.css';
import './components/CookieConsent.css';
import './components/VisitCounter.css';
import './components/DirectoryPage.css';
import './components/GeneratorTimova.css';
import './components/RasporedTurnira.css';
import './components/SemaforOnline.css';
import './components/ZdrijebOnline.css';
import './components/BelaBlok.css';
import './components/Stoperica.css';
import './components/BeepTest.css';
import './components/ProsjekOcjena.css';
import './components/TeamPage.css';
import './components/NotFoundPage.css';
import './components/AppShell.css';
import './components/EloPage.css';
import './components/TeamPages.css';
import LandingPage from './components/LandingPage';
import {
  AccountDeletion,
  PrivacyPolicy,
  TermsOfUse,
} from './components/LegalPage';
import EloPage from './components/EloPage';
import CrashGuard from './components/CrashGuard';
import CookieConsent from './components/CookieConsent';
import { LanguageProvider } from './contexts/LanguageContext';
import { languageFromPath, pathForLanguage } from './utils/language';
import { lazyPage } from './utils/lazyPage';
import { hasSession } from './utils/session';
import { countVisit } from './utils/visits';
import { APP_VERSION, BUILD_DATE } from './version';

const MainApp = lazyPage(() => import('./MainApp'));
const DirectoryPage = lazyPage(() => import('./components/DirectoryPage'));

const PUBLIC_PAGES = {
  '/generator-timova': lazyPage(() => import('./components/GeneratorTimova')),
  '/raspored-turnira': lazyPage(() => import('./components/RasporedTurnira')),
  '/semafor-online': lazyPage(() => import('./components/SemaforOnline')),
  '/zdrijeb-online': lazyPage(() => import('./components/ZdrijebOnline')),
  '/bela-blok': lazyPage(() => import('./components/BelaBlok')),
  '/beep-test': lazyPage(() => import('./components/BeepTest')),
  '/prosjek-ocjena': lazyPage(() => import('./components/ProsjekOcjena')),
  '/stoperica-online': lazyPage(() => import('./components/Stoperica')),
  '/podjela-ekipa-elo': EloPage,
  '/pravila-privatnosti': PrivacyPolicy,
  '/uvjeti-koristenja': TermsOfUse,
  '/brisanje-racuna': AccountDeletion,
};

// Prijavljeni na ovim adresama vide svoju ploču, a ostali javnu stranicu.
const ANONYMOUS_PAGES = {
  '/': LandingPage,
  '/directory': DirectoryPage,
};

const findPage = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || '/';
  return PUBLIC_PAGES[path] || (!hasSession() && ANONYMOUS_PAGES[path]) || MainApp;
};

// Dohvati kod stranice koja se otvara prije prvog prikaza (index.js), da
// gotov HTML ne zamijeni poruka o učitavanju.
export const preloadPage = (pathname) => {
  const page = findPage(pathForLanguage(pathname, 'hr'));
  return page.preload ? page.preload() : Promise.resolve();
};

const Fallback = ({ location }) => {
  const Page = findPage(location.pathname);
  return <Page />;
};

export const AppContent = ({ language, children }) => (
  <LanguageProvider language={language}>
    <CrashGuard language={language}>
    <Switch>
      {Object.entries(PUBLIC_PAGES).map(([path, component]) => (
        <Route key={path} path={path} exact component={component} />
      ))}
      <Route component={Fallback} />
    </Switch>
    </CrashGuard>
    <div className="version-badge" title={BUILD_DATE}>
      {APP_VERSION}
    </div>
    {children}
  </LanguageProvider>
);

const App = () => {
  const language = languageFromPath(window.location.pathname);
  // Posjet se broji i na stranicama bez podnožja, gdje se broj ne vidi.
  useEffect(() => { countVisit(); }, []);
  return (
    <BrowserRouter basename={language === 'en' ? '/en' : ''}>
      <AppContent language={language}>
        <CookieConsent />
      </AppContent>
    </BrowserRouter>
  );
};

export default App;
