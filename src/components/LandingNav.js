import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import NavDropdown from './NavDropdown';

const TOOL_ROUTES = ['/generator-timova', '/raspored-turnira', '/semafor-online'];
const TOOL_ICONS = ['🎲', '📅', '⏱️'];
const GAME_ROUTES = ['/penalty-shootout', '/koji-si-igrac', '/nogomandala'];
const GAME_ICONS = ['11', '⚽', '🎯'];

const buildMenu = (items, routes, icons) =>
  items.map(([label, description], index) => ({
    to: routes[index],
    icon: icons[index],
    label,
    description,
  }));

export const getToolsMenu = (t) => buildMenu(t('landing.toolsMenu'), TOOL_ROUTES, TOOL_ICONS);
export const getGamesMenu = (t) => buildMenu(t('landing.gamesMenu'), GAME_ROUTES, GAME_ICONS);

// Isti izbornik za naslovnu i popis timova. Koristi se unutar .lp stranice.
const LandingNav = () => {
  const { t } = useTranslation();

  return (
    <header className="lp-nav">
      <div className="lp-wrap">
        <Link to="/" className="lp-brand">
          <span role="img" aria-label={t('common.brandBall')}>⚽</span>
          StatArena
        </Link>
        <nav>
          <Link to="/#mogucnosti" className="lp-nav-wide">{t('nav.features')}</Link>
          <Link to="/#kako-radi" className="lp-nav-wide">{t('nav.howItWorks')}</Link>
          <NavLink to="/directory" className="lp-nav-wide">{t('nav.teams')}</NavLink>
          <NavDropdown label={t('nav.tools')} items={getToolsMenu(t)} />
          <NavDropdown label={t('nav.games')} items={getGamesMenu(t)} />
          <LanguageSwitcher />
          <Link to="/login">{t('nav.login')}</Link>
          <Link to="/register" className="lp-btn">{t('nav.registerCta')}</Link>
        </nav>
      </div>
    </header>
  );
};

export default LandingNav;
