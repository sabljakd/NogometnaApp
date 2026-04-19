// ============================================================
// TeamContext — pruža trenutni teamId, teamData, slug.
//
// Sada dinamički: izvlači slug iz URL-a (/t/:slug/...). Ako URL
// nije team-scoped, koristi default slug "infobip" (legacy Infobip
// tim i dalje radi na starim rutama /, /schedule, /leaderboard...).
//
// Lookup: teams kolekcija → query where slug == value → uzmi prvi
// dokument. Auto-bootstrapa nedostajuća metadata polja..
//
// MORA biti unutar <Router> jer koristi useLocation.
// ============================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  db,
  doc,
  collection,
  getDocs,
  query,
  where,
  setDoc,
  serverTimestamp,
} from '../firebase';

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
        const q = query(collection(db, 'teams'), where('slug', '==', slug));
        const snap = await getDocs(q);

        if (cancelled) return;

        if (snap.empty) {
          setError(`Tim "${slug}" ne postoji.`);
          setLoading(false);
          return;
        }

        const docSnap = snap.docs[0];
        const data = docSnap.data();

        // Dopuni nedostajuća metadata polja (merge).
        const missing = {};
        if (!data.name) missing.name = slug;
        if (!data.slug) missing.slug = slug;
        if (!data.visibility) missing.visibility = 'public';
        if (!data.createdAt) missing.createdAt = serverTimestamp();

        // Legacy migracijski dokumenti zapisali su vlasnika kao ownerId.
        // Normaliziraj na ownerUid (koje koristi ostatak aplikacije).
        if (!data.ownerUid && data.ownerId) {
          missing.ownerUid = data.ownerId;
        }

        if (Object.keys(missing).length > 0) {
          await setDoc(doc(db, 'teams', docSnap.id), missing, { merge: true });
        }

        if (cancelled) return;

        setTeamId(docSnap.id);
        setTeamData({ id: docSnap.id, ...data, ...missing });
      } catch (e) {
        console.error('❌ Greška pri dohvaćanju tima:', e);
        if (!cancelled) setError(e.message);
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
