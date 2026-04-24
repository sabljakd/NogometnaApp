import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, collection, doc, getDoc, getDocs } from '../firebase';
import { useSeo } from '../hooks/useSeo';
import '../App.css';

const Landing = () => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useSeo({
    title: 'StatArena | Javni direktorij nogometnih timova',
    description:
      'Pregledaj javne nogometne timove na StatAreni, njihove rezultate, raspored i statistike igrača.',
    canonical: 'https://statarena.app/directory',
    robots: 'index, follow, max-image-preview:large',
    ogUrl: 'https://statarena.app/directory',
  });

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const snap = await getDocs(collection(db, 'slugs'));
        const list = await Promise.all(
          snap.docs.map(async (d) => {
            const data = d.data();
            const teamId = data.teamId || d.id;
            let teamData = null;

            try {
              const teamSnap = await getDoc(doc(db, 'teams', teamId));
              if (teamSnap.exists()) {
                teamData = teamSnap.data();
              }
            } catch (teamError) {
              console.warn(`Nije moguce dohvatiti teams/${teamId}; koristim slug podatke.`, teamError);
            }

            const visibility = teamData?.visibility || data.visibility || 'public';
            const passwordEnabled = Boolean(teamData?.passwordEnabled || data.passwordEnabled);

            return {
              id: teamId,
              slug: d.id,
              name: teamData?.name || data.teamName || data.name || d.id,
              description: teamData?.description || '',
              visibility,
              passwordEnabled,
            };
          })
        );
        const visibleTeams = list.filter((team) =>
          team.visibility === 'public' || team.visibility === 'private' || team.passwordEnabled
        );
        visibleTeams.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setTeams(visibleTeams);
      } catch (e) {
        console.error('Greška pri dohvaćanju timova:', e);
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
        <span className="hero-eyebrow">StatArena direktorij</span>
        <h1 className="landing-title">Svi javni timovi na jednom mjestu</h1>
        <p className="landing-subtitle">
          Pregledaj rezultate, raspored i statistike javnih timova iz cijele mreže.
        </p>
        <div className="landing-hero-cta">
          <Link to="/create-team" className="btn btn-primary btn-lg">
            + Kreiraj svoj tim
          </Link>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section-header">
          <h2>Javni timovi</h2>
          {!loading && <span className="landing-count">{teams.length}</span>}
        </div>

        {loading && <div className="empty-inline">Učitavanje timova...</div>}
        {error && (
          <div className="empty-inline">
            <span role="img" aria-label="Upozorenje">⚠</span> {error}
          </div>
        )}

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
                    {!(team.passwordEnabled || team.visibility === 'private') && (
                      <span className={`team-card-badge badge-${team.visibility}`}>
                        {team.visibility === 'public' ? 'Javno' : 'Privatno'}
                      </span>
                    )}
                    {(team.passwordEnabled || team.visibility === 'private') && (
                      <span className="team-card-badge badge-locked">
                        <span role="img" aria-label="Pod lozinkom">🔒</span> Pod lozinkom
                      </span>
                    )}
                  </div>

                  {team.description && (
                    <p
                      style={{
                        marginTop: 10,
                        fontSize: '0.9rem',
                        color: 'var(--text-2)',
                      }}
                    >
                      {team.description}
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
