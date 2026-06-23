import React, { useState, useEffect, useMemo } from 'react';
import { db, collection, doc, getDoc, getDocs, updateDoc } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { useTeamPath } from '../hooks/useTeamPath';
import { useCanEditTeam } from '../hooks/useIsTeamOwner';
import { useParams, useHistory } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { buildRoster } from '../utils/roster';
import '../App.css';

const MatchDetails = ({ user }) => {
  const { teamId, loading: teamLoading } = useTeam();
  const tp = useTeamPath();
  const isTeamOwner = useCanEditTeam(user);
  const { id } = useParams();
  const history = useHistory();
  const [match, setMatch] = useState(null);
  const [roster, setRoster] = useState([]);
  const [teamA, setTeamA] = useState([]);
  const [teamB, setTeamB] = useState([]);
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [stats, setStats] = useState({});

  useEffect(() => {
    if (!teamId) return;

    const fetchMatch = async () => {
      try {
        const matchRef = doc(db, 'teams', teamId, 'matches', id);
        const matchSnap = await getDoc(matchRef);
        if (!matchSnap.exists()) {
          history.push(tp('/schedule'));
          return;
        }

        const matchData = matchSnap.data();
        setMatch({ id: matchSnap.id, ...matchData });
        setTeamA(matchData.teamA || []);
        setTeamB(matchData.teamB || []);
        setScoreA(matchData.scoreA || 0);
        setScoreB(matchData.scoreB || 0);
        setStats(matchData.stats || {});
      } catch (error) {
        console.error('Greska pri dohvacanju utakmice:', error);
      }
    };

    const fetchRoster = async () => {
      try {
        const [playersSnapshot, membersSnapshot] = await Promise.all([
          getDocs(collection(db, 'teams', teamId, 'players')),
          getDocs(collection(db, 'teams', teamId, 'members')),
        ]);

        setRoster(
          buildRoster(
            playersSnapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
            membersSnapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
          )
        );
      } catch (error) {
        console.error('Greska pri dohvacanju igraca:', error);
      }
    };

    fetchMatch();
    fetchRoster();
  }, [history, id, teamId, tp]);

  const statsData = useMemo(
    () =>
      Object.keys(stats || {}).map((player) => ({
        name: player,
        goals: stats[player]?.goals || 0,
        assists: stats[player]?.assists || 0,
      })),
    [stats]
  );

  const getPlayerStat = (name) => ({
    name,
    goals: Number(stats?.[name]?.goals || 0),
    assists: Number(stats?.[name]?.assists || 0),
  });

  const sortByContribution = (a, b) => {
    const aTotal = a.goals + a.assists;
    const bTotal = b.goals + b.assists;
    if (bTotal !== aTotal) return bTotal - aTotal;
    if (b.goals !== a.goals) return b.goals - a.goals;
    return a.name.localeCompare(b.name);
  };

  const teamAStats = useMemo(
    () => teamA.map(getPlayerStat).sort(sortByContribution),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teamA, stats]
  );

  const teamBStats = useMemo(
    () => teamB.map(getPlayerStat).sort(sortByContribution),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teamB, stats]
  );

  const mvp = useMemo(() => {
    const all = [...teamAStats, ...teamBStats].filter((p) => p.goals > 0 || p.assists > 0);
    return all.length > 0 ? all.sort(sortByContribution)[0] : null;
  }, [teamAStats, teamBStats]);

  const sumStats = (list) =>
    list.reduce(
      (acc, p) => ({ goals: acc.goals + p.goals, assists: acc.assists + p.assists }),
      { goals: 0, assists: 0 }
    );

  const totalsA = useMemo(() => sumStats(teamAStats), [teamAStats]);
  const totalsB = useMemo(() => sumStats(teamBStats), [teamBStats]);

  const maxYTick = useMemo(() => {
    const max = statsData.reduce(
      (m, p) => Math.max(m, p.goals || 0, p.assists || 0),
      0
    );
    return Math.max(1, Math.ceil(max));
  }, [statsData]);

  const handleAddToTeam = (team, playerKey) => {
    const player = roster.find((p) => p.key === playerKey);
    if (!player) return;

    if (team === 'A' && !teamA.includes(player.name)) {
      setTeamA([...teamA, player.name]);
    } else if (team === 'B' && !teamB.includes(player.name)) {
      setTeamB([...teamB, player.name]);
    }
  };

  const handleRemoveFromTeam = (team, playerName) => {
    if (team === 'A') {
      setTeamA(teamA.filter((p) => p !== playerName));
    } else {
      setTeamB(teamB.filter((p) => p !== playerName));
    }
    setStats((prev) => {
      const next = { ...prev };
      delete next[playerName];
      return next;
    });
  };

  const updateRosterEntryTotals = async (entry, delta) => {
    if (!teamId || !entry) return;
    const currentGoals = Number(entry.goals || 0);
    const currentAssists = Number(entry.assists || 0);
    const currentMatches = Number(entry.matchesPlayed || 0);

    const patch = {
      goals: Math.max(0, currentGoals + delta.goals),
      assists: Math.max(0, currentAssists + delta.assists),
      matchesPlayed: Math.max(0, currentMatches + delta.matchesPlayed),
    };

    const ref =
      entry.kind === 'member'
        ? doc(db, 'teams', teamId, 'members', entry.id)
        : doc(db, 'teams', teamId, 'players', entry.id);

    await updateDoc(ref, patch);
  };

  const handleSaveMatch = async () => {
    if (!teamId || !match) return;

    try {
      const previousTeamA = match.teamA || [];
      const previousTeamB = match.teamB || [];
      const previousStats = match.stats || {};
      const nextStats = stats || {};
      const matchRef = doc(db, 'teams', teamId, 'matches', id);

      await updateDoc(matchRef, {
        teamA,
        teamB,
        scoreA: Number(scoreA) || 0,
        scoreB: Number(scoreB) || 0,
        stats: nextStats,
      });

      const rosterByName = new Map(roster.map((entry) => [entry.name, entry]));
      const affectedNames = new Set([
        ...previousTeamA,
        ...previousTeamB,
        ...teamA,
        ...teamB,
        ...Object.keys(previousStats),
        ...Object.keys(nextStats),
      ]);

      for (const name of affectedNames) {
        const entry = rosterByName.get(name);
        if (!entry) continue;

        const oldPlayed = previousTeamA.includes(name) || previousTeamB.includes(name) ? 1 : 0;
        const newPlayed = teamA.includes(name) || teamB.includes(name) ? 1 : 0;
        const delta = {
          matchesPlayed: newPlayed - oldPlayed,
          goals: (nextStats[name]?.goals || 0) - (previousStats[name]?.goals || 0),
          assists: (nextStats[name]?.assists || 0) - (previousStats[name]?.assists || 0),
        };

        if (!delta.matchesPlayed && !delta.goals && !delta.assists) continue;
        await updateRosterEntryTotals(entry, delta);
      }

      setMatch({
        ...match,
        teamA,
        teamB,
        scoreA: Number(scoreA) || 0,
        scoreB: Number(scoreB) || 0,
        stats: nextStats,
      });

      setRoster((prev) =>
        prev.map((entry) => {
          const oldPlayed = previousTeamA.includes(entry.name) || previousTeamB.includes(entry.name) ? 1 : 0;
          const newPlayed = teamA.includes(entry.name) || teamB.includes(entry.name) ? 1 : 0;
          const deltaGoals =
            (nextStats[entry.name]?.goals || 0) - (previousStats[entry.name]?.goals || 0);
          const deltaAssists =
            (nextStats[entry.name]?.assists || 0) - (previousStats[entry.name]?.assists || 0);
          const deltaMatches = newPlayed - oldPlayed;

          if (!deltaGoals && !deltaAssists && !deltaMatches) return entry;
          return {
            ...entry,
            goals: Math.max(0, Number(entry.goals || 0) + deltaGoals),
            assists: Math.max(0, Number(entry.assists || 0) + deltaAssists),
            matchesPlayed: Math.max(0, Number(entry.matchesPlayed || 0) + deltaMatches),
          };
        })
      );

      alert('Utakmica i statistika igraca su azurirani.');
    } catch (error) {
      console.error('Greska pri spremanju utakmice:', error);
    }
  };

  if (teamLoading) {
    return <div className="loading-screen">Ucitavanje tima...</div>;
  }

  if (!match) {
    return <div className="empty-state" style={{ margin: 40 }}>Ucitavanje podataka...</div>;
  }

  return (
    <div className="match-details">
      <section className="match-hero">
        <div className="match-hero-meta">
          <span>{match.date}</span>
          <span>{match.time}</span>
          <span>{match.location}</span>
        </div>
        <div className="match-hero-score">
          <div className="match-hero-team">
            <span className="team-label">Tim A</span>
            <div className="team-players-list">{teamA.length > 0 ? teamA.join(', ') : '—'}</div>
          </div>
          <div className="match-hero-score-number">
            <span>{scoreA}</span>
            <span className="divider">:</span>
            <span>{scoreB}</span>
          </div>
          <div className="match-hero-team right">
            <span className="team-label">Tim B</span>
            <div className="team-players-list">{teamB.length > 0 ? teamB.join(', ') : '—'}</div>
          </div>
        </div>
      </section>

      {isTeamOwner && (
        <>
          <section className="match-section">
            <h3>Dodaj igrace u timove</h3>
            <div className="dual-select">
              <div>
                <label>Tim A</label>
                <select onChange={(e) => handleAddToTeam('A', e.target.value)} value="">
                  <option value="">Odaberi igraca</option>
                  {roster.map((player) => (
                    <option key={player.key} value={player.key}>
                      {player.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Tim B</label>
                <select onChange={(e) => handleAddToTeam('B', e.target.value)} value="">
                  <option value="">Odaberi igraca</option>
                  {roster.map((player) => (
                    <option key={player.key} value={player.key}>
                      {player.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="team-columns">
              <div>
                <label
                  style={{
                    fontSize: '0.72rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: 'var(--text-3)',
                    fontWeight: 600,
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Tim A
                </label>
                <ul className="team-roster">
                  {teamA.length > 0 ? teamA.map((p, i) => (
                    <li key={`${p}-${i}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span>{p}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromTeam('A', p)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1, padding: '2px 4px', borderRadius: 4 }}
                        title="Ukloni igrača"
                        aria-label={`Ukloni ${p}`}
                      >×</button>
                    </li>
                  )) : <li style={{ color: 'var(--text-3)' }}>Jos nema igraca</li>}
                </ul>
              </div>
              <div>
                <label
                  style={{
                    fontSize: '0.72rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: 'var(--text-3)',
                    fontWeight: 600,
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Tim B
                </label>
                <ul className="team-roster">
                  {teamB.length > 0 ? teamB.map((p, i) => (
                    <li key={`${p}-${i}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span>{p}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromTeam('B', p)}
                        style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: '1rem', lineHeight: 1, padding: '2px 4px', borderRadius: 4 }}
                        title="Ukloni igrača"
                        aria-label={`Ukloni ${p}`}
                      >×</button>
                    </li>
                  )) : <li style={{ color: 'var(--text-3)' }}>Jos nema igraca</li>}
                </ul>
              </div>
            </div>
          </section>

          <section className="match-section">
            <h3>Rezultat</h3>
            <div className="score-row">
              <input type="number" value={scoreA} onChange={(e) => setScoreA(Number(e.target.value) || 0)} />
              <span className="divider">:</span>
              <input type="number" value={scoreB} onChange={(e) => setScoreB(Number(e.target.value) || 0)} />
            </div>
          </section>

          <section className="match-section">
            <h3>Statistika igraca</h3>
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
                            goals: Number(e.target.value) || 0,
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
                            assists: Number(e.target.value) || 0,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              ))}

            <button onClick={handleSaveMatch} className="btn btn-primary btn-lg" style={{ marginTop: 16 }}>
              Spremi utakmicu
            </button>
          </section>
        </>
      )}

      <section className="match-section">
        <h3>Statistika utakmice</h3>
        {(teamAStats.length > 0 || teamBStats.length > 0) ? (
          <div className="match-stats">
            {mvp && (
              <div className="match-mvp">
                <span className="match-mvp-badge"><span role="img" aria-label="zvijezda">⭐</span> Igrač utakmice</span>
                <div className="match-mvp-name">{mvp.name}</div>
                <div className="match-mvp-stats">
                  <span className="stat-pill stat-pill-goal">
                    <span className="stat-pill-icon" role="img" aria-label="golovi">⚽</span>
                    <span className="stat-pill-value">{mvp.goals}</span>
                    <span className="stat-pill-label">golova</span>
                  </span>
                  <span className="stat-pill stat-pill-assist">
                    <span className="stat-pill-icon" role="img" aria-label="asistencije">🎯</span>
                    <span className="stat-pill-value">{mvp.assists}</span>
                    <span className="stat-pill-label">asistencija</span>
                  </span>
                </div>
              </div>
            )}

            <div className="match-stats-teams">
              {[
                { key: 'A', label: 'Tim A', players: teamAStats, totals: totalsA, score: scoreA },
                { key: 'B', label: 'Tim B', players: teamBStats, totals: totalsB, score: scoreB },
              ].map((column) => (
                <div key={column.key} className="match-stats-team">
                  <div className="match-stats-team-head">
                    <span className="match-stats-team-label">{column.label}</span>
                    <span className="match-stats-team-score">{column.score}</span>
                  </div>
                  {column.players.length > 0 ? (
                    <ul className="match-stats-list">
                      {column.players.map((player) => (
                        <li key={`${column.key}-${player.name}`} className="match-stats-row">
                          <span className="match-stats-player">
                            {mvp && player.name === mvp.name && (
                              <span className="match-stats-crown" role="img" aria-label="MVP">👑</span>
                            )}
                            {player.name}
                          </span>
                          <span className="match-stats-badges">
                            <span
                              className={`stat-chip ${player.goals > 0 ? 'stat-chip-goal' : 'stat-chip-muted'}`}
                              title="Golovi"
                            >
                              <span role="img" aria-label="golovi">⚽</span> {player.goals}
                            </span>
                            <span
                              className={`stat-chip ${player.assists > 0 ? 'stat-chip-assist' : 'stat-chip-muted'}`}
                              title="Asistencije"
                            >
                              <span role="img" aria-label="asistencije">🎯</span> {player.assists}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="empty-inline" style={{ marginTop: 8 }}>Nema igrača.</div>
                  )}
                  <div className="match-stats-total">
                    <span>Ukupno</span>
                    <span className="match-stats-total-values">
                      <span><span role="img" aria-label="golovi">⚽</span> {column.totals.goals}</span>
                      <span><span role="img" aria-label="asistencije">🎯</span> {column.totals.assists}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {statsData.length > 0 && (
              <details className="match-stats-chart">
                <summary>Prikaži grafikon</summary>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={statsData} margin={{ top: 16, right: 8, left: -16, bottom: 0 }}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis
                      allowDecimals={false}
                      domain={[0, maxYTick]}
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{
                        background: '#0f1419',
                        border: '1px solid #2a3442',
                        borderRadius: 8,
                        color: '#f1f5f9',
                      }}
                    />
                    <Legend wrapperStyle={{ color: '#94a3b8' }} />
                    <Bar dataKey="goals" fill="#00f5a0" name="Golovi" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="assists" fill="#38bdf8" name="Asistencije" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </details>
            )}
          </div>
        ) : (
          <div className="empty-inline">Nema dostupnih podataka.</div>
        )}
      </section>
    </div>
  );
};

export default MatchDetails;
