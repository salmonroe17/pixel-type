// Pixel UI components: cards, buttons, callouts, badges, progress bars, stats, counters, tables,
// speech bubbles and ratings. Each is a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, clamp, fontH, EASES } from './ui-kit.js';
import { poly } from './ui-graphs.js';

const LOOP = 84, SMALL = [120, 80];
const acc = (th, i) => th.acc[i % th.acc.length];
const hexOf = (col) => col.map((v) => v.toString(16).padStart(2, '0')).join('');
const midY = (font, s, y, h) => Math.round(y + (h - fontH(font) * s) / 2);
const count = (v, p) => Math.round(v * clamp(p));
// A chunky button: it sits on a hard shadow and drops onto it when pressed.
function btn(c, th, x, y, w, label, col = th.acc[0], down = false, icon = null) {
  const d = down ? 2 : 0, h = 18, on = th.on(col);
  c.rect(x + 3, y + 3, w, h, th.ink);
  c.rect(x + d, y + d, w, h, col); c.frame(x + d, y + d, w, h, on);
  c.rect(x + d + 2, y + d + 2, w - 4, 1, mix(col, th.light, 0.6));
  const tw = c.tw(label, 'brick') + (icon ? 16 : 0), tx = Math.round(x + d + (w - tw) / 2);
  if (icon) c.icon(icon, tx, y + d + 3, on);
  c.text(label, tx + (icon ? 16 : 0), midY('brick', 1, y + d, h), on, 'brick');
}

export const CARDS = [
  piece('Feature card', (c, f, th) => {
    const k = f % LOOP, y = Math.round(140 - 128 * EASES.back(ramp(k, 0, 8)));
    box(c, 12, y, 216, 104, th);
    c.rect(22, y + 10, 60, 60, th.ink); c.art('pic-rocket', 28, y + 16 - (blink(f, 8) ? 2 : 0), 3);
    c.text('LIFT OFF', 92, y + 12, th.acc[0], th.head, 1);
    c.text('A card with one', 92, y + 32, th.text); c.text('of our pictures.', 92, y + 48, th.text);
    btn(c, th, 92, y + 74, 64, 'PLAY', th.acc[0], k > 40 && k < 46, 'play');
    btn(c, th, 164, y + 74, 52, 'SKIP', th.raised);
  }),
  piece('Icon trio', (c, f, th) => {
    const k = f % LOOP, items = [['bolt', 'FAST'], ['heart', 'LOVED'], ['gem', 'RARE']], at = Math.floor(f / 12) % 3;
    items.forEach(([icon, name], i) => {
      const g = EASES.back(ramp(k, i * 5, 7)), live = at === i && k > 24, h = Math.round(96 * g), col = acc(th, i);
      if (h < 20) return;
      box(c, 10 + i * 76, 112 - h - (live ? 4 : 0), 68, h, th, { line: live ? col : th.line, glow: col });
      if (h > 80) { c.art(`${icon}@3sc@${hexOf(col)}`, 28 + i * 76, 28 - (live ? 4 : 0), 2); c.text(name, 44 + i * 76, 74 - (live ? 4 : 0), live ? col : th.text, 'brick', 1, 0.5); c.rect(34 + i * 76, 90 - (live ? 4 : 0), 20, 3, col); }
    });
  }),
  piece('Loot card', (c, f, th) => {
    const k = f % LOOP;
    box(c, 64, 6, 112, 116, th, { line: th.acc[0], glow: th.acc[0] });
    c.rect(72, 14, 96, 14, th.acc[0]); c.text('LEGENDARY', 120, 16, th.on(th.acc[0]), 'brick', 1, 0.5);
    c.art(`sword@3s@${hexOf(th.acc[2])}`, 100, 34 + (blink(f, 10) ? 1 : 0), 3);
    for (let s = 0; s < 4; s++) if ((f + s * 3) % 12 < 3) c.icon('sparkle', [76, 150, 84, 146][s], [36, 40, 62, 66][s], th.text);
    ['+12 ATTACK', '+4 SPEED'].forEach((line, i) => { if (k > 10 + i * 8) c.text(line, 120, 82 + i * 14, i ? th.acc[3] : th.acc[1], 'brick', 1, 0.5); });
  }),
  piece('Profile card', (c, f, th) => {
    const k = f % LOOP, follow = k > 44;
    box(c, 10, 14, 220, 100, th);
    c.art(`smile@3c@${hexOf(th.acc[1])}`, 22, 26, 3);
    c.text('Pixel Pete', 80, 26, th.text);
    c.text('LEVEL 12', 80, 44, th.acc[0], 'brick');
    c.rect(80, 58, 136, 8, th.ink); c.rect(82, 60, Math.round(132 * 0.7 * EASES.out(ramp(k, 4, 16))), 4, th.acc[3]);
    btn(c, th, 80, 80, 100, follow ? 'FOLLOWING' : 'FOLLOW', follow ? th.acc[3] : th.acc[0], k > 40 && k < 45, follow ? 'check' : 'plus');
    c.icon('heart', 188, 83, follow && blink(f, 6) ? th.acc[1] : th.dim); c.text(String(count(128, ramp(k, 4, 16)) + (follow ? 1 : 0)), 202, 85, th.text, 'brick');
  }),
  piece('Price card', (c, f, th) => {
    const k = f % LOOP;
    box(c, 56, 4, 128, 120, th, { line: th.acc[1], glow: th.acc[1] });
    c.rect(56, 4, 128, 20, th.acc[1]); c.text('PRO PLAN', 120, 9, th.on(th.acc[1]), 'brick', 1, 0.5);
    c.icon('coin', 82, 34 + (blink(f, 8) ? 0 : 1), th.acc[0], 2); c.text(String(count(9, ramp(k, 2, 9))), 114, 32, th.text, th.display, 2);
    ['All the pixels', 'No blur ever'].forEach((line, i) => { if (k > 12 + i * 6) { c.icon('check', 66, 64 + i * 16, th.acc[3]); c.text(line, 82, 65 + i * 16, th.text); } });
    btn(c, th, 76, 98, 88, 'GET IT', th.acc[0], k > 50 && k < 56);
  }),
  piece('Flip card', (c, f, th) => {
    const k = f % 48, turn = k < 6 ? 1 - k / 6 : k < 12 ? (k - 6) / 6 : k >= 24 && k < 30 ? 1 - (k - 24) / 6 : k >= 30 && k < 36 ? (k - 30) / 6 : 1, back = (k >= 6 && k < 30), w = Math.max(4, Math.round(120 * turn)), col = back ? th.acc[2] : th.acc[1];
    box(c, 120 - w / 2, 10, w, 108, th, { fill: back ? th.panel : col, line: back ? col : th.on(col), glow: col });
    if (w > 100) {
      if (back) { c.art(`star@3s@${hexOf(th.acc[0])}`, 100, 24, 3); c.text('YOU WIN', 120, 76, th.text, th.head, 1, 0.5); c.text('a star', 120, 94, th.dim, 'gummy', 1, 0.5); } else { c.icon('question', 96, 34, th.on(col), 4); c.check(68, 16, 104, 6, th.on(col), 2); c.check(68, 106, 104, 6, th.on(col), 2); }
    }
  }),
  piece('Achievement', (c, f, th) => {
    const k = f % LOOP, y = Math.round(-50 + 82 * (k < 60 ? EASES.bounce(ramp(k, 2, 12)) : 1 - ramp(k, 60, 6)));
    box(c, 20, y, 200, 48, th, { line: th.acc[0], glow: th.acc[0] });
    c.rect(28, y + 8, 32, 32, th.acc[0]); c.icon('trophy', 32, y + 12 - (blink(f, 6) ? 1 : 0), th.on(th.acc[0]), 2);
    c.text('ACHIEVEMENT', 70, y + 9, th.acc[0], 'brick');
    c.text('First video out', 70, y + 25, th.text);
    if (k > 14 && k < 60) for (let s = 0; s < 6; s++) if ((f + s) % 4 < 2) c.rect(30 + s * 36, y + 58 + ((s * 7 + f) % 18), 3, 3, acc(th, s));
  }),
  piece('Video card', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 6, 60);
    box(c, 40, 6, 160, 116, th);
    c.rect(48, 14, 144, 64, th.ink);
    for (let s = 0; s < 10; s++) c.rect(52 + ((s * 37 + (f >> 1)) % 136), 18 + ((s * 23) % 40), 2, 2, th.dim);
    c.art('pic-saturn', 96, 22 + (blink(f, 12) ? 1 : 0), 3);
    c.rect(48, 74, 144, 4, th.raised); c.rect(48, 74, Math.round(144 * p), 4, th.acc[1]);
    c.rect(160, 58, 28, 12, th.ink); c.text(`0:${String(Math.floor(p * 42)).padStart(2, '0')}`, 186, 60, th.text, 'brick', 1, 1);
    c.text('How I drew Saturn', 48, 86, th.text);
    c.icon('eye', 48, 104, th.dim); c.text(`${count(12, p * 3)}K VIEWS`, 64, 106, th.dim, 'brick');
  }),
];

