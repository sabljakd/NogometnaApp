import React from 'react';
import { Link } from 'react-router-dom';
import '../App.css';
import './LandingPage.css';
import { useSeo } from '../hooks/useSeo';
import NavDropdown from './NavDropdown';
import FaqItem from './FaqItem';

const TOOLS_MENU = [
  {
    to: '/generator-timova',
    label: 'Generator timova',
    icon: '🎲',
    description: 'Nasumična podjela igrača u timove - bez registracije.',
  },
  {
    to: '/raspored-turnira',
    label: 'Raspored turnira',
    icon: '📅',
    description: 'Generator rasporeda svi protiv svih i kup sustav.',
  },
  {
    to: '/semafor-online',
    label: 'Online semafor',
    icon: '⏱️',
    description: 'Digitalni semafor s timerom, rezultatom i kartonima.',
  },
];

const GAMES_MENU = [
  {
    to: '/penalty-shootout',
    label: 'Penalty shootout',
    icon: '11',
    description: 'Simulator jedanaesteraca - pucaj i brani protiv kompjutera.',
  },
  {
    to: '/koji-si-igrac',
    label: 'Koji si tip igrača?',
    icon: '⚽',
    description: 'Quiz - otkrij kojeg poznatog nogometaša najviše podsjećaš.',
  },
  {
    to: '/nogomandala',
    label: 'Nogomandala',
    icon: '🎯',
    description: 'Pogodi tajnog nogometaša u 8 pokušaja - novi puzzle svaki dan.',
  },
];

