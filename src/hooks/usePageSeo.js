import { useSeo } from './useSeo';
import { pageSeo } from '../seo/pages';
import { useTranslation } from '../contexts/LanguageContext';

// SEO javne stranice iz popisa u src/seo/pages.js, na jeziku koji se prikazuje.
export const usePageSeo = (path, extra) => {
  const { language } = useTranslation();
  useSeo({ ...pageSeo(path, language), ...extra });
};

export default usePageSeo;
