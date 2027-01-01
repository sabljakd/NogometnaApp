import { useEffect, useMemo, useRef, useState } from 'react';
import { db, collection, getDocs } from '../firebase';
import { useTeam } from '../contexts/TeamContext';
import { readCache, removeCache, writeCache } from '../utils/cache';
import { buildRoster, calculateRosterStats } from '../utils/roster';
import { isOpenTeam } from '../utils/teamAccess';

// Zadnje pročitani podaci po timu: prelazak između kartica odmah pokaže
// sadržaj, a svježi podaci stignu odmah iza. Javni timovi pamte se i između
// posjeta, bez emailova igrača.
const memory = new Map();
const early = new Map();
const EARLY_AGE = 15000;
const KEPT_SEASONS = 6;

const readSeason = async (teamId) => {
  const read = async (name) =>
    (await getDocs(collection(db, 'teams', teamId, name))).docs.map((d) => ({ ...d.data(), id: d.id }));
  const [players, members, matches] = await Promise.all([read('players'), read('members'), read('matches')]);
  return { roster: buildRoster(players, members), matches };
};

/** Krene po sezonu prije nego što se stranica prikaže. */
export const prefetchSeason = (teamId) => {
  const promise = readSeason(teamId);
  promise.catch(() => {});
  early.set(teamId, { at: Date.now(), promise });
};

const takeSeason = (teamId) => {
  const started = early.get(teamId);
  early.delete(teamId);
  return started && Date.now() - started.at < EARLY_AGE ? started.promise : readSeason(teamId);
};

const known = (teamId) => (teamId ? memory.get(teamId) || readCache(`sezona:${teamId}`) : null);

export const forgetSeason = (teamId) => {
  early.delete(teamId);
  removeCache(`sezona:${teamId}`);
};

const remember = (teamId, { roster, matches }) =>
  writeCache(`sezona:${teamId}`, {
    // Oznaka člana sadrži email, pa se pamti samo ime.
    roster: roster.filter(({ name }) => !name.includes('@')).map(({ name }) => ({ key: `ime:${name}`, id: name, name })),
    matches: matches.map(({ id, date, time, location, scoreA, scoreB, teamA, teamB, stats }) => (
      { id, date, time, location, scoreA, scoreB, teamA, teamB, stats }
    )),
  }, KEPT_SEASONS);

/** Igrači sa statistikom i sve utakmice tima. Samo čita. */
export const useTeamSeason = () => {
  const { teamId, teamData } = useTeam();
  const team = useRef(teamData);
  team.current = teamData;
  const [state, setState] = useState(() => ({ teamId, data: known(teamId), error: false }));

  useEffect(() => {
    if (!teamId) return undefined;
    let cancelled = false;
    setState((prev) => (prev.teamId === teamId && prev.data ? prev : { teamId, data: known(teamId), error: false }));

    takeSeason(teamId)
      .then((data) => {
        if (cancelled) return;
        memory.set(teamId, data);
        if (isOpenTeam(team.current)) remember(teamId, data);
        setState({ teamId, data, error: false });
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
