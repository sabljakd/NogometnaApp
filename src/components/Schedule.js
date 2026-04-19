import React, { useState, useEffect } from 'react';
import AdminPanel from './AdminPanel';
import { db, collection, addDoc, onSnapshot, deleteDoc, doc } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { useTeamPath } from '../hooks/useTeamPath';
import { useIsTeamOwner } from '../hooks/useIsTeamOwner';
import { Link } from 'react-router-dom';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const Schedule = ({ user }) => {
  const { teamId, loading: teamLoading } = useTeam();
  const tp = useTeamPath();
  const isTeamOwner = useIsTeamOwner(user);
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    if (!teamId) return;
    const unsubscribe = onSnapshot(collection(db, "teams", teamId, "matches"), (snapshot) => {
      setMatches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsubscribe();
  }, [teamId]);

  const addMatch = async (match) => {
    if (!teamId) return;
    try {
      await addDoc(collection(db, "teams", teamId, "matches"), { ...match, players: [] });
      alert("Termin uspješno dodan!");
    } catch (error) {
      console.error("Greška pri dodavanju termina:", error);
    }
  };

  const deleteMatch = async (id) => {
    if (!teamId) return;
    if (!window.confirm("Jeste li sigurni da želite obrisati ovu utakmicu?")) return;

    try {
      await deleteDoc(doc(db, "teams", teamId, "matches", id));
      alert("Termin obrisan!");
    } catch (error) {
      console.error("Greška pri brisanju termina:", error);
    }
  };

  const sortedMatches = [...matches].sort((a, b) => new Date(b.date) - new Date(a.date));

  if (teamLoading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  return (
    <div className="schedule-container">
      <div className="section-header">
        <h2>⚽ Raspored utakmica</h2>
        <span className="section-badge">{matches.length} termina</span>
      </div>

      {/* Samo vlasnik tima može dodavati termine */}
      {isTeamOwner && <AdminPanel user={user} addMatch={addMatch} />}

      <div className="schedule-list">
        {sortedMatches.length > 0 ? (
          sortedMatches.map((match) => (
            <div key={match.id} className="schedule-card">
              <div className="schedule-info">
                <h3>📅 {match.date} <span style={{ color: 'var(--text-3)', fontWeight: 500 }}>·</span> ⏰ {match.time}</h3>
                <p><strong>📍 Lokacija:</strong> {match.location}</p>
                <p><strong>👥 Igrači:</strong> {match.players?.length ? match.players.join(", ") : "Nema prijavljenih"}</p>
              </div>

              <div className="schedule-actions">
                {isTeamOwner && (
                  <>
                    <Link to={tp(`/match/${match.id}`)} className="btn btn-info btn-sm">
                      ✏️ Uredi
                    </Link>
                    <button onClick={() => deleteMatch(match.id)} className="btn btn-danger btn-sm">
                      🗑️ Obriši
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">📭 Nema dostupnih utakmica.</div>
        )}
      </div>
    </div>
  );
};

/* eslint-enable jsx-a11y/accessible-emoji */

export default Schedule;
