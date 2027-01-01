// Pixel UI components: title cards, windows, game HUD, comparisons and diagrams.
// Each is a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, clamp, fontH, EASES } from './ui-kit.js';
import { poly } from './ui-graphs.js';

const LOOP = 84;
const STEPS = ['IDEA', 'BUILD', 'TEST', 'SHIP'];
const acc = (th, i) => th.acc[i % th.acc.length];
export const midY = (font, s, y, h) => Math.round(y + (h - fontH(font) * s) / 2);
const grow = (k, i, gap = 3, len = 10, ease = 'out') => EASES[ease](ramp(k, 2 + i * gap, len));
// The largest whole-number size at which a line fits a space, so any font (and any words typed in) stays inside.
export const fit = (c, str, font, maxW, maxH) => { let s = 1; while (s < 6 && c.tw(str, font, s + 1) <= maxW && fontH(font) * (s + 1) <= maxH) s++; return s; };
export const big = (c, str, x, y, col, font, maxW, maxH, align = 0) => { const s = fit(c, str, font, maxW, maxH); c.text(str, x, midY(font, s, y, maxH), col, font, s, align); };
export function arrow(c, x0, y0, x1, y1, col, t = 2) {
  c.line(x0, y0, x1, y1, col, t);
  const a = Math.atan2(y1 - y0, x1 - x0);
  for (const d of [2.5, -2.5]) c.line(x1, y1, Math.round(x1 + Math.cos(a + d) * 6), Math.round(y1 + Math.sin(a + d) * 6), col, t);
}
// A flat label tile on a hard shadow.
export function chip(c, th, x, y, w, h, col, label = '', font = 'brick') {
  c.rect(x + 2, y + 2, w, h, th.ink); c.rect(x, y, w, h, col); c.frame(x, y, w, h, th.on(col));
  if (label) c.text(label, x + Math.round(w / 2), midY(font, 1, y, h), th.on(col), font, 1, 0.5);
}
// A window: a title bar with three buttons over a panel.
export function win(c, th, x, y, w, h, title, col = th.acc[0]) {
  c.rect(x + 4, y + 4, w, h, th.ink); c.rect(x, y, w, h, th.panel); c.frame(x, y, w, h, th.text, 2);
  c.rect(x + 2, y + 2, w - 4, 14, col); c.rect(x + 2, y + 16, w - 4, 2, th.text);
  if (title) c.text(title, x + 8, midY('brick', 1, y + 2, 14), th.on(col), 'brick');
  for (let i = 0; i < 3; i++) { c.rect(x + w - 14 - i * 12, y + 5, 8, 8, th.on(col)); c.rect(x + w - 12 - i * 12, y + 7, 4, 4, col); }
}

