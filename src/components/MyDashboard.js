import React, { useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { db, doc, getDoc, collection, getDocs, query, where } from '../firebase';
import { getUserMemberships } from '../utils/membership';
import '../App.css';

const MyDashboard = ({ user }) => {
  const history = useHistory();
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const userUid = user?.uid;

  useEffect(() => {
    if (!userUid) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchMyTeams = async () => {
      try {
        // A) Teams where this user is the OWNER.
        const ownerQ = query(
          collection(db, 'teams'),
          where('ownerUid', '==', userUid)
        );
        const [ownerSnap, memberships] = await Promise.all([
          getDocs(ownerQ),
          // B) Teams where this user is claimed as a PLAYER (via members).
          getUserMemberships(userUid).catch((e) => {
            console.warn('getUserMemberships nije uspio (nastavljamo bez player timova):', e);
            return [];
          }),
        ]);
        if (cancelled) return;

        // Seed with owner teams.
        const byId = new Map();
        ownerSnap.docs.forEach((d) => {
          byId.set(d.id, { id: d.id, myRole: 'owner', ...d.data() });
        });

        // Merge in player memberships. If already present (owner also
        // plays), tag with 'owner+player'. Otherwise fetch the team doc.
        const playerTeamIds = memberships
          .map((m) => m.teamId)
          .filter((id) => id && !byId.has(id));

        if (playerTeamIds.length > 0) {
          const teamDocs = await Promise.all(
            playerTeamIds.map((id) => getDoc(doc(db, 'teams', id)))
          );
          if (cancelled) return;
          teamDocs.forEach((snap) => {
            if (snap.exists()) {
              byId.set(snap.id, { id: snap.id, myRole: 'player', ...snap.data() });
            }
          });
        }

        // Mark owner+player for overlap.
        memberships.forEach((m) => {
          if (byId.has(m.teamId) && byId.get(m.teamId).myRole === 'owner') {
            byId.get(m.teamId).myRole = 'owner+player';
          }
        });

        const list = Array.from(byId.values());
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setMyTeams(list);

        // Auto-redirect only when the user has exactly one team AND is its owner.
        // For pure-player users we prefer showing the dashboard so they see
        // the "teams I belong to" context.
        if (list.length === 1 && list[0].myRole && list[0].myRole.includes('owner')) {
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
  }, [userUid, history]);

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
                {team.myRole && (
                  <span
                    className="team-card-badge"
                    style={{
                      background: team.myRole.includes('owner')
                        ? 'rgba(0, 245, 160, 0.12)'
                        : 'rgba(56, 189, 248, 0.12)',
                      color: team.myRole.includes('owner') ? '#00f5a0' : '#38bdf8',
                      borderColor: 'transparent',
                    }}
                  >
                    {team.myRole === 'owner+player'
                      ? 'Vlasnik + igrač'
                      : team.myRole === 'owner'
                      ? 'Vlasnik'
                      : 'Igrač'}
                  </span>
                )}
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