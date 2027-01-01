// Pixel UI components: the second set of badges, progress bars, tables, stats, counters, buttons,
// speech bubbles and ratings. Each is a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, clamp, EASES } from './ui-kit.js';
import { poly } from './ui-graphs.js';
import { midY, big, chip } from './ui-more.js';

const LOOP = 84, SMALL = [120, 80];
const acc = (th, i) => th.acc[i % th.acc.length];
const count = (v, p) => Math.round(v * clamp(p));
const tri = (t) => Math.abs((((t % 20) + 20) % 20) - 10) / 10;   // 0 to 1 and back, in twenty steps
const shadowed = (c, th, pts, col) => { poly(c, pts.map(([x, y]) => [x + 2, y + 2]), th.ink); poly(c, pts, col); };
const track = (c, th, x, y, w, h, p, col) => { c.rect(x + 3, y + 3, w, h, th.ink); c.rect(x, y, w, h, th.raised); const v = Math.round((w - 4) * clamp(p)); c.rect(x + 2, y + 2, v, h - 4, col); c.rect(x + 2, y + 2, v, Math.min(3, h - 4), mix(col, th.light, 0.5)); };

export const BADGES2 = [
  piece('New burst', (c, f, th) => {
    const rot = blink(f, 8) ? 0 : Math.PI / 12, pts = [];
    for (let i = 0; i < 24; i++) { const r = i % 2 ? 26 : 35, a = (i / 24) * Math.PI * 2 + rot; pts.push([60 + Math.cos(a) * r, 40 + Math.sin(a) * r]); }
    shadowed(c, th, pts, th.acc[1]); c.text('NEW', 61, midY('brick', 2, 20, 40), th.on(th.acc[1]), 'brick', 2, 0.5);
  }, ...SMALL),
  piece('Rank up', (c, f, th) => {
    const r = Math.floor(f / 16) % 3, col = acc(th, [4, 2, 0][r]), pop = f % 16 < 2 ? 2 : 0;
    chip(c, th, 36 - pop, 6 - pop, 48 + pop * 2, 46 + pop * 2, th.panel);
    for (let i = 0; i <= r; i++) { const y = 38 - i * 10; poly(c, [[44, y], [60, y - 8], [76, y], [76, y + 6], [60, y - 2], [44, y + 6]], col); }
    c.text(['BRONZE', 'SILVER', 'GOLD'][r], 60, 62, col, 'brick', 1, 0.5);
  }, ...SMALL),
  piece('Verified', (c, f, th) => {
    const col = th.acc[2], pts = [], big2 = f % 24 < 3 ? 2 : 0;
    for (let i = 0; i < 16; i++) { const r = (i % 2 ? 20 : 24) + big2, a = (i / 16) * Math.PI * 2; pts.push([60 + Math.cos(a) * r, 30 + Math.sin(a) * r]); }
    shadowed(c, th, pts, col); c.icon('check', 48, 18, th.on(col), 2);
    c.text('VERIFIED', 60, 62, th.text, 'brick', 1, 0.5);
  }, ...SMALL),
  piece('Price tag', (c, f, th) => {
    const s = blink(f, 10) ? 0 : 3, col = th.acc[0];
    shadowed(c, th, [[14, 40 + s], [34, 20], [106, 20 - s], [106, 60 - s], [34, 60]], col);
    c.disc(32, 40, 4, th.bg); c.line(32, 40, 8, 26, th.dim);
    c.text('ONLY', 72, 26, th.on(col), 'brick', 1, 0.5); c.text('9', 72, 38, th.on(col), 'brick', 2, 0.5);
  }, ...SMALL),
  piece('Half price', (c, f, th) => {
    const col = th.acc[1], r = f % 12 < 2 ? 34 : 32;
    c.disc(62, 42, r, th.ink); c.disc(60, 40, r, col); if (blink(f, 12)) c.ring(60, 40, r - 4, th.on(col), 1);
    c.text('50', 61, 18, th.on(col), 'brick', 2, 0.5); c.text('% OFF', 61, 44, th.on(col), 'brick', 1, 0.5);
  }, ...SMALL),
  piece('Beta tag', (c, f, th) => {
    chip(c, th, 18, 28, 34, 24, th.text, 'V2'); chip(c, th, 52, 28, 52, 24, th.acc[2], 'BETA');
    if (blink(f, 8)) c.rect(96, 22, 6, 6, th.acc[1]);
  }, ...SMALL),
  piece('Streak', (c, f, th) => {
    const day = 1 + (Math.floor(f / 10) % 9), hot = day > 5;
    c.icon('flame', 14, 18 - (blink(f, 4) ? 2 : 0), hot ? th.acc[1] : th.acc[0], 3);
    c.text('DAY', 58, 20, th.dim, 'brick'); c.text(String(day), 58, 34 - (f % 10 < 2 ? 3 : 0), th.text, 'brick', 3);
  }, ...SMALL),
];

