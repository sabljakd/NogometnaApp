import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, collection, doc, getDoc, getDocs } from '../firebase';
import { getAccessibleMemberships, legacyPlayerTeamIds, normalizeEmail } from '../utils/membership';
import { readCache, writeCache } from '../utils/cache';
import { rememberTeamIds } from '../utils/teamAccess';
import { usePageSeo } from '../hooks/usePageSeo';
import '../App.css';

const PLAYER_ROLES = new Set(['player', 'pending-player', 'owner+player', 'owner+pending-player']);
const isPlayer = (team) => PLAYER_ROLES.has(team.myRole);
const isEditable = (team) => Boolean(team.myRole?.includes('owner'));
const idsByRole = (teams, test) => new Set(teams.filter(test).map((team) => team.id));

const Landing = ({ user }) => {
  const uid = user?.uid;
  const email = user?.email;
  const [teams, setTeams] = useState(() => readCache('popis') || []);
  const [mine] = useState(() => (uid && readCache(`moji:${uid}`)) || []);
  const [editableTeamIds, setEditableTeamIds] = useState(() => idsByRole(mine, isEditable));
  const [playerTeamIds, setPlayerTeamIds] = useState(() => idsByRole(mine, isPlayer));
  const [loading, setLoading] = useState(teams.length === 0);
  const [error, setError] = useState(null);

  usePageSeo('/directory');

  useEffect(() => {
    let cancelled = false;
    const show = (list) => {
      const sorted = list.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      if (cancelled) return sorted;
      rememberTeamIds(sorted);
      setTeams(sorted);
      setLoading(false);
      return sorted;
    };

    const fetchTeams = async () => {
      const slugSnap = await getDocs(collection(db, 'slugs'));
      const slugs = slugSnap.docs.map((d) => ({ slug: d.id, data: d.data(), id: d.data().teamId || d.id }));
      const card = ({ slug, data, id }, team) => ({
        id,
        slug,
        name: team?.name || data.teamName || data.name || slug,
        description: team?.description || '',
        visibility: team?.visibility || data.visibility || 'public',
        passwordEnabled: Boolean(team?.passwordEnabled || data.passwordEnabled),
      });
      // Popis je spreman već iz prvog čitanja; opis i uloge stižu iza.
      const known = new Map((readCache('popis') || []).map((team) => [team.id, team]));
      show(slugs.map((entry) => card(entry, known.get(entry.id))));

      const ids = slugs.map((entry) => entry.id);
      const teamDocs = Promise.all(ids.map(async (id) => {
        try {
          const snap = await getDoc(doc(db, 'teams', id));
          return snap.exists() ? snap.data() : null;
        } catch (teamError) {
          console.warn(`Nije moguce dohvatiti teams/${id}; koristim slug podatke.`, teamError);
          return null;
        }
      })).then((docs) => {
        writeCache('popis', show(slugs.map((entry, i) => card(entry, docs[i]))));
        if (!uid || cancelled) return;
        setEditableTeamIds(new Set(ids.filter((id, i) =>
          docs[i] && (docs[i].ownerUid === uid || (Array.isArray(docs[i].managerUids) && docs[i].managerUids.includes(uid)))
        )));
      });

      const roles = uid
        ? Promise.all([
          getAccessibleMemberships({ uid, email: normalizeEmail(email) }).catch(() => []),
          legacyPlayerTeamIds(email, ids).catch(() => []),
        ]).then(([memberships, legacy]) => {
          if (cancelled) return;
          setPlayerTeamIds(new Set([
            ...memberships.filter((m) => PLAYER_ROLES.has(m.role)).map((m) => m.teamId),
            ...legacy,
          ]));
        })
        : null;
      await Promise.all([teamDocs, roles]);
    };

    fetchTeams().catch((e) => {
      console.error('Greška pri dohvaćanju timova:', e);
      if (cancelled) return;
      // Zapamćeni popis ostaje na ekranu i kad nema mreže.
      if (!readCache('popis')) setError(e.message);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [uid, email]);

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

  const TeamCard = ({ team, editable = false }) => (
    <Link
      key={team.id}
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
          <p style={{ marginTop: 10, fontSize: '0.9rem', color: 'var(--text-2)' }}>
            {team.description}
          </p>
        )}
      </div>
    </Link>
  );

  const myPlayerTeams = teams.filter(t => playerTeamIds.has(t.id));
  const myEditableTeams = teams.filter(t => editableTeamIds.has(t.id));
  const publicTeams = teams.filter(t => !playerTeamIds.has(t.id) && !editableTeamIds.has(t.id));

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <span className="hero-eyebrow">StatArena direktorij</span>
        <h1 className="landing-title">Javni nogometni timovi na jednom mjestu</h1>
        <p className="landing-subtitle">
          Pregledaj rezultate, raspored i statistike javnih timova iz cijele mreže.
        </p>
        <div className="landing-hero-cta">
          <Link to={user ? '/create-team' : '/register'} className="btn btn-primary btn-lg">
            + Kreiraj svoj tim
          </Link>
        </div>
      </section>

      {user && !loading && myPlayerTeams.length > 0 && (
        <section className="landing-section">
          <div className="landing-section-header">
            <h2>Moji timovi</h2>
            <span className="landing-count">{myPlayerTeams.length}</span>
          </div>
          <div className="team-grid">
            {myPlayerTeams.map(team => <TeamCard key={team.id} team={team} />)}
          </div>
        </section>
      )}

      {user && !loading && myEditableTeams.length > 0 && (
        <section className="landing-section">
          <div className="landing-section-header">
            <h2>Moji timovi za uređivanje</h2>
            <span className="landing-count">{myEditableTeams.length}</span>
          </div>
          <div className="team-grid">
            {myEditableTeams.map(team => (
              <TeamCard key={team.id} team={team} editable />
            ))}
          </div>
        </section>
      )}

      <section className="landing-section">
        <div className="landing-section-header">
          <h2>Javni timovi</h2>
          {!loading && <span className="landing-count">{publicTeams.length}</span>}
        </div>

        {loading && <div className="empty-inline">Učitavanje timova...</div>}
        {error && (
          <div className="empty-inline">
            <span role="img" aria-label="Upozorenje">⚠</span> {error}
          </div>
        )}

        {!loading && !error && publicTeams.length === 0 && (
          <div className="empty-inline">Još nema javnih timova.</div>
        )}

        {!loading && !error && publicTeams.length > 0 && (
          <div className="team-grid">
            {publicTeams.map(team => <TeamCard key={team.id} team={team} />)}
          </div>
        )}
      </section>
    </div>
  );
};

export default Landing;
