// ============================================================
// TeamContext — pruža trenutni teamId i teamData svim komponentama.
// Za sad je teamId hardkodiran na našu "Infobip" ekipu.
// U Koraku 3+ ovo će postati dinamično (user → bira svoj tim).
//
// Dodatno: auto-bootstrap metadata polja (name/slug/visibility) ako
// nedostaju u team dokumentu. Tako se stari tim automatski pojavi u
// javnom direktoriju timova.
// ============================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, doc, getDoc, setDoc, serverTimestamp } from '../firebase';

// Hardkodiran team dok ne uvedemo multi-tenancy flow.
const HARDCODED_TEAM_ID = 'JViUSDU0kZYdueWBw2xN';

// Default metadata za legacy timove (samo dok ne uvedemo onboarding).
const DEFAULT_TEAM_METADATA = {
  name: 'Infobip',
  slug: 'infobip',
  visibility: 'public', // 'public' | 'private'
};

const TeamContext = createContext({
  teamId: null,
  teamData: null,
  loading: true,
  error: null,
});

export const TeamProvider = ({ children }) => {
  const [teamId] = useState(HARDCODED_TEAM_ID);
  const [teamData, setTeamData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const teamRef = doc(db, 'teams', teamId);
        const snap = await getDoc(teamRef);

        if (!snap.exists()) {
          // Team dokument ne postoji — napravi ga s defaultima.
          const newData = {
            ...DEFAULT_TEAM_METADATA,
            createdAt: serverTimestamp(),
          };
          await setDoc(teamRef, newData);
          setTeamData({ id: teamId, ...newData });
          setLoading(false);
          return;
        }

        const data = snap.data();

        // Dopuni nedostajuća metadata polja (merge).
        const missing = {};
        if (!data.name) missing.name = DEFAULT_TEAM_METADATA.name;
        if (!data.slug) missing.slug = DEFAULT_TEAM_METADATA.slug;
        if (!data.visibility) missing.visibility = DEFAULT_TEAM_METADATA.visibility;
        if (!data.createdAt) missing.createdAt = serverTimestamp();

        if (Object.keys(missing).length > 0) {
          await setDoc(teamRef, missing, { merge: true });
          setTeamData({ id: snap.id, ...data, ...missing });
        } else {
          setTeamData({ id: snap.id, ...data });
        }
      } catch (e) {
        console.error('❌ Greška pri dohvaćanju tima:', e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, [teamId]);

  return (
    <TeamContext.Provider value={{ teamId, teamData, loading, error }}>
      {children}
    </TeamContext.Provider>
  );
};

// Hook koji koriste komponente:
//   const { teamId, teamData } = useTeam();
export const useTeam = () => useContext(TeamContext);

export default TeamContext;
