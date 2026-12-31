import React from 'react';
import { Link } from 'react-router-dom';
import { usePageSeo } from '../hooks/usePageSeo';
import { useTranslation } from '../contexts/LanguageContext';
import PublicPageNav from './PublicPageNav';
import './EloPage.css';

const TEAM_A = [['Luka', 1090], ['Ivan', 1010], ['Ante', 900]];
const TEAM_B = [['Marko', 1060], ['Josip', 990], ['Dino', 950]];

const TEXT = {
  hr: {
    title: 'Fer podjela ekipa po ELO rejtingu',
    lead: 'Ekipe se slože za sekundu, a utakmica bude neizvjesna do kraja. Evo kako StatArena procjenjuje igrače i zašto podjela ispadne poštena.',
    sections: [
      ['Što je ELO rejting?', [
        'ELO je broj koji govori koliko je igrač jak u odnosu na ostatak svoje ekipe. Prosjek je 1000: igrač s 1080 je iznad prosjeka, igrač s 930 ispod.',
        'Naziv dolazi iz šaha, a StatArena ga je prilagodila malom nogometu, gdje se sastavi mijenjaju iz tjedna u tjedan. ELO vrijedi samo unutar vaše ekipe, pa se igrači iz različitih ekipa po njemu ne mogu uspoređivati.',
      ]],
      ['Kako se računa', [
        'Najviše nosi učinak: koliki dio golova svoje ekipe igrač zabije ili namjesti, u usporedbi s prosjekom grupe.',
        'Manji dio nosi rezultat. Pobjeda protiv jače ekipe vrijedi više od pobjede protiv slabije, a uvjerljiva pobjeda nešto više od tijesne. Ako strijelci nisu upisani, računa se samo rezultat.',
        'Nakon prvih nekoliko utakmica procjena je oprezna, pa jedan dobar termin nikoga ne lansira na vrh. Što više utakmica upišeš sa strijelcima i asistentima, to je ELO točniji.',
      ]],
      ['Kako aplikacija slaže ekipe', [
        'Označiš tko igra, a StatArena isproba tisuće podjela i traži one u kojima obje ekipe imaju što sličniji prosjek ELO-a. Dva najjača igrača uvijek idu jedan protiv drugoga.',
        'Među podjednako dobrim podjelama bira nasumično, pa ekipe nisu svaki tjedan iste. Ako ti se podjela ne sviđa, klikni ponovno. Sastave u utakmici organizator može i sam promijeniti.',
      ]],
    ],
    exampleTitle: 'Primjer: 3 na 3',
    teams: ['Markeri', 'Bez markera'],
    average: 'Prosjek',
    exampleNote: 'Najjači, Luka i Marko, igraju jedan protiv drugoga, a prosjek obiju ekipa je isti.',
    limitsTitle: 'Što ELO ne vidi',
    limits: 'ELO polazi od golova i asistencija, pa golmana i pravog beka može podcijeniti. Ne zna ni tko je danas umoran ili se vraća nakon ozljede. Zato ga uzmi kao dobar početak, a zadnju riječ neka ima organizator.',
    noAccountTitle: 'Trebaš samo brzu podjelu?',
    noAccount: ['Ako ne vodiš statistiku, koristi ', 'generator timova', '. Upišeš imena i dobiješ nasumične ekipe, bez registracije.'],
    ctaTitle: 'Isprobaj sa svojom ekipom',
    ctaText: 'Otvori tim, zalijepi popis igrača i upiši prvu utakmicu. Besplatno je.',
    cta: 'Registriraj se besplatno',
    teamsLink: 'Pogledaj timove',
  },
  en: {
    title: 'Fair football teams with ELO ratings',
    lead: 'Teams are ready in a second and the match stays open to the end. Here is how StatArena rates the players and why the split comes out fair.',
    sections: [
      ['What is an ELO rating?', [
        'ELO is a number that shows how strong a player is compared with the rest of the group. The average is 1000: a player on 1080 is above average, a player on 930 below it.',
        'The name comes from chess. StatArena adapted it to small-sided football, where line-ups change every week. ELO only counts within your own group, so players from different groups cannot be compared by it.',
      ]],
      ['How it is calculated', [
        'Most of it is contribution: the share of the team’s goals a player scores or sets up, compared with the group average.',
        'A smaller part is the result. Beating a stronger team counts more than beating a weaker one, and a clear win slightly more than a narrow one. If the scorers are not entered, only the result counts.',
        'The estimate is cautious for the first few matches, so one good night does not send anyone to the top. The more matches you enter with scorers and assists, the more accurate ELO gets.',
      ]],
      ['How the app builds the teams', [
        'You mark who is playing. StatArena tries thousands of splits and looks for those where both teams have the closest possible average ELO. The two strongest players always end up on opposite sides.',
        'It picks at random among the equally good splits, so the teams are not the same every week. If you do not like a split, click again. The organizer can also change the line-ups in the match by hand.',
      ]],
    ],
    exampleTitle: 'Example: 3 a side',
    teams: ['Bibs', 'No bibs'],
    average: 'Average',
    exampleNote: 'The two strongest players, Luka and Marko, face each other, and both teams have the same average.',
    limitsTitle: 'What ELO cannot see',
    limits: 'ELO is based on goals and assists, so it can underrate a goalkeeper or a true defender. It also does not know who is tired today or coming back from an injury. Treat it as a good starting point and let the organizer have the final say.',
    noAccountTitle: 'Just need a quick split?',
    noAccount: ['If you do not track stats, use the ', 'team generator', '. Enter the names and get random teams, with no sign-up.'],
    ctaTitle: 'Try it with your group',
    ctaText: 'Create a team, paste the list of players and enter the first match. It is free.',
    cta: 'Sign up for free',
    teamsLink: 'View teams',
  },
};

