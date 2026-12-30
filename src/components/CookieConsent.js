import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';
import {
  applyConsent,
  onCookieSettingsOpen,
  openCookieSettings,
  readConsent,
  saveConsent,
} from '../utils/cookieConsent';
import './CookieConsent.css';

export const CookieSettingsButton = () => {
  const { t } = useTranslation();
  return (
    <button type="button" className="cookie-settings-btn" onClick={openCookieSettings}>
      {t('cookies.settings')}
    </button>
  );
};

const CookieConsent = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(() => readConsent() === null);

  useEffect(() => {
    applyConsent(readConsent());
    return onCookieSettingsOpen(() => setOpen(true));
  }, []);

  if (!open) return null;

  const choose = (choice) => {
    saveConsent(choice);
    setOpen(false);
  };

  return (
    <section className="cookie-consent" aria-label={t('cookies.title')}>
      <div>
        <h2>{t('cookies.title')}</h2>
        <p>
          {t('cookies.text')}{' '}
          <Link to="/pravila-privatnosti">{t('landing.privacyRules')}</Link>
        </p>
      </div>
      <div className="cookie-consent-actions">
        <button type="button" onClick={() => choose('rejected')}>{t('cookies.reject')}</button>
        <button type="button" onClick={() => choose('accepted')}>{t('cookies.accept')}</button>
      </div>
    </section>
  );
};

export default CookieConsent;