export const BUTTONS = [
  piece('Press', (c, f, th) => {
    const k = f % 36, down = k >= 14 && k < 18, x = Math.round(150 - 24 * EASES.out(ramp(k, 2, 10))), y = Math.round(100 - 34 * EASES.out(ramp(k, 2, 10)));
    btn(c, th, 70, 50, 100, 'START', th.acc[0], down);
    if (k >= 18 && k < 24) for (let s = 0; s < 8; s++) { const a = (s / 8) * Math.PI * 2, r = 50 + (k - 18) * 4; c.rect(120 + Math.cos(a) * r * 1.3, 59 + Math.sin(a) * r * 0.5, 3, 3, th.acc[0]); }
    c.icon('cursor', x + (down ? 1 : 0), y + (down ? 1 : 0), th.ink); c.icon('cursor', x - 1 + (down ? 1 : 0), y - 1 + (down ? 1 : 0), th.text);
  }),
  piece('Kinds', (c, f, th) => {
    const at = Math.floor(f / 10) % 4;
    btn(c, th, 16, 18, 96, 'PRIMARY', th.acc[0], at === 0);
    btn(c, th, 128, 18, 96, 'SECOND', th.acc[2], at === 1);
    btn(c, th, 16, 56, 96, 'QUIET', th.raised, at === 2);
    btn(c, th, 128, 56, 96, 'DANGER', th.acc[1], at === 3, 'warning');
    c.frame(16, 94, 208, 18, th.line); c.text('OFF', 120, midY('brick', 1, 94, 18), th.line, 'brick', 1, 0.5);
  }),
  piece('Icon buttons', (c, f, th) => {
    const icons = ['play', 'pause', 'skip', 'heart', 'share', 'gear'], at = Math.floor(f / 8) % icons.length;
    icons.forEach((icon, i) => {
      const live = i === at, x = 14 + i * 37, d = live ? 2 : 0, col = live ? acc(th, i) : th.raised;
      c.rect(x + 3, 47, 30, 30, th.ink); c.rect(x + d, 44 + d, 30, 30, col); c.frame(x + d, 44 + d, 30, 30, live ? th.on(col) : th.line, 2);
      c.icon(icon, x + d + 3, 47 + d, live ? th.on(col) : th.text, 2);
    });
  }),
  piece('Subscribe', (c, f, th) => {
    const k = f % 60, done = k >= 24, ring = done && k < 44 ? [0, 2, 0, -2][k % 4] : 0;
    btn(c, th, 40, 50, 124, done ? 'SUBSCRIBED' : 'SUBSCRIBE', done ? th.raised : th.acc[1], k >= 20 && k < 24, done ? 'check' : null);
    c.rect(176 + 3, 53, 24, 18, th.ink); c.rect(176, 50, 24, 18, done ? th.acc[0] : th.raised); c.frame(176, 50, 24, 18, th.on(done ? th.acc[0] : th.raised));
    c.icon(done && k < 44 ? 'bellRing' : 'bell', 182 + ring, 53, th.on(done ? th.acc[0] : th.raised));
    if (k >= 24 && k < 34) for (let s = 0; s < 6; s++) c.icon('heart', 44 + s * 24, 38 - (k - 24) * 3 - (s % 2) * 6, acc(th, s));
  }),
  piece('Switches', (c, f, th) => {
    const on = Math.floor(f / 14) % 2 === 1, slide = clamp(((f % 14)) / 3), x = on ? Math.round(slide * 22) : Math.round(22 - slide * 22);
    c.rect(33, 27, 48, 22, th.ink); c.rect(30, 24, 48, 22, on ? th.acc[3] : th.raised); c.frame(30, 24, 48, 22, th.text, 2);
    c.rect(34 + x, 28, 18, 14, th.text);
    c.text(on ? 'ON' : 'OFF', 92, 30, on ? th.acc[3] : th.dim, th.head);
    [['SOUND', true], ['MUSIC', on], ['BLUR', false]].forEach(([name, ticked], i) => {
      const bx = 30 + i * 68;
      c.rect(bx, 72, 16, 16, ticked ? th.acc[0] : th.raised); c.frame(bx, 72, 16, 16, th.text, 2);
      if (ticked) c.icon('check', bx + 2, 74, th.on(th.acc[0]));
      c.text(name, bx + 20, 76, th.text, 'brick');
    });
  }),
];