export const PROGRESS2 = [
  piece('Ring', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 4, 60);
    c.wedge(64, 64, 50, 0, 1, th.raised, 34); c.wedge(64, 64, 50, 0, p, p >= 1 ? th.acc[3] : th.acc[0], 34);
    c.text(`${Math.round(p * 100)}%`, 65, 60, th.text, 'brick', 1, 0.5);
    c.text(p >= 1 ? 'DONE' : 'RENDERING', 132, 40, p >= 1 ? th.acc[3] : th.text, 'brick');
    c.text(`FRAME ${count(120, p)}`, 132, 58, th.dim, 'brick'); c.text('OF 120', 132, 72, th.dim, 'brick');
  }),
  piece('Please wait', (c, f, th) => {
    for (let i = 0; i < 5; i++) { const up = [0, 6, 10, 6, 0, 0, 0, 0][(f + 8 - i) % 8]; c.rect(74 + i * 20 + 2, 52 - up + 2, 12, 12, th.ink); c.rect(74 + i * 20, 52 - up, 12, 12, acc(th, i)); }
    c.text('PLEASE WAIT', 120, 86, th.text, 'brick', 1, 0.5);
  }),
  piece('Experience', (c, f, th) => {
    const k = f % LOOP, gains = Math.min(4, Math.floor(k / 12)), up = gains >= 4, p = up ? 1 : gains / 4 + (k % 12 < 3 ? 0 : 0);
    chip(c, th, 14, 50, 36, 22, th.raised, 'LV 4'); chip(c, th, 190, 50, 36, 22, up && blink(f, 4) ? th.acc[0] : th.raised, 'LV 5');
    track(c, th, 56, 52, 128, 18, p, th.acc[2]);
    for (let i = 1; i < 4; i++) c.rect(56 + i * 32, 52, 2, 18, th.ink);
    if (!up && k % 12 < 6 && k >= 12) c.text('+25 XP', 56 + gains * 32 - 16, 36 - (k % 12) * 2, th.acc[3], 'brick', 1, 0.5);
    if (up) big(c, 'LEVEL UP', 120, 84, blink(f, 4) ? th.text : th.acc[0], th.head, 200, 26, 0.5); else c.text(`${gains * 25} OF 100 XP`, 120, 90, th.dim, 'brick', 1, 0.5);
  }),
  piece('Goal meter', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 4, 40)) * 0.78, h = Math.round(84 * p);
    c.rect(43, 13, 22, 90, th.ink); c.rect(40, 10, 22, 90, th.raised); c.disc(51, 106, 14, th.raised);
    c.disc(51, 106, 10, th.acc[1]); c.rect(46, 98 - h, 10, h + 4, th.acc[1]);
    [25, 50, 75, 100].forEach((m) => { const y = 98 - Math.round(84 * m / 100); c.rect(64, y, 8, 2, th.dim); c.text(`${m}K`, 76, y - 4, p * 100 >= m ? th.text : th.dim, 'brick'); });
    big(c, `${Math.round(p * 100)}K`, 122, 34, th.text, th.head, 106, 36); c.text('RAISED SO FAR', 122, 76, th.dim, 'brick');
  }),
  piece('Upload list', (c, f, th) => {
    const k = f % LOOP;
    [['intro.mov', 18, 'video'], ['song.wav', 34, 'note'], ['thumb.png', 52, 'image']].forEach(([n, len, id], i) => {
      const y = 12 + i * 36, p = ramp(k, 4, len), done = p >= 1;
      c.icon(id, 16, y + 2, acc(th, i)); c.text(n, 36, y, th.text);
      track(c, th, 36, y + 15, 150, 10, p, done ? th.acc[3] : acc(th, i));
      if (done) c.icon('check', 198, y + 6, th.acc[3]); else c.text(`${Math.round(p * 100)}%`, 196, y + 14, th.dim, 'brick');
    });
  }),
  piece('Hourglass', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 4, 64), top = Math.round(34 * (1 - p)), bot = Math.round(34 * p), cx = 60;
    c.rect(cx - 32, 12, 64, 6, th.text); c.rect(cx - 32, 110, 64, 6, th.text);
    poly(c, [[cx - 26, 18], [cx + 26, 18], [cx + 3, 62], [cx + 26, 110], [cx - 26, 110], [cx - 3, 62]], th.raised);
    for (let y = 0; y < top; y++) { const yy = 60 - y, w = Math.round(2 + ((60 - yy) / 42) * 22); c.rect(cx - w, yy, w * 2, 1, th.acc[0]); }
    for (let y = 0; y < bot; y++) { const yy = 108 - y, w = Math.round(((yy - 64) / 44) * 23 * (1 - y / 60)); c.rect(cx - w, yy, w * 2, 1, th.acc[0]); }
    if (p < 1) for (let y = 62; y < 108 - bot; y += 4) c.rect(cx - 1, y + (f % 4), 2, 2, th.acc[0]);
    big(c, String(Math.ceil(20 * (1 - p))), 130, 34, th.text, th.head, 90, 36); c.text(p >= 1 ? 'TIME IS UP' : 'SECONDS LEFT', 130, 76, p >= 1 && blink(f, 4) ? th.acc[1] : th.dim, 'brick');
  }),
];

