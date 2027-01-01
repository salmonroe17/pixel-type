// Pixel UI components: the second set of cards, steppers, bullet lists, timelines and callouts.
// Each is a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, clamp, stepAt, EASES } from './ui-kit.js';
import { poly } from './ui-graphs.js';
import { midY, big, chip } from './ui-more.js';

const LOOP = 84;
const STEPS = ['IDEA', 'BUILD', 'TEST', 'SHIP'];
const STEP_ICONS = ['bulb', 'hammer', 'bug', 'rocket'];
const STEP_LINES = ['Think of an idea', 'Build the thing', 'Test it twice', 'Ship the video'];
const POINTS = ['Draw it in code', 'Step it on the grid', 'Keep it loud', 'Ship the video'];
const acc = (th, i) => th.acc[i % th.acc.length];
const grow = (k, i, gap = 3, len = 10, ease = 'out') => EASES[ease](ramp(k, 2 + i * gap, len));
function dash(c, x0, y0, x1, y1, col, gap = 6) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap));
  for (let i = 0; i <= n; i++) c.rect(Math.round(x0 + ((x1 - x0) * i) / n) - 1, Math.round(y0 + ((y1 - y0) * i) / n) - 1, 2, 2, col);
}

export const CARDS2 = [
  piece('Music player', (c, f, th) => {
    const p = ramp(f % LOOP, 0, LOOP);
    box(c, 10, 10, 220, 108, th);
    c.rect(20, 20, 56, 56, th.ink); c.art('pic-cassette', 24, 24 + (blink(f, 6) ? 0 : 1), 3);
    c.text('NIGHT DRIVE', 86, 22, th.text, 'brick'); c.text('The Pixels', 86, 36, th.dim);
    for (let i = 0; i < 14; i++) { const h = 3 + Math.round(Math.abs(Math.sin(i * 1.3 + Math.floor(f / 2) * 0.8)) * 14); c.rect(86 + i * 6, 76 - h, 4, h, acc(th, i % 3)); }
    c.rect(20, 86, 200, 4, th.raised); c.rect(20, 86, Math.round(200 * p), 4, th.acc[0]); c.rect(18 + Math.round(200 * p), 83, 5, 10, th.text);
    ['rewind', 'pause', 'skip'].forEach((id, i) => c.icon(id, 96 + i * 18, 99, i === 1 ? th.text : th.dim));
  }),
  piece('Weather', (c, f, th) => {
    const W = [['sun', 'SUNNY', 24, 0], ['cloud', 'CLOUDY', 18, 2], ['rain', 'RAIN', 14, 2], ['storm', 'STORM', 11, 4]], at = Math.floor(f / 18) % 4, [id, name, t, tone] = W[at];
    box(c, 10, 8, 220, 112, th);
    c.icon(id, 24, 18 - (f % 18 < 2 ? 3 : 0), acc(th, tone), 4);
    big(c, String(t), 88, 16, th.text, th.head, 70, 40); c.text(name, 88, 62, th.dim, 'brick');
    ['MON', 'TUE', 'WED', 'THU'].forEach((d, i) => {
      const x = 20 + i * 50, on = i === at;
      c.rect(x, 82, 46, 26, on ? th.raised : th.panel); if (on) c.rect(x, 106, 46, 2, acc(th, W[i][3]));
      c.icon(W[i][0], x + 4, 89, on ? acc(th, W[i][3]) : th.dim); c.text(d, x + 20, 92, on ? th.text : th.dim, 'brick');
    });
  }),
  piece('Quest card', (c, f, th) => {
    const k = f % LOOP, y = Math.round(130 - 114 * clamp(EASES.out(ramp(k, 0, 8))));
    box(c, 30, y, 180, 104, th, { line: th.acc[0] }); chip(c, th, 78, y - 8, 84, 18, th.acc[0], 'NEW QUEST');
    c.icon('sword', 42, y + 22, th.acc[1], 3);
    c.text('SLAY THE BUG', 90, y + 22, th.text, 'brick'); c.text('Hides in line 42', 90, y + 38, th.dim);
    for (let i = 0; i < 3; i++) c.icon(i < 2 ? 'star' : 'starEmpty', 90 + i * 14, y + 54, th.acc[0]);
    c.rect(40, y + 72, 160, 2, th.line);
    c.icon('coins', 44, y + 80, th.acc[0]); c.text('500', 62, y + 82, th.text, 'brick');
    chip(c, th, 140, y + 78, 60, 16, blink(f, 10) ? th.acc[3] : th.raised, 'ACCEPT');
  }),
  piece('Inventory', (c, f, th) => {
    const I = ['sword', 'shield', 'potion', 'key', 'gem', 'bow', 'bomb', 'map', 'torch', 'ring', 'scroll', 'coin'], sel = [0, 1, 2, 7, 6, 10, 11, 8, 4, 3][Math.floor(f / 8) % 10];
    box(c, 10, 6, 220, 116, th);
    for (let i = 0; i < 15; i++) {
      const x = 20 + (i % 5) * 41, y = 14 + Math.floor(i / 5) * 28, on = sel === i;
      c.rect(x, y, 36, 24, on ? th.raised : th.bg); c.frame(x, y, 36, 24, on ? th.acc[0] : th.line, on ? 2 : 1);
      if (I[i]) c.icon(I[i], x + 12, y + 6 - (on && blink(f, 4) ? 1 : 0), on ? th.text : th.dim);
    }
    c.text(I[sel].toUpperCase(), 20, 104, th.acc[0], 'brick'); c.text('X1', 220, 104, th.dim, 'brick', 1, 1);
  }),
  piece('Trading card', (c, f, th) => {
    const k = f % LOOP, x = 70, sh = f % 30;
    c.rect(x + 4, 10, 100, 114, th.ink); c.rect(x, 6, 100, 114, th.acc[0]); c.rect(x + 4, 10, 92, 106, th.panel);
    c.rect(x + 8, 14, 84, 46, th.raised); c.icon('robot', x + 32, 19 - (blink(f, 10) ? 0 : 1), th.acc[2], 3);
    c.text('PIXEL BOT', x + 50, 63, th.text, 'brick', 1, 0.5);
    [['ATK', 8], ['DEF', 5], ['SPD', 9]].forEach(([n, v], i) => {
      const y = 76 + i * 13;
      c.text(n, x + 10, y, th.dim, 'brick');
      for (let j = 0; j < 10; j++) c.rect(x + 38 + j * 5, y + 1, 4, 6, j < Math.round(v * clamp(ramp(k, 6 + i * 4, 10))) ? acc(th, i + 1) : th.raised);
    });
    if (sh < 12) for (let y = 6; y < 120; y++) { const px = Math.round(x + sh * 12 - (y - 6) * 0.3); if (px >= x && px < x + 97) c.rect(px, y, 3, 1, th.light); }
    c.text('NO 07', 14, 14, th.dim, 'brick'); chip(c, th, 14, 56, 44, 16, th.acc[1], 'RARE');
    c.text('HP', 186, 14, th.dim, 'brick'); big(c, '90', 186, 26, th.text, th.head, 46, 24);
  }),
  piece('Poll', (c, f, th) => {
    const k = f % LOOP;
    c.text('WHICH FONT WINS', 16, 6, th.text, 'brick');
    [['BRICK', 46], ['GUMMY', 34], ['WIRE', 20]].forEach(([n, v], i) => {
      const y = 22 + i * 28, g = grow(k, i, 4, 14), w = Math.round(v * 3.6 * g), fill = i ? th.raised : th.acc[0];
      c.rect(16, y, 208, 22, th.panel); c.rect(16, y, w, 22, fill); c.frame(16, y, 208, 22, i ? th.line : th.text, i ? 1 : 2);
      c.text(n, 24, midY('brick', 1, y, 22), w > 60 ? th.on(fill) : th.text, 'brick'); c.text(`${Math.round(v * g)}%`, 216, midY('brick', 1, y, 22), th.text, 'brick', 1, 1);
    });
    c.text(`${Math.min(1204, (f % LOOP) * 40)} VOTES`, 16, 110, th.dim, 'brick');
  }),
  piece('Ticket', (c, f, th) => {
    const col = th.acc[0], on = th.on(col), y = 24 + (blink(f, 12) ? 0 : 1);
    c.rect(24, y + 4, 200, 80, th.ink); c.rect(20, y, 200, 80, col);
    for (let yy = y + 4; yy < y + 78; yy += 6) c.rect(160, yy, 2, 3, on);
    c.text('ADMIT ONE', 36, y + 10, on, 'brick'); big(c, 'PIXEL CON', 36, y + 24, on, th.head, 116, 26); c.text('ROW 8 SEAT 16', 36, y + 60, on, 'brick');
    for (let i = 0; i < 9; i++) c.rect(172 + i * 4, y + 14, ((i * 7) % 3) + 1, 52, on);
    c.disc(20, y + 40, 9, th.bg); c.disc(220, y + 40, 9, th.bg);
  }),
  piece('Date card', (c, f, th) => {
    const d = 12 + (Math.floor(f / 24) % 4), k = f % 24, x = 30;
    c.rect(x + 4, 14, 88, 104, th.ink); c.rect(x, 10, 88, 104, th.panel); c.rect(x, 10, 88, 24, th.acc[1]); c.frame(x, 10, 88, 104, th.text, 2);
    c.text('OCTOBER', x + 44, midY('brick', 1, 10, 24), th.on(th.acc[1]), 'brick', 1, 0.5);
    c.rect(x + 20, 4, 4, 12, th.text); c.rect(x + 64, 4, 4, 12, th.text);
    big(c, String(d), x + 44, 38 - (k < 3 ? [6, 3, 1][k] : 0), th.text, th.display, 76, 48, 0.5);
    c.text(['MON', 'TUE', 'WED', 'THU'][d - 12], x + 44, 96, th.dim, 'brick', 1, 0.5);
    big(c, String(16 - d), 140, 30, th.acc[0], th.head, 80, 34); c.text('DAYS TO GO', 140, 72, th.dim, 'brick');
  }),
  piece('Shop item', (c, f, th) => {
    const k = f % LOOP, sold = k > 54, d = k > 48 && k < 52 ? 2 : 0;
    box(c, 20, 10, 200, 108, th);
    c.rect(30, 20, 64, 64, th.raised); c.art('pic-potion', 38, 28 - (blink(f, 8) ? 2 : 0), 3);
    c.text('MEGA POTION', 104, 22, th.text, 'brick'); c.text('Heals one bar', 104, 38, th.dim);
    c.icon('coin', 104, 58, th.acc[0]); c.text('250', 120, 60, th.acc[0], 'brick');
    chip(c, th, 104 + d, 84 + d, 100, 20, sold ? th.raised : th.acc[3], sold ? 'SOLD OUT' : 'BUY NOW');
    if (sold) { c.rect(30, 46, 64, 12, th.acc[1]); c.text('SOLD', 62, midY('brick', 1, 46, 12), th.on(th.acc[1]), 'brick', 1, 0.5); }
    c.text(sold ? '0 LEFT' : '1 LEFT', 62, 94, th.dim, 'brick', 1, 0.5);
  }),
  piece('Map pin', (c, f, th) => {
    const k = f % LOOP, R = [[84, 112], [84, 62], [154, 62], [154, 34]], seg = clamp(Math.floor((k - 4) / 8), 0, 3);
    box(c, 10, 10, 220, 108, th);
    for (let i = 0; i < 6; i++) c.rect(20 + (i % 3) * 70, i < 3 ? 18 : 68, 58, i < 3 ? 38 : 42, i % 4 === 1 ? mix(th.raised, th.acc[3], 0.4) : th.raised);
    for (let i = 0; i < seg; i++) dash(c, R[i][0], R[i][1], R[i + 1][0], R[i + 1][1], th.acc[0], 5);
    c.disc(84, 110, 4, th.acc[2]);
    if (seg >= 3) { c.icon('pin', 142, 8 - [0, 3, 5, 3][f % 4], th.acc[1], 2); chip(c, th, 170, 24, 44, 16, th.acc[1], 'GOAL'); } else c.rect(R[seg][0] - 3, R[seg][1] - 3, 6, 6, blink(f, 4) ? th.text : th.acc[0]);
  }),
];

