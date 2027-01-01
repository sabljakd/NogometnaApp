import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import './SemaforOnline.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useTranslation } from '../contexts/LanguageContext';
import {
  COLORS, MAX_MINUTES, PERIODS, clockText, elapsedAt, initialState, isOver, limitOf, reducer, restore,
} from '../utils/scoreboard';
import FaqItem from './FaqItem';
import PublicPageNav from './PublicPageNav';
import VisitCounter from './VisitCounter';
import TEXT from './semaforText';

const STORAGE_KEY = 'statarena-semafor';
const COLOR_VALUES = {
  orange: '#ff8a2b',
  white: '#ffffff',
  blue: '#4db5f5',
  green: '#4ade80',
  yellow: '#facc15',
  red: '#ff6b6b',
  purple: '#b39bfa',
};

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Online semafor za nogomet',
  url: 'https://statarena.app/semafor-online',
  description: 'Besplatni online semafor s rezultatom, mjeračem vremena i kartonima preko cijelog zaslona.',
  applicationCategory: 'SportsApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Online semafor', item: 'https://statarena.app/semafor-online' },
  ],
};

const loadSaved = () => {
  try {
    const state = restore(window.localStorage.getItem(STORAGE_KEY));
    // Vrijeme je isteklo dok je stranica bila zatvorena: pokaži kraj, bez sirene.
    return state.startedAt !== null && isOver(state, Date.now()) ? reducer(state, { type: 'finish' }) : state;
  } catch (e) {
    return initialState;
  }
};

// Preglednici puštaju zvuk samo ako je pokrenut dodirom, pa se zvuk pripremi
// na "Pokreni", a sirena se oglasi kad vrijeme istekne.
const useHorn = () => {
  const context = useRef(null);
  const prepare = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!context.current) context.current = new AudioContext();
      if (context.current.state === 'suspended') context.current.resume();
    } catch (e) {
      // Bez zvuka semafor radi dalje.
    }
  }, []);
  const play = useCallback(() => {
    const ctx = context.current;
    if (!ctx) return;
    const start = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.03);
    gain.gain.setValueAtTime(0.4, start + 1.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.7);
    gain.connect(ctx.destination);
    [220, 277].forEach((frequency) => {
      const oscillator = ctx.createOscillator();
      oscillator.type = 'square';
      oscillator.frequency.value = frequency;
      oscillator.connect(gain);
      oscillator.start(start);
      oscillator.stop(start + 1.7);
    });
  }, []);
  useEffect(() => () => {
    if (context.current) context.current.close();
  }, []);
  return { prepare, play };
};

// Dok sat radi ili je semafor preko cijelog zaslona, uređaj se ne gasi.
const useWakeLock = (active) => {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined;
    let lock = null;
    let ended = false;
    const request = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen')
        .then((value) => {
          if (ended) value.release();
          else lock = value;
        })
        .catch(() => {});
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', request);
      if (lock) lock.release().catch(() => {});
    };
  }, [active]);
};

// iPhone ne podržava pravi cijeli zaslon za dio stranice, pa se ondje semafor
// samo raširi preko cijele stranice.
const useFullscreen = (ref) => {
  const [full, setFull] = useState(false);

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  useEffect(() => {
    if (!full) return undefined;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [full]);

  const toggle = async () => {
    const element = ref.current;
    if (full) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if ((document.fullscreenElement || document.webkitFullscreenElement) && exit) exit.call(document);
      setFull(false);
      return;
    }
    const enter = element.requestFullscreen || element.webkitRequestFullscreen;
    try {
      if (enter) await enter.call(element);
    } catch (e) {
      // Nastavi s raširenim prikazom.
    }
    setFull(true);
  };
  return [full, toggle, setFull];
};

