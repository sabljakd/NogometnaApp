// ============================================================
// useTeamPath — prefixira path s /t/:slug ako smo u team-scope-u.
// Legacy rute (bez /t/ prefiksa) vraćaju path nepromijenjen, pa
// bookmarkovi na /schedule i slično i dalje rade za Infobip.
//
// Primjer:
//   const tp = useTeamPath();
//   <Link to={tp('/schedule')}>…</Link>
//   history.push(tp(`/match/${id}`));
// ============================================================

import { useLocation } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';

export const useTeamPath = () => {
  const location = useLocation();
  const { slug } = useTeam();

  const onTeamScope = location.pathname.startsWith('/t/');

  return (path = '') => {
    const normalized = path.startsWith('/') ? path : `/${path}`;

    if (!onTeamScope || !slug) {
      return normalized;
    }

    // Path je već team-scoped (npr. /t/nesto/...) — ostavi kako je.
    if (normalized.startsWith('/t/')) {
      return normalized;
    }

    if (normalized === '/') {
      return `/t/${slug}`;
    }

    return `/t/${slug}${normalized}`;
  };
};

export default useTeamPath;