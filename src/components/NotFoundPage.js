import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../hooks/useSeo';
import '../App.css';
import './NotFoundPage.css';

const NotFoundPage = ({ loggedIn = false }) => {
  useSeo({
    title: 'Stranica nije pronađena | StatArena',
    description:
      'Ova StatArena stranica ne postoji ili je premještena. Vrati se na početnu, direktorij timova ili besplatne nogometne alate.',
    canonical: 'https://statarena.app/404',
    robots: 'noindex, follow',
    ogUrl: 'https://statarena.app/404',
  });

  return (
    <main className="not-found-page">
      <section className="not-found-hero">
        <span className="not-found-code">404</span>
        <h1>Stranica nije pronađena</h1>
        <p>
          Link koji si otvorio ne postoji, promijenjen je ili više nije dostupan.
          Možda je tim obrisan, ruta krivo upisana ili je stari link ostao negdje u chatu.
        </p>
        <div className="not-found-actions">
          <Link to={loggedIn ? '/' : '/'} className="btn btn-primary btn-lg">
            Na početnu
          </Link>
          <Link to="/directory" className="btn btn-secondary btn-lg">
            Pogledaj timove
          </Link>
          <Link to="/generator-timova" className="btn btn-secondary btn-lg">
            Generator timova
          </Link>
        </div>
      </section>

      <section className="not-found-links" aria-label="Korisni linkovi">
        <Link to="/raspored-turnira">Raspored turnira</Link>
        <Link to="/semafor-online">Online semafor</Link>
        {!loggedIn && <Link to="/login">Prijava</Link>}
      </section>
    </main>
  );
};

export default NotFoundPage;
