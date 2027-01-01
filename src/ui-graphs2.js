// Pixel UI components: the second set of graphs. More bars, lines and pies, and the data pictures
// that are none of those (treemap, calendar, flow and so on). Each is a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, clamp, EASES } from './ui-kit.js';
import { poly } from './ui-graphs.js';

const VAL = [42, 68, 35, 90, 57], DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const NAMES = ['PIXEL', 'VOXEL', 'VECTOR', 'ASCII'];
const LOOP = 84;
const acc = (th, i) => th.acc[i % th.acc.length];
function axes(c, th, x, y, w, h, lines = 4) {
  for (let i = 0; i < lines; i++) for (let gx = x; gx < x + w; gx += 4) c.set(gx, y + Math.round((h * i) / lines), th.raised);
  c.rect(x - 2, y, 2, h + 2, th.line); c.rect(x - 2, y + h, w + 2, 2, th.line);
}
const grow = (k, i, gap = 3, len = 10, ease = 'out') => EASES[ease](ramp(k, 2 + i * gap, len));
const count = (v, p) => Math.round(v * clamp(p));
// The same scatter of numbers every frame, so nothing jitters.
const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
// A line of square dashes.
function dash(c, x0, y0, x1, y1, col, gap = 6) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap));
  for (let i = 0; i <= n; i++) c.rect(Math.round(x0 + ((x1 - x0) * i) / n) - 1, Math.round(y0 + ((y1 - y0) * i) / n) - 1, 2, 2, col);
}
const bar = (c, th, x, y, w, h, col) => { if (w < 1 || h < 1) return; c.rect(x, y, w, h, col); c.rect(x, y, w, Math.min(h, 2), mix(col, th.light, 0.5)); };