export const TABLES2 = [
  piece('Price plans', (c, f, th) => {
    const k = f % LOOP;
    [['FREE', '0', 1], ['PRO', '9', 3], ['MAX', '19', 3]].forEach(([n, price, ticks], i) => {
      const best = i === 1, x = 10 + i * 75, y = best ? 8 - (blink(f, 12) ? 0 : 2) : 16, col = best ? th.acc[0] : th.line;
      if (k < 2 + i * 4) return;
      c.rect(x + 3, y + 3, 70, 108 - y + 8, th.ink); c.rect(x, y, 70, 108 - y + 8, th.panel); c.frame(x, y, 70, 108 - y + 8, col, 2); c.rect(x, y, 70, 18, col);
      c.text(n, x + 35, midY('brick', 1, y, 18), th.on(col), 'brick', 1, 0.5);
      c.text(price, x + 35, y + 26, th.text, 'brick', 2, 0.5);
      for (let j = 0; j < 3; j++) { if (k > 14 + j * 4 + i * 2) c.icon(j < ticks ? 'check' : 'xmark', x + 10 + j * 18, y + 56, j < ticks ? th.acc[3] : th.dim); }
    });
  }),
  piece('Schedule', (c, f, th) => {
    const k = f % LOOP, B = [[0, 0, 1, 'EDIT', 1], [1, 0, 2, 'DRAW', 2], [2, 1, 1, 'CODE', 0], [3, 0, 1, 'MEET', 4], [3, 2, 1, 'LIVE', 1], [4, 1, 2, 'SHIP', 3], [0, 2, 1, 'MAIL', 4]];
    ['MON', 'TUE', 'WED', 'THU', 'FRI'].forEach((d, i) => c.text(d, 56 + i * 38, 6, th.dim, 'brick', 1, 0.5));
    ['9', '12', '3'].forEach((t, i) => { c.text(t, 28, 30 + i * 32, th.dim, 'brick', 1, 1); for (let x = 36; x < 228; x += 4) c.set(x, 22 + i * 32, th.raised); });
    B.forEach(([d, r, len, n, tone], i) => {
      if (k < 4 + i * 4) return;
      const x = 38 + d * 38, y = 24 + r * 32, col = acc(th, tone), up = k < 6 + i * 4 ? 2 : 0;
      c.rect(x + 2, y + 2, 34, len * 32 - 4, th.ink); c.rect(x, y - up, 34, len * 32 - 4, col); c.text(n, x + 17, y + 6 - up, th.on(col), 'brick', 1, 0.5);
    });
  }),
  piece('Scoreboard', (c, f, th) => {
    const k = f % LOOP, a = Math.min(3, Math.floor(k / 20)), b = k > 50 ? 2 : k > 30 ? 1 : 0, just = k % 20 < 3 && k >= 20;
    c.text('HOME', 58, 10, th.acc[2], 'brick', 1, 0.5); c.text('AWAY', 182, 10, th.acc[1], 'brick', 1, 0.5);
    [[22, a, th.acc[2], just], [146, b, th.acc[1], k === 31 || k === 51]].forEach(([x, v, col, hit]) => {
      c.rect(x + 3, 29, 72, 64, th.ink); c.rect(x, 26, 72, 64, hit ? col : th.panel); c.frame(x, 26, 72, 64, col, 2);
      big(c, String(v), x + 36, 32, hit ? th.on(col) : th.text, th.head, 60, 52, 0.5);
    });
    c.text('Q3', 120, 40, th.dim, 'brick', 1, 0.5); c.text(`${Math.max(0, 59 - k)}`, 120, 56, th.text, 'brick', 1, 0.5);
    c.text('FIRST TO THREE', 120, 104, th.dim, 'brick', 1, 0.5);
  }),
  piece('What you get', (c, f, th) => {
    const k = f % LOOP, R = [['Pixel fonts', 1, 1, 1], ['Gif export', 0, 1, 1], ['Pixel UI', 0, 1, 1], ['Free cake', 0, 0, 1]];
    c.rect(192, 2, 40, 124, th.panel);
    ['FREE', 'PRO', 'MAX'].forEach((n, i) => c.text(n, 132 + i * 40, 8, i === 2 ? th.acc[0] : th.dim, 'brick', 1, 0.5));
    R.forEach(([n, ...v], r) => {
      const y = 26 + r * 24;
      c.rect(12, y + 18, 216, 1, th.line); c.text(n, 14, y + 3, th.text);
      v.forEach((on, i) => { if (k > 4 + (r * 3 + i) * 3) c.icon(on ? 'check' : 'minus', 126 + i * 40, y + 2, on ? th.acc[3] : th.dim); });
    });
  }),
  piece('Spec sheet', (c, f, th) => {
    const k = f % LOOP, R = [['SIZE', '240 BY 128'], ['SPEED', '12 STEPS'], ['COLOURS', '12'], ['BLUR', 'NONE'], ['FUN', 'LOTS']];
    box(c, 10, 6, 220, 116, th);
    R.forEach(([key, v], i) => {
      if (k < 2 + i * 5) return;
      const y = 16 + i * 20, a = 22 + c.tw(key, 'brick') + 6, b = 218 - c.tw(v, 'brick') - 6;
      c.text(key, 22, y, th.dim, 'brick'); for (let x = a; x < a + (b - a) * ramp(k, 2 + i * 5, 6); x += 4) c.rect(x, y + 7, 2, 2, th.line);
      if (k > 8 + i * 5) c.text(v, 218, y, acc(th, i), 'brick', 1, 1);
    });
  }),
];

