import React from 'react';
import { Link } from 'react-router-dom';
import FaqItem from './FaqItem';
import VisitCounter from './VisitCounter';

// Tekst ispod alata: upute, primjeri, pitanja, poziv i podnožje.
const ToolSections = ({ text, children }) => (
  <>
    <section className="landing-section">
      <div className="section-header landing-section-header"><h2>{text.howTitle}</h2></div>
      <ol className="tg-steps">
        {text.steps.map(([title, body], i) => (
          <li key={title} className="landing-step">
            <div className="landing-step-num" aria-hidden="true">{i + 1}</div>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>

    <section className="landing-section tg-text">
      <h2>{text.aboutTitle}</h2>
      {text.about.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <p>
        {text.related.map((part) => (
          typeof part === 'string' ? part : <Link key={part[0]} to={part[0]}>{part[1]}</Link>
        ))}
      </p>
    </section>

    {children}

    <section id="faq" className="landing-section">
      <div className="section-header landing-section-header"><h2>{text.faqTitle}</h2></div>
      <div className="faq-list">
        {text.faqs.map(([question, answer]) => (
          <FaqItem key={question} question={question}><p>{answer}</p></FaqItem>
        ))}
      </div>
    </section>

    <section className="landing-cta">
      <h2>{text.ctaTitle}</h2>
      <p>{text.ctaText}</p>
      <div className="landing-cta-actions">
        <Link to="/register" className="btn btn-primary btn-lg">{text.cta}</Link>
        <Link to="/" className="btn btn-secondary btn-lg">{text.more}</Link>
      </div>
    </section>

    <footer className="landing-footer">
      <div className="landing-footer-inner">
        <div className="landing-footer-brand">
          <span className="landing-logo-mark" role="img" aria-label={text.ball}>⚽</span>
          <span className="landing-logo-text">StatArena</span>
          <span className="landing-footer-tag">{text.footerTag}</span>
        </div>
        <div className="landing-footer-links">
          {text.footer.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
        </div>
        <div className="landing-footer-copy">© {new Date().getFullYear()} StatArena · statarena.app<VisitCounter /></div>
      </div>
    </footer>
  </>
);

export default ToolSections;
