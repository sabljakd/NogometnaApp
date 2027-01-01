// Naslovi i opisi svih javnih stranica, na jednom mjestu. Koriste ih stranice
// u pregledniku (usePageSeo) i scripts/prerender.js koji od njih radi gotov
// HTML i sitemap. Naslov drži do 60, a opis do 160 znakova.

export const SITE_URL = 'https://statarena.app';

export const PAGES = {
  '/': {
    hr: {
      title: 'StatArena - aplikacija za rekreativni nogomet i termine',
      description:
        'Besplatna aplikacija za rekreativni nogomet i futsal: raspored termina, fer podjela ekipa po ELO rejtingu, golovi, asistencije i rang-lista igrača.',
    },
    en: {
      title: 'StatArena - free app for your weekly football game',
      description:
        'Free app for recreational football and futsal: match schedule, fair teams based on ELO ratings, goals, assists and a player leaderboard.',
    },
  },
  '/generator-timova': {
    hr: {
      title: 'Generator timova: nasumična ili fer podjela | StatArena',
      description:
        'Besplatni generator timova: zalijepi popis igrača i podijeli ih nasumično ili po jačini u 2 do 8 timova. Za nogomet, školu i kviz, bez registracije.',
    },
    en: {
      title: 'Team generator: random or balanced teams | StatArena',
      description:
        'Free team generator: paste a list of players and split them at random or by skill into 2 to 8 teams. For football, school and quizzes, no sign-up.',
    },
  },
  '/raspored-turnira': {
    hr: {
      title: 'Raspored turnira: svi protiv svih ili kup | StatArena',
      description:
        'Besplatni generator rasporeda turnira: upiši ekipe i dobij raspored svi protiv svih ili kup, s terenima i satnicom. Za mali nogomet i futsal.',
    },
    en: {
      title: 'Tournament schedule: round robin or cup | StatArena',
      description:
        'Free tournament schedule generator: enter the teams and get a round robin or knockout schedule with pitches and times. For football and futsal.',
    },
  },
  '/zdrijeb-online': {
    hr: {
      title: 'Ždrijeb online - grupe i parovi za turnir | StatArena',
      description:
        'Besplatni ždrijeb online: upiši ekipe i izvuci grupe ili parove za turnir, nasumično ili sa šeširima. Kuglica po kuglica, bez registracije.',
    },
    en: {
      title: 'Tournament draw generator: groups & pairs | StatArena',
      description:
        'Free online tournament draw: enter teams and draw groups or pairs, fully random or with pots. One ball at a time, no sign-up needed.',
    },
  },
  '/semafor-online': {
    hr: {
      title: 'Online semafor za nogomet - sat i rezultat | StatArena',
      description:
        'Besplatni online semafor za nogomet i futsal: rezultat, mjerač vremena i kartoni preko cijelog zaslona na mobitelu, laptopu ili TV-u. Bez registracije.',
    },
    en: {
      title: 'Online football scoreboard with timer | StatArena',
      description:
        'Free online football scoreboard: score, match timer and cards in full screen on a phone, laptop or TV next to the pitch. No sign-up.',
    },
  },
  '/penalty-shootout': {
    hr: {
      title: 'Penalty shootout - igra jedanaesteraca | StatArena',
      description:
        'Penalty shootout u pregledniku: besplatna igra jedanaesteraca. Pucaj i brani protiv računala, bez instalacije i bez registracije.',
    },
    en: {
      title: 'Penalty shootout - free online game | StatArena',
      description:
        'Penalty shootout in your browser: shoot and save against the computer. Free, with nothing to install and no sign-up.',
    },
  },
  '/koji-si-igrac': {
    hr: {
      title: 'Koji si tip igrača? Nogometni kviz | StatArena',
      description:
        'Koji si tip igrača? Nogometni kviz od 10 pitanja otkriva na kojeg od 16 svjetskih nogometaša najviše podsjećaš. Rezultat za 60 sekundi.',
    },
    en: {
      title: 'What type of player are you? Football quiz | StatArena',
      description:
        'What type of player are you? A football quiz with 10 questions shows which of 16 world-class footballers you resemble most.',
    },
  },
  '/nogomandala': {
    hr: {
      title: 'Nogomandala - nogometni Wordle za HNL | StatArena',
      description:
        'Nogomandala je dnevna nogometna igra pogađanja. Pogodi nogometaša iz HNL-a ili svijeta kroz klub, ligu, poziciju, dob, broj dresa i visinu.',
    },
    en: {
      title: 'Nogomandala - daily footballer guessing game | StatArena',
      description:
        'Nogomandala is a daily football guessing game. Find the secret player from the Croatian league or the world by club, position, age and height.',
    },
  },
  '/podjela-ekipa-elo': {
    hr: {
      title: 'Fer podjela ekipa po ELO rejtingu | StatArena',
      description:
        'Kako podijeliti fer ekipe za mali nogomet? Objašnjavamo kako StatArena računa ELO rejting igrača i slaže dvije podjednako jake ekipe, uz primjer.',
    },
    en: {
      title: 'Fair football teams with ELO ratings | StatArena',
      description:
        'How do you split fair football teams? See how StatArena calculates player ELO ratings and builds two evenly matched teams, with an example.',
    },
  },
  '/directory': {
    hr: {
      title: 'Javni nogometni timovi i rezultati | StatArena',
      description:
        'Popis javnih nogometnih timova na StatAreni. Otvori ekipu i pogledaj raspored, rezultate, strijelce i rang-listu igrača.',
    },
    en: {
      title: 'Public football teams and results | StatArena',
      description:
        'Browse public football teams on StatArena. Open a team to see its schedule, results, scorers and player leaderboard.',
    },
  },
  '/pravila-privatnosti': {
    hr: {
      title: 'Pravila privatnosti | StatArena',
      description: 'Pravila privatnosti: kako StatArena prikuplja, koristi i čuva podatke korisnika i timova te kako zatražiti njihovo brisanje.',
    },
    en: {
      title: 'Privacy policy | StatArena',
      description: 'Privacy policy: how StatArena collects, uses and stores user and team data, and how to ask for it to be deleted.',
    },
  },
  '/uvjeti-koristenja': {
    hr: {
      title: 'Uvjeti korištenja | StatArena',
      description: 'Uvjeti korištenja StatArene: osnovna pravila za rad s aplikacijom, odgovornost vlasnika tima i podaci u timovima.',
    },
    en: {
      title: 'Terms of use | StatArena',
      description: 'StatArena terms of use: the basic rules for using the app, the team owner’s responsibilities and the data in teams.',
    },
  },
  '/brisanje-racuna': {
    hr: {
      title: 'Brisanje računa i podataka | StatArena',
      description: 'Brisanje računa i podataka na StatAreni: kako poslati zahtjev, što se briše i što vrijedi za podatke u tuđim timovima.',
    },
    en: {
      title: 'Account and data deletion | StatArena',
      description: 'Account and data deletion on StatArena: how to send a request, what gets deleted and what happens to data in other people’s teams.',
    },
  },
};

export const pageUrl = (path, language = 'hr') => {
  const prefix = language === 'en' ? '/en' : '';
  return `${SITE_URL}${path === '/' ? prefix || '/' : `${prefix}${path}`}`;
};

export const pageAlternates = (path) => ({
  hr: pageUrl(path, 'hr'),
  en: pageUrl(path, 'en'),
  'x-default': pageUrl(path, 'hr'),
});

export const pageSeo = (path, language = 'hr') => {
  const { title, description } = PAGES[path][language];
  const canonical = pageUrl(path, language);
  return {
    title,
    description,
    canonical,
    ogUrl: canonical,
    robots: 'index, follow, max-image-preview:large',
    alternates: pageAlternates(path),
  };
};