const LandingPage = () => {
  useSeo({
    title: 'StatArena - Rekreativni nogomet, raspored i statistika',
    description:
      'Besplatna aplikacija za rekreativni nogomet. Organiziraj raspored termina, podijeli timove automatski, prati statistiku igrača i MVP rang listu.',
    canonical: 'https://statarena.app/',
    robots: 'index, follow, max-image-preview:large',
    ogUrl: 'https://statarena.app/',
  });

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="landing-logo">
            <span className="landing-logo-mark" role="img" aria-label="Nogometna lopta">⚽</span>
            <span className="landing-logo-text">StatArena</span>
          </div>
          <nav className="landing-nav-links">
            <a href="#mogucnosti">Mogućnosti</a>
            <a href="#kako-radi">Kako radi</a>
            <NavDropdown label="Alati" items={TOOLS_MENU} />
            <NavDropdown label="Igre" items={GAMES_MENU} />
            <Link to="/login" className="landing-nav-login">
              Prijava
            </Link>
            <Link to="/register" className="btn btn-primary landing-nav-cta">
              Registriraj se
            </Link>
          </nav>
        </div>
      </header>

      <section className="landing-hero">
        <span className="hero-eyebrow">Besplatno · Bez instalacije</span>
        <h1 className="landing-hero-title">
          Raspored, timovi i statistika na <span className="accent">jednom mjestu</span>
        </h1>
        <p className="landing-hero-subtitle">
          StatArena je besplatna web aplikacija za rekreativni nogomet, futsal i
          firmaške ekipe. Manje dogovaranja u grupnom chatu — više igre.
        </p>
        <div className="landing-hero-actions">
          <Link to="/register" className="btn btn-primary landing-hero-cta-main">
            Registriraj se besplatno
          </Link>
          <Link to="/directory" className="landing-hero-cta-ghost">
            Pogledaj timove →
          </Link>
        </div>
        <p className="landing-hero-note">
          Igrači se ne moraju registrirati — samo organizator otvara tim.
        </p>
        <div className="landing-hero-trust">
          <span>Raspored termina</span>
          <span aria-hidden="true">·</span>
          <span>Automatska podjela timova</span>
          <span aria-hidden="true">·</span>
          <span>MVP rang lista</span>
        </div>
      </section>

      <section id="mogucnosti" className="landing-section">
        <div className="section-header landing-section-header">
          <h2>Organiziraj nogometni termin bez Excela i grupnog chata</h2>
          <p className="landing-section-sub">
            Vodi termine, podijeli ekipe, upiši rezultate i prati statistiku igrača kroz sezonu.
            StatArena je napravljena za mali nogomet, futsal i rekreativne ekipe koje žele manje dogovaranja, a više igre.
          </p>
        </div>

        <div className="landing-features">
          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Kalendar">📅</span>
            </div>
            <h3>Raspored termina</h3>
            <p>
              Jedan link za cijelu ekipu. Organizator objavi termine,
              igrači vide kada se igra, a sve ostaje na jednom mjestu
              bez traženja poruka po chatu.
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
              raspored, svoju rang listu i svoju arhivu - potpuno odvojeno.
            </p>
          </article>

          <article className="landing-feature">
            <div className="landing-feature-icon">
              <span role="img" aria-label="Arhiva">🗂️</span>
            </div>
            <h3>Arhiva sezona</h3>
            <p>
              Sve prošle sezone ostaju zapisane. Pogledaj tko je bio najbolji
              strijelac i uspoređuj sezone kroz godine.
            </p>
          </article>
        </div>
      </section>

      <section id="kako-radi" className="landing-section landing-section-alt">
        <div className="section-header landing-section-header">
          <h2>Kako radi StatArena</h2>
          <p className="landing-section-sub">
            Od prve prijave do prve utakmice - manje od 5 minuta.
          </p>
        </div>

        <div className="landing-steps">
          <div className="landing-step">
            <div className="landing-step-num">1</div>
            <h3>Registriraj se</h3>
            <p>Brza registracija e-mailom. Aplikacija je besplatna za tvoju ekipu.</p>
          </div>
          <div className="landing-step">
            <div className="landing-step-num">2</div>
            <h3>Kreiraj tim</h3>
            <p>Otvori svoj tim, dodaj igrače i pošalji im link za prijavu.</p>
          </div>
          <div className="landing-step">
            <div className="landing-step-num">3</div>
            <h3>Zakaži termin</h3>
            <p>Datum, sat, lokacija - i ekipa se prijavljuje, a algoritam slaže timove.</p>
          </div>
          <div className="landing-step">
            <div className="landing-step-num">4</div>
            <h3>Prati statistiku</h3>
            <p>Unesi rezultat i aplikacija automatski ažurira statistiku i rang listu.</p>
          </div>
        </div>
      </section>

      <section id="za-koga" className="landing-section">
        <div className="section-header landing-section-header">
          <h2>Za koga je StatArena?</h2>
        </div>
        <div className="landing-audience">
          <div className="landing-audience-card">
            <h3><span role="img" aria-label="Zgrada firme">🏢</span> Firma koja igra nogomet srijedom</h3>
            <p>Umjesto kaosa u grupnom chatu, jedan link za prijavu i jasni timovi.</p>
          </div>
          <div className="landing-audience-card">
            <h3><span role="img" aria-label="Ekipa prijatelja">👥</span> Ekipa prijatelja</h3>
            <p>Cijela sezona zapisana. Tko je MVP? Tko ima najviše golova? Statistika ne laže.</p>
          </div>
          <div className="landing-audience-card">
            <h3><span role="img" aria-label="Nogomet">⚽</span> Amaterski klubovi i rekreativne lige</h3>
            <p>Vodi više timova, prati rezultate i rang listu - sve iz jednog sučelja.</p>
          </div>
        </div>
      </section>

      <section id="faq" className="landing-section landing-section-alt">
        <div className="section-header landing-section-header">
          <h2>Često postavljena pitanja o aplikaciji StatArena</h2>
          <p className="landing-section-sub">
            Sve što trebaš znati prije nego što kreneš organizirati rekreativni
            nogomet s tvojom ekipom na jedan moderan i jednostavan način.
          </p>
        </div>

        <div className="faq-list">
          <FaqItem question="Što je StatArena?">
            <p>
              StatArena je besplatna web aplikacija dizajnirana specifično za
              rekreativni nogomet - mali nogomet, futsal, firmaške lige i
              prijateljske termine. Pokriva cijeli ciklus organizacije: od
              kreiranja rasporeda termina, preko automatske podjele timova
              prema statistici igrača, pa sve do detaljne MVP rang liste i
              arhive prošlih sezona. Aplikacija radi u pregledniku, bez
              instalacije.
            </p>
          </FaqItem>

          <FaqItem question="Je li aplikacija stvarno besplatna?">
            <p>
              Da, StatArena je u potpunosti besplatna za rekreativni nogomet.
              Nema skrivenih troškova, nema pretplate, nema premium razine.
              Organizator otvara tim, dodaje igrače, zakazuje termine i prati
              statistiku bez ikakvih ograničenja. Naš cilj je da što više
              ekipa lakše organizira svoje nogometne termine i da zadrži svu
              svoju povijest na jednom mjestu.
            </p>
          </FaqItem>

          <FaqItem question="Kako funkcionira automatska podjela timova?">
            <p>
              Algoritam za podjelu timova uzima u obzir statistiku svakog
              igrača iz prethodnih utakmica - golove, asistencije, pobjede i
              prosječnu ocjenu - te formira dva ili više balansiranih timova.
              Cilj je da svaka strana ima približno jednaku ukupnu jačinu, a
              samim tim i pravedniju utakmicu bez dugih rasprava prije
              prvog sudačkog zvižduka.
            </p>
          </FaqItem>

          <FaqItem question="Kakvu statistiku pratim za svakog igrača?">
            <p>
              Za svakog igrača StatArena prati broj odigranih utakmica,
              postignute golove, asistencije, pobjede, poraze, omjer
              pobjeda, prosjek golova po utakmici i ukupnu MVP ocjenu. Svi
              podaci prikazuju se u pregledu profila igrača, a rang lista
              MVP-a automatski se ažurira nakon što organizator unese
              rezultat odigranog termina.
            </p>
          </FaqItem>

          <FaqItem question="Mogu li voditi više nogometnih ekipa odjednom?">
            <p>
              Apsolutno. Jedan StatArena račun može imati više timova - idealno
              za organizatore firmaških liga, trenere koji vode amaterske
              klubove ili rekreativce koji igraju u više grupa kroz tjedan.
              Svaki tim ima svoj vlastiti raspored, svoju rang listu i svoju
              arhivu sezona, potpuno odvojeno od ostalih timova na računu.
            </p>
          </FaqItem>

          <FaqItem question="Radi li aplikacija na mobitelu?">
            <p>
              StatArena je u potpunosti prilagođena mobilnim uređajima i radi
              u svakom modernom pregledniku na Android i iOS telefonima.
              Možeš je dodati na početni zaslon kao prečac i koristiti kao
              standardnu aplikaciju - igrači se prijavljuju na termin jednim
              klikom, a organizator vidi popis u realnom vremenu dok je na
              putu prema terenu.
            </p>
          </FaqItem>
        </div>
      </section>

      <section className="landing-cta">
        <h2>Spreman da digneš svoj termin na novi nivo?</h2>
        <p>
          Registracija traje manje od minute. Dodaj prvi tim i pozovi ekipu -
          ostalo rješava StatArena.
        </p>
        <div className="landing-cta-actions">
          <Link to="/register" className="btn btn-primary btn-lg">
            Registriraj se
          </Link>
          <Link to="/login" className="btn btn-secondary btn-lg">
            Već imam račun
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-brand">
            <div className="landing-footer-brand-row">
              <span className="landing-logo-mark" role="img" aria-label="Nogometna lopta">⚽</span>
              <span className="landing-logo-text">StatArena</span>
            </div>
            <p className="landing-footer-tag">
              Aplikacija za rekreativni nogomet — raspored, timovi i statistika.
            </p>
          </div>

          <div className="landing-footer-links">
            <h4>Aplikacija</h4>
            <a href="#mogucnosti">Mogućnosti</a>
            <a href="#kako-radi">Kako radi</a>
            <a href="#faq">Česta pitanja</a>
          </div>

          <div className="landing-footer-links">
            <h4>Alati i igre</h4>
            <Link to="/generator-timova">Generator timova</Link>
            <Link to="/raspored-turnira">Raspored turnira</Link>
            <Link to="/semafor-online">Online semafor</Link>
            <Link to="/koji-si-igrac">Koji si tip igrača</Link>
            <Link to="/nogomandala">Nogomandala</Link>
          </div>

          <div className="landing-footer-links">
            <h4>Račun</h4>
            <Link to="/login">Prijava</Link>
            <Link to="/register">Registracija</Link>
          </div>

          <div className="landing-footer-links">
            <h4>Pravno</h4>
            <Link to="/pravila-privatnosti">Pravila privatnosti</Link>
            <Link to="/uvjeti-koristenja">Uvjeti korištenja</Link>
            <Link to="/brisanje-racuna">Brisanje računa</Link>
          </div>

          <div className="landing-footer-bottom">
            <span className="landing-footer-copy">
              © {new Date().getFullYear()} StatArena · statarena.app
            </span>
            <span className="landing-footer-ext">
              <a
                href="https://hr.wikipedia.org/wiki/Nogomet"
                target="_blank"
                rel="noopener noreferrer"
              >
                Nogomet (Wikipedia)
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://hns-cff.hr/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hrvatski nogometni savez
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
