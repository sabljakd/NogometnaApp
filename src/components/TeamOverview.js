import React from 'react';
import { Link } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useTeamPath } from '../hooks/useTeamPath';
import { useTeamSeason } from '../hooks/useTeamSeason';
import { useTeamSeo } from '../hooks/useTeamSeo';
import { isPlayed } from '../utils/elo';
import { leaderOf, longDate, rankByElo, splitSchedule, totalGoals } from '../utils/season';
import { Move, PlayerLink, SeasonState, Squads, useTeamText } from './TeamParts';

// Prva stranica tima: zadnja utakmica, vrh tablice i najbolji, bez skrolanja.
const TeamOverview = () => {
  const { teamData } = useTeam();
  const tp = useTeamPath();
  const { language, text } = useTeamText();
  const { loading, error, players, matches } = useTeamSeason();
  useTeamSeo({ description: text.seoOverview(teamData?.name || 'StatArena') });

  if (loading || error) return <SeasonState error={error} text={text} />;

  const { upcoming, past } = splitSchedule(matches);
  const played = past.filter((match) => isPlayed(match));
  const [last, ...earlier] = played;
  const next = upcoming[0];
  const column = (name) => text.columns.find(([key]) => key === name)[1];
  const top = rankByElo(players).filter((player) => player.matchesPlayed > 0).slice(0, 8);
  const best = [
    [text.bestGoals, leaderOf(players, 'goals')],
    [text.bestAssists, leaderOf(players, 'assists')],
    [text.bestMvp, leaderOf(players, 'mvpPoints')],
  ].filter(([, leader]) => leader);

  if (!last && !next) {
    return (
      <div className="empty-state" data-i18n-ready="">
        <h2>{text.empty}</h2>
        <p>{text.emptyText}</p>
      </div>
    );
  }

  return (
    <div data-i18n-ready="">
      {played.length > 0 && (
        <p className="tp-summary">{text.matches(played.length)}, {text.goals(totalGoals(played))}</p>
      )}

      {next && (
        <section className="tp-next">
          <div>
            <h2>{text.nextMatch}</h2>
            <p>
              <strong>{longDate(next.date, language)}{next.time ? `, ${next.time}` : ''}</strong>
              {next.location && <span>{next.location}</span>}
            </p>
          </div>
          <Link to={tp(`/match/${next.id}`)} className="lp-btn">{text.openMatch}</Link>
        </section>
      )}

      {last && (
        <div className="tp-overview">
          <section className="tp-last">
            <div className="tp-head">
              <h2>{text.lastMatch}</h2>
              <span>{longDate(last.date, language)}</span>
            </div>
            <div className="tp-card">
              <div className="tp-score">
                <strong>{text.teamA}</strong>
                <b>
                  <span className={Number(last.scoreA) > Number(last.scoreB) ? 'is-winner' : ''}>{last.scoreA}</span>
                  {' : '}
                  <span className={Number(last.scoreB) > Number(last.scoreA) ? 'is-winner' : ''}>{last.scoreB}</span>
                </b>
                <strong>{text.teamB}</strong>
              </div>
              <Squads match={last} text={text} />
              <Link to={tp(`/match/${last.id}`)} className="lp-btn">{text.details}</Link>
            </div>
          </section>

          {top.length > 0 && (
            <section className="tp-top">
              <div className="tp-head"><h2>{text.table}</h2></div>
              <div className="tp-card">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">{text.player}</th>
                      <th scope="col">ELO</th>
                      <th scope="col" className="tp-wide">{column('wins')}</th>
                      <th scope="col" className="tp-wide">{column('goals')}</th>
                      <th scope="col" className="tp-wide">{column('assists')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {top.map((player, i) => (
                      <tr key={player.key}>
                        <td>{i + 1}</td>
                        <th scope="row"><PlayerLink name={player.name} /></th>
                        <td><strong>{player.elo}</strong> <Move move={player.move} language={language} /></td>
                        <td className="tp-wide">{player.wins}</td>
                        <td className="tp-wide">{player.goals}</td>
                        <td className="tp-wide">{player.assists}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Link to={tp('/leaderboard')} className="tp-more">{text.fullTable}</Link>
              </div>
            </section>
          )}

          {best.length > 0 && (
            <section className="tp-best">
              <div className="tp-head"><h2>{text.best}</h2></div>
              <dl>
                {best.map(([label, { value, names }]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <b>{value.toLocaleString(language === 'en' ? 'en-GB' : 'hr-HR')}</b>
                      <span>
                        <PlayerLink name={names[0]} />
                        {names.length > 1 && ` ${text.more(names.length - 1)}`}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {earlier.length > 0 && (
            <section className="tp-before">
              <div className="tp-head"><h2>{text.before}</h2></div>
              <ul>
                {earlier.slice(0, 4).map((match) => (
                  <li key={match.id}>
                    <Link to={tp(`/match/${match.id}`)}>
                      <span>{longDate(match.date, language)}</span>
                      <b>{match.scoreA} : {match.scoreB}</b>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to={tp('/matches')} className="tp-more-light">{text.allMatches}</Link>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default TeamOverview;
