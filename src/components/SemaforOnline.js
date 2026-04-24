import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import './SemaforOnline.css';
import { useSeo } from '../hooks/useSeo';
import NavDropdown from './NavDropdown';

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

const TEAM_COLORS = [
  '#00f5a0',
  '#38bdf8',
  '#facc15',
  '#fb7185',
  '#a78bfa',
  '#f97316',
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const formatTime = (seconds) => {
  const safeSeconds = Math.max(0, seconds);
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const playHorn = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
    gain.connect(ctx.destination);

    [220, 185].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.18);
      osc.connect(gain);
      osc.start(ctx.currentTime + index * 0.18);
      osc.stop(ctx.currentTime + 0.9);
    });

    setTimeout(() => ctx.close(), 1200);
  } catch (error) {
    console.warn('Zvuk semafora nije dostupan:', error);
  }
};

const SemaforOnline = () => {
  useSeo({
    title: 'Online semafor za nogomet - brojač vremena i rezultat | StatArena',
    description:
      'Besplatni online semafor za nogomet. Pokreni timer, prati rezultat, kartone i poluvrijeme na mobitelu, tabletu ili TV-u pored terena.',
    canonical: 'https://statarena.app/semafor-online',
    robots: 'index, follow, max-image-preview:large',
    ogUrl: 'https://statarena.app/semafor-online',
    ogTitle: 'Online semafor za nogomet',
    ogDescription:
      'Digitalni semafor s timerom, rezultatom i kartonima. Radi full-screen na TV-u, tabletu i mobitelu.',
  });

  const boardRef = useRef(null);
  const [teamAName, setTeamAName] = useState('Domaci');
  const [teamBName, setTeamBName] = useState('Gosti');
  const [teamAColor, setTeamAColor] = useState(TEAM_COLORS[0]);
  const [teamBColor, setTeamBColor] = useState(TEAM_COLORS[1]);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [yellowA, setYellowA] = useState(0);
  const [yellowB, setYellowB] = useState(0);
  const [redA, setRedA] = useState(0);
  const [redB, setRedB] = useState(0);
  const [period, setPeriod] = useState(1);
  const [minutes, setMinutes] = useState(20);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);
  const [running, setRunning] = useState(false);
  const [countDirection, setCountDirection] = useState('down');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const maxSeconds = useMemo(() => clamp(Number(minutes) || 1, 1, 120) * 60, [minutes]);
  const isFullscreen = Boolean(document.fullscreenElement);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (countDirection === 'up') {
          const next = current + 1;
          if (next >= maxSeconds) {
            window.clearInterval(timer);
            setRunning(false);
            if (soundEnabled) playHorn();
            return maxSeconds;
          }
          return next;
        }

        const next = current - 1;
        if (next <= 0) {
          window.clearInterval(timer);
          setRunning(false);
          if (soundEnabled) playHorn();
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [countDirection, maxSeconds, running, soundEnabled]);

  useEffect(() => {
    setSecondsLeft(countDirection === 'up' ? 0 : maxSeconds);
    setRunning(false);
  }, [countDirection, maxSeconds]);

  const adjustScore = (team, delta) => {
    if (team === 'a') setScoreA((value) => Math.max(0, value + delta));
    else setScoreB((value) => Math.max(0, value + delta));
  };

  const resetMatch = () => {
    setRunning(false);
    setScoreA(0);
    setScoreB(0);
    setYellowA(0);
    setYellowB(0);
    setRedA(0);
    setRedB(0);
    setPeriod(1);
    setSecondsLeft(countDirection === 'up' ? 0 : maxSeconds);
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(countDirection === 'up' ? 0 : maxSeconds);
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (boardRef.current?.requestFullscreen) {
        await boardRef.current.requestFullscreen();
      }
    } catch (error) {
      console.warn('Fullscreen nije dostupan:', error);
    }
  };

  const timerProgress = maxSeconds > 0
    ? (countDirection === 'up'
      ? (secondsLeft / maxSeconds) * 100
      : ((maxSeconds - secondsLeft) / maxSeconds) * 100)
    : 0;

  return (
    <div className="landing scoreboard-page">
      <header className="landing-nav scoreboard-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="landing-logo" style={{ textDecoration: 'none' }}>
            <span className="landing-logo-mark" role="img" aria-label="Nogometna lopta">⚽</span>
            <span className="landing-logo-text">StatArena</span>
          </Link>
          <nav className="landing-nav-links">
            <Link to="/">Početna</Link>
            <NavDropdown label="Alati" items={TOOLS_MENU} />
            <Link to="/login" className="landing-nav-login">Prijava</Link>
            <Link to="/register" className="btn btn-primary landing-nav-cta">Registriraj se</Link>
          </nav>
        </div>
      </header>

      <main className="scoreboard-shell">
        <section
          className="scoreboard-stage"
          ref={boardRef}
          style={{
            '--team-a': teamAColor,
            '--team-b': teamBColor,
            '--timer-progress': `${timerProgress}%`,
          }}
        >
          <div className="scoreboard-topbar">
            <div>
              <span className="scoreboard-eyebrow">Online semafor</span>
              <h1>Digitalni semafor za nogomet</h1>
            </div>
            <button type="button" className="scoreboard-icon-btn" onClick={toggleFullscreen}>
              {isFullscreen ? 'Izađi iz full screena' : 'Full screen'}
            </button>
          </div>

          <div className="scoreboard-display">
            <div className="scoreboard-team scoreboard-team-a">
              <input
                value={teamAName}
                onChange={(e) => setTeamAName(e.target.value.slice(0, 24))}
                aria-label="Naziv domaće ekipe"
              />
              <div className="scoreboard-score">{scoreA}</div>
              <div className="scoreboard-score-controls">
                <button type="button" onClick={() => adjustScore('a', -1)}>-</button>
                <button type="button" onClick={() => adjustScore('a', 1)}>+</button>
              </div>
            </div>

            <div className="scoreboard-clock-panel">
              <div className="scoreboard-period">Poluvrijeme {period}</div>
              <div className={`scoreboard-clock ${secondsLeft <= 60 && countDirection === 'down' ? 'is-warning' : ''}`}>
                {formatTime(secondsLeft)}
              </div>
              <div className="scoreboard-progress">
                <span />
              </div>
              <div className="scoreboard-clock-actions">
                <button type="button" className="btn btn-primary" onClick={() => setRunning((value) => !value)}>
                  {running ? 'Pauza' : 'Start'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={resetTimer}>
                  Reset timer
                </button>
              </div>
            </div>

            <div className="scoreboard-team scoreboard-team-b">
              <input
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value.slice(0, 24))}
                aria-label="Naziv gostujuće ekipe"
              />
              <div className="scoreboard-score">{scoreB}</div>
              <div className="scoreboard-score-controls">
                <button type="button" onClick={() => adjustScore('b', -1)}>-</button>
                <button type="button" onClick={() => adjustScore('b', 1)}>+</button>
              </div>
            </div>
          </div>

          <div className="scoreboard-cards-row">
            <div className="scoreboard-card-controls">
              <span>{teamAName}</span>
              <button type="button" className="yellow-card" onClick={() => setYellowA((v) => v + 1)}>Žuti {yellowA}</button>
              <button type="button" className="red-card" onClick={() => setRedA((v) => v + 1)}>Crveni {redA}</button>
            </div>
            <div className="scoreboard-card-controls">
              <span>{teamBName}</span>
              <button type="button" className="yellow-card" onClick={() => setYellowB((v) => v + 1)}>Žuti {yellowB}</button>
              <button type="button" className="red-card" onClick={() => setRedB((v) => v + 1)}>Crveni {redB}</button>
            </div>
          </div>
        </section>

        <section className="scoreboard-controls">
          <div className="scoreboard-control-group">
            <h2>Postavke utakmice</h2>
            <div className="scoreboard-control-grid">
              <label>
                <span>Trajanje poluvremena</span>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={minutes}
                  onChange={(e) => setMinutes(clamp(Number(e.target.value) || 1, 1, 120))}
                />
              </label>
              <label>
                <span>Poluvrijeme</span>
                <input
                  type="number"
                  min="1"
                  max="9"
                  value={period}
                  onChange={(e) => setPeriod(clamp(Number(e.target.value) || 1, 1, 9))}
                />
              </label>
              <label>
                <span>Smjer brojenja</span>
                <select value={countDirection} onChange={(e) => setCountDirection(e.target.value)}>
                  <option value="down">Odbrojavanje</option>
                  <option value="up">Broji prema gore</option>
                </select>
              </label>
              <label className="scoreboard-toggle">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                />
                <span>Zvuk na kraj vremena</span>
              </label>
            </div>
          </div>

          <div className="scoreboard-control-group">
            <h2>Boje ekipa</h2>
            <div className="scoreboard-swatches">
              <div>
                <span>{teamAName}</span>
                <div className="scoreboard-swatch-row">
                  {TEAM_COLORS.map((color) => (
                    <button
                      key={`a-${color}`}
                      type="button"
                      className={teamAColor === color ? 'active' : ''}
                      style={{ background: color }}
                      onClick={() => setTeamAColor(color)}
                      aria-label={`Boja domaće ekipe ${color}`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span>{teamBName}</span>
                <div className="scoreboard-swatch-row">
                  {TEAM_COLORS.map((color) => (
                    <button
                      key={`b-${color}`}
                      type="button"
                      className={teamBColor === color ? 'active' : ''}
                      style={{ background: color }}
                      onClick={() => setTeamBColor(color)}
                      aria-label={`Boja gostujuće ekipe ${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="scoreboard-control-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setPeriod((value) => clamp(value + 1, 1, 9))}>
              Sljedeće poluvrijeme
            </button>
            <button type="button" className="btn btn-danger" onClick={resetMatch}>
              Reset utakmice
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default SemaforOnline;
