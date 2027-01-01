import React, { useState, useEffect } from 'react';
import { db, collection, getDocs } from '../firebase';
import { Link, useHistory } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useTranslation } from '../contexts/LanguageContext';
import { useCanEditTeam } from '../hooks/useIsTeamOwner';
import { useTeamPath } from '../hooks/useTeamPath';
import { useTeamSeo } from '../hooks/useTeamSeo';
import { formatDay, toDateString } from '../utils/schedule';
import { buildRoster, calculateRosterStats } from '../utils/roster';
import { averageElo, splitByElo } from '../utils/elo';
import '../App.css';

const DivisionGenerator = ({ user }) => {
  const history = useHistory();
  const tp = useTeamPath();
  const { language } = useTranslation();
  const canEdit = useCanEditTeam(user);
  const [upcoming, setUpcoming] = useState([]);
  const [copied, setCopied] = useState(false);
  const { teamId, loading: teamLoading } = useTeam();
  const [players, setPlayers] = useState([]);
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);

  useTeamSeo({ path: '/division', title: language === 'en' ? 'Team split' : 'Podjela ekipa', noindex: true });

  useEffect(() => {
    if (!teamId) return;

    const fetchPlayers = async () => {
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
        const rankedPlayers = calculateRosterStats(roster, matches).sort(
          (a, b) => b.elo - a.elo || (a.name || '').localeCompare(b.name || '')
        );

        setPlayers(rankedPlayers);

        const today = toDateString(new Date());
        setUpcoming(
          matchesSnapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((m) => m.date && m.date >= today)
            .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
            .slice(0, 3)
        );
      } catch (error) {
        console.error('Error fetching players:', error);
      }
    };

    fetchPlayers();
  }, [teamId]);

  const handleSelectPlayer = (player) => {
    if (selectedPlayers.find((p) => p.key === player.key)) {
      setSelectedPlayers(selectedPlayers.filter((p) => p.key !== player.key));
      return;
    }
    setSelectedPlayers([...selectedPlayers, player]);
  };

  const generateTeams = () => {
    const teams = splitByElo(selectedPlayers);
    setTeamA(teams.teamA);
    setTeamB(teams.teamB);
  };

  const names = (list) => list.map((player) => player.name);

  // Ekipe se samo upisuju u utakmicu; sprema ih "Spremi utakmicu", koja
  // usput točno preračuna broj odigranih utakmica.
  const putInMatch = (matchId) => {
    history.push(tp(`/match/${matchId}`), {
      teams: { teamA: names(teamA), teamB: names(teamB) },
    });
  };

  const copyTeams = async () => {
    const word = language === 'en' ? 'Team' : 'Tim';
    const text = `${word} A:\n${names(teamA).join('\n')}\n\n${word} B:\n${names(teamB).join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Kopiranje nije uspjelo:', error);
    }
  };

  const initials = (name) => {
    if (!name) return '?';
    return name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const clearSelection = () => {
    setSelectedPlayers([]);
    setTeamA([]);
    setTeamB([]);
  };

  if (teamLoading) {
    return <div className="loading-screen">Učitavanje tima...</div>;
  }

  return (
    <div className="division-container">
      <div className="section-header">
        <h2>Podjela timova</h2>
        <span className="section-badge">{selectedPlayers.length} odabrano</span>
      </div>

      <p style={{ marginBottom: 20, color: 'var(--text-2)' }}>
        Klikni tko igra. Ekipe se slažu prema ELO rejtingu, da budu podjednako jake. Klikni ponovno za drugu podjelu.
      </p>

      <div className="player-grid">
        {players.map((player) => {
          const isSelected = selectedPlayers.find((p) => p.key === player.key);
          return (
            <div
              key={player.key}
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
          Generiraj timove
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
            <h3>Tim A <span>prosjek ELO {averageElo(teamA)}</span></h3>
            <ul>
              {teamA.map((player) => (
                <li key={player.key}>{player.name} <span className="team-result-elo">{player.elo}</span></li>
              ))}
            </ul>
          </div>
          <div className="team-result-card team-b">
            <h3>Tim B <span>prosjek ELO {averageElo(teamB)}</span></h3>
            <ul>
              {teamB.map((player) => (
                <li key={player.key}>{player.name} <span className="team-result-elo">{player.elo}</span></li>
              ))}
            </ul>
          </div>
          <div className="division-next">
            {canEdit && upcoming.map((match) => (
              <button key={match.id} type="button" className="btn btn-primary btn-lg" onClick={() => putInMatch(match.id)}>
                Upiši u utakmicu: {formatDay(match.date, language)}{match.time ? ` u ${match.time}` : ''}
              </button>
            ))}
            {canEdit && upcoming.length === 0 && (
              <Link to={tp('/schedule')} className="btn btn-primary btn-lg">Dodaj termin za ove ekipe</Link>
            )}
            <button type="button" className="btn btn-secondary btn-lg" onClick={copyTeams}>
              {copied ? 'Kopirano' : 'Kopiraj za chat'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DivisionGenerator;