export const STEPPERS2 = [
  piece('Down the list', (c, f, th) => {
    const { cur } = stepAt(f, 4, 16);
    c.rect(29, 20, 2, 90, th.line); c.rect(29, 20, 2, Math.min(cur, 3) * 30, th.acc[3]);
    STEPS.forEach((s, i) => {
      const y = 14 + i * 30, done = i < cur, on = i === cur, col = done ? th.acc[3] : on ? th.acc[0] : th.raised;
      c.disc(30, y + 6, on ? 10 : 8, col);
      if (done) c.icon('check', 24, y, th.on(col)); else c.text(String(i + 1), 31, y + 2, th.on(col), 'brick', 1, 0.5);
      c.text(s, 50, y - 5, on ? th.text : th.dim, 'brick'); c.text(STEP_LINES[i], 50, y + 8, on ? th.text : th.dim);
    });
  }),
  piece('Arrow chain', (c, f, th) => {
    const { cur, sub } = stepAt(f, 4, 14);
    STEPS.forEach((s, i) => {
      const x = 6 + i * 56, on = i === cur, col = i < cur ? th.acc[3] : on ? th.acc[0] : th.raised, y = 38 - (on && sub < 3 ? 3 : 0);
      const pts = [[x, y], [x + 46, y], [x + 58, y + 20], [x + 46, y + 40], [x, y + 40], [x + 12, y + 20]];
      poly(c, pts.map(([a, b]) => [a + 3, b + 3]), th.ink); poly(c, pts, col);
      c.text(s, x + 32, midY('brick', 1, y, 40), th.on(col), 'brick', 1, 0.5);
    });
    c.text(cur < 4 ? STEP_LINES[cur] : 'All done', 120, 96, th.text, 'gummy', 1, 0.5);
  }),
  piece('Board path', (c, f, th) => {
    const T = [], at = Math.min(17, Math.floor((f % 88) / 4)), marks = { 5: 'flag', 11: 'star', 17: 'trophy' };
    for (let i = 0; i < 6; i++) T.push([16 + i * 36, 12]);
    for (let i = 5; i >= 0; i--) T.push([16 + i * 36, 50]);
    for (let i = 0; i < 6; i++) T.push([16 + i * 36, 88]);
    T.forEach(([x, y], i) => {
      const col = i <= at ? acc(th, Math.floor(i / 6)) : th.raised;
      c.rect(x + 2, y + 2, 30, 30, th.ink); c.rect(x, y, 30, 30, col); if (marks[i]) c.icon(marks[i], x + 9, y + 9, i <= at ? th.on(col) : th.dim);
    });
    c.rect(196, 42, 30, 8, at >= 6 ? th.acc[0] : th.raised); c.rect(16, 80, 30, 8, at >= 12 ? th.acc[1] : th.raised);
    const [tx, ty] = T[at], hop = f % 4 < 2 ? 3 : 0;
    c.disc(tx + 16, ty + 17, 8, th.ink); c.disc(tx + 15, ty + 14 - hop, 8, th.text); c.disc(tx + 15, ty + 14 - hop, 4, th.ink);
  }),
  piece('One at a time', (c, f, th) => {
    const { cur, sub } = stepAt(f, 4, 18), i = Math.min(cur, 3), sl = sub < 3 && cur < 4 ? (3 - sub) * 14 : 0, col = acc(th, i);
    box(c, 20 + sl, 10, 200, 84, th, { line: col });
    c.text(`STEP ${i + 1}`, 34 + sl, 22, col, 'brick'); big(c, STEPS[i], 34 + sl, 36, th.text, th.head, 130, 26); c.text(STEP_LINES[i], 34 + sl, 70, th.dim);
    c.icon(STEP_ICONS[i], 174 + sl, 30, col, 3);
    for (let j = 0; j < 4; j++) c.rect(88 + j * 18, 106, j === i ? 14 : 8, 6, j <= i ? col : th.raised);
  }),
  piece('Checkpoints', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 4, 60), x = 20 + Math.round(200 * p);
    c.rect(20, 74, 200, 6, th.raised); c.rect(20, 74, x - 20, 6, th.acc[0]);
    STEPS.forEach((s, i) => {
      const fx = 20 + Math.round((200 * i) / 3), hit = p >= i / 3;
      c.rect(fx - 1, 28, 2, 46, th.dim); c.rect(fx + 1, 28, 14, 10, hit ? acc(th, i) : th.raised);
      c.text(s, fx, 88, hit ? th.text : th.dim, 'brick', 1, i === 0 ? 0 : i === 3 ? 1 : 0.5);
    });
    c.icon('car', x - 12, 50 - (blink(f, 2) ? 1 : 0), th.text, 2);
    c.text(`${Math.round(p * 100)}%`, 120, 106, th.acc[0], 'brick', 1, 0.5);
  }),
];

