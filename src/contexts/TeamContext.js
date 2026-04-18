// ============================================================
// TeamContext — pruža trenutni teamId i teamData svim komponentama.
// Za sad je teamId hardkodiran na našu "Infobip" ekipu.
// U Koraku 3+ ovo će postati dinamično (user → bira svoj tim).
// ============================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, doc, getDoc } from '../firebase';

// Hardkodiran team dok ne uvedemo multi-tenancy flow.
const HARDCODED_TEAM_ID = 'JViUSDU0kZYdueWBw2xN';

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
        if (snap.exists()) {
          setTeamData({ id: snap.id, ...snap.data() });
        } else {
          setError(`Team ${teamId} ne postoji u bazi.`);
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
