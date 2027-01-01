import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import './GeneratorTimova.css';
import './ZdrijebOnline.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useTranslation } from '../contexts/LanguageContext';
import {
  MAX_ENTRIES, MAX_GROUPS, boxesAfter, drawGroups, drawPairs, formatDraw, groupLetter,
} from '../utils/draw';
import { drawDrawImage } from '../utils/drawImage';
import { findDuplicates, parseNames, uniqueNames } from '../utils/teamSplit';
import FaqItem from './FaqItem';
import PublicPageNav from './PublicPageNav';
import VisitCounter from './VisitCounter';
import TEXT from './zdrijebText';

const STORAGE_KEY = 'statarena-zdrijeb';
const LINK = 'statarena.app/zdrijeb-online';
const AUTO_MS = 1500;
const GROUP_COUNTS = Array.from({ length: MAX_GROUPS - 1 }, (_, i) => i + 2);

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Ždrijeb online',
  url: 'https://statarena.app/zdrijeb-online',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  description: 'Besplatni online ždrijeb: izvlačenje grupa i parova za turnir, nasumično ili sa šeširima.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Ždrijeb online', item: 'https://statarena.app/zdrijeb-online' },
  ],
};

const loadSaved = () => {
  const empty = { text: '', pairs: false, groupCount: 4, usePots: false };
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || {};
    return {
      text: typeof saved.text === 'string' ? saved.text : empty.text,
      pairs: saved.pairs === true,
      groupCount: GROUP_COUNTS.includes(saved.groupCount) ? saved.groupCount : empty.groupCount,
      usePots: saved.usePots === true,
    };
  } catch (e) {
    return empty;
  }
};