export const TITLES = [
  piece('Chapter card', (c, f, th) => {
    const k = f % LOOP;
    c.text('CHAPTER', 20, 12, th.dim, 'brick');
    if (k > 3) big(c, '03', 20, 26 - (k < 6 ? 3 : 0), th.acc[0], th.display, 120, 46);
    if (k > 9) big(c, 'THE GRID', 20, 78, th.text, th.head, 200, 20);
    c.rect(20, 104, Math.round(200 * EASES.out(ramp(k, 12, 10))), 3, th.acc[1]); c.rect(20, 110, Math.round(120 * EASES.out(ramp(k, 16, 10))), 3, th.acc[2]);
  }),
  piece('Kicker and headline', (c, f, th) => {
    const k = f % LOOP, a = clamp(EASES.out(ramp(k, 2, 6))), w = c.tw('NEW VIDEO', 'brick') + 14;
    if (a > 0) { c.rect(16, 16, Math.round(w * a), 18, th.acc[1]); if (a >= 1) c.text('NEW VIDEO', 23, midY('brick', 1, 16, 18), th.on(th.acc[1]), 'brick'); }
    ['I MADE A FONT', 'OUT OF PIXELS'].forEach((l, i) => {
      const g = EASES.out(ramp(k, 8 + i * 5, 6));
      if (g > 0) big(c, l, 16 + Math.round((1 - g) * 30), 44 + i * 32, i ? th.acc[0] : th.text, th.head, 208, 26);
    });
  }),
  piece('Part banner', (c, f, th) => {
    const k = f % LOOP, w = Math.round(240 * EASES.snap(ramp(k, 2, 6))), col = th.acc[0];
    c.rect(0, 36, w, 52, col); c.check(0, 88, w, 6, col, 2); c.check(0, 30, w, 6, col, 2);
    if (w >= 240) { big(c, 'PART TWO', 120, 40, th.on(col), th.display, 212, 44, 0.5); if (k > 14) c.text('THE BUILD', 120, 104, th.text, 'brick', 1, 0.5); }
  }),
  piece('End card', (c, f, th) => {
    const k = f % LOOP;
    c.text('THANKS FOR WATCHING', 120, 8, th.text, 'brick', 1, 0.5);
    [[12, 'WATCH NEXT'], [136, 'NEWEST']].forEach(([x, n], i) => {
      const g = EASES.back(ramp(k, 4 + i * 6, 6));
      if (g < 0.5) return;
      box(c, x, 26, 92, 54, th, { line: acc(th, i + 1) }); c.icon('play', x + 34, 41, blink(f + i * 6, 12) ? th.text : th.dim, 2);
      c.text(n, x + 46, 88, th.dim, 'brick', 1, 0.5);
    });
    c.disc(122, 55, 13, th.ink); c.disc(120, 53, 13, th.acc[0]); c.icon('user', 114, 47, th.on(th.acc[0]));
    if (k > 20) chip(c, th, 78, 104, 84, 18, blink(f, 10) ? th.acc[1] : th.raised, 'SUBSCRIBE');
  }),
  piece('Stamp', (c, f, th) => {
    const k = f % 60, col = th.acc[1];
    if (k < 8) { const s = 8 - k; c.frame(28 - s * 3, 26 - s * 2, 184 + s * 6, 60 + s * 4, th.raised, 2); return; }
    const sh = k < 12 ? [3, -3, 2, -1][k - 8] : 0, x = 28 + sh;
    c.frame(x, 26, 184, 60, col, 4); c.frame(x + 7, 33, 170, 46, col, 1);
    big(c, 'APPROVED', 120 + sh, 38, col, th.head, 156, 36, 0.5);
    if (k < 14) [[20, 20], [216, 20], [20, 90], [216, 90]].forEach(([dx, dy], i) => c.rect(dx + (i % 2 ? 1 : -1) * (k - 8) * 2, dy + (i > 1 ? 1 : -1) * (k - 8) * 2, 3, 3, th.text));
    c.text('BY THE GRID', 120, 100, th.dim, 'brick', 1, 0.5);
  }),
  piece('Up next', (c, f, th) => {
    const k = f % LOOP;
    c.text('UP NEXT', 18, 14, th.acc[0], 'brick');
    for (let i = 0; i < 6; i++) c.icon('chevronRight', 76 + i * 10, 12, i === Math.floor(f / 2) % 6 ? th.text : th.raised);
    box(c, 14, 34, 212, 80, th);
    c.rect(24, 44, 76, 60, th.ink); c.art('pic-gamepad', 38, 50 - (blink(f, 8) ? 2 : 0), 3);
    c.text('HOW I MADE', 110, 48, th.text, 'brick'); c.text('A TINY GAME', 110, 62, th.text, 'brick');
    c.rect(110, 88, 104, 6, th.raised); c.rect(110, 88, Math.round(104 * ramp(k, 6, 70)), 6, th.acc[0]);
  }),
  piece('Big question', (c, f, th) => {
    const k = f % LOOP, bob = blink(f, 10) ? 0 : 3;
    c.icon('question', 21, 31 + bob, th.ink, 6); c.icon('question', 16, 26 + bob, th.acc[0], 6);
    if (k > 6) big(c, 'BUT WHY', 100, 30, th.text, th.head, 128, 34);
    if (k > 14) c.text('does it work', 100, 74, th.dim);
    if (k > 14) c.rect(100, 90, Math.round(120 * EASES.out(ramp(k, 14, 8))), 3, th.acc[1]);
  }),
  piece('New area', (c, f, th) => {
    const k = f % LOOP, w = Math.round(104 * EASES.out(ramp(k, 2, 10)));
    for (const y of [44, 88]) { c.rect(120 - w, y, w * 2, 2, th.text); c.rect(118 - w, y - 2, 6, 6, th.acc[0]); c.rect(114 + w, y - 2, 6, 6, th.acc[0]); }
    if (k > 10) { big(c, 'PIXEL TOWN', 120, 50, th.text, th.head, 200, 34, 0.5); if (blink(f, 12)) c.text('NEW AREA FOUND', 120, 26, th.acc[0], 'brick', 1, 0.5); c.text('WORLD 2', 120, 100, th.dim, 'brick', 1, 0.5); }
  }),
];

