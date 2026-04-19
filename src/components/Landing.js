// ============================================================
// Landing — javni direktorij svih timova.
// Prikazuje kartice svih timova s visibility === "public".
// Ako tim ima passwordEnabled, prikazuje se kao locked.
// ============================================================

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, collection, getDocs, query, where } from '../firebase';
import '../App.css';

/* eslint-disable jsx-a11y/accessible-emoji */

const Landing = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const q = query(
          collection(db, 'teams'),
          where('visibility', '==', 'public')
        );

        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setTeams(list);
      } catch (e) {
        console.error('❌ Greška pri dohvaćanju timova:', e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTeams();
  }, []);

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

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <span className="hero-eyebrow">Nogometni Termini</span>
        <h1 className="landing-title">Svi timovi na jednom mjestu</h1>
        <p className="landing-subtitle">
          Pregledaj rezultate, raspored i statistike timova iz cijele mreže.
        </p>
        <div className="landing-hero-cta">
          <Link to="/create-team" className="btn btn-primary btn-lg">
            + Kreiraj svoj tim
          </Link>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section-header">
          <h2>Timovi</h2>
          {!loading && <span className="landing-count">{teams.length}</span>}
        </div>

        {loading && <div className="empty-inline">Učitavanje timova…</div>}
        {error && <div className="empty-inline">⚠ {error}</div>}

        {!loading && !error && teams.length === 0 && (
          <div className="empty-inline">Još nema javnih timova.</div>
        )}

        {!loading && !error && teams.length > 0 && (
          <div className="team-grid">
            {teams.map((team) => (
              <Link
                key={team.id}
                to={`/t/${team.slug || team.id}`}
                className="team-card"
                title={team.name}
              >
                <div className="team-card-avatar">{initials(team.name)}</div>

                <div className="team-card-body">
                  <h3 className="team-card-name">{team.name || 'Bez imena'}</h3>

                  <div className="team-card-meta">
                    <span className="team-card-slug">@{team.slug || team.id}</span>

                    <span className={`team-card-badge badge-${team.visibility}`}>
                      {team.visibility === 'public' ? 'Javno' : 'Privatno'}
                    </span>

                    {team.passwordEnabled && (
                      <span className="team-card-badge badge-locked">
                        🔒 Locked
                      </span>
                    )}
                  </div>

                  {team.passwordEnabled && (
                    <p
                      style={{
                        marginTop: 8,
                        fontSize: '0.85rem',
                        color: 'var(--text-3)',
                      }}
                    >
                      Za ulazak u tim potrebna je lozinka.
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Landing;