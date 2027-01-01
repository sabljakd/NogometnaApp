import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, doc, getDoc, collection, getDocs, query, where } from '../firebase';
import { claimOnce, getAccessibleMemberships, legacyPlayerTeamIds, normalizeEmail } from '../utils/membership';
import { readCache, writeCache } from '../utils/cache';
import { rememberTeamIds } from '../utils/teamAccess';
import '../App.css';

const initials = (name) => {
  if (!name) return '?';
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
};

const TeamCard = ({ team, editable = false }) => (
  <Link
    to={`/t/${team.slug || team.id}`}
    className="team-card"
    title={team.name}
  >
    <div
      className="team-card-avatar"
      style={editable ? { background: 'rgba(0,245,160,0.15)', color: '#00f5a0' } : undefined}
    >
      {initials(team.name)}
    </div>
    <div className="team-card-body">
      <h3 className="team-card-name" data-i18n-ready="">{team.name || 'Bez imena'}</h3>
      <div className="team-card-meta">
        <span className="team-card-slug">@{team.slug || team.id}</span>
        {(team.passwordEnabled || team.visibility === 'private') ? (
          <span className="team-card-badge badge-locked">Pod lozinkom</span>
        ) : (
          <span className={`team-card-badge badge-${team.visibility}`}>
            {team.visibility === 'public' ? 'Javno' : 'Privatno'}
          </span>
        )}
        {team.myRole === 'pending-player' && (
          <span className="team-card-badge" style={{ background: 'rgba(251,191,36,0.12)', color: '#fbbf24', borderColor: 'transparent' }}>
            Pozvan
          </span>
        )}
      </div>
    </div>
  </Link>
);

const MyDashboard = ({ user }) => {
  const userUid = user?.uid;
  const userEmail = user?.email;
  const [myTeams, setMyTeams] = useState(() => (userUid && readCache(`moji:${userUid}`)) || []);
  const [loading, setLoading] = useState(myTeams.length === 0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userUid) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const remembered = readCache(`moji:${userUid}`) || [];

    const fetchMyTeams = async () => {
      const byId = new Map();
      const add = (id, myRole, data) => {
        if (!byId.has(id)) byId.set(id, { id, myRole, ...data });
      };
      const sorted = () =>
        Array.from(byId.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      // Što je nađeno, odmah se vidi. Zapamćeni popis se ne skraćuje dok
      // provjera nije gotova, da timovi ne nestaju i ne skaču.
      const showFound = () => {
        if (cancelled || remembered.length > 0 || byId.size === 0) return;
        setMyTeams(sorted());
        setLoading(false);
      };

      // Sve kreće odjednom; ništa od ovoga ne ovisi jedno o drugom.
      const email = normalizeEmail(userEmail);
      const claims = claimOnce(userUid, email, user?.displayName).catch((claimError) => {
        console.warn('MyDashboard claim nije uspio:', claimError);
        return [];
      });
      const membershipsFound = getAccessibleMemberships({ uid: userUid, email: userEmail }).catch((e) => {
        console.warn('getAccessibleMemberships nije uspio (nastavljamo bez member timova):', e);
        return [];
      });
      const legacyFound = legacyPlayerTeamIds(userEmail).catch(() => []);
      const teams = collection(db, 'teams');
      const [ownerSnap, managerSnap] = await Promise.all([
        getDocs(query(teams, where('ownerUid', '==', userUid))),
        getDocs(query(teams, where('managerUids', 'array-contains', userUid))).catch(() => ({ docs: [] })),
      ]);
      [...ownerSnap.docs, ...managerSnap.docs].forEach((d) => add(d.id, 'owner', d.data()));
      showFound();

      const [memberships, legacyIds, claimed] = await Promise.all([membershipsFound, legacyFound, claims]);
      if (cancelled) return;
      const claimedIds = new Set(claimed.map((c) => c.teamId));
      const isClaimed = (membership) => membership.claimed || claimedIds.has(membership.teamId);
      const wanted = Array.from(new Set([...memberships.map((m) => m.teamId), ...legacyIds]))
        .filter((id) => id && !byId.has(id));
      const snaps = await Promise.all(wanted.map((id) => getDoc(doc(db, 'teams', id)).catch(() => null)));
      if (cancelled) return;
      snaps.forEach((snap, i) => {
        if (!snap || !snap.exists()) return;
        const membership = memberships.find((m) => m.teamId === wanted[i]);
        add(snap.id, !membership || isClaimed(membership) ? 'player' : 'pending-player', snap.data());
      });

      // Vlasnik koji i igra vidi tim u obje skupine.
      legacyIds.forEach((id) => {
        const team = byId.get(id);
        if (team && team.myRole === 'owner') team.myRole = 'owner+player';
      });
      memberships.forEach((membership) => {
        const team = byId.get(membership.teamId);
        if (!team || team.myRole !== 'owner' || membership.role === 'owner') return;
        team.myRole = isClaimed(membership) ? 'owner+player' : 'owner+pending-player';
      });

      const list = sorted();
      rememberTeamIds(list);
      setMyTeams(list);
      setError(null);
      setLoading(false);
      writeCache(`moji:${userUid}`, list.map(({ id, name, slug, visibility, passwordEnabled, myRole }) => (
        { id, name, slug, visibility, passwordEnabled, myRole }
      )));
    };

    fetchMyTeams().catch((e) => {
      console.error('Greška pri dohvaćanju timova korisnika:', e);
      if (cancelled) return;
      if (remembered.length === 0) setError(e.message || 'Greška pri dohvaćanju timova.');
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userUid, userEmail]);

  const playerTeams = myTeams.filter((t) =>
    t.myRole === 'player' || t.myRole === 'pending-player' || t.myRole === 'owner+player' || t.myRole === 'owner+pending-player'
  );
  const editableTeams = myTeams.filter((t) => t.myRole?.includes('owner'));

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

      {playerTeams.length > 0 && (
        <>
          <div className="section-header">
            <h2>Moji timovi</h2>
            <span className="section-badge">{playerTeams.length}</span>
          </div>
          <div className="team-grid">
            {playerTeams.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
        </>
      )}

      {editableTeams.length > 0 && (
        <>
          <div className="section-header" style={{ marginTop: playerTeams.length > 0 ? 40 : 0 }}>
            <h2>Moji timovi za uređivanje</h2>
            <span className="section-badge">{editableTeams.length}</span>
          </div>
          <div className="team-grid">
            {editableTeams.map((team) => (
              <TeamCard key={team.id} team={team} editable />
            ))}
          </div>
        </>
      )}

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