export const WINDOWS = [
  piece('Window', (c, f, th) => {
    const k = f % LOOP, g = EASES.snap(ramp(k, 2, 6));
    if (g <= 0) return;
    const w = Math.round(200 * g), h = Math.round(100 * g), down = k > 56 && k < 60 ? 2 : 0;
    win(c, th, 120 - Math.round(w / 2), 62 - Math.round(h / 2), w, h, g >= 1 ? 'PIXEL TYPE' : '');
    if (g < 1) return;
    c.art('pic-cassette', 32, 38, 3);
    c.text('Your clip is', 92, 40, th.text); c.text('ready to watch.', 92, 56, th.text);
    chip(c, th, 150 + down, 84 + down, 56, 18, th.acc[0], 'OK');
  }),
  piece('Terminal', (c, f, th) => {
    const k = f % LOOP, L = [[1, 'start the server'], [0, 'Running on 5211'], [1, 'make the video'], [0, 'Done in 3 seconds']], fg = th.on(th.ink);
    win(c, th, 10, 8, 220, 112, 'TERMINAL', th.raised);
    c.rect(12, 26, 216, 92, th.ink);
    L.forEach(([cmd, l], i) => {
      const start = 4 + i * 16, n = cmd ? clamp(k - start, 0, l.length) : k >= start ? l.length : 0, y = 34 + i * 20;
      if (cmd && k >= start - 2) c.icon('chevronRight', 16, y - 1, th.acc[0]);
      const w = c.text(l.slice(0, n), cmd ? 32 : 18, y, cmd ? fg : mix(fg, th.acc[3], 0.6));
      if (cmd && n < l.length && k >= start - 2 && blink(f, 4)) c.rect(34 + w, y, 6, 10, fg);
    });
  }),
  piece('Browser', (c, f, th) => {
    const k = f % LOOP;
    c.rect(14, 12, 220, 112, th.ink); c.rect(10, 8, 220, 112, th.panel); c.rect(10, 8, 220, 20, th.raised); c.frame(10, 8, 220, 112, th.text, 2);
    [1, 0, 3].forEach((a, i) => c.rect(18 + i * 10, 15, 6, 6, th.acc[a]));
    c.rect(52, 12, 150, 12, th.bg); c.icon('lock', 54, 12, th.dim); c.text('pixel.type', 70, midY('gummy', 1, 12, 12), th.text);
    c.rect(12, 28, Math.round(216 * ramp(k, 2, 20)), 2, k < 24 ? th.acc[2] : th.raised);
    if (k > 8) { c.rect(18, 36, 204, 30, th.acc[0]); c.check(18, 36, 204, 30, mix(th.acc[0], th.ink, 0.25), 4, Math.floor(f / 6)); }
    for (let i = 0; i < 3; i++) if (k > 14 + i * 4) { const x = 18 + i * 70; c.rect(x, 72, 64, 40, th.raised); c.rect(x + 6, 78, 52, 14, acc(th, i + 1)); c.rect(x + 6, 96, 40, 3, th.dim); c.rect(x + 6, 102, 28, 3, th.dim); }
  }),
  piece('Are you sure', (c, f, th) => {
    const k = f % LOOP, pick = Math.floor(k / 14) % 2, press = k > 74;
    box(c, 24, 12, 192, 104, th);
    c.icon('warning', 38, 26, th.acc[0], 2); c.text('QUIT THE GAME', 70, 26, th.text, 'brick'); c.text('Progress is saved.', 70, 42, th.dim);
    ['YES', 'NO'].forEach((l, i) => {
      const on = pick === i, x = 44 + i * 84, d = on && press ? 2 : 0;
      chip(c, th, x + d, 70 + d, 68, 20, on ? th.acc[0] : th.raised, l);
      if (on && blink(f, 6)) c.icon('arrowUp', x + 28, 96, th.text);
    });
  }),
  piece('Toast', (c, f, th) => {
    const k = f % LOOP, x = Math.round(240 - (clamp(EASES.out(ramp(k, 4, 6))) - ramp(k, 64, 5)) * 200);
    [150, 110, 170, 90].forEach((w, i) => c.rect(16, 20 + i * 24, w, 8, th.panel));
    if (x >= 240) return;
    box(c, x, 14, 184, 44, th, { line: th.acc[3] });
    c.icon('check', x + 10, 24, th.acc[3], 2); c.text('SAVED', x + 42, 20, th.text, 'brick'); c.text('Clip is ready', x + 42, 36, th.dim);
    c.rect(x + 6, 52, Math.round(172 * (1 - ramp(k, 10, 54))), 2, th.acc[3]);
  }),
  piece('Tooltip', (c, f, th) => {
    const k = f % LOOP, p = EASES.out(ramp(k, 2, 12)), cx = Math.round(210 - 80 * p), cy = Math.round(122 - 36 * p), show = k > 16 && k < 72;
    chip(c, th, 80, 72, 80, 24, show ? th.acc[0] : th.raised, 'EXPORT');
    if (show) {
      const up = k < 19 ? 3 : 0;
      c.rect(43, 25 + up, 160, 30, th.ink); c.rect(40, 22 + up, 160, 30, th.text); poly(c, [[112, 51 + up], [128, 51 + up], [120, 60 + up]], th.text);
      c.text('Makes a video clip', 120, midY('gummy', 1, 22 + up, 30), th.on(th.text), 'gummy', 1, 0.5);
    }
    c.icon('cursor', cx + 1, cy + 1, th.ink); c.icon('cursor', cx, cy, th.text);
  }),
  piece('Search', (c, f, th) => {
    const k = f % LOOP, q = 'pixel fo', n = clamp(Math.floor((k - 4) / 2), 0, q.length), sel = Math.floor(Math.max(0, k - 32) / 12) % 3;
    c.rect(19, 11, 208, 24, th.ink); c.rect(16, 8, 208, 24, th.panel); c.frame(16, 8, 208, 24, th.acc[0], 2);
    c.icon('search', 22, 14, th.dim);
    const w = c.text(q.slice(0, n), 40, midY('gummy', 1, 8, 24), th.text);
    if (blink(f, 6)) c.rect(42 + w, 14, 2, 12, th.acc[0]);
    if (n >= q.length) ['pixel font', 'pixel food', 'pixel fox'].forEach((r, i) => {
      if (k < 22 + i * 3) return;
      const y = 40 + i * 26, on = sel === i && k > 32;
      c.rect(16, y, 208, 22, on ? th.raised : th.panel); if (on) c.rect(16, y, 4, 22, th.acc[0]);
      c.icon('search', 26, y + 5, th.dim); c.text(r, 46, midY('gummy', 1, y, 22), on ? th.text : th.dim);
    });
  }),
  piece('Code block', (c, f, th) => {
    const k = f % LOOP, L = [[0, [5, 1], [8, 0]], [1, [4, 2], [6, 3], [3, 0]], [1, [7, 2], [4, 4]], [2, [5, 3], [9, 0]], [1, [3, 1]], [0, [2, 1]]];
    box(c, 10, 8, 220, 112, th); c.rect(16, 14, 22, 100, th.raised);
    let used = 0, ex = 0, ey = 0;
    L.forEach(([ind, ...toks], i) => {
      const y = 20 + i * 15;
      c.text(String(i + 1), 34, y, th.dim, 'brick', 1, 1);
      let x = 46 + ind * 12;
      toks.forEach(([len, col]) => {
        const s = Math.floor(clamp((k - 4) * 2 - used, 0, len));
        if (s) { c.rect(x, y + 1, s * 6 - 2, 7, acc(th, col)); ex = x + s * 6; ey = y; }
        used += len; x += len * 6 + 6;
      });
    });
    if (blink(f, 6)) c.rect(ex + 2, ey, 5, 9, th.text);
  }),
  piece('Stack of alerts', (c, f, th) => {
    const k = f % LOOP, N = [['heart', 'New like'], ['chat', 'New comment'], ['user', 'New subscriber'], ['star', 'New record']], n = clamp(Math.floor(k / 12) + 1, 0, 4);
    for (let i = 0; i < n; i++) {
      const age = n - 1 - i, x = Math.round(240 - clamp(EASES.out(ramp(k, i * 12, 4))) * 224);
      box(c, x, 6 + age * 30, 208, 26, th, { shadow: 'none', line: age ? th.line : acc(th, i) });
      c.icon(N[i][0], x + 8, 13 + age * 30, acc(th, i)); c.text(N[i][1], x + 28, midY('gummy', 1, 6 + age * 30, 26), age ? th.dim : th.text);
    }
  }),
];

