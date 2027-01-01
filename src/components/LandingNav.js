import React, { useEffect, useState } from 'react';
import { Link, NavLink, useHistory, useLocation } from 'react-router-dom';
import { useTranslation } from '../contexts/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import NavDropdown from './NavDropdown';

const TOOL_ROUTES = ['/generator-timova', '/zdrijeb-online', '/raspored-turnira', '/semafor-online'];
const TOOL_ICONS = ['🎲', '🔮', '📅', '⏱️'];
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

// Isti izbornik za naslovnu, popis timova i javne stranice tima.
// Koristi se unutar .lp stranice.
const LandingNav = () => {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation();
  const { action } = useHistory();
  const [open, setOpen] = useState(false);
  const toolsMenu = getToolsMenu(t);
  const gamesMenu = getGamesMenu(t);

  // Nova stranica počinje od vrha; tipka "natrag" zadržava staro mjesto.
  useEffect(() => {
    setOpen(false);
    if (!hash && action !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash, action]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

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
          <NavDropdown label={t('nav.tools')} items={toolsMenu} />
          <NavDropdown label={t('nav.games')} items={gamesMenu} />
          <LanguageSwitcher />
          <Link to="/login" className="lp-nav-login">{t('nav.login')}</Link>
          <Link to="/register" className="lp-btn">{t('nav.registerCta')}</Link>
          <button
            type="button"
            className="lp-menu-btn"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="lp-menu"
            aria-label={t('nav.menu')}
          >
            <span aria-hidden="true">{open ? '✕' : '☰'}</span>
          </button>
        </nav>
      </div>

      {open && (
        <nav
          id="lp-menu"
          className="lp-menu"
          aria-label={t('nav.menu')}
          onClick={(e) => { if (e.target.closest('a')) setOpen(false); }}
        >
          <Link to="/">{t('nav.home')}</Link>
          <NavLink to="/directory">{t('nav.teams')}</NavLink>
          <Link to="/#mogucnosti">{t('nav.features')}</Link>
          <Link to="/#kako-radi">{t('nav.howItWorks')}</Link>
          <p>{t('nav.tools')}</p>
          {toolsMenu.map((item) => <Link to={item.to} key={item.to}>{item.label}</Link>)}
          <p>{t('nav.games')}</p>
          {gamesMenu.map((item) => <Link to={item.to} key={item.to}>{item.label}</Link>)}
          <p>{t('landing.account')}</p>
          <Link to="/login">{t('nav.login')}</Link>
          <Link to="/register">{t('nav.registerCta')}</Link>
        </nav>
      )}
    </header>
  );
};

export default LandingNav;
