// Slika ždrijeba (PNG, širina 1080): grupe u dva stupca ili popis parova.
import { groupLetter } from './draw';
import { body, display, loadFonts } from './seasonImage';

const W = 1080;
const PAD = 60;
const GAP = 24;
const ROW = 58;

export const drawDrawImage = async ({ boxes, pairs, text }) => {
  await loadFonts();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  const columns = pairs ? 1 : 2;
  const cell = (W - 2 * PAD - (columns - 1) * GAP) / columns;
  const rows = [];
  for (let i = 0; i < boxes.length; i += columns) rows.push(boxes.slice(i, i + columns));
  const heightOf = (row) => (pairs ? 84 : 96 + Math.max(...row.map((names) => names.length)) * ROW + 16);
  const gap = pairs ? 12 : GAP;
  const H = Math.max(1080, 230 + rows.reduce((sum, row) => sum + heightOf(row) + gap, 0) + 90);
  canvas.width = W;
  canvas.height = H;

  const write = (value, x, y, { font, size, min = 24, width, color, align = 'left' }) => {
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

  for (let y = 0; y < H; y += 150) {
    ctx.fillStyle = (y / 150) % 2 ? '#174f30' : '#154a2c';
    ctx.fillRect(0, y, W, 150);
  }
  write(pairs ? text.pairsTitle : text.groupsTitle, PAD - 3, 168, { font: display, size: 124, width: W - 2 * PAD, color: '#fff' });

  let y = 230;
  rows.forEach((row, r) => {
    const height = heightOf(row);
    row.forEach((names, c) => {
      const x = PAD + c * (cell + GAP);
      const index = r * columns + c;
      ctx.fillStyle = '#f7faf6';
      ctx.fillRect(x, y, cell, height);
      if (pairs) {
        const [a, b] = names;
        write(`${index + 1}.`, x + 26, y + 57, { font: display, size: 42, width: 70, color: '#ad4300' });
        const half = (cell - 210) / 2;
        write(a, x + 100, y + 57, { font: display, size: 44, width: half, color: '#0c2416' });
        write(b === undefined ? text.free : b, x + cell - 26, y + 57, {
          font: display, size: 44, width: half, color: b === undefined ? '#4d6556' : '#0c2416', align: 'right',
        });
        if (b !== undefined) write('-', x + 100 + half + 42, y + 55, { font: display, size: 44, width: 30, color: '#4d6556', align: 'center' });
        return;
      }
      ctx.fillStyle = '#ff8a2b';
      ctx.fillRect(x, y, cell, 74);
      write(`${text.group} ${groupLetter(index)}`, x + 24, y + 54, { font: display, size: 48, width: cell - 48, color: '#0c2416' });
      names.forEach((name, i) => {
        write(name, x + 24, y + 126 + i * ROW, { font: (s) => body(s, 600), size: 34, width: cell - 48, color: '#0c2416' });
      });
    });
    y += height + gap;
  });

  write('statarena.app', PAD, H - 44, { font: display, size: 44, width: 400, color: '#fff' });
  write(text.title, W - PAD, H - 46, { font: body, size: 27, width: 500, color: '#d3e2d7', align: 'right' });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Prazna slika'))), 'image/png');
  });
};