const stripes = (c, x, y, w, h, a, b, shift) => { for (let r = 0; r < h; r++) for (let i = 0; i < w; i++) c.set(x + i, y + r, Math.floor((i + r + shift) / 6) % 2 ? a : b); };
function callout(name, icon, title, lines, tone, extra) {
  return piece(name, (c, f, th) => {
    const k = f % LOOP, col = acc(th, tone), x = Math.round(-230 + 242 * EASES.back(ramp(k, 0, 8)));
    box(c, x, 22, 216, 84, th, { line: col, glow: col });
    c.rect(x, 22, 44, 84, col);
    c.icon(icon, x + 10, 50 + (blink(f, 8) ? -1 : 0), th.on(col), 2);
    c.text(title, x + 54, 32, col, th.head);
    lines.forEach((line, i) => c.text(line.slice(0, Math.max(0, (k - 8 - i * 8) * 2)), x + 54, 54 + i * 18, th.text));
    if (extra) extra(c, f, th, x);
  });
}

export const CALLOUTS = [
  callout('Info', 'info', 'GOOD TO KNOW', ['Every pixel here is', 'drawn by code.'], 2),
  callout('Warning', 'warning', 'WATCH OUT', ['This bit is hot.', 'Do not touch it.'], 0, (c, f, th, x) => { stripes(c, x, 14, 216, 6, th.acc[0], th.ink, f); stripes(c, x, 108, 216, 6, th.acc[0], th.ink, -f); }),
  callout('Tip', 'bulb', 'PRO TIP', ['Hold shift to', 'snap to the grid.'], 3),
  piece('Quote', (c, f, th) => {
    const k = f % LOOP, lines = ['Make it loud,', 'then make it louder.'];
    for (let i = 0; i < 2; i++) { c.rect(14 + i * 18, 14, 12, 12, th.acc[0]); c.rect(14 + i * 18, 26, 6, 8, th.acc[0]); }
    c.rect(8, 44, 4, 44, th.acc[1]);
    lines.forEach((line, i) => c.text(line.slice(0, Math.max(0, (k - 4 - i * 10) * 2)), 20, 48 + i * 22, th.text, 'gummy', 1));
    if (k > 36) c.text('- PIXEL PETE', 232, 104, th.dim, 'brick', 1, 1);
  }),
  piece('Lower third', (c, f, th) => {
    const k = f % LOOP, out = k > 66, w = Math.round(190 * (out ? 1 - EASES.snap(ramp(k, 66, 6)) : EASES.snap(ramp(k, 2, 6)))), w2 = Math.round(176 * (out ? 1 - ramp(k, 66, 4) : EASES.out(ramp(k, 8, 6))));
    c.rect(13, 71, w, 26, th.ink); c.rect(10, 68, w, 26, th.acc[0]);
    c.rect(13, 99, w2, 16, th.ink); c.rect(10, 96, w2, 16, th.panel); c.frame(10, 96, w2, 16, th.line);
    const s = fontH(th.head) * 2 <= 22 ? 2 : 1;
    if (w > 180) c.text('DEZ CHANG', 18, midY(th.head, s, 68, 26), th.on(th.acc[0]), th.head, s);
    if (w2 > 170 && !out) c.text('MAKES PIXEL THINGS', 16, midY('brick', 1, 96, 16), th.text, 'brick');
    if (w > 0) c.rect(10 + w, 68, 4, 26, th.text);
  }),
  piece('Breaking banner', (c, f, th) => {
    const text = 'NEW VIDEO OUT NOW  +  LIKE AND SUBSCRIBE  +  ', w = c.tw(text, 'brick');
    c.rect(0, 44, 240, 24, th.acc[1]); c.rect(0, 68, 240, 22, th.ink);
    c.text('BREAKING', 10, midY(th.head, 1, 44, 24), th.on(th.acc[1]), th.head);
    if (blink(f, 8)) c.rect(222, 52, 8, 8, th.on(th.acc[1]));
    for (let x = -((f * 3) % w); x < 240; x += w) c.text(text, x, midY('brick', 1, 68, 22), th.text, 'brick');
    stripes(c, 0, 38, 240, 6, th.acc[0], th.ink, f); stripes(c, 0, 90, 240, 6, th.acc[0], th.ink, f);
  }),
];

