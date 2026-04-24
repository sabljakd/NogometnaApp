import React, { useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { db, doc, getDoc, collection, getDocs, query, where } from '../firebase';
import { claimMembership, getAccessibleMemberships, normalizeEmail } from '../utils/membership';
import '../App.css';

const MyDashboard = ({ user }) => {
  const history = useHistory();
  const [myTeams, setMyTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const userUid = user?.uid;
  const userEmail = user?.email;

  useEffect(() => {
    if (!userUid) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchMyTeams = async () => {
      try {
        if (userUid && userEmail) {
          try {
            await claimMembership(userUid, normalizeEmail(userEmail));
          } catch (claimError) {
            console.warn('MyDashboard claim retry nije uspio:', claimError);
          }
        }

        const ownerQ = query(
          collection(db, 'teams'),
          where('ownerUid', '==', userUid)
        );

        const [ownerSnap, memberships] = await Promise.all([
          getDocs(ownerQ),
          getAccessibleMemberships({ uid: userUid, email: userEmail }).catch((e) => {
            console.warn(
              'getAccessibleMemberships nije uspio (nastavljamo bez member timova):',
              e
            );
            return [];
          }),
        ]);

        if (cancelled) return;

        const byId = new Map();
        ownerSnap.docs.forEach((d) => {
          byId.set(d.id, { id: d.id, myRole: 'owner', ...d.data() });
        });

        const memberTeamIds = memberships
          .map((m) => m.teamId)
          .filter((id) => id && !byId.has(id));

        if (memberTeamIds.length > 0) {
          const teamDocs = await Promise.all(
            memberTeamIds.map((id) => getDoc(doc(db, 'teams', id)))
          );
          if (cancelled) return;

          teamDocs.forEach((snap) => {
            if (!snap.exists()) return;
            const membership = memberships.find((m) => m.teamId === snap.id);
            byId.set(snap.id, {
              id: snap.id,
              myRole: membership?.claimed ? 'player' : 'pending-player',
              ...snap.data(),
            });
          });
        }

        memberships.forEach((membership) => {
          const existing = byId.get(membership.teamId);
          if (!existing || existing.myRole !== 'owner') return;
          existing.myRole = membership.claimed
            ? 'owner+player'
            : 'owner+pending-player';
        });

        const list = Array.from(byId.values()).sort((a, b) =>
          (a.name || '').localeCompare(b.name || '')
        );
        setMyTeams(list);

        if (list.length === 1 && list[0].myRole && list[0].myRole.includes('owner')) {
          history.replace(`/t/${list[0].slug || list[0].id}`);
        }
      } catch (e) {
        console.error('Greška pri dohvaćanju timova korisnika:', e);
        if (!cancelled) {
          setError(e.message || 'Greška pri dohvaćanju timova.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMyTeams();

    return () => {
      cancelled = true;
    };
  }, [history, userUid, userEmail]);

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

  const roleLabel = (role) => {
    if (role === 'owner+player') return 'Vlasnik + igrač';
    if (role === 'owner+pending-player') return 'Vlasnik + pozvan';
    if (role === 'owner') return 'Vlasnik';
    if (role === 'pending-player') return 'Pozvan igrač';
    return 'Igrač';
  };

  if (loading) {
    return <div className="loading-screen">Učitavanje tvojih timova...</div>;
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
            Još nemaš svoj tim. Pokreni svoju ekipu za par klikova - dodaj igrače,
            zakaži termin i aplikacija će se pobrinuti za ostalo.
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
          Klikni na tim da otvoriš njegov raspored, statistiku i rang listu.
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
                {(team.passwordEnabled || team.visibility === 'private') ? (
                  <span className="team-card-badge badge-locked">
                    <span role="img" aria-label="Pod lozinkom">🔒</span> Pod lozinkom
                  </span>
                ) : (
                  <span className={`team-card-badge badge-${team.visibility}`}>
                    {team.visibility === 'public' ? 'Javno' : 'Privatno'}
                  </span>
                )}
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
                    {roleLabel(team.myRole)}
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