export const HUD = [
  piece('Health and mana', (c, f, th) => {
    const k = f % LOOP, hp = [10, 9, 7, 7, 4, 4, 10][Math.floor(k / 12) % 7], mp = Math.min(100, 20 + Math.floor(k / 2) * 2);
    for (let i = 0; i < 5; i++) { const v = hp - i * 2; c.icon(v >= 2 ? 'heart' : v === 1 ? 'heartHalf' : 'heartEmpty', 14 + i * 30, 10, v >= 1 ? th.acc[1] : th.raised, 2); }
    [['HP', hp * 10, th.acc[1]], ['MP', mp, th.acc[2]]].forEach(([n, v, col], i) => {
      const y = 52 + i * 32, w = Math.round((156 * v) / 100);
      c.text(n, 14, midY('brick', 1, y, 16), th.text, 'brick');
      c.rect(43, y + 3, 160, 16, th.ink); c.rect(40, y, 160, 16, th.raised); c.rect(42, y + 2, w, 12, col); c.rect(42, y + 2, w, 3, mix(col, th.light, 0.5));
      c.text(String(v), 208, midY('brick', 1, y, 16), th.text, 'brick');
    });
  }),
  piece('Hotbar', (c, f, th) => {
    const I = [['sword', 'SWORD'], ['bow', 'BOW'], ['potion', 'POTION'], ['bomb', 'BOMB'], ['key', 'KEY'], ['torch', 'TORCH']], sel = Math.floor(f / 10) % 6;
    big(c, I[sel][1], 120, 12, th.acc[0], th.head, 200, 24, 0.5);
    I.forEach(([id], i) => {
      const x = 15 + i * 36, on = sel === i, y = 58 - (on ? 4 : 0);
      c.rect(x + 3, y + 3, 30, 30, th.ink); c.rect(x, y, 30, 30, on ? th.raised : th.panel); c.frame(x, y, 30, 30, on ? th.acc[0] : th.line, 2);
      c.icon(id, x + 3, y + 3, on ? th.text : th.dim, 2);
      c.text(String(i + 1), x + 15, 100, on ? th.acc[0] : th.dim, 'brick', 1, 0.5);
    });
  }),
  piece('Boss bar', (c, f, th) => {
    const k = f % LOOP, hits = Math.min(7, Math.floor(k / 10)), hp = 1 - hits / 7, just = k >= 10 && k < 74 && k % 10 < 3, sh = just ? [2, -2, 1][k % 10] : 0, w = Math.round(196 * hp);
    big(c, 'THE DEADLINE', 120 + sh, 16, th.text, th.head, 200, 26, 0.5);
    c.rect(23, 59, 200, 20, th.ink); c.rect(20 + sh, 56, 200, 20, th.raised); c.rect(22 + sh, 58, w, 16, th.acc[1]); c.rect(22 + sh, 58, w, 4, mix(th.acc[1], th.light, 0.5));
    if (just) c.rect(22 + sh + w, 58, 28, 16, th.light);
    for (let i = 1; i < 7; i++) c.rect(20 + sh + Math.round((200 * i) / 7), 56, 2, 20, th.raised);
    c.frame(20 + sh, 56, 200, 20, th.text, 2);
    if (hp <= 0) { if (blink(f, 4)) c.text('DEFEATED', 120, 92, th.acc[3], 'brick', 2, 0.5); } else c.text(`${Math.round(hp * 100)}%`, 220, 86, th.dim, 'brick', 1, 1);
  }),
  piece('Minimap', (c, f, th) => {
    const k = f % LOOP, px = 26 + (Math.floor(k / 6) * 5) % 70;
    c.rect(15, 15, 104, 104, th.ink); c.rect(12, 12, 104, 104, th.panel);
    for (let y = 25; y < 116; y += 13) for (let x = 14; x < 116; x += 4) c.set(x, y, th.raised);
    for (let x = 25; x < 116; x += 13) for (let y = 14; y < 116; y += 4) c.set(x, y, th.raised);
    [[24, 24, 40, 6], [76, 36, 6, 36], [24, 78, 30, 6], [84, 94, 22, 6]].forEach(([x, y, w, h]) => c.rect(x, y, w, h, th.line));
    [[40, 44], [96, 26], [60, 100]].forEach(([x, y]) => c.rect(x, y, 4, 4, th.acc[1]));
    if (blink(f, 8)) c.icon('star', 90, 54, th.acc[0]);
    c.ring(px + 2, 62, 4 + (f % 4) * 3, th.acc[2], 1); c.rect(px, 60, 5, 5, th.text);
    c.frame(12, 12, 104, 104, th.text, 2);
    c.text('ZONE 4', 130, 16, th.dim, 'brick'); big(c, 'NORTH GATE', 130, 30, th.text, th.head, 100, 20);
    c.icon('compass', 130, 64, th.acc[0], 2); c.text(`${120 - Math.floor(k / 6) * 5} M`, 162, 72, th.text, 'brick');
  }),
  piece('Quest log', (c, f, th) => {
    const k = f % LOOP, n = Math.min(3, Math.floor(k / 10)), Q = [['Find the font', 1, 1], ['Draw three icons', n, 3], ['Ship the video', k > 56 ? 1 : 0, 1]];
    box(c, 12, 8, 216, 112, th);
    c.icon('scroll', 22, 18, th.acc[0]); c.text('MAIN QUEST', 40, 20, th.acc[0], 'brick'); c.rect(22, 36, 196, 2, th.line);
    Q.forEach(([l, a, b], i) => {
      const y = 46 + i * 22, done = a >= b;
      c.frame(22, y, 12, 12, done ? th.acc[3] : th.dim, 2); if (done) c.icon('check', 22, y, th.acc[3]);
      c.text(l, 42, y + 2, done ? th.dim : th.text); c.text(`${a} OF ${b}`, 216, y + 2, done ? th.acc[3] : th.text, 'brick', 1, 1);
    });
  }),
  piece('Combo', (c, f, th) => {
    const k = f % LOOP, n = Math.min(12, 1 + Math.floor(k / 5)), max = n >= 12, pop = !max && k % 5 < 2;
    c.text('COMBO', 120, 12, th.dim, 'brick', 1, 0.5);
    big(c, max ? 'MAX' : `X${n}`, 120, 28 - (pop ? 4 : 0), max && blink(f, 4) ? th.text : acc(th, Math.floor(n / 3)), th.display, 200, 58, 0.5);
    c.rect(40, 102, 160, 8, th.raised); c.rect(40, 102, Math.round(160 * (max ? 1 : 1 - (k % 5) / 5)), 8, th.acc[0]);
  }),
  piece('Coin count', (c, f, th) => {
    const k = f % LOOP, n = Math.min(99, Math.floor(k * 1.5)), w = [36, 24, 8, 24][Math.floor(f / 3) % 4], col = th.acc[0];
    c.rect(73 - w / 2, 47, w, 36, th.ink); c.rect(70 - w / 2, 44, w, 36, col); c.frame(70 - w / 2, 44, w, 36, th.on(col), 2);
    if (w > 20) c.rect(67, 52, 6, 20, mix(col, th.ink, 0.35));
    c.text('X', 102, midY('brick', 2, 44, 36), th.dim, 'brick', 2);
    big(c, String(n).padStart(2, '0'), 126, 40, th.text, th.head, 100, 44);
    if (n < 99) c.text('+1', 70, 30 - (k % 6) * 3, th.acc[3], 'brick', 1, 0.5);
  }),
  piece('Pick a reply', (c, f, th) => {
    const k = f % LOOP, O = ['Tell me more', 'No thanks', 'Show me the grid'], sel = [0, 1, 2, 1][Math.floor(k / 10) % 4], press = k > 74 && blink(f, 2);
    box(c, 10, 12, 220, 108, th); chip(c, th, 18, 4, 70, 16, th.acc[2], 'ROBOT');
    c.text('What will you say', 22, 28, th.dim);
    O.forEach((o, i) => {
      const y = 46 + i * 22, on = sel === i, bg = press ? th.text : th.raised;
      if (on) { c.rect(18, y - 4, 204, 20, bg); c.icon('chevronRight', 22 + (blink(f, 6) ? 2 : 0), y - 1, press ? th.on(bg) : th.acc[0]); }
      c.text(o, 42, y, on ? (press ? th.on(bg) : th.text) : th.dim);
    });
  }),
];

