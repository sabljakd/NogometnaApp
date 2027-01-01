import React, { useEffect, useState } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { isPlayed } from '../utils/elo';
import { seasonPlayers } from '../utils/roster';
import { rankByElo, seasonDates, totalGoals } from '../utils/season';
import EloChart from './EloChart';
import PlayerTable from './PlayerTable';
import SeasonImage from './SeasonImage';
import { useTeamText } from './TeamParts';

// Prošle sezone ispod trenutne tablice. Statistika i ELO računaju se iz
// arhiviranih utakmica, isto kao u trenutnoj sezoni. Samo čita.
const SeasonArchive = () => {
  const { teamId, teamData } = useTeam();
  const { language, text } = useTeamText();
  const [seasons, setSeasons] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loaded, setLoaded] = useState({});
  const [imageOpen, setImageOpen] = useState(false);

  useEffect(() => {
    if (!teamId) return undefined;
    let cancelled = false;
    setSelected(null);
    setLoaded({});
    getDocs(collection(db, 'teams', teamId, 'seasons'))
      .then((snap) => {
        if (cancelled) return;
        setSeasons(snap.docs
          .map((d) => {
            const number = Number(d.data()?.number);
            return { id: d.id, number: Number.isFinite(number) ? number : parseInt(d.id, 10) };
          })
          .filter((s) => Number.isFinite(s.number))
          .sort((a, b) => b.number - a.number));
      })
      .catch((error) => console.error('Greška pri dohvaćanju arhive sezona:', error));
    return () => {
      cancelled = true;
    };
  }, [teamId]);

  const isLoaded = Boolean(selected && loaded[selected] && !loaded[selected].error);
  useEffect(() => {
    if (!teamId || !selected || isLoaded) return undefined;
    let cancelled = false;
    const save = (data) => !cancelled && setLoaded((prev) => ({ ...prev, [selected]: data }));
    const read = async (name) =>
      (await getDocs(collection(db, 'teams', teamId, 'seasons', selected, name))).docs.map((d) => ({ ...d.data(), id: d.id }));
    Promise.all([read('players'), read('members'), read('matches')])
      .then(([players, members, matches]) => {
        const played = matches.filter((m) => isPlayed(m));
        const all = seasonPlayers(players, members, played);
        save({ players: played.length > 0 ? all.filter((p) => p.matchesPlayed > 0) : all, matches: played });
      })
      .catch((error) => {
        console.error('Greška pri dohvaćanju sezone iz arhive:', error);
        save({ error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [teamId, selected, isLoaded]);

  if (seasons.length === 0) return null;

  const data = selected ? loaded[selected] : null;
  const season = seasons.find((s) => s.id === selected);
  const pick = (id) => {
    setImageOpen(false);
    setSelected((prev) => (prev === id ? null : id));
  };

  return (
    <section className="tp-archive" data-i18n-ready="">
      <h2>{text.archive}</h2>
      <div className="tp-archive-seasons">
        {seasons.map(({ id, number }) => (
          <button key={id} type="button" aria-expanded={selected === id} onClick={() => pick(id)}>{text.season(number)}</button>
        ))}
      </div>
      {selected && !data && <p role="status">{text.loading}</p>}
      {data && data.error && <p role="alert">{text.error}</p>}
      {data && !data.error && (data.players.length === 0 ? <p>{text.archiveEmpty}</p> : (
        <div key={selected}>
          {data.matches.length > 0 ? (
            <div className="tp-archive-info">
              <p>{text.matches(data.matches.length)}, {text.goals(totalGoals(data.matches))}<br />{seasonDates(data.matches, language)}</p>
              <button type="button" className="lp-btn" aria-expanded={imageOpen} onClick={() => setImageOpen(!imageOpen)}>
                {imageOpen ? text.imageHide : text.imageShow}
              </button>
            </div>
          ) : <p>{text.archiveOld}</p>}
          {imageOpen && <SeasonImage teamName={teamData?.name || ''} number={season.number} players={data.players} matches={data.matches} />}
          <PlayerTable players={data.players} elo={data.matches.length > 0} />
          <EloChart players={rankByElo(data.players)} matches={data.matches} />
        </div>
      ))}
    </section>
  );
};

export default SeasonArchive;
