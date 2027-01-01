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
  '/bela-blok': {
    hr: {
      title: 'Bela blok online - zbrajanje bodova za belu | StatArena',
      description:
        'Bela blok online: upiši bodove i zvanja, a blok sam zbraja do 1001, računa pad i štiglju. Besplatno, na mobitelu, bez skidanja aplikacije.',
    },
    en: {
      title: 'Bela score sheet - Croatian belot scorer | StatArena',
      description:
        'Free online score sheet for bela, the Croatian belot: enter points and declarations, and it adds up to 1001, with failed contracts and capots.',
    },
  },
  '/beep-test': {
    hr: {
      title: 'Beep test na hrvatskom - zvuk i razine | StatArena',
      description:
        'Beep test online na hrvatskom: zvuk, sve 21 razina i procjena kondicije. Za jednog trkača ili cijeli razred na tjelesnom, besplatno i bez skidanja.',
    },
    en: {
      title: 'Beep test online with sound and levels | StatArena',
      description:
        'Free online beep test with sound, all 21 levels and a VO2max estimate. Run it alone or test a whole class and copy the results, nothing to install.',
    },
  },
  '/prosjek-ocjena': {
    hr: {
      title: 'Prosjek ocjena - kalkulator za 5, 4 i 3 | StatArena',
      description:
        'Kalkulator prosjeka ocjena: dodirni ocjene i vidi prosjek i što ti treba za 5. Računa i opći uspjeh i težinski prosjek na fakultetu (ECTS).',
    },
    en: {
      title: 'Croatian grade average calculator | StatArena',
      description:
        'Grade average calculator for Croatian schools and universities: see your average, what you need for a 5, the yearly result and the ECTS average.',
    },
  },
  '/stoperica-online': {
    hr: {
      title: 'Štoperica online - krugovi i odbrojavanje | StatArena',
      description:
        'Besplatna štoperica online: mjeri krugove u stotinkama, odbrojava do nule i vodi trening u intervalima. Radi preko cijelog zaslona i na mobitelu.',
    },
    en: {
      title: 'Online stopwatch with laps and intervals | StatArena',
      description:
        'Free online stopwatch: time laps to a hundredth of a second, count down to zero or run an interval workout. Works in full screen and on phones.',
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