export const STATS2 = [
  piece('Icon stat', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 4, 24));
    box(c, 14, 20, 212, 88, th);
    chip(c, th, 26, 34, 56, 56, th.acc[2]); c.icon('clock', 36, 44 - (blink(f, 10) ? 0 : 2), th.on(th.acc[2]), 3);
    c.text('WATCH TIME', 96, 32, th.dim, 'brick'); big(c, `${count(4200, p)}`, 96, 46, th.text, th.head, 118, 30);
    if (p >= 1) { c.icon('arrowUp', 96, 82, th.acc[3]); c.text('18% THIS WEEK', 112, 84, th.acc[3], 'brick'); }
  }),
  piece('Ticker tape', (c, f, th) => {
    const T = [['PIXEL', '+12', 1], ['VOXEL', '-4', 0], ['VECTOR', '+7', 1], ['ASCII', '-1', 0], ['GLITCH', '+20', 1]];
    [[26, 1, 'brick'], [74, -1, 'brick']].forEach(([y, dir], row) => {
      c.rect(0, y, 240, 28, row ? th.panel : th.raised); c.rect(0, y, 240, 2, th.line); c.rect(0, y + 26, 240, 2, th.line);
      T.forEach(([n, d, up], i) => {
        const x = ((((i * 100 + row * 50 - dir * f * 4) % 500) + 500) % 500) - 100, col = up ? th.acc[3] : th.acc[1];
        c.text(n, x, y + 9, th.text, 'brick'); c.icon(up ? 'arrowUp' : 'arrowDown', x + c.tw(n, 'brick') + 4, y + 8, col); c.text(d, x + c.tw(n, 'brick') + 20, y + 9, col, 'brick');
      });
    });
  }),
  piece('Goal tracker', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 4, 36)) * 0.75;
    c.text('ROAD TO 10K', 20, 16, th.dim, 'brick'); big(c, `${Math.round(p * 10000)}`, 20, 32, th.text, th.head, 140, 28);
    track(c, th, 20, 72, 188, 16, p, th.acc[0]);
    [0.25, 0.5, 0.75].forEach((m) => c.rect(20 + Math.round(188 * m), 68, 2, 24, p >= m ? th.text : th.dim));
    c.icon('flag', 214, 70 - (blink(f, 8) ? 0 : 2), p >= 0.75 ? th.acc[3] : th.dim);
    c.text(`${Math.round(p * 100)}% THERE`, 20, 100, th.acc[0], 'brick');
  }),
  piece('New record', (c, f, th) => {
    const k = f % LOOP, hit = k > 20;
    c.icon('trophy', 24, 36 - (hit && blink(f, 6) ? 3 : 0), hit ? th.acc[0] : th.dim, 4);
    c.text('OLD BEST', 90, 18, th.dim, 'brick'); c.text('128', 90, 32, th.dim, 'brick', 2);
    if (k > 12) c.rect(86, 41, Math.round(50 * ramp(k, 12, 5)), 3, th.acc[1]);
    if (hit) { big(c, '164', 90, 58 - (k < 24 ? 4 : 0), th.text, th.head, 130, 36); if (blink(f, 6)) c.text('NEW RECORD', 90, 102, th.acc[0], 'brick'); }
  }),
];

