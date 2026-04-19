import React, { useState, useEffect } from 'react';
import { db, collection, doc, getDoc, getDocs, updateDoc } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { useTeamPath } from '../hooks/useTeamPath';
import { useIsTeamOwner } from '../hooks/useIsTeamOwner';
import { useParams, useHistory } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const MatchDetails = ({ user }) => {
  const { teamId, loading: teamLoading } = useTeam();
  const tp = useTeamPath();
  const isTeamOwner = useIsTeamOwner(user);
  const { id } = useParams();
  const history = useHistory();
  const [match, setMatch] = useState(null);
  const [players, setPlayers] = useState([]);
  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [stats, setStats] = useState({});
  const [statsData, setStatsData] = useState([]);

  useEffect(() => {
    if (!teamId) return;

    const fetchMatch = async () => {
      try {
        const matchRef = doc(db, "teams", teamId, "matches", id);
        const matchSnap = await getDoc(matchRef);
        if (matchSnap.exists()) {
          const matchData = matchSnap.data();
          setMatch({ id: matchSnap.id, ...matchData });

          setTeamA(matchData.teamA || []);
          setTeamB(matchData.teamB || []);
          setScoreA(matchData.scoreA || 0);
          setScoreB(matchData.scoreB || 0);
          setStats(matchData.stats || {});

          if (matchData.stats) {
            const formattedStats = Object.keys(matchData.stats).map(player => ({
              name: player,
              goals: matchData.stats[player].goals || 0,
              assists: matchData.stats[player].assists || 0,
            }));
            setStatsData(formattedStats);
          }
        } else {
          history.push(tp("/schedule"));
        }
      } catch (error) {
        console.error("Greška pri dohvaćanju utakmice:", error);
      }
    };

    const fetchPlayers = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "teams", teamId, "players"));
        setPlayers(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error("Greška pri dohvaćanju igrača:", error);
      }
    };

    fetchMatch();
    fetchPlayers();
  }, [id, history, teamId, tp]);

  const handleAddToTeam = (team, playerId) => {
    const player = players.find(p => p.id === playerId);
    if (!player) return;

    if (team === 'A' && !teamA.includes(player.name)) {
      setTeamA([...teamA, player.name]);
    } else if (team === 'B' && !teamB.includes(player.name)) {
      setTeamB([...teamB, player.name]);
    }
  };

  const handleSaveMatch = async () => {
    if (!teamId) return;
    try {
      const matchRef = doc(db, "teams", teamId, "matches", id);
      await updateDoc(matchRef, {
        teamA: teamA,
        teamB: teamB,
        scoreA: parseInt(scoreA),
        scoreB: parseInt(scoreB),
        stats
      });

      const playerSnapshot = await getDocs(collection(db, "teams", teamId, "players"));

      for (const playerDoc of playerSnapshot.docs) {
        const playerRef = doc(db, "teams", teamId, "players", playerDoc.id);
        const playerData = playerDoc.data();

        const playerName = playerData.name;

        const isInTeamA = teamA.includes(playerName);
        const isInTeamB = teamB.includes(playerName);

        if (isInTeamA || isInTeamB) {
          const goals = stats[playerName]?.goals || 0;
          const assists = stats[playerName]?.assists || 0;
          const currentMatchesPlayed = playerData.matchesPlayed || 0;

          await updateDoc(playerRef, {
            matchesPlayed: currentMatchesPlayed + 1,
            goals: (playerData.goals || 0) + goals,
            assists: (playerData.assists || 0) + assists
          });

          console.log(`✅ Ažurirano: ${playerName} - +1 utakmica`);
        }
      }

      alert("Utakmica i statistika igrača su ažurirani!");
    } catch (error) {
      console.error("❌ Greška pri spremanju utakmice:", error);
    }
  };

  if (teamLoading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  if (!match) {
    return <div className="empty-state" style={{ margin: 40 }}>Učitavanje podataka…</div>;
  }

  return (
    <div className="match-details">
      {/* HERO */}
      <section className="match-hero">
        <div className="match-hero-meta">
          <span>📅 {match.date}</span>
          <span>⏰ {match.time}</span>
          <span>📍 {match.location}</span>
        </div>
        <div className="match-hero-score">
          <div className="match-hero-team">
            <span className="team-label">Tim A</span>
            <div className="team-players-list">
              {teamA.length > 0 ? teamA.join(", ") : "—"}
            </div>
          </div>
          <div className="match-hero-score-number">
            <span>{scoreA}</span>
            <span className="divider">:</span>
            <span>{scoreB}</span>
          </div>
          <div className="match-hero-team right">
            <span className="team-label">Tim B</span>
            <div className="team-players-list">
              {teamB.length > 0 ? teamB.join(", ") : "—"}
            </div>
          </div>
        </div>
      </section>

      {isTeamOwner && (
        <>
          <section className="match-section">
            <h3>Dodaj igrače u timove</h3>
            <div className="dual-select">
              <div>
                <label>Tim A</label>
                <select onChange={(e) => handleAddToTeam('A', e.target.value)} value="">
                  <option value="">Odaberi igrača</option>
                  {players.map(player => (
                    <option key={player.id} value={player.id}>{player.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Tim B</label>
                <select onChange={(e) => handleAddToTeam('B', e.target.value)} value="">
                  <option value="">Odaberi igrača</option>
                  {players.map(player => (
                    <option key={player.id} value={player.id}>{player.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="team-columns">
              <div>
                <label style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-3)', fontWeight: 600, display: 'block', marginBottom: 8 }}>Tim A</label>
                <ul className="team-roster">
                  {teamA.length > 0 ? teamA.map((p, i) => <li key={i}>{p}</li>) : <li style={{ color: 'var(--text-3)' }}>Još nema igrača</li>}
                </ul>
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-3)', fontWeight: 600, display: 'block', marginBottom: 8 }}>Tim B</label>
                <ul className="team-roster">
                  {teamB.length > 0 ? teamB.map((p, i) => <li key={i}>{p}</li>) : <li style={{ color: 'var(--text-3)' }}>Još nema igrača</li>}
                </ul>
              </div>
            </div>
          </section>

          <section className="match-section">
            <h3>⚽ Rezultat</h3>
            <div className="score-row">
              <input type="number" value={scoreA} onChange={(e) => setScoreA(parseInt(e.target.value))} />
              <span className="divider">:</span>
              <input type="number" value={scoreB} onChange={(e) => setScoreB(parseInt(e.target.value))} />
            </div>
          </section>

          <section className="match-section">
            <h3>Statistika igrača</h3>
            {[...teamA, ...teamB]
              .sort((a, b) => a.localeCompare(b))
              .map((playerName) => (
                <div key={playerName} className="stat-entry-grid">
                  <span className="stat-player-name">{playerName}</span>
                  <div>
                    <label>Golovi</label>
                    <input
                      type="number"
                      value={stats[playerName]?.goals || 0}
                      onChange={(e) =>
                        setStats({
                          ...stats,
                          [playerName]: {
                            ...stats[playerName],
                            goals: parseInt(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <label>Asistencije</label>
                    <input
                      type="number"
                      value={stats[playerName]?.assists || 0}
                      onChange={(e) =>
                        setStats({
                          ...stats,
                          [playerName]: {
                            ...stats[playerName],
                            assists: parseInt(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                </div>
              ))}

            <button onClick={handleSaveMatch} className="btn btn-primary btn-lg" style={{ marginTop: 16 }}>
              💾 Spremi utakmicu
            </button>
          </section>
        </>
      )}

      <section className="match-section">
        <h3>📊 Statistika utakmice</h3>
        {statsData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statsData}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
              <Legend />
              <Bar dataKey="goals" fill="#00f5a0" name="Golovi" radius={[4, 4, 0, 0]} />
              <Bar dataKey="assists" fill="#38bdf8" name="Asistencije" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="empty-inline">Nema dostupnih podataka.</div>
        )}
      </section>
    </div>
  );
};

/* eslint-enable jsx-a11y/accessible-emoji */

export default MatchDetails;
