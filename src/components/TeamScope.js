// ============================================================
// TeamScope — wrapper za rute ispod /t/:slug. Ako team ne postoji,
// renderira TeamNotFound. Ako učitavanje traje, loading screen.
// Inače renderira djecu (komponente koje koriste useTeam).
// ============================================================

import React from 'react';
import { useTeam } from '../contexts/TeamContext';
import TeamNotFound from './TeamNotFound';

const TeamScope = ({ children }) => {
  const { loading, error, teamId } = useTeam();

  if (loading) {
    return <div className="loading-screen">Učitavanje tima…</div>;
  }

  if (error || !teamId) {
    return <TeamNotFound />;
  }

  return <>{children}</>;
};

export default TeamScope;
