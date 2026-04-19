// ============================================================
// TeamContext — pruža trenutni teamId, teamData, slug.
//
// Lookup flow (post-refactor, radi pod strict firestore.rules):
//   1. getDoc(slugs/{slug}) → { teamId, ownerUid }
//   2. getDoc(teams/{teamId}) → team podaci
// Oba su point-readovi → rules ih evaluiraju per-doc i OR uvjet
// (public || owner) radi bez list-query constraint akrobacija.
//
// Slug iz /t/:slug/..., default "infobip" za legacy korijenske rute.
// Bootstrap merge (ownerId->ownerUid, default visibility) je IZBAČEN
// — te normalizacije obavlja scripts/migrate-slugs.js jednokratno.
//
// MORA biti unutar <Router> jer koristi useLocation.
// ============================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { db, doc, getDoc } from '../firebase';

const DEFAULT_SLUG = 'infobip';

const TeamContext = createContext({
  teamId: null,
  teamData: null,
  slug: null,
  loading: true,
  error: null,
});

// Izvuci slug iz /t/:slug/... putanje
const getSlugFromPath = (pathname) => {
  const match = pathname.match(/^\/t\/([a-z0-9-]+)/);
  return match ? match[1] : DEFAULT_SLUG;
};

export const TeamProvider = ({ children }) => {
  const location = useLocation();
  const slug = getSlugFromPath(location.pathname);

  const [teamId, setTeamId] = useState(null);
  const [teamData, setTeamData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchTeam = async () => {
      setLoading(true);
      setError(null);
      setTeamId(null);
      setTeamData(null);

      try {
        // 1. Resolve slug -> teamId preko slugs registry (world-readable).
        const slugSnap = await getDoc(doc(db, 'slugs', slug));
        if (cancelled) return;

        if (!slugSnap.exists()) {
          setError(`Tim "${slug}" ne postoji.`);
          setLoading(false);
          return;
        }

        const { teamId: resolvedTeamId } = slugSnap.data();
        if (!resolvedTeamId) {
          setError(`Slug "${slug}" je oštećen (nema teamId).`);
          setLoading(false);
          return;
        }

        // 2. Učitaj team doc. Rules: allow read if public || owner.
        const teamSnap = await getDoc(doc(db, 'teams', resolvedTeamId));
        if (cancelled) return;

        if (!teamSnap.exists()) {
          // Stale slug doc — tim obrisan ali slug nije. Tretiraj kao 404.
          setError(`Tim "${slug}" ne postoji.`);
          setLoading(false);
          return;
        }

        setTeamId(teamSnap.id);
        setTeamData({ id: teamSnap.id, ...teamSnap.data() });
      } catch (e) {
        console.error('❌ Greška pri dohvaćanju tima:', e);
        if (!cancelled) {
          // Firestore permission-denied → tim postoji ali je privatan.
          if (e && e.code === 'permission-denied') {
            setError(`Tim "${slug}" je privatan.`);
          } else {
            setError(e.message);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchTeam();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return (
    <TeamContext.Provider
      value={{ teamId, teamData, slug, loading, error }}
    >
      {children}
    </TeamContext.Provider>
  );
};

// Hook koji koriste komponente:
//   const { teamId, teamData, slug } = useTeam();
export const useTeam = () => useContext(TeamContext);

export default TeamContext;
