import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { db, doc, getDoc } from '../firebase';
import { forgetSeason, prefetchSeason } from '../hooks/useTeamSeason';
import { readCache, removeCache, writeCache } from '../utils/cache';
import { isOpenTeam, teamIdHint } from '../utils/teamAccess';

const TeamContext = createContext({
  teamId: null,
  teamData: null,
  slug: null,
  loading: true,
  error: null,
  locked: false,
  slugMeta: null,
});

const KEPT_TEAMS = 12;
const EMPTY = { teamId: null, teamData: null, error: null, locked: false, slugMeta: null };

const getSlugFromPath = (pathname) => {
  const match = pathname.match(/^\/t\/([a-z0-9-]+)/);
  return match ? match[1] : null;
};
const needsSeason = (pathname) => /^\/t\/[^/]+(\/(matches|leaderboard|player\/.*))?\/?$/.test(pathname);

// Zapamćeni tim ima `cached: true`. Služi samo za prikaz: prava uređivanja i
// postavke čekaju svježe podatke (useIsTeamOwner, OwnerOnly).
const initialState = (slug) => {
  if (!slug) return { slug, ...EMPTY, loading: false };
  const cached = readCache(`tim:${slug}`);
  if (!cached) return { slug, ...EMPTY, loading: true };
  return { slug, ...EMPTY, teamId: cached.id, teamData: { ...cached, cached: true }, loading: false };
};

export const TeamProvider = ({ children }) => {
  const location = useLocation();
  const slug = getSlugFromPath(location.pathname);
  const [stored, setState] = useState(() => initialState(slug));
  const state = stored.slug === slug ? stored : initialState(slug);

  useEffect(() => {
    if (!slug) return undefined;
    let cancelled = false;
    const start = initialState(slug);
    setState(start);

    const fail = (error) => {
      removeCache(`tim:${slug}`);
      if (start.teamId) forgetSeason(start.teamId);
      if (!cancelled) setState({ slug, ...EMPTY, loading: false, error });
    };

    const fetchTeam = async () => {
      try {
        // Ako već znamo koji je to tim, ne čekamo prvo adresu pa tek onda tim.
        const hint = start.teamId || teamIdHint(slug);
        const early = hint ? getDoc(doc(db, 'teams', hint)) : null;
        if (early) early.catch(() => {});

        const slugSnap = await getDoc(doc(db, 'slugs', slug));
        if (cancelled) return;
        if (!slugSnap.exists()) {
          fail(`Tim "${slug}" ne postoji.`);
          return;
        }

        const slugMeta = slugSnap.data();
        const teamId = slugMeta?.teamId;
        if (!teamId) {
          fail(`Slug "${slug}" je oštećen (nema teamId).`);
          return;
        }
        if (!start.teamId && isOpenTeam(slugMeta) && needsSeason(window.location.pathname.replace(/^\/en(?=\/)/, ''))) {
          prefetchSeason(teamId);
        }

        const teamSnap = await (hint === teamId ? early : getDoc(doc(db, 'teams', teamId)));
        if (cancelled) return;
        if (!teamSnap.exists()) {
          fail(`Tim "${slug}" ne postoji.`);
          return;
        }

        const teamData = { id: teamSnap.id, ...teamSnap.data() };
        if (isOpenTeam(teamData)) {
          const { id, name = '', description = '', visibility } = teamData;
          writeCache(`tim:${slug}`, { id, name, slug, description, visibility }, KEPT_TEAMS);
        } else {
          // Timovi pod lozinkom se ne pamte u pregledniku.
          removeCache(`tim:${slug}`);
          forgetSeason(teamId);
        }
        let isUnlocked = false;
        try {
          isUnlocked = window.localStorage.getItem(`team-unlocked:${slug}`) === 'true';
        } catch (e) {
          // Bez pohrane tim ostaje zaključan.
        }
        setState({
          slug,
          teamId: teamSnap.id,
          teamData,
          slugMeta,
          error: null,
          loading: false,
          locked: !isOpenTeam(teamData) && !isUnlocked,
        });
      } catch (e) {
        console.error('Greška pri dohvaćanju tima:', e);
        if (cancelled) return;
        if (e?.code === 'permission-denied') {
          fail(`Nemate pristup timu "${slug}".`);
        } else if (!start.teamData) {
          // Bez mreže ostaje zapamćeni prikaz, ako ga ima.
          setState({ slug, ...EMPTY, loading: false, error: e.message || 'Greška pri dohvaćanju tima.' });
        }
      }
    };

    fetchTeam();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const { teamId, teamData, loading, error, locked, slugMeta } = state;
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
