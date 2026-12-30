import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import './LandingPitch.css';
import { useSeo } from '../hooks/useSeo';
import { useTranslation } from '../contexts/LanguageContext';
import LandingNav, { getToolsMenu, getGamesMenu } from './LandingNav';
import FaqItem from './FaqItem';
import { CookieSettingsButton } from './CookieConsent';
import LineupDemo from './LineupDemo';
import Snowfall from './Snowfall';

const BIB_SCORERS = [['Luka', 3], ['Ivan', 2], ['Dino', 1], ['Ante', 1]];
const NO_BIB_SCORERS = [['Marko', 2], ['Josip', 2], ['Filip', 1]];

const Scorers = ({ list }) => (
  <ul>
    {list.map(([name, goals]) => (
      <li key={name}><span>{name}</span> <b>{goals}</b></li>
    ))}
  </ul>
);

const LandingPage = () => {
  const { t } = useTranslation();

  const toolsMenu = getToolsMenu(t);
  const gamesMenu = getGamesMenu(t);
  const { hash } = useLocation();

  // Linkovi iz izbornika vode na odjeljke i s drugih stranica (npr. /#kako-radi).
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
  }, [hash]);

  useSeo({
    title: t('landing.seoTitle'),
    description: t('landing.seoDescription'),
    canonical: 'https://statarena.app/',
    robots: 'index, follow, max-image-preview:large',
    ogUrl: 'https://statarena.app/',
  });

  return (
    <div className="lp">
      <Snowfall />

      <LandingNav />

      <section className="lp-wrap lp-hero">
        <div className="lp-hero-text">
          <h1>{t('landing.title')}</h1>
          <p>{t('landing.subtitle')}</p>
          <div className="lp-actions">
            <Link to="/register" className="lp-btn">{t('landing.registerFree')}</Link>
            <Link to="/directory" className="lp-link">{t('landing.viewTeams')}</Link>
          </div>
          <p className="lp-note">{t('landing.heroNote')}</p>
        </div>
        <LineupDemo />
      </section>

      <section id="mogucnosti" className="lp-wrap lp-section">
        <div className="lp-after">
          <div>
            <h2>{t('landing.featuresTitle')}</h2>
            <p className="lp-lead">{t('landing.featuresSub')}</p>
          </div>
          <div className="lp-report">
            <p className="lp-report-when">{t('landing.reportWhen')}</p>
            <div className="lp-score">
              <span>{t('landing.bibs')}</span>
              <strong>7:5</strong>
              <span>{t('landing.noBibs')}</span>
            </div>
            <div className="lp-scorers">
              <Scorers list={BIB_SCORERS} />
              <Scorers list={NO_BIB_SCORERS} />
            </div>
          </div>
        </div>

        <div className="lp-features">
          {t('landing.features').map(([title, body]) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="kako-radi" className="lp-half">
        <div className="lp-wrap lp-section">
          <h2>{t('landing.howTitle')}</h2>
          <p className="lp-lead">{t('landing.howSub')}</p>
          <ol className="lp-steps">
            {t('landing.steps').map(([title, body], index) => (
              <li key={title}>
                <b aria-hidden="true">{index + 1}</b>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="za-koga" className="lp-wrap lp-section">
        <h2>{t('landing.audienceTitle')}</h2>
        <div className="lp-audience">
          {t('landing.audience').map(([title, body]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="lp-wrap lp-section lp-faq">
        <h2>{t('landing.faqTitle')}</h2>
        <div className="faq-list">
          {t('landing.faqs').map(([question, answer]) => (
            <FaqItem question={question} key={question}>
              <p>{answer}</p>
            </FaqItem>
          ))}
        </div>
      </section>

      <section className="lp-box">
        <div className="lp-box-lines">
          <h2>{t('landing.ctaTitle')}</h2>
          <p>{t('landing.ctaText')}</p>
          <div className="lp-actions">
            <Link to="/register" className="lp-btn">{t('nav.registerCta')}</Link>
            <Link to="/login" className="lp-link">{t('landing.haveAccount')}</Link>
          </div>
          <div className="lp-goal" aria-hidden="true" />
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <div className="landing-footer-brand-row">
              <span className="landing-logo-mark" role="img" aria-label={t('common.brandBall')}>⚽</span>
              <span className="landing-logo-text">StatArena</span>
            </div>
            <p className="landing-footer-tag">{t('landing.footerTag')}</p>
          </div>

          <div className="landing-footer-links">
            <h4>{t('landing.app')}</h4>
            <a href="#mogucnosti">{t('nav.features')}</a>
            <a href="#kako-radi">{t('nav.howItWorks')}</a>
            <a href="#faq">{t('landing.faqShort')}</a>
          </div>

          <div className="landing-footer-links">
            <h4>{t('landing.toolsAndGames')}</h4>
            {toolsMenu.map((item) => (
              <Link to={item.to} key={item.to}>{item.label}</Link>
            ))}
            <Link to="/koji-si-igrac">{gamesMenu[1].label}</Link>
            <Link to="/nogomandala">{gamesMenu[2].label}</Link>
          </div>

          <div className="landing-footer-links">
            <h4>{t('landing.account')}</h4>
            <Link to="/login">{t('nav.login')}</Link>
            <Link to="/register">{t('nav.register')}</Link>
          </div>

          <div className="landing-footer-links">
            <h4>{t('landing.legal')}</h4>
            <Link to="/pravila-privatnosti">{t('landing.privacyRules')}</Link>
            <Link to="/uvjeti-koristenja">{t('landing.terms')}</Link>
            <Link to="/brisanje-racuna">{t('landing.deleteAccount')}</Link>
            <CookieSettingsButton />
          </div>

          <div className="landing-footer-bottom">
            <span className="landing-footer-copy">
              © {new Date().getFullYear()} StatArena · statarena.app
            </span>
            <span className="landing-footer-ext">
              <a
                href="https://hr.wikipedia.org/wiki/Nogomet"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('landing.footballWiki')}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://hns-cff.hr/"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('landing.footballFederation')}
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
