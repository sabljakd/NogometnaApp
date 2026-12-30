import React, { useState } from 'react';
import { useTranslation } from '../contexts/LanguageContext';

const PLAYERS = [
  ['Luka', 10], ['Ivan', 7], ['Dino', 4], ['Ante', 8], ['Tomo', 1],
  ['Marko', 9], ['Josip', 11], ['Filip', 6], ['Petar', 5], ['Karlo', 12],
];

// Postotak širine i visine terena: prvih pet mjesta su markeri (gore).
const SPOTS = [
  [50, 38], [22, 29], [78, 29], [50, 21], [50, 4.5],
  [50, 56], [22, 65], [78, 65], [50, 71.5], [50, 85.5],
];

const shuffle = (list) => {
  const next = list.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

const LineupDemo = () => {
  const { t } = useTranslation();
  // order[mjesto] = indeks igrača
  const [order, setOrder] = useState(PLAYERS.map((_, index) => index));

  const names = (from, to) => order.slice(from, to).map((i) => PLAYERS[i][0]).join(', ');
  const summary = `${t('landing.bibs')}: ${names(0, 5)}. ${t('landing.noBibs')}: ${names(5, 10)}.`;

  return (
    <div className="lp-lineup">
      <div className="lp-lineup-head">
        <p>{t('landing.lineupTitle')}</p>
        <button type="button" onClick={() => setOrder(shuffle)}>{t('landing.shuffle')}</button>
      </div>
      <div className="lp-pitch" role="img" aria-label={summary}>
        <svg viewBox="0 0 300 380" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2">
            <rect x="10" y="10" width="280" height="360" />
            <path d="M10 190H290" />
            <circle cx="150" cy="190" r="38" />
            <path d="M85 10v34a18 18 0 0 0 18 18h94a18 18 0 0 0 18-18V10" />
            <path d="M85 370v-34a18 18 0 0 1 18-18h94a18 18 0 0 1 18 18v34" />
          </g>
          <circle cx="150" cy="190" r="5" fill="#ff8a2b" />
        </svg>
        {PLAYERS.map(([name, number], index) => {
          const spot = order.indexOf(index);
          const [left, top] = SPOTS[spot];
          return (
            <span
              key={name}
              className={`lp-player ${spot < 5 ? 'is-bib' : ''}`}
              style={{ left: `${left}%`, top: `${top}%` }}
              aria-hidden="true"
            >
              <svg viewBox="0 0 40 36">
                <path d="M13 2 2 8l4 10 5-2v18h18V16l5 2 4-10-11-6c-2 4-12 4-14 0Z" />
                <text x="20" y="25" textAnchor="middle">{number}</text>
              </svg>
              <span>{name}</span>
            </span>
          );
        })}
      </div>
      <div className="lp-lineup-key" aria-hidden="true">
        <span className="is-bib">{t('landing.bibs')}</span>
        <span>{t('landing.noBibs')}</span>
      </div>
    </div>
  );
};

export default LineupDemo;