export const BULLETS2 = [
  piece('Top five', (c, f, th) => {
    const k = f % LOOP, L = ['Gummy', 'Brick', 'Quill', 'Turbo', 'Wire'];
    for (let r = 4; r >= 0; r--) {
      const at = 2 + (4 - r) * 7;
      if (k < at) continue;
      const y = 8 + r * 23, first = r === 0, sl = k < at + 3 ? (at + 3 - k) * 10 : 0, col = first ? th.acc[0] : th.panel;
      c.rect(16 + sl, y, 208, 20, col); if (!first) c.frame(16 + sl, y, 208, 20, th.line);
      c.text(String(r + 1), 30 + sl, midY('brick', 1, y, 20), first ? th.on(col) : th.acc[0], 'brick', 1, 0.5); c.text(L[r], 48 + sl, midY('gummy', 1, y, 20), first ? th.on(col) : th.text);
      if (first && blink(f, 8)) c.icon('crown', 204 + sl, y + 4, th.on(col));
    }
  }),
  piece('Icon tiles', (c, f, th) => {
    const k = f % LOOP;
    [['bolt', 'FAST'], ['lock', 'SAFE'], ['heart', 'LOVED'], ['globe', 'OPEN'], ['gem', 'RARE'], ['smile', 'FUN']].forEach(([id, n], i) => {
      if (EASES.back(ramp(k, 2 + i * 4, 6)) < 0.4) return;
      const x = 10 + (i % 3) * 74, col = acc(th, i), up = Math.floor(f / 10) % 6 === i && k > 30 ? 3 : 0, y = 8 + Math.floor(i / 3) * 58 - up;
      box(c, x, y, 68, 52, th, { line: up ? col : th.line }); c.icon(id, x + 22, y + 6, col, 2); c.text(n, x + 34, y + 36, th.text, 'brick', 1, 0.5);
    });
  }),
  piece('Typed list', (c, f, th) => {
    const k = f % LOOP;
    let used = 0, cx = 34, cy = 14;
    POINTS.forEach((l, i) => {
      const y = 14 + i * 28;
      if (k - 2 >= used) { c.rect(16, y + 1, 8, 8, acc(th, i)); cx = 34 + c.text(l.slice(0, clamp(k - 2 - used, 0, l.length)), 34, y, th.text); cy = y; }
      used += l.length + 3;
    });
    if (blink(f, 4)) c.rect(cx + 2, cy, 6, 10, th.acc[0]);
  }),
  piece('Question and answer', (c, f, th) => {
    const k = f % LOOP, g = clamp(EASES.out(ramp(k, 18, 6)));
    chip(c, th, 14, 12, 24, 24, th.acc[2], 'Q'); box(c, 46, 10, 180, 30, th, { shadow: 'none' }); c.text('Why pixels', 56, midY('gummy', 1, 10, 30), th.text);
    if (k <= 18) { if (k > 6) for (let i = 0; i < 3; i++) c.rect(56 + i * 10, 74 - (Math.floor(f / 2) % 3 === i ? 3 : 0), 4, 4, th.dim); return; }
    chip(c, th, 14, 58, 24, 24, th.acc[0], 'A'); box(c, 46, 52, Math.round(180 * g), 58, th, { shadow: 'none', line: th.acc[0] });
    if (g >= 1) { c.text('They are tiny,', 56, 64, th.text); c.text('loud and honest.', 56, 82, th.text); }
  }),
  piece('Three big points', (c, f, th) => {
    const k = f % LOOP;
    [['01', 'DRAW'], ['02', 'STEP'], ['03', 'SHIP']].forEach(([n, w], i) => {
      const at = 4 + i * 8;
      if (k < at) return;
      const x = 14 + i * 74, up = k < at + 3 ? (at + 3 - k) * 4 : 0, col = acc(th, i);
      big(c, n, x, 12 + up, col, th.display, 56, 44); c.rect(x, 62 + up, 64, 3, col); c.text(w, x, 72 + up, th.text, 'brick');
      c.rect(x, 90 + up, 50, 3, th.raised); c.rect(x, 98 + up, 36, 3, th.raised);
    });
  }),
];

