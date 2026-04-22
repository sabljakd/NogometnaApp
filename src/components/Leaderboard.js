import React, { useState, useEffect, useCallback } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { buildRoster, calculateRosterStats } from '../utils/roster';
import '../App.css';

const Leaderboard = () => {
  const { teamId, teamData, loading: teamLoading } = useTeam();
  const [players, setPlayers] = useState([]);
  const [sortedPlayers, setSortedPlayers] = useState([]);
  const [sortType, setSortType] = useState('mvpPoints');
  const [mvp, setMvp] = useState(null);

  useEffect(() => {
    if (!teamId) return;

    const loadStats = async () => {
      try {
        const [playersSnapshot, membersSnapshot, matchesSnapshot] = await Promise.all([
          getDocs(collection(db, 'teams', teamId, 'players')),
          getDocs(collection(db, 'teams', teamId, 'members')),
          getDocs(collection(db, 'teams', teamId, 'matches')),
        ]);

        const roster = buildRoster(
          playersSnapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
          membersSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
        const matches = matchesSnapshot.docs.map((d) => d.data());

        setPlayers(calculateRosterStats(roster, matches));
      } catch (error) {
        console.error('Greska pri dohvacanju podataka:', error);
      }
    };

    loadStats();
  }, [teamId]);

  const getTopMVPs = (playersList) =>
    [...playersList].sort((a, b) => Number(b.mvpPoints || 0) - Number(a.mvpPoints || 0));

  const sortLeaderboard = useCallback((playersList, type) => {
    const sorted = [...playersList].sort((a, b) => {
      const aVal = type === 'successRate' ? parseFloat(a[type] || 0) : Number(a[type] || 0);
      const bVal = type === 'successRate' ? parseFloat(b[type] || 0) : Number(b[type] || 0);
      return bVal - aVal;
    });
    setSortedPlayers(sorted);
  }, []);

  useEffect(() => {
    if (players.length === 0) {
      setSortedPlayers([]);
      setMvp(null);
      return;
    }
    sortLeaderboard(players, sortType);
    const best = [...players].sort(
      (a, b) => Number(b.mvpPoints || 0) - Number(a.mvpPoints || 0)
    )[0];
    setMvp(best || null);
  }, [players, sortType, sortLeaderboard]);

  if (teamLoading) {
    return <div className="loading-screen">Ucitavanje tima...</div>;
  }

  return (
    <div className="leaderboard-container">
      <div className="section-header">
        <h2>
          Rang-lista igraca
          {teamData?.name && (
            <span
              style={{
                color: 'var(--text-3)',
                fontWeight: 400,
                marginLeft: 10,
                fontSize: '0.85em',
              }}
            >
              · {teamData.name}
            </span>
          )}
        </h2>
      </div>

      <div className="sort-buttons">
        <button className={sortType === 'points' ? 'active' : ''} onClick={() => setSortType('points')}>
          Bodovi
        </button>
        <button
          className={sortType === 'successPoints' ? 'active' : ''}
          onClick={() => setSortType('successPoints')}
        >
          Uspjesnost x Bodovi
        </button>
        <button
          className={sortType === 'successRate' ? 'active' : ''}
          onClick={() => setSortType('successRate')}
        >
          Uspjesnost
        </button>
        <button
          className={sortType === 'goalDifference' ? 'active' : ''}
          onClick={() => setSortType('goalDifference')}
        >
          Gol razlika
        </button>
      </div>

      {mvp && (
        <div className="mvp-box">
          <h3>MVP sezone: {mvp.name} · {mvp.mvpPoints} bodova</h3>
        </div>
      )}

      <div className="scroll-container">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Igrac</th>
              <th>Golovi</th>
              <th>Asistencije</th>
              <th>Uspjesnost x Bodovi</th>
              <th>Uspjesnost</th>
              <th>Bodovi</th>
              <th>Gol razlika</th>
              <th>Post. golovi</th>
              <th>Prim. golovi</th>
              <th>W</th>
              <th>D</th>
              <th>L</th>
              <th>P</th>
            </tr>
          </thead>
          <tbody>
            {sortedPlayers.length > 0 ? (
              sortedPlayers.map((player, index) => (
                <tr key={player.key || player.id}>
                  <td>{index + 1}</td>
                  <td>{player.name}</td>
                  <td>{player.goals || 0}</td>
                  <td>{player.assists || 0}</td>
                  <td>{player.successPoints || 0}</td>
                  <td>{player.successRate || '0%'}</td>
                  <td>{player.points || 0}</td>
                  <td>{player.goalDifference || 0}</td>
                  <td>{player.goalsFor || 0}</td>
                  <td>{player.goalsAgainst || 0}</td>
                  <td>{player.wins || 0}</td>
                  <td>{player.draws || 0}</td>
                  <td>{player.losses || 0}</td>
                  <td>{player.matchesPlayed || 0}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="14">Nema dostupnih podataka</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {sortedPlayers.length > 0 && (
        <div className="mvp-table">
          <h3>Top MVP igraci</h3>
          <div className="scroll-container">
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Igrac</th>
                  <th>MVP bodovi</th>
                </tr>
              </thead>
              <tbody>
                {getTopMVPs(sortedPlayers).map((player, index) => (
                  <tr key={`mvp-${player.key || player.id}`}>
                    <td>{index + 1}</td>
                    <td>{player.name}</td>
                    <td>{player.mvpPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
