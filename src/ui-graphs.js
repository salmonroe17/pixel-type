// Pixel UI components: graphs. Bars, lines, pies and the rest, each a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, clamp, EASES } from './ui-kit.js';

const VAL = [42, 68, 35, 90, 57], DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const LOOP = 84;
const acc = (th, i) => th.acc[i % th.acc.length];
// The plot area every graph shares: dotted grid rows and two axis lines.
function axes(c, th, x, y, w, h, lines = 4) {
  for (let i = 0; i < lines; i++) for (let gx = x; gx < x + w; gx += 4) c.set(gx, y + Math.round((h * i) / lines), th.raised);
  c.rect(x - 2, y, 2, h + 2, th.line); c.rect(x - 2, y + h, w + 2, 2, th.line);
}
const grow = (k, i, gap = 3, len = 10, ease = 'out') => EASES[ease](ramp(k, 2 + i * gap, len));
const count = (v, p) => Math.round(v * clamp(p));

export const BARS = [
  piece('Rising columns', (c, f, th) => {
    const k = f % LOOP;
    axes(c, th, 24, 10, 204, 90);
    VAL.forEach((v, i) => {
      const g = grow(k, i), h = Math.round(v * 0.9 * g), x = 34 + i * 40, col = acc(th, i);
      c.rect(x + 3, 100 - h + 3, 26, Math.max(0, h - 3), th.ink);
      c.rect(x, 100 - h, 26, h, col); c.rect(x, 100 - h, 26, Math.min(h, 3), mix(col, th.light, 0.5));
      if (g >= 1) c.text(String(v), x + 13, 100 - h - 12, th.text, 'brick', 1, 0.5);
      c.text(DAYS[i], x + 13, 108, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Stacked blocks', (c, f, th) => {
    const k = f % LOOP;
    c.rect(20, 102, 204, 2, th.line);
    VAL.forEach((v, i) => {
      const blocks = Math.round(v / 9), x = 30 + i * 40, col = acc(th, i);
      for (let b = 0; b < blocks; b++) {
        const age = k - 2 - i * 2 - b * 3;
        if (age < 0) break;
        const y = Math.round(94 - b * 9 - 50 * (1 - EASES.bounce(ramp(age, 0, 8))));
        if (y < -8) continue;
        c.rect(x + 2, y + 2, 28, 7, th.ink); c.rect(x, y, 28, 7, col); c.rect(x, y, 28, 1, mix(col, th.light, 0.5));
      }
      c.text(DAYS[i], x + 14, 110, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Sideways race', (c, f, th) => {
    const k = f % LOOP, names = ['PIXEL', 'VOXEL', 'VECTOR', 'ASCII'], vals = [92, 71, 54, 30];
    names.forEach((name, i) => {
      const g = grow(k, i, 2, 16), w = Math.round(vals[i] * 1.5 * g), y = 12 + i * 28, col = acc(th, i);
      c.text(name, 50, y + 5, th.text, 'brick', 1, 1);
      c.rect(58, y + 3, w, 18, th.ink); c.rect(56, y, w, 18, col);
      c.check(56, y + 13, w, 5, mix(col, th.ink, 0.35), 1);
      if (g < 1 && blink(f, 2)) c.rect(56 + w, y, 3, 18, th.text);
      c.text(String(count(vals[i], g)), 62 + w, y + 5, th.text, 'brick');
    });
    c.rect(54, 8, 2, 112, th.line);
  }),
  piece('Stacked columns', (c, f, th) => {
    const k = f % LOOP, parts = [[20, 30, 15], [30, 25, 30], [15, 20, 10], [35, 30, 24], [25, 20, 18]];
    axes(c, th, 24, 10, 204, 90);
    parts.forEach((p, i) => {
      let y = 100;
      p.forEach((v, j) => {
        const h = Math.round(v * grow(k, i + j * 3, 3, 8));
        y -= h;
        c.rect(34 + i * 40, y, 26, h, acc(th, j));
        if (h > 2) c.rect(34 + i * 40, y, 26, 1, th.ink);
      });
      c.text(DAYS[i], 47 + i * 40, 108, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Side by side', (c, f, th) => {
    const k = f % LOOP, b = [55, 40, 62, 70, 84];
    axes(c, th, 24, 22, 204, 78);
    VAL.forEach((v, i) => {
      [v, b[i]].forEach((val, j) => {
        const h = Math.round(val * 0.78 * grow(k, i * 2 + j, 2, 8, 'back')), x = 30 + i * 40 + j * 15;
        c.rect(x + 2, 100 - h + 2, 13, Math.max(0, h - 2), th.ink); c.rect(x, 100 - h, 13, h, acc(th, j * 2));
      });
      c.text(DAYS[i], 45 + i * 40, 108, th.dim, 'brick', 1, 0.5);
    });
    c.rect(24, 6, 8, 8, acc(th, 0)); c.text('LAST', 36, 6, th.text, 'brick');
    c.rect(84, 6, 8, 8, acc(th, 2)); c.text('THIS', 96, 6, th.text, 'brick');
  }),
  piece('Up and down', (c, f, th) => {
    const k = f % LOOP, v = [30, -22, 44, -38, 16, 50];
    c.rect(16, 63, 208, 2, th.line);
    for (let gx = 16; gx < 224; gx += 4) { c.set(gx, 20, th.raised); c.set(gx, 108, th.raised); }
    v.forEach((val, i) => {
      const h = Math.round(Math.abs(val) * grow(k, i, 4, 6, 'back')), x = 26 + i * 34, col = val > 0 ? th.acc[3] : th.acc[1];
      c.rect(x + 2, (val > 0 ? 63 - h : 65) + 2, 22, h, th.ink);
      c.rect(x, val > 0 ? 63 - h : 65, 22, h, col);
      if (h >= Math.abs(val)) c.text(`${val > 0 ? '+' : '-'}${Math.abs(val)}`, x + 11, val > 0 ? 63 - h - 11 : 68 + h, col, 'brick', 1, 0.5);
    });
  }),
  piece('Podium', (c, f, th) => {
    const k = f % LOOP, spots = [[1, 'SECOND', 44, 2], [0, 'FIRST', 62, 0], [2, 'THIRD', 30, 4]];
    spots.forEach(([rank, name, height, col], i) => {
      const g = EASES.bounce(ramp(k, 4 + (2 - rank) * 10, 12)), h = Math.round(height * g), x = 30 + i * 62, colr = acc(th, col);
      c.rect(x + 3, 110 - h + 3, 56, h, th.ink); c.rect(x, 110 - h, 56, h, colr); c.rect(x, 110 - h, 56, 3, mix(colr, th.light, 0.5));
      if (h > 20) c.text(String(rank + 1), x + 28, 110 - h + 8, th.on(colr), th.display, 1, 0.5);
      if (g >= 1) {
        c.icon(rank ? 'medal' : 'trophy', x + 16, 110 - h - 28 - (rank === 0 && blink(f, 6) ? 2 : 0), rank ? th.text : th.acc[0], 2);
      }
      c.text(name, x + 28, 116, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Equaliser', (c, f, th) => {
    for (let i = 0; i < 16; i++) {
      const level = 2 + ((i * 7 + Math.floor(f / 2) * (3 + (i % 4))) % 11) + (i % 3), peak = Math.min(14, level + 2 - (f % 2));
      for (let b = 0; b < 14; b++) {
        const col = b < level ? (b > 10 ? th.acc[1] : b > 7 ? th.acc[0] : th.acc[3]) : th.raised;
        c.rect(12 + i * 14, 106 - b * 7, 11, 5, b === peak ? th.text : col);
      }
    }
  }),
];

// ---------- lines ----------

const SERIES = [12, 30, 24, 48, 40, 66, 58, 84];
const pt = (i, v, x0 = 28, w = 196, y0 = 100, k = 1) => [Math.round(x0 + (i * w) / (SERIES.length - 1)), Math.round(y0 - v * k)];
// Draws a series up to `upto` points (a fraction is a part-drawn segment) and returns where the pen is.
function drawSeries(c, data, upto, col, t = 2, stair = false) {
  let last = pt(0, data[0]);
  for (let i = 1; i < data.length && i - 1 < upto; i++) {
    const a = pt(i - 1, data[i - 1]), b = pt(i, data[i]), p = clamp(upto - (i - 1));
    const end = [Math.round(a[0] + (b[0] - a[0]) * p), Math.round(a[1] + (b[1] - a[1]) * p)];
    if (stair) { c.line(a[0], a[1], end[0], a[1], col, t); if (p >= 1) c.line(b[0], a[1], b[0], b[1], col, t); last = p >= 1 ? b : [end[0], a[1]]; } else { c.line(a[0], a[1], end[0], end[1], col, t); last = end; }
  }
  return last;
}
const pen = (k, n = SERIES.length - 1) => Math.min(n, Math.max(0, k - 4) / 5);
const months = (c, th) => ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A'].forEach((m, i) => c.text(m, pt(i, 0)[0], 108, th.dim, 'brick', 1, 0.5));

export const LINES = [
  piece('Drawn line', (c, f, th) => {
    const k = f % LOOP, upto = pen(k);
    axes(c, th, 24, 10, 204, 92); months(c, th);
    const [x, y] = drawSeries(c, SERIES, upto, th.acc[0]);
    SERIES.forEach((v, i) => { if (i <= upto) { const p = pt(i, v); c.rect(p[0] - 3, p[1] - 3, 7, 7, th.ink); c.rect(p[0] - 2, p[1] - 2, 5, 5, th.text); } });
    if (upto < SERIES.length - 1 && blink(f, 2)) c.rect(x - 2, y - 2, 5, 5, th.acc[1]);
  }),
  piece('Filled area', (c, f, th) => {
    const k = f % LOOP, upto = pen(k);
    axes(c, th, 24, 10, 204, 92); months(c, th);
    for (let i = 1; i < SERIES.length && i - 1 < upto; i++) {
      const a = pt(i - 1, SERIES[i - 1]), b = pt(i, SERIES[i]), p = clamp(upto - (i - 1));
      for (let x = a[0]; x <= a[0] + (b[0] - a[0]) * p; x++) { const y = Math.round(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); c.check(x, y, 1, 102 - y, th.acc[2], 2); c.check(x, y + 18, 1, Math.max(0, 84 - y), th.acc[2], 1); }
    }
    drawSeries(c, SERIES, upto, th.text);
  }),
  piece('Staircase', (c, f, th) => {
    const k = f % LOOP, upto = pen(k);
    axes(c, th, 24, 10, 204, 92); months(c, th);
    const [x, y] = drawSeries(c, SERIES, upto, th.acc[3], 3, true);
    c.rect(x - 3, y - 3, 8, 8, th.ink); c.rect(x - 4, y - 4, 8, 8, th.acc[0]);
    c.text(String(SERIES[Math.min(SERIES.length - 1, Math.floor(upto))]), Math.min(x + 8, 206), y - 14, th.text, 'brick');
  }),
  piece('Two lines', (c, f, th) => {
    const k = f % LOOP, upto = pen(k), other = [40, 36, 50, 34, 52, 44, 60, 50];
    axes(c, th, 24, 22, 204, 80); months(c, th);
    const a = drawSeries(c, other, upto, th.acc[1]), b = drawSeries(c, SERIES, upto, th.acc[2]);
    c.rect(a[0] - 2, a[1] - 2, 6, 6, th.acc[1]); c.rect(b[0] - 2, b[1] - 2, 6, 6, th.acc[2]);
    c.rect(24, 6, 8, 8, th.acc[2]); c.text('YOU', 36, 6, th.text, 'brick');
    c.rect(78, 6, 8, 8, th.acc[1]); c.text('THEM', 90, 6, th.text, 'brick');
    if (upto >= SERIES.length - 1 && blink(f, 6)) c.icon('crown', b[0] - 8, b[1] - 18, th.acc[0]);
  }),
  piece('To the moon', (c, f, th) => {
    const k = f % LOOP, upto = pen(k), data = [6, 10, 9, 16, 22, 34, 52, 88];
    for (let i = 0; i < 14; i++) if ((i + Math.floor(f / 6)) % 3) c.rect((i * 53) % 236, (i * 31) % 90, 2, 2, th.dim);
    c.rect(22, 102, 206, 2, th.line);
    const [x, y] = drawSeries(c, data, upto, th.acc[0], 3);
    for (let s = 1; s < 4; s++) if (blink(f + s, 2)) c.rect(x - 6 - s * 5, y + 6 + s * 4, 3, 3, th.acc[4 % th.acc.length]);
    c.icon('rocket', x - 4, y - 20, th.text, 2);
    c.text(`+${count(880, upto / 7)}%`, 24, 10, th.acc[3], th.head, 2);
  }),
  piece('Heartbeat', (c, f, th) => {
    const beat = [0, 0, 0, 0, -4, 0, 0, 6, -34, 30, -8, 0, 0, -6, -8, -6, 0, 0, 0, 0];
    box(c, 8, 8, 224, 112, th, { fill: th.ink, shadow: 'none' });
    for (let gx = 16; gx < 228; gx += 12) for (let gy = 16; gy < 116; gy += 12) c.set(gx, gy, th.line);
    const head = (f * 6) % 216;
    let py = 64;
    for (let x = 0; x < 216; x += 3) {
      const y = 64 + beat[Math.floor(x / 3) % beat.length], behind = (head - x + 216) % 216;
      if (behind < 150) c.line(12 + x - 3, py, 12 + x, y, behind < 60 ? th.acc[3] : th.dim, behind < 60 ? 2 : 1);
      py = y;
    }
    c.icon('heart', 204, 14, blink(f, 10) ? th.acc[1] : th.dim);
    c.text(String(72 + (Math.floor(f / 10) % 3)), 198, 16, th.acc[3], 'brick', 1, 1);
  }),
];

// ---------- pies ----------

const SHARES = [40, 25, 20, 15], SHARE_NAMES = ['GAMES', 'ART', 'CODE', 'MUSIC'];
// Slices sweep on one after another; `upto` is how much of the whole is drawn.
function slices(c, th, cx, cy, r, upto, r0 = 0, push = -1) {
  let a = 0;
  SHARES.forEach((s, i) => {
    const a1 = a + s / 100, end = Math.min(a1, upto), mid = (a + a1) * Math.PI, dx = i === push ? Math.round(Math.sin(mid) * 6) : 0, dy = i === push ? Math.round(-Math.cos(mid) * 6) : 0;
    c.wedge(cx + dx, cy + dy, r, a, end, acc(th, i), r0);
    a = a1;
  });
}
const sweep = (k) => Math.floor(clamp((k - 2) / 28) * 24) / 24;
function legend(c, th, x, y, k, gap = 24) {
  SHARES.forEach((s, i) => {
    if (k < 6 + i * 6) return;
    c.rect(x, y + i * gap, 10, 10, acc(th, i)); c.frame(x, y + i * gap, 10, 10, th.text);
    c.text(SHARE_NAMES[i], x + 16, y + i * gap, th.text, 'brick');
    c.text(`${s}%`, x + 16, y + i * gap + 11, th.dim, 'brick');
  });
}

export const PIES = [
  piece('Pie', (c, f, th) => {
    const k = f % LOOP;
    c.disc(70, 67, 50, th.ink); c.disc(66, 64, 50, th.raised);
    slices(c, th, 66, 64, 50, sweep(k));
    c.ring(66, 64, 51, th.text, 2);
    legend(c, th, 136, 16, k);
  }),
  piece('Donut', (c, f, th) => {
    const k = f % LOOP, p = sweep(k);
    c.disc(70, 67, 50, th.ink); c.disc(66, 64, 50, th.raised);
    slices(c, th, 66, 64, 50, p, 30);
    c.disc(66, 64, 29, th.bg);
    c.text(String(count(100, p)), 66, 54, th.text, th.head, 2, 0.5);
    c.text('%', 66, 78, th.dim, 'brick', 1, 0.5);
    legend(c, th, 136, 16, k);
  }),
  piece('Slice pulled out', (c, f, th) => {
    const k = f % LOOP;
    slices(c, th, 66, 66, 46, sweep(k), 0, k > 40 && blink(f, 12) ? 0 : -1);
    if (k > 40) {
      c.text(`${SHARES[0]}%`, 136, 30, th.acc[0], th.display, 2);
      c.text('OF THE TIME IS', 136, 70, th.dim, 'brick');
      c.text(SHARE_NAMES[0], 136, 86, th.text, th.head, 2);
    }
  }),
  piece('Gauge', (c, f, th) => {
    const k = f % LOOP, v = clamp(EASES.back(ramp(k, 4, 18)) * 0.72 + (k > 24 && blink(f, 4) ? 0.01 : 0), 0, 1);
    [th.acc[3], th.acc[0], th.acc[1]].forEach((col, i) => c.wedge(120, 84, 76, 0.75 + i / 6 + 0.004, 0.75 + (i + 1) / 6 - 0.004, col, 54));
    c.wedge(120, 84, 52, 0.75, 1.25, th.raised, 0);
    const a = (0.75 + v * 0.5) * Math.PI * 2;
    c.line(120, 84, 120 + Math.sin(a) * 62, 84 - Math.cos(a) * 62, th.text, 3);
    c.disc(120, 84, 7, th.text); c.disc(120, 84, 3, th.ink);
    c.rect(36, 86, 168, 2, th.line);
    c.text(`${count(72, ramp(k, 4, 18))}`, 120, 100, th.text, th.head, 2, 0.5);
    c.text('SLOW', 40, 96, th.dim, 'brick', 1, 0.5); c.text('FAST', 200, 96, th.dim, 'brick', 1, 0.5);
  }),
  piece('Waffle', (c, f, th) => {
    const k = f % LOOP, shown = Math.min(100, (k - 2) * 4);
    let n = 0;
    const owner = SHARES.flatMap((s, i) => new Array(s).fill(i));
    for (let y = 9; y >= 0; y--) for (let x = 0; x < 10; x++, n++) {
      const col = n < shown ? acc(th, owner[n]) : th.raised;
      c.rect(12 + x * 11 + 1, 10 + y * 11 + 1, 9, 9, th.ink); c.rect(12 + x * 11, 10 + y * 11, 9, 9, n === shown - 1 ? th.text : col);
    }
    legend(c, th, 136, 16, k);
  }),
  piece('Rings', (c, f, th) => {
    const k = f % LOOP, goals = [0.82, 0.64, 0.45], names = ['MOVE', 'MAKE', 'REST'];
    goals.forEach((g, i) => {
      const r = 50 - i * 14, p = g * EASES.out(ramp(k, 2 + i * 6, 16));
      c.wedge(62, 64, r, 0, 1, th.raised, r - 10);
      c.wedge(62, 64, r, 0, Math.floor(p * 32) / 32, acc(th, i), r - 10);
      c.rect(132, 24 + i * 30, 8, 8, acc(th, i));
      c.text(names[i], 146, 18 + i * 30, th.text, 'brick');
      c.text(`${count(g * 100, ramp(k, 2 + i * 6, 16))}%`, 146, 30 + i * 30, acc(th, i), th.head);
    });
  }),
];

// ---------- the rest ----------

export function poly(c, pts, col, check = false) {
  const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); });
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) { const x = Math.round(xs[i]), w = Math.round(xs[i + 1]) - x + 1; if (check) c.check(x, y, w, 1, col, 1); else c.rect(x, y, w, 1, col); }
  }
}

export const MORE_GRAPHS = [
  piece('Scatter', (c, f, th) => {
    const k = f % LOOP;
    axes(c, th, 24, 10, 204, 92);
    for (let i = 0; i < 22; i++) {
      if (k < 2 + i) break;
      const x = 34 + ((i * 47) % 180), y = 94 - Math.round((x - 34) * 0.38) - ((i * 29) % 26) + 12, r = k - 2 - i < 2 ? 4 : 2;
      c.rect(x - r + 1, y - r + 1, r * 2, r * 2, th.ink); c.rect(x - r, y - r, r * 2, r * 2, acc(th, i % 3));
    }
    if (k > 30) c.line(30, 98, 30 + Math.min(190, (k - 30) * 12), 98 - Math.min(190, (k - 30) * 12) * 0.38, th.text, 2);
  }),
  piece('Radar', (c, f, th) => {
    const k = f % LOOP, names = ['ART', 'CODE', 'SOUND', 'STORY', 'SPEED'], vals = [0.9, 0.7, 0.5, 0.8, 0.6], g = EASES.back(ramp(k, 4, 12));
    const at = (i, r) => [120 + Math.sin((i / 5) * Math.PI * 2) * r, 66 - Math.cos((i / 5) * Math.PI * 2) * r];
    for (const r of [16, 32, 48]) for (let i = 0; i < 5; i++) { const a = at(i, r), b = at(i + 1, r); c.line(a[0], a[1], b[0], b[1], th.raised); }
    for (let i = 0; i < 5; i++) { const a = at(i, 48); c.line(120, 66, a[0], a[1], th.line); const l = at(i, 58); c.text(names[i], l[0], l[1] - 4, th.dim, 'brick', 1, l[0] < 110 ? 1 : l[0] > 130 ? 0 : 0.5); }
    const shape = vals.map((v, i) => at(i, 48 * v * g));
    poly(c, shape, th.acc[2], true);
    shape.forEach((a, i) => { const b = shape[(i + 1) % 5]; c.line(a[0], a[1], b[0], b[1], th.acc[0], 2); });
    shape.forEach((a) => c.rect(Math.round(a[0]) - 2, Math.round(a[1]) - 2, 5, 5, th.text));
  }),
  piece('Heat grid', (c, f, th) => {
    const k = f % LOOP, shades = [th.raised, mix(th.raised, th.acc[3], 0.4), mix(th.raised, th.acc[3], 0.75), th.acc[3]];
    ['M', 'W', 'F'].forEach((d, i) => c.text(d, 10, 24 + i * 26, th.dim, 'brick'));
    for (let x = 0; x < 16; x++) for (let y = 0; y < 7; y++) {
      if (k < x * 2 + 2) continue;
      const level = (x * 5 + y * 3 + ((x * y) % 4)) % 4, scan = Math.floor(f / 2) % 24 === x + y;
      c.rect(24 + x * 13, 18 + y * 13, 11, 11, scan ? th.text : shades[level]);
    }
    c.text('LESS', 24, 114, th.dim, 'brick'); shades.forEach((s, i) => c.rect(58 + i * 12, 114, 10, 8, s)); c.text('MORE', 110, 114, th.dim, 'brick');
  }),
  piece('Pictograph', (c, f, th) => {
    const k = f % LOOP, lit = Math.min(7, Math.floor((k - 4) / 3));
    for (let i = 0; i < 10; i++) {
      const on = i < lit, hopUp = i === lit - 1 && k < 30 ? 3 : 0;
      c.icon('user', 12 + i * 22 + 1, 21 - hopUp, th.ink, 2); c.icon('user', 10 + i * 22, 18 - hopUp, on ? th.acc[0] : th.raised, 2);
    }
    c.text(`${Math.max(0, lit)} OUT OF 10`, 120, 62, th.text, th.head, 2, 0.5);
    c.text('viewers watch to the end', 120, 96, th.dim, 'gummy', 1, 0.5);
  }),
  piece('Funnel', (c, f, th) => {
    const k = f % LOOP, stages = [['VIEWS', 1000, 160], ['CLICKS', 420, 120], ['LIKES', 180, 84], ['SUBS', 60, 52]];
    stages.forEach(([name, v, w], i) => {
      const g = EASES.out(ramp(k, 2 + i * 8, 8)), ww = Math.round(w * g), y = 10 + i * 28, col = acc(th, i);
      c.rect(122 - ww / 2, y + 3, ww, 22, th.ink); c.rect(120 - ww / 2, y, ww, 22, col);
      if (g >= 1) { c.text(name, 120, y + 3, th.on(col), 'brick', 1, 0.5); c.text(String(v), 120 + w / 2 + 8, y + 6, th.text, 'brick'); }
      if (i < 3 && g >= 1) c.icon('chevronDown', 114, y + 20 + (blink(f, 4) ? 1 : 0), th.dim);
    });
  }),
  piece('Versus', (c, f, th) => {
    const k = f % LOOP, share = 0.5 + 0.14 * EASES.back(ramp(k, 10, 14)) + (k > 24 && blink(f, 6) ? 0.01 : 0), w = Math.round(208 * share);
    c.text('CATS', 16, 12, th.acc[1], th.head, 2); c.text('DOGS', 224, 12, th.acc[2], th.head, 2, 1);
    c.rect(19, 51, 208, 30, th.ink);
    c.rect(16, 48, w, 30, th.acc[1]); c.rect(16 + w, 48, 208 - w, 30, th.acc[2]);
    c.check(16, 70, 208, 8, th.ink, 1);
    c.rect(14 + w, 44, 4, 38, th.text);
    c.icon('cat', 22, 51, th.on(th.acc[1]), 2); c.icon('dog', 194, 51, th.on(th.acc[2]), 2);
    c.text(`${Math.round(share * 100)}%`, 16, 90, th.text, th.head, 2); c.text(`${100 - Math.round(share * 100)}%`, 224, 90, th.text, th.head, 2, 1);
  }),
  piece('Tank', (c, f, th) => {
    const k = f % LOOP, level = Math.round(84 * 0.78 * EASES.out(ramp(k, 2, 24)));
    box(c, 30, 10, 60, 108, th, { fill: th.ink, border: 'thick', line: th.text });
    c.rect(36, 112 - level, 48, level, th.acc[2]);
    for (let x = 0; x < 48; x += 4) c.rect(36 + x, 112 - level - (((x >> 2) + Math.floor(f / 2)) % 2 ? 2 : 0), 4, 2, mix(th.acc[2], th.light, 0.5));
    for (let b = 0; b < 3; b++) { const by = 108 - ((f * 2 + b * 17) % Math.max(8, level)); if (by > 112 - level + 4) c.rect(44 + b * 14, by, 2, 2, th.light); }
    for (let t = 0; t <= 4; t++) c.rect(92, 112 - t * 21, 6, 1, th.line);
    c.text(`${count(78, ramp(k, 2, 24))}%`, 112, 30, th.acc[2], th.display, 2);
    c.text('TANK FULL', 112, 74, th.text, th.head);
    c.text('and rising', 112, 92, th.dim);
  }),
  piece('Bubbles', (c, f, th) => {
    const k = f % LOOP, list = [[52, 66, 34, 'PLAY'], [122, 44, 24, 'MAKE'], [170, 84, 28, 'WATCH'], [212, 34, 14, '']];
    list.forEach(([x, y, r, name], i) => {
      const g = EASES.back(ramp(k, 2 + i * 6, 8)), rr = Math.max(0, Math.round(r * g)), bob = blink(f + i * 3, 12) ? 1 : 0;
      if (!rr) return;
      c.disc(x + 3, y + 3 + bob, rr, th.ink); c.disc(x, y + bob, rr, acc(th, i)); c.ring(x, y + bob, rr, th.text, 2);
      c.rect(x - Math.round(rr * 0.5), y + bob - Math.round(rr * 0.6), Math.max(2, rr >> 2), Math.max(2, rr >> 3), th.light);
      if (g >= 1 && name) c.text(name, x, y + bob - 4, th.on(acc(th, i)), 'brick', 1, 0.5);
    });
  }),
];
