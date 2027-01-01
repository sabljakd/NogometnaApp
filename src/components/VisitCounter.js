import React, { useEffect, useState } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { countVisit } from '../utils/visits';
import './VisitCounter.css';

// 1 posjet, 2 posjeta, 21 posjet
const words = (visits, language) => {
  if (language === 'en') return visits === 1 ? 'visit' : 'visits';
  return visits % 10 === 1 && visits % 100 !== 11 ? 'posjet' : 'posjeta';
};

// 1.237 na hrvatskom, 1,237 na engleskom
const grouped = (visits, language) =>
  String(visits).replace(/\B(?=(\d{3})+$)/g, language === 'en' ? ',' : '.');

// Ukupan broj posjeta, u podnožju uz ime stranice.
const VisitCounter = () => {
  const { language } = useTranslation();
  const [visits, setVisits] = useState(null);

  useEffect(() => {
    let active = true;
    countVisit().then((value) => { if (active) setVisits(value); });
    return () => { active = false; };
  }, []);

  if (visits === null) return null;
  return (
    <span className="visit-counter">
      {' · '}<b>{grouped(visits, language)}</b> {words(visits, language)}
    </span>
  );
};

export default VisitCounter;
