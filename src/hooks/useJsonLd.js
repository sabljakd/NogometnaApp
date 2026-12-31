import { useEffect } from 'react';
import { collectJsonLd } from './useSeo';
import { useTranslation } from '../contexts/LanguageContext';

export const useJsonLd = (id, data) => {
  // Podaci su na hrvatskom, pa se na engleskim stranicama izostavljaju.
  const { language } = useTranslation();
  if (language === 'hr') collectJsonLd(data);
  const serialized = data && language === 'hr' ? JSON.stringify(data) : null;

  useEffect(() => {
    if (!id || !serialized) return undefined;

    const selector = `script[type="application/ld+json"][data-jsonld-id="${id}"]`;
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement('script');
      el.setAttribute('type', 'application/ld+json');
      el.setAttribute('data-jsonld-id', id);
      document.head.appendChild(el);
    }
    el.textContent = serialized;

    return () => {
      const existing = document.head.querySelector(selector);
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    };
  }, [id, serialized]);
};

export default useJsonLd;
