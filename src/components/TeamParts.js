// Mali dijelovi koje dijele stranice tima.
import React from 'react';
import { Link } from 'react-router-dom';
import { useTeamPath } from '../hooks/useTeamPath';
import { useTranslation } from '../contexts/LanguageContext';
import { playerSlug } from '../utils/season';
import TEXT from './teamText';

export const useTeamText = () => {
  const { language } = useTranslation();
  return { language, text: TEXT[language] };
};

// Ime ide i u stanju linka, za slučaj da dva imena daju istu adresu.
export const PlayerLink = ({ name, className, children }) => {
  const tp = useTeamPath();
  return (
    <Link className={className} to={{ pathname: tp(`/player/${encodeURIComponent(playerSlug(name))}`), state: { name } }}>
      {children || name}
    </Link>
  );
};

export const Move = ({ move, language }) => {
  const up = move > 0;
  const label = language === 'en'
    ? (move ? `${up ? 'Up' : 'Down'} ${Math.abs(move)} since the last match` : 'Same place as before the last match')
    : (move ? `${up ? 'Gore' : 'Dolje'} za ${Math.abs(move)} od zadnjeg termina` : 'Isto mjesto kao i prije zadnjeg termina');
  return (
    <span className={`elo-move ${up ? 'is-up' : move < 0 ? 'is-down' : ''}`} title={label}>
      <span aria-hidden="true">{up ? '▲' : move < 0 ? '▼' : '–'}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
};

export const Squads = ({ match, text }) =>
  match.teamA?.length || match.teamB?.length ? (
    <div className="tp-squads">
      {[['A', match.teamA], ['B', match.teamB]].map(([key, team]) => (
        <ul key={key} aria-label={key === 'A' ? text.teamA : text.teamB}>
          {(team || []).map((name) => <li key={name}><PlayerLink name={name} /></li>)}
        </ul>
      ))}
    </div>
  ) : (
    <p className="tp-quiet">{text.noTeams}</p>
  );

export const SeasonState = ({ error, text }) => (
  <div className="loading-screen" data-i18n-ready="" role={error ? 'alert' : undefined}>{error ? text.error : text.loading}</div>
);