export const COUNTERS2 = [
  piece('Odometer', (c, f, th) => {
    const v = Math.floor(f * 3.7) % 100000, s = String(v).padStart(5, '0'), ps = String(Math.max(0, Math.floor((f - 1) * 3.7) % 100000)).padStart(5, '0');
    c.text('TOTAL VIEWS', 120, 10, th.dim, 'brick', 1, 0.5);
    for (let i = 0; i < 5; i++) {
      const x = 28 + i * 38;
      c.rect(x + 3, 33, 32, 56, th.ink); c.rect(x, 30, 32, 56, th.panel);
      big(c, s[i], x + 16, 36 - (s[i] !== ps[i] ? 5 : 0), th.text, th.head, 26, 44, 0.5);
      c.rect(x, 30, 32, 5, th.raised); c.rect(x, 81, 32, 5, th.raised); c.frame(x, 30, 32, 56, th.line, 2);
    }
    c.text('AND COUNTING', 120, 100, th.acc[0], 'brick', 1, 0.5);
  }),
  piece('Countdown ring', (c, f, th) => {
    const k = f % 78, n = 10 - Math.floor(k / 6), go = n <= 0;
    c.wedge(120, 62, 52, 0, 1, th.raised, 38);
    if (go) { if (blink(f, 4)) big(c, 'GO', 120, 40, th.acc[3], th.head, 70, 44, 0.5); return; }
    c.wedge(120, 62, 52, 0, (n - (k % 6) / 6) / 10, n <= 3 ? th.acc[1] : th.acc[0], 38);
    big(c, String(n), 120, 40 - (k % 6 === 0 ? 3 : 0), th.text, th.head, 64, 44, 0.5);
  }),
  piece('Tally', (c, f, th) => {
    const k = f % LOOP, n = Math.min(15, Math.floor(k / 4));
    for (let m = 0; m < n; m++) {
      const g = Math.floor(m / 5), j = m % 5, x = 22 + g * 58, col = acc(th, g);
      if (j < 4) c.rect(x + j * 10, 30, 4, 44, col); else c.line(x - 6, 66, x + 40, 38, th.text, 3);
    }
    big(c, String(n), 196, 34, th.text, th.head, 40, 36, 0.5); c.text('DAYS IN A ROW', 120, 96, th.dim, 'brick', 1, 0.5);
  }),
];

