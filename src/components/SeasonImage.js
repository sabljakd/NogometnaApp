import React, { useEffect, useState } from 'react';
import { playerSlug, seasonSummary } from '../utils/season';
import { drawSeasonImage } from '../utils/seasonImage';
import { useTeamText } from './TeamParts';

/** Slika sezone za dijeljenje. Crta se u pregledniku i nigdje se ne sprema. */
const SeasonImage = ({ teamName, number, players, matches }) => {
  const { language, text } = useTeamText();
  const [image, setImage] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url = null;
    setImage(null);
    setFailed(false);
    drawSeasonImage({ teamName, title: text.season(number), summary: seasonSummary(players, matches), text, language })
      .then(({ blob, width, height }) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        const name = `${playerSlug(`${teamName} ${text.season(number)}`)}.png`;
        setImage({ url, name, width, height, file: typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null });
      })
      .catch((error) => {
        console.error('Slika sezone nije nacrtana:', error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [teamName, number, players, matches, text, language]);

  if (failed) return <p role="alert">{text.imageError}</p>;
  if (!image) return <p role="status">{text.imageLoading}</p>;

  const canShare = Boolean(image.file && navigator.canShare && navigator.canShare({ files: [image.file] }));
  const share = () => navigator.share({ files: [image.file] }).catch((error) => {
    if (error.name !== 'AbortError') console.error('Dijeljenje nije uspjelo:', error);
  });

  return (
    <div className="tp-season-image" data-i18n-ready="">
      <img src={image.url} alt={text.imageAlt(teamName, number)} width={image.width} height={image.height} />
      <div>
        {canShare && <button type="button" className="lp-btn" onClick={share}>{text.imageShare}</button>}
        <a className={canShare ? 'tp-image-save' : 'lp-btn'} href={image.url} download={image.name}>{text.imageSave}</a>
      </div>
    </div>
  );
};

export default SeasonImage;
