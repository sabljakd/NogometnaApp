import React, { useState, useEffect } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const DivisionGenerator = () => {
  const { teamId, loading: teamLoading } = useTeam();
  const [players, setPlayers] = useState([]);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);

  useEffect(() => {
    if (!teamId) return;
    const fetchPlayers = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "teams", teamId, "players"));
        let playersList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        // Sort players by ranking (default sorting by points, descending)
        playersList.sort((a, b) => (b.points || 0) - (a.points || 0));
        setPlayers(playersList);
      } catch (error) {
        console.error("Error fetching players:", error);
      }
    };

    fetchPlayers();
  }, [teamId]);

  const handleSelectPlayer = (player) => {
    if (selectedPlayers.find(p => p.id === player.id)) {
      setSelectedPlayers(selectedPlayers.filter(p => p.id !== player.id));
    } else {
      setSelectedPlayers([...selectedPlayers, player]);
    }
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

  const generateTeams = async () => {
    if (!teamId) return;
    try {
      const matchesSnapshot = await getDocs(collection(db, "teams", teamId, "matches"));
      const matchesData = matchesSnapshot.docs.map(doc => doc.data());

      const updatedSelected = calculateStats(selectedPlayers, matchesData);
      const sortedSelected = updatedSelected.sort((a, b) => (b.mvpPoints || 0) - (a.mvpPoints || 0));

      let teamAList = [];
      let teamBList = [];
      const pattern = "abbaabbaabbaabba";

      sortedSelected.forEach((player, index) => {
        if (pattern[index % pattern.length] === 'a') {
          teamAList.push(player);
        } else {
          teamBList.push(player);
        }
      });

      setTeamA(teamAList);
      setTeamB(teamBList);
    } catch (error) {
      console.error("❌ Greška pri generiranju timova:", error);
    }
  };

  const initials = (name) => {
    if (!name) return "?";
    return name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  };

  const clearSelection = () => {
    setSelectedPlayers([]);
    setTeamA([]);
    setTeamB([]);
  };

  if (teamLoading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  return (
    <div className="division-container">
      <div className="section-header">
        <h2>📋 Podjela timova</h2>
        <span className="section-badge">{selectedPlayers.length} odabrano</span>
      </div>

      <p style={{ marginBottom: 20, color: 'var(--text-2)' }}>
        Klikni na igrače koje želiš uključiti u novu utakmicu. Generator raspodjeljuje timove prema MVP bodovima za balansirane timove.
      </p>

      <div className="player-grid">
        {players.map(player => {
          const isSelected = selectedPlayers.find(p => p.id === player.id);
          return (
            <div
              key={player.id}
              className={`player-card ${isSelected ? 'selected' : ''}`}
              onClick={() => handleSelectPlayer(player)}
            >
              <div className="player-avatar">{initials(player.name)}</div>
              <span className="player-name">{player.name}</span>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
        <button onClick={generateTeams} className="btn btn-primary btn-lg" disabled={selectedPlayers.length < 2}>
          ⚡ Generiraj timove
        </button>
        {selectedPlayers.length > 0 && (
          <button onClick={clearSelection} className="btn btn-secondary btn-lg">
            Poništi odabir
          </button>
        )}
      </div>

      {teamA.length > 0 && teamB.length > 0 && (
        <div className="teams-result">
          <div className="team-result-card team-a">
            <h3>🏆 Tim A</h3>
            <ul>
              {teamA.map(player => <li key={player.id}>{player.name}</li>)}
            </ul>
          </div>
          <div className="team-result-card team-b">
            <h3>⚽ Tim B</h3>
            <ul>
              {teamB.map(player => <li key={player.id}>{player.name}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

/* eslint-enable jsx-a11y/accessible-emoji */

export default DivisionGenerator;