export const BADGES = [
  piece('Tags', (c, f, th) => {
    ['NEW', 'HOT', 'BETA', 'PRO', 'FREE', 'LIVE', 'V2', 'WIP'].forEach((name, i) => {
      const x = 12 + (i % 4) * 56, y = 26 + Math.floor(i / 4) * 44 - ((Math.floor(f / 3) % 8) === i ? 3 : 0), col = acc(th, i);
      c.rect(x + 2, y + 2, 48, 20, th.ink); c.rect(x, y, 48, 20, col); c.frame(x, y, 48, 20, th.on(col));
      c.text(name, x + 24, midY('brick', 1, y, 20), th.on(col), 'brick', 1, 0.5);
    });
  }),
  piece('Level shield', (c, f, th) => {
    const k = f % 36, lvl = 7 + (Math.floor(f / 36) % 3), pop = k < 4 ? 2 : 0;
    const pts = [[60, 8 - pop], [94 + pop, 18], [90 + pop, 50], [60, 72 + pop], [30 - pop, 50], [26 - pop, 18]];
    poly(c, pts.map(([x, y]) => [x + 3, y + 3]), th.ink); poly(c, pts, th.acc[0]);
    poly(c, [[60, 14], [86, 22], [83, 47], [60, 64], [37, 47], [34, 22]], th.acc[4 % th.acc.length]);
    c.text(String(lvl), 60, midY(th.display, 2, 18, 40), th.on(th.acc[4 % th.acc.length]), th.display, 2, 0.5);
  }, ...SMALL),
  piece('Alert count', (c, f, th) => {
    const k = f % 48, n = 1 + Math.floor(f / 48) % 9, swing = k < 10 ? [0, 2, 0, -2][k % 4] : 0;
    c.icon(k < 10 ? 'bellRing' : 'bell', 36 + swing, 18, th.text, 4);
    const r = k < 3 ? 12 : 10;
    c.disc(84, 24, r + 1, th.ink); c.disc(82, 22, r, th.acc[1]);
    c.text(String(n), 82, midY('brick', 1, 12, 20), th.on(th.acc[1]), 'brick', 1, 0.5);
  }, ...SMALL),
  piece('Status dots', (c, f, th) => {
    [['LIVE', 1, 4], ['ONLINE', 3, 12], ['AWAY', 0, 0]].forEach(([name, tone, rate], i) => {
      const lit = !rate || blink(f, rate), y = 12 + i * 22;
      c.rect(14, y, 10, 10, lit ? acc(th, tone) : th.raised); c.frame(14, y, 10, 10, th.text);
      if (rate && lit) c.frame(11, y - 3, 16, 16, acc(th, tone));
      c.text(name, 34, y + 1, th.text, 'brick');
    });
  }, ...SMALL),
  piece('Corner ribbon', (c, f, th) => {
    box(c, 14, 10, 92, 60, th, { shadow: 'none' });
    for (let d = 0; d < 14; d++) c.line(106 - 40 + d, 10, 106, 10 + 40 - d, th.acc[1], 2);
    c.icon('star', 88, 14 + (blink(f, 8) ? 0 : 1), th.on(th.acc[1]));
    c.text('SALE', 24, 44, th.text, th.head);
  }, ...SMALL),
  piece('Medal', (c, f, th) => {
    const shine = (f % 24);
    c.rect(48, 4, 10, 26, th.acc[1]); c.rect(62, 4, 10, 26, th.acc[2]);
    c.disc(62, 50, 24, th.ink); c.disc(60, 48, 24, th.acc[0]); c.ring(60, 48, 24, th.on(th.acc[0]), 2); c.ring(60, 48, 19, mix(th.acc[0], th.ink, 0.3), 1);
    c.text('1', 60, midY(th.display, 2, 28, 40), th.on(th.acc[0]), th.display, 2, 0.5);
    if (shine < 8) c.line(40 + shine * 5, 30, 34 + shine * 5, 66, th.light, 2);
  }, ...SMALL),
];

