import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import Snowfall from './Snowfall';
import './LandingPitch.css';
import './AuthPage.css';

// Samo izgled: teren i zaglavlje oko obrasca. Logika prijave i registracije
// ostaje u komponentama koje se predaju kao children.
const AuthPage = ({ children, footer }) => {
  const { t } = useTranslation();

  return (
    <div className="lp lp-auth">
      <Snowfall />
      <header className="lp-nav">
        <div className="lp-wrap">
          <Link to="/" className="lp-brand">
            <span role="img" aria-label={t('common.brandBall')}>⚽</span>
            StatArena
          </Link>
          <LanguageSwitcher />
        </div>
      </header>
      <main className="lp-auth-main">
        <div className="lp-auth-card">{children}</div>
        {footer && <p className="lp-auth-footer">{footer}</p>}
      </main>
    </div>
  );
};

export default AuthPage;
