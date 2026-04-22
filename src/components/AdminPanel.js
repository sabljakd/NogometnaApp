import React, { useState, useEffect, useMemo } from 'react';
import { db, collection, getDocs, addDoc, updateDoc, doc, setDoc, deleteDoc, serverTimestamp, onSnapshot } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { useIsTeamOwner } from '../hooks/useIsTeamOwner';
import { addMember, ensureOwnerMembership, isValidEmail, migrateLegacyPlayerToMember, normalizeEmail, memberIdFromEmail } from '../utils/membership';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const AdminPanel = ({ user }) => {
  const { teamId, teamData, loading: teamLoading } = useTeam();
  const isTeamOwner = useIsTeamOwner(user);
  const [players, setPlayers] = useState([]);     // legacy: teams/{id}/players
  const [members, setMembers] = useState([]);     // new model: teams/{id}/members
  const [selectedPlayer, setSelectedPlayer] = useState('');
  const [goals, setGoals] = useState(0);
  const [assists, setAssists] = useState(0);
  const [matchesPlayed, setMatchesPlayed] = useState(0);

  // PlayerManager state
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerEmail, setNewPlayerEmail] = useState('');
  const [addError, setAddError] = useState('');
  const [addingPlayer, setAddingPlayer] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState(null);
  const [editingPlayerName, setEditingPlayerName] = useState('');

  // Migracija na teams strukturu
  const [migrationStatus, setMigrationStatus] = useState('idle'); // idle | running | done | error
  const [migrationLog, setMigrationLog] = useState([]);
  const [migratedTeamId, setMigratedTeamId] = useState(null);
  const ownerEmail = teamData?.ownerEmail || '';
  const userEmail = user?.email || '';
  const userDisplayName = user?.displayName || '';

  useEffect(() => {
    if (!teamId) return;
    const unsubPlayers = onSnapshot(
      collection(db, "teams", teamId, "players"),
      (snapshot) => {
        const playersList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setPlayers(playersList);
      },
      (error) => {
        console.error("Greška pri dohvaćanju igrača (legacy):", error);
      }
    );
    const unsubMembers = onSnapshot(
      collection(db, "teams", teamId, "members"),
      (snapshot) => {
        const list = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(m => !m.removed);
        setMembers(list);
      },
      (error) => {
        console.error("Greška pri dohvaćanju članova:", error);
      }
    );

    return () => {
      unsubPlayers();
      unsubMembers();
    };
  }, [teamId]);

  // ---------------------------------------------------------
  // Combined roster: union members + legacy players by name.
  // Members (novi model) imaju prioritet; legacy se prikazuje
  // samo ako isto ime još nije prebačeno u members.
  // ---------------------------------------------------------
  const roster = useMemo(() => {
    const byName = new Map();
    const normalizedOwnerEmail = normalizeEmail(ownerEmail);
    const normalizedUserEmail = normalizeEmail(userEmail);
    const normalizedUserDisplayName = userDisplayName.trim().toLowerCase();
    for (const p of players) {
      if (p.migratedToMemberId) continue;
      const key = (p.name || '').trim().toLowerCase();
      byName.set(key, {
        kind: 'legacy',
        id: p.id,
        name: p.name || '(bez imena)',
        email: null,
        role: 'player',
        claimed: false,
        goals: p.goals || 0,
        assists: p.assists || 0,
        matchesPlayed: p.matchesPlayed || 0,
        raw: p,
      });
    }
    for (const m of members) {
      const shouldUseOwnerDisplayName =
        normalizedUserDisplayName &&
        normalizeEmail(m.email) === normalizedUserEmail &&
        normalizeEmail(m.email) === normalizedOwnerEmail &&
        (
          !m.displayName ||
          normalizeEmail(m.displayName) === normalizeEmail(m.email)
        );
      const effectiveName = shouldUseOwnerDisplayName
        ? userDisplayName
        : (m.displayName || m.email || '');
      const key = effectiveName.trim().toLowerCase();
      const legacy = byName.get(key);
      byName.set(key, {
        kind: 'member',
        id: m.id,
        name: effectiveName || '(bez imena)',
        email: m.email || null,
        role: m.role || 'player',
        claimed: !!m.claimed,
        goals: m.goals || legacy?.goals || 0,
        assists: m.assists || legacy?.assists || 0,
        matchesPlayed: m.matchesPlayed || legacy?.matchesPlayed || 0,
        raw: m,
        legacyId: legacy?.kind === 'legacy' ? legacy.id : null,
        legacyMerged: legacy?.kind === 'legacy',
      });
    }
    return Array.from(byName.values()).sort((a, b) =>
      (a.name || '').localeCompare(b.name || '')
    );
  }, [members, ownerEmail, players, userDisplayName, userEmail]);

  useEffect(() => {
    if (!selectedPlayer) return;
    const current = roster.find((entry) => `${entry.kind}:${entry.id}` === selectedPlayer);
    if (!current) return;
    setGoals(current.goals || 0);
    setAssists(current.assists || 0);
    setMatchesPlayed(current.matchesPlayed || 0);
  }, [selectedPlayer, roster]);

  useEffect(() => {
    if (!isTeamOwner || !teamId || !teamData?.ownerEmail || !user?.uid) return;

    const ownerMemberId = memberIdFromEmail(teamData.ownerEmail);
    if (!ownerMemberId) return;
    const existingOwnerMember = members.find((m) => m.id === ownerMemberId);
    const preferredDisplayName =
      (user.displayName || '').trim() || normalizeEmail(teamData.ownerEmail);

    if (existingOwnerMember) {
      const shouldRenameOwner =
        preferredDisplayName &&
        existingOwnerMember.role === 'owner' &&
        existingOwnerMember.displayName !== preferredDisplayName &&
        (
          !existingOwnerMember.displayName ||
          existingOwnerMember.displayName === teamData.name ||
          normalizeEmail(existingOwnerMember.displayName) === normalizeEmail(teamData.ownerEmail)
        );

      if (!shouldRenameOwner) return;

      updateDoc(doc(db, 'teams', teamId, 'members', ownerMemberId), {
        displayName: preferredDisplayName,
      }).catch((error) => {
        console.warn('Nisam mogao ispraviti owner displayName:', error);
      });
      return;
    }

    ensureOwnerMembership(teamId, {
      uid: user.uid,
      email: teamData.ownerEmail,
      displayName: preferredDisplayName,
      createdBy: user.uid,
    }).catch((error) => {
      console.warn('Nisam mogao automatski kreirati owner membership:', error);
    });
  }, [isTeamOwner, teamId, teamData, user, members]);

  useEffect(() => {
    if (!isTeamOwner || !teamId || !teamData?.ownerEmail) return;
    const preferredDisplayName = (user?.displayName || '').trim();
    if (!preferredDisplayName) return;

    const ownerMemberId = memberIdFromEmail(teamData.ownerEmail);
    const ownerMember = members.find((m) => m.id === ownerMemberId);
    const legacyOwner = players.find(
      (p) =>
        !p.migratedToMemberId &&
        (p.name || '').trim().toLowerCase() === preferredDisplayName.toLowerCase()
    );

    if (!ownerMember || !legacyOwner) return;

    const shouldMigrate =
      ownerMember.displayName !== preferredDisplayName ||
      (ownerMember.goals || 0) !== (legacyOwner.goals || 0) ||
      (ownerMember.assists || 0) !== (legacyOwner.assists || 0) ||
      (ownerMember.matchesPlayed || 0) !== (legacyOwner.matchesPlayed || 0);

    if (!shouldMigrate) return;

    migrateLegacyPlayerToMember(teamId, {
      legacyPlayerId: legacyOwner.id,
      memberEmail: teamData.ownerEmail,
      displayName: preferredDisplayName,
    }).catch((error) => {
      console.warn('Nisam mogao migrirati legacy owner zapis u member:', error);
    });
  }, [isTeamOwner, teamId, teamData, user, members, players]);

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
    setAddError('');
    if (!teamId) return;
    const name = newPlayerName.trim();
    const email = normalizeEmail(newPlayerEmail);
    if (!name) {
      setAddError('Unesi ime igrača.');
      return;
    }
    if (!isValidEmail(email)) {
      setAddError('Unesi ispravnu email adresu.');
      return;
    }

    // Duplicate guards.
    const lowerName = name.toLowerCase();
    if (roster.some(r => r.name.trim().toLowerCase() === lowerName)) {
      setAddError('Igrač s tim imenom već postoji.');
      return;
    }
    const memberId = memberIdFromEmail(email);
    if (members.some(m => m.id === memberId)) {
      setAddError('Ovaj email je već u timu.');
      return;
    }
    if (teamData?.ownerEmail && normalizeEmail(teamData.ownerEmail) === email) {
      setAddError('Ovaj email već pripada vlasniku tima.');
      return;
    }

    setAddingPlayer(true);
    try {
      await addMember(teamId, {
        email,
        displayName: name,
        role: 'player',
        createdBy: user?.uid || null,
      });
      setNewPlayerName('');
      setNewPlayerEmail('');
    } catch (error) {
      console.error('Greška pri dodavanju igrača:', error);
      setAddError(error.message || 'Greška pri dodavanju igrača.');
    } finally {
      setAddingPlayer(false);
    }
  };

  const handleStartEditPlayer = (entry) => {
    // entry.id is "member:xxx" or "legacy:xxx" scoped key; we store both
    setEditingPlayerId(`${entry.kind}:${entry.id}`);
    setEditingPlayerName(entry.name || '');
  };

  const handleCancelEditPlayer = () => {
    setEditingPlayerId(null);
    setEditingPlayerName('');
  };

  const handleSavePlayerName = async () => {
    if (!teamId || !editingPlayerId) return;
    const name = editingPlayerName.trim();
    if (!name) return;

    const [kind, rawId] = editingPlayerId.split(':');
    const current = roster.find(r => r.kind === kind && r.id === rawId);
    if (!current) return;
    const oldName = current.name;

    // Spriječi duplikate (osim samog sebe) — po combined rosteru.
    const lower = name.toLowerCase();
    if (roster.some(r => !(r.kind === kind && r.id === rawId) && r.name.trim().toLowerCase() === lower)) {
      alert('Drugi igrač već ima to ime.');
      return;
    }

    try {
      if (kind === 'member') {
        const memberRef = doc(db, 'teams', teamId, 'members', rawId);
        await updateDoc(memberRef, { displayName: name });
      } else {
        const playerRef = doc(db, 'teams', teamId, 'players', rawId);
        await updateDoc(playerRef, { name });
      }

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

  const handleDeletePlayer = async (entry) => {
    if (!teamId) return;
    const confirmMsg =
      `Obrisati igrača "${entry.name}"?\n\n` +
      "Ovo briše samo zapis igrača — postojeće utakmice u kojima je sudjelovao ostaju netaknute " +
      "(ime se i dalje prikazuje u povijesti). Nastaviti?";
    if (!window.confirm(confirmMsg)) return;

    try {
      if (entry.kind === 'member') {
        // Soft delete: članstva čuvamo radi povijesti i claim stanja.
        const memberRef = doc(db, 'teams', teamId, 'members', entry.id);
        await updateDoc(memberRef, { removed: true });
      } else {
        await deleteDoc(doc(db, 'teams', teamId, 'players', entry.id));
      }
    } catch (error) {
      console.error('Greška pri brisanju igrača:', error);
      alert('❌ Greška pri brisanju igrača.');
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
    // selectedPlayer is "member:xxx" ili "legacy:xxx"
    const [kind, rawId] = selectedPlayer.split(':');
    if (!kind || !rawId) return;

    try {
      const ref = kind === 'member'
        ? doc(db, 'teams', teamId, 'members', rawId)
        : doc(db, 'teams', teamId, 'players', rawId);
      await updateDoc(ref, { goals, assists, matchesPlayed });
      alert('Statistika igrača ažurirana!');
    } catch (error) {
      console.error('Greška pri ažuriranju statistike:', error);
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
      for (const m of members) {
        const memberRef = doc(db, 'teams', teamId, 'members', m.id);
        await updateDoc(memberRef, {
          goals: 0,
          assists: 0,
          matchesPlayed: 0,
          stats: {},
        });
      }
      alert("Sve statistike igrača su resetirane!");
      window.location.reload();
    } catch (error) {
      console.error("Greška pri resetiranju statistika igrača:", error);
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

      <div className="admin-section">
        <h3>🛠 Ručna korekcija statistike igrača</h3>
        <p style={{ color: 'var(--text-3)', fontSize: '0.85rem', marginBottom: 12 }}>
          Ovo direktno prepisuje ukupne brojeve igrača — koristi samo za korekciju. Normalna
          statistika dolazi iz utakmica (klik na "Uredi" kraj termina).
        </p>
        <div className="form-grid">
          <div>
            <label>🎯 Odaberi igrača:</label>
            <select value={selectedPlayer} onChange={(e) => setSelectedPlayer(e.target.value)}>
              <option value="">-- Odaberi igrača --</option>
              {roster.map(entry => (
                <option key={`${entry.kind}:${entry.id}`} value={`${entry.kind}:${entry.id}`}>
                  {entry.name} - {entry.goals} golova{entry.kind === 'legacy' ? ' (legacy)' : ''}
                </option>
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
      </div>

      <div className="admin-section">
        <h3>👥 Igrači tima</h3>
        <p style={{ color: 'var(--text-3)', fontSize: '0.88rem', marginBottom: 14 }}>
          Dodaj igrače imenom i emailom. Kad se netko s tim emailom registrira ili
          prijavi, njegov profil se automatski povezuje s ovim slotom i vidi svoju
          statistiku. Dok to ne napravi, slot je označen kao "čeka claim".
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
          <input
            type="email"
            className="input-field"
            placeholder="Email (npr. pero@firma.com)"
            value={newPlayerEmail}
            onChange={(e) => setNewPlayerEmail(e.target.value)}
            maxLength={120}
            autoComplete="off"
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={addingPlayer || !newPlayerName.trim() || !newPlayerEmail.trim()}
          >
            {addingPlayer ? '⏳ Dodajem…' : '➕ Dodaj igrača'}
          </button>
        </form>
        {addError && (
          <p className="error-message" style={{ marginTop: 10 }}>{addError}</p>
        )}

        {roster.length === 0 ? (
          <div className="empty-inline" style={{ marginTop: 14 }}>
            Još nema igrača u ovom timu.
          </div>
        ) : (
          <ul className="player-list">
            {roster.map((player) => (
                <li key={`${player.kind}:${player.id}`} className="player-item player-item-editable">
                  {editingPlayerId === `${player.kind}:${player.id}` ? (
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
                        <div>
                          <strong>{player.name || '(bez imena)'}</strong>
                          {player.kind === 'member' && (
                            <span
                              className={`player-badge ${player.claimed ? 'badge-claimed' : 'badge-shadow'}`}
                              style={{ marginLeft: 8 }}
                              title={player.claimed
                                ? `Povezan s auth korisnikom (${player.email})`
                                : `Čeka da se registrira (${player.email})`}
                            >
                              {player.claimed ? '✓ claimed' : '… čeka claim'}
                            </span>
                          )}
                          {player.kind === 'legacy' && (
                            <span
                              className="player-badge badge-legacy"
                              style={{ marginLeft: 8 }}
                              title="Stari zapis bez emaila — migrirati u members"
                            >
                              legacy
                            </span>
                          )}
                          {player.email && (
                            <div style={{ color: 'var(--text-3)', fontSize: '0.8rem', marginTop: 2 }}>
                              {player.email}
                            </div>
                          )}
                        </div>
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

      <div className="admin-section">
        <h3>🗓️ Sezona (napredno)</h3>
        <p style={{ color: 'var(--text-3)', fontSize: '0.85rem', marginBottom: 12 }}>
          Arhiviraj kopira trenutne igrače i utakmice u arhivu (seasons/1).
          Resetiranje briše utakmice i postavlja statistiku igrača na 0. Pažljivo.
        </p>
        <div className="admin-actions-row">
          <button onClick={handleArchiveSeason} className="archive-button">📦 Arhiviraj sezonu</button>
          <button onClick={handleResetSeason} className="btn btn-danger">🔄 Resetiraj sezonu</button>
          <button onClick={resetAllStats} className="btn btn-danger">🗑 Resetiraj statistike igrača</button>
        </div>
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
