/* eslint-disable jsx-a11y/accessible-emoji */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import './Nogomandala.css';
import { useSeo } from '../hooks/useSeo';
import NavDropdown from './NavDropdown';
import {
  PLAYERS,
  pickDailyPlayer,
  puzzleNumber,
  buildComparison,
  searchPlayers,
  findPlayerByName,
  isWinningGuess,
  calcAge,
} from '../data/nogomandalaPlayers';

const TOOLS_MENU = [
  {
    to: '/generator-timova',
    label: 'Generator timova',
    icon: '🎲',
    description: 'Nasumična podjela igrača u timove - bez registracije.',
  },
  {
    to: '/raspored-turnira',
    label: 'Raspored turnira',
    icon: '📅',
    description: 'Generator rasporeda svi protiv svih i kup sustav.',
  },
  {
    to: '/semafor-online',
    label: 'Online semafor',
    icon: '⏱️',
    description: 'Digitalni semafor s timerom, rezultatom i kartonima.',
  },
];

const GAMES_MENU = [
  {
    to: '/penalty-shootout',
    label: 'Penalty shootout',
    icon: '🥅',
    description: 'Simulator jedanaesteraca - pucaj i brani protiv kompjutera.',
  },
  {
    to: '/koji-si-igrac',
    label: 'Koji si tip igrača?',
    icon: '⚽',
    description: 'Quiz - otkrij kojeg poznatog nogometaša najviše podsjećaš.',
  },
  {
    to: '/nogomandala',
    label: 'Nogomandala',
    icon: '🎯',
    description: 'Pogodi tajnog nogometaša u 8 pokušaja - novi puzzle svaki dan.',
  },
];

const MAX_GUESSES = 8;
const STORAGE_KEY = 'nogomandala-state-v1';

const LABELS = {
  klub: 'Klub',
  liga: 'Liga',
  pozicija: 'Pozicija',
  nacionalnost: 'Nacionalnost',
  dob: 'Dob',
  brojDresa: 'Broj',
  visinaCm: 'Visina',
};

const ATTRS = ['klub', 'liga', 'pozicija', 'nacionalnost', 'dob', 'brojDresa', 'visinaCm'];

function todayKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // ignore
  }
}

function matchEmoji(match, dir) {
  if (match === 'eq') return '🟩';
  if (match === 'near') {
    if (dir === 'up') return '🟨🔼';
    if (dir === 'down') return '🟨🔽';
    return '🟨';
  }
  if (dir === 'up') return '⬜🔼';
  if (dir === 'down') return '⬜🔽';
  return '⬜';
}