export const BARS2 = [
  piece('Lollipops', (c, f, th) => {
    const k = f % LOOP;
    axes(c, th, 24, 10, 204, 90);
    VAL.forEach((v, i) => {
      const g = grow(k, i, 3, 10, 'back'), h = Math.max(0, Math.round(v * 0.85 * g)), x = 47 + i * 40, col = acc(th, i);
      c.rect(x - 1, 100 - h, 3, h, th.dim);
      c.disc(x + 2, 102 - h, 7, th.ink); c.disc(x, 100 - h, 7, col); c.rect(x - 4, 96 - h, 2, 2, th.light);
      c.text(DAYS[i], x, 108, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Left and right', (c, f, th) => {
    const k = f % LOOP, vals = [38, -24, 52, -44, 18];
    c.rect(119, 8, 2, 104, th.line);
    vals.forEach((v, i) => {
      const g = grow(k, i), w = Math.round(Math.abs(v) * 1.5 * g), y = 12 + i * 20, up = v > 0, col = up ? th.acc[3] : th.acc[1];
      bar(c, th, up ? 121 : 119 - w, y, w, 12, col);
      c.text(DAYS[i], up ? 114 : 126, y + 3, th.dim, 'brick', 1, up ? 1 : 0);
      if (g >= 1) c.text(String(Math.abs(v)), up ? 125 + w : 115 - w, y + 3, th.text, 'brick', 1, up ? 0 : 1);
    });
  }),
  piece('High and low', (c, f, th) => {
    const k = f % LOOP, R = [[20, 55], [35, 80], [15, 45], [50, 92], [30, 70]];
    axes(c, th, 24, 10, 204, 90);
    R.forEach(([lo, hi], i) => {
      const g = grow(k, i), x = 34 + i * 40, col = acc(th, i), mid = (lo + hi) / 2, a = mid - (mid - lo) * g, b = mid + (hi - mid) * g;
      const y0 = Math.round(100 - b * 0.88), h = Math.max(2, Math.round((b - a) * 0.88));
      c.rect(x + 3, y0 + 3, 26, h, th.ink); bar(c, th, x, y0, 26, h, col); c.rect(x, y0 + h - 2, 26, 2, mix(col, th.ink, 0.4));
      if (g >= 1) { c.text(String(hi), x + 13, y0 - 10, th.text, 'brick', 1, 0.5); c.text(String(lo), x + 13, y0 + h + 4, th.dim, 'brick', 1, 0.5); }
    });
  }),
  piece('Hit the target', (c, f, th) => {
    const k = f % LOOP, rows = [['VIEWS', 82, 70], ['LIKES', 54, 60], ['SHARES', 66, 50], ['SUBS', 38, 45]];
    rows.forEach(([name, v, t], i) => {
      const y = 12 + i * 28, g = grow(k, i, 4, 14), w = Math.round(v * 1.5 * g), hit = v >= t && g >= 1;
      c.text(name, 8, y + 5, th.text, 'brick'); c.rect(64, y, 150, 16, th.raised);
      bar(c, th, 64, y + 4, w, 8, hit ? th.acc[3] : th.acc[0]);
      c.rect(64 + Math.round(t * 1.5), y - 3, 2, 22, th.text);
      if (hit && blink(f, 6)) c.icon('check', 220, y + 2, th.acc[3]); else if (g >= 1 && !hit) c.icon('xmark', 220, y + 2, th.acc[1]);
    });
  }),
  piece('Bell curve', (c, f, th) => {
    const k = f % LOOP;
    c.rect(16, 102, 208, 2, th.line);
    for (let i = 0; i < 17; i++) {
      const d = i - 8, g = EASES.out(ramp(k, 2 + Math.abs(d) * 2, 8)), h = Math.round(Math.exp(-(d * d) / 18) * 84 * g);
      bar(c, th, 19 + i * 12, 102 - h, 10, h, Math.abs(d) <= 2 ? th.acc[0] : th.acc[2]);
    }
    if (k > 24) for (let y = 6; y < 102; y += 4) c.rect(119, y, 2, 2, th.text);
    c.text('LOW', 20, 110, th.dim, 'brick'); c.text('AVERAGE', 120, 110, th.text, 'brick', 1, 0.5); c.text('HIGH', 222, 110, th.dim, 'brick', 1, 1);
  }),
  piece('Waterfall', (c, f, th) => {
    const k = f % LOOP, steps = [['START', 40], ['ADS', 25], ['SHOP', 18], ['COST', -30], ['END', 0]], Y = (v) => Math.round(100 - v * 0.9);
    axes(c, th, 24, 10, 204, 90);
    let run = 0;
    steps.forEach(([name, d], i) => {
      const last = i === steps.length - 1, from = last ? 0 : run, to = last ? run : run + d, g = grow(k, i, 6, 8), x = 34 + i * 40;
      const top = Math.max(from, to), bot = Math.min(from, to), h = Math.round((top - bot) * 0.9 * g);
      const col = last ? th.acc[2] : d < 0 ? th.acc[1] : i ? th.acc[3] : th.acc[0];
      bar(c, th, x, d < 0 && !last ? Y(top) : Y(bot) - h, 26, h, col);
      if (g >= 1 && !last) for (let gx = x + 26; gx < x + 40; gx += 2) c.set(gx, Y(to), th.dim);
      if (g >= 1) c.text(String(last ? to : Math.abs(d)), x + 13, Y(top) - 10, d < 0 ? th.acc[1] : th.text, 'brick', 1, 0.5);
      c.text(name, x + 13, 108, th.dim, 'brick', 1, 0.5);
      if (!last) run = to;
    });
  }),
  piece('Block towers', (c, f, th) => {
    const k = f % LOOP;
    c.rect(12, 106, 216, 2, th.line);
    VAL.forEach((v, i) => {
      const g = grow(k, i, 3, 12, 'bounce'), h = Math.round(v * 0.8 * g), x = 24 + i * 42, col = acc(th, i), y = 106 - h;
      if (h < 1) return;
      c.rect(x, y, 22, h, col);
      poly(c, [[x, y], [x + 8, y - 6], [x + 30, y - 6], [x + 22, y]], mix(col, th.light, 0.5));
      poly(c, [[x + 22, y], [x + 30, y - 6], [x + 30, 100], [x + 22, 106]], mix(col, th.ink, 0.45));
      if (g >= 1) c.text(String(v), x + 15, y - 18, th.text, 'brick', 1, 0.5);
      c.text(DAYS[i], x + 13, 112, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Back to back', (c, f, th) => {
    const k = f % LOOP, L = [30, 52, 70, 58, 36], R = [26, 60, 64, 44, 30], ages = ['50', '40', '30', '20', '10'];
    c.text('THEN', 60, 6, th.acc[2], 'brick', 1, 0.5); c.text('NOW', 180, 6, th.acc[1], 'brick', 1, 0.5);
    ages.forEach((a, i) => {
      const y = 22 + i * 20, g = grow(k, i), wl = Math.round(L[i] * 1.2 * g), wr = Math.round(R[i] * 1.2 * g);
      bar(c, th, 106 - wl, y, wl, 14, th.acc[2]); bar(c, th, 134, y, wr, 14, th.acc[1]);
      c.text(a, 120, y + 3, th.text, 'brick', 1, 0.5);
    });
  }),
  piece('Icon toppers', (c, f, th) => {
    const k = f % LOOP, icons = ['flame', 'heart', 'star', 'bolt', 'gem'];
    c.rect(16, 104, 208, 2, th.line);
    VAL.forEach((v, i) => {
      const g = grow(k, i, 3, 10, 'back'), h = Math.max(0, Math.round(v * 0.75 * g)), x = 30 + i * 40, col = acc(th, i), hop = g >= 1 && blink(f + i * 2, 8) ? 2 : 0;
      c.rect(x, 104 - h, 20, h, col); c.check(x, 104 - h, 20, h, mix(col, th.ink, 0.3), 2);
      c.icon(icons[i], x + 4, 104 - h - 15 - hop, col);
      c.text(DAYS[i], x + 10, 110, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Dot stacks', (c, f, th) => {
    const k = f % LOOP, N = [4, 7, 3, 8, 6];
    c.rect(16, 104, 208, 2, th.line);
    let n = 0;
    N.forEach((v, i) => {
      const x = 40 + i * 40, col = acc(th, i);
      for (let j = 0; j < v; j++) { n++; if (k < n * 1.5) continue; c.disc(x, 97 - j * 11, 4, col); c.set(x - 2, 95 - j * 11, th.light); c.set(x - 1, 95 - j * 11, th.light); }
      if (k > 48) c.text(String(v), x, 97 - v * 11 - 5, th.text, 'brick', 1, 0.5);
      c.text(DAYS[i], x, 110, th.dim, 'brick', 1, 0.5);
    });
  }),
];

export const LINES2 = [
  piece('Candles', (c, f, th) => {
    const k = f % LOOP, C = [[30, 50, 24, 56], [50, 44, 38, 58], [44, 66, 40, 72], [66, 60, 52, 74], [60, 84, 56, 90], [84, 76, 68, 92], [76, 95, 70, 99]], Y = (v) => Math.round(100 - v * 0.88);
    axes(c, th, 24, 10, 204, 90);
    C.forEach(([o, cl, lo, hi], i) => {
      if (k < 2 + i * 4) return;
      const x = 38 + i * 27, col = cl >= o ? th.acc[3] : th.acc[1];
      c.rect(x + 5, Y(hi), 2, Y(lo) - Y(hi), col); c.rect(x, Y(Math.max(o, cl)), 12, Math.max(2, Math.abs(Y(o) - Y(cl))), col);
    });
    if (k > 32) { for (let x = 24; x < 228; x += 4) c.set(x, Y(95), th.text); if (blink(f, 8)) c.text('NEW HIGH', 30, Y(95) - 10, th.acc[3], 'brick'); }
  }),
  piece('Before and after', (c, f, th) => {
    const k = f % LOOP, rows = [[30, 88], [58, 36], [80, 62], [12, 48]], p = EASES.out(ramp(k, 8, 20));
    c.rect(70, 8, 2, 102, th.line); c.rect(168, 8, 2, 102, th.line);
    c.text('BEFORE', 71, 114, th.dim, 'brick', 1, 0.5); c.text('AFTER', 169, 114, th.dim, 'brick', 1, 0.5);
    rows.forEach(([a, b], i) => {
      const col = acc(th, i), y0 = 104 - a, y1 = 104 - b;
      c.line(71, y0, 71 + Math.round(98 * p), Math.round(y0 + (y1 - y0) * p), col, 2); c.disc(71, y0, 4, col);
      c.text(NAMES[i], 62, y0 - 3, th.text, 'brick', 1, 1);
      if (p >= 1) { c.disc(169, y1, 4, col); c.text(String(b), 178, y1 - 3, col, 'brick'); }
    });
  }),
  piece('Rank swap', (c, f, th) => {
    const k = f % LOOP, R = [[1, 2, 2, 3, 4], [2, 1, 1, 1, 1], [3, 4, 3, 2, 2], [4, 3, 4, 4, 3]], shown = clamp(Math.floor((k - 2) / 6) + 1, 0, 5), Y = (v) => -4 + v * 24, X = (w) => 20 + w * 34;
    for (let w = 0; w < 5; w++) c.text(`W${w + 1}`, X(w), 112, th.dim, 'brick', 1, 0.5);
    R.forEach((r, i) => { for (let w = 1; w < shown; w++) c.line(X(w - 1), Y(r[w - 1]), X(w), Y(r[w]), acc(th, i), 3); });
    R.forEach((r, i) => {
      const col = acc(th, i);
      for (let w = 0; w < shown; w++) { c.disc(X(w), Y(r[w]), 8, col); c.text(String(r[w]), X(w) + 1, Y(r[w]) - 3, th.on(col), 'brick', 1, 0.5); }
      if (shown === 5) c.text(NAMES[i], 172, Y(r[4]) - 3, col, 'brick');
    });
  }),
  piece('Layered area', (c, f, th) => {
    const k = f % LOOP, A = [[10, 14, 12, 20, 26, 30, 34], [8, 10, 16, 18, 20, 26, 30], [6, 10, 8, 14, 18, 16, 22]], X = (i) => 24 + i * 34;
    axes(c, th, 24, 10, 204, 90);
    let base = new Array(7).fill(0);
    const tops = A.map((a) => { base = base.map((b, i) => b + a[i]); return [...base]; });
    for (let l = 2; l >= 0; l--) {
      poly(c, [...tops[l].map((v, i) => [X(i), 100 - v]), [X(6), 100], [X(0), 100]], acc(th, l));
      tops[l].forEach((v, i) => { if (i) c.line(X(i - 1), 100 - tops[l][i - 1], X(i), 100 - v, th.ink, 1); });
    }
    const cut = 24 + Math.round(204 * ramp(k, 2, 24));
    c.rect(cut, 8, 240 - cut, 92, th.bg);
    if (k > 30) ['LIVE', 'SHORTS', 'VIDEOS'].forEach((n, i) => { c.rect(30, 15 + i * 14, 7, 7, acc(th, 2 - i)); c.text(n, 42, 14 + i * 14, th.text, 'brick'); });
  }),
  piece('Spark grid', (c, f, th) => {
    const k = f % LOOP, S = [['VIEWS', '48K', [3, 5, 4, 7, 6, 9, 11]], ['LIKES', '9K', [6, 5, 7, 6, 8, 7, 9]], ['SUBS', '2K', [2, 2, 3, 5, 4, 8, 10]], ['SKIPS', '4K', [9, 8, 8, 6, 7, 4, 3]]];
    S.forEach(([name, val, d], i) => {
      const x = 8 + (i % 2) * 116, y = 6 + Math.floor(i / 2) * 60, col = acc(th, i);
      if (k < 2 + i * 4) return;
      box(c, x, y, 108, 52, th);
      c.text(name, x + 8, y + 8, th.dim, 'brick'); c.text(val, x + 100, y + 8, col, 'brick', 1, 1);
      const n = Math.ceil(7 * ramp(k, 6 + i * 4, 12));
      for (let j = 1; j < n; j++) c.line(x + 12 + (j - 1) * 14, y + 44 - d[j - 1] * 2, x + 12 + j * 14, y + 44 - d[j] * 2, col, 2);
      if (n === 7 && blink(f, 6)) c.disc(x + 96, y + 44 - d[6] * 2, 3, th.text);
    });
  }),
  piece('Forecast', (c, f, th) => {
    const k = f % LOOP, D = [20, 28, 24, 38, 44, 52, 62, 74, 88], X = (i) => 34 + i * 23, Y = (v) => 100 - Math.round(v * 0.9);
    axes(c, th, 24, 10, 204, 90);
    const n = clamp(Math.floor((k - 2) / 3), 0, 6), m = clamp(Math.floor((k - 26) / 5), 0, 3);
    if (m >= 3) poly(c, [[X(5), Y(52)], [X(8), Y(88) - 8], [X(8), Y(88) + 18]], th.raised, true);
    for (let i = 1; i < n; i++) c.line(X(i - 1), Y(D[i - 1]), X(i), Y(D[i]), th.acc[0], 3);
    for (let i = 6; i < 6 + m; i++) dash(c, X(i - 1), Y(D[i - 1]), X(i), Y(D[i]), th.acc[2], 5);
    if (n >= 6) { for (let y = 12; y < 100; y += 4) c.set(X(5), y, th.dim); c.text('NOW', X(5), 106, th.text, 'brick', 1, 0.5); }
    if (m >= 3) { c.text('NEXT', X(8), 106, th.acc[2], 'brick', 1, 0.5); if (blink(f, 6)) c.disc(X(8), Y(88), 4, th.acc[2]); }
  }),
  piece('Sound wave', (c, f, th) => {
    const head = f % 36;
    for (let i = 0; i < 36; i++) {
      const v = Math.abs(Math.sin(i * 0.7 + Math.floor(f / 2) * 0.9) * Math.sin(i * 0.23 + 1)), h = 2 + Math.round(v * 44);
      c.rect(13 + i * 6, 64 - h, 4, h * 2, i < head ? th.acc[0] : th.dim);
    }
    c.rect(11 + head * 6, 8, 2, 112, th.text);
  }),
];

const SHARE = [['VIDEO', 50], ['SHORTS', 30], ['LIVE', 20]];
export const PIES2 = [
  piece('Half donut', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 4, 20));
    c.wedge(120, 96, 84, 0.75, 1.25, th.raised, 54); c.wedge(120, 96, 84, 0.75, 0.75 + 0.34 * p, th.acc[0], 54);
    c.rect(30, 97, 180, 2, th.line);
    c.text(`${count(68, p)}%`, 120, 62, th.text, th.head, 2, 0.5);
    c.text('OF THE WAY THERE', 120, 106, th.dim, 'brick', 1, 0.5);
  }),
  piece('Rose', (c, f, th) => {
    const k = f % LOOP, V = [44, 30, 54, 36, 48, 26, 40, 32];
    c.ring(64, 64, 57, th.raised, 1); c.ring(64, 64, 30, th.raised, 1);
    V.forEach((v, i) => { const g = EASES.back(ramp(k, 2 + i * 3, 8)); if (g > 0.1) c.wedge(64, 64, Math.round(v * g), i / 8 + 0.006, (i + 1) / 8 - 0.006, acc(th, i), 6); });
    c.text('BEST DAY', 136, 26, th.dim, 'brick');
    if (k > 28) { c.text('WED', 136, 42, th.acc[2], th.head, 2); c.text('54 POSTS', 136, 84, th.text, 'brick'); }
  }),
  piece('Sunburst', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 2, 16)), q = EASES.out(ramp(k, 14, 16)), OUT = [[0.3, 0.2], [0.12, 0.1, 0.08], [0.2]];
    let a = 0;
    SHARE.forEach(([name, s], i) => {
      c.wedge(64, 64, 34, a * p + 0.005, (a + s / 100) * p - 0.005, acc(th, i), 14);
      let b = a;
      OUT[i].forEach((o, j) => { c.wedge(64, 64, 56, b * q + 0.005, (b + o) * q - 0.005, mix(acc(th, i), j % 2 ? th.ink : th.light, 0.3), 37); b += o; });
      a += s / 100;
      if (k > 12 + i * 6) { c.rect(136, 26 + i * 30, 10, 10, acc(th, i)); c.text(name, 152, 22 + i * 30, th.text, 'brick'); c.text(`${s}%`, 152, 35 + i * 30, th.dim, 'brick'); }
    });
  }),
  piece('Slices left', (c, f, th) => {
    const k = f % LOOP, left = 8 - Math.min(8, Math.floor(k / 8));
    c.disc(64, 64, 55, th.raised);
    for (let i = 8 - left; i < 8; i++) {
      c.wedge(64, 64, 52, i / 8 + 0.008, (i + 1) / 8 - 0.008, th.acc[0]); c.wedge(64, 64, 52, i / 8 + 0.008, (i + 1) / 8 - 0.008, th.acc[4], 45);
      const a = ((i + 0.5) / 8) * Math.PI * 2; c.disc(64 + Math.round(Math.sin(a) * 28), 64 - Math.round(Math.cos(a) * 28), 4, th.acc[1]);
    }
    if (left) { c.text(String(left), 136, 26, th.text, th.head, 3); c.text('OF 8 LEFT', 136, 84, th.dim, 'brick'); } else if (blink(f, 6)) c.text('ALL GONE', 136, 56, th.acc[1], 'brick', 2);
  }),
  piece('Then and now', (c, f, th) => {
    const k = f % LOOP;
    [[62, 30, 2, 'THEN'], [178, 72, 18, 'NOW']].forEach(([x, v, at, name], i) => {
      const g = EASES.out(ramp(k, at, 14));
      c.disc(x + 3, 55, 40, th.ink); c.disc(x, 52, 40, th.raised); c.wedge(x, 52, 40, 0, (v / 100) * g, acc(th, i)); c.ring(x, 52, 41, th.text, 2);
      c.disc(x, 52, 15, th.bg); c.text(`${count(v, g)}%`, x + 1, 49, th.text, 'brick', 1, 0.5);
      c.text(name, x, 104, th.dim, 'brick', 1, 0.5);
    });
    c.icon('arrowRight', 114, 46, blink(f, 8) ? th.text : th.dim);
  }),
  piece('Dial trio', (c, f, th) => {
    const k = f % LOOP;
    [[44, 82, 'WATCHED'], [120, 45, 'LIKED'], [196, 27, 'SHARED']].forEach(([x, v, name], i) => {
      const g = EASES.out(ramp(k, 2 + i * 8, 14));
      c.wedge(x, 52, 32, 0, 1, th.raised, 21); c.wedge(x, 52, 32, 0, (v / 100) * g, acc(th, i), 21);
      c.text(String(count(v, g)), x + 1, 49, th.text, 'brick', 1, 0.5);
      c.text(name, x, 98, th.dim, 'brick', 1, 0.5);
    });
  }),
];

export const GRAPHS2 = [
  piece('Treemap', (c, f, th) => {
    const k = f % LOOP, R = [[8, 8, 120, 112, 'VIDEOS', '48'], [132, 8, 100, 64, 'SHORTS', '27'], [132, 76, 56, 44, 'LIVE', '15'], [192, 76, 40, 44, 'ADS', '10']];
    R.forEach(([x, y, w, h, name, v], i) => {
      const g = clamp(EASES.out(ramp(k, 2 + i * 5, 8)));
      if (g <= 0) return;
      const ww = Math.round(w * g), hh = Math.round(h * g), col = acc(th, i), on = th.on(col);
      c.rect(x + Math.round((w - ww) / 2), y + Math.round((h - hh) / 2), ww, hh, col);
      if (g >= 1) { c.rect(x, y, w, 3, mix(col, th.light, 0.5)); c.text(name, x + 6, y + 8, on, 'brick'); c.text(v, x + 6, y + 20, on, 'brick', i ? 2 : 4); }
    });
  }),
  piece('Calendar', (c, f, th) => {
    const k = f % LOOP;
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => c.text(d, 29 + i * 30, 6, th.dim, 'brick', 1, 0.5));
    for (let n = 1; n <= 31; n++) {
      if (k < 2 + n) continue;
      const col = (n - 1) % 7, row = Math.floor((n - 1) / 7), lv = (n * 7 + 3) % 5, fill = mix(th.raised, th.acc[0], lv / 4), x = 16 + col * 30, y = 18 + row * 21;
      c.rect(x, y, 26, 18, fill); c.text(String(n), x + 13, y + 6, lv > 1 ? th.on(fill) : th.dim, 'brick', 1, 0.5);
      if (n === 17 && blink(f, 6)) c.frame(x - 2, y - 2, 30, 22, th.text, 2);
    }
  }),
  piece('Box plot', (c, f, th) => {
    const k = f % LOOP, B = [[10, 30, 48, 62, 90], [24, 40, 52, 70, 84], [6, 18, 30, 44, 66], [36, 54, 68, 80, 96]], X = (v) => 66 + Math.round(v * 1.6);
    for (let v = 0; v <= 100; v += 25) { for (let y = 8; y < 108; y += 4) c.set(X(v), y, th.raised); c.text(String(v), X(v), 112, th.dim, 'brick', 1, 0.5); }
    B.forEach(([lo, q1, m, q3, hi], i) => {
      const y = 12 + i * 24, g = grow(k, i, 5, 10), col = acc(th, i), a = X(m - (m - lo) * g), b = X(m + (hi - m) * g), l = X(m - (m - q1) * g), r = X(m + (q3 - m) * g);
      c.text(NAMES[i], 8, y + 5, th.text, 'brick');
      c.rect(a, y + 8, b - a, 2, th.dim); c.rect(a, y + 3, 2, 12, th.dim); c.rect(b, y + 3, 2, 12, th.dim);
      bar(c, th, l, y, r - l, 18, col); c.rect(X(m) - 1, y - 2, 3, 22, th.text);
    });
  }),
  piece('Four corners', (c, f, th) => {
    const k = f % LOOP, P = [[60, 28, 'A'], [156, 46, 'B'], [198, 34, 'C'], [44, 92, 'D'], [150, 86, 'E'], [92, 50, 'F']];
    c.rect(119, 6, 2, 108, th.line); c.rect(10, 59, 220, 2, th.line);
    c.text('QUICK WINS', 14, 8, th.dim, 'brick'); c.text('BIG BETS', 226, 8, th.dim, 'brick', 1, 1); c.text('FILLER', 14, 106, th.dim, 'brick'); c.text('TRAPS', 226, 106, th.dim, 'brick', 1, 1);
    P.forEach(([x, y, n], i) => {
      const g = EASES.back(ramp(k, 6 + i * 5, 6)), star = i === 2, col = star ? th.acc[0] : acc(th, i + 1);
      if (g <= 0) return;
      const r = Math.max(1, Math.round(8 * g)) + (star && k > 44 && blink(f, 6) ? 2 : 0);
      c.disc(x + 2, y + 2, r, th.ink); c.disc(x, y, r, col); if (g > 0.9) c.text(n, x + 1, y - 3, th.on(col), 'brick', 1, 0.5);
    });
  }),
  piece('Flow', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 4, 26), bands = [[10, 50, 10, 50, 0], [54, 70, 50, 66, 1], [70, 84, 74, 88, 1], [88, 112, 88, 112, 2]];
    bands.forEach(([l0, l1, r0, r1, i]) => poly(c, [[28, l0], [212, r0], [212, r1 - 1], [28, l1 - 1]], mix(acc(th, i), th.bg, 0.5)));
    const cut = 28 + Math.round(184 * p);
    c.rect(cut, 0, 240 - cut, 128, th.bg);
    [[10, 40], [54, 30], [88, 24]].forEach(([y, h], i) => c.rect(16, y, 12, h, acc(th, i)));
    if (p >= 1) {
      c.rect(212, 10, 12, 56, th.acc[3]); c.rect(212, 74, 12, 38, th.acc[4]);
      ['SEARCH', 'HOME', 'LINKS'].forEach((n, i) => c.text(n, 34, [26, 62, 96][i], th.text, 'brick'));
      c.text('WATCH', 206, 34, th.text, 'brick', 1, 1); c.text('LEAVE', 206, 90, th.text, 'brick', 1, 1);
    }
  }),
  piece('Word sizes', (c, f, th) => {
    const k = f % LOOP, W = [['PIXELS', 120, 46, 3], ['GRID', 52, 18, 2], ['STEPS', 182, 92, 2], ['LOUD', 196, 24, 1], ['CODE', 44, 92, 2], ['FUN', 120, 100, 1], ['ICONS', 128, 22, 1], ['BOLD', 24, 56, 1], ['SHIP', 216, 60, 1]];
    W.forEach(([w, x, y, s], i) => {
      if (k < 2 + i * 4) return;
      const fresh = k < 6 + i * 4;
      c.text(w, x, y - (fresh ? 2 : 0), i === 0 && blink(f, 12) ? th.text : acc(th, i), 'brick', s, 0.5);
    });
  }),
  piece('Dot swarm', (c, f, th) => {
    const k = f % LOOP, X = (v) => 70 + Math.round(v * 154);
    c.rect(70, 110, 156, 2, th.line); c.text('SHORT', 70, 116, th.dim, 'brick'); c.text('LONG', 226, 116, th.dim, 'brick', 1, 1);
    [0, 1, 2].forEach((row) => {
      const y = 24 + row * 32, col = acc(th, row), mid = [0.3, 0.55, 0.75][row];
      c.text(NAMES[row], 8, y - 3, th.text, 'brick');
      for (let i = 0; i < 16; i++) {
        if (k < 2 + i * 2 + row * 3) continue;
        const v = clamp(mid + (rnd(row * 40 + i) + rnd(row * 40 + i + 99) - 1) * 0.3);
        c.disc(X(v), y + Math.round((rnd(row * 7 + i * 3) - 0.5) * 18), 3, col);
      }
      if (k > 44) c.rect(X(mid) - 1, y - 13, 2, 26, th.text);
    });
  }),
  piece('Dot matrix', (c, f, th) => {
    const k = f % LOOP;
    DAYS.forEach((d, i) => c.text(d, 84 + i * 32, 6, th.dim, 'brick', 1, 0.5));
    NAMES.forEach((n, r) => {
      c.text(n, 8, 24 + r * 25, th.text, 'brick');
      DAYS.forEach((d, i) => {
        const g = EASES.back(ramp(k, 2 + (r + i) * 3, 6)), v = 2 + Math.round(rnd(r * 5 + i + 3) * 8);
        if (g > 0) c.disc(84 + i * 32, 27 + r * 25, Math.max(1, Math.round(v * g)), acc(th, r));
      });
    });
  }),
];
