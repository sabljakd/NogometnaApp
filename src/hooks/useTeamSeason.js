import { useEffect, useMemo, useState } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { buildRoster, calculateRosterStats } from '../utils/roster';

// Zadnje pročitani podaci po timu: prelazak između kartica odmah pokaže
// sadržaj, a svježi podaci stignu odmah iza.
const cache = new Map();

/** Igrači sa statistikom i sve utakmice tima. Samo čita. */
export const useTeamSeason = () => {
  const { teamId } = useTeam();
  const [state, setState] = useState(() => ({ teamId, data: cache.get(teamId) || null, error: false }));

  useEffect(() => {
    if (!teamId) return undefined;
    let cancelled = false;
    setState({ teamId, data: cache.get(teamId) || null, error: false });

    const read = async (name) =>
      (await getDocs(collection(db, 'teams', teamId, name))).docs.map((d) => ({ ...d.data(), id: d.id }));

    Promise.all([read('players'), read('members'), read('matches')])
      .then(([players, members, matches]) => {
        const data = { roster: buildRoster(players, members), matches };
        cache.set(teamId, data);
        if (!cancelled) setState({ teamId, data, error: false });
      })
      .catch((error) => {
        console.error('Greška pri dohvaćanju sezone:', error);
        if (!cancelled) setState((prev) => ({ ...prev, error: !prev.data }));
      });

    return () => {
      cancelled = true;
    };
  }, [teamId]);

  const data = state.teamId === teamId ? state.data : null;
  const players = useMemo(() => (data ? calculateRosterStats(data.roster, data.matches) : []), [data]);

  return { loading: !data && !state.error, error: state.error, players, matches: data ? data.matches : [] };
};

export default useTeamSeason;
