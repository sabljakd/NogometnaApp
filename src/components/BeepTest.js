import React, { useEffect, useReducer, useRef, useState } from 'react';
import '../App.css';
import './LandingPage.css';
import './GeneratorTimova.css';
import './Stoperica.css';
import './BeepTest.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useFullscreen, useSound, useWakeLock } from '../hooks/useStage';
import { useTranslation } from '../contexts/LanguageContext';
import {
  COUNTDOWN_MS, LEVELS, SHUTTLE_METERS, TRACK, beepReducer, completedAt, initialBeep, isRunning, restoreBeep, scoreOf, vo2max,
} from '../utils/beepTest';
import { watchText } from '../utils/stopwatch';
import { parseNames, uniqueNames } from '../utils/teamSplit';
import PublicPageNav from './PublicPageNav';
import ToolSections from './ToolSections';
import TEXT from './beepText';

const STORAGE_KEY = 'statarena-beep';

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Beep test',
  url: 'https://statarena.app/beep-test',
  applicationCategory: 'SportsApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  description: 'Besplatni beep test online sa zvukom, razinama i procjenom kondicije, za jednog trkača ili cijeli razred.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Beep test', item: 'https://statarena.app/beep-test' },
  ],
};

const load = () => {
  try {
    return restoreBeep(window.localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    return initialBeep;
  }
};

const BeepTest = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/beep-test');
  useJsonLd('beep-software', SOFTWARE_JSONLD);
  useJsonLd('beep-breadcrumb', BREADCRUMB_JSONLD);

  const [state, dispatch] = useReducer(beepReducer, undefined, load);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [ageDraft, setAgeDraft] = useState(null);
  const stageRef = useRef(null);
  const resultRef = useRef(null);
  const [full, toggleFull, setFull] = useFullscreen(stageRef);
  const { prepare, beep } = useSound();
  const running = isRunning(state);
  const { sound } = state;
  useWakeLock(running);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Bez pohrane test radi, samo ne preživi osvježavanje.
    }
  }, [state]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 30);
    return () => window.clearInterval(timer);
  }, [running]);

  const ran = running ? now - state.startedAt - COUNTDOWN_MS : 0;
  const counting = running && ran < 0;
  const completed = running && !counting ? completedAt(ran) : 0;
  const over = running && completed >= TRACK.length;
  const shuttle = TRACK[Math.min(completed, TRACK.length - 1)];

  // Kraj testa: rezultat na vrh zaslona, i kad je popis trkača bio dug.
  const wasRunning = useRef(running);
  useEffect(() => {
    if (wasRunning.current && !running && resultRef.current) resultRef.current.scrollIntoView({ block: 'start' });
    wasRunning.current = running;
  }, [running]);

  useEffect(() => {
    if (over) dispatch({ type: 'finish' });
  }, [over]);

  // Jedan zvuk po crti: kratki u razini, duži i viši kad počinje nova.
  let cue = null;
  if (running) cue = counting ? -Math.ceil(-ran / 1000) : completed;
  const lastCue = useRef(null);
  useEffect(() => {
    const before = lastCue.current;
    lastCue.current = cue;
    if (cue === null || before === null || before === cue || !sound) return;
    if (cue < 0) {
      if (cue >= -3) beep(587, 0.12);
    } else if (cue === TRACK.length || TRACK[cue].number === 1) beep(1320, 0.8);
    else beep(880, 0.25);
  }, [cue, sound, beep]);

  const names = uniqueNames(parseNames(state.namesText)).slice(0, 40);
  const solo = state.runners.length === 1 && state.runners[0] === '';
  const send = (action) => {
    const time = Date.now();
    setNow(time);
    dispatch({ ...action, now: time });
  };
  const start = () => {
    prepare();
    send({ type: 'start', runners: names });
    if (stageRef.current) stageRef.current.scrollIntoView({ block: 'nearest' });
  };
  const leaveFull = () => {
    if (full) toggleFull();
    setFull(false);
  };
  const stop = (action) => {
    send(action);
    leaveFull();
  };
  const cancel = () => {
    if (window.confirm(text.cancelAsk)) stop({ type: 'reset' });
  };

  const number = (value, digits) => value.toLocaleString(language === 'en' ? 'en-GB' : 'hr-HR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const finished = state.endedAt !== null;
  const rows = finished ? state.runners.map((name) => {
    const score = scoreOf(state.results[name] || 0);
    return {
      name,
      level: `${score.level}.${score.shuttle}`,
      meters: score.meters,
      time: watchText(score.time),
      vo2: score.meters > 0 ? number(vo2max(state.results[name], state.age), 1) : '-',
    };
  }) : [];

  const copy = async () => {
    const head = [text.name, text.score, `${text.distance} (m)`, text.time, text.vo2];
    const lines = rows.map((row) => [row.name, row.level, row.meters, row.time, row.vo2]);
    try {
      await navigator.clipboard.writeText([head, ...lines].map((line) => line.slice(solo ? 1 : 0).join('\t')).join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // Popis je i dalje na zaslonu.
    }
  };

  const ageField = (
    <label className="bt-age">
      <span>{text.age}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={ageDraft === null ? state.age : ageDraft}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setAgeDraft(e.target.value.replace(/\D/g, '').slice(0, 2))}
        onBlur={() => {
          if (ageDraft) send({ type: 'set', changes: { age: Math.min(99, Math.max(6, Number(ageDraft))) } });
          setAgeDraft(null);
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />

      <section className="landing-hero gt-hero">
        <h1 className="landing-hero-title">{text.title}</h1>
        <p className="landing-hero-subtitle">{text.lead}</p>
      </section>

      <section className={`gt-tool-section sw ${full ? 'is-full' : ''}`}>
        {running && (
          <div className={`sw-stage bt-stage ${full ? 'is-full' : ''}`} ref={stageRef}>
            <div className="sw-clock">
              <p className="sw-phase" role="status">{counting ? text.ready : text.level(shuttle.level)}</p>
              <div className="sw-time">{counting ? -cue : `${shuttle.level}.${shuttle.number}`}</div>
              <div className="bt-run" aria-hidden="true"><i style={{ width: `${counting ? 0 : Math.min(100, ((ran - shuttle.start) / (shuttle.end - shuttle.start)) * 100)}%` }} /></div>
              <p className="sw-round">
                {text.shuttle(shuttle.number, shuttle.of)} · <span>{text.speed(number(shuttle.speed, 1))}</span> · <span>{text.meters(completed * SHUTTLE_METERS)}</span>
              </p>
            </div>
            {!solo && (
              <>
                <p className="bt-hint">{text.tapOut}</p>
                <div className="bt-runners">
                  {state.runners.map((name) => {
                    const out = name in state.results;
                    const score = out ? scoreOf(state.results[name]) : null;
                    return (
                      <button key={name} type="button" className={out ? 'is-out' : ''} aria-pressed={out} disabled={counting} onClick={() => send({ type: 'out', name })}>
                        {name}{out && <b>{score.level}.{score.shuttle}</b>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <div className="sw-buttons">
              {solo
                ? <button type="button" className="sw-start" disabled={counting} onClick={() => stop({ type: 'out', name: '' })}>{text.stop}</button>
                : <button type="button" className="sw-start" disabled={counting} onClick={() => stop({ type: 'finish' })}>{text.finish}</button>}
              <button type="button" onClick={cancel}>{text.cancel}</button>
              <button type="button" onClick={(e) => { e.currentTarget.blur(); toggleFull(); }}>{full ? text.exitFull : text.full}</button>
            </div>
          </div>
        )}

        {finished && (
          <div className="sw-paper bt-result" ref={resultRef}>
            {solo ? (
              <>
                <h2>{text.result}</h2>
                <strong className="bt-score" role="status">{rows[0].level}</strong>
                <dl>
                  <div><dt>{text.distance}</dt><dd>{text.meters(rows[0].meters)}</dd></div>
                  <div><dt>{text.time}</dt><dd>{rows[0].time}</dd></div>
                  <div><dt>{text.vo2}</dt><dd>{rows[0].vo2} <small>{text.vo2Unit}</small></dd></div>
                </dl>
              </>
            ) : (
              <>
                <h2>{text.results}</h2>
                <div className="bt-table">
                  <table>
                    <thead><tr><th>{text.name}</th><th>{text.score}</th><th>{text.distance}</th><th className="bt-wide">{text.time}</th><th>VO2max</th></tr></thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.name}><th scope="row">{row.name}</th><td>{row.level}</td><td>{text.meters(row.meters)}</td><td className="bt-wide">{row.time}</td><td>{row.vo2}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {ageField}
            <p className="tg-hint">{text.note}</p>
            <div className="bt-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={() => send({ type: 'reset' })}>{text.again}</button>
              <button type="button" className="gt-link-btn" onClick={copy}>{copied ? text.copied : text.copy}</button>
            </div>
          </div>
        )}

        {!running && !finished && (
          <div className="sw-paper bt-setup">
            <div>
              <label htmlFor="bt-names" className="bt-label">{text.who}</label>
              <textarea
                id="bt-names"
                rows={6}
                value={state.namesText}
                placeholder={text.placeholder}
                onChange={(e) => send({ type: 'set', changes: { namesText: e.target.value } })}
                aria-describedby="bt-who-hint"
              />
              <p id="bt-who-hint" className="tg-hint">{names.length > 0 ? text.runners(names.length) : text.whoHint}</p>
            </div>
            <div>
              {ageField}
              <p className="tg-hint">{text.ageHint}</p>
              <div className="bt-sound">
                <label className="sw-sound">
                  <input type="checkbox" checked={sound} onChange={(e) => send({ type: 'set', changes: { sound: e.target.checked } })} />
                  <span>{text.sound}</span>
                </label>
                <button type="button" className="gt-link-btn" onClick={() => { prepare(); beep(880, 0.25); }}>{text.test}</button>
              </div>
              <button type="button" className="btn btn-primary btn-lg gt-generate-btn" onClick={start}>{text.start}</button>
            </div>
          </div>
        )}
      </section>

      <ToolSections text={text}>
        <section className="landing-section tg-text">
          <h2>{text.tableTitle}</h2>
          <div className="bt-table is-levels">
            <table>
              <thead><tr>{text.table.map((title) => <th key={title}>{title}</th>)}</tr></thead>
              <tbody>
                {LEVELS.map(({ level, shuttles, speed }) => {
                  const end = TRACK.filter((item) => item.level <= level);
                  return <tr key={level}><th scope="row">{level}</th><td>{shuttles}</td><td>{text.speed(number(speed, 1))}</td><td>{text.meters(end.length * SHUTTLE_METERS)}</td><td>{watchText(end[end.length - 1].end)}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>
      </ToolSections>
    </div>
  );
};

export default BeepTest;
