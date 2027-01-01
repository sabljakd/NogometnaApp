import React, { useEffect, useReducer, useRef, useState } from 'react';
import '../App.css';
import './LandingPage.css';
import './GeneratorTimova.css';
import './Stoperica.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useFullscreen, useSound, useWakeLock } from '../hooks/useStage';
import { useTranslation } from '../contexts/LanguageContext';
import {
  MODES, countdownText, elapsedOf, hundredths, initialWatch, intervalAt, intervalSeconds, isDone, isRunning,
  lapText, limitOf, restoreWatch, watchReducer, watchText,
} from '../utils/stopwatch';
import PublicPageNav from './PublicPageNav';
import ToolSections from './ToolSections';
import TEXT from './stopericaText';

const STORAGE_KEY = 'statarena-stoperica';
const MINUTE_PRESETS = [1, 2, 3, 5, 10, 15, 20, 30, 45];

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Štoperica online',
  url: 'https://statarena.app/stoperica-online',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  description: 'Besplatna online štoperica s krugovima, odbrojavanjem i intervalima za trening.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Štoperica online', item: 'https://statarena.app/stoperica-online' },
  ],
};

const load = () => {
  try {
    return restoreWatch(window.localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    return initialWatch;
  }
};

// Polje za broj: dok se piše smije biti prazno, a vrijedi kad se iz njega izađe.
const NumberField = ({ label, value, min, max, onCommit }) => {
  const [draft, setDraft] = useState(null);
  const commit = () => {
    if (draft !== null && draft !== '') onCommit(Math.min(max, Math.max(min, Number(draft))));
    setDraft(null);
  };
  return (
    <label>
      <span>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft === null ? value : draft}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );
};