const SemaforOnline = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/semafor-online');
  useJsonLd('semafor-software', SOFTWARE_JSONLD);
  useJsonLd('semafor-breadcrumb', BREADCRUMB_JSONLD);

  const [state, dispatch] = useReducer(reducer, undefined, loadSaved);
  const [now, setNow] = useState(() => Date.now());
  const [minutesDraft, setMinutesDraft] = useState(null);
  const stageRef = useRef(null);
  const [full, toggleFull, setFull] = useFullscreen(stageRef);
  const horn = useHorn();
  const running = state.startedAt !== null;
  const over = isOver(state, now);
  useWakeLock(running || full);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, history: [] }));
    } catch (e) {
      // Bez pohrane semafor radi, samo ne preživi osvježavanje.
    }
  }, [state]);

  useEffect(() => {
    if (!running) return undefined;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running || !over) return;
    dispatch({ type: 'finish' });
    if (state.sound) horn.play();
  }, [running, over, state.sound, horn]);

  const send = (action) => {
    const time = Date.now();
    setNow(time);
    dispatch({ ...action, now: time });
  };
  const toggleClock = () => {
    horn.prepare();
    send({ type: 'toggle' });
  };

  // Tipke za laptop spojen na TV. Ne diraju polja u koja se piše.
  const keys = useRef(null);
  keys.current = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
    const actions = {
      ' ': toggleClock,
      ArrowLeft: () => send({ type: 'add', key: 'scoreA', by: 1 }),
      ArrowRight: () => send({ type: 'add', key: 'scoreB', by: 1 }),
      Backspace: () => send({ type: 'undo' }),
      Escape: full ? () => setFull(false) : null,
    };
    const action = actions[event.key];
    if (!action || event.repeat) return;
    // Razmak na odabranom gumbu bi inače pritisnuo i taj gumb.
    if (event.key === ' ' && event.target.closest && event.target.closest('a, button:not([data-clock])')) {
      if (!full) return;
      event.target.blur();
    }
    event.preventDefault();
    action();
  };
  useEffect(() => {
    const listener = (event) => keys.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const commitMinutes = () => {
    if (minutesDraft !== null && Number(minutesDraft) > 0) send({ type: 'minutes', value: minutesDraft });
    setMinutesDraft(null);
  };

  const nameOf = (side) => {
    const value = state[`name${side}`];
    return value === null ? text.names[side] : value;
  };
  const labelOf = (side) => nameOf(side).trim() || text.names[side];
  const started = elapsedAt(state, now) > 0;
  const lastMinute = state.direction === 'down' && limitOf(state) - elapsedAt(state, now) <= 60000;

  const team = (side) => (
    <div className={`sb-team sb-team-${side.toLowerCase()}`} style={{ '--team': COLOR_VALUES[state[`color${side}`]] }}>
      <input
        value={nameOf(side)}
        onChange={(e) => send({ type: 'set', key: `name${side}`, value: e.target.value })}
        onFocus={(e) => e.target.select()}
        maxLength={24}
        aria-label={text.nameLabel[side]}
      />
      <div className="sb-score" role="status" aria-label={`${labelOf(side)}: ${state[`score${side}`]}`}>{state[`score${side}`]}</div>
      <div className="sb-score-buttons">
        <button type="button" onClick={() => send({ type: 'add', key: `score${side}`, by: -1 })} aria-label={text.minusGoal(labelOf(side))}>−</button>
        <button type="button" onClick={() => send({ type: 'add', key: `score${side}`, by: 1 })} aria-label={text.plusGoal(labelOf(side))}>+</button>
      </div>
      <div className="sb-cards">
        {['yellow', 'red'].map((card) => {
          const key = `${card}${side}`;
          return (
            <button key={card} type="button" className={`is-${card}`} onClick={() => send({ type: 'add', key, by: 1 })} aria-label={text.addCard[card](labelOf(side), state[key])}>
              <i aria-hidden="true" />{state[key]}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />
      <main className={`sb-shell ${full ? 'is-full' : ''}`}>
        <section className={`sb-stage ${full ? 'is-full' : ''}`} ref={stageRef} aria-label={text.title}>
          <div className="sb-top">
            <h1>{text.title}</h1>
            <div>
              <button type="button" onClick={() => send({ type: 'undo' })} disabled={state.history.length === 0}>{text.undo}</button>
              <button type="button" onClick={(e) => { e.currentTarget.blur(); toggleFull(); }}>{full ? text.exitFull : text.full}</button>
            </div>
          </div>
          <div className="sb-board">
            {team('A')}
            <div className="sb-clock">
              <div className="sb-period">{text.periods[state.periodType]} {state.period}</div>
              <div className={`sb-time ${lastMinute ? 'is-last' : ''}`} style={{ '--fit': clockText(state, now).length > 5 ? 0.8 : 1 }} role="timer">{clockText(state, now)}</div>
              <div className="sb-clock-buttons">
                <button type="button" className="sb-start" data-clock="" onClick={toggleClock}>
                  {running ? text.pause : over ? text.again : started ? text.resume : text.start}
                </button>
                <button type="button" onClick={() => send({ type: 'period', by: 1 })} disabled={state.period >= 9}>{text.next[state.periodType]}</button>
              </div>
              <div className="sb-shift">
                <button type="button" onClick={() => send({ type: 'shift', by: -60000 })} aria-label={text.minusMinute}>−1 min</button>
                <button type="button" onClick={() => send({ type: 'shift', by: 60000 })} aria-label={text.plusMinute}>+1 min</button>
                <button type="button" onClick={() => send({ type: 'resetClock' })}>{text.resetClock}</button>
              </div>
            </div>
            {team('B')}
          </div>
        </section>

        <section className="sb-settings" aria-label={text.settings}>
          <h2>{text.settings}</h2>
          <div className="sb-fields">
            <label>
              <span>{text.minutes}</span>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max={MAX_MINUTES}
                value={minutesDraft === null ? state.minutes : minutesDraft}
                onChange={(e) => setMinutesDraft(e.target.value)}
                onBlur={commitMinutes}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </label>
            <label>
              <span>{text.periodType}</span>
              <select value={state.periodType} onChange={(e) => send({ type: 'set', key: 'periodType', value: e.target.value })}>
                {PERIODS.map((type) => <option key={type} value={type}>{text.periods[type]}</option>)}
              </select>
            </label>
            <label>
              <span>{text.direction}</span>
              <select value={state.direction} onChange={(e) => send({ type: 'set', key: 'direction', value: e.target.value })}>
                <option value="down">{text.down}</option>
                <option value="up">{text.up}</option>
              </select>
            </label>
            <label className="sb-check">
              <input type="checkbox" checked={state.sound} onChange={(e) => send({ type: 'set', key: 'sound', value: e.target.checked })} />
              <span>{text.sound}</span>
            </label>
          </div>
          <div className="sb-colors">
            {['A', 'B'].map((side) => (
              <fieldset key={side}>
                <legend>{text.colorOf(labelOf(side))}</legend>
                {COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    style={{ background: COLOR_VALUES[color] }}
                    aria-label={text.colors[color]}
                    aria-pressed={state[`color${side}`] === color}
                    onClick={() => send({ type: 'set', key: `color${side}`, value: color })}
                  />
                ))}
              </fieldset>
            ))}
          </div>
          <div className="sb-reset">
            <button type="button" className="btn btn-secondary" onClick={() => send({ type: 'resetMatch' })}>{text.resetMatch}</button>
            <span>{text.resetHint}</span>
          </div>
          <p className="sb-keys">{text.keys}</p>
        </section>

        <section className="landing-section">
          <div className="section-header landing-section-header"><h2>{text.howTitle}</h2></div>
          <div className="landing-features">
            {text.how.map(([title, body]) => (
              <article key={title} className="landing-feature"><h3>{title}</h3><p>{body}</p></article>
            ))}
          </div>
        </section>

        <section className="landing-section">
          <div className="section-header landing-section-header">
            <h2>{text.usesTitle}</h2>
            <p className="landing-section-sub">
              {text.uses[0]}<Link to="/raspored-turnira">{text.uses[1]}</Link>{text.uses[2]}<Link to="/generator-timova">{text.uses[3]}</Link>{text.uses[4]}
            </p>
          </div>
        </section>

        <section id="faq" className="landing-section">
          <div className="section-header landing-section-header"><h2>{text.faqTitle}</h2></div>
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
      </main>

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

export default SemaforOnline;
