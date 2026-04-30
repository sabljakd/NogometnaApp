import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'statarena-language';
const SUPPORTED_LANGUAGES = ['hr', 'en'];

const translations = {
  hr: {
    common: {
      brandBall: 'Nogometna lopta',
      loading: 'Učitavanje...',
      language: 'Jezik',
    },
    nav: {
      home: 'Početna',
      management: 'Upravljanje',
      profile: 'Profil',
      division: 'Podjela Timova',
      teams: 'Timovi',
      privacy: 'Privatnost',
      settings: 'Postavke',
      logout: 'Odjava',
      login: 'Prijava',
      register: 'Registracija',
      registerCta: 'Registriraj se',
      features: 'Mogućnosti',
      howItWorks: 'Kako radi',
      tools: 'Alati',
      games: 'Igre',
    },
    auth: {
      loginTitle: 'Prijava',
      loginAria: 'Prijava korisnika',
      loginError: 'Neispravni podaci za prijavu.',
      emailLabel: 'Email adresa',
      passwordLabel: 'Lozinka',
      nameLabel: 'Ime i prezime',
      namePlaceholder: 'Ime i prezime',
      loginSubmit: 'Prijavi se',
      forgotPassword: 'Zaboravljena lozinka?',
      noAccount: 'Nemate račun?',
      registerHere: 'Registrirajte se ovdje',
      registerTitle: 'Registracija',
      registerAria: 'Registracija korisnika',
      registerSubmit: 'Registriraj se',
      alreadyAccount: 'Već imate račun?',
      loginHere: 'Prijavite se ovdje',
      verificationSent: 'Poslali smo vam verifikacijski email. Provjerite svoj inbox!',
      welcomeTeamsStart: 'Dobrodošao! Pronašli smo',
      waitingTeam: 'tim koji te već čeka.',
      waitingTeams: 'tima koji te već čekaju.',
      goToLogin: 'Idi na prijavu',
      forgotTitle: 'Zaboravljena lozinka',
      forgotEmpty: 'Unesi svoj email.',
      forgotInvalid: 'Email format nije ispravan.',
      forgotTooMany: 'Previše pokušaja. Pokušaj opet za par minuta.',
      forgotSentStart: 'Ako postoji račun povezan s adresom',
      forgotSentEnd: 'poslali smo ti email s linkom za postavljanje nove lozinke.',
      forgotSpam: 'Provjeri i Spam / Junk folder ako ne vidiš mail u Inboxu za par minuta.',
      backToLogin: 'Natrag na prijavu',
      forgotIntro: 'Upiši email kojim si se registrirao i poslat ćemo ti link za postavljanje nove lozinke.',
      resetAria: 'Reset lozinke',
      sending: 'Šaljem...',
      sendReset: 'Pošalji link za reset',
      remembered: 'Sjetio si se?',
    },
    landing: {
      seoTitle: 'StatArena - Rekreativni nogomet, raspored i statistika',
      seoDescription:
        'Besplatna aplikacija za rekreativni nogomet. Organiziraj raspored termina, podijeli timove automatski, prati statistiku igrača i MVP rang listu.',
      toolsMenu: [
        ['Generator timova', 'Nasumična podjela igrača u timove - bez registracije.'],
        ['Raspored turnira', 'Generator rasporeda svi protiv svih i kup sustav.'],
        ['Online semafor', 'Digitalni semafor s timerom, rezultatom i kartonima.'],
      ],
      gamesMenu: [
        ['Penalty shootout', 'Simulator jedanaesteraca - pucaj i brani protiv kompjutera.'],
        ['Koji si tip igrača?', 'Quiz - otkrij kojeg poznatog nogometaša najviše podsjećaš.'],
        ['Nogomandala', 'Pogodi tajnog nogometaša u 8 pokušaja - novi puzzle svaki dan.'],
      ],
      eyebrow: 'Besplatno · Bez instalacije',
      titleStart: 'Raspored, timovi i statistika na',
      titleAccent: 'jednom mjestu',
      subtitle:
        'StatArena je besplatna web aplikacija za rekreativni nogomet, futsal i firmaške ekipe. Manje dogovaranja u grupnom chatu — više igre.',
      registerFree: 'Registriraj se besplatno',
      viewTeams: 'Pogledaj timove →',
      heroNote: 'Igrači se ne moraju registrirati — samo organizator otvara tim.',
      featuresTitle: 'Organiziraj nogometni termin bez Excela i grupnog chata',
      featuresSub:
        'Vodi termine, podijeli ekipe, upiši rezultate i prati statistiku igrača kroz sezonu. StatArena je napravljena za mali nogomet, futsal i rekreativne ekipe koje žele manje dogovaranja, a više igre.',
      features: [
        ['Kalendar', '📅', 'Raspored termina', 'Jedan link za cijelu ekipu. Organizator objavi termine, igrači vide kada se igra, a sve ostaje na jednom mjestu bez traženja poruka po chatu.'],
        ['Vaga', '⚖️', 'Automatska podjela timova', 'Pametni algoritam dijeli igrače u balansirane timove prema njihovoj statistici i formi. Pravedno, brzo i bez svađe na terenu.'],
        ['Statistika', '📊', 'Statistika igrača', 'Golovi, asistencije, pobjede, porazi, prosjek po utakmici. Svaki igrač ima svoj profil i grafički prikaz napretka kroz sezonu.'],
        ['Trofej', '🏆', 'Rang lista (MVP)', 'Tko je MVP ove sezone? Rang lista se automatski ažurira nakon svake utakmice. Motivacija za trening i razlog za proslavu na kraju sezone.'],
        ['Ekipa', '👥', 'Više timova na jednom računu', 'Vodite više ekipa? Jedan račun, više timova. Svaki tim ima svoj raspored, svoju rang listu i svoju arhivu - potpuno odvojeno.'],
        ['Arhiva', '🗂️', 'Arhiva sezona', 'Sve prošle sezone ostaju zapisane. Pogledaj tko je bio najbolji strijelac i uspoređuj sezone kroz godine.'],
      ],
      howTitle: 'Kako radi StatArena',
      howSub: 'Od prve prijave do prve utakmice - manje od 5 minuta.',
      steps: [
        ['Registriraj se', 'Brza registracija e-mailom. Aplikacija je besplatna za tvoju ekipu.'],
        ['Kreiraj tim', 'Otvori svoj tim, dodaj igrače i pošalji im link za prijavu.'],
        ['Zakaži termin', 'Datum, sat, lokacija - i ekipa se prijavljuje, a algoritam slaže timove.'],
        ['Prati statistiku', 'Unesi rezultat i aplikacija automatski ažurira statistiku i rang listu.'],
      ],
      audienceTitle: 'Za koga je StatArena?',
      audience: [
        ['Zgrada firme', '🏢', 'Firma koja igra nogomet srijedom', 'Umjesto kaosa u grupnom chatu, jedan link za prijavu i jasni timovi.'],
        ['Ekipa prijatelja', '👥', 'Ekipa prijatelja', 'Cijela sezona zapisana. Tko je MVP? Tko ima najviše golova? Statistika ne laže.'],
        ['Nogomet', '⚽', 'Amaterski klubovi i rekreativne lige', 'Vodi više timova, prati rezultate i rang listu - sve iz jednog sučelja.'],
      ],
      faqTitle: 'Često postavljena pitanja o aplikaciji StatArena',
      faqSub:
        'Sve što trebaš znati prije nego što kreneš organizirati rekreativni nogomet s tvojom ekipom na jedan moderan i jednostavan način.',
      faqs: [
        ['Što je StatArena?', 'StatArena je besplatna web aplikacija dizajnirana specifično za rekreativni nogomet - mali nogomet, futsal, firmaške lige i prijateljske termine. Pokriva cijeli ciklus organizacije: od kreiranja rasporeda termina, preko automatske podjele timova prema statistici igrača, pa sve do detaljne MVP rang liste i arhive prošlih sezona. Aplikacija radi u pregledniku, bez instalacije.'],
        ['Je li aplikacija stvarno besplatna?', 'Da, StatArena je u potpunosti besplatna za rekreativni nogomet. Nema skrivenih troškova, nema pretplate, nema premium razine. Organizator otvara tim, dodaje igrače, zakazuje termine i prati statistiku bez ikakvih ograničenja. Naš cilj je da što više ekipa lakše organizira svoje nogometne termine i da zadrži svu svoju povijest na jednom mjestu.'],
        ['Kako funkcionira automatska podjela timova?', 'Algoritam za podjelu timova uzima u obzir statistiku svakog igrača iz prethodnih utakmica - golove, asistencije, pobjede i prosječnu ocjenu - te formira dva ili više balansiranih timova. Cilj je da svaka strana ima približno jednaku ukupnu jačinu, a samim tim i pravedniju utakmicu bez dugih rasprava prije prvog sudačkog zvižduka.'],
        ['Kakvu statistiku pratim za svakog igrača?', 'Za svakog igrača StatArena prati broj odigranih utakmica, postignute golove, asistencije, pobjede, poraze, omjer pobjeda, prosjek golova po utakmici i ukupnu MVP ocjenu. Svi podaci prikazuju se u pregledu profila igrača, a rang lista MVP-a automatski se ažurira nakon što organizator unese rezultat odigranog termina.'],
        ['Mogu li voditi više nogometnih ekipa odjednom?', 'Apsolutno. Jedan StatArena račun može imati više timova - idealno za organizatore firmaških liga, trenere koji vode amaterske klubove ili rekreativce koji igraju u više grupa kroz tjedan. Svaki tim ima svoj vlastiti raspored, svoju rang listu i svoju arhivu sezona, potpuno odvojeno od ostalih timova na računu.'],
        ['Radi li aplikacija na mobitelu?', 'StatArena je u potpunosti prilagođena mobilnim uređajima i radi u svakom modernom pregledniku na Android i iOS telefonima. Možeš je dodati na početni zaslon kao prečac i koristiti kao standardnu aplikaciju - igrači se prijavljuju na termin jednim klikom, a organizator vidi popis u realnom vremenu dok je na putu prema terenu.'],
      ],
      ctaTitle: 'Spreman da digneš svoj termin na novi nivo?',
      ctaText: 'Registracija traje manje od minute. Dodaj prvi tim i pozovi ekipu - ostalo rješava StatArena.',
      haveAccount: 'Već imam račun',
      footerTag: 'Aplikacija za rekreativni nogomet — raspored, timovi i statistika.',
      app: 'Aplikacija',
      faqShort: 'Česta pitanja',
      toolsAndGames: 'Alati i igre',
      account: 'Račun',
      legal: 'Pravno',
      privacyRules: 'Pravila privatnosti',
      terms: 'Uvjeti korištenja',
      deleteAccount: 'Brisanje računa',
      footballWiki: 'Nogomet (Wikipedia)',
      footballFederation: 'Hrvatski nogometni savez',
    },
    notFound: {
      seoTitle: 'Stranica nije pronađena | StatArena',
      seoDescription:
        'Ova StatArena stranica ne postoji ili je premještena. Vrati se na početnu, direktorij timova ili besplatne nogometne alate.',
      title: 'Stranica nije pronađena',
      body:
        'Link koji si otvorio ne postoji, promijenjen je ili više nije dostupan. Možda je tim obrisan, ruta krivo upisana ili je stari link ostao negdje u chatu.',
      home: 'Na početnu',
      viewTeams: 'Pogledaj timove',
      teamGenerator: 'Generator timova',
      usefulLinks: 'Korisni linkovi',
      tournamentSchedule: 'Raspored turnira',
      scoreboard: 'Online semafor',
    },
    legal: {
      badge: 'Pravno',
      privacyTitle: 'Pravila privatnosti',
      privacyDescription: 'Kako StatArena prikuplja, koristi i čuva podatke korisnika i timova.',
      termsTitle: 'Uvjeti korištenja',
      termsDescription: 'Osnovna pravila za korištenje StatArene i podataka u timovima.',
      deletionTitle: 'Brisanje računa i podataka',
      deletionDescription: 'Kako korisnik može zatražiti brisanje računa, profila i povezanih podataka.',
      updated: 'Zadnje ažuriranje: 25. travnja 2026.',
      privacySections: [
        ['Podaci koje spremamo', 'Kada otvoriš račun, spremamo osnovne podatke potrebne za rad aplikacije: email adresu, korisnički identifikator, ime ili prikazno ime i vrijeme kreiranja ili ažuriranja profila. Kada kreiraš ili koristiš tim, spremamo podatke o timu, igračima, članovima, rasporedu, utakmicama i statistikama.'],
        ['Zašto ih koristimo', 'Podatke koristimo za prijavu, verifikaciju računa, prikaz tvojih timova, povezivanje pozvanih igrača s njihovim računom, vođenje statistike i osnovnu administraciju aplikacije. Ne prodajemo korisničke podatke.'],
        ['Tko može vidjeti podatke', 'Javni timovi i njihove statistike mogu biti vidljivi posjetiteljima koji imaju link ili pregledavaju direktorij. Podaci privatnih i zaključanih timova trebaju se koristiti samo u skladu s postavkama pristupa tima. Vlasnik tima vidi i upravlja podacima članova svojeg tima.'],
        ['Servisi koje koristimo', 'StatArena koristi Firebase za autentikaciju, bazu podataka i hosting aplikacijskih podataka. Ako se u budućnosti uključi analitika ili drugi servis, ova pravila će se ažurirati prije ili u trenutku uključivanja.'],
        ['Brisanje i kontakt', 'Možeš zatražiti izvoz, ispravak ili brisanje svojih podataka. Za zahtjev pošalji email s email adrese povezane s računom.'],
      ],
      termsSections: [
        ['Korištenje aplikacije', 'StatArena je alat za organizaciju rekreativnog nogometa, rasporeda, timova i statistike. Koristi aplikaciju zakonito, pošteno i bez pokušaja neovlaštenog pristupa tuđim računima, timovima ili podacima.'],
        ['Odgovornost vlasnika tima', 'Vlasnik tima odgovoran je za podatke koje unosi, uključujući imena, email adrese pozvanih članova, rezultate i statistike. Unosi samo podatke koje imaš pravo koristiti i ukloni podatke ako član tima to opravdano zatraži.'],
        ['Dostupnost i promjene', 'Aplikacija se razvija i može se mijenjati. Trudimo se sačuvati podatke i stabilnost servisa, ali ne garantiramo neprekidan rad bez grešaka.'],
        ['Zabrane', 'Nije dopušteno zloupotrebljavati aplikaciju, automatizirano opterećivati servis, objavljivati uvredljiv ili nezakonit sadržaj, niti pokušavati zaobići sigurnosna pravila.'],
        ['Kontakt', 'Za pitanja o uvjetima korištenja javi se na navedenu kontakt adresu.'],
      ],
      deletionSections: [
        ['Kako zatražiti brisanje', 'Pošalji zahtjev s email adrese koja je povezana s tvojim StatArena računom. U poruci navedi da želiš brisanje računa i, ako je bitno, nazive timova na koje se zahtjev odnosi.'],
        ['Što se briše', 'Brišemo korisnički profil i podatke koji su direktno vezani uz račun. Ako si vlasnik tima, možemo obrisati i tim koji si kreirao, uključujući članove, utakmice, raspored i statistike tog tima.'],
        ['Podaci u tuđim timovima', 'Ako si član tima koji vodi druga osoba, dio statistike može ostati u timskoj evidenciji radi integriteta rezultata. Na zahtjev možemo ukloniti ili anonimizirati osobne oznake poput email adrese i prikaznog imena.'],
        ['Rok obrade', 'Zahtjeve obrađujemo u razumnom roku nakon provjere da zahtjev dolazi s email adrese povezane s računom.'],
      ],
    },
  },
  en: {
    common: {
      brandBall: 'Football',
      loading: 'Loading...',
      language: 'Language',
    },
    nav: {
      home: 'Home',
      management: 'Manage',
      profile: 'Profile',
      division: 'Team Split',
      teams: 'Teams',
      privacy: 'Privacy',
      settings: 'Settings',
      logout: 'Log out',
      login: 'Log in',
      register: 'Sign up',
      registerCta: 'Sign up',
      features: 'Features',
      howItWorks: 'How it works',
      tools: 'Tools',
      games: 'Games',
    },
    auth: {
      loginTitle: 'Log in',
      loginAria: 'User login',
      loginError: 'Invalid login details.',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      nameLabel: 'Full name',
      namePlaceholder: 'Full name',
      loginSubmit: 'Log in',
      forgotPassword: 'Forgot password?',
      noAccount: "Don't have an account?",
      registerHere: 'Sign up here',
      registerTitle: 'Sign up',
      registerAria: 'User registration',
      registerSubmit: 'Create account',
      alreadyAccount: 'Already have an account?',
      loginHere: 'Log in here',
      verificationSent: 'We sent you a verification email. Check your inbox!',
      welcomeTeamsStart: 'Welcome! We found',
      waitingTeam: 'team already waiting for you.',
      waitingTeams: 'teams already waiting for you.',
      goToLogin: 'Go to login',
      forgotTitle: 'Forgot password',
      forgotEmpty: 'Enter your email.',
      forgotInvalid: 'The email format is not valid.',
      forgotTooMany: 'Too many attempts. Try again in a few minutes.',
      forgotSentStart: 'If there is an account connected to',
      forgotSentEnd: 'we sent you an email with a link to set a new password.',
      forgotSpam: 'Check your Spam / Junk folder if you do not see the email in a few minutes.',
      backToLogin: 'Back to login',
      forgotIntro: 'Enter the email you used to register and we will send you a password reset link.',
      resetAria: 'Password reset',
      sending: 'Sending...',
      sendReset: 'Send reset link',
      remembered: 'Remembered it?',
    },
    landing: {
      seoTitle: 'StatArena - Recreational football schedule and stats',
      seoDescription:
        'A free app for recreational football. Organize sessions, split teams automatically, track player stats and MVP rankings.',
      toolsMenu: [
        ['Team generator', 'Randomly split players into teams - no registration required.'],
        ['Tournament schedule', 'Round-robin and knockout schedule generator.'],
        ['Online scoreboard', 'Digital scoreboard with timer, score and cards.'],
      ],
      gamesMenu: [
        ['Penalty shootout', 'Penalty simulator - shoot and save against the computer.'],
        ['What type of player are you?', 'Quiz - discover which famous footballer you resemble most.'],
        ['Nogomandala', 'Guess the secret footballer in 8 tries - a new puzzle every day.'],
      ],
      eyebrow: 'Free · No installation',
      titleStart: 'Schedule, teams and stats in',
      titleAccent: 'one place',
      subtitle:
        'StatArena is a free web app for recreational football, futsal and company teams. Less planning in group chat — more playing.',
      registerFree: 'Sign up for free',
      viewTeams: 'View teams →',
      heroNote: 'Players do not need to register — only the organizer creates the team.',
      featuresTitle: 'Organize a football session without spreadsheets and group chat chaos',
      featuresSub:
        'Run sessions, split teams, enter results and track player stats through the season. StatArena is built for small-sided football, futsal and recreational teams that want less coordination and more play.',
      features: [
        ['Calendar', '📅', 'Session schedule', 'One link for the whole squad. The organizer publishes sessions, players see when the match is on, and everything stays in one place without searching old chat messages.'],
        ['Scale', '⚖️', 'Automatic team splitting', 'A smart algorithm splits players into balanced teams based on their stats and form. Fair, fast and without arguments on the pitch.'],
        ['Stats', '📊', 'Player statistics', 'Goals, assists, wins, losses and average per match. Every player gets a profile and a visual progress overview through the season.'],
        ['Trophy', '🏆', 'MVP leaderboard', 'Who is this season’s MVP? The leaderboard updates automatically after every match. Motivation for training and a reason to celebrate at season end.'],
        ['Squad', '👥', 'Multiple teams on one account', 'Running more squads? One account, multiple teams. Each team has its own schedule, leaderboard and archive - fully separated.'],
        ['Archive', '🗂️', 'Season archive', 'All previous seasons stay recorded. See who was top scorer and compare seasons over the years.'],
      ],
      howTitle: 'How StatArena works',
      howSub: 'From first login to first match - less than 5 minutes.',
      steps: [
        ['Sign up', 'Quick email registration. The app is free for your squad.'],
        ['Create a team', 'Open your team, add players and send them the signup link.'],
        ['Schedule a session', 'Date, time, location - the squad signs up and the algorithm builds the teams.'],
        ['Track stats', 'Enter the result and the app automatically updates stats and the leaderboard.'],
      ],
      audienceTitle: 'Who is StatArena for?',
      audience: [
        ['Office building', '🏢', 'A company team playing on Wednesdays', 'Instead of group chat chaos, use one signup link and clear teams.'],
        ['Friends squad', '👥', 'A group of friends', 'The whole season is recorded. Who is MVP? Who scored the most goals? The stats do not lie.'],
        ['Football', '⚽', 'Amateur clubs and recreational leagues', 'Run multiple teams, track results and leaderboards - all from one interface.'],
      ],
      faqTitle: 'Frequently asked questions about StatArena',
      faqSub:
        'Everything you need to know before you start organizing recreational football with your squad in a modern, simple way.',
      faqs: [
        ['What is StatArena?', 'StatArena is a free web app designed specifically for recreational football - small-sided football, futsal, company leagues and friendly sessions. It covers the full organization cycle: scheduling sessions, automatically splitting teams by player stats, detailed MVP leaderboards and archives of past seasons. The app runs in the browser, with no installation.'],
        ['Is the app really free?', 'Yes, StatArena is completely free for recreational football. There are no hidden costs, subscriptions or premium tiers. The organizer creates a team, adds players, schedules sessions and tracks stats without limits. Our goal is to help as many squads as possible organize their football sessions more easily and keep their history in one place.'],
        ['How does automatic team splitting work?', 'The team-splitting algorithm considers each player’s stats from previous matches - goals, assists, wins and average rating - then forms two or more balanced teams. The goal is for each side to have similar overall strength, creating a fairer match without long debates before kickoff.'],
        ['What stats can I track for each player?', 'For every player, StatArena tracks matches played, goals, assists, wins, losses, win rate, goals per match and total MVP score. All data appears in the player profile, and the MVP leaderboard updates automatically after the organizer enters the match result.'],
        ['Can I manage multiple football teams at once?', 'Absolutely. One StatArena account can have multiple teams - ideal for company league organizers, coaches managing amateur clubs or recreational players active in several groups during the week. Each team has its own schedule, leaderboard and season archive, fully separate from the others.'],
        ['Does the app work on mobile?', 'StatArena is fully adapted for mobile devices and works in every modern browser on Android and iOS phones. You can add it to your home screen as a shortcut and use it like a standard app - players sign up for a session with one tap, while the organizer sees the list in real time on the way to the pitch.'],
      ],
      ctaTitle: 'Ready to level up your football sessions?',
      ctaText: 'Registration takes less than a minute. Add your first team and invite the squad - StatArena handles the rest.',
      haveAccount: 'I already have an account',
      footerTag: 'App for recreational football — schedule, teams and stats.',
      app: 'App',
      faqShort: 'FAQ',
      toolsAndGames: 'Tools and games',
      account: 'Account',
      legal: 'Legal',
      privacyRules: 'Privacy policy',
      terms: 'Terms of use',
      deleteAccount: 'Account deletion',
      footballWiki: 'Football (Wikipedia)',
      footballFederation: 'Croatian Football Federation',
    },
    notFound: {
      seoTitle: 'Page not found | StatArena',
      seoDescription:
        'This StatArena page does not exist or has moved. Go back to the home page, team directory or free football tools.',
      title: 'Page not found',
      body:
        'The link you opened does not exist, has changed or is no longer available. The team may have been deleted, the route may be mistyped, or an old link may still be sitting in a chat.',
      home: 'Go home',
      viewTeams: 'View teams',
      teamGenerator: 'Team generator',
      usefulLinks: 'Useful links',
      tournamentSchedule: 'Tournament schedule',
      scoreboard: 'Online scoreboard',
    },
    legal: {
      badge: 'Legal',
      privacyTitle: 'Privacy Policy',
      privacyDescription: 'How StatArena collects, uses and protects user and team data.',
      termsTitle: 'Terms of Use',
      termsDescription: 'Basic rules for using StatArena and team data.',
      deletionTitle: 'Account and data deletion',
      deletionDescription: 'How a user can request deletion of an account, profile and related data.',
      updated: 'Last updated: April 25, 2026.',
      privacySections: [
        ['Data we store', 'When you create an account, we store the basic data required for the app to work: email address, user identifier, name or display name, and profile creation or update time. When you create or use a team, we store team, player, member, schedule, match and statistics data.'],
        ['Why we use it', 'We use data for login, account verification, showing your teams, connecting invited players with their accounts, keeping statistics and basic app administration. We do not sell user data.'],
        ['Who can see the data', 'Public teams and their statistics may be visible to visitors who have a link or browse the directory. Data from private and locked teams should only be used according to the team access settings. The team owner can view and manage data for members of that team.'],
        ['Services we use', 'StatArena uses Firebase for authentication, database services and hosting application data. If analytics or another service is added in the future, this policy will be updated before or when that service is enabled.'],
        ['Deletion and contact', 'You can request export, correction or deletion of your data. Send the request from the email address connected to your account.'],
      ],
      termsSections: [
        ['Using the app', 'StatArena is a tool for organizing recreational football, schedules, teams and statistics. Use the app lawfully, fairly and without attempting unauthorized access to other accounts, teams or data.'],
        ['Team owner responsibility', 'The team owner is responsible for the data they enter, including names, email addresses of invited members, results and statistics. Enter only data you have the right to use and remove data if a team member reasonably requests it.'],
        ['Availability and changes', 'The app is under active development and may change. We work to preserve data and service stability, but we do not guarantee uninterrupted or error-free operation.'],
        ['Prohibited use', 'You may not abuse the app, overload the service through automation, publish offensive or unlawful content, or attempt to bypass security rules.'],
        ['Contact', 'For questions about the Terms of Use, contact us at the listed contact address.'],
      ],
      deletionSections: [
        ['How to request deletion', 'Send a request from the email address connected to your StatArena account. In the message, state that you want account deletion and, if relevant, the names of teams the request applies to.'],
        ['What is deleted', 'We delete the user profile and data directly tied to the account. If you are a team owner, we can also delete a team you created, including members, matches, schedules and statistics for that team.'],
        ['Data in other people’s teams', 'If you are a member of a team managed by someone else, some statistics may remain in the team record to preserve result integrity. On request, we can remove or anonymize personal identifiers such as email address and display name.'],
        ['Processing time', 'We process requests within a reasonable time after verifying that the request comes from the email address connected to the account.'],
      ],
    },
  },
};

