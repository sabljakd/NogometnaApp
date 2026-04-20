import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import "../App.css";
import "./LandingPage.css";

/**
 * LandingPage — javna stranica za neulogovane posjetitelje.
 * Ovo je SEO landing page za domenu statarena.app.
 * Cilj: predstaviti aplikaciju, pokazati ključne funkcije i usmjeriti
 * posjetitelje na registraciju.
 *
 * Sadržaj je optimiziran za hrvatske pretrage tipa:
 *   - "aplikacija za nogomet"
 *   - "raspored nogometnih termina"
 *   - "podjela timova nogomet"
 *   - "rang lista igrača amaterski nogomet"
 */
const LandingPage = () => {
  // Postavi <title> i <meta description> dinamički za ovu rutu
  useEffect(() => {
    document.title =
      "StatArena — Aplikacija za raspored, statistiku i podjelu nogometnih timova";

    const setMeta = (name, content) => {
      let el = document.querySelector(`meta[name="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute("name", name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    setMeta(
      "description",
      "StatArena je besplatna web aplikacija za organizaciju rekreativnog nogometa: raspored termina, automatska podjela timova, statistika igrača, rang lista i arhiva sezona."
    );
    setMeta(
      "keywords",
      "nogomet, aplikacija za nogomet, raspored termina, podjela timova, rang lista igrača, statistika nogomet, mali nogomet, rekreativni nogomet, nogometni termini, statarena"
    );
  }, []);

  return (
    <div className="landing">
      {/* ─── TOP BAR ─────────────────────────────────────────── */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="landing-logo">
            <span className="landing-logo-mark" role="img" aria-label="Nogometna lopta">⚽</span>
            <span className="landing-logo-text">StatArena</span>
          </div>
          <nav className="landing-nav-links">
            <a href="#mogucnosti">Mogućnosti</a>
            <a href="#kako-radi">Kako radi</a>
            <a href="#za-koga">Za koga</a>
            <Link to="/login" className="landing-nav-login">
              Prijava
            </Link>
            <Link to="/register" className="btn btn-primary landing-nav-cta">
              Registriraj se
            </Link>
          </nav>
        </div>
      </header>

      {/* ─── HERO ────────────────────────────────────────────── */}
      <section className="landing-hero">
        <span className="hero-eyebrow">Besplatno · Hrvatski · Web + mobilno</span>
        <h1 className="landing-hero-title">
          Organiziraj nogometne termine kao <span className="accent">pro klub</span>.
        </h1>
        <p className="landing-hero-subtitle">
          StatArena je web aplikacija za rekreativne nogometne grupe. Zakaži
          termine, pravedno podijeli timove, prati statistiku igrača i gledaj
          kako raste rang lista tvoje ekipe — sve na jednom mjestu.
        </p>
        <div className="landing-hero-actions">
          <Link to="/register" className="btn btn-primary btn-lg">
            Kreni besplatno
          </Link>
          <a href="#mogucnosti" className="btn btn-secondary btn-lg">
            Pogledaj mogućnosti
          </a>
        </div>
        <div className="landing-hero-trust">
          <span><span role="img" aria-label="Nogomet">⚽</span> Rasporedi termine</span>
          <span><span role="img" aria-label="Mozak">🧠</span> Automatska podjela timova</span>
          <span><span role="img" aria-label="Statistika">📊</span> Statistika i rang lista</span>
          <span><span role="img" aria-label="Trofej">🏆</span> Arhiva sezona</span>
        </div>
      </section>

      {/* ─── FEATURES ────────────────────────────────────────── */}
      <section id="mogucnosti" className="landing-section">
        <div className="section-header landing-section-header">
          <h2>Sve što trebaš za organizaciju rekreativnog nogometa</h2>
          <p className="landing-section-sub">
            Prestani raditi Excele i WhatsApp ankete. StatArena pokriva cijeli
            ciklus — od prijave na termin do kraja sezone.
          </p>
        </div>

        <div className="landing-features">
          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Kalendar">📅</span>
            </div>
            <h3>Raspored termina i prijave</h3>
            <p>
              Jedan link za cijelu ekipu. Igrači se prijavljuju na termin,
              organizator vidi popis u realnom vremenu, nema više rasprava
              tko ide, a tko ne.
            </p>
          </article>

          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Vaga">⚖️</span>
            </div>
            <h3>Automatska podjela timova</h3>
            <p>
              Pametni algoritam dijeli igrače u balansirane timove prema
              njihovoj statistici i formi. Pravedno, brzo i bez svađe na
              terenu.
            </p>
          </article>

          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Statistika">📊</span>
            </div>
            <h3>Statistika igrača</h3>
            <p>
              Golovi, asistencije, pobjede, porazi, prosjek po utakmici.
              Svaki igrač ima svoj profil i grafički prikaz napretka kroz
              sezonu.
            </p>
          </article>

          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Trofej">🏆</span>
            </div>
            <h3>Rang lista (MVP)</h3>
            <p>
              Tko je MVP ove sezone? Rang lista se automatski ažurira nakon
              svake utakmice. Motivacija za trening i razlog za proslavu na
              kraju sezone.
            </p>
          </article>

          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Ekipa">👥</span>
            </div>
            <h3>Više timova na jednom računu</h3>
            <p>
              Vodite više ekipa? Jedan račun, više timova. Svaki tim ima svoj
              raspored, svoju rang listu i svoju arhivu — potpuno odvojeno.
            </p>
          </article>

          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Arhiva">🗂️</span>
            </div>
            <h3>Arhiva sezona</h3>
            <p>
              Sve prošle sezone ostaju zapisane. Pogledaj tko je bio najbolji
              strijelac 2024., koji tim je imao najbolji omjer i uspoređuj
              sezone kroz godine.
            </p>
          </article>
        </div>
      </section>

      {/* ─── HOW IT WORKS ────────────────────────────────────── */}
      <section id="kako-radi" className="landing-section landing-section-alt">
        <div className="section-header landing-section-header">
          <h2>Kako radi StatArena</h2>
          <p className="landing-section-sub">
            Od prve prijave do prve utakmice — manje od 5 minuta.
          </p>
        </div>

        <div className="landing-steps">
          <div className="landing-step">
            <div className="landing-step-num">1</div>
            <h3>Registriraj se</h3>
            <p>
              Brza registracija e-mailom. Bez kartica, bez trial perioda —
              aplikacija je besplatna za tvoju ekipu.
            </p>
          </div>
          <div className="landing-step">
            <div className="landing-step-num">2</div>
            <h3>Kreiraj tim</h3>
            <p>
              Otvori svoj tim, dodaj igrače i pošalji im link za prijavu.
              Svaki tim dobiva svoju URL adresu.
            </p>
          </div>
          <div className="landing-step">
            <div className="landing-step-num">3</div>
            <h3>Zakaži termin</h3>
            <p>
              Datum, sat, lokacija — i ekipa se prijavljuje. Kad je popis
              gotov, algoritam ti slaže balansirane timove.
            </p>
          </div>
          <div className="landing-step">
            <div className="landing-step-num">4</div>
            <h3>Prati statistiku</h3>
            <p>
              Unesi rezultat i golove, aplikacija automatski ažurira
              statistiku svakog igrača i rang listu tima.
            </p>
          </div>
        </div>
      </section>

      {/* ─── FOR WHOM ────────────────────────────────────────── */}
      <section id="za-koga" className="landing-section">
        <div className="section-header landing-section-header">
          <h2>Za koga je StatArena?</h2>
        </div>
        <div className="landing-audience">
          <div className="landing-audience-card">
            <h3><span role="img" aria-label="Zgrada firme">🏢</span> Firma koja igra nogomet srijedom</h3>
            <p>
              Umjesto kaosa u grupnom chatu, jedan link za prijavu i jasni
              timovi. Nema više "ko ide" i "ko ne ide" 5 minuta prije termina.
            </p>
          </div>
          <div className="landing-audience-card">
            <h3><span role="img" aria-label="Ekipa prijatelja">👥</span> Ekipa prijatelja koja igra malu školu</h3>
            <p>
              Cijela sezona zapisana. Tko je MVP? Tko je najveći "bek"?
              Statistika ne laže — i savršen je izvor za natezanja uz pivu.
            </p>
          </div>
          <div className="landing-audience-card">
            <h3><span role="img" aria-label="Nogomet">⚽</span> Amaterski klubovi i rekreativne lige</h3>
            <p>
              Organiziraš malonogometni turnir ili ligu? Vodi više timova,
              prati rezultate i rang listu — sve iz jednog sučelja.
            </p>
          </div>
        </div>
      </section>

      {/* ─── CTA ─────────────────────────────────────────────── */}
      <section className="landing-cta">
        <h2>Spreman da digneš svoj termin na novi nivo?</h2>
        <p>
          Registracija traje manje od minute. Dodaj prvi tim i pozovi ekipu
          — ostalo rješava StatArena.
        </p>
        <div className="landing-cta-actions">
          <Link to="/register" className="btn btn-primary btn-lg">
            Registriraj se besplatno
          </Link>
          <Link to="/login" className="btn btn-secondary btn-lg">
            Već imam račun
          </Link>
        </div>
      </section>

      {/* ─── FOOTER ──────────────────────────────────────────── */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <span className="landing-logo-mark" role="img" aria-label="Nogometna lopta">⚽</span>
            <span className="landing-logo-text">StatArena</span>
            <span className="landing-footer-tag">
              Aplikacija za rekreativni nogomet
            </span>
          </div>
          <div className="landing-footer-links">
            <a href="#mogucnosti">Mogućnosti</a>
            <a href="#kako-radi">Kako radi</a>
            <Link to="/login">Prijava</Link>
            <Link to="/register">Registracija</Link>
          </div>
          <div className="landing-footer-copy">
            © {new Date().getFullYear()} StatArena · statarena.app
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