export const PROGRESS = [
  piece('Loading bar', (c, f, th) => {
    const k = f % LOOP, p = EASES.snap(ramp(k, 4, 50)) * 0.34 + ramp(k, 4, 50) * 0.66, w = Math.round(196 * p);
    c.text(`LOADING${'.'.repeat(Math.floor(f / 4) % 4)}`, 20, 30, th.text, th.head);
    c.rect(23, 59, 200, 24, th.ink); c.rect(20, 56, 200, 24, th.raised); c.frame(20, 56, 200, 24, th.text, 2);
    stripes(c, 22, 58, w, 20, th.acc[0], mix(th.acc[0], th.ink, 0.3), -f * 2);
    c.text(`${Math.round(p * 100)}%`, 220, 90, th.acc[0], th.head, 1, 1);
    if (p >= 1 && blink(f, 4)) c.text('READY!', 20, 90, th.acc[3], th.head);
  }),
  piece('Blocks', (c, f, th) => {
    const k = f % LOOP, lit = Math.min(12, Math.floor((k - 2) / 4));
    for (let i = 0; i < 12; i++) {
      const on = i < lit, fresh = i === lit - 1, col = i > 9 ? th.acc[1] : i > 6 ? th.acc[0] : th.acc[3];
      c.rect(16 + i * 18, 52 - (fresh ? 4 : 0), 14, on ? 28 + (fresh ? 4 : 0) : 28, on ? col : th.raised);
      if (on) c.rect(16 + i * 18, 52 - (fresh ? 4 : 0), 14, 3, mix(col, th.light, 0.5));
    }
    c.text(`${Math.max(0, lit)}/12`, 120, 94, th.text, th.head, 1, 0.5);
  }),
  piece('Health bar', (c, f, th) => {
    const k = f % 96, hp = k < 40 ? 1 - 0.75 * EASES.snap(ramp(k, 6, 30)) : 0.25 + 0.75 * EASES.out(ramp(k, 50, 16)), hit = k > 6 && k < 38 && k % 10 < 2;
    const col = hp > 0.6 ? th.acc[3] : hp > 0.3 ? th.acc[0] : th.acc[1], dx = hit ? 2 : 0;
    c.icon(hp <= 0.3 && blink(f, 4) ? 'heartEmpty' : 'heart', 14 + dx, 48, th.acc[1], 2);
    c.rect(47 + dx, 53, 176, 20, th.ink); c.rect(44 + dx, 50, 176, 20, th.raised); c.frame(44 + dx, 50, 176, 20, th.text, 2);
    c.rect(47 + dx, 53, Math.round(170 * hp), 14, col); c.rect(47 + dx, 53, Math.round(170 * hp), 3, mix(col, th.light, 0.5));
    c.text(`${Math.round(hp * 100)} / 100`, 220, 78, th.text, 'brick', 1, 1);
    c.text(k >= 50 && k < 70 ? 'POTION!' : hp <= 0.3 ? 'DANGER' : 'HP', 44, 30, k >= 50 && k < 70 ? th.acc[3] : col, th.head);
  }),
  piece('Level up', (c, f, th) => {
    const k = f % 72, p = ramp(k, 2, 34), up = k >= 38;
    c.text(`LV ${up ? 8 : 7}`, 20, 26, up ? th.acc[0] : th.text, th.head, 2);
    c.rect(23, 69, 200, 14, th.ink); c.rect(20, 66, 200, 14, th.raised);
    c.rect(20, 66, up ? Math.round(40 * ramp(k, 44, 10)) : Math.round(200 * p), 14, th.acc[2]);
    c.frame(20, 66, 200, 14, th.text, 2);
    c.text(`${up ? count(200, ramp(k, 44, 10)) : count(1000, p)} XP`, 220, 88, th.dim, 'brick', 1, 1);
    if (up && k < 62) { if (blink(f, 2)) c.text('LEVEL UP!', 124, 28, th.acc[0], th.head, 1); for (let s = 0; s < 10; s++) c.rect(20 + s * 22, 60 - (k - 38) * 3 + ((s * 13) % 20), 3, 3, acc(th, s)); }
  }),
  piece('Spinners', (c, f, th) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, age = (Math.floor(f / 1) - i + 80) % 8;
      c.rect(50 + Math.round(Math.sin(a) * 22) - 4, 58 - Math.round(Math.cos(a) * 22) - 4, 8, 8, age === 0 ? th.text : age < 3 ? th.acc[0] : th.raised);
    }
    c.wedge(120, 58, 26, 0, 1, th.raised, 18); c.wedge(120, 58, 26, (Math.floor(f / 2) % 8) / 8, (Math.floor(f / 2) % 8) / 8 + 0.3, th.acc[1], 18);
    for (let i = 0; i < 3; i++) c.rect(170 + i * 18, 52 - (Math.floor(f / 2) % 4 === i ? 8 : 0), 12, 12, acc(th, i + 2));
    c.text('PLEASE WAIT', 120, 100, th.dim, 'brick', 1, 0.5);
  }),
  piece('Download', (c, f, th) => {
    const k = f % LOOP, p = ramp(k, 4, 48), done = p >= 1;
    box(c, 12, 26, 216, 76, th);
    c.icon(done ? 'check' : 'download', 24, 40 + (!done && blink(f, 4) ? 2 : 0), done ? th.acc[3] : th.acc[2], 2);
    c.text(done ? 'Saved to disk' : 'pixel-pack.zip', 58, 38, th.text);
    c.text(done ? 'DONE' : `${count(48, p)} OF 48 MB`, 58, 56, th.dim, 'brick');
    c.rect(24, 78, 192, 10, th.ink);
    for (let i = 0; i < Math.round(p * 24); i++) c.rect(24 + i * 8, 80, 6, 6, done ? th.acc[3] : th.acc[2]);
  }),
  piece('Battery', (c, f, th) => {
    const k = f % LOOP, cells = Math.min(5, Math.floor(k / 8));
    c.rect(53, 43, 130, 50, th.ink); c.rect(50, 40, 130, 50, th.panel); c.frame(50, 40, 130, 50, th.text, 3); c.rect(180, 54, 8, 22, th.text);
    for (let i = 0; i < 5; i++) if (i < cells || (i === cells && blink(f, 4))) c.rect(58 + i * 23, 48, 19, 34, cells < 2 ? th.acc[1] : cells < 4 ? th.acc[0] : th.acc[3]);
    c.icon('bolt', 106, 14, blink(f, 6) ? th.acc[0] : th.dim, 2);
    c.text(`${cells * 20}%`, 120, 100, th.text, th.head, 1, 0.5);
  }),
];

