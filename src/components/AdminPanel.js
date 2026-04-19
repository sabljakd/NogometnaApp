import React, { useState, useEffect } from 'react';
import { db, collection, getDocs, addDoc, updateDoc, doc, setDoc, deleteDoc, serverTimestamp, onSnapshot } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { useIsTeamOwner } from '../hooks/useIsTeamOwner';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const AdminPanel = ({ user }) => {
  const { teamId, loading: teamLoading } = useTeam();
  const isTeamOwner = useIsTeamOwner(user);
  const [players, setPlayers] = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState('');
  const [goals, setGoals] = useState(0);
  const [assists, setAssists] = useState(0);
  const [matchesPlayed, setMatchesPlayed] = useState(0);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');

  // PlayerManager state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [addingPlayer, setAddingPlayer] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState(null);
  const [editingPlayerName, setEditingPlayerName] = useState('');

  // Migracija na teams strukturu
  const [migrationStatus, setMigrationStatus] = useState('idle'); // idle | running | done | error
  const [migrationLog, setMigrationLog] = useState([]);
  const [migratedTeamId, setMigratedTeamId] = useState(null);

  useEffect(() => {
    if (!teamId) return;
    const unsubscribe = onSnapshot(
      collection(db, "teams", teamId, "players"),
      (snapshot) => {
        const playersList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setPlayers(playersList);
      },
      (error) => {
        console.error("Greška pri dohvaćanju igrača:", error);
      }
    );

    return () => unsubscribe();
  }, [teamId]);

  if (teamLoading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  if (!isTeamOwner) {
    return <p>Nemate ovlasti za pristup ovoj stranici.</p>;
  }

  // =============================================================
  // PLAYER MANAGEMENT — dodavanje, preimenovanje, brisanje.
  // Novi model: igrači postoje samo kao stringovi u timu (bez
  // registracije). Dokumenti se kreiraju u teams/{teamId}/players
  // sa početnim 0-vrijednostima statistike.
  // =============================================================
  const handleAddPlayer = async (e) => {
    e.preventDefault();
    if (!teamId) return;
    const name = newPlayerName.trim();
    if (!name) return;

    // Spriječi duplikate unutar istog tima.
    if (players.some(p => (p.name || '').trim().toLowerCase() === name.toLowerCase())) {
      alert("Igrač s tim imenom već postoji.");
      return;
    }

    setAddingPlayer(true);
    try {
      await addDoc(collection(db, "teams", teamId, "players"), {
        name,
        goals: 0,
        assists: 0,
        matchesPlayed: 0,
        stats: {},
        createdAt: serverTimestamp(),
      });
      setNewPlayerName('');
    } catch (error) {
      console.error("Greška pri dodavanju igrača:", error);
      alert("❌ Greška pri dodavanju igrača.");
    } finally {
      setAddingPlayer(false);
    }
  };

  const handleStartEditPlayer = (player) => {
    setEditingPlayerId(player.id);
    setEditingPlayerName(player.name || '');
  };

  const handleCancelEditPlayer = () => {
    setEditingPlayerId(null);
    setEditingPlayerName('');
  };

  const handleSavePlayerName = async () => {
    if (!teamId || !editingPlayerId) return;
    const name = editingPlayerName.trim();
    if (!name) return;

    // Sačuvaj staro ime PRIJE updatea, da možemo propagirati promjenu.
    const oldPlayer = players.find(p => p.id === editingPlayerId);
    const oldName = oldPlayer?.name;

    // Spriječi duplikate (osim samog sebe).
    if (players.some(p => p.id !== editingPlayerId && (p.name || '').trim().toLowerCase() === name.toLowerCase())) {
      alert("Drugi igrač već ima to ime.");
      return;
    }

    try {
      const playerRef = doc(db, "teams", teamId, "players", editingPlayerId);
      await updateDoc(playerRef, { name });

      // Ako je ime doista promijenjeno, propagiraj ga kroz utakmice
      // (teamA, teamB, stats[ime]) da statistika i povijest ostanu konzistentni.
      if (oldName && oldName !== name) {
        const matchesSnap = await getDocs(collection(db, "teams", teamId, "matches"));
        for (const m of matchesSnap.docs) {
          const data = m.data();
          const patch = {};
          let touched = false;

          if (Array.isArray(data.teamA) && data.teamA.includes(oldName)) {
            patch.teamA = data.teamA.map(n => n === oldName ? name : n);
            touched = true;
          }
          if (Array.isArray(data.teamB) && data.teamB.includes(oldName)) {
            patch.teamB = data.teamB.map(n => n === oldName ? name : n);
            touched = true;
          }
          if (data.stats && Object.prototype.hasOwnProperty.call(data.stats, oldName)) {
            const newStats = { ...data.stats };
            newStats[name] = newStats[oldName];
            delete newStats[oldName];
            patch.stats = newStats;
            touched = true;
          }

          if (touched) {
            await updateDoc(doc(db, "teams", teamId, "matches", m.id), patch);
          }
        }
      }

      setEditingPlayerId(null);
      setEditingPlayerName('');
    } catch (error) {
      console.error("Greška pri preimenovanju igrača:", error);
      alert("❌ Greška pri spremanju imena.");
    }
  };

  const handleDeletePlayer = async (player) => {
    if (!teamId) return;
    const confirmMsg =
      `Obrisati igrača "${player.name}"?\n\n` +
      "Ovo briše samo zapis igrača — postojeće utakmice u kojima je sudjelovao ostaju netaknute " +
      "(ime se i dalje prikazuje u povijesti). Nastaviti?";
    if (!window.confirm(confirmMsg)) return;

    try {
      await deleteDoc(doc(db, "teams", teamId, "players", player.id));
    } catch (error) {
      console.error("Greška pri brisanju igrača:", error);
      alert("❌ Greška pri brisanju igrača.");
    }
  };

  const handleArchiveSeason = async () => {
    if (!teamId) return;
    try {
      const playersSnapshot = await getDocs(collection(db, "teams", teamId, "players"));
      const matchesSnapshot = await getDocs(collection(db, "teams", teamId, "matches"));

      for (const playerDoc of playersSnapshot.docs) {
        const playerData = playerDoc.data();
        await setDoc(doc(db, "teams", teamId, "seasons", "1", "players", playerDoc.id), playerData);
      }

      for (const matchDoc of matchesSnapshot.docs) {
        const matchData = matchDoc.data();
        await setDoc(doc(db, "teams", teamId, "seasons", "1", "matches", matchDoc.id), matchData);
      }

      alert("✅ Arhiviranje sezone je uspješno završeno!");
    } catch (error) {
      console.error("❌ Greška pri arhiviranju sezone:", error);
      alert("❌ Greška pri arhiviranju. Pogledaj konzolu.");
    }
  };

  const handleResetSeason = async () => {
    if (!teamId) return;
    if (!window.confirm("Jeste li sigurni da želite resetirati sezonu?")) return;
    try {
      const playersSnapshot = await getDocs(collection(db, "teams", teamId, "players"));
      const matchesSnapshot = await getDocs(collection(db, "teams", teamId, "matches"));

      for (const playerDoc of playersSnapshot.docs) {
        const playerRef = doc(db, "teams", teamId, "players", playerDoc.id);
        await updateDoc(playerRef, {
          goals: 0,
          assists: 0,
          matchesPlayed: 0,
          stats: {},
        });
      }

      for (const matchDoc of matchesSnapshot.docs) {
        const matchRef = doc(db, "teams", teamId, "matches", matchDoc.id);
        await deleteDoc(matchRef);
      }

      alert("✅ Resetiranje sezone je uspješno završeno!");
    } catch (error) {
      console.error("❌ Greška pri resetiranju sezone:", error);
      alert("❌ Greška pri resetiranju. Pogledaj konzolu.");
    }
  };

  const updateStats = async () => {
    if (!teamId) return;
    if (!selectedPlayer) return;

    try {
      const playerRef = doc(db, "teams", teamId, "players", selectedPlayer);
      await updateDoc(playerRef, { goals, assists, matchesPlayed });
      alert("Statistika igrača ažurirana!");
    } catch (error) {
      console.error("Greška pri ažuriranju statistike:", error);
    }
  };

  const addMatch = async (e) => {
    e.preventDefault();
    if (!teamId) return;
    if (!date || !time || !location) {
      alert("Sva polja su obavezna!");
      return;
    }

    try {
      const dayOfWeek = new Date(date).toLocaleDateString('hr-HR', {
        weekday: 'long'
      }).toLowerCase();

      await addDoc(collection(db, "teams", teamId, "matches"), {
        date,
        time,
        location,
        day: dayOfWeek,
        players: []
      });

      alert("Utakmica dodana!");
      setDate('');
      setTime('');
      setLocation('');
    } catch (error) {
      console.error("Greška pri dodavanju utakmice:", error);
    }
  };

  const resetAllStats = async () => {
    if (!teamId) return;
    if (!window.confirm("Jeste li sigurni da želite resetirati sve statistike igrača na nulu?")) return;

    try {
      for (const player of players) {
        const playerRef = doc(db, "teams", teamId, "players", player.id);
        await updateDoc(playerRef, {
          goals: 0,
          assists: 0,
          matchesPlayed: 0
        });
      }
      alert("Sve statistike igrača su resetirane!");
      window.location.reload();
    } catch (error) {
      console.error("Greška pri resetiranju statistika igrača:", error);
    }
  };

  const rebuildPlayerDailyStats = async () => {
    if (!teamId) return;
    try {
      const matchesSnapshot = await getDocs(collection(db, "teams", teamId, "matches"));
      const playersSnapshot = await getDocs(collection(db, "teams", teamId, "players"));

      const statsMap = {};

      matchesSnapshot.forEach((matchDoc) => {
        const matchData = matchDoc.data();
        const playerStats = matchData.stats || {};
        const teamA = matchData.teamA || [];
        const teamB = matchData.teamB || [];
        const allPlayers = [...new Set([...teamA, ...teamB])];

        const dayName = new Date(matchData.date).toLocaleDateString('hr-HR', {
          weekday: 'long'
        }).toLowerCase();

        allPlayers.forEach((playerName) => {
          if (!statsMap[playerName]) {
            statsMap[playerName] = {};
          }

          if (!statsMap[playerName][dayName]) {
            statsMap[playerName][dayName] = { goals: 0, assists: 0, matchesPlayed: 0 };
          }

          const goals = Number(playerStats[playerName]?.goals) || 0;
          const assists = Number(playerStats[playerName]?.assists) || 0;

          statsMap[playerName][dayName].goals += goals;
          statsMap[playerName][dayName].assists += assists;
          statsMap[playerName][dayName].matchesPlayed += 1;
        });
      });

      for (const playerDoc of playersSnapshot.docs) {
        const playerRef = doc(db, "teams", teamId, "players", playerDoc.id);
        const name = playerDoc.data().name;

        const dailyStats = statsMap[name] || {};

        let totalGoals = 0;
        let totalAssists = 0;
        let totalMatches = 0;

        Object.values(dailyStats).forEach(day => {
          totalGoals += day.goals || 0;
          totalAssists += day.assists || 0;
          totalMatches += day.matchesPlayed || 0;
        });

        await updateDoc(playerRef, {
          stats: dailyStats,
          goals: totalGoals,
          assists: totalAssists,
          matchesPlayed: totalMatches
        });

        console.log(`📅 Statistika po danima + ukupno ažurirana za ${name}`);
      }

      alert("📊 Statistika po danima uspješno ažurirana!");
    } catch (error) {
      console.error("❌ Greška pri ažuriranju dnevne statistike:", error);
    }
  };

  const rebuildMatchDays = async () => {
    if (!teamId) return;
    try {
      const matchesSnapshot = await getDocs(collection(db, "teams", teamId, "matches"));

      for (const matchDoc of matchesSnapshot.docs) {
        const matchData = matchDoc.data();
        const matchRef = doc(db, "teams", teamId, "matches", matchDoc.id);

        if (matchData.date) {
          const day = new Date(matchData.date).toLocaleDateString("hr-HR", {
            weekday: "long",
          }).toLowerCase();

          await updateDoc(matchRef, {
            day: day
          });

          console.log(`✅ Match ${matchDoc.id} - day: ${day}`);
        }
      }

      alert("📅 Dan u tjednu (day) uspješno dodan svim utakmicama!");
    } catch (error) {
      console.error("❌ Greška prilikom dodavanja day polja u matches:", error);
    }
  };

  // =============================================================
  // MIGRACIJA NA TEAMS STRUKTURU
  // Kopira globalne players, matches, players_sezona1, matches_sezona1
  // u teams/{newTeamId}/... Stari podaci ostaju netaknuti kao backup.
  // =============================================================
  const migrateToTeamsStructure = async () => {
    if (!user || !user.uid) {
      alert("❌ Morate biti prijavljeni kao admin.");
      return;
    }

    const confirmMsg =
      "Ovo će kreirati novi 'teams/Infobip' zapis i kopirati sve postojeće igrače i utakmice u njegove podkolekcije.\n\n" +
      "Stari podaci (players, matches, players_sezona1, matches_sezona1) OSTAJU netaknuti kao backup.\n\n" +
      "Nastaviti?";
    if (!window.confirm(confirmMsg)) return;

    setMigrationStatus('running');
    setMigrationLog([]);
    setMigratedTeamId(null);

    const log = (line) => {
      console.log(line);
      setMigrationLog((prev) => [...prev, line]);
    };

    try {
      // 1) Kreiraj teams/{teamId} dokument
      log("1/5 Kreiram team dokument…");
      const teamDocRef = await addDoc(collection(db, "teams"), {
        name: "Infobip",
        ownerId: user.uid,
        ownerEmail: user.email || null,
        visibility: "public",
        passwordHash: null,
        description: "Originalna ekipa iz legacy strukture",
        logo: null,
        createdAt: serverTimestamp(),
        migratedFromLegacy: true,
      });
      const newTeamId = teamDocRef.id;
      log(`   ✓ Team kreiran: teams/${newTeamId}`);

      // 2) Kopiraj players → teams/{newTeamId}/players
      log("2/5 Kopiram aktivne igrače…");
      const playersSnap = await getDocs(collection(db, "players"));
      let pCount = 0;
      for (const p of playersSnap.docs) {
        await setDoc(doc(db, "teams", newTeamId, "players", p.id), p.data());
        pCount++;
      }
      log(`   ✓ ${pCount} igrača kopirano`);

      // 3) Kopiraj matches → teams/{newTeamId}/matches
      log("3/5 Kopiram aktivne utakmice…");
      const matchesSnap = await getDocs(collection(db, "matches"));
      let mCount = 0;
      for (const m of matchesSnap.docs) {
        await setDoc(doc(db, "teams", newTeamId, "matches", m.id), m.data());
        mCount++;
      }
      log(`   ✓ ${mCount} utakmica kopirano`);

      // 4) Arhiva: players_sezona1 → teams/{newTeamId}/seasons/1/players
      log("4/5 Kopiram arhivu igrača (Sezona 1)…");
      const ps1Snap = await getDocs(collection(db, "players_sezona1"));
      let ps1Count = 0;
      for (const p of ps1Snap.docs) {
        await setDoc(
          doc(db, "teams", newTeamId, "seasons", "1", "players", p.id),
          p.data()
        );
        ps1Count++;
      }
      log(`   ✓ ${ps1Count} arhiviranih igrača kopirano`);

      // 5) Arhiva: matches_sezona1 → teams/{newTeamId}/seasons/1/matches
      log("5/5 Kopiram arhivu utakmica (Sezona 1)…");
      const ms1Snap = await getDocs(collection(db, "matches_sezona1"));
      let ms1Count = 0;
      for (const m of ms1Snap.docs) {
        await setDoc(
          doc(db, "teams", newTeamId, "seasons", "1", "matches", m.id),
          m.data()
        );
        ms1Count++;
      }
      log(`   ✓ ${ms1Count} arhiviranih utakmica kopirano`);

      // Zapiši i meta za sezonu
      await setDoc(doc(db, "teams", newTeamId, "seasons", "1"), {
        number: 1,
        archivedAt: serverTimestamp(),
        playersCount: ps1Count,
        matchesCount: ms1Count,
      });

      log("");
      log("✅ MIGRACIJA ZAVRŠENA!");
      log(`Team ID: ${newTeamId}`);
      log("Stare kolekcije netaknute. Provjeri Firebase konzolu.");

      setMigratedTeamId(newTeamId);
      setMigrationStatus('done');
    } catch (error) {
      console.error("❌ Greška pri migraciji:", error);
      log(`❌ GREŠKA: ${error.message}`);
      setMigrationStatus('error');
    }
  };

  return (
    <div className="admin-container">
      <div className="section-header">
        <h2>⚙ Admin Panel</h2>
      </div>

      <div className="admin-actions-row">
        <button onClick={handleArchiveSeason} className="archive-button">📦 Arhiviraj sezonu</button>
        <button onClick={handleResetSeason} className="btn btn-danger">🔄 Resetiraj sezonu</button>
      </div>

      <div className="admin-section">
        <h3>➕ Dodaj novu utakmicu</h3>
        <form onSubmit={addMatch} className="form-grid">
          <div>
            <label>📅 Datum:</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label>⏰ Vrijeme:</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </div>
          <div>
            <label>📍 Lokacija:</label>
            <input type="text" placeholder="Lokacija" value={location} onChange={(e) => setLocation(e.target.value)} required />
          </div>
          <button type="submit" className="add-match-btn">Dodaj utakmicu</button>
        </form>
      </div>

      <div className="admin-section">
        <h3>🛠 Uređivanje statistike igrača</h3>
        <div className="form-grid">
          <div>
            <label>🎯 Odaberi igrača:</label>
            <select value={selectedPlayer} onChange={(e) => setSelectedPlayer(e.target.value)}>
              <option value="">-- Odaberi igrača --</option>
              {players.map(player => (
                <option key={player.id} value={player.id}>{player.name} - {player.goals} golova</option>
              ))}
            </select>
          </div>
          <div>
            <label>⚽ Golovi:</label>
            <input type="number" value={goals} onChange={(e) => setGoals(parseInt(e.target.value))} />
          </div>
          <div>
            <label>🎯 Asistencije:</label>
            <input type="number" value={assists} onChange={(e) => setAssists(parseInt(e.target.value))} />
          </div>
          <div>
            <label>🏆 Odigrane utakmice:</label>
            <input type="number" value={matchesPlayed} onChange={(e) => setMatchesPlayed(parseInt(e.target.value))} />
          </div>
          <button onClick={updateStats} className="update-stats-btn">Spremi promjene</button>
        </div>
        <button className="reset-button" onClick={resetAllStats}>🗑 Resetiraj sve statistike</button>
        <button className="rebuild-button" onClick={rebuildPlayerDailyStats}>
          ♻️ Rebuild statistike po danima
        </button>
        <button className="rebuild-button" onClick={rebuildMatchDays}>
          🔁 Dodaj dan (day) svim utakmicama
        </button>
      </div>

      <div className="admin-section">
        <h3>👥 Igrači tima</h3>
        <p style={{ color: 'var(--text-3)', fontSize: '0.88rem', marginBottom: 14 }}>
          Dodaj igrače kao imena — ne moraju se registrirati da bi igrali. Ime možeš
          naknadno promijeniti; promjena se propagira kroz sve utakmice.
        </p>

        <form onSubmit={handleAddPlayer} className="player-add-form">
          <input
            type="text"
            className="input-field"
            placeholder="Ime i prezime igrača"
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            maxLength={60}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={addingPlayer || !newPlayerName.trim()}
          >
            {addingPlayer ? '⏳ Dodajem…' : '➕ Dodaj igrača'}
          </button>
        </form>

        {players.length === 0 ? (
          <div className="empty-inline" style={{ marginTop: 14 }}>
            Još nema igrača u ovom timu.
          </div>
        ) : (
          <ul className="player-list">
            {[...players]
              .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
              .map((player) => (
                <li key={player.id} className="player-item player-item-editable">
                  {editingPlayerId === player.id ? (
                    <div className="player-edit-row">
                      <input
                        type="text"
                        className="input-field"
                        value={editingPlayerName}
                        onChange={(e) => setEditingPlayerName(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSavePlayerName();
                          if (e.key === 'Escape') handleCancelEditPlayer();
                        }}
                      />
                      <button
                        onClick={handleSavePlayerName}
                        className="btn btn-primary btn-sm"
                        disabled={!editingPlayerName.trim()}
                      >
                        💾 Spremi
                      </button>
                      <button
                        onClick={handleCancelEditPlayer}
                        className="btn btn-secondary btn-sm"
                      >
                        Odustani
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="player-name-stats">
                        <strong>{player.name || '(bez imena)'}</strong>
                        <span className="player-stat-pills">
                          <span>⚽ {player.goals || 0}</span>
                          <span>🎯 {player.assists || 0}</span>
                          <span>🏆 {player.matchesPlayed || 0}</span>
                        </span>
                      </div>
                      <div className="player-actions">
                        <button
                          onClick={() => handleStartEditPlayer(player)}
                          className="btn btn-info btn-sm"
                        >
                          ✏️ Preimenuj
                        </button>
                        <button
                          onClick={() => handleDeletePlayer(player)}
                          className="btn btn-danger btn-sm"
                        >
                          🗑️ Obriši
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
          </ul>
        )}
      </div>

      {/* ====================================================== */}
      {/* MIGRACIJA NA TEAMS STRUKTURU — pokreni samo jednom!    */}
      {/* ====================================================== */}
      <div className="admin-section migration-section">
        <h3>🚀 Migracija: nova Teams struktura</h3>
        <p style={{ color: 'var(--text-2)', marginBottom: 14, lineHeight: 1.5 }}>
          Pokreće <strong>jednokratnu</strong> migraciju trenutne baze u novu strukturu
          gdje je sve smješteno unutar <code>teams/{'{teamId}'}</code>. Ovo je prvi korak
          za podršku više timova (više lidera na istoj aplikaciji).
        </p>
        <p style={{ color: 'var(--text-3)', marginBottom: 14, fontSize: '0.88rem' }}>
          Novi tim će se zvati <strong>"Infobip"</strong> i bit će postavljen kao <strong>public</strong>.
          Stari podaci (<code>players</code>, <code>matches</code>, <code>players_sezona1</code>, <code>matches_sezona1</code>) ostaju
          netaknuti kao backup.
        </p>

        <button
          onClick={migrateToTeamsStructure}
          disabled={migrationStatus === 'running' || migrationStatus === 'done'}
          className="btn btn-primary btn-lg"
          style={{ marginBottom: 16 }}
        >
          {migrationStatus === 'running' ? '⏳ Migriram…' :
           migrationStatus === 'done' ? '✅ Migracija završena' :
           '📦 Pokreni migraciju'}
        </button>

        {migrationLog.length > 0 && (
          <pre style={{
            background: 'var(--surface-2, #111)',
            border: '1px solid var(--border, #333)',
            borderRadius: 8,
            padding: 14,
            fontSize: '0.82rem',
            lineHeight: 1.6,
            color: 'var(--text-2)',
            whiteSpace: 'pre-wrap',
            maxHeight: 280,
            overflowY: 'auto'
          }}>
            {migrationLog.join('\n')}
          </pre>
        )}

        {migratedTeamId && (
          <div style={{
            marginTop: 14,
            padding: 14,
            background: 'rgba(0, 245, 160, 0.08)',
            border: '1px solid var(--accent, #00f5a0)',
            borderRadius: 8,
            color: 'var(--accent, #00f5a0)'
          }}>
            <strong>Novi Team ID:</strong> <code style={{ userSelect: 'all' }}>{migratedTeamId}</code>
            <div style={{ marginTop: 8, fontSize: '0.85rem', color: 'var(--text-2)' }}>
              Zapiši ovaj ID — trebat će nam za refaktor komponenti u sljedećem koraku.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* eslint-enable jsx-a11y/accessible-emoji */

export default AdminPanel;