export const TIMELINES2 = [
  piece('Zigzag', (c, f, th) => {
    const k = f % LOOP;
    c.rect(119, 6, 2, 116, th.line);
    [['2019', 'First pixel'], ['2021', 'First game'], ['2023', 'The channel'], ['2025', '100K subs']].forEach(([yr, l], i) => {
      if (k < 4 + i * 8) return;
      const y = 8 + i * 28, left = i % 2 === 0, col = acc(th, i), x = left ? 92 : 148;
      c.rect(left ? 96 : 121, y + 9, 24, 2, col); c.disc(120, y + 10, 5, col);
      c.text(yr, x, y - 2, col, 'brick', 1, left ? 1 : 0); c.text(l, x, y + 11, th.text, 'gummy', 1, left ? 1 : 0);
    });
  }),
  piece('Week strip', (c, f, th) => {
    const today = Math.floor(f / 10) % 7, EV = [1, 0, 2, 0, 1, 3, 0];
    c.text('THIS WEEK', 14, 8, th.dim, 'brick');
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => {
      const x = 12 + i * 31, on = i === today, y = 30 - (on ? 4 : 0), col = on ? th.acc[0] : th.panel;
      c.rect(x + 2, y + 2, 27, 50, th.ink); c.rect(x, y, 27, 50, col); c.frame(x, y, 27, 50, on ? th.text : th.line);
      c.text(d, x + 14, y + 6, on ? th.on(col) : th.dim, 'brick', 1, 0.5); c.text(String(12 + i), x + 14, y + 22, on ? th.on(col) : th.text, 'brick', 1, 0.5);
      for (let e = 0; e < EV[i]; e++) c.rect(x + 5 + e * 6, y + 40, 4, 4, on ? th.on(col) : acc(th, e + 1));
    });
    c.text(['Edit the video', 'Rest', 'Record and upload', 'Rest', 'Reply to comments', 'Go live', 'Rest'][today], 14, 98, th.text);
  }),
  piece('Day clock', (c, f, th) => {
    const S = [['SLEEP', 8, 3], ['WORK', 8, 2], ['PLAY', 5, 0], ['EAT', 3, 4]], hr = (f * 0.5) % 24, an = (hr / 24) * Math.PI * 2;
    c.disc(67, 65, 52, th.ink);
    let a = 0, cur = 0;
    S.forEach(([n, h, tone], i) => { c.wedge(64, 62, 52, a / 24 + 0.004, (a + h) / 24 - 0.004, acc(th, tone), 20); if (hr >= a && hr < a + h) cur = i; a += h; });
    c.line(64, 62, 64 + Math.sin(an) * 46, 62 - Math.cos(an) * 46, th.text, 3); c.disc(64, 62, 6, th.text);
    S.forEach(([n, h, tone], i) => {
      const y = 14 + i * 27;
      c.rect(136, y, 10, 10, acc(th, tone)); if (i === cur) c.rect(130, y, 3, 10, th.text);
      c.text(n, 152, y - 1, i === cur ? th.text : th.dim, 'brick'); c.text(`${h} HRS`, 152, y + 12, th.dim, 'brick');
    });
  }),
  piece('Versions', (c, f, th) => {
    const k = f % LOOP, n = clamp(Math.floor((k - 2) / 8) + 1, 0, 4);
    c.rect(29, 20, 2, Math.max(0, (n - 1) * 28), th.line);
    [['V1', 'It runs'], ['V2', 'Icons added'], ['V3', 'Gif export'], ['V4', 'Pixel UI']].forEach(([v, l], i) => {
      if (i >= n) return;
      const y = 12 + i * 28, last = i === n - 1, col = acc(th, i);
      c.disc(30, y + 8, last ? 8 : 6, col); if (last && blink(f, 6)) c.ring(30, y + 8, 11, col, 1);
      chip(c, th, 50, y, 30, 16, col, v); c.text(l, 90, y + 4, last ? th.text : th.dim);
      if (last) c.text('NEW', 222, y + 4, th.acc[0], 'brick', 1, 1);
    });
  }),
  piece('Then to now', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 4, 30);
    c.rect(16, 64, Math.round(204 * p), 4, th.text); if (p >= 1) poly(c, [[220, 56], [232, 66], [220, 76]], th.text);
    [['joystick', '1985', 'ARCADE'], ['handheld', '1995', 'POCKET'], ['laptop', '2025', 'TODAY']].forEach(([id, yr, n], i) => {
      if (p < i / 2.4) return;
      const x = 36 + i * 72, col = acc(th, i), hop = i === 2 && p >= 1 && blink(f, 8) ? 3 : 0;
      c.text(yr, x + 12, 26, col, 'brick', 1, 0.5); chip(c, th, x - 4, 50 - hop, 32, 32, col); c.icon(id, x, 54 - hop, th.on(col), 2); c.text(n, x + 12, 94, th.text, 'brick', 1, 0.5);
    });
  }),
];

