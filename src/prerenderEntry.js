// Ulaz za scripts/prerender.js: javne stranice kao tekst, bez preglednika.
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppContent, preloadPage } from './App';
import PublicPageNav from './components/PublicPageNav';
import NotFoundPage from './components/NotFoundPage';
import { LanguageProvider, createStaticTranslator } from './contexts/LanguageContext';
import { collectSeo } from './hooks/useSeo';
import { PAGES, SITE_URL } from './seo/pages';

export const PATHS = Object.keys(PAGES);

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'" };
const decode = (text) => text.replace(/&(amp|lt|gt|quot|#x27);/g, (entity) => ENTITIES[entity]);
const encode = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Alati i igre pisani su na hrvatskom, a rječnik ih prevodi u pregledniku.
// Ovdje isti rječnik prolazi kroz gotov HTML.
const translateHtml = (html) => {
  const translate = createStaticTranslator();
  const swap = (text) => {
    const translated = translate(decode(text));
    return translated === null ? text : encode(translated);
  };
  return html
    .replace(/ (placeholder|aria-label|title)="([^"]+)"/g, (_, name, value) => ` ${name}="${swap(value)}"`)
    .replace(/>([^<]+)</g, (_, text) => `>${swap(text)}<`);
};

const finish = (html) => html.replace(/<!--.*?-->/g, '');

export const renderPage = async (path, language) => {
  await preloadPage(path);
  const { html, seo } = collectSeo(() =>
    renderToString(
      <StaticRouter basename={language === 'en' ? '/en' : ''} location={language === 'en' ? `/en${path === '/' ? '' : path}` : path}>
        <AppContent language={language} />
      </StaticRouter>
    )
  );
  return { html: finish(language === 'en' && !html.includes('data-i18n-ready') ? translateHtml(html) : html), seo };
};

export const renderNotFound = async () => {
  const { html, seo } = collectSeo(() =>
    renderToString(
      <StaticRouter location="/404">
        <LanguageProvider language="hr">
          <div className="lp lp-team lp-app">
            <PublicPageNav />
            <div className="lp-wrap"><NotFoundPage /></div>
          </div>
        </LanguageProvider>
      </StaticRouter>
    )
  );
  return { html: finish(html), seo };
};

export const siteJsonLd = (language) => [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'StatArena',
    url: `${SITE_URL}/`,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'StatArena',
    url: SITE_URL,
    description: PAGES['/'][language].description,
    applicationCategory: 'SportsApplication',
    operatingSystem: 'Web',
    inLanguage: language,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'StatArena',
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512.png`,
  },
];
