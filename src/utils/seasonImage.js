// Slika sezone (1080 x 1350, PNG) za WhatsApp i Instagram.
import { longRange } from './season';

const W = 1080;
const H = 1350;
const PAD = 60;
const TURF = '#154a2c';
const STRIPE = '#174f30';
const DARK = '#0f3a22';
const BIB = '#ff8a2b';
const INK = '#0c2416';
const PAPER = '#f7faf6';
const SOFT = '#d3e2d7';

const display = (size) => `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`;
const body = (size, weight = 500) => `${weight} ${size}px Inter, Arial, sans-serif`;

const loadFonts = async () => {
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
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';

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
  const top = 312;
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

  // Najbolji sezone: tri stupca, dva reda
  const gap = 24;
  const cell = (W - 2 * PAD - 2 * gap) / 3;
  const names = (leader) => {
    if (leader.names.length === 1) return leader.names[0];
    return leader.names.length === 2 ? leader.names.join(', ') : `${leader.names[0]} ${text.more(leader.names.length - 1)}`;
  };
  summary.awards.slice(0, 6).forEach(([key, leader], index) => {
    const x = PAD + (index % 3) * (cell + gap);
    const y = 806 + Math.floor(index / 3) * 226;
    ctx.fillStyle = DARK;
    ctx.fillRect(x, y, cell, 202);
    ctx.fillStyle = BIB;
    ctx.fillRect(x, y, cell, 6);
    write(text.awards[key], x + 22, y + 48, { font: body, size: 25, min: 19, width: cell - 44, color: SOFT });
    write(key === 'climb' ? `+${leader.value}` : String(leader.value), x + 20, y + 138, { font: display, size: 100 });
    write(names(leader), x + 22, y + 178, { font: (s) => body(s, 700), size: 27, min: 20, width: cell - 44 });
  });

  write('statarena.app', PAD, H - 46, { font: display, size: 44 });
  write(text.imageTag, W - PAD, H - 48, { font: body, size: 27, color: SOFT, align: 'right' });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Prazna slika'))), 'image/png');
  });
};
