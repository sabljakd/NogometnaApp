import React, { useState, useEffect, useCallback } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { buildRoster, calculateRosterStats } from '../utils/roster';
import '../App.css';

const Leaderboard = () => {
  const { teamId, teamData, loading: teamLoading } = useTeam();
  const [players, setPlayers] = useState([]);
  const [sortedPlayers, setSortedPlayers] = useState([]);
  const [sortType] = useState('mvpPoints');
  const [openModal, setOpenModal] = useState(null);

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

  const getTopMVPs = (list) =>
    [...list].sort((a, b) => Number(b.mvpPoints || 0) - Number(a.mvpPoints || 0));

  const getTopScorers = (list) =>
    [...list].sort((a, b) => Number(b.goals || 0) - Number(a.goals || 0));

  const sortLeaderboard = useCallback((list, type) => {
    const sorted = [...list].sort((a, b) => {
      const aVal = type === 'successRate' ? parseFloat(a[type] || 0) : Number(a[type] || 0);
      const bVal = type === 'successRate' ? parseFloat(b[type] || 0) : Number(b[type] || 0);
      return bVal - aVal;
    });
    setSortedPlayers(sorted);
  }, []);

  useEffect(() => {
    if (players.length === 0) {
      setSortedPlayers([]);
      return;
    }
    sortLeaderboard(players, sortType);
  }, [players, sortType, sortLeaderboard]);

  useEffect(() => {
    if (!openModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openModal]);

  if (teamLoading) {
    return <div className="loading-screen">Ucitavanje tima...</div>;
  }

  const modalRows =
    openModal === 'scorers'
      ? getTopScorers(sortedPlayers)
      : openModal === 'mvp'
      ? getTopMVPs(sortedPlayers)
      : [];

  const modalTitle =
    openModal === 'scorers' ? 'Najbolji strijelci' : 'Top MVP igraci';
  const modalValueLabel =
    openModal === 'scorers' ? 'Golovi' : 'MVP bodovi';
  const modalValue = (p) =>
    openModal === 'scorers' ? p.goals || 0 : p.mvpPoints || 0;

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
              {' '}
              {teamData.name}
            </span>
          )}
        </h2>
      </div>

      <div className="leaderboard-actions">
        <button
          type="button"
          className="leaderboard-action-btn"
          onClick={() => setOpenModal('scorers')}
          disabled={sortedPlayers.length === 0}
        >
          Najbolji strijelci
        </button>
        <button
          type="button"
          className="leaderboard-action-btn"
          onClick={() => setOpenModal('mvp')}
          disabled={sortedPlayers.length === 0}
        >
          Top MVP igraci
        </button>
      </div>

      <div className="scroll-container">
        <table className="leaderboard-table compact">
          <thead>
            <tr>
              <th>#</th>
              <th>Igrac</th>
              <th>G</th>
              <th>A</th>
              <th>UxB</th>
              <th>U%</th>
              <th>B</th>
              <th>+/-</th>
              <th>GF</th>
              <th>GA</th>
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

      {openModal && (
        <div
          className="lb-modal-overlay"
          onClick={() => setOpenModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="lb-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lb-modal-header">
              <h3>{modalTitle}</h3>
              <button
                type="button"
                className="lb-modal-close"
                aria-label="Zatvori"
                onClick={() => setOpenModal(null)}
              >
                {'×'}
              </button>
            </div>
            <div className="scroll-container">
              <table className="leaderboard-table compact">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Igrac</th>
                    <th>{modalValueLabel}</th>
                  </tr>
                </thead>
                <tbody>
                  {modalRows.map((player, index) => (
                    <tr key={`${openModal}-${player.key || player.id}`}>
                      <td>{index + 1}</td>
                      <td>{player.name}</td>
                      <td>{modalValue(player)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
