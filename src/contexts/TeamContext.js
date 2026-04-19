// ============================================================
// TeamContext — pruža trenutni teamId, teamData, slug.
//
// Lookup flow:
//   1. getDoc(slugs/{slug}) → meta o timu
//   2. getDoc(teams/{teamId}) → team podaci
//
// Soft lock model:
//   - team je i dalje čitljiv
//   - ako teamData.passwordEnabled === true, označimo locked=true
//   - TeamScope onda odlučuje hoće li prikazati UnlockTeam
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
  locked: false,
  slugMeta: null,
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
  const [locked, setLocked] = useState(false);
  const [slugMeta, setSlugMeta] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchTeam = async () => {
      setLoading(true);
      setError(null);
      setTeamId(null);
      setTeamData(null);
      setLocked(false);
      setSlugMeta(null);

      try {
        // 1. Resolve slug -> meta preko slugs registry
        const slugSnap = await getDoc(doc(db, 'slugs', slug));
        if (cancelled) return;

        if (!slugSnap.exists()) {
          setError(`Tim "${slug}" ne postoji.`);
          setLoading(false);
          return;
        }

        const slugData = slugSnap.data();
        setSlugMeta(slugData);

        const { teamId: resolvedTeamId } = slugData;
        if (!resolvedTeamId) {
          setError(`Slug "${slug}" je oštećen (nema teamId).`);
          setLoading(false);
          return;
        }

        // 2. Učitaj team doc
        const teamSnap = await getDoc(doc(db, 'teams', resolvedTeamId));
        if (cancelled) return;

        if (!teamSnap.exists()) {
          setError(`Tim "${slug}" ne postoji.`);
          setLoading(false);
          return;
        }

        const resolvedTeamData = { id: teamSnap.id, ...teamSnap.data() };

        setTeamId(teamSnap.id);
        setTeamData(resolvedTeamData);
        setLocked(!!resolvedTeamData.passwordEnabled);
      } catch (e) {
        console.error('❌ Greška pri dohvaćanju tima:', e);

        if (!cancelled) {
          if (e && e.code === 'permission-denied') {
            setError(`Nemate pristup timu "${slug}".`);
          } else {
            setError(e.message || 'Greška pri dohvaćanju tima.');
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
      value={{ teamId, teamData, slug, loading, error, locked, slugMeta }}
    >
      {children}
    </TeamContext.Provider>
  );
};

export const useTeam = () => useContext(TeamContext);

export default TeamContext;