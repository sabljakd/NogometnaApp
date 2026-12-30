import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useTranslation } from '../contexts/LanguageContext';
import LandingNav from './LandingNav';
import Snowfall from './Snowfall';
import './LandingPitch.css';
import './TeamPage.css';

// Ime tima na vrhu svih stranica tima. Podatke čita iz TeamContexta, koji ih je
// već dohvatio.
export const TeamHead = ({ backTo, backLabel, tabs = false }) => {
  const { t } = useTranslation();
  const { slug, teamData, slugMeta, loading, error, locked } = useTeam();
  const base = `/t/${slug}`;

  if (loading || error || !slug) return null;

  return (
    <header className="lp-team-head">
      <Link to={backTo} className="lp-link">← {backLabel}</Link>
      <h1>{teamData?.name || slugMeta?.teamName || slug}</h1>
      {!locked && teamData?.description && <p>{teamData.description}</p>}
      {!locked && tabs && (
        <nav className="lp-team-tabs" aria-label={t('nav.teamPages')}>
          <NavLink exact to={base}>{t('nav.teamHome')}</NavLink>
          <NavLink to={`${base}/leaderboard`}>{t('nav.leaderboard')}</NavLink>
          <NavLink to={`${base}/division`}>{t('nav.division')}</NavLink>
        </nav>
      )}
    </header>
  );
};

// Samo izgled: izbornik i zaglavlje oko javnih stranica tima.
const TeamPage = ({ children }) => {
  const { t } = useTranslation();

  return (
    <div className="lp lp-team">
      <Snowfall />
      <LandingNav />
      <main className="lp-wrap">
        <TeamHead backTo="/directory" backLabel={t('nav.allTeams')} tabs />
        <div className="lp-team-body">{children}</div>
      </main>
    </div>
  );
};

export default TeamPage;