const Team = ({ name, players, averageLabel }) => (
  <table className="elo-team">
    <caption>{name}</caption>
    <tbody>
      {players.map(([player, elo]) => (
        <tr key={player}><th scope="row">{player}</th><td>{elo}</td></tr>
      ))}
    </tbody>
    <tfoot>
      <tr>
        <th scope="row">{averageLabel}</th>
        <td>{players.reduce((sum, [, elo]) => sum + elo, 0) / players.length}</td>
      </tr>
    </tfoot>
  </table>
);

const EloPage = () => {
  const { language } = useTranslation();
  const text = TEXT[language];
  usePageSeo('/podjela-ekipa-elo');

  return (
    <div className="lp lp-tool">
      <PublicPageNav />
      <main className="legal-page">
        <section className="legal-hero">
          <h1>{text.title}</h1>
          <p>{text.lead}</p>
        </section>
        <div className="legal-content">
          {text.sections.map(([title, paragraphs]) => (
            <section key={title}>
              <h2>{title}</h2>
              {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </section>
          ))}
          <section>
            <h2>{text.exampleTitle}</h2>
            <div className="elo-teams">
              <Team name={text.teams[0]} players={TEAM_A} averageLabel={text.average} />
              <Team name={text.teams[1]} players={TEAM_B} averageLabel={text.average} />
            </div>
            <p>{text.exampleNote}</p>
          </section>
          <section>
            <h2>{text.limitsTitle}</h2>
            <p>{text.limits}</p>
          </section>
          <section>
            <h2>{text.noAccountTitle}</h2>
            <p>
              {text.noAccount[0]}
              <Link to="/generator-timova">{text.noAccount[1]}</Link>
              {text.noAccount[2]}
            </p>
          </section>
        </div>
        <section className="elo-cta">
          <h2>{text.ctaTitle}</h2>
          <p>{text.ctaText}</p>
          <div className="lp-actions">
            <Link to="/register" className="lp-btn">{text.cta}</Link>
            <Link to="/directory" className="lp-link">{text.teamsLink}</Link>
          </div>
        </section>
      </main>
    </div>
  );
};

export default EloPage;
