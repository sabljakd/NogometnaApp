import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import './GeneratorTimova.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useTranslation } from '../contexts/LanguageContext';
import {
  DEFAULT_STRENGTH, MAX_TEAMS, averageStrength, findDuplicates, formatTeams, movePlayer, nameKey,
  parseNames, splitByStrength, splitRandom, swapPlayers, uniqueNames,
} from '../utils/teamSplit';
import FaqItem from './FaqItem';
import PublicPageNav from './PublicPageNav';
import VisitCounter from './VisitCounter';
import TEXT from './generatorTimovaText';

const STORAGE_KEY = 'statarena-generator';
const EXAMPLE = ['Ivan', 'Marko', 'Luka', 'Petar', 'Tomislav', 'Ante', 'Josip', 'Mate', 'Filip', 'Domagoj'];
const STRENGTHS = [1, 2, 3, 4, 5];
const TEAM_COUNTS = Array.from({ length: MAX_TEAMS - 1 }, (_, i) => i + 2);

// Boja zaglavlja ekipe i teksta na njoj.
const TEAM_COLORS = [
  ['#ff8a2b', '#0c2416'],
  ['#0c2416', '#ffffff'],
  ['#1f6aa8', '#ffffff'],
  ['#ffd23f', '#0c2416'],
  ['#b3261e', '#ffffff'],
  ['#6a4bb5', '#ffffff'],
  ['#7fd6c2', '#0c2416'],
  ['#8a5a2b', '#ffffff'],
];

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Generator timova',
  url: 'https://statarena.app/generator-timova',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  description: 'Besplatni generator timova: nasumična podjela igrača ili podjednako jake ekipe po jačini.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Generator timova', item: 'https://statarena.app/generator-timova' },
  ],
};

// Popis ostaje u ovom pregledniku, da ga ne treba upisivati svaki tjedan.
const loadSaved = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {};
    return {
      text: typeof saved.text === 'string' ? saved.text : '',
      teamCount: TEAM_COUNTS.includes(saved.teamCount) ? saved.teamCount : 2,
      byStrength: saved.byStrength === true,
      strengths: saved.strengths && typeof saved.strengths === 'object' ? saved.strengths : {},
    };
  } catch (e) {
    return { text: '', teamCount: 2, byStrength: false, strengths: {} };
  }
};

