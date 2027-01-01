import React, { useMemo, useState } from 'react';
import { Move, PlayerLink, useTeamText } from './TeamParts';

/**
 * Tablica igrača, ista za trenutnu i za prošle sezone. Klik na naslov stupca
 * mijenja poredak. `live` dodaje strelice i poveznice na igrače, a bez `elo`
 * ostaju samo stupci koje su najstarije arhive spremile.
 */
const PlayerTable = ({ players, live = false, elo = true }) => {
  const { language, text } = useTeamText();
  const [sort, setSort] = useState({ key: elo ? 'elo' : 'goals', dir: 'desc' });
  const columns = elo ? text.columns : text.columns.filter(([key]) => ['matchesPlayed', 'goals', 'assists'].includes(key));

  const sorted = useMemo(() => players.slice().sort((a, b) => {
    // Tko nije igrao ima početni ELO, pa ide na dno, a ne u sredinu.
    const played = Number(b.matchesPlayed > 0) - Number(a.matchesPlayed > 0);
    const diff = Number(a[sort.key] || 0) - Number(b[sort.key] || 0);
    return played || (sort.dir === 'asc' ? diff : -diff);
  }), [players, sort]);

  const pick = (key) => setSort((prev) => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));

  return (
    <div className="scroll-container" data-i18n-ready="">
      <table className="leaderboard-table compact">
        <thead>
          <tr>
            <th>#</th>
            <th>{text.player}</th>
            {columns.map(([key, label, title]) => (
              <th key={key} title={title} aria-sort={sort.key === key ? (sort.dir === 'desc' ? 'descending' : 'ascending') : undefined}>
                <button type="button" className="tp-sort" aria-label={title} onClick={() => pick(key)}>
                  {label}{sort.key === key ? (sort.dir === 'desc' ? ' ▼' : ' ▲') : ''}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && <tr><td colSpan={columns.length + 2}>{text.noData}</td></tr>}
          {sorted.map((player, index) => (
            <tr key={player.key || player.id}>
              <td>{index + 1}</td>
              <td>{live ? <PlayerLink name={player.name} /> : <strong>{player.name}</strong>}</td>
              {columns.map(([key]) => key === 'elo' ? (
                <td key={key} className="elo-cell">
                  {player.matchesPlayed > 0 ? (
                    <><strong>{player.elo}</strong>{live && <> <Move move={player.move} language={language} /></>}</>
                  ) : '–'}
                </td>
              ) : <td key={key}>{player[key] || 0}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PlayerTable;