export const BUTTONS2 = [
  piece('Keycaps', (c, f, th) => {
    const K = [['W', 88, 14], ['A', 52, 50], ['S', 88, 50], ['D', 124, 50]], at = Math.floor(f / 8) % 5;
    const key = (l, x, y, w, on) => { const d = on ? 4 : 0, col = on ? th.acc[0] : th.panel; c.rect(x, y + 6, w, 30, th.ink); c.rect(x, y + d, w, 30, col); c.frame(x, y + d, w, 30, on ? th.text : th.line, 2); c.text(l, x + w / 2, midY('brick', 1, y + d, 28), on ? th.on(col) : th.text, 'brick', 1, 0.5); };
    K.forEach(([l, x, y], i) => key(l, x, y, 32, at === i));
    key('SPACE', 52, 88, 136, at === 4);
    c.text(['UP', 'LEFT', 'DOWN', 'RIGHT', 'JUMP'][at], 196, 30, th.acc[0], 'brick', 1, 0.5);
  }),
  piece('Sliders', (c, f, th) => {
    [['MUSIC', 0, 0], ['SOUND', 7, 2], ['VOICE', 13, 1]].forEach(([n, off, tone], i) => {
      const y = 22 + i * 34, v = tri(Math.floor(f / 2) + off), x = 70 + Math.round(120 * v), col = acc(th, tone);
      c.text(n, 14, y + 1, th.text, 'brick'); c.rect(70, y + 3, 124, 6, th.raised); c.rect(70, y + 3, x - 70, 6, col);
      c.rect(x - 2, y - 2, 10, 18, th.ink); c.rect(x - 4, y - 4, 10, 18, th.text);
      c.text(String(Math.round(v * 10)), 226, y + 1, th.dim, 'brick', 1, 1);
    });
  }),
  piece('Gamepad', (c, f, th) => {
    const dir = Math.floor(f / 8) % 4, ab = Math.floor(f / 6) % 3;
    box(c, 14, 22, 212, 88, th);
    c.rect(58, 42, 16, 48, th.raised); c.rect(42, 58, 48, 16, th.raised);
    const [dx, dy] = [[58, 42], [74, 58], [58, 74], [42, 58]][dir];
    c.rect(dx, dy, 16, 16, th.acc[0]); c.rect(62, 62, 8, 8, th.line);
    [[108, 'stop'], [126, 'play']].forEach(([x, id]) => { c.rect(x, 82, 14, 6, th.raised); });
    [[168, 76, 'B', th.acc[1], ab === 0], [198, 54, 'A', th.acc[3], ab === 1]].forEach(([x, y, l, col, on]) => {
      const d = on ? 2 : 0;
      c.disc(x + 2, y + 3, 13, th.ink); c.disc(x + d, y + d, 13, on ? th.text : col); c.text(l, x + d + 1, y + d - 4, th.on(on ? th.text : col), 'brick', 1, 0.5);
    });
  }),
  piece('Like burst', (c, f, th) => {
    const k = f % 48, on = k >= 12, t = k - 12, d = k === 12 || k === 13 ? 2 : 0;
    c.rect(63, 47, 120, 40, th.ink); c.rect(60 + d, 44 + d, 120, 40, th.panel); c.frame(60 + d, 44 + d, 120, 40, on ? th.acc[1] : th.line, 2);
    c.icon(on ? 'heart' : 'heartEmpty', 72 + d, 52 + d - (t >= 0 && t < 3 ? 3 : 0), on ? th.acc[1] : th.dim, 2);
    c.text(on ? '129' : '128', 108 + d, midY('brick', 2, 44 + d, 40), on ? th.text : th.dim, 'brick', 2);
    if (on && t < 8) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.rect(84 + Math.round(Math.cos(a) * (10 + t * 5)), 64 + Math.round(Math.sin(a) * (10 + t * 4)), 3, 3, acc(th, i)); }
    const cx = k < 12 ? 210 - k * 6 : 138, cy = k < 12 ? 116 - k * 3 : 80;
    c.icon('cursor', cx + 1, cy + 1, th.ink); c.icon('cursor', cx, cy, th.text);
  }),
  piece('Day week month', (c, f, th) => {
    const at = Math.floor(f / 16) % 3, col = th.acc[0];
    c.rect(23, 15, 200, 28, th.ink); c.rect(20, 12, 200, 28, th.raised);
    ['DAY', 'WEEK', 'MONTH'].forEach((l, i) => { const x = 22 + i * 66; if (i === at) c.rect(x, 14, 64, 24, col); c.text(l, x + 32, midY('brick', 1, 14, 24), i === at ? th.on(col) : th.dim, 'brick', 1, 0.5); });
    big(c, ['128', '940', '4200'][at], 120, 54 - (f % 16 < 2 ? 3 : 0), th.text, th.head, 200, 40, 0.5); c.text('VIEWS', 120, 104, th.dim, 'brick', 1, 0.5);
  }),
];