export const COMPARE = [
  piece('This or that', (c, f, th) => {
    const k = f % LOOP, side = Math.floor(k / 14) % 2, a = th.acc[1], b = th.acc[2];
    c.rect(0, 0, 240, 128, b); poly(c, [[0, 0], [136, 0], [104, 128], [0, 128]], a);
    c.icon('pizza', 36, 24 - (side === 0 ? 4 : 0), th.on(a), 4); c.icon('burger', 158, 24 - (side === 1 ? 4 : 0), th.on(b), 4);
    c.text('PIZZA', 58, 92, th.on(a), 'brick', 2, 0.5); c.text('BURGER', 182, 92, th.on(b), 'brick', 2, 0.5);
    const g = EASES.back(ramp(k, 4, 6));
    if (g > 0.2) { const r = Math.round(16 * g); c.disc(122, 66, r + 1, th.ink); c.disc(120, 64, r, th.text); if (g > 0.9) c.text('OR', 121, midY('brick', 1, 48, 32), th.on(th.text), 'brick', 1, 0.5); }
  }),
  piece('Myth or fact', (c, f, th) => {
    const k = f % LOOP, fact = k >= 40, sq = k >= 36 && k < 44 ? Math.abs(40 - k) / 4 : 1, w = Math.max(4, Math.round(200 * sq)), col = fact ? th.acc[3] : th.acc[1];
    box(c, 120 - Math.round(w / 2), 16, w, 98, th, { line: col });
    if (sq < 1) return;
    chip(c, th, 32, 8, 64, 18, col, fact ? 'FACT' : 'MYTH');
    c.icon(fact ? 'check' : 'xmark', 34, 46, col, 3);
    (fact ? ['It takes ages', 'and lots of tea'] : ['Pixel art is', 'quick and easy']).forEach((l, i) => c.text(l, 82, 48 + i * 18, th.text));
  }),
  piece('Slider reveal', (c, f, th) => {
    const hx = 120 + [0, 24, 48, 64, 48, 24, 0, -24, -48, -64, -48, -24][Math.floor(f / 5) % 12], sky = mix(th.acc[2], th.ink, 0.5);
    const scene = (x0, P) => {
      const R = (x, y, w, h, col) => { const a = Math.max(x, x0), b = Math.min(x + w, 232); if (b > a) c.rect(a, y, b - a, h, col); };
      R(8, 8, 224, 112, P[0]); R(176, 20, 24, 24, P[1]); R(8, 84, 224, 36, P[2]);
      [[30, 60, 30, 24], [70, 48, 26, 36], [110, 66, 36, 18], [160, 56, 22, 28]].forEach(([x, y, w, h], i) => { R(x, y, w, h, P[3 + (i % 2)]); R(x + 4, y + 4, 6, 6, P[1]); });
      R(8, 100, 224, 4, P[5]);
    };
    scene(8, [th.panel, th.raised, th.raised, th.line, th.dim, th.line]); scene(hx, [sky, th.acc[0], th.acc[3], th.acc[1], th.acc[4], th.text]);
    c.text('BEFORE', 14, 12, th.dim, 'brick'); c.text('AFTER', 226, 12, th.on(sky), 'brick', 1, 1);
    c.rect(hx - 1, 4, 3, 120, th.text); chip(c, th, hx - 10, 54, 20, 20, th.text); c.icon('sliders', hx - 6, 58, th.on(th.text));
  }),
  piece('Pros and cons', (c, f, th) => {
    const k = f % LOOP;
    c.rect(119, 10, 2, 108, th.line);
    c.icon('thumb', 14, 8, th.acc[3], 2); c.text('PROS', 44, 16, th.acc[3], 'brick'); c.icon('thumbDown', 130, 8, th.acc[1], 2); c.text('CONS', 160, 16, th.acc[1], 'brick');
    ['Looks great', 'Tiny files', 'Fun to make'].forEach((l, i) => { if (k < 6 + i * 8) return; c.icon('plus', 12, 46 + i * 24 - (k < 8 + i * 8 ? 2 : 0), th.acc[3]); c.text(l, 28, 48 + i * 24, th.text); });
    ['Takes ages', 'Hard to read'].forEach((l, i) => { if (k < 10 + i * 8) return; c.icon('minus', 128, 46 + i * 24 - (k < 12 + i * 8 ? 2 : 0), th.acc[1]); c.text(l, 144, 48 + i * 24, th.text); });
  }),
  piece('Scale', (c, f, th) => {
    const dy = [0, 1, 2, 3, 3, 2, 1, 0, -1, -2, -2, -1][Math.floor(f / 5) % 12] * 5;
    c.rect(117, 28, 6, 84, th.dim); c.rect(92, 110, 56, 6, th.dim);
    c.line(50, 34 + dy, 190, 34 - dy, th.text, 3); c.disc(120, 34, 6, th.text);
    [[50, 34 + dy, 'coins', 'MONEY', th.acc[0]], [190, 34 - dy, 'clock', 'TIME', th.acc[2]]].forEach(([x, y, id, n, col]) => {
      c.line(x, y, x - 22, y + 36, th.dim); c.line(x, y, x + 22, y + 36, th.dim); c.rect(x - 26, y + 36, 52, 5, col);
      c.icon(id, x - 12, y + 11, col, 2); c.text(n, x, y + 46, th.text, 'brick', 1, 0.5);
    });
  }),
  piece('Tier list', (c, f, th) => {
    const k = f % LOOP, T = [['S', ['crown', 'trophy', 'gem'], 1], ['A', ['star', 'heart', 'bolt', 'flame'], 4], ['B', ['coin', 'key'], 0], ['C', ['bone'], 3]];
    let n = 0;
    T.forEach(([t, ids, tone], r) => {
      const y = 6 + r * 30, col = acc(th, tone);
      c.rect(8, y, 224, 26, th.panel); c.rect(8, y, 30, 26, col); c.text(t, 24, midY('brick', 2, y, 26), th.on(col), 'brick', 2, 0.5);
      ids.forEach((id, i) => { n++; const at = 4 + n * 5; if (k < at) return; const drop = k < at + 2 ? -4 : 0; c.rect(44 + i * 30, y + 2 + drop, 24, 22, th.raised); c.icon(id, 50 + i * 30, y + 7 + drop, th.text); });
    });
  }),
  piece('Head to head', (c, f, th) => {
    const k = f % LOOP, S = [['SPEED', 80, 55], ['POWER', 45, 90], ['STYLE', 95, 70]];
    c.icon('user', 48, 6, th.acc[1]); c.text('YOU', 64, 8, th.acc[1], 'brick'); c.text('THEM', 156, 8, th.acc[2], 'brick'); c.icon('robot', 194, 6, th.acc[2]);
    S.forEach(([n, a, b], i) => {
      const y = 32 + i * 30, g = grow(k, i, 5, 12), wa = Math.round(a * 0.85 * g), wb = Math.round(b * 0.85 * g);
      c.text(n, 120, midY('brick', 1, y, 18), th.text, 'brick', 1, 0.5);
      c.rect(96 - wa, y, wa, 18, th.acc[1]); c.rect(144, y, wb, 18, th.acc[2]);
      if (g >= 1) {
        c.text(String(a), 100 - wa, midY('brick', 1, y, 18), a > b && blink(f, 6) ? th.light : th.on(th.acc[1]), 'brick');
        c.text(String(b), 140 + wb, midY('brick', 1, y, 18), b > a && blink(f, 6) ? th.light : th.on(th.acc[2]), 'brick', 1, 1);
      }
    });
  }),
];

