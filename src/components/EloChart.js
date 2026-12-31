import React, { useEffect, useMemo, useRef, useState } from 'react';
import { eloHistory } from '../utils/elo';
import { shortDate } from '../utils/season';
import { useTeamText } from './TeamParts';

const COLORS = ['#c2410c', '#1f6aa8'];
const PAD = { left: 44, right: 14, top: 12, bottom: 30 };
const STEP = 50;

const monthLabel = (date, language) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(language === 'en' ? 'en-GB' : 'hr-HR', { month: 'short' }).replace('.', '');

/**
 * ELO svih igrača kroz sezonu. Istaknuta su najviše dva; ostali su sivi, da se
 * vidi gdje su u odnosu na ekipu. `player` zaključa prvog (stranica igrača).
 */
const EloChart = ({ players, matches, player = null }) => {
  const { language, text } = useTeamText();
  const names = useMemo(
    () => players.filter((p) => p.matchesPlayed > 0).map((p) => p.name),
    [players]
  );
  const history = useMemo(() => eloHistory(matches), [matches]);
  const count = history.matches.length;

  const [picked, setPicked] = useState([player, null]);
  const [at, setAt] = useState(null);
  const [width, setWidth] = useState(720);
  const boxRef = useRef(null);

  useEffect(() => setPicked([player, null]), [player]);

  useEffect(() => {
    const measure = () => boxRef.current && setWidth(Math.max(280, Math.round(boxRef.current.clientWidth)));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [count]);

  if (count < 2 || names.length === 0) return null;

  const first = names.includes(picked[0]) ? picked[0] : names[0];
  const second = names.includes(picked[1]) && picked[1] !== first ? picked[1] : null;
  const chosen = [first, second];
  const index = at === null ? count - 1 : Math.min(at, count - 1);

  const all = names.flatMap((name) => history.values.get(name).filter((v) => v !== null));
  const low = Math.floor((Math.min(...all, 1000) - 10) / STEP) * STEP;
  const high = Math.ceil((Math.max(...all, 1000) + 10) / STEP) * STEP;
  const height = width < 520 ? 290 : 420;
  const plotWidth = width - PAD.left - PAD.right;
  const x = (i) => PAD.left + (plotWidth * i) / (count - 1);
  const y = (v) => PAD.top + ((height - PAD.top - PAD.bottom) * (high - v)) / (high - low);
  const line = (name) => {
    let started = false;
    return history.values.get(name).map((v, i) => {
      if (v === null) return '';
      const command = started ? 'L' : 'M';
      started = true;
      return `${command}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    }).join('');
  };

  const tickStep = high - low > 250 ? 100 : 50;
  const ticks = [];
  for (let v = Math.ceil(low / tickStep) * tickStep; v <= high; v += tickStep) ticks.push(v);

  // Prva utakmica svakog mjeseca; preblizu susjednoj oznaci se preskače.
  const months = [];
  history.matches.forEach((match, i) => {
    const month = (match.date || '').slice(0, 7);
    if (month && (i === 0 || month !== (history.matches[i - 1].date || '').slice(0, 7))) months.push({ i, date: match.date });
  });
  const labels = months.filter((m, k) => k === months.length - 1 || x(months[k + 1].i) - x(m.i) >= 34);

  const scrub = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const position = ((e.clientX - box.left) / box.width) * width;
    setAt(Math.max(0, Math.min(count - 1, Math.round(((position - PAD.left) / plotWidth) * (count - 1)))));
  };

  const valueAt = (name) => (name ? history.values.get(name)[index] : null);
  const sortedNames = names.slice().sort((a, b) => a.localeCompare(b, 'hr'));

  return (
    <section className="tp-elo" data-i18n-ready="">
      <div className="tp-head"><h2>{text.eloTitle}</h2></div>
      <p className="tp-lead">{player ? text.eloHintPlayer : text.eloHint}</p>
      <div className="tp-card">
        <div className="tp-elo-picks">
          {chosen.map((name, k) => (
            <div key={COLORS[k]} style={{ '--line': COLORS[k] }}>
              <strong>{valueAt(name) === null ? '–' : valueAt(name)}</strong>
              {player && k === 0 ? (
                <span className="tp-elo-name">{name}</span>
              ) : (
                <label>
                  <span className="sr-only">{k === 0 ? text.first : text.compare}</span>
                  <select
                    value={name || ''}
                    onChange={(e) => setPicked(k === 0 ? [e.target.value, second] : [first, e.target.value || null])}
                  >
                    {k === 1 && <option value="">{text.compare}...</option>}
                    {sortedNames.filter((n) => n === name || !chosen.includes(n)).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              )}
            </div>
          ))}
          <span className="tp-elo-date">{shortDate(history.matches[index].date, language)}</span>
        </div>

        <div ref={boxRef}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={text.eloAria}
            onPointerMove={scrub}
            onPointerDown={scrub}
          >
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke={v === 1000 ? '#4d6556' : '#cbd8ce'} />
                <text x={PAD.left - 8} y={y(v) + 4.5} textAnchor="end">{v}</text>
              </g>
            ))}
            {labels.map((m) => (
              <text key={m.date} x={x(m.i)} y={height - 8} textAnchor={m.i === count - 1 ? 'end' : 'middle'}>{monthLabel(m.date, language)}</text>
            ))}
            <path d={names.filter((n) => !chosen.includes(n)).map(line).join('')} stroke="#8fa697" strokeOpacity="0.5" strokeWidth="1.25" />
            <line x1={x(index)} x2={x(index)} y1={PAD.top} y2={height - PAD.bottom} stroke="#0c2416" />
            {chosen.map((name, k) => name && (
              <g key={name}>
                <path d={line(name)} stroke={COLORS[k]} strokeWidth="3" />
                {valueAt(name) !== null && (
                  <circle cx={x(index)} cy={y(valueAt(name))} r="6" fill={COLORS[k]} stroke="#f7faf6" strokeWidth="2" />
                )}
              </g>
            ))}
          </svg>
        </div>
        <input
          type="range"
          min="0"
          max={count - 1}
          value={index}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label={text.scrub}
          aria-valuetext={shortDate(history.matches[index].date, language)}
        />
      </div>
    </section>
  );
};

export default EloChart;
