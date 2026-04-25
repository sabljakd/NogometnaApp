import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../hooks/useSeo';
import '../App.css';

const CONTACT_EMAIL = 'privacy@statarena.app';

const LegalShell = ({ title, description, children }) => {
  useSeo({
    title: `${title} | StatArena`,
    description,
    canonical: `https://statarena.app${window.location.pathname}`,
    robots: 'index, follow',
    ogUrl: `https://statarena.app${window.location.pathname}`,
  });

  return (
    <main className="legal-page">
      <div className="legal-header">
        <Link to="/" className="legal-back">StatArena</Link>
        <span className="section-badge">Pravno</span>
      </div>
      <section className="legal-hero">
        <h1>{title}</h1>
        <p>{description}</p>
      </section>
      <div className="legal-content">{children}</div>
    </main>
  );
};

export const PrivacyPolicy = () => (
  <LegalShell
    title="Pravila privatnosti"
    description="Kako StatArena prikuplja, koristi i cuva podatke korisnika i timova."
  >
    <section>
      <h2>Podaci koje spremamo</h2>
      <p>
        Kada otvoris racun, spremamo osnovne podatke potrebne za rad aplikacije:
        email adresu, korisnicki identifikator, ime ili prikazno ime i vrijeme
        kreiranja ili azuriranja profila. Kada kreiras ili koristis tim, spremamo
        podatke o timu, igracima, clanovima, rasporedu, utakmicama i statistikama.
      </p>
    </section>

    <section>
      <h2>Zasto ih koristimo</h2>
      <p>
        Podatke koristimo za prijavu, verifikaciju racuna, prikaz tvojih timova,
        povezivanje pozvanih igraca s njihovim racunom, vodenje statistike i
        osnovnu administraciju aplikacije. Ne prodajemo korisnicke podatke.
      </p>
    </section>

    <section>
      <h2>Tko moze vidjeti podatke</h2>
      <p>
        Javni timovi i njihove statistike mogu biti vidljivi posjetiteljima koji
        imaju link ili pregledavaju direktorij. Podaci privatnih i zakljucanih
        timova trebaju se koristiti samo u skladu s postavkama pristupa tima.
        Vlasnik tima vidi i upravlja podacima clanova svojeg tima.
      </p>
    </section>

    <section>
      <h2>Servisi koje koristimo</h2>
      <p>
        StatArena koristi Firebase za autentikaciju, bazu podataka i hosting
        aplikacijskih podataka. Ako se u buducnosti ukljuci analitika ili drugi
        servis, ova pravila ce se azurirati prije ili u trenutku ukljucivanja.
      </p>
    </section>

    <section>
      <h2>Brisanje i kontakt</h2>
      <p>
        Mozes zatraziti izvoz, ispravak ili brisanje svojih podataka. Za zahtjev
        posalji email na <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        {' '}s email adrese povezane s racunom.
      </p>
    </section>

    <p className="legal-updated">Zadnje azuriranje: 25. travnja 2026.</p>
  </LegalShell>
);

export const TermsOfUse = () => (
  <LegalShell
    title="Uvjeti koristenja"
    description="Osnovna pravila za koristenje StatArene i podataka u timovima."
  >
    <section>
      <h2>Koristenje aplikacije</h2>
      <p>
        StatArena je alat za organizaciju rekreativnog nogometa, rasporeda,
        timova i statistike. Koristi aplikaciju zakonito, posteno i bez pokusaja
        neovlastenog pristupa tudim racunima, timovima ili podacima.
      </p>
    </section>

    <section>
      <h2>Odgovornost vlasnika tima</h2>
      <p>
        Vlasnik tima odgovoran je za podatke koje unosi, ukljucujuci imena,
        email adrese pozvanih clanova, rezultate i statistike. Unosi samo
        podatke koje imas pravo koristiti i ukloni podatke ako clan tima to
        opravdano zatrazi.
      </p>
    </section>

    <section>
      <h2>Dostupnost i promjene</h2>
      <p>
        Aplikacija se razvija i moze se mijenjati. Trudimo se sacuvati podatke i
        stabilnost servisa, ali ne garantiramo neprekidan rad bez gresaka.
      </p>
    </section>

    <section>
      <h2>Zabrane</h2>
      <p>
        Nije dopusteno zloupotrebljavati aplikaciju, automatizirano opterecivati
        servis, objavljivati uvredljiv ili nezakonit sadrzaj, niti pokusavati
        zaobici sigurnosna pravila.
      </p>
    </section>

    <section>
      <h2>Kontakt</h2>
      <p>
        Za pitanja o uvjetima koristenja javi se na{' '}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </section>

    <p className="legal-updated">Zadnje azuriranje: 25. travnja 2026.</p>
  </LegalShell>
);

export const AccountDeletion = () => (
  <LegalShell
    title="Brisanje racuna i podataka"
    description="Kako korisnik moze zatraziti brisanje racuna, profila i povezanih podataka."
  >
    <section>
      <h2>Kako zatraziti brisanje</h2>
      <p>
        Posalji zahtjev na <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        {' '}s email adrese koja je povezana s tvojim StatArena racunom. U poruci
        navedi da zelis brisanje racuna i, ako je bitno, nazive timova na koje se
        zahtjev odnosi.
      </p>
    </section>

    <section>
      <h2>Sto se brise</h2>
      <p>
        Brisemo korisnicki profil i podatke koji su direktno vezani uz racun.
        Ako si vlasnik tima, mozemo obrisati i tim koji si kreirao, ukljucujuci
        clanove, utakmice, raspored i statistike tog tima.
      </p>
    </section>

    <section>
      <h2>Podaci u tudim timovima</h2>
      <p>
        Ako si clan tima koji vodi druga osoba, dio statistike moze ostati u
        timskoj evidenciji radi integriteta rezultata. Na zahtjev mozemo ukloniti
        ili anonimizirati osobne oznake poput email adrese i prikaznog imena.
      </p>
    </section>

    <section>
      <h2>Rok obrade</h2>
      <p>
        Zahtjeve obradjujemo u razumnom roku nakon provjere da zahtjev dolazi s
        email adrese povezane s racunom.
      </p>
    </section>
  </LegalShell>
);

export default PrivacyPolicy;
