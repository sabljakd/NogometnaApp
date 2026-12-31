import { useSeo } from './useSeo';
import { useTeam } from '../contexts/TeamContext';
import { SITE_URL } from '../seo/pages';

// Naslov i opis stranica tima. Privatni timovi i stranice igrača (imena
// privatnih osoba) ne idu u tražilice.
export const useTeamSeo = ({ path = '', title, description, noindex = false }) => {
  const { slug, teamData } = useTeam();
  const name = teamData?.name || 'StatArena';
  const url = `${SITE_URL}/t/${slug}${path}`;
  const hidden = noindex || teamData?.visibility === 'private';

  useSeo({
    title: `${title ? `${title} - ` : ''}${name} | StatArena`,
    description: (!path && teamData?.description) || description,
    canonical: url,
    ogUrl: hidden ? undefined : url,
    robots: hidden ? 'noindex, follow' : 'index, follow, max-image-preview:large',
  });
};

export default useTeamSeo;