// A speech bubble: a block with a tail at one bottom corner.
function bubble(c, th, x, y, w, h, col, right = false) {
  c.rect(x + 3, y + 3, w, h, th.ink); c.rect(x, y, w, h, col);
  const tx = right ? x + w - 20 : x + 8;
  poly(c, [[tx, y + h - 1], [tx + 12, y + h - 1], [right ? tx + 12 : tx, y + h + 9]], col);
}
export const BUBBLES2 = [
  piece('Typing', (c, f, th) => {
    const k = f % LOOP, typing = k < 26;
    bubble(c, th, 14, 14, typing ? 64 : 130, 30, th.panel);
    if (typing) for (let i = 0; i < 3; i++) c.rect(30 + i * 14, 26 - (Math.floor(f / 2) % 4 === i ? 4 : 0), 6, 6, th.dim);
    else c.text('Is it done yet', 24, midY('gummy', 1, 14, 30), th.text);
    if (k > 44) { const col = th.acc[0], up = k < 47 ? 3 : 0; bubble(c, th, 136, 70 + up, 90, 30, col, true); c.text('Nearly', 181, midY('gummy', 1, 70 + up, 30), th.on(col), 'gummy', 1, 0.5); }
  }),
  piece('Comment', (c, f, th) => {
    const k = f % LOOP, liked = k > 40;
    c.disc(30, 30, 14, th.acc[2]); c.icon('smile', 24, 24, th.on(th.acc[2]));
    const w = c.text('PIXEL PETE', 52, 16, th.text, 'brick'); c.text('2H AGO', 62 + w, 16, th.dim, 'brick');
    c.text('This font is so crisp', 52, 34, th.text); c.text('I can hear it.', 52, 50, th.text);
    c.icon(liked ? 'heart' : 'heartEmpty', 52, 72 - (k > 40 && k < 44 ? 3 : 0), liked ? th.acc[1] : th.dim); c.text(liked ? '43' : '42', 68, 74, liked ? th.acc[1] : th.dim, 'brick');
    c.icon('chat', 100, 72, th.dim); c.text('REPLY', 116, 74, th.dim, 'brick');
    c.rect(52, 96, 172, 2, th.line);
  }),
  piece('Reactions', (c, f, th) => {
    const k = f % LOOP, I = ['laugh', 'love', 'shock', 'cry', 'cool'], hov = k < 40 ? Math.floor(k / 6) % 5 : 1;
    bubble(c, th, 20, 70, 160, 34, th.panel); c.text('Look what I made', 30, midY('gummy', 1, 70, 34), th.text);
    if (k > 4 && k < 52) {
      c.rect(23, 27, 152, 32, th.ink); c.rect(20, 24, 152, 32, th.raised);
      I.forEach((id, i) => { if (hov === i) c.icon(id, 22 + i * 29, 12, acc(th, i), 2); else c.icon(id, 28 + i * 29, 34, th.dim); });
    }
    if (k >= 44) { c.disc(178, 104, 11, th.ink); c.disc(176, 102, 11, th.acc[1]); c.icon('love', 170, 96, th.on(th.acc[1])); }
  }),
];

