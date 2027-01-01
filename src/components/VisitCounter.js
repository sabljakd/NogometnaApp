import React, { useEffect, useState } from 'react';
import { useTranslation } from '../contexts/LanguageContext';
import { countVisit } from '../utils/visits';
import './VisitCounter.css';

// Brojač posjeta u kutu, kao na starim blogovima.
const VisitCounter = () => {
  const { language } = useTranslation();
  const [visits, setVisits] = useState(null);

  useEffect(() => {
    let active = true;
    countVisit().then((value) => { if (active) setVisits(value); });
    return () => { active = false; };
  }, []);

  if (visits === null) return null;
  const label = language === 'en' ? 'Visits' : 'Posjeti';
  return (
    <div className="visit-counter" role="img" aria-label={`${label}: ${visits}`}>
      <span>{label}</span>
      {String(visits).padStart(6, '0').split('').map((digit, i) => <b key={i}>{digit}</b>)}
    </div>
  );
};

export default VisitCounter;