const staticTextTranslations = {
  en: {
    'Početna': 'Home',
    'Prijava': 'Log in',
    'Registracija': 'Sign up',
    'Registriraj se': 'Sign up',
    'Generator timova': 'Team generator',
    'Raspored turnira': 'Tournament schedule',
    'Online semafor': 'Online scoreboard',
    'Aplikacija za rekreativni nogomet': 'App for recreational football',
    'Besplatno · Bez registracije · Radi na mobitelu': 'Free · No registration · Works on mobile',
    'Imena igrača': 'Player names',
    '(svako u novi red ili odvojeno zarezom)': '(one per line or separated by commas)',
    'Broj timova': 'Number of teams',
    'Igrača po timu:': 'Players per team:',
    'Ukupno timova:': 'Total teams:',
    'Promiješaj i podijeli': 'Shuffle and split',
    'Podjela timova': 'Team split',
    'Promiješaj ponovo': 'Shuffle again',
    'Kopiraj': 'Copy',
    'Kopirano!': 'Copied!',
    'Ubaci primjer': 'Add example',
    'Obriši sve': 'Clear all',
    'Za što sve možeš koristiti generator timova': 'What you can use the team generator for',
    'Kako radi generator timova': 'How the team generator works',
    'Često postavljena pitanja o generatoru timova': 'Team generator FAQ',
    'Unesi imena': 'Enter names',
    'Odaberi broj timova': 'Choose number of teams',
    'Promiješaj': 'Shuffle',
    'Ekipe / timovi': 'Teams',
    '(svaka u novi red ili odvojeno zarezom)': '(one per line or separated by commas)',
    'Format turnira': 'Tournament format',
    'Svi protiv svih': 'Round-robin',
    'Kup / eliminacija': 'Cup / elimination',
    'Tko izgubi - ispada': 'Lose and you are out',
    'Dvokružno (svatko sa svakim dvaput)': 'Double round-robin (everyone plays everyone twice)',
    'Napredne postavke (termin i trajanje)': 'Advanced settings (time and duration)',
    'Početak': 'Start',
    'Trajanje (min)': 'Duration (min)',
    'Pauza (min)': 'Break (min)',
    'Broj terena': 'Number of pitches',
    'Ukupno utakmica:': 'Total matches:',
    'Kola:': 'Rounds:',
    'Rundi:': 'Rounds:',
    'Po kolu:': 'Per round:',
    'Napravi raspored': 'Create schedule',
    'Raspored utakmica': 'Match schedule',
    'Turnirska ljestva (kup)': 'Tournament bracket (cup)',
    'Novi ždrijeb': 'New draw',
    'Isprintaj': 'Print',
    'pobjednik': 'winner',
    'prolaz': 'advance',
    'pauza': 'bye',
    'Za koje sve turnire možeš koristiti generator rasporeda': 'What tournaments you can use the schedule generator for',
    'Kako radi generator rasporeda turnira': 'How the tournament schedule generator works',
    'Često postavljena pitanja o rasporedu turnira': 'Tournament schedule FAQ',
    'Unesi ekipe': 'Enter teams',
    'Odaberi format': 'Choose format',
    'Postavi detalje': 'Set details',
    'Online semafor za nogomet': 'Online football scoreboard',
    'Digitalni semafor za nogomet': 'Digital football scoreboard',
    'Izađi iz full screena': 'Exit full screen',
    'Full screen': 'Full screen',
    'Poluvrijeme': 'Half',
    'Pauza': 'Pause',
    'Start': 'Start',
    'Reset timer': 'Reset timer',
    'Žuti': 'Yellow',
    'Crveni': 'Red',
    'Postavke utakmice': 'Match settings',
    'Trajanje poluvremena': 'Half duration',
    'Smjer brojenja': 'Timer direction',
    'Odbrojavanje': 'Countdown',
    'Broji prema gore': 'Count up',
    'Zvuk na kraj vremena': 'Sound at full time',
    'Boje ekipa': 'Team colors',
    'Sljedeće poluvrijeme': 'Next half',
    'Reset utakmice': 'Reset match',
    'Semafor na TV-u ili tabletu': 'Scoreboard on TV or tablet',
    'Brojač vremena za poluvrijeme': 'Half timer',
    'Rezultat i kartoni na jednom mjestu': 'Score and cards in one place',
    'Često postavljena pitanja o online semaforu': 'Online scoreboard FAQ',
    'Penalty shootout - simulator jedanaesteraca': 'Penalty shootout simulator',
    'TI': 'YOU',
    'pucaš': 'shooting',
    'braniš': 'saving',
    'GOL!': 'GOAL!',
    'OBRANA!': 'SAVE!',
    'Spreman za jedanaesterce?': 'Ready for penalties?',
    'Start meč': 'Start match',
    'Pobjeda!': 'Win!',
    'Poraz': 'Defeat',
    'Izjednačeno': 'Draw',
    'Konačni rezultat:': 'Final score:',
    'Igraj ponovno': 'Play again',
    'Lijevo': 'Left',
    'Sredina': 'Center',
    'Desno': 'Right',
    'Novi meč': 'New match',
    'Kako radi Penalty Shootout?': 'How does Penalty Shootout work?',
    'Pucaj': 'Shoot',
    'Brani': 'Save',
    '5 + 5 udaraca': '5 + 5 shots',
    'Sudden death': 'Sudden death',
    'Često postavljena pitanja o Penalty Shootoutu': 'Penalty Shootout FAQ',
    'Koji si tip igrača?': 'What type of player are you?',
    'Pokreni quiz →': 'Start quiz →',
    'Bez registracije': 'No registration',
    'Bez instalacije': 'No installation',
    'Slika za Instagram & TikTok': 'Image for Instagram & TikTok',
    'TI SI': 'YOU ARE',
    'Tvoje jake strane': 'Your strengths',
    'Pazi na ovo': 'Watch out for this',
    'Savjet': 'Advice',
    'Generiranje...': 'Generating...',
    '📸 Preuzmi sliku za Instagram / TikTok': '📸 Download image for Instagram / TikTok',
    '🔗 Podijeli rezultat': '🔗 Share result',
    '↻ Pokreni ponovo': '↻ Start again',
    'Vidi top 5 najbližih': 'See top 5 closest',
    'Kako radi quiz "Koji si tip igrača?"': 'How does the “What type of player are you?” quiz work?',
    'Odgovori na 10 pitanja': 'Answer 10 questions',
    'Pogledaj rezultat': 'See the result',
    'Preuzmi sliku': 'Download image',
    'Izazovi prijatelje': 'Challenge friends',
    'Često postavljena pitanja o quizu': 'Quiz FAQ',
    'Pitanje': 'Question',
    'Natrag': 'Back',
    'Otkaži': 'Cancel',
    'Nogomandala': 'Nogomandala',
    'Mod igre': 'Game mode',
    'Težina': 'Difficulty',
    'Svi igrači': 'All players',
    'Samo HNL': 'HNL only',
    'Lagano': 'Easy',
    'Normalno': 'Normal',
    'Teško': 'Hard',
    'Pogodi': 'Guess',
    'Preostalo pokušaja:': 'Guesses remaining:',
    'Otvori hint': 'Open hint',
    'Bravo!': 'Great job!',
    'Game over': 'Game over',
    'Podijeli rezultat': 'Share result',
    'Kako se igra?': 'How to play?',
    'Nogometni Wordle za HNL i svjetske igrače': 'Football Wordle for HNL and world players',
  },
};