function buildShareString(history, target, num, won) {
  const head = `Nogomandala #${num} – ${won ? `${history.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`} ⚽`;
  const rows = history.map((h) => {
    const c = h.cmp;
    return ATTRS.map((attr) => {
      const cell = c[attr];
      return matchEmoji(cell.match, cell.dir);
    }).join('');
  });
  return `${head}\n\n${rows.join('\n')}\n\nigraj na: statarena.app/nogomandala`;
}

const Nogomandala = () => {
  useSeo({
    title: 'Nogomandala - pogodi nogometaša | StatArena',
    description:
      'Nogomandala je dnevna nogometna zagonetka. Pogodi tajnog igrača u 8 pokušaja. Novi puzzle svaki dan, besplatno bez registracije.',
    canonical: 'https://statarena.app/nogomandala',
    robots: 'index, follow',
    ogUrl: 'https://statarena.app/nogomandala',
  });

  const today = useMemo(() => new Date(), []);
  const dayKey = useMemo(() => todayKey(today), [today]);
  const target = useMemo(() => pickDailyPlayer(today), [today]);
  const num = useMemo(() => puzzleNumber(today), [today]);

  const [query, setQuery] = useState('');
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState('playing'); // 'playing' | 'won' | 'lost'
  const [error, setError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);

  // Učitaj iz localStorage za današnji dan
  useEffect(() => {
    const saved = loadState();
    if (saved && saved.dayKey === dayKey) {
      setHistory(saved.history || []);
      setStatus(saved.status || 'playing');
    } else {
      setHistory([]);
      setStatus('playing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  // Spremi u localStorage
  useEffect(() => {
    saveState({ dayKey, history, status });
  }, [dayKey, history, status]);

  const suggestions = useMemo(() => {
    if (!query || query.length < 1) return [];
    const guessed = new Set(history.map((h) => h.player.id));
    return searchPlayers(query, 8).filter((p) => !guessed.has(p.id));
  }, [query, history]);

  const submitGuess = useCallback(
    (player) => {
      if (status !== 'playing') return;
      if (!player) {
        setError('Nije pronađen igrač s tim imenom.');
        return;
      }
      if (history.some((h) => h.player.id === player.id)) {
        setError('Već si pokušao s tim igračem.');
        return;
      }
      setError('');
      const cmp = buildComparison(player, target, today);
      const newHistory = [...history, { player, cmp }];
      setHistory(newHistory);
      setQuery('');
      setShowSuggestions(false);
      setActiveIdx(-1);

      if (isWinningGuess(player, target)) {
        setStatus('won');
      } else if (newHistory.length >= MAX_GUESSES) {
        setStatus('lost');
      }
    },
    [history, status, target, today],
  );

  const handleKeyDown = (e) => {
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        return;
      }
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (showSuggestions && activeIdx >= 0 && suggestions[activeIdx]) {
        submitGuess(suggestions[activeIdx]);
      } else if (suggestions[0]) {
        submitGuess(suggestions[0]);
      } else if (query.trim()) {
        const p = findPlayerByName(query.trim());
        if (p) submitGuess(p);
        else setError('Nije pronađen igrač. Pokušaj drugačije ime.');
      }
    }
  };

  const handleShare = async () => {
    const text = buildShareString(history, target, num, status === 'won');
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch (e) {
      // ignore - fallback below
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch (e) {
      // last resort - prompt
      window.prompt('Kopiraj rezultat:', text);
    }
  };

  const remaining = MAX_GUESSES - history.length;

  return (
    <div className="landing nogomandala-page">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-logo" style={{ textDecoration: 'none' }}>
            <span className="landing-logo-mark" role="img" aria-label="Nogometna lopta">⚽</span>
            <span className="landing-logo-text">StatArena</span>
          </Link>
          <nav className="landing-nav-links">
            <Link to="/">Početna</Link>
            <NavDropdown label="Alati" items={TOOLS_MENU} />
            <NavDropdown label="Igre" items={GAMES_MENU} />
            <Link to="/login" className="landing-nav-login">Prijava</Link>
            <Link to="/register" className="btn btn-primary landing-nav-cta">
              Registriraj se
            </Link>
          </nav>
        </div>
      </header>

      <main className="nogomandala-shell">
        <div className="nogomandala-header">
          <h1>Nogomandala</h1>
          <p>
            Pogodi tajnog nogometaša u <strong>8 pokušaja</strong>. Svaki dan
            novi igrač. Boje ti govore koliko si blizu: zelena = točno, žuta =
            blizu, siva = krivo. Strelice za skalarne vrijednosti pokazuju je li
            tajni igrač viši, stariji ili ima veći broj.
          </p>
          <div className="nogomandala-meta">
            <span>Puzzle #{num}</span>
            <span>·</span>
            <span>{dayKey}</span>
            <span>·</span>
            <span>{PLAYERS.length} igrača u bazi</span>
          </div>
        </div>

        <div className="nogomandala-board">
          {status === 'playing' && (
            <div className="nogomandala-input-wrap">
              <div className="nogomandala-input-row">
                <input
                  ref={inputRef}
                  type="text"
                  className="nogomandala-input"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                    setActiveIdx(-1);
                    setError('');
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => {
                    // delay to allow click
                    setTimeout(() => setShowSuggestions(false), 150);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Upiši ime igrača (npr. Modrić, Livaja, Messi)..."
                  autoComplete="off"
                  aria-label="Ime igrača"
                />
                <button
                  type="button"
                  className="btn btn-primary nogomandala-submit"
                  onClick={() => {
                    if (suggestions[0]) submitGuess(suggestions[0]);
                    else if (query.trim()) {
                      const p = findPlayerByName(query.trim());
                      if (p) submitGuess(p);
                      else setError('Nije pronađen igrač. Pokušaj drugačije ime.');
                    }
                  }}
                  disabled={!query.trim()}
                >
                  Pogodi
                </button>
              </div>

              {showSuggestions && suggestions.length > 0 && (
                <ul className="nogomandala-suggestions" role="listbox">
                  {suggestions.map((p, idx) => (
                    <li
                      key={p.id}
                      className={`nogomandala-suggestion ${idx === activeIdx ? 'is-active' : ''}`}
                      role="option"
                      aria-selected={idx === activeIdx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        submitGuess(p);
                      }}
                      onMouseEnter={() => setActiveIdx(idx)}
                    >
                      <span className="suggestion-name">{p.ime}</span>
                      <span className="suggestion-club">{p.klub}</span>
                    </li>
                  ))}
                </ul>
              )}

              {error && <div className="nogomandala-error">{error}</div>}
              <div className="nogomandala-remaining">
                Preostalo pokušaja: <strong>{remaining}</strong>
              </div>
            </div>
          )}

          {status !== 'playing' && (
            <div className={`nogomandala-result is-${status}`}>
              {status === 'won' ? (
                <>
                  <h2>🏆 Bravo!</h2>
                  <p>
                    Pogodio si <strong>{target.ime}</strong> u {history.length}/{MAX_GUESSES} pokušaja.
                  </p>
                </>
              ) : (
                <>
                  <h2>Game over</h2>
                  <p>
                    Tajni igrač je bio: <strong>{target.ime}</strong> ({target.klub}).
                    Sutra novi puzzle!
                  </p>
                </>
              )}
              <div className="nogomandala-actions">
                <button type="button" className="btn btn-primary" onClick={handleShare}>
                  {copied ? 'Kopirano! ✓' : 'Podijeli rezultat'}
                </button>
                <Link to="/" className="btn">Početna</Link>
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="nogomandala-table-wrap">
              <table className="nogomandala-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Igrač</th>
                    <th>Klub</th>
                    <th>Liga</th>
                    <th>Pozicija</th>
                    <th>Nacionalnost</th>
                    <th>Dob</th>
                    <th>Broj</th>
                    <th>Visina</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h, i) => (
                    <tr key={i}>
                      <td className="cell-num">{i + 1}</td>
                      <td className="cell-name">{h.player.ime}</td>
                      {ATTRS.map((attr) => {
                        const cell = h.cmp[attr];
                        const cls = `cell cell-${cell.match}`;
                        let arrow = '';
                        if (cell.dir === 'up') arrow = ' ▲';
                        else if (cell.dir === 'down') arrow = ' ▼';
                        return (
                          <td key={attr} className={cls}>
                            <span className="cell-val">{cell.value}</span>
                            {cell.match !== 'eq' && cell.dir && (
                              <span className="cell-arrow" aria-hidden="true">{arrow}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <section className="nogomandala-howto">
          <h2>Kako se igra?</h2>
          <ol>
            <li>Upiši ime nogometaša koji misliš da je tajni igrač.</li>
            <li>
              Sustav usporedi <strong>klub, ligu, poziciju, nacionalnost, dob, broj
              dresa i visinu</strong>.
            </li>
            <li>
              <span className="legend-dot legend-eq" /> <strong>Zeleno</strong> = točno.{' '}
              <span className="legend-dot legend-near" /> <strong>Žuto</strong> = blizu
              (susjedna pozicija, isti kontinent, ±2 godine, ±3 broj/cm).{' '}
              <span className="legend-dot legend-no" /> <strong>Sivo</strong> = krivo.
            </li>
            <li>Strelica gore (▲) znači da tajni igrač ima <em>veću</em> vrijednost.</li>
            <li>Imaš 8 pokušaja. Sutra u ponoć novi puzzle.</li>
          </ol>
        </section>
      </main>
    </div>
  );
};

export default Nogomandala;
