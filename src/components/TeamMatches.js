import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useTeamPath } from '../hooks/useTeamPath';
import { useTeamSeason } from '../hooks/useTeamSeason';
import { useTeamSeo } from '../hooks/useTeamSeo';
import { isPlayed } from '../utils/elo';
import { groupByMonth, longDate, shortDate, splitSchedule } from '../utils/season';
import { SeasonState, Squads, useTeamText } from './TeamParts';

const MatchRow = ({ match, open, onToggle, language, text, tp }) => {
  const played = isPlayed(match);
  const a = Number(match.scoreA) || 0;
  const b = Number(match.scoreB) || 0;
  const panel = `match-${match.id}`;
  return (
    <li className={open ? 'is-open' : ''}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panel}>
        <span className="tp-row-date">{shortDate(match.date, language)}</span>
        {played ? (
          <span className="tp-row-score">
            <span className={a > b ? 'is-winner' : ''}>{text.teamA}</span>
            <b>{a} : {b}</b>
            <span className={b > a ? 'is-winner' : ''}>{text.teamB}</span>
          </span>
        ) : (
          <span className="tp-row-plan">{match.time || text.noResult}{match.location ? `, ${match.location}` : ''}</span>
        )}
        <svg viewBox="0 0 14 9" aria-hidden="true" focusable="false">
          <path d="M1 1l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" />
        </svg>
      </button>
      {open && (
        <div id={panel} className="tp-row-body">
          <p className="tp-quiet">
            {[longDate(match.date, language), match.time, match.location].filter(Boolean).join(', ')}
          </p>
          <Squads match={match} text={text} />
          <Link to={tp(`/match/${match.id}`)} className="tp-more">{played ? text.details : text.openMatch}</Link>
        </div>
      )}
    </li>
  );
};

// Svaka utakmica je jedan redak; sastavi se otvore na dodir.
const TeamMatches = () => {
  const { teamData } = useTeam();
  const tp = useTeamPath();
  const { language, text } = useTeamText();
  const { loading, error, matches } = useTeamSeason();
  const [opened, setOpened] = useState(undefined);
  useTeamSeo({ path: '/matches', title: language === 'en' ? 'Matches' : 'Utakmice', description: text.seoMatches(teamData?.name || 'StatArena') });

  if (loading || error) return <SeasonState error={error} text={text} />;

  const { upcoming, past } = splitSchedule(matches);
  const groups = [
    ...(upcoming.length > 0 ? [{ key: 'upcoming', title: text.upcoming, matches: upcoming }] : []),
    ...groupByMonth(past, language),
  ];
  if (groups.length === 0) {
    return (
      <div className="empty-state" data-i18n-ready=""><h2>{text.empty}</h2><p>{text.emptyText}</p></div>
    );
  }
  // Dok posjetitelj ništa ne dodirne, otvorena je prva utakmica s popisa.
  const openId = opened === undefined ? groups[0].matches[0].id : opened;

  return (
    <div className="tp-months" data-i18n-ready="">
      {groups.map((group) => (
        <section key={group.key}>
          <h2>{group.title}</h2>
          <ul className="tp-rows">
            {group.matches.map((match) => (
              <MatchRow
                key={match.id}
                match={match}
                open={openId === match.id}
                onToggle={() => setOpened(openId === match.id ? null : match.id)}
                language={language}
                text={text}
                tp={tp}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

export default TeamMatches;
