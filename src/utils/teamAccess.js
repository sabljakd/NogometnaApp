// Javan tim bez lozinke. Samo se takvi pamte u pregledniku.
export const isOpenTeam = (team) =>
  Boolean(team) && !team.passwordEnabled && (team.visibility || 'public') !== 'private';

// Koji tim stoji iza adrese, kad to već znamo s popisa timova.
const ids = new Map();
export const rememberTeamIds = (teams) => teams.forEach((team) => team.slug && ids.set(team.slug, team.id));
export const teamIdHint = (slug) => ids.get(slug) || null;