export const CALLOUTS2 = [
  piece('Did you know', (c, f, th) => {
    const k = f % LOOP, lit = blink(f, 10);
    box(c, 12, 16, 216, 100, th, { line: th.acc[0] }); chip(c, th, 22, 8, 104, 18, th.acc[0], 'DID YOU KNOW');
    c.icon('bulb', 24, 44, lit ? th.acc[0] : th.dim, 4);
    if (lit) { c.rect(20, 40, 4, 2, th.acc[0]); c.rect(70, 40, 4, 2, th.acc[0]); c.rect(46, 34, 2, 4, th.acc[0]); }
    ['A pixel is short', 'for picture', 'element.'].forEach((l, i) => { if (k > 6 + i * 5) c.text(l, 86, 42 + i * 18, th.text); });
  }),
  piece('Warning tape', (c, f, th) => {
    const col = th.acc[0], off = Math.floor(f / 2) % 16;
    [[10, 1], [102, -1]].forEach(([y, dir]) => { for (let yy = 0; yy < 16; yy++) for (let x = 0; x < 240; x++) c.set(x, y + yy, (x + yy + dir * off + 1600) % 16 < 8 ? col : th.ink); });
    c.icon('warning', 34, 44, blink(f, 8) ? col : th.dim, 3);
    big(c, 'WARNING', 82, 38, th.text, th.head, 146, 28); c.text('Spoilers ahead', 82, 74, th.dim);
  }),
  piece('Definition', (c, f, th) => {
    const k = f % LOOP, L = ['The smallest dot', 'on a screen.'];
    big(c, 'PIXEL', 16, 10, th.text, th.head, 150, 30); c.icon('speaker', 208, 18, blink(f, 12) ? th.acc[2] : th.dim);
    c.text('NOUN', 16, 48, th.acc[0], 'brick'); c.rect(16, 62, 208, 2, th.line); c.text('1', 16, 74, th.dim, 'brick');
    let used = 0;
    L.forEach((l, i) => { c.text(l.slice(0, clamp(k - 6 - used, 0, l.length)), 32, 72 + i * 18, th.text); used += l.length; });
  }),
  piece('Sticky note', (c, f, th) => {
    const k = f % LOOP, col = th.acc[0], on = th.on(col), y = 14 - (k < 6 ? (6 - k) * 6 : 0);
    c.rect(64, y + 4, 120, 100, th.ink); c.rect(60, y, 120, 100, col);
    poly(c, [[160, y + 100], [180, y + 80], [184, y + 104]], th.bg); poly(c, [[160, y + 100], [180, y + 80], [160, y + 80]], mix(col, th.ink, 0.3));
    c.rect(108, y - 6, 24, 12, th.acc[1]);
    c.text('TIP', 72, y + 14, on, 'brick', 2); ['Save often.', 'Then save', 'again.'].forEach((l, i) => c.text(l, 72, y + 42 + i * 16, on));
  }),
  piece('Look here', (c, f, th) => {
    const b = [0, 2, 4, 6, 4, 2][f % 6];
    box(c, 136, 36, 86, 60, th); c.art('pic-gem', 163, 50, 2);
    if (blink(f, 6)) c.frame(131, 31, 98, 72, th.acc[1], 2);
    big(c, 'LOOK', 14, 16, th.acc[0], th.head, 90, 26); big(c, 'HERE', 14, 44, th.text, th.head, 90, 26);
    const pts = [[70 + b, 84], [96 + b, 84], [96 + b, 76], [114 + b, 90], [96 + b, 104], [96 + b, 96], [70 + b, 96]];
    poly(c, pts.map(([x, y]) => [x + 3, y + 3]), th.ink); poly(c, pts, th.acc[1]);
  }),
  piece('Censor bars', (c, f, th) => {
    const k = f % LOOP;
    ['The butler did it', 'with a pixel font', 'in the library'].forEach((l, i) => {
      const y = 22 + i * 30, w = Math.round(200 * (1 - clamp(ramp(k, 44 + i * 6, 6))));
      c.text(l, 24, midY('gummy', 1, y, 20), th.text);
      if (w > 0) { c.rect(20, y, w, 20, th.text); if (w === 200 && i === 1 && blink(f, 8)) c.text('SPOILER', 120, midY('brick', 1, y, 20), th.on(th.text), 'brick', 1, 0.5); }
    });
  }),
];
