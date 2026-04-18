// ✅ Leaderboard.js — čita iz teams/{teamId}/players i teams/{teamId}/matches
import React, { useState, useEffect, useCallback } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import '../App.css';

const Leaderboard = () => {
  const { teamId, teamData, loading: teamLoading } = useTeam();
  const [players, setPlayers] = useState([]);
  const [sortedPlayers, setSortedPlayers] = useState([]);
  const [sortType, setSortType] = useState('mvpPoints');
  const [dayFilter, setDayFilter] = useState("sve");
  const [mvp, setMvp] = useState(null);

  useEffect(() => {
    if (!teamId) return;

    const applyFilter = async () => {
      try {
        const playersSnapshot = await getDocs(collection(db, "teams", teamId, "players"));
        const matchesSnapshot = await getDocs(collection(db, "teams", teamId, "matches"));

        const playersData = playersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        }));

        const matchesData = matchesSnapshot.docs.map(doc => doc.data());

        const filteredMatches = matchesData.filter(match =>
          dayFilter === "sve" ? true : match.day === dayFilter
        );

        const updatedPlayers = calculateStats(playersData, filteredMatches);
        setPlayers(updatedPlayers);
      } catch (error) {
        console.error("❌ Greška pri dohvaćanju podataka:", error);
      }
    };

    applyFilter();
  }, [dayFilter, teamId]);

  const getTopMVPs = (playersList) => {
    return [...playersList]
      .map(player => {
        const goals = Number(player.goals) || 0;
        const assists = Number(player.assists) || 0;
        const wins = Number(player.wins) || 0;
        const goalDiff = Number(player.goalDifference) || 0;
  
        const mvpPoints = goals + assists * 0.5 + wins * 3 + goalDiff * 0.5;
  
        return {
          ...player,
          mvpPoints: mvpPoints.toFixed(1)
        };
      })
      .sort((a, b) => b.mvpPoints - a.mvpPoints)
      
  };
  

  const calculateStats = (playersList, matchesList) => {
    return playersList.map(player => {
      let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0;
      let matchesPlayed = 0, goals = 0, assists = 0;      

      matchesList.forEach(match => {
        const isInTeamA = match.teamA?.includes(player.name);
        const isInTeamB = match.teamB?.includes(player.name);
        const stats = match.stats?.[player.name];
        if (stats) {
          goals += stats.goals || 0;
          assists += stats.assists || 0;
        }        

        if (isInTeamA || isInTeamB) {
          matchesPlayed++;
          const isTeamA = isInTeamA;
          const teamGoals = isTeamA ? match.scoreA : match.scoreB;
          const opponentGoals = isTeamA ? match.scoreB : match.scoreA;

          goalsFor += teamGoals;
          goalsAgainst += opponentGoals;

          if (teamGoals > opponentGoals) wins++;
          else if (teamGoals < opponentGoals) losses++;
          else draws++;
        }
      });

      const successRate = matchesPlayed > 0 ? ((wins / matchesPlayed) * 100).toFixed(1) + "%" : "0%";
      const points = wins * 3 + draws * 2 + losses;
      const successPoints = ((parseFloat(successRate) / 100) * points).toFixed(1);
      const goalDifference = goalsFor - goalsAgainst;
      const mvpPoints = (goals) + (assists * 0.5) + (wins * 3) + (goalDifference * 0.5);

      return {
        ...player,
        wins,
        draws,
        losses,
        matchesPlayed,
        goals,
        assists,
        points,
        goalsFor,
        goalsAgainst,
        goalDifference: goalsFor - goalsAgainst,
        successRate,
        successPoints,
        mvpPoints: mvpPoints.toFixed(1),
      };
      
    });
  };

  const sortLeaderboard = useCallback((playersList, type) => {
    const sorted = [...playersList].sort((a, b) => (b[type] || 0) - (a[type] || 0));
    setSortedPlayers(sorted);
  }, []);

  useEffect(() => {
    if (players.length > 0) {
      sortLeaderboard(players, sortType);
      findMVP(players);
    }
  }, [players, sortType, sortLeaderboard]);

  const findMVP = (playersList) => {
    let bestMvp = null;
    let maxMvpPoints = -1;
    playersList.forEach(player => {
      const mvpPoints = (player.goals || 0) * 1 + (player.assists || 0) * 0.5 + (player.wins || 0) * 3 + (player.goalDifference || 0) * 0.5;
      if (mvpPoints > maxMvpPoints) {
        maxMvpPoints = mvpPoints;
        bestMvp = player;
      }
    });
    setMvp(bestMvp);
  };

  

  if (teamLoading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  return (
    <div className="leaderboard-container">
      <div className="section-header">
        <h2>
          <span role="img" aria-label="trophy">🏆</span> Rang-lista igrača
          {teamData?.name && <span style={{ color: 'var(--text-3)', fontWeight: 400, marginLeft: 10, fontSize: '0.85em' }}>· {teamData.name}</span>}
        </h2>
      </div>

      <div className="sort-buttons">
        <button className={sortType === 'points' ? 'active' : ''} onClick={() => setSortType('points')}>Bodovi</button>
        <button className={sortType === 'successPoints' ? 'active' : ''} onClick={() => setSortType('successPoints')}>Uspješnost × Bodovi</button>
        <button className={sortType === 'successRate' ? 'active' : ''} onClick={() => setSortType('successRate')}>Uspješnost</button>
        <button className={sortType === 'goalDifference' ? 'active' : ''} onClick={() => setSortType('goalDifference')}>Gol razlika</button>
      </div>

      <div className="filter-bar">
        <button className={dayFilter === 'sve' ? 'active' : ''} onClick={() => setDayFilter('sve')}>Sve</button>
        <button className={dayFilter === 'utorak' ? 'active' : ''} onClick={() => setDayFilter('utorak')}>Utorak</button>
        <button className={dayFilter === 'petak' ? 'active' : ''} onClick={() => setDayFilter('petak')}>Petak</button>
      </div>

      {mvp && (
        <div className="mvp-box">
          <h3><span role="img" aria-label="medal">🥇</span> MVP sezone: {mvp.name} · {(
            (mvp.goals || 0) * 1 +
            (mvp.assists || 0) * 0.5 +
            (mvp.wins || 0) * 3 +
            (mvp.goalDifference || 0) * 0.5
          ).toFixed(1)} bodova</h3>
        </div>
      )}


      
      <div className="scroll-container">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>#</th><th>Igrač</th><th>Golovi</th><th>Asistencije</th><th>Uspješnost x Bodovi</th><th>Uspješnost</th><th>Bodovi</th><th>Gol Razlika</th><th>Post. Golovi</th><th>Prim. Golovi</th><th>W</th><th>D</th><th>L</th><th>P</th>
            </tr>
          </thead>
          <tbody>
            {sortedPlayers.length > 0 ? (
              sortedPlayers.map((player, index) => (
                <tr key={player.id}>
                  <td>{index + 1}</td>
                  <td>{player.name}</td>
                  <td>{player.goals || 0}</td>
                  <td>{player.assists || 0}</td>
                  <td>{player.successPoints || 0}</td>
                  <td>{player.successRate || "0%"}</td>
                  <td>{player.mvpPoints || 0}</td>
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
              <tr><td colSpan="15">Nema dostupnih podataka</td></tr>
            )}
          </tbody>
        </table>
        </div>


        {sortedPlayers.length > 0 && (
  <div className="mvp-table">
    <h3><span role="img" aria-label="medal">🏅</span> Top MVP igrači</h3>
    <div className="scroll-container">
    <table className="leaderboard-table">
      <thead>
        <tr>
          <th>#</th><th>Igrač</th><th>MVP Bodovi</th>
        </tr>
      </thead>
      <tbody>
        {getTopMVPs(sortedPlayers).map((player, index) => (
          <tr key={player.id}>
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
