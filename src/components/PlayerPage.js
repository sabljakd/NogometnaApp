import React, { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useTeamPath } from '../hooks/useTeamPath';
import { useTeamSeason } from '../hooks/useTeamSeason';
import { useTeamSeo } from '../hooks/useTeamSeo';
import { findBySlug, playerMatches, playerSlug, rankByElo, shortDate } from '../utils/season';
import EloChart from './EloChart';
import { Move, PlayerLink, SeasonState, useTeamText } from './TeamParts';

const FIRST_MATCHES = 6;
const GIFS = [
  'https://media1.giphy.com/media/kxUhZ0TY46X1Dk48ru/giphy.gif',
  'https://media4.giphy.com/media/i8Udr19doZnqEQTPxu/giphy.gif',
  'https://media0.giphy.com/media/8TY5Uw0CNztcwYuP1t/giphy.gif',
  'https://media0.giphy.com/media/dyuc5DfSUg1RGg8P3p/giphy.gif',
];

// Javna stranica jednog igrača, otvara se klikom na ime. Bez prijave.
const PlayerPage = () => {
  const { player: param } = useParams();
  const location = useLocation();
  const { teamData } = useTeam();
  const tp = useTeamPath();
  const { language, text } = useTeamText();
  const { loading, error, players, matches } = useTeamSeason();
  const [showAll, setShowAll] = useState(false);
  const gif = useMemo(() => GIFS[Math.floor(Math.random() * GIFS.length)], []);

  const slug = decodeURIComponent(param);
  const names = players.map((p) => p.name);
  const linked = location.state?.name;
  const name = names.includes(linked) && playerSlug(linked) === slug ? linked : findBySlug(names, slug);
  const team = teamData?.name || 'StatArena';
  useTeamSeo({
    path: `/player/${param}`,
    title: name || text.playerMissing,
    description: text.seoPlayer(name || text.player, team),
    noindex: true,
  });

  if (loading || error) return <SeasonState error={error} text={text} />;

  if (!name) {
    return (
      <div className="empty-state" data-i18n-ready="">
        <h2>{text.playerMissing}</h2>
        <p>{text.playerMissingText}</p>
        <Link to={tp('/leaderboard')} className="lp-btn">{text.backToTable}</Link>
      </div>
    );
  }

  const ranked = rankByElo(players).filter((p) => p.matchesPlayed > 0);
  const place = ranked.findIndex((p) => p.name === name);
  const player = players.find((p) => p.name === name);
  const list = playerMatches(name, matches);
  const recent = list.slice(0, 5);
  const start = Math.max(0, Math.min(place - 2, ranked.length - 5));
  const perMatch = (value) =>
    (value / player.matchesPlayed).toLocaleString(language === 'en' ? 'en-GB' : 'hr-HR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className="tp-player" data-i18n-ready="">
      <section className="tp-player-head">
        <h2>{name}</h2>
        {place < 0 ? <p>{text.notPlayed}</p> : (
          <>
            <p>{text.place(place + 1)}, {text.matches(player.matchesPlayed)}</p>
            <dl>
              {[['ELO', player.elo], [text.statGoals, player.goals], [text.statAssists, player.assists], [text.statWins, player.wins]].map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            <p>{text.average(perMatch(player.goals), perMatch(player.assists))}</p>
          </>
        )}
      </section>

      {recent.length > 0 && (
        <section>
          <div className="tp-head"><h2>{text.form(recent.length)}</h2></div>
          <ol className="tp-form">
            {recent.map(({ match, own, other, result }) => (
              <li key={match.id} className={`is-${result}`}>
                <Link to={tp(`/match/${match.id}`)}>
                  <strong>{text[result]}</strong>
                  <b>{own} : {other}</b>
                  <span>{shortDate(match.date, language)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {place >= 0 && <EloChart players={players} matches={matches} player={name} />}

      {place >= 0 && (
        <div className="tp-player-cols">
          <section>
            <div className="tp-head"><h2>{text.playerMatches}</h2></div>
            <ul className="tp-card tp-player-matches">
              {(showAll ? list : list.slice(0, FIRST_MATCHES)).map(({ match, own, other, result, goals, assists }) => (
                <li key={match.id}>
                  <Link to={tp(`/match/${match.id}`)}>
                    <span>{shortDate(match.date, language)}</span>
                    <b className={`is-${result}`}>{own} : {other}<span className="sr-only"> {text[result]}</span></b>
                    <span>{text.contribution(goals, assists)}</span>
                  </Link>
                </li>
              ))}
              {list.length > FIRST_MATCHES && (
                <li>
                  <button type="button" className="tp-more" onClick={() => setShowAll(!showAll)}>
                    {showAll ? text.showLess : text.showAll(list.length)}
                  </button>
                </li>
              )}
            </ul>
          </section>

          <section>
            <div className="tp-head"><h2>{text.around}</h2></div>
            <div className="tp-card tp-around">
              <ol start={start + 1}>
                {ranked.slice(start, start + 5).map((p, i) => (
                  <li key={p.key} className={p.name === name ? 'is-me' : ''}>
                    <span>{start + i + 1}</span>
                    <PlayerLink name={p.name} />
                    <strong>{p.elo}</strong>
                    <Move move={p.move} language={language} />
                  </li>
                ))}
              </ol>
              <Link to={tp('/leaderboard')} className="tp-more">{text.fullTable}</Link>
            </div>
          </section>
        </div>
      )}

      <img className="tp-gif" src={gif} alt="" loading="lazy" />
    </div>
  );
};

export default PlayerPage;
