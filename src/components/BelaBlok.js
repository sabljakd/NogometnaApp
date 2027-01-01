import React, { useEffect, useRef, useState } from 'react';
import '../App.css';
import './LandingPage.css';
import './GeneratorTimova.css';
import './BelaBlok.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useTranslation } from '../contexts/LanguageContext';
import {
  CALLS, CAPOT_BONUSES, CARD_POINTS, TARGETS, initialBela, restoreBela, scoreHand, totalsOf, winnerOf,
} from '../utils/bela';
import PublicPageNav from './PublicPageNav';
import ToolSections from './ToolSections';
import TEXT from './belaText';

const STORAGE_KEY = 'statarena-bela';
const SIDES = ['a', 'b'];
const EMPTY = { caller: null, points: null, calls: { a: 0, b: 0 }, capot: null };

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Bela blok',
  url: 'https://statarena.app/bela-blok',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  description: 'Besplatni bela blok online: zbraja bodove i zvanja, računa pad i štiglju.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Bela blok', item: 'https://statarena.app/bela-blok' },
  ],
};

const load = () => {
  try {
    return restoreBela(window.localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    return initialBela;
  }
};

const BelaBlok = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/bela-blok');
  useJsonLd('bela-software', SOFTWARE_JSONLD);
  useJsonLd('bela-breadcrumb', BREADCRUMB_JSONLD);

  const [state, setState] = useState(load);
  const [hand, setHand] = useState(EMPTY);
  const [editing, setEditing] = useState(null); // redni broj dijeljenja koje se ispravlja
  const [error, setError] = useState('');
  const formRef = useRef(null);
  const boardRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Bez pohrane blok radi, samo ne preživi osvježavanje.
    }
  }, [state]);

  const totals = totalsOf(state.hands, state.capotBonus);
  const winner = winnerOf(totals, state.target);
  const nameOf = (side) => state.names[side].trim() || text.sides[side];
  const update = (changes) => setState((current) => ({ ...current, ...changes }));
  const change = (changes) => {
    setHand((current) => ({ ...current, ...changes }));
    setError('');
  };

  const pointsOf = (side) => {
    if (hand.capot) return hand.capot === side ? CARD_POINTS : 0;
    if (hand.points === null) return '';
    return side === 'a' ? hand.points : CARD_POINTS - hand.points;
  };
  const typePoints = (side, value) => {
    const digits = value.replace(/\D/g, '');
    if (digits === '') return change({ points: null, capot: null });
    const points = Math.min(CARD_POINTS, Number(digits));
    return change({ points: side === 'a' ? points : CARD_POINTS - points, capot: null });
  };
  const addCall = (side, value) => change({ calls: { ...hand.calls, [side]: value === 0 ? 0 : hand.calls[side] + value } });

  const ready = hand.caller !== null && (hand.capot !== null || hand.points !== null);
  const complete = ready ? { ...hand, points: pointsOf('a') } : null;
  const preview = complete ? scoreHand(complete, state.capotBonus) : null;

  const scrollTo = (ref) => {
    if (!ref.current) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };

  const close = () => {
    setHand(EMPTY);
    setEditing(null);
    setError('');
  };
  const save = (event) => {
    event.preventDefault();
    if (!complete) {
      setError(hand.caller === null ? text.needCaller : text.needPoints);
      return;
    }
    update({
      hands: editing === null ? [...state.hands, complete] : state.hands.map((old, i) => (i === editing ? complete : old)),
    });
    close();
    scrollTo(boardRef);
  };
  const edit = (index) => {
    setHand(state.hands[index]);
    setEditing(index);
    setError('');
    window.setTimeout(() => scrollTo(formRef), 0);
  };
  const remove = () => {
    update({ hands: state.hands.filter((_, i) => i !== editing) });
    close();
  };
  const nextGame = () => {
    update({ hands: [], games: { ...state.games, [winner]: state.games[winner] + 1 } });
    close();
  };
  const clear = () => {
    if ((state.hands.length || state.games.a || state.games.b) && !window.confirm(text.clearAsk)) return;
    update({ hands: [], games: { a: 0, b: 0 } });
    close();
  };

  const showForm = !winner || editing !== null;
  // Partija koja je upravo dobivena odmah se vidi u zbroju partija.
  const gamesOf = (side) => state.games[side] + (winner === side ? 1 : 0);

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />

      <section className="landing-hero gt-hero">
        <h1 className="landing-hero-title">{text.title}</h1>
        <p className="landing-hero-subtitle">{text.lead}</p>
      </section>

      <section className="gt-tool-section bb">
        <div className="bb-board" ref={boardRef}>
          {SIDES.map((side) => (
            <div key={side} className={winner === side ? 'is-winner' : ''}>
              <input
                value={state.names[side]}
                placeholder={text.sides[side]}
                onChange={(e) => update({ names: { ...state.names, [side]: e.target.value } })}
                maxLength={16}
                aria-label={text.nameLabel[side]}
              />
              <strong role="status" aria-label={`${nameOf(side)}: ${totals[side]}`}>{totals[side]}</strong>
              <span>{totals[side] < state.target ? text.left(state.target - totals[side]) : '✓'}</span>
            </div>
          ))}
          <p>{text.games} <b>{gamesOf('a')} : {gamesOf('b')}</b></p>
        </div>

        <div className="bb-grid">
          <div className="bb-paper" ref={formRef}>
            {!showForm && (
              <div className="bb-winner" role="status">
                <span>{text.winner}</span>
                <h2>{text.won(nameOf(winner))}</h2>
                <button type="button" className="btn btn-primary btn-lg" onClick={nextGame}>{text.next}</button>
                <button type="button" className="gt-link-btn" onClick={() => edit(state.hands.length - 1)}>{text.undo}</button>
              </div>
            )}
            {showForm && (
              <form onSubmit={save} noValidate>
                {editing !== null && <h2>{text.edit(editing + 1)}</h2>}
                <fieldset>
                  <legend>{text.caller}</legend>
                  <div className="bb-two">
                    {SIDES.map((side) => (
                      <button key={side} type="button" className={`gt-team-btn ${hand.caller === side ? 'active' : ''}`} aria-pressed={hand.caller === side} onClick={() => change({ caller: side })}>{nameOf(side)}</button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend>{text.cards}</legend>
                  <div className="bb-two">
                    {SIDES.map((side) => (
                      <label key={side}>
                        <span>{nameOf(side)}</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={pointsOf(side)}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => typePoints(side, e.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                  <p className="tg-hint">{text.cardsHint}</p>
                </fieldset>

                <fieldset>
                  <legend>{text.calls}</legend>
                  <div className="bb-two is-calls">
                    {SIDES.map((side) => (
                      <div key={side} className="bb-calls">
                        <div>
                          <span>{nameOf(side)}</span>
                          <b>{hand.calls[side]}</b>
                        </div>
                        {CALLS.map((value) => (
                          <button key={value} type="button" className="gt-team-btn" onClick={() => addCall(side, value)} aria-label={text.addCall(nameOf(side), value)}>{value}</button>
                        ))}
                        <button type="button" className="gt-team-btn" onClick={() => addCall(side, 0)} disabled={!hand.calls[side]} aria-label={text.clearCalls(nameOf(side))}>✕</button>
                      </div>
                    ))}
                  </div>
                  <p className="tg-hint">{text.callsHint}</p>
                </fieldset>

                <fieldset>
                  <legend>{text.capot}</legend>
                  <div className="bb-three">
                    {[null, ...SIDES].map((side) => (
                      <button
                        key={String(side)}
                        type="button"
                        className={`gt-team-btn ${hand.capot === side ? 'active' : ''}`}
                        aria-pressed={hand.capot === side}
                        onClick={() => change({ capot: side, points: side === null && hand.capot ? null : hand.points })}
                      >
                        {side === null ? text.none : nameOf(side)}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {preview && (
                  <p className="bb-preview" role="status">
                    {text.preview}: <b>{nameOf('a')} {preview.a}</b>, <b>{nameOf('b')} {preview.b}</b>
                    {preview.fell && <em>{text.fell(nameOf(preview.fell))}</em>}
                  </p>
                )}
                <button type="submit" className="btn btn-primary btn-lg gt-generate-btn">{editing === null ? text.save : text.saveEdit}</button>
                {editing !== null && (
                  <div className="bb-edit">
                    <button type="button" className="gt-link-btn" onClick={close}>{text.cancel}</button>
                    <button type="button" className="gt-link-btn" onClick={remove}>{text.remove}</button>
                  </div>
                )}
                {error && <div className="gt-error" role="alert">{error}</div>}
              </form>
            )}
          </div>

          <div className="bb-side">
            <div className="bb-paper bb-sheet">
              <h2>{text.sheet}</h2>
              {state.hands.length === 0 ? <p>{text.empty}</p> : (
                <ol>
                  {state.hands.map((item, i) => {
                    const score = scoreHand(item, state.capotBonus);
                    const notes = [
                      item.calls.a + item.calls.b > 0 && text.callsShort(item.calls.a + item.calls.b),
                      item.capot && text.capotShort,
                      score.fell && text.fellShort,
                    ].filter(Boolean);
                    return (
                      <li key={i}>
                        <button type="button" onClick={() => edit(i)} aria-label={`${text.edit(i + 1)}: ${nameOf('a')} ${score.a}, ${nameOf('b')} ${score.b}`} className={editing === i ? 'is-editing' : ''}>
                          <b className={score.fell === 'a' ? 'is-fell' : ''}>{score.a}</b>
                          <span>{text.called}: {nameOf(item.caller)}{notes.length > 0 && <small>{notes.join(', ')}</small>}</span>
                          <b className={score.fell === 'b' ? 'is-fell' : ''}>{score.b}</b>
                        </button>
                      </li>
                    );
                  }).reverse()}
                </ol>
              )}
            </div>

            <div className="bb-paper bb-settings">
              <h2>{text.settings}</h2>
              <div className="bb-two">
                <label>
                  <span>{text.target}</span>
                  <select value={state.target} onChange={(e) => update({ target: Number(e.target.value) })}>
                    {TARGETS.map((target) => <option key={target} value={target}>{target}</option>)}
                  </select>
                </label>
                <label>
                  <span>{text.bonus}</span>
                  <select value={state.capotBonus} onChange={(e) => update({ capotBonus: Number(e.target.value) })}>
                    {CAPOT_BONUSES.map((bonus) => <option key={bonus} value={bonus}>{`${CARD_POINTS} + ${bonus}`}</option>)}
                  </select>
                </label>
              </div>
              <button type="button" className="gt-link-btn" onClick={clear}>{text.clear}</button>
            </div>
          </div>
        </div>
      </section>

      <ToolSections text={text} />
    </div>
  );
};

export default BelaBlok;