const Stoperica = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/stoperica-online');
  useJsonLd('stoperica-software', SOFTWARE_JSONLD);
  useJsonLd('stoperica-breadcrumb', BREADCRUMB_JSONLD);

  const [state, dispatch] = useReducer(watchReducer, undefined, load);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const stageRef = useRef(null);
  const [full, toggleFull, setFull] = useFullscreen(stageRef);
  const { prepare, horn, beep } = useSound();
  const running = isRunning(state);
  const done = isDone(state, now);
  const elapsed = elapsedOf(state, now);
  const { mode, sound } = state;
  useWakeLock(running || full);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Bez pohrane štoperica radi, samo ne preživi osvježavanje.
    }
  }, [state]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), mode === 'up' ? 47 : 100);
    return () => window.clearInterval(timer);
  }, [running, mode]);

  useEffect(() => {
    if (!running || !done) return;
    dispatch({ type: 'finish' });
    if (sound) horn();
  }, [running, done, sound, horn]);

  const step = mode === 'interval' ? intervalAt(state, elapsed) : null;
  // Zvuk na promjeni i u zadnje tri sekunde; svaka promjena ima svoj ključ.
  const second = step ? Math.ceil(step.left / 1000) : 0;
  const cue = step && running ? `${step.phase}-${step.round}` : null;
  const lastCue = useRef(null);
  useEffect(() => {
    const before = lastCue.current;
    lastCue.current = cue;
    if (!cue || !sound || before === null || before === cue || cue.startsWith('done')) return;
    beep(cue.startsWith('work') ? 1175 : 587, 0.55);
  }, [cue, sound, beep]);
  useEffect(() => {
    if (cue && sound && second >= 1 && second <= 3 && !cue.startsWith('done')) beep(880, 0.12);
  }, [cue, second, sound, beep]);

  const send = (action) => {
    const time = Date.now();
    setNow(time);
    dispatch({ ...action, now: time });
  };
  const toggle = () => {
    prepare();
    send({ type: 'toggle' });
  };

  const keys = useRef(null);
  keys.current = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
    if (event.key === ' ') {
      // Na drugom odabranom gumbu razmak pritišće taj gumb.
      if (event.target.closest && event.target.closest('a, button:not([data-clock])')) return;
      event.preventDefault();
      toggle();
    } else if (event.key.toLowerCase() === 'k') send({ type: 'lap' });
    else if (event.key === 'Escape' && full) setFull(false);
  };
  useEffect(() => {
    const listener = (event) => keys.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const splits = state.laps.map((total, i) => total - (i ? state.laps[i - 1] : 0));
  const mark = (split) => {
    if (splits.length < 3) return '';
    if (split === Math.min(...splits)) return text.fastest;
    return split === Math.max(...splits) ? text.slowest : '';
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.laps.map((total, i) => `${text.lapName(i + 1)}: ${lapText(splits[i])} (${lapText(total)})`).join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // Preglednik nije dao kopirati; popis je i dalje na zaslonu.
    }
  };

  const time = { up: watchText(elapsed), down: countdownText(limitOf(state) - elapsed), interval: step ? countdownText(step.left) : '' }[mode];
  const phase = step ? step.phase : 'plain';
  const setPlan = (changes) => send({ type: 'interval', work: state.work, rest: state.rest, rounds: state.rounds, ...changes });

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />

      <section className="landing-hero gt-hero">
        <h1 className="landing-hero-title">{text.title}</h1>
        <p className="landing-hero-subtitle">{text.lead}</p>
      </section>

      <section className={`gt-tool-section sw ${full ? 'is-full' : ''}`}>
        <div className={`sw-stage is-${phase} ${full ? 'is-full' : ''}`} ref={stageRef}>
          <div className="sw-modes" role="group" aria-label={text.modesLabel}>
            {MODES.map((item) => (
              <button key={item} type="button" aria-pressed={mode === item} onClick={() => send({ type: 'mode', mode: item })}>{text.modes[item]}</button>
            ))}
          </div>

          <div className="sw-clock">
            <p className="sw-phase" role="status">
              {step && text.phases[step.phase]}
              {mode === 'down' && done && text.timeUp}
            </p>
            <div className={`sw-time ${time.length > 5 ? 'is-long' : ''}`} role="timer">
              {time}{mode === 'up' && <small>,{hundredths(elapsed)}</small>}
            </div>
            <p className="sw-round">{step && text.round(step.round, state.rounds)}</p>
          </div>

          <div className="sw-buttons">
            <button type="button" className="sw-start" data-clock="" onClick={toggle}>
              {running ? text.pause : done ? text.again : elapsed > 0 ? text.resume : text.start}
            </button>
            {mode === 'up' && running && <button type="button" onClick={() => send({ type: 'lap' })}>{text.lap}</button>}
            {mode === 'down' && running && <button type="button" onClick={() => send({ type: 'more', by: 60 })}>{text.minute}</button>}
            {(!running || mode === 'interval') && <button type="button" onClick={() => send({ type: 'reset' })} disabled={elapsed === 0}>{text.reset}</button>}
            <button type="button" onClick={(e) => { e.currentTarget.blur(); toggleFull(); }}>{full ? text.exitFull : text.full}</button>
          </div>
        </div>

        <div className="sw-paper">
          {mode === 'up' && state.laps.length > 0 && (
            <div className="sw-laps">
              <h2>{text.laps}</h2>
              <ol>
                {state.laps.map((total, i) => (
                  <li key={total + i}>
                    <span>{text.lapName(i + 1)} <em>{mark(splits[i])}</em></span>
                    <b>{lapText(splits[i])}</b>
                    <span>{lapText(total)}</span>
                  </li>
                )).reverse()}
              </ol>
              <button type="button" className="gt-link-btn" onClick={copy}>{copied ? text.copied : text.copy}</button>
            </div>
          )}
          {mode === 'down' && (
            <fieldset>
              <legend>{text.howLong}</legend>
              <div className="sw-presets">
                {MINUTE_PRESETS.map((minutes) => (
                  <button key={minutes} type="button" className={`gt-team-btn ${state.seconds === minutes * 60 ? 'active' : ''}`} aria-pressed={state.seconds === minutes * 60} onClick={() => send({ type: 'seconds', value: minutes * 60 })}>{minutes} min</button>
                ))}
              </div>
              <div className="sw-fields">
                <NumberField label={text.minutes} value={Math.floor(state.seconds / 60)} min={0} max={1439} onCommit={(value) => send({ type: 'seconds', value: value * 60 + (state.seconds % 60) })} />
                <NumberField label={text.seconds} value={state.seconds % 60} min={0} max={59} onCommit={(value) => send({ type: 'seconds', value: Math.floor(state.seconds / 60) * 60 + value })} />
              </div>
            </fieldset>
          )}
          {mode === 'interval' && (
            <fieldset>
              <legend>{text.plan}</legend>
              <div className="sw-presets is-plans">
                {text.presets.map(([name, work, rest, rounds]) => {
                  const active = state.work === work && state.rest === rest && state.rounds === rounds;
                  return <button key={name} type="button" className={`gt-team-btn ${active ? 'active' : ''}`} aria-pressed={active} onClick={() => setPlan({ work, rest, rounds })}>{name}</button>;
                })}
              </div>
              <div className="sw-fields is-three">
                <NumberField label={text.work} value={state.work} min={1} max={3600} onCommit={(work) => setPlan({ work })} />
                <NumberField label={text.rest} value={state.rest} min={0} max={3600} onCommit={(rest) => setPlan({ rest })} />
                <NumberField label={text.rounds} value={state.rounds} min={1} max={99} onCommit={(rounds) => setPlan({ rounds })} />
              </div>
              <p className="tg-hint">{text.total(watchText(intervalSeconds(state) * 1000))}</p>
            </fieldset>
          )}
          {mode !== 'up' && (
            <label className="sw-sound">
              <input type="checkbox" checked={sound} onChange={(e) => send({ type: 'sound', value: e.target.checked })} />
              <span>{text.sound}</span>
            </label>
          )}
          <p className="sw-keys">{text.keys}</p>
        </div>
      </section>

      <ToolSections text={text} />
    </div>
  );
};

export default Stoperica;
