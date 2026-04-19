// ============================================================
// TeamScope — wrapper za rute ispod /t/:slug.
// Ako je tim zaključan lozinkom i nije otključan na ovom browseru,
// renderira UnlockTeam.
// Ako ne postoji, renderira TeamNotFound.
// ============================================================

import React from 'react';
import { useTeam } from '../contexts/TeamContext';
import TeamNotFound from './TeamNotFound';
import UnlockTeam from './UnlockTeam';

const TeamScope = ({ children }) => {
  const { loading, error, teamId, teamData, locked, slug, slugMeta } = useTeam();

  if (loading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  if (error || !teamId) {
    return <TeamNotFound />;
  }

  const isUnlocked = localStorage.getItem(`team-unlocked:${slug}`) === 'true';

  if (locked && !isUnlocked) {
    return (
      <UnlockTeam
        slug={slug}
        teamName={teamData?.name || slugMeta?.teamName}
        passwordHash={teamData?.passwordHash}
        onUnlocked={() => window.location.reload()}
      />
    );
  }

  return <>{children}</>;
};

export default TeamScope;