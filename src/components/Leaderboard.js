import React, { useState, useEffect } from 'react';
import { useTeam } from '../contexts/TeamContext';
import { useTeamSeason } from '../hooks/useTeamSeason';
import { useTeamSeo } from '../hooks/useTeamSeo';
import { rankByElo } from '../utils/season';
import EloChart from './EloChart';
import PlayerTable from './PlayerTable';
import SeasonArchive from './SeasonArchive';
import { PlayerLink, SeasonState, useTeamText } from './TeamParts';
import '../App.css';

const Leaderboard = () => {
  const { teamData } = useTeam();
  const { language, text } = useTeamText();
  const { loading, error, players, matches } = useTeamSeason();
  const [openModal, setOpenModal] = useState(null);

  useTeamSeo({
    path: '/leaderboard',
    title: language === 'en' ? 'Table' : 'Tablica igrača',
    description: text.seoTable(teamData?.name || 'StatArena'),
  });

  const getTopMVPs = (list) =>
    [...list].sort((a, b) => Number(b.mvpPoints || 0) - Number(a.mvpPoints || 0));

  const getTopScorers = (list) =>
    [...list].sort((a, b) => Number(b.goals || 0) - Number(a.goals || 0));

  const getTopAssists = (list) =>
    [...list].sort((a, b) => Number(b.assists || 0) - Number(a.assists || 0));

  const getTopMvpCount = (list) =>
    [...list].sort((a, b) => Number(b.mvpCount || 0) - Number(a.mvpCount || 0));

  useEffect(() => {
    if (!openModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openModal]);

  if (loading || error) return <SeasonState error={error} text={text} />;

  const sortedByElo = rankByElo(players);
  const modalRows =
    openModal === 'scorers' ? getTopScorers(players) :
    openModal === 'assists' ? getTopAssists(players) :
    openModal === 'mvp' ? getTopMVPs(players) :
    openModal === 'mvpCount' ? getTopMvpCount(players) :
    [];

  const modalTitle =
    openModal === 'scorers' ? 'Najbolji strijelci' :
    openModal === 'assists' ? 'Najbolji asistenti' :
    openModal === 'mvpCount' ? 'Igrač utakmice' :
    'Top MVP igrači';
  const modalValueLabel =
    openModal === 'scorers' ? 'Golovi' :
    openModal === 'assists' ? 'Asistencije' :
    openModal === 'mvpCount' ? 'Puta igrač utakmice' :
    'MVP bodovi';
  const modalValue = (p) =>
    openModal === 'scorers' ? p.goals || 0 :
    openModal === 'assists' ? p.assists || 0 :
    openModal === 'mvpCount' ? p.mvpCount || 0 :
    p.mvpPoints || 0;

  return (
    <div className="leaderboard-container">
      <EloChart players={sortedByElo} matches={matches} />

      <div className="section-header">
        <h2>
          Rang-lista igrača
          {teamData?.name && (
            <span
              style={{
                color: 'var(--text-3)',
                fontWeight: 400,
                marginLeft: 10,
                fontSize: '0.85em',
              }}
            >
              {' '}
              {teamData.name}
            </span>
          )}
        </h2>
      </div>

      <div className="leaderboard-actions">
        <button
          type="button"
          className="leaderboard-action-btn"
          onClick={() => setOpenModal('scorers')}
          disabled={players.length === 0}
        >
          Najbolji strijelci
        </button>
        <button
          type="button"
          className="leaderboard-action-btn"
          onClick={() => setOpenModal('assists')}
          disabled={players.length === 0}
        >
          Najbolji asistenti
        </button>
        <button
          type="button"
          className="leaderboard-action-btn"
          onClick={() => setOpenModal('mvp')}
          disabled={players.length === 0}
        >
          Top MVP igrači
        </button>
        <button
          type="button"
          className="leaderboard-action-btn"
          onClick={() => setOpenModal('mvpCount')}
          disabled={players.length === 0}
        >
          Igrač utakmice
        </button>
      </div>

      <PlayerTable players={players} live />
      <p className="elo-note">
        ELO: 1000 je prosjek. Najviše nosi koliki dio golova ekipe igrač zabije ili namjesti,
        a manje rezultat i jačina protivnika.
        Strelica pokazuje tko se od zadnjeg termina popeo, a tko pao.
      </p>

      <SeasonArchive />

      {openModal && (
        <div
          className="lb-modal-overlay"
          onClick={() => setOpenModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="lb-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lb-modal-header">
              <h3>{modalTitle}</h3>
              <button
                type="button"
                className="lb-modal-close"
                aria-label="Zatvori"
                onClick={() => setOpenModal(null)}
              >
                {'×'}
              </button>
            </div>
            <div className="scroll-container">
              <table className="leaderboard-table compact">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Igrač</th>
                    <th>{modalValueLabel}</th>
                  </tr>
                </thead>
                <tbody>
                  {modalRows.map((player, index) => (
                    <tr key={`${openModal}-${player.key || player.id}`}>
                      <td>{index + 1}</td>
                      <td><PlayerLink name={player.name} /></td>
                      <td>{modalValue(player)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
