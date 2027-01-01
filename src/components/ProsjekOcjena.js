import React, { useEffect, useState } from 'react';
import '../App.css';
import './LandingPage.css';
import './GeneratorTimova.css';
import './ProsjekOcjena.css';
import { usePageSeo } from '../hooks/usePageSeo';
import { useJsonLd } from '../hooks/useJsonLd';
import { useTranslation } from '../contexts/LanguageContext';
import {
  GRADES, MODES, average, closest, initialGrades, neededFor, raiseFor, restoreGrades, success, weighted,
} from '../utils/grades';
import PublicPageNav from './PublicPageNav';
import ToolSections from './ToolSections';
import TEXT from './ocjeneText';

const STORAGE_KEY = 'statarena-ocjene';

const SOFTWARE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Prosjek ocjena',
  url: 'https://statarena.app/prosjek-ocjena',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  inLanguage: 'hr',
  description: 'Besplatni kalkulator prosjeka ocjena: jedan predmet, opći uspjeh i težinski prosjek na fakultetu.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
};

const BREADCRUMB_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'StatArena', item: 'https://statarena.app/' },
    { '@type': 'ListItem', position: 2, name: 'Prosjek ocjena', item: 'https://statarena.app/prosjek-ocjena' },
  ],
};

const load = () => {
  try {
    return restoreGrades(window.localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    return initialGrades;
  }
};

// ECTS može imati decimalu (4,5), pa se pamti i nedovršeni upis.
const EctsField = ({ label, value, onChange }) => {
  const [draft, setDraft] = useState(null);
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={label}
      placeholder="0"
      value={draft === null ? (value || '').toString().replace('.', ',') : draft}
      onChange={(e) => {
        const typed = e.target.value.replace(/[^\d.,]/g, '').slice(0, 4);
        setDraft(typed);
        const ects = Number(typed.replace(',', '.'));
        onChange(ects > 0 && ects <= 60 ? ects : 0);
      }}
      onBlur={() => setDraft(null)}
    />
  );
};