const translateNodeText = (node, dictionary) => {
  const original = node.nodeValue;
  const trimmed = original.trim();
  if (!trimmed || !dictionary[trimmed]) return;

  node.nodeValue = original.replace(trimmed, dictionary[trimmed]);
};

const translateStaticDom = (root, dictionary) => {
  if (!root || !dictionary) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT'].includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach((node) => translateNodeText(node, dictionary));

  root.querySelectorAll('[placeholder], [aria-label], [title]').forEach((el) => {
    ['placeholder', 'aria-label', 'title'].forEach((attr) => {
      const value = el.getAttribute(attr);
      if (value && dictionary[value.trim()]) {
        el.setAttribute(attr, dictionary[value.trim()]);
      }
    });
  });
};

const LanguageContext = createContext(null);

const getInitialLanguage = () => {
  if (typeof window === 'undefined') return 'hr';

  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (SUPPORTED_LANGUAGES.includes(stored)) return stored;

  const browserLanguage = window.navigator.language?.slice(0, 2);
  return SUPPORTED_LANGUAGES.includes(browserLanguage) ? browserLanguage : 'hr';
};

const getByPath = (source, path) =>
  path.split('.').reduce((value, key) => (value == null ? value : value[key]), source);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(getInitialLanguage);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (typeof document === 'undefined' || language !== 'en') return undefined;

    const dictionary = staticTextTranslations.en;
    const translate = () => translateStaticDom(document.body, dictionary);
    const frame = window.requestAnimationFrame(translate);
    const observer = new MutationObserver(() => {
      window.requestAnimationFrame(translate);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'aria-label', 'title'],
    });

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [language]);

  const value = useMemo(() => {
    const setLanguage = (nextLanguage) => {
      if (SUPPORTED_LANGUAGES.includes(nextLanguage)) {
        setLanguageState(nextLanguage);
      }
    };

    const t = (path) => {
      const translated = getByPath(translations[language], path);
      const fallback = getByPath(translations.hr, path);
      return translated ?? fallback ?? path;
    };

    return {
      language,
      setLanguage,
      toggleLanguage: () => setLanguage(language === 'hr' ? 'en' : 'hr'),
      t,
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useTranslation must be used within LanguageProvider');
  }
  return context;
};
