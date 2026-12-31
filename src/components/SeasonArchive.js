import React, { useEffect, useState } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { useTeamText } from './TeamParts';

const KEYS = ['points', 'matchesPlayed', 'wins', 'draws', 'losses', 'goals', 'assists', 'goalDifference'];

// Tablice prošlih sezona, na dnu trenutne. Bez arhive se ne prikazuje.
const SeasonArchive = () => {
  const { teamId } = useTeam();
  const { text } = useTeamText();
  const [seasons, setSeasons] = useState([]);
  const [selected, setSelected] = useState(null);
  const [players, setPlayers] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!teamId) return undefined;
    let cancelled = false;
    getDocs(collection(db, 'teams', teamId, 'seasons'))
      .then((snap) => {
        if (cancelled) return;
        const list = snap.docs
          .map((d) => {
            const number = Number(d.data()?.number);
            return { id: d.id, number: Number.isFinite(number) ? number : parseInt(d.id, 10) };
          })
          .filter((s) => Number.isFinite(s.number))
          .sort((a, b) => b.number - a.number);
        setSeasons(list);
        setSelected(list.length > 0 ? list[0].id : null);
      })
      .catch((error) => console.error('Greška pri dohvaćanju arhive sezona:', error));
    return () => {
      cancelled = true;
    };
  }, [teamId]);

  useEffect(() => {
    if (!open || !teamId || !selected) return undefined;
    let cancelled = false;
    setPlayers(null);
    getDocs(collection(db, 'teams', teamId, 'seasons', selected, 'players'))
      .then((snap) => !cancelled && setPlayers(snap.docs.map((d) => ({ ...d.data(), id: d.id }))))
      .catch((error) => {
        console.error('Greška pri dohvaćanju igrača iz arhive:', error);
        if (!cancelled) setPlayers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, teamId, selected]);

  if (seasons.length === 0) return null;

  return (
    <details className="tp-archive" data-i18n-ready="" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{text.archive} ({seasons.length})</summary>
      <div className="tp-archive-seasons">
        {seasons.map((season) => (
          <button key={season.id} type="button" aria-pressed={selected === season.id} onClick={() => setSelected(season.id)}>
            {text.season(season.number)}
          </button>
        ))}
      </div>
      {players === null ? <p>{text.loading}</p> : players.length === 0 ? <p>{text.archiveEmpty}</p> : (
        <div className="scroll-container">
          <table className="leaderboard-table compact">
            <thead><tr><th>#</th>{text.archiveCols.map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {players.slice().sort((a, b) => (b.points || 0) - (a.points || 0)).map((player, i) => (
                <tr key={player.id}>
                  <td>{i + 1}</td>
                  <td>{player.name}</td>
                  {KEYS.map((key) => <td key={key}>{player[key] || 0}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
};

export default SeasonArchive;