export const STATS = [
  piece('Big number', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 2, 24)), text = `${count(128, p)}K`;
    c.text('SUBSCRIBERS', 120, 14, th.dim, th.head, 1, 0.5);
    c.text(text, 123, 39, th.ink, th.display, 3, 0.5); c.text(text, 120, 36, th.acc[0], th.display, 3, 0.5);
    if (p >= 1) { c.icon('arrowUp', 84, 96 - (blink(f, 6) ? 2 : 0), th.acc[3]); c.text('+12% THIS WEEK', 100, 98, th.acc[3], 'brick'); }
  }),
  piece('Stat trio', (c, f, th) => {
    const k = f % LOOP;
    [['eye', 'VIEWS', 940, 'K'], ['heart', 'LIKES', 87, 'K'], ['clock', 'HOURS', 52, '']].forEach(([icon, name, v, unit], i) => {
      const g = EASES.back(ramp(k, i * 6, 8)), y = Math.round(130 - 114 * g), col = acc(th, i);
      box(c, 8 + i * 77, y, 70, 96, th, { line: col, glow: col });
      c.icon(icon, 31 + i * 77, y + 10, col, 2);
      c.text(`${count(v, ramp(k, 8 + i * 6, 16))}${unit}`, 43 + i * 77, y + 44, th.text, th.head, 1, 0.5);
      c.text(name, 43 + i * 77, y + 70, th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Spark stat', (c, f, th) => {
    const k = f % LOOP, data = [8, 12, 9, 16, 14, 22, 19, 30, 26, 38], upto = Math.min(data.length - 1, Math.max(0, k - 4) / 3);
    box(c, 12, 16, 216, 96, th);
    c.text('WATCH TIME', 24, 28, th.dim, 'brick');
    c.text(`${count(384, upto / 9)}H`, 24, 46, th.text, th.display, 2);
    for (let i = 1; i < data.length && i - 1 < upto; i++) c.line(120 + (i - 1) * 11, 96 - data[i - 1] * 1.6, 120 + i * 11, 96 - data[i] * 1.6, th.acc[3], 2);
    for (let i = 0; i < data.length && i <= upto; i++) c.rect(119 + i * 11, 98, 4, 4, th.line);
    c.icon('trend', 24, 88, th.acc[3]); c.text('+38%', 40, 90, th.acc[3], 'brick');
  }),
  piece('Up and down', (c, f, th) => {
    const k = f % LOOP;
    [['CLICKS', 24, true], ['SKIPS', 9, false]].forEach(([name, v, good], i) => {
      const col = good ? th.acc[3] : th.acc[1], y = 14 + i * 56, p = ramp(k, 4 + i * 10, 14);
      box(c, 12, y, 216, 44, th, { line: col, glow: col });
      c.icon(good ? 'arrowUp' : 'arrowDown', 22, y + 10 + (blink(f, 6) ? (good ? -2 : 2) : 0), col, 2);
      c.text(name, 56, y + 10, th.dim, 'brick'); c.text(`${good ? '+' : '-'}${count(v, p)}%`, 56, y + 24, col, th.head);
      for (let b = 0; b < 8; b++) { const h = Math.round((good ? 4 + b * 3 : 26 - b * 3) * p); c.rect(150 + b * 9, y + 36 - h, 6, h, col); }
    });
  }),
  piece('Milestone', (c, f, th) => {
    const k = f % LOOP, hit = k > 26;
    if (hit) for (let s = 0; s < 12; s++) { const a = (s / 12) * Math.PI * 2 + (blink(f, 4) ? 0.26 : 0); c.line(120 + Math.sin(a) * 50, 60 - Math.cos(a) * 34, 120 + Math.sin(a) * 100, 60 - Math.cos(a) * 64, s % 2 ? th.acc[0] : th.acc[1], 2); }
    const text = hit ? '100K' : `${count(99, ramp(k, 2, 24))}K`;
    c.rect(56, 34, 128, 52, th.bg);
    c.text(text, 123, 41, th.ink, th.display, 3, 0.5); c.text(text, 120, 38, hit ? th.acc[0] : th.text, th.display, 3, 0.5);
    if (hit && blink(f, 6)) c.text('THANK YOU!', 120, 104, th.text, th.head, 1, 0.5);
  }),
];

const digit = (c, th, x, y, ch, col = th.panel, drop = 0) => {
  c.rect(x + 3, y + 3, 34, 50, th.ink); c.rect(x, y, 34, 50, col); c.frame(x, y, 34, 50, th.line, 2);
  c.text(ch, x + 17, midY(th.display, 2, y, 50) + drop, th.on(col) === th.dark && col === th.panel ? th.text : th.on(col), th.display, 2, 0.5);
  c.rect(x, y + 24, 34, 2, th.ink);
};
export const COUNTERS = [
  piece('Three two one', (c, f, th) => {
    const k = f % 48, n = Math.floor(k / 10), sub = k % 10, text = n < 3 ? String(3 - n) : 'GO!', s = n < 3 ? (sub < 2 ? 5 : 4) : 3, col = n < 3 ? acc(th, n) : th.acc[3];
    if (n >= 3 && blink(f, 2)) c.check(0, 0, 240, 128, th.raised, 4);
    c.ring(120, 64, 56, th.raised, 6); c.wedge(120, 64, 56, 0, n < 3 ? (sub + 1) / 10 : 1, col, 50);
    c.text(text, 123, midY(th.display, s, 0, 128) + 3, th.ink, th.display, s, 0.5); c.text(text, 120, midY(th.display, s, 0, 128), col, th.display, s, 0.5);
  }),
  piece('Flip clock', (c, f, th) => {
    const secs = 599 - (Math.floor(f / 12) % 600), text = `${String(Math.floor(secs / 60)).padStart(2, '0')}${String(secs % 60).padStart(2, '0')}`, sub = f % 12;
    [...text].forEach((ch, i) => digit(c, th, 22 + i * 40 + (i > 1 ? 18 : 0), 38, ch, th.panel, i === 3 && sub < 2 ? -4 : 0));
    if (blink(f, 12)) { c.rect(106, 52, 6, 6, th.acc[0]); c.rect(106, 70, 6, 6, th.acc[0]); }
    c.text('STARTING IN', 120, 14, th.dim, th.head, 1, 0.5);
  }),
  piece('Score', (c, f, th) => {
    const k = f % LOOP, score = count(48250, EASES.out(ramp(k, 2, 40)));
    c.text('SCORE', 20, 18, th.dim, th.head);
    c.text(String(score).padStart(6, '0'), 20, 40, th.acc[0], th.display, 2);
    for (let i = 0; i < 5; i++) { const age = (k - i * 8 + LOOP) % LOOP; if (age < 12) { c.icon('coin', 36 + i * 38, 108 - age * 3, th.acc[0]); c.text('+50', 52 + i * 38, 110 - age * 3, th.text, 'brick'); } }
    c.text('X3 COMBO', 220, 18, blink(f, 4) ? th.acc[1] : th.text, 'brick', 1, 1);
  }),
  piece('Days to go', (c, f, th) => {
    const k = f % 72, days = 7 - Math.floor(k / 10) % 8, sub = k % 10;
    c.rect(73, 17, 100, 100, th.ink); c.rect(70, 14, 100, 100, th.panel); c.rect(70, 14, 100, 24, th.acc[1]); c.frame(70, 14, 100, 100, th.line, 2);
    c.rect(88, 8, 6, 14, th.text); c.rect(146, 8, 6, 14, th.text);
    c.text('DAYS LEFT', 120, 20, th.on(th.acc[1]), 'brick', 1, 0.5);
    c.text(String(days), 120, midY(th.display, 3, 40, 72) + (sub < 2 ? -6 + sub * 3 : 0), days ? th.text : th.acc[0], th.display, 3, 0.5);
  }),
  piece('Stopwatch', (c, f, th) => {
    const t = f % 240, a = ((t % 120) / 120) * Math.PI * 2;
    c.rect(114, 6, 12, 10, th.text); c.disc(123, 69, 46, th.ink); c.disc(120, 66, 46, th.panel); c.ring(120, 66, 46, th.text, 3);
    for (let i = 0; i < 12; i++) { const b = (i / 12) * Math.PI * 2; c.rect(120 + Math.sin(b) * 38 - 1, 66 - Math.cos(b) * 38 - 1, 3, 3, i % 3 ? th.line : th.acc[0]); }
    c.line(120, 66, 120 + Math.sin(a) * 32, 66 - Math.cos(a) * 32, th.acc[1], 2); c.disc(120, 66, 3, th.text);
    c.text(`${Math.floor(t / 12)}.${Math.floor(((t % 12) / 12) * 10)}`, 120, 82, th.text, 'brick', 1, 0.5);
  }),
];

export const TABLES = [
  piece('Leaderboard', (c, f, th) => {
    const k = f % LOOP, names = ['PETE', 'MAYA', 'ZED', 'KIKI'], scores = [9800, 8450, 7200, 6100], swap = k > 44, p = EASES.out(ramp(k, 44, 6));
    c.rect(8, 6, 224, 18, th.acc[0]); c.text('RANK', 16, 10, th.on(th.acc[0]), 'brick'); c.text('NAME', 70, 10, th.on(th.acc[0]), 'brick'); c.text('SCORE', 224, 10, th.on(th.acc[0]), 'brick', 1, 1);
    names.forEach((name, i) => {
      const row = i === 2 ? 2 - p : i === 1 ? 1 + p : i, y = Math.round(28 + row * 24), rising = i === 2 && swap, rank = Math.round(row) + 1;
      if (k < 2 + i * 4) return;
      c.rect(8, y, 224, 21, rising ? th.acc[3] : i % 2 ? th.panel : th.raised);
      const ink = rising ? th.on(th.acc[3]) : th.text;
      if (rank === 1) c.icon('crown', 16, y + 4, rising ? ink : th.acc[0]); else c.text(String(rank), 20, y + 6, ink, 'brick');
      c.text(name, 70, y + 6, ink, 'brick'); c.text(String(i === 2 && swap ? count(9100, 0.79 + p * 0.21) : scores[i]), 224, y + 6, ink, 'brick', 1, 1);
      if (rising && blink(f, 4)) c.icon('arrowUp', 44, y + 4, ink);
    });
  }),
  piece('Compare', (c, f, th) => {
    const k = f % LOOP, rows = [['Pixels', 1, 1], ['Blur', 0, 1], ['Free', 1, 0], ['Fun', 1, 0]];
    c.rect(126, 4, 52, 120, mix(th.bg, th.acc[3], 0.15));
    c.text('US', 152, 8, th.acc[3], th.head, 1, 0.5); c.text('THEM', 202, 8, th.acc[1], th.head, 1, 0.5);
    rows.forEach(([name, us, them], i) => {
      const y = 28 + i * 24;
      c.rect(8, y - 4, 224, 1, th.line);
      c.text(name, 12, y + 2, th.text);
      if (k > 6 + i * 10) c.icon(us ? 'check' : 'xmark', 146, y + (k < 9 + i * 10 ? -2 : 1), us ? th.acc[3] : th.acc[1]);
      if (k > 11 + i * 10) c.icon(them ? 'check' : 'xmark', 196, y + (k < 14 + i * 10 ? -2 : 1), them ? th.acc[3] : th.acc[1]);
    });
  }),
  piece('Stat sheet', (c, f, th) => {
    const k = f % LOOP, stats = [['sword', 'ATTACK', 0.8], ['shield', 'DEFENCE', 0.55], ['bolt', 'SPEED', 0.95], ['heart', 'CHARM', 0.4]];
    box(c, 8, 6, 224, 116, th);
    stats.forEach(([icon, name, v], i) => {
      const y = 18 + i * 25, p = EASES.out(ramp(k, 4 + i * 6, 12)), col = acc(th, i);
      c.icon(icon, 18, y, col); c.text(name, 36, y + 2, th.text, 'brick');
      for (let b = 0; b < 10; b++) c.rect(104 + b * 10, y, 8, 12, b < Math.round(v * 10 * p) ? col : th.raised);
      c.text(String(count(v * 99, p)), 224, y + 2, th.text, 'brick', 1, 1);
    });
  }),
];

// The little tail under a speech bubble.
function tail(c, x, y, fill, line, right = false) {
  for (let r = 0; r < 9; r++) { const w = 10 - r, xx = right ? x - w : x; c.rect(xx, y + r, w, 1, fill); c.set(right ? x - 1 : x, y + r, line); c.set(right ? x - w - 1 : x + w, y + r, line); }
}
export const BUBBLES = [
  piece('Speech', (c, f, th) => {
    const k = f % LOOP, lines = ['Hey! Listen to', 'this one thing.'], g = EASES.back(ramp(k, 0, 6)), h = Math.round(64 * g);
    if (h < 16) return;
    box(c, 20, 84 - h, 200, h, th, { border: 'thick', shadow: 'hard', fill: th.light, line: th.dark });
    tail(c, 44, 82, th.light, th.dark);
    if (g >= 1) lines.forEach((l, i) => c.text(l.slice(0, Math.max(0, (k - 6 - i * 8) * 2)), 34, 34 + i * 20, th.dark));
  }),
  piece('Thought', (c, f, th) => {
    const k = f % LOOP, bob = blink(f, 12) ? 1 : 0;
    if (k > 2) c.disc(40, 112, 4, th.light);
    if (k > 6) c.disc(54, 98, 7, th.light);
    if (k > 10) {
      for (const [x, y, r] of [[80, 54, 26], [120, 44, 30], [164, 52, 28], [196, 62, 18], [100, 70, 22], [150, 72, 22]]) c.disc(x, y + bob, r, th.light);
      c.text('What if it was', 130, 42 + bob, th.dark, 'gummy', 1, 0.5); c.text(`all pixels${'.'.repeat(Math.floor(f / 4) % 4)}`, 130, 60 + bob, th.dark, 'gummy', 1, 0.5);
    }
  }),
  piece('Shout', (c, f, th) => {
    const big = blink(f, 4), pts = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 1 : 0.72 + (big ? 0.06 : 0); pts.push([120 + Math.sin(a) * 112 * r, 64 - Math.cos(a) * 58 * r]); }
    poly(c, pts.map(([x, y]) => [x + 4, y + 4]), th.ink); poly(c, pts, th.acc[0]);
    c.text('WOW!', 122, midY(th.display, 3, 0, 128) + 2, th.ink, th.display, 3, 0.5); c.text('WOW!', 120, midY(th.display, 3, 0, 128), th.acc[1], th.display, 3, 0.5);
  }),
  piece('Chat thread', (c, f, th) => {
    const k = f % LOOP, msgs = [['did you see it', 0], ['the new video?', 0], ['YES. so good', 1]];
    msgs.forEach(([text, mine], i) => {
      if (k < 4 + i * 14) return;
      const w = c.tw(text) + 16, y = 10 + i * 34, x = mine ? 228 - w : 12, col = mine ? th.acc[2] : th.raised, up = k < 7 + i * 14 ? 2 : 0;
      c.rect(x + 2, y + 2 - up, w, 22, th.ink); c.rect(x, y - up, w, 22, col); c.frame(x, y - up, w, 22, th.on(col));
      tail(c, mine ? x + w - 6 : x + 6, y + 21 - up, col, th.on(col), mine);
      c.text(text, x + 8, y + 5 - up, th.on(col));
    });
    if (k > 20 && k < 32) for (let d = 0; d < 3; d++) c.rect(196 + d * 10, 90 - (Math.floor(f / 2) % 3 === d ? 4 : 0), 6, 6, th.dim);
  }),
  piece('Dialogue box', (c, f, th) => {
    const k = f % LOOP, lines = ['It is dangerous to go', 'alone. Take this font.'];
    box(c, 8, 50, 224, 70, th);
    c.rect(16, 40, 72, 18, th.acc[0]); c.frame(16, 40, 72, 18, th.on(th.acc[0])); c.text('OLD MAN', 52, midY('brick', 1, 40, 18), th.on(th.acc[0]), 'brick', 1, 0.5);
    c.art(`smile@2c@${hexOf(th.acc[2])}`, 184, 8 + (k % 6 < 3 && k < 52 ? 1 : 0), 2);
    let used = 0;
    lines.forEach((l, i) => { c.text(l.slice(0, Math.max(0, k * 1 - 4 - used)), 20, 70 + i * 20, th.text); used += l.length; });
    if (k > 52 && blink(f, 6)) c.icon('chevronDown', 212, 104, th.acc[0]);
  }),
];

function rate(c, th, icon, empty, x, y, n, lit, f, col, s = 2) {
  for (let i = 0; i < n; i++) {
    const on = i < lit, fresh = i === lit - 1 && f >= 0 && f < 3;
    c.icon(on ? icon : empty, x + i * (12 * s + 6) + 2, y + 2 - (fresh ? 4 : 0), th.ink, s);
    c.icon(on ? icon : empty, x + i * (12 * s + 6), y - (fresh ? 4 : 0), on ? col : th.line, s);
  }
}
export const RATINGS = [
  piece('Stars', (c, f, th) => {
    const k = f % 60, lit = Math.min(4, Math.floor(k / 6));
    rate(c, th, 'star', 'starEmpty', 48, 36, 5, lit, k % 6, th.acc[0]);
    c.text(`${lit}.0`, 120, 80, th.text, th.head, 2, 0.5);
    c.text('OUT OF 5', 120, 108, th.dim, 'brick', 1, 0.5);
  }),
  piece('Hearts', (c, f, th) => {
    const k = f % 72, lit = k < 36 ? Math.max(0, 5 - Math.floor(k / 9)) : Math.min(5, Math.floor((k - 36) / 5));
    rate(c, th, 'heart', 'heartEmpty', 48, 40, 5, lit, k < 36 ? -1 : (k - 36) % 5, th.acc[1]);
    c.text(lit <= 1 ? 'LOW HEALTH' : lit === 5 ? 'FULL HEALTH' : `${lit} HEARTS`, 120, 86, lit <= 1 && blink(f, 4) ? th.acc[1] : th.text, th.head, 1, 0.5);
  }),
  piece('Score out of ten', (c, f, th) => {
    const k = f % LOOP, p = EASES.back(ramp(k, 4, 10)), v = count(9, ramp(k, 4, 10));
    c.disc(83, 67, Math.round(46 * p), th.ink); c.disc(80, 64, Math.round(46 * p), th.acc[0]);
    if (p > 0.9) { c.ring(80, 64, 46, th.on(th.acc[0]), 3); c.text(String(v), 80, midY(th.display, 3, 18, 92), th.on(th.acc[0]), th.display, 3, 0.5); }
    c.text('/10', 140, 44, th.text, th.head, 2);
    if (k > 20) c.text('MUST PLAY', 140, 80, blink(f, 8) ? th.acc[1] : th.text, 'brick');
  }),
  piece('Thumbs', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 4, 20)), up = Math.round(176 * 0.86 * p), down = Math.round(176 * 0.14 * p);
    c.icon('thumb', 14, 28 - (k > 24 && blink(f, 6) ? 2 : 0), th.acc[3], 2); c.rect(48, 32, 176, 16, th.raised); c.rect(48, 32, up, 16, th.acc[3]); c.text(`${count(86, p)}%`, 224, 54, th.acc[3], 'brick', 1, 1);
    c.icon('thumbDown', 14, 74, th.acc[1], 2); c.rect(48, 78, 176, 16, th.raised); c.rect(48, 78, down, 16, th.acc[1]); c.text(`${count(14, p)}%`, 224, 100, th.acc[1], 'brick', 1, 1);
  }),
];