export const RATINGS2 = [
  piece('Mood faces', (c, f, th) => {
    const k = f % LOOP, I = ['angry', 'sad', 'neutral', 'smile', 'love'], sel = Math.min(3, Math.floor(k / 8));
    c.text('HOW WAS IT', 120, 12, th.dim, 'brick', 1, 0.5);
    I.forEach((id, i) => {
      const on = sel === i, x = 22 + i * 42;
      if (on) { c.rect(x - 3, 37, 34, 34, th.ink); c.rect(x - 6, 34 - 4, 34, 34, acc(th, i)); }
      c.icon(id, x - 1, 39 - (on ? 4 : 0), on ? th.on(acc(th, i)) : th.dim, 2);
    });
    c.text(['AWFUL', 'BAD', 'OKAY', 'GOOD', 'GREAT'][sel], 120, 88, acc(th, sel), 'brick', 2, 0.5);
  }),
  piece('Pips', (c, f, th) => {
    const k = f % LOOP;
    [['STORY', 4], ['ART', 5], ['SOUND', 3], ['PACE', 4]].forEach(([n, v], r) => {
      const y = 14 + r * 27, shown = clamp(Math.floor((k - 2 - r * 6) / 2), 0, v);
      c.text(n, 16, y + 3, th.text, 'brick');
      for (let i = 0; i < 5; i++) { const x = 84 + i * 26; c.rect(x + 2, y + 2, 20, 16, th.ink); c.rect(x, y, 20, 16, i < shown ? acc(th, r) : th.raised); }
      if (shown >= v) c.text(String(v), 224, y + 3, acc(th, r), 'brick', 1, 1);
    });
  }),
  piece('Grade', (c, f, th) => {
    const k = f % 60, hit = k >= 8, sh = hit && k < 12 ? [3, -3, 2, -1][k - 8] : 0, col = th.acc[3];
    if (!hit) { c.ring(66, 64, 52 + (8 - k) * 3, th.raised, 2); return; }
    c.disc(68 + sh, 66, 50, th.ink); c.disc(66 + sh, 64, 50, col); c.ring(66 + sh, 64, 44, th.on(col), 2);
    big(c, 'A', 66 + sh, 34, th.on(col), th.display, 60, 60, 0.5);
    c.text('SCORE', 134, 34, th.dim, 'brick'); big(c, '94', 134, 48, th.text, th.head, 90, 32); c.text('TOP MARKS', 134, 92, col, 'brick');
  }),
];
