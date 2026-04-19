// ============================================================
// OwnerOnly — route/children guard koji propušta samo team-ownere.
//
// Čeka da se TeamContext učita (loading), zatim:
//   - ako je user owner tima (useIsTeamOwner) → prikazuje children
//   - inače → Redirect na redirectTo (default: team home /t/:slug)
//
// Primjer korištenja u ruti:
//   <Route path="/t/:slug/schedule" component={() => (
//     <TeamScope>
//       <OwnerOnly user={user}><Schedule user={user} /></OwnerOnly>
//     </TeamScope>
//   )} />
// ============================================================

import React from 'react';
import { Redirect } from 'react-router-dom';
import { useTeam } from '../contexts/TeamContext';
import { useIsTeamOwner } from '../hooks/useIsTeamOwner';

const OwnerOnly = ({ user, redirectTo, children }) => {
  const { loading, slug } = useTeam();
  const isOwner = useIsTeamOwner(user);

  if (loading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  if (!isOwner) {
    const fallback = redirectTo || (slug ? `/t/${slug}` : '/directory');
    return <Redirect to={fallback} />;
  }

  return <>{children}</>;
};

export default OwnerOnly;