const ProsjekOcjena = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/prosjek-ocjena');
  useJsonLd('ocjene-software', SOFTWARE_JSONLD);
  useJsonLd('ocjene-breadcrumb', BREADCRUMB_JSONLD);

  const [state, setState] = useState(load);
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Bez pohrane kalkulator radi, samo ne pamti ocjene.
    }
  }, [state]);

  const { mode, courses } = state;
  const update = (changes) => setState((current) => ({ ...current, ...changes }));
  const show = (value) => {
    const fixed = value.toFixed(2);
    return language === 'en' ? fixed : fixed.replace('.', ',');
  };
  const setCourse = (index, changes) => update({ courses: courses.map((course, i) => (i === index ? { ...course, ...changes } : course)) });

  const grades = mode === 'college' ? [] : state[mode];
  const value = average(grades);
  const rounded = value === null ? null : closest(value);
  const overall = mode === 'year' ? success(grades) : null;
  const college = mode === 'college' ? weighted(courses) : null;

  const need = (target) => {
    const options = [5, 4, 3]
      .filter((grade) => grade > target - 0.5 && grade >= target)
      .map((grade) => [neededFor(grades, grade, target), grade])
      .filter(([n]) => n !== null)
      .slice(0, 2)
      .map(([n, grade]) => text.need(n, grade));
    return options.length ? options.join(` ${text.or} `) : text.tooMany;
  };

  return (
    <div className="landing lp lp-tool" data-i18n-ready="">
      <PublicPageNav />

      <section className="landing-hero gt-hero">
        <h1 className="landing-hero-title">{text.title}</h1>
        <p className="landing-hero-subtitle">{text.lead}</p>
      </section>

      <section className="gt-tool-section">
        <div className="po-modes" role="group" aria-label={text.modesLabel}>
          {MODES.map((item) => (
            <button key={item} type="button" aria-pressed={mode === item} onClick={() => update({ mode: item })}>{text.modes[item]}</button>
          ))}
        </div>

        <div className="po-grid">
          <div className="po-paper">
            {mode !== 'college' ? (
              <>
                <h2>{text.add[mode]}</h2>
                <div className="po-keys">
                  {GRADES.map((grade) => (
                    <button key={grade} type="button" aria-label={text.addGrade(grade)} disabled={grades.length >= 60} onClick={() => update({ [mode]: [...grades, grade] })}>{grade}</button>
                  ))}
                </div>
                {grades.length === 0 ? <p>{text.empty}</p> : (
                  <>
                    <div className="po-list">
                      {grades.map((grade, i) => (
                        <button key={i} type="button" aria-label={text.removeGrade(grade)} onClick={() => update({ [mode]: grades.filter((_, j) => j !== i) })}>{grade}</button>
                      ))}
                    </div>
                    <p>{text.removeHint}</p>
                    <button type="button" className="gt-link-btn" onClick={() => update({ [mode]: [] })}>{text.clear}</button>
                  </>
                )}
              </>
            ) : (
              <>
                <div className="po-course is-head" aria-hidden="true"><span>{text.course}</span><span>{text.ects}</span><span>{text.grade}</span></div>
                {courses.map((course, i) => (
                  <div key={i} className="po-course">
                    <input type="text" value={course.name} maxLength={60} placeholder={text.coursePlaceholder(i + 1)} aria-label={`${text.course} ${i + 1}`} onChange={(e) => setCourse(i, { name: e.target.value })} />
                    <EctsField label={text.ects} value={course.ects} onChange={(ects) => setCourse(i, { ects })} />
                    <select value={course.grade} aria-label={text.grade} onChange={(e) => setCourse(i, { grade: Number(e.target.value) })}>
                      <option value={0}>-</option>
                      {[2, 3, 4, 5].map((grade) => <option key={grade} value={grade}>{grade}</option>)}
                    </select>
                    <button type="button" aria-label={text.removeCourse(i + 1)} disabled={courses.length === 1} onClick={() => update({ courses: courses.filter((_, j) => j !== i) })}>✕</button>
                  </div>
                ))}
                <div className="po-course-actions">
                  <button type="button" className="btn btn-primary" disabled={courses.length >= 80} onClick={() => update({ courses: [...courses, { name: '', ects: 0, grade: 0 }] })}>{text.addCourse}</button>
                  <button type="button" className="gt-link-btn" onClick={() => update({ courses: initialGrades.courses })}>{text.clear}</button>
                </div>
              </>
            )}
          </div>

          <div className="po-side">
            <div className="po-result" role="status">
              <span>{mode === 'college' ? text.weighted : text.average}</span>
              {mode === 'college' ? (
                <>
                  <strong>{college ? show(college.weighted) : '-'}</strong>
                  <p>{college ? <>{text.ectsTotal(college.ects.toString().replace('.', language === 'en' ? '.' : ','))}<br />{text.plain(show(college.plain))}</> : text.collegeEmpty}</p>
                </>
              ) : (
                <>
                  <strong>{value === null ? '-' : show(value)}</strong>
                  <p>
                    {value === null && text.empty}
                    {value !== null && mode === 'subject' && <>{text.closest(`${rounded} (${text.words[rounded]})`)}<br />{text.grades(grades.length)}</>}
                    {value !== null && mode === 'year' && (overall ? <b>{text.words[overall]}</b> : text.negative)}
                  </p>
                </>
              )}
            </div>

            {mode === 'subject' && value !== null && (
              <div className="po-paper">
                <h2>{text.needTitle}</h2>
                {rounded === 5 ? <p>{text.top}</p> : (
                  <ul className="po-need">
                    {[2, 3, 4, 5].filter((target) => target > rounded).map((target) => (
                      <li key={target}><b>{text.needFor(target)}</b><span>{need(target)}</span></li>
                    ))}
                  </ul>
                )}
                <h3>{text.nextTitle}</h3>
                <dl className="po-next">
                  {GRADES.map((grade) => <div key={grade}><dt>{grade}</dt><dd>{show(average([...grades, grade]))}</dd></div>)}
                </dl>
              </div>
            )}
            {overall !== null && (
              <div className="po-paper">
                <h2>{text.needTitle}</h2>
                <p>{overall === 5 ? text.topYear : text.raise(raiseFor(grades, overall + 1), text.words[overall + 1])}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <ToolSections text={text} />
    </div>
  );
};

export default ProsjekOcjena;