export const DIAGRAMS = [
  piece('Flowchart', (c, f, th) => {
    const at = Math.floor(f / 12) % 4;
    const node = (x, y, w, h, l, on, col) => { c.rect(x + 2, y + 2, w, h, th.ink); c.rect(x, y, w, h, on ? col : th.panel); c.frame(x, y, w, h, on ? th.text : th.line, 2); c.text(l, x + w / 2, midY('brick', 1, y, h), on ? th.on(col) : th.text, 'brick', 1, 0.5); };
    arrow(c, 120, 26, 120, 36, th.dim);
    c.line(86, 60, 44, 60, th.dim, 2); arrow(c, 44, 60, 44, 90, th.dim); c.line(154, 60, 196, 60, th.dim, 2); arrow(c, 196, 60, 196, 90, th.dim);
    c.line(72, 105, 120, 105, th.dim, 2); arrow(c, 120, 105, 120, 86, th.dim);
    node(90, 6, 60, 20, 'START', at === 0, th.acc[0]);
    const d = at === 1;
    poly(c, [[122, 40], [156, 62], [122, 84], [88, 62]], th.ink); poly(c, [[120, 38], [154, 60], [120, 82], [86, 60]], d ? th.acc[2] : th.panel);
    c.text('GOOD', 121, midY('brick', 1, 38, 44), d ? th.on(th.acc[2]) : th.text, 'brick', 1, 0.5);
    node(16, 94, 56, 22, 'FIX', at === 2, th.acc[1]); node(168, 94, 56, 22, 'SHIP', at === 3, th.acc[3]);
    c.text('NO', 58, 46, th.dim, 'brick', 1, 0.5); c.text('YES', 182, 46, th.dim, 'brick', 1, 0.5);
  }),
  piece('Cycle', (c, f, th) => {
    const at = Math.floor(f / 10) % 4, N = [[120, 22], [170, 64], [120, 106], [70, 64]], ids = ['bulb', 'hammer', 'bug', 'rocket'];
    c.ring(120, 64, 50, th.line, 2);
    const a = ((at + (f % 10) / 10) / 4) * Math.PI * 2;
    c.rect(118 + Math.round(Math.sin(a) * 49), 62 - Math.round(Math.cos(a) * 49), 5, 5, th.text);
    N.forEach(([x, y], i) => {
      const on = at === i, col = acc(th, i), r = on ? 17 : 14;
      c.disc(x + 2, y + 2, r, th.ink); c.disc(x, y, r, on ? col : th.panel); c.ring(x, y, r, on ? th.text : col, 2); c.icon(ids[i], x - 6, y - 6, on ? th.on(col) : col);
    });
    c.text(STEPS[at], 121, 60, th.text, 'brick', 1, 0.5);
  }),
  piece('Venn', (c, f, th) => {
    const k = f % LOOP, g = EASES.out(ramp(k, 2, 14)), ax = Math.round(60 + 32 * g), bx = Math.round(180 - 32 * g), r = 44, lit = k > 30 && blink(f, 8), mid = lit ? th.text : th.acc[1];
    for (let y = -r; y <= r; y++) for (let x = ax - r; x <= bx + r; x++) {
      const da = (x - ax) ** 2 + y * y <= r * r, db = (x - bx) ** 2 + y * y <= r * r;
      if (da && db) c.set(x, 64 + y, mid); else if (da) c.set(x, 64 + y, th.acc[0]); else if (db) c.set(x, 64 + y, th.acc[2]);
    }
    c.text('FAST', ax - 18, 60, th.on(th.acc[0]), 'brick', 1, 0.5); c.text('GOOD', bx + 18, 60, th.on(th.acc[2]), 'brick', 1, 0.5);
    if (g >= 1) c.text('RARE', 121, 60, th.on(mid), 'brick', 1, 0.5);
  }),
  piece('Mind map', (c, f, th) => {
    const k = f % LOOP, p = k < 4 ? 2 : 0;
    ['ART', 'CODE', 'SOUND', 'STORY', 'PLAY', 'SHIP'].forEach((w, i) => {
      const x = i < 3 ? 40 : 200, y = 22 + (i % 3) * 42, g = ramp(k, 6 + i * 5, 5);
      if (g <= 0) return;
      c.line(120, 64, Math.round(120 + (x - 120) * g), Math.round(64 + (y - 64) * g), acc(th, i), 2);
      if (g >= 1) chip(c, th, x - 28, y - 9, 56, 18, acc(th, i), w);
    });
    c.disc(122, 66, 20 + p, th.ink); c.disc(120, 64, 20 + p, th.text); c.icon('bulb', 108, 52, th.on(th.text), 2);
  }),
  piece('Pyramid', (c, f, th) => {
    const k = f % LOOP, hw = (y) => 6 + (y - 10) * 0.95;
    ['WOW', 'POLISH', 'FEATURES', 'THE BASICS'].forEach((t, i) => {
      const at = 2 + (3 - i) * 7;
      if (k < at) return;
      const g = EASES.bounce(ramp(k, at, 8)), y0 = 10 + i * 27 - Math.round((1 - g) * 20), col = acc(th, i), a = hw(10 + i * 27), b = hw(34 + i * 27);
      poly(c, [[120 - a, y0], [120 + a, y0], [120 + b, y0 + 24], [120 - b, y0 + 24]], col); c.rect(120 - b, y0 + 22, b * 2, 2, mix(col, th.ink, 0.35));
      if (g >= 1) c.text(t, 121, y0 + (i ? 8 : 12), th.on(col), 'brick', 1, 0.5);
    });
  }),
  piece('Tree', (c, f, th) => {
    const k = f % LOOP, lvl = Math.min(3, Math.floor(k / 8));
    const L = (x0, y0, x1, y1) => { const my = (y0 + y1) >> 1; c.rect(x0 - 1, y0, 2, my - y0, th.dim); c.rect(Math.min(x0, x1) - 1, my, Math.abs(x1 - x0) + 2, 2, th.dim); c.rect(x1 - 1, my, 2, y1 - my, th.dim); };
    if (lvl >= 2) { L(120, 28, 64, 50); L(120, 28, 176, 50); }
    if (lvl >= 3) [[64, 36], [64, 92], [176, 148], [176, 204]].forEach(([p, x]) => L(p, 70, x, 92));
    if (lvl >= 1) chip(c, th, 88, 8, 64, 20, th.acc[0], 'GAME');
    if (lvl >= 2) { chip(c, th, 36, 50, 56, 20, th.acc[1], 'ART'); chip(c, th, 148, 50, 56, 20, th.acc[2], 'CODE'); }
    if (lvl >= 3) ['brush', 'musicNotes', 'bug', 'rocket'].forEach((id, i) => { const x = 36 + i * 56, hop = blink(f + i * 3, 12) ? 0 : 2; c.rect(x - 11, 94, 26, 26, th.ink); c.rect(x - 13, 92 - hop, 26, 26, th.panel); c.frame(x - 13, 92 - hop, 26, 26, acc(th, i < 2 ? 1 : 2), 2); c.icon(id, x - 6, 99 - hop, th.text); });
  }),
  piece('Stacked layers', (c, f, th) => {
    const gap = 14 + [0, 2, 4, 6, 8, 8, 8, 6, 4, 2, 0, 0][Math.floor(f / 4) % 12], N = ['TEXT', 'ICONS', 'SCENE', 'SKY'], cx = 84;
    for (let i = 3; i >= 0; i--) {
      const y = 30 + i * gap, col = acc(th, i);
      poly(c, [[cx - 60, y], [cx, y + 16], [cx + 60, y], [cx + 60, y + 5], [cx, y + 21], [cx - 60, y + 5]], mix(col, th.ink, 0.45));
      poly(c, [[cx - 60, y], [cx, y - 16], [cx + 60, y], [cx, y + 16]], col);
      for (let x = cx + 64; x < 162; x += 4) c.set(x, y, th.dim);
      c.text(N[i], 166, y - 4, col, 'brick');
    }
  }),
  piece('Network', (c, f, th) => {
    const N = [[120, 64], [50, 30], [44, 96], [120, 16], [196, 34], [190, 100], [120, 112]], E = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 3], [4, 5], [2, 6]];
    E.forEach(([a, b]) => c.line(N[a][0], N[a][1], N[b][0], N[b][1], th.line, 2));
    const e = E[Math.floor(f / 8) % E.length], t = (f % 8) / 8;
    c.rect(Math.round(N[e[0]][0] + (N[e[1]][0] - N[e[0]][0]) * t) - 3, Math.round(N[e[0]][1] + (N[e[1]][1] - N[e[0]][1]) * t) - 3, 6, 6, th.text);
    N.forEach(([x, y], i) => {
      const hit = (e[1] === i && f % 8 >= 6) || (e[0] === i && f % 8 < 2), r = (i ? 9 : 14) + (hit ? 2 : 0);
      c.disc(x + 2, y + 2, r, th.ink); c.disc(x, y, r, acc(th, i));
    });
    c.icon('users', 114, 58, th.on(th.acc[0]));
  }),
  piece('Equation', (c, f, th) => {
    const k = f % LOOP;
    [['bulb', 'IDEA', 20], ['clock', 'TIME', 98], ['video', 'VIDEO', 176]].forEach(([id, n, x], i) => {
      if (EASES.back(ramp(k, 4 + i * 10, 6)) < 0.5) return;
      const hop = i === 2 && k > 30 && blink(f, 8) ? 3 : 0, col = acc(th, i);
      c.rect(x + 3, 37, 44, 44, th.ink); c.rect(x, 34 - hop, 44, 44, i === 2 ? col : th.panel); c.frame(x, 34 - hop, 44, 44, col, 2);
      c.icon(id, x + 10, 44 - hop, i === 2 ? th.on(col) : col, 2); c.text(n, x + 22, 90, th.text, 'brick', 1, 0.5);
    });
    if (k > 10) { c.rect(75, 54, 12, 4, th.text); c.rect(79, 50, 4, 12, th.text); }
    if (k > 20) { c.rect(153, 50, 12, 4, th.text); c.rect(153, 58, 12, 4, th.text); }
  }),
];