const GeneratorTimova = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/generator-timova');
  useJsonLd('generator-software', SOFTWARE_JSONLD);
  useJsonLd('generator-breadcrumb', BREADCRUMB_JSONLD);

  const [saved] = useState(loadSaved);
  const [namesText, setNamesText] = useState(saved.text);
  const [teamCount, setTeamCount] = useState(saved.teamCount);
  const [byStrength, setByStrength] = useState(saved.byStrength);
  const [strengths, setStrengths] = useState(saved.strengths);
  const [teams, setTeams] = useState([]);
  const [teamNames, setTeamNames] = useState({});
  const [showAverage, setShowAverage] = useState(false);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const resultsRef = useRef(null);
  const inputRef = useRef(null);

  const names = useMemo(() => parseNames(namesText), [namesText]);
  const duplicates = useMemo(() => findDuplicates(names), [names]);
  const strengthOf = (name) => {
    const value = strengths[nameKey(name)];
    return STRENGTHS.includes(value) ? value : DEFAULT_STRENGTH;
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ text: namesText, teamCount, byStrength, strengths }));
    } catch (e) {
      // Bez pohrane alat i dalje radi, samo ne pamti popis.
    }
  }, [namesText, teamCount, byStrength, strengths]);

  useEffect(() => {
    if (scrollTick === 0 || !resultsRef.current) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsRef.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }, [scrollTick]);

  const nameOfTeam = (index) => (teamNames[index] || '').trim() || `${text.team} ${index + 1}`;

  const generate = () => {
    setCopied(false);
    setSelected(null);
    if (names.length < 2 || teamCount > names.length) {
      setError(names.length < 2 ? text.tooFew : text.tooManyTeams(names.length, teamCount));
      setTeams([]);
      if (inputRef.current) inputRef.current.focus();
      return false;
    }
    setError('');
    const players = names.map((name, id) => ({ id, name, strength: strengthOf(name) }));
    setTeams(byStrength ? splitByStrength(players, teamCount) : splitRandom(players, teamCount));
    setShowAverage(byStrength);
    return true;
  };

  const handleGenerate = () => {
    if (generate()) setScrollTick((tick) => tick + 1);
  };

  const handleClear = () => {
    setNamesText('');
    setStrengths({});
    setTeams([]);
    setTeamNames({});
    setSelected(null);
    setError('');
  };

  const selectPlayer = (team, index) => {
    setCopied(false);
    if (!selected || (selected.team === team && selected.index !== index)) {
      setSelected({ team, index });
      return;
    }
    if (selected.team !== team) setTeams(swapPlayers(teams, selected, { team, index }));
    setSelected(null);
  };

  const moveSelected = (team) => {
    setCopied(false);
    setTeams(movePlayer(teams, selected, team));
    setSelected(null);
  };

  const shareText = (bold) =>
    formatTeams(teams, teams.map((_, i) => nameOfTeam(i)), 'statarena.app/generator-timova', bold);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(''));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(text.copyFailed);
    }
  };

  const selectedName = selected ? teams[selected.team][selected.index].name : '';

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />

      <section className="landing-hero gt-hero">
        <h1 className="landing-hero-title">{text.title}</h1>
        <p className="landing-hero-subtitle">{text.lead}</p>
      </section>

      <section className="gt-tool-section">
        <div className="gt-tool">
          <div className="gt-tool-grid">
            <div className="gt-input-col">
              <label htmlFor="gt-names" className="gt-label">{text.names}</label>
              <textarea
                id="gt-names"
                ref={inputRef}
                className="gt-textarea"
                placeholder={text.placeholder}
                value={namesText}
                onChange={(e) => { setNamesText(e.target.value); setError(''); }}
                rows={9}
                aria-describedby="gt-hint"
              />
              <div className="gt-counter">
                <strong aria-live="polite">{text.players(names.length)}</strong>
                {namesText ? (
                  <button type="button" className="gt-link-btn" onClick={handleClear}>{text.clear}</button>
                ) : (
                  <button type="button" className="gt-link-btn" onClick={() => { setNamesText(EXAMPLE.join('\n')); setError(''); }}>
                    {text.example}
                  </button>
                )}
              </div>
              <p id="gt-hint" className="tg-hint">{text.hint}</p>
              {duplicates.length > 0 && (
                <p className="tg-notice" role="status">
                  {text.duplicates(duplicates)}{' '}
                  <button type="button" className="gt-link-btn" onClick={() => setNamesText(uniqueNames(names).join('\n'))}>
                    {text.removeDuplicates}
                  </button>
                </p>
              )}
            </div>

            <div className="gt-controls-col">
              <fieldset className="tg-field">
                <legend className="gt-label">{text.mode}</legend>
                <div className="tg-modes">
                  {[false, true].map((value) => (
                    <button
                      key={String(value)}
                      type="button"
                      className={`gt-team-btn ${byStrength === value ? 'active' : ''}`}
                      onClick={() => setByStrength(value)}
                      aria-pressed={byStrength === value}
                    >
                      {value ? text.byStrength : text.random}
                    </button>
                  ))}
                </div>
                <p className="tg-hint">{byStrength ? text.byStrengthHint : text.randomHint}</p>
              </fieldset>

              <fieldset className="tg-field">
                <legend className="gt-label">{text.teamCount}</legend>
                <div className="tg-counts">
                  {TEAM_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`gt-team-btn ${teamCount === n ? 'active' : ''}`}
                      onClick={() => { setTeamCount(n); setError(''); }}
                      aria-pressed={teamCount === n}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {names.length >= teamCount && <p className="tg-hint">{text.perTeam(names.length, teamCount)}</p>}
              </fieldset>

              {!byStrength && (
                <button type="button" className="btn btn-primary btn-lg gt-generate-btn" onClick={handleGenerate}>
                  {text.generate}
                </button>
              )}
              {!byStrength && error && <div className="gt-error" role="alert">{error}</div>}
            </div>
          </div>

          {byStrength && (
            <div className="tg-strength">
              <h2>{text.strengthTitle}</h2>
              <p className="tg-hint">{names.length > 0 ? text.strengthHint : text.strengthEmpty}</p>
              <ul>
                {uniqueNames(names).map((name) => (
                  <li key={nameKey(name)}>
                    <span>{name}</span>
                    <div role="group" aria-label={text.strengthOf(name)}>
                      {STRENGTHS.map((value) => (
                        <button
                          key={value}
                          type="button"
                          className={strengthOf(name) === value ? 'active' : ''}
                          onClick={() => setStrengths({ ...strengths, [nameKey(name)]: value })}
                          aria-pressed={strengthOf(name) === value}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-primary btn-lg gt-generate-btn" onClick={handleGenerate}>
                {text.generate}
              </button>
              {error && <div className="gt-error" role="alert">{error}</div>}
            </div>
          )}
        </div>

        {teams.length > 0 && (
          <div className="gt-results tg-results" ref={resultsRef}>
            <div className="gt-results-header">
              <h2>{text.resultTitle}</h2>
              <div className="gt-results-actions">
                <button type="button" className="btn btn-primary" onClick={generate}>{text.again}</button>
                <button type="button" className="btn btn-secondary" onClick={handleCopy}>
                  {copied ? text.copied : text.copy}
                </button>
                <a
                  className="btn btn-secondary"
                  href={`https://wa.me/?text=${encodeURIComponent(shareText('*'))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {text.whatsapp}
                </a>
              </div>
            </div>
            <p className="tg-swap-hint" role="status">
              {selected ? text.swapSelected(selectedName) : text.swapHint}
            </p>

            <div className="tg-teams">
              {teams.map((team, t) => {
                const [background, color] = TEAM_COLORS[t];
                return (
                  <section key={t} className="tg-team" aria-label={nameOfTeam(t)}>
                    <header style={{ background, color }}>
                      <input
                        value={teamNames[t] === undefined ? `${text.team} ${t + 1}` : teamNames[t]}
                        onChange={(e) => { setTeamNames({ ...teamNames, [t]: e.target.value }); setCopied(false); }}
                        maxLength={24}
                        aria-label={text.teamName(t + 1)}
                      />
                      <span>
                        {showAverage && team.length > 0
                          ? text.average(averageStrength(team).toFixed(1).replace('.', language === 'hr' ? ',' : '.'))
                          : text.players(team.length)}
                      </span>
                    </header>
                    <ul>
                      {team.map((player, i) => {
                        const active = Boolean(selected) && selected.team === t && selected.index === i;
                        return (
                          <li key={player.id}>
                            <button
                              type="button"
                              className={active ? 'active' : ''}
                              onClick={() => selectPlayer(t, i)}
                              aria-pressed={active}
                            >
                              <span>{player.name}</span>
                              {showAverage && <small>{player.strength}</small>}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    {selected && selected.team !== t && (
                      <button type="button" className="tg-move" onClick={() => moveSelected(t)}>
                        {text.moveHere(selectedName)}
                      </button>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="landing-section">
        <div className="section-header landing-section-header">
          <h2>{text.howTitle}</h2>
        </div>
        <ol className="tg-steps">
          {text.steps.map(([title, body], i) => (
            <li key={title} className="landing-step">
              <div className="landing-step-num" aria-hidden="true">{i + 1}</div>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section tg-text">
        <h2>{text.fairTitle}</h2>
        {text.fair.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <p>
          {text.eloLink[0]}
          <Link to="/podjela-ekipa-elo">{text.eloLink[1]}</Link>
          {text.eloLink[2]}
        </p>
      </section>

      <section className="landing-section">
        <div className="section-header landing-section-header">
          <h2>{text.usesTitle}</h2>
        </div>
        <div className="landing-features">
          {text.uses.map(([title, body]) => (
            <article key={title} className="landing-feature">
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="faq" className="landing-section">
        <div className="section-header landing-section-header">
          <h2>{text.faqTitle}</h2>
        </div>
        <div className="faq-list">
          {text.faqs.map(([question, answer]) => (
            <FaqItem key={question} question={question}><p>{answer}</p></FaqItem>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <h2>{text.ctaTitle}</h2>
        <p>{text.ctaText}</p>
        <div className="landing-cta-actions">
          <Link to="/register" className="btn btn-primary btn-lg">{text.cta}</Link>
          <Link to="/" className="btn btn-secondary btn-lg">{text.more}</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <span className="landing-logo-mark" role="img" aria-label={text.ball}>⚽</span>
            <span className="landing-logo-text">StatArena</span>
            <span className="landing-footer-tag">{text.footerTag}</span>
          </div>
          <div className="landing-footer-links">
            {text.footer.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
          </div>
          <div className="landing-footer-copy">© {new Date().getFullYear()} StatArena · statarena.app<VisitCounter /></div>
        </div>
      </footer>
    </div>
  );
};

export default GeneratorTimova;
