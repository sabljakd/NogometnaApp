import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useTranslation } from '../contexts/LanguageContext';
import LandingNav from './LandingNav';
import Snowfall from './Snowfall';
import './LandingPitch.css';
import './TeamPage.css';

// Samo izgled: izbornik, ime tima i kartice oko javnih stranica tima.
// Podatke o timu čita iz TeamContexta, koji ih je već dohvatio.
const TeamPage = ({ children }) => {
  const { t } = useTranslation();
  const { slug, teamData, slugMeta, loading, error, locked } = useTeam();
  const base = `/t/${slug}`;

  return (
    <div className="lp lp-team">
      <Snowfall />
      <LandingNav />
      <main className="lp-wrap">
        {!loading && !error && (
          <header className="lp-team-head">
            <Link to="/directory" className="lp-link">← {t('nav.allTeams')}</Link>
            <h1>{teamData?.name || slugMeta?.teamName || slug}</h1>
            {!locked && teamData?.description && <p>{teamData.description}</p>}
            {!locked && (
              <nav className="lp-team-tabs" aria-label={t('nav.teamPages')}>
                <NavLink exact to={base}>{t('nav.teamHome')}</NavLink>
                <NavLink to={`${base}/leaderboard`}>{t('nav.leaderboard')}</NavLink>
                <NavLink to={`${base}/division`}>{t('nav.division')}</NavLink>
              </nav>
            )}
          </header>
        )}
        <div className="lp-team-body">{children}</div>
      </main>
    </div>
  );
};

export default TeamPage;