const ZdrijebOnline = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/zdrijeb-online');
  useJsonLd('zdrijeb-software', SOFTWARE_JSONLD);
  useJsonLd('zdrijeb-breadcrumb', BREADCRUMB_JSONLD);

  const [saved] = useState(loadSaved);
  const [namesText, setNamesText] = useState(saved.text);
  const [pairs, setPairs] = useState(saved.pairs);
  const [groupCount, setGroupCount] = useState(saved.groupCount);
  const [usePots, setUsePots] = useState(saved.usePots);
  const [draw, setDraw] = useState(null); // { steps, pairs, boxCount }
  const [shown, setShown] = useState(0);
  const [auto, setAuto] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const stageRef = useRef(null);
  const inputRef = useRef(null);

  const names = useMemo(() => parseNames(namesText), [namesText]);
  const duplicates = useMemo(() => findDuplicates(names), [names]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ text: namesText, pairs, groupCount, usePots }));
    } catch (e) {
      // Bez pohrane alat i dalje radi, samo ne pamti popis.
    }
  }, [namesText, pairs, groupCount, usePots]);

  const total = draw ? draw.steps.length : 0;
  const done = total > 0 && shown === total;

  useEffect(() => {
    if (!auto) return undefined;
    if (shown >= total) {
      setAuto(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 300 : AUTO_MS);
    return () => window.clearTimeout(timer);
  }, [auto, shown, total]);

  useEffect(() => {
    if (!draw || !stageRef.current) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stageRef.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }, [draw]);

  const problem = () => {
    if (names.length < 2) return text.tooFew;
    if (names.length > MAX_ENTRIES) return text.tooMany(MAX_ENTRIES);
    if (!pairs && groupCount * 2 > names.length) return text.tooManyGroups(names.length, groupCount);
    return '';
  };

  const start = () => {
    const message = problem();
    setError(message);
    setAuto(false);
    setCopied(false);
    setShown(0);
    if (message) {
      setDraw(null);
      if (inputRef.current) inputRef.current.focus();
      return;
    }
    setDraw(pairs
      ? { steps: drawPairs(names), pairs: true, boxCount: Math.ceil(names.length / 2) }
      : { steps: drawGroups(names, groupCount, usePots), pairs: false, boxCount: groupCount });
  };

  const edit = () => {
    setDraw(null);
    setAuto(false);
    setError('');
  };

  const boxes = draw ? boxesAfter(draw.steps, shown, draw.boxCount) : [];
  const last = draw && shown > 0 ? draw.steps[shown - 1] : null;
  const next = draw && !done ? draw.steps[shown] : null;
  // Sa šeširima su u posudi samo kuglice šešira koji se upravo izvlači.
  const inBowl = next ? draw.steps.slice(shown).filter((step) => step.pot === next.pot).length : 0;
  const placeOf = (step) => (draw.pairs ? text.pairIn(step.box + 1) : text.groupIn(groupLetter(step.box)));

  const shareText = (bold) => formatDraw(boxes, {
    pairs: draw.pairs,
    title: draw.pairs ? text.pairsTitle : text.groupsTitle,
    group: text.group,
    free: text.free,
    footer: LINK,
  }, bold);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText(''));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setError(text.failed);
    }
  };

  // Na mobitelu se slika odmah podijeli, na računalu se spremi.
  const saveImage = async () => {
    setError('');
    try {
      const blob = await drawDrawImage({ boxes, pairs: draw.pairs, text });
      const file = typeof File === 'function' ? new File([blob], 'zdrijeb.png', { type: 'image/png' }) : null;
      const phone = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (phone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'zdrijeb.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      if (e.name !== 'AbortError') setError(text.failed);
    }
  };

  const choice = (label, options, value, onPick) => (
    <fieldset className="tg-field">
      <legend className="gt-label">{label}</legend>
      <div className="tg-modes">
        {options.map(([key, title]) => (
          <button
            key={String(key)}
            type="button"
            className={`gt-team-btn ${value === key ? 'active' : ''}`}
            onClick={() => { onPick(key); setError(''); }}
            aria-pressed={value === key}
          >
            {title}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />

      <section className="landing-hero gt-hero">
        <h1 className="landing-hero-title">{text.title}</h1>
        <p className="landing-hero-subtitle">{text.lead}</p>
      </section>

      <section className="gt-tool-section">
        {!draw && (
          <div className="gt-tool">
            <div className="gt-tool-grid">
              <div className="gt-input-col">
                <label htmlFor="zd-names" className="gt-label">{text.names}</label>
                <textarea
                  id="zd-names"
                  ref={inputRef}
                  className="gt-textarea"
                  placeholder={text.placeholder}
                  value={namesText}
                  onChange={(e) => { setNamesText(e.target.value); setError(''); }}
                  rows={10}
                  aria-describedby="zd-hint"
                />
                <div className="gt-counter">
                  <strong aria-live="polite">{text.count(names.length)}</strong>
                  {namesText ? (
                    <button type="button" className="gt-link-btn" onClick={() => { setNamesText(''); setError(''); }}>{text.clear}</button>
                  ) : (
                    <button type="button" className="gt-link-btn" onClick={() => { setNamesText(text.examples.join('\n')); setError(''); }}>{text.example}</button>
                  )}
                </div>
                <p id="zd-hint" className="tg-hint">{text.hint}</p>
                {duplicates.length > 0 && (
                  <p className="tg-notice" role="status">
                    {text.duplicates(duplicates)}{' '}
                    <button type="button" className="gt-link-btn" onClick={() => setNamesText(uniqueNames(names).join('\n'))}>{text.removeDuplicates}</button>
                  </p>
                )}
              </div>

              <div className="gt-controls-col">
                {choice(text.what, [[false, text.groups], [true, text.pairs]], pairs, setPairs)}
                {pairs && names.length > 1 && <p className="tg-hint">{text.pairsHint(names.length)}</p>}
                {!pairs && (
                  <fieldset className="tg-field">
                    <legend className="gt-label">{text.groupCount}</legend>
                    <div className="tg-counts zd-counts">
                      {GROUP_COUNTS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`gt-team-btn ${groupCount === n ? 'active' : ''}`}
                          onClick={() => { setGroupCount(n); setError(''); }}
                          aria-pressed={groupCount === n}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    {names.length >= groupCount * 2 && <p className="tg-hint">{text.groupSize(names.length, groupCount)}</p>}
                  </fieldset>
                )}
                {!pairs && choice(text.how, [[false, text.random], [true, text.pots]], usePots, setUsePots)}
                {!pairs && usePots && <p className="tg-hint">{text.potsHint(groupCount)}</p>}
                <button type="button" className="btn btn-primary btn-lg gt-generate-btn" onClick={start}>{text.start}</button>
                {error && <div className="gt-error" role="alert">{error}</div>}
              </div>
            </div>
          </div>
        )}

        {draw && (
          <div className="zd-stage" ref={stageRef}>
            <div className="zd-show">
              {!done && (
                <div className="zd-bowl" aria-hidden="true">
                  <div>{Array.from({ length: Math.min(inBowl, 24) }, (_, i) => <i key={i} />)}</div>
                  <span>{next.pot !== null && `${text.pot(next.pot + 1)} · `}{text.bowl(inBowl)}</span>
                </div>
              )}
              <div className="zd-drawn" role="status">
                {last ? (
                  <div key={shown} className="zd-slip">
                    <strong>{done ? text.done : last.name}</strong>
                    <span>{done ? text.drawn(last.name, placeOf(last)) : placeOf(last)}</span>
                  </div>
                ) : <p>{text.ready}</p>}
              </div>
              <div className="zd-actions">
                {!done ? (
                  <>
                    <button type="button" className="btn btn-primary btn-lg" onClick={() => { setAuto(false); setShown(shown + 1); }}>{text.next}</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setAuto(!auto)} aria-pressed={auto}>{auto ? text.stop : text.auto}</button>
                    <button type="button" className="btn btn-secondary" onClick={() => { setAuto(false); setShown(total); }}>{text.finish}</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" onClick={saveImage}>{text.image}</button>
                    <a className="btn btn-secondary" href={`https://wa.me/?text=${encodeURIComponent(shareText('*'))}`} target="_blank" rel="noopener noreferrer">{text.whatsapp}</a>
                    <button type="button" className="btn btn-secondary" onClick={copy}>{copied ? text.copied : text.copy}</button>
                    <button type="button" className="btn btn-secondary" onClick={start}>{text.again}</button>
                  </>
                )}
                <button type="button" className="zd-edit" onClick={edit}>{text.edit}</button>
              </div>
              {error && <div className="gt-error" role="alert">{error}</div>}
            </div>

            <div className={draw.pairs ? 'zd-boxes is-pairs' : 'zd-boxes'}>
              {boxes.map((list, b) => (
                <section key={b} className={last && !done && last.box === b ? 'is-last' : ''} aria-label={draw.pairs ? `${text.pair} ${b + 1}` : `${text.group} ${groupLetter(b)}`}>
                  <h2>{draw.pairs ? `${b + 1}.` : `${text.group} ${groupLetter(b)}`}</h2>
                  <ol>
                    {Array.from({ length: draw.steps.filter((step) => step.box === b).length }, (_, i) => (
                      <li key={i} className={list[i] === undefined ? 'is-empty' : ''}>{list[i] === undefined ? '' : list[i]}</li>
                    ))}
                    {draw.pairs && done && list.length === 1 && <li className="is-free">{text.free}</li>}
                  </ol>
                </section>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="landing-section">
        <div className="section-header landing-section-header"><h2>{text.howTitle}</h2></div>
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
          {text.schedule[0]}<Link to="/raspored-turnira">{text.schedule[1]}</Link>
          {text.schedule[2]}<Link to="/generator-timova">{text.schedule[3]}</Link>{text.schedule[4]}
        </p>
      </section>

      <section className="landing-section">
        <div className="section-header landing-section-header"><h2>{text.usesTitle}</h2></div>
        <div className="landing-features">
          {text.uses.map(([title, body]) => (
            <article key={title} className="landing-feature"><h3>{title}</h3><p>{body}</p></article>
          ))}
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

export default ZdrijebOnline;
