// ============================================================
// MyDashboard — početna stranica za ulogovane korisnike.
// Zamjenjuje stari Home na "/" ruti (koji je učitavao Infobip tim).
// Pokazuje:
//   - Timove koje korisnik posjeduje (ownerUid === user.uid)
//   - Ako ima jedan tim → auto redirect na /t/{slug}
//   - Ako ima više → grid kartica za brzi odabir
//   - Ako nema niti jedan → welcome CTA "Kreiraj prvi tim"
// ============================================================

import React, { useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { db, collection, getDocs, query, where } from '../firebase';
import '../App.css';

const MyDashboard = ({ user }) => {
  const history = useHistory();
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchMyTeams = async () => {
      try {
        const q = query(
          collection(db, 'teams'),
          where('ownerUid', '==', user.uid)
        );
        const snap = await getDocs(q);
        if (cancelled) return;

        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        setMyTeams(list);

        // Ako user ima točno jedan tim, odmah ga odvedi u njegov tim.
        if (list.length === 1) {
          const slug = list[0].slug || list[0].id;
          history.replace(`/t/${slug}`);
        }
      } catch (e) {
        console.error('❌ Greška pri dohvaćanju timova korisnika:', e);
        if (!cancelled) setError(e.message || 'Greška pri dohvaćanju timova.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMyTeams();
    return () => {
      cancelled = true;
    };
  }, [user?.uid, history]);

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

  if (loading) {
    return <div className="loading-screen">Učitavanje tvojih timova…</div>;
  }

  if (error) {
    return (
      <div className="container">
        <div className="empty-state">Greška: {error}</div>
      </div>
    );
  }

  // ── Slučaj 1: user nema nijedan vlastiti tim ─────────────────
  if (myTeams.length === 0) {
    return (
      <div className="container">
        <section className="hero">
          <span className="hero-eyebrow">Dobrodošao na StatArena</span>
          <h1 className="hero-title">Kreiraj svoj prvi tim</h1>
          <p className="hero-subtitle">
            Još nemaš svoj tim. Pokreni svoju ekipu za par klikova — dodaj
            igrače, zakaži termin i aplikacija će se pobrinuti za sve ostalo.
          </p>
          <div className="hero-actions">
            <Link to="/create-team" className="btn btn-primary btn-lg">
              + Kreiraj tim
            </Link>
            <Link to="/directory" className="btn btn-secondary btn-lg">
              Pogledaj druge timove
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // ── Slučaj 2: user ima više timova ──────────────────────────
  // (slučaj s točno 1 timom je već redirektan gore u useEffect-u)
  return (
    <div className="container">
      <section className="hero">
        <span className="hero-eyebrow">Tvoj prostor</span>
        <h1 className="hero-title">Odaberi tim</h1>
        <p className="hero-subtitle">
          Vodiš više ekipa. Klikni na tim da otvoriš njegov raspored, statistiku
          i rang listu.
        </p>
      </section>

      <div className="section-header">
        <h2>Moji timovi</h2>
        <span className="section-badge">{myTeams.length}</span>
      </div>

      <div className="team-grid">
        {myTeams.map((team) => (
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
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div style={{ marginTop: 32, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/create-team" className="btn btn-primary">
          + Kreiraj novi tim
        </Link>
        <Link to="/directory" className="btn btn-secondary">
          Svi javni timovi
        </Link>
      </div>
    </div>
  );
};

export default MyDashboard;
