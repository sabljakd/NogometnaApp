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

  // Quick-add forma state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [submittingMatch, setSubmittingMatch] = useState(false);

  useEffect(() => {
    if (!teamId) return;
    const unsubscribe = onSnapshot(collection(db, "teams", teamId, "matches"), (snapshot) => {
      setMatches(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsubscribe();
  }, [teamId]);

  const resetAddForm = () => {
    setNewDate('');
    setNewTime('');
    setNewLocation('');
  };

  const handleAddMatch = async (e) => {
    e.preventDefault();
    if (!teamId) return;
    if (!newDate || !newTime || !newLocation.trim()) {
      alert("Popuni datum, vrijeme i lokaciju.");
      return;
    }

    setSubmittingMatch(true);
    try {
      await addDoc(collection(db, "teams", teamId, "matches"), {
        date: newDate,
        time: newTime,
        location: newLocation.trim(),
        players: [],
      });
      resetAddForm();
      setShowAddForm(false);
    } catch (error) {
      console.error("Greška pri dodavanju termina:", error);
      alert("❌ Greška pri dodavanju termina.");
    } finally {
      setSubmittingMatch(false);
    }
  };

  const deleteMatch = async (id) => {
    if (!teamId) return;
    if (!window.confirm("Jeste li sigurni da želite obrisati ovu utakmicu?")) return;

    try {
      await deleteDoc(doc(db, "teams", teamId, "matches", id));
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
        <h2>🛠️ Upravljanje timom</h2>
        <span className="section-badge">Utakmice i igrači</span>
      </div>
      <p style={{ color: 'var(--text-3)', fontSize: '0.92rem', marginTop: -8, marginBottom: 20 }}>
        Ovdje dodaješ nove utakmice i unosiš statistiku nakon odigrane utakmice, te upravljaš igračima tima.
      </p>

      <div className="manage-section">
        <div className="section-header" style={{ marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>⚽ Utakmice</h3>
          <span className="section-badge">{matches.length} termina</span>
        </div>
        <p style={{ color: 'var(--text-3)', fontSize: '0.88rem', marginBottom: 14 }}>
          Dodaj novu utakmicu (datum, vrijeme, lokacija). Za unos statistike nakon odigrane utakmice klikni <strong>Uredi</strong> pored termina.
        </p>

        {isTeamOwner && (
          <div className="schedule-quick-add">
            {!showAddForm ? (
              <button
                onClick={() => setShowAddForm(true)}
                className="btn btn-primary btn-lg schedule-quick-add-trigger"
              >
                ➕ Dodaj utakmicu
              </button>
            ) : (
              <form onSubmit={handleAddMatch} className="schedule-quick-add-form">
                <div className="schedule-quick-add-header">
                  <h3>Nova utakmica</h3>
                  <button
                    type="button"
                    onClick={() => { setShowAddForm(false); resetAddForm(); }}
                    className="schedule-quick-add-close"
                    aria-label="Zatvori"
                  >
                    ✕
                  </button>
                </div>
                <div className="schedule-quick-add-grid">
                  <label>
                    <span>📅 Datum</span>
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    <span>⏰ Vrijeme</span>
                    <input
                      type="time"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      required
                    />
                  </label>
                  <label className="schedule-quick-add-location">
                    <span>📍 Lokacija</span>
                    <input
                      type="text"
                      placeholder="npr. Dvorana Infobip"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      required
                    />
                  </label>
                </div>
                <div className="schedule-quick-add-actions">
                  <button
                    type="button"
                    onClick={() => { setShowAddForm(false); resetAddForm(); }}
                    className="btn btn-secondary"
                    disabled={submittingMatch}
                  >
                    Odustani
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submittingMatch}
                  >
                    {submittingMatch ? '⏳ Dodajem…' : '💾 Spremi utakmicu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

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
                        ✏️ Uredi statistiku nakon odigrane utakmice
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

      {/* Sekcija: upravljanje igračima, korekcija statistike, sezone */}
      {isTeamOwner && (
        <div className="manage-section" style={{ marginTop: 32 }}>
          <AdminPanel user={user} />
        </div>
      )}
    </div>
  );
};

/* eslint-enable jsx-a11y/accessible-emoji */

export default Schedule;
