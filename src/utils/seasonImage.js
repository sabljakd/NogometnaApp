// Slika sezone (PNG, širina 1080) za WhatsApp i Instagram. Visina je 1350 ili
// više: kad više igrača dijeli prvo mjesto, polje naraste da stanu sva imena.
import { longRange } from './season';

const W = 1080;
const MIN_H = 1350;
const PAD = 60;
const TURF = '#154a2c';
const STRIPE = '#174f30';
const DARK = '#0f3a22';
const BIB = '#ff8a2b';
const INK = '#0c2416';
const PAPER = '#f7faf6';
const SOFT = '#d3e2d7';

export const display = (size) => `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
export const body = (size, weight = 500) => `${weight} ${size}px Inter, Arial, sans-serif`;

export const loadFonts = async () => {
  if (!document.fonts || !document.fonts.load) return;
  const sample = 'Abc 123 čćžšđ';
  try {
    await Promise.all([display(60), body(30), body(30, 700)].map((font) => document.fonts.load(font, sample)));
  } catch (error) {
    // Slika se tada crta zamjenskim fontom.
  }
};

export const drawSeasonImage = async ({ teamName, title, summary, text, language }) => {
  await loadFonts();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  const number = (value) => value.toLocaleString(language === 'en' ? 'en-GB' : 'hr-HR');

  // Ispiše tekst i po potrebi ga smanji da stane u širinu.
  const write = (value, x, y, { font, size, min = 22, width = Infinity, color = '#fff', align = 'left' }) => {
    let current = size;
    ctx.font = font(current);
    while (current > min && ctx.measureText(value).width > width) {
      current -= 1;
      ctx.font = font(current);
    }
    let shown = value;
    while (shown.length > 1 && ctx.measureText(shown).width > width) shown = `${shown.replace(/…$/, '').slice(0, -1)}…`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(shown, x, y);
  };

  // Imena jedno iza drugog, u onoliko redova koliko treba. Ime se ne lomi.
  const wrapNames = (names, font, width) => {
    ctx.font = font;
    const lines = [];
    names.forEach((name, index) => {
      const part = index < names.length - 1 ? `${name},` : name;
      const last = lines.length - 1;
      if (last >= 0 && ctx.measureText(`${lines[last]} ${part}`).width <= width) lines[last] += ` ${part}`;
      else lines.push(part);
    });
    return lines;
  };

  // Prvo raspored, jer o broju imena ovisi visina slike.
  const top = 312;
  const gap = 24;
  const cell = (W - 2 * PAD - 2 * gap) / 3;
  const mvpY = top + 250 + Math.max(0, summary.podium.length - 1) * 106 + 10;
  const mvpSize = summary.mvp && summary.mvp.names.length > 1 ? 54 : 84;
  const mvpLines = summary.mvp ? wrapNames(summary.mvp.names, display(mvpSize), 640) : [];
  const mvpH = summary.mvp ? 88 + mvpLines.length * (mvpSize + 6) : 0;
  const tiles = summary.awards.map(([key, leader]) => ({ key, leader, lines: wrapNames(leader.names, body(26, 700), cell - 44) }));
  const rows = [tiles.slice(0, 3), tiles.slice(3, 6)].filter((row) => row.length > 0);
  let bottom = summary.mvp ? mvpY + mvpH + gap : mvpY + gap;
  const rowBoxes = rows.map((row) => {
    const box = { y: bottom, height: 168 + Math.max(...row.map((tile) => tile.lines.length)) * 34 };
    bottom += box.height + gap;
    return box;
  });
  const H = Math.max(MIN_H, bottom + 100);
  canvas.width = W;
  canvas.height = H;
  ctx.textBaseline = 'alphabetic';

  // Trava i crte terena
  for (let y = 0; y < H; y += 150) {
    ctx.fillStyle = (y / 150) % 2 ? STRIPE : TURF;
    ctx.fillRect(0, y, W, 150);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(W - 90, 60, 250, 0, Math.PI * 2);
  ctx.stroke();

  // Naslov
  write(title, PAD, 104, { font: (s) => body(s, 700), size: 38, color: BIB });
  write(teamName, PAD - 4, 214, { font: display, size: 124, min: 56, width: W - 2 * PAD });
  write(
    `${text.matches(summary.matches)}, ${text.goals(summary.goals)}   ${longRange(summary.from, summary.to, language)}`,
    PAD, 270, { font: body, size: 31, width: W - 2 * PAD, color: SOFT }
  );

  // Prva tri po ELO-u
  const [first, ...others] = summary.podium;
  if (first) {
    ctx.fillStyle = BIB;
    ctx.fillRect(PAD, top, W - 2 * PAD, 236);
    write(text.imageFirst, PAD + 34, top + 62, { font: (s) => body(s, 700), size: 30, color: INK });
    write(first.name, PAD + 32, top + 178, { font: display, size: 112, min: 50, width: 610, color: INK });
    write(String(first.elo), W - PAD - 34, top + 188, { font: display, size: 168, color: INK, align: 'right' });
    write('ELO', W - PAD - 36, top + 56, { font: (s) => body(s, 700), size: 28, color: INK, align: 'right' });
  }
  others.forEach((player, index) => {
    const y = top + 250 + index * 106;
    ctx.fillStyle = PAPER;
    ctx.fillRect(PAD, y, W - 2 * PAD, 92);
    write(`${index + 2}.`, PAD + 34, y + 66, { font: display, size: 58, color: '#ad4300' });
    write(player.name, PAD + 104, y + 65, { font: display, size: 56, min: 34, width: 640, color: INK });
    write(String(player.elo), W - PAD - 34, y + 66, { font: display, size: 60, color: INK, align: 'right' });
  });

  // MVP sezone
  if (summary.mvp) {
    ctx.fillStyle = DARK;
    ctx.fillRect(PAD, mvpY, W - 2 * PAD, mvpH);
    ctx.fillStyle = BIB;
    ctx.fillRect(PAD, mvpY, 10, mvpH);
    write(text.imageMvp, PAD + 34, mvpY + 50, { font: (s) => body(s, 700), size: 30, color: BIB });
    mvpLines.forEach((line, i) => {
      write(line, PAD + 32, mvpY + 56 + (i + 1) * (mvpSize + 6) - 4, { font: display, size: mvpSize, min: 34, width: 640 });
    });
    write(text.imageMvpPoints, W - PAD - 36, mvpY + 48, { font: body, size: 26, color: SOFT, align: 'right' });
    write(number(summary.mvp.value), W - PAD - 34, mvpY + 146, { font: display, size: 104, align: 'right' });
  }

  // Najbolji sezone: tri stupca, dva reda
  rows.forEach((row, rowIndex) => {
    const { y, height } = rowBoxes[rowIndex];
    row.forEach(({ key, leader, lines }, column) => {
      const x = PAD + column * (cell + gap);
      ctx.fillStyle = DARK;
      ctx.fillRect(x, y, cell, height);
      ctx.fillStyle = BIB;
      ctx.fillRect(x, y, cell, 6);
      write(text.awards[key], x + 22, y + 48, { font: body, size: 25, min: 19, width: cell - 44, color: SOFT });
      write(key === 'climb' ? `+${leader.value}` : String(leader.value), x + 20, y + 136, { font: display, size: 98 });
      lines.forEach((line, i) => {
        write(line, x + 22, y + 176 + i * 34, { font: (s) => body(s, 700), size: 26, min: 18, width: cell - 44 });
      });
    });
  });

  write('statarena.app', PAD, H - 46, { font: display, size: 44 });
  write(text.imageTag, W - PAD, H - 48, { font: body, size: 27, color: SOFT, align: 'right' });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve({ blob, width: W, height: H }) : reject(new Error('Prazna slika'))), 'image/png');
  });
};
