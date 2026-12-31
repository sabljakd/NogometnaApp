import React, { Suspense, lazy, useState } from 'react';
import { useTranslation } from '../contexts/LanguageContext';

export const LoadingScreen = () => {
  const { t } = useTranslation();
  return <div className="loading-screen">{t('common.loading')}</div>;
};

// Nakon nove objave stari dijelovi koda više ne postoje. Tko je stranicu držao
// otvorenom, dobije novu verziju osvježavanjem, najviše jednom u minuti.
const reloadOnce = (error) => {
  const key = 'statarena-osvjezeno';
  try {
    if (Date.now() - Number(window.sessionStorage.getItem(key)) < 60000) throw error;
    window.sessionStorage.setItem(key, String(Date.now()));
  } catch (e) {
    throw error;
  }
  window.location.reload();
  return new Promise(() => {});
};

/**
 * Stranica čiji se kod učitava tek kad zatreba. Page.preload() je dohvati
 * unaprijed; nakon toga se prikazuje odmah, bez poruke o učitavanju, pa gotov
 * HTML s poslužitelja ostaje na ekranu dok ga React ne preuzme.
 */
export const lazyPage = (load) => {
  let Loaded = null;
  const preload = () =>
    load().then((module) => {
      Loaded = module.default;
      return module;
    }, reloadOnce);
  const Lazy = lazy(preload);

  const Page = (props) => {
    const [{ Component }] = useState(() => ({ Component: Loaded || Lazy }));
    return (
      <Suspense fallback={<LoadingScreen />}>
        <Component {...props} />
      </Suspense>
    );
  };
  Page.preload = preload;
  return Page;
};
