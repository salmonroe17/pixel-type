// Pixel UI components: steppers, bullet lists and timelines. Each is a piece: draw(canvas, frame, theme).
import { piece, box, mix, ramp, blink, stepAt, fontH, clamp, EASES } from './ui-kit.js';

const STEPS = ['IDEA', 'BUILD', 'TEST', 'SHIP'];
const STEP_ICONS = ['bulb', 'hammer', 'bug', 'rocket'];
const STEP_LINES = ['Think of an idea', 'Build the thing', 'Test it twice', 'Ship the video'];
const N = 4;
const hop = [0, 4, 7, 8, 7, 4, 0, 2, 3, 2];
const centreY = (font, s, y, h) => Math.round(y + (h - fontH(font) * s) / 2);
const doneLine = (c, f, th, y, cur) => {
  if (cur < N) c.text(`STEP ${cur + 1} OF ${N}`, 120, y, th.acc[0], th.head, 1, 0.5);
  else if (blink(f, 4)) c.text('ALL DONE!', 120, y, th.acc[3], th.head, 1, 0.5);
};

export const STEPPERS = [
  piece('Dots and line', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), x0 = 30, gap = 60, y = 46;
    c.rect(x0, y - 1, gap * (N - 1), 3, th.line);
    c.rect(x0, y - 1, cur === 0 ? 0 : cur >= N ? gap * (N - 1) : (cur - 1) * gap + Math.min(gap, sub * 12), 3, th.acc[0]);
    for (let i = 0; i < N; i++) {
      const x = x0 + i * gap, done = i < cur, live = i === cur && (i === 0 || sub >= 5), r = live && blink(f, 6) ? 12 : 10;
      const fill = done ? th.acc[0] : live ? th.acc[1] : th.raised;
      c.disc(x + 2, y + 2, r, th.ink); c.disc(x, y, r, fill); c.ring(x, y, r, done || live ? th.text : th.line, 2);
      if (done) c.icon('check', x - 6, y - 6, th.on(fill)); else c.text(String(i + 1), x, centreY('brick', 1, y - 6, 12), live ? th.on(fill) : th.dim, 'brick', 1, 0.5);
      c.text(STEPS[i], x, y + 20, done || live ? th.text : th.dim, 'brick', 1, 0.5);
    }
    doneLine(c, f, th, 102, cur);
  }),
  piece('Bouncing blocks', (c, f, th) => {
    const { cur, sub } = stepAt(f, N);
    for (let i = 0; i < N; i++) {
      const done = i < cur, live = i === cur, x = 16 + i * 55, y = 26 - (live ? hop[sub] || 0 : 0), fill = done ? th.acc[3] : live ? th.acc[0] : th.raised;
      box(c, x, y, 44, 44, th, { fill, line: done || live ? th.on(fill) : th.line, glow: fill });
      if (done) c.icon('check', x + 10, y + 10, th.on(fill), 2); else c.text(String(i + 1), x + 22, centreY(th.display, 2, y, 44), live ? th.on(fill) : th.dim, th.display, 2, 0.5);
      c.text(STEPS[i], x + 22, 86, done || live ? th.text : th.dim, 'brick', 1, 0.5);
    }
    doneLine(c, f, th, 106, cur);
  }),
  piece('Chevrons', (c, f, th) => {
    const { cur, sub } = stepAt(f, N);
    for (let i = 0; i < N; i++) {
      const x = 6 + i * 56, y = 34, w = 50, fillW = i < cur ? w : i === cur ? Math.min(w, sub * 6) : 0, col = th.acc[i % th.acc.length];
      for (let r = 0; r < 36; r++) {
        const s = Math.round((r < 18 ? r : 35 - r) * 0.55);
        c.rect(x + s + 2, y + r + 2, w, 1, th.ink);
        c.rect(x + s, y + r, w, 1, th.raised);
        c.rect(x + s, y + r, fillW, 1, col);
        if (fillW && fillW < w && (r + f) % 2) c.rect(x + s + fillW, y + r, 2, 1, th.text);
      }
      c.text(STEPS[i], x + 30, y + 14, fillW > w / 2 ? th.on(col) : th.dim, 'brick', 1, 0.5);
    }
    const now = cur < N ? `NOW: ${STEPS[cur]}` : 'FINISHED';
    c.text(now.slice(0, cur < N ? sub + 5 : 99), 120, 92, th.acc[0], th.head, 1, 0.5);
  }),
  piece('Checklist', (c, f, th) => {
    const { cur, sub } = stepAt(f, N);
    for (let i = 0; i < N; i++) {
      const y = 10 + i * 28, done = i < cur, live = i === cur;
      if (i < N - 1) c.rect(27, y + 19, 2, 9, done ? th.acc[3] : th.line);
      c.rect(22, y + 2, 16, 16, th.ink); c.rect(20, y, 16, 16, done ? th.acc[3] : th.raised); c.frame(20, y, 16, 16, live ? th.acc[0] : done ? th.on(th.acc[3]) : th.line, 2);
      if (done) c.icon('check', 22, y + 2, th.on(th.acc[3]));
      if (live && blink(f, 4)) c.icon('chevronRight', 4, y + 2, th.acc[0]);
      const w = c.text(live ? STEP_LINES[i].slice(0, sub * 2) : STEP_LINES[i], 46, y + 3, live ? th.text : done ? th.dim : th.line);
      if (done) c.rect(44, y + 8, w + 4, 1, th.dim);
    }
  }),
  piece('Stairs', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1), top = (i) => 96 - i * 20;
    for (let i = 0; i < N; i++) {
      const x = 24 + i * 48, col = i <= at ? th.acc[i % th.acc.length] : th.raised;
      c.rect(x, top(i), 48, 128 - top(i), col);
      c.rect(x, top(i), 48, 3, mix(col, th.light, 0.5));
      c.check(x, top(i) + 3, 48, 128, mix(col, th.ink, 0.35), 2);
      c.text(String(i + 1), x + 24, top(i) + 8, i <= at ? th.on(col) : th.dim, 'brick', 1, 0.5);
    }
    const p = cur > 0 && cur < N ? ramp(sub, 0, 6) : 1, from = Math.max(0, at - 1);
    const hx = 42 + (from + (at - from) * p) * 48, hy = top(from) + (top(at) - top(from)) * p - 12 - (p < 1 ? Math.round(Math.sin(p * Math.PI) * 10) : 0);
    c.icon('user', hx - 6, hy, th.text);
    c.icon(cur >= N && blink(f, 4) ? 'trophy' : 'flag', 24 + 3 * 48 + 30, top(3) - 12, th.acc[0]);
    c.text(STEPS[at], 10, 10, th.text, th.head, 2);
    c.text(`${at + 1}/${N}`, 10, 38, th.dim, 'brick');
  }),
  piece('Segment bar', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1);
    c.text(cur < N ? STEPS[at] : 'DONE', 120, 16 - (sub < 3 ? (3 - sub) * 3 : 0), th.acc[0], th.display, 2, 0.5);
    for (let i = 0; i < N; i++) {
      const x = 14 + i * 54, w = i < cur ? 48 : i === cur ? Math.round((sub / 18) * 48) : 0;
      c.rect(x + 2, 66, 48, 14, th.ink); c.rect(x, 64, 48, 14, th.raised);
      c.rect(x, 64, w, 14, th.acc[i % th.acc.length]);
      if (w && w < 48) c.check(x + w, 64, 3, 14, th.text, 1, f);
      c.frame(x, 64, 48, 14, th.line);
    }
    c.text(`${Math.min(100, Math.round(((cur + (cur < N ? sub / 18 : 0)) / N) * 100))}%`, 226, 92, th.text, th.head, 1, 1);
    c.text(cur < N ? `STEP ${cur + 1}/${N}` : 'COMPLETE', 14, 92, th.dim, th.head, 1);
  }),
  piece('Icon path', (c, f, th) => {
    const { cur } = stepAt(f, N);
    for (let i = 0; i < N; i++) {
      const done = i < cur, live = i === cur, x = 12 + i * 58, y = 30 + (live && blink(f, 6) ? -2 : 0), fill = done ? th.acc[3] : live ? th.acc[0] : th.raised;
      if (i < N - 1) for (let d = 0; d < 6; d++) c.rect(x + 40 + ((d * 4 + (i < cur ? f : 0)) % 20), 46, 2, 2, i < cur ? th.acc[0] : th.line);
      box(c, x, y, 36, 36, th, { fill, line: done || live ? th.on(fill) : th.line, glow: fill });
      c.icon(STEP_ICONS[i], x + 6, y + 6, done || live ? th.on(fill) : th.dim, 2);
      c.text(STEPS[i], x + 18, 80, done || live ? th.text : th.dim, 'brick', 1, 0.5);
    }
    doneLine(c, f, th, 104, cur);
  }),
  piece('Big number', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1), drop = sub < 4 ? (4 - sub) * 10 : 0;
    box(c, 12, 14, 84, 84, th, { fill: th.acc[at % th.acc.length], line: th.on(th.acc[at % th.acc.length]) });
    if (cur >= N) c.icon('check', 30, 32, th.on(th.acc[at % th.acc.length]), 4);
    else c.text(String(at + 1), 54, centreY(th.display, 4, 14, 84) - drop, th.on(th.acc[at % th.acc.length]), th.display, 4, 0.5);
    if (drop) c.rect(12, 0, 90, 14, th.bg);
    c.text('STEP', 112, 18, th.dim, 'brick');
    c.text(cur < N ? STEPS[at] : 'DONE', 112, 34, th.text, th.head, 2);
    c.text(STEP_LINES[at].slice(0, sub * 2), 112, 66, th.dim);
    for (let i = 0; i < N; i++) c.rect(112 + i * 14, 90, 10, 6, i < cur ? th.acc[3] : i === cur ? th.acc[0] : th.line);
  }),
  piece('Level map', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1), pts = [[32, 88], [90, 46], [150, 88], [208, 46]];
    for (let i = 0; i < N - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      for (let d = 0; d <= 10; d++) c.rect(ax + ((bx - ax) * d) / 10 - 1, ay + ((by - ay) * d) / 10 - 1, 3, 3, i < at ? th.acc[0] : th.line);
    }
    pts.forEach(([x, y], i) => {
      const done = i < cur, fill = done ? th.acc[3] : i === cur ? th.acc[1] : th.raised;
      c.disc(x + 2, y + 2, 9, th.ink); c.disc(x, y, 9, fill); c.ring(x, y, 9, th.text, 2);
      c.text(STEPS[i], x, y + (i % 2 ? -26 : 16), done || i === cur ? th.text : th.dim, 'brick', 1, 0.5);
    });
    const p = cur > 0 && cur < N ? ramp(sub, 0, 6) : 1, a = pts[Math.max(0, at - 1)], b = pts[at];
    const mx = a[0] + (b[0] - a[0]) * p, my = a[1] + (b[1] - a[1]) * p - (p < 1 ? Math.sin(p * Math.PI) * 14 : blink(f, 6) ? 1 : 0);
    c.icon(cur >= N ? 'crown' : 'pin', mx - 6, my - 24 + (at % 2 && p === 1 ? 26 : 0), th.acc[0]);
  }),
  piece('Tabs', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1);
    c.rect(8, 36, 224, 82, th.panel); c.frame(8, 36, 224, 82, th.line, 2);
    for (let i = 0; i < N; i++) {
      const live = i === at, x = 12 + i * 55, y = live ? 12 : 18;
      c.rect(x, y, 51, live ? 26 : 18, live ? th.panel : th.raised);
      c.rect(x, y, 51, 2, live ? th.acc[0] : th.line); c.rect(x, y, 2, live ? 24 : 18, th.line); c.rect(x + 49, y, 2, live ? 24 : 18, th.line);
      c.text(STEPS[i], x + 26, y + 6, live ? th.acc[0] : th.dim, 'brick', 1, 0.5);
    }
    c.icon(STEP_ICONS[at], 20, 50, th.acc[at % th.acc.length], 4);
    c.text(`STEP ${at + 1}`, 78, 52, th.dim, 'brick');
    c.text(STEP_LINES[at].slice(0, sub * 2), 78, 70, th.text);
    c.rect(78, 92, 144, 6, th.raised); c.rect(78, 92, Math.round(144 * clamp((cur + sub / 18) / N)), 6, th.acc[0]);
  }),
  piece('Ring', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1);
    c.disc(66, 66, 44, th.ink);
    for (let i = 0; i < N; i++) {
      const a0 = i / N + 0.01, a1 = (i + 1) / N - 0.01;
      c.wedge(64, 64, 44, a0, a1, th.raised, 30);
      c.wedge(64, 64, 44, a0, i < cur ? a1 : i === cur ? a0 + (a1 - a0) * (Math.floor(sub / 2) / 9) : a0, th.acc[i % th.acc.length], 30);
    }
    c.disc(64, 64, 29, th.bg);
    if (cur >= N) c.icon('check', 52, 52, th.acc[3], 2); else c.text(String(at + 1), 64, centreY(th.display, 2, 44, 40), th.text, th.display, 2, 0.5);
    for (let i = 0; i < N; i++) {
      const live = i === cur, y = 22 + i * 24;
      c.rect(126, y + 2, 8, 8, i < cur ? th.acc[i % th.acc.length] : th.line);
      c.text(STEPS[i], 140 + (live ? 4 : 0), y, live ? th.acc[0] : i < cur ? th.text : th.dim, th.head);
      if (live && blink(f, 4)) c.icon('chevronLeft', 140 + c.tw(STEPS[i], th.head) + 8, y - 1, th.acc[0]);
    }
  }),
  piece('Film strip', (c, f, th) => {
    const { cur, sub } = stepAt(f, N), at = Math.min(cur, N - 1), pos = cur > 0 && cur < N ? cur - 1 + EASES.out(ramp(sub, 0, 6)) : at;
    c.rect(0, 22, 240, 84, th.ink);
    for (let x = -((Math.round(pos * 80)) % 12); x < 240; x += 12) { c.rect(x, 26, 6, 5, th.bg); c.rect(x, 97, 6, 5, th.bg); }
    for (let i = 0; i < N; i++) {
      const x = Math.round(85 + (i - pos) * 80), live = i === at, col = th.acc[i % th.acc.length];
      c.rect(x, 36, 70, 56, live ? col : th.raised);
      c.icon(STEP_ICONS[i], x + 23, 40, live ? th.on(col) : th.dim, 2);
      c.text(STEPS[i], x + 35, 72, live ? th.on(col) : th.dim, 'brick', 1, 0.5);
    }
    c.frame(82, 33, 76, 62, blink(f, 6) ? th.text : th.acc[0], 2);
    c.text(`${at + 1} / ${N}`, 120, 112, th.dim, 'brick', 1, 0.5);
    c.text(cur >= N ? 'THAT IS A WRAP' : 'NOW SHOWING', 120, 6, th.acc[0], 'brick', 1, 0.5);
  }),
];

// ---------- bullet lists ----------

const LIST = ['Draw it in code', 'Step it on the grid', 'Keep it loud', 'Ship the video'];
const LIST_ICONS = ['pencil', 'grid', 'megaphone', 'rocket'];
// Rows arrive one after another, hold, then the list starts again.
const rows = (f, fn, gap = 8, len = 84) => { const k = f % len; LIST.forEach((text, i) => { if (k >= i * gap) fn(text, i, k - i * gap, 12 + i * 28); }); };
const scrambled = (text, age, f) => [...text].map((ch, i) => (ch === ' ' || i < age * 2 ? ch : 'XQZ#/+?!KMW'[(i * 7 + f * 3) % 11])).join('');

export const BULLETS = [
  piece('Pop squares', (c, f, th) => rows(f, (text, i, age, y) => {
    const s = Math.round(10 * EASES.back(ramp(age, 0, 5))), col = th.acc[i % th.acc.length];
    c.rect(19 - (s >> 1), y + 8 - (s >> 1), s, s, th.ink); c.rect(17 - (s >> 1), y + 6 - (s >> 1), s, s, col);
    c.text(text.slice(0, age * 2), 34, y, th.text);
  })),
  piece('Icon bullets', (c, f, th) => rows(f, (text, i, age, y) => {
    const x = Math.round(-200 + 200 * EASES.out(ramp(age, 0, 6))), col = th.acc[i % th.acc.length];
    c.rect(x + 10, y - 3, 18, 18, th.ink); c.rect(x + 8, y - 5, 18, 18, col);
    c.icon(LIST_ICONS[i], x + 11, y - 2, th.on(col));
    c.text(text, x + 36, y, th.text);
  })),
  piece('Numbered tiles', (c, f, th) => rows(f, (text, i, age, y) => {
    const yy = Math.round(y - 60 + 60 * EASES.bounce(ramp(age, 0, 10)));
    box(c, 8, yy - 5, 20, 20, th, { fill: th.acc[0], line: th.on(th.acc[0]), shadow: 'hard', border: 'thin' });
    c.text(String(i + 1), 18, centreY('brick', 1, yy - 5, 20), th.on(th.acc[0]), 'brick', 1, 0.5);
    c.text(text, 38, yy, th.text);
  }, 6)),
  piece('Tick them off', (c, f, th) => {
    const k = f % 84;
    LIST.forEach((text, i) => {
      const y = 12 + i * 28, done = k > 14 + i * 12, just = done && k < 18 + i * 12;
      c.rect(10, y - 2, 16, 16, done ? th.acc[3] : th.raised); c.frame(10, y - 2, 16, 16, done ? th.on(th.acc[3]) : th.line, 2);
      if (done) c.icon('check', just ? 11 : 12, just ? y - 2 : y, th.on(th.acc[3]));
      c.text(text, 36, y, done ? th.acc[3] : th.text);
    });
  }),
  piece('Highlighter', (c, f, th) => rows(f, (text, i, age, y) => {
    const col = th.acc[i % th.acc.length], w = c.tw(text) + 12, shown = Math.round(w * EASES.snap(ramp(age, 0, 6)));
    c.rect(10, y - 4, shown, 19, col);
    c.text(text, 16, y, th.text);
    if (shown) c.text(text.slice(0, Math.floor((shown / w) * text.length)), 16, y, th.on(col));
  }, 12)),
  piece('Menu select', (c, f, th) => {
    const at = Math.floor(f / 10) % LIST.length;
    box(c, 8, 6, 224, 116, th);
    LIST.forEach((text, i) => {
      const live = i === at, y = 18 + i * 25;
      if (live) { c.rect(16, y - 5, 208, 21, th.acc[0]); c.icon('chevronRight', 20 + (blink(f, 4) ? 2 : 0), y - 1, th.on(th.acc[0])); }
      c.text(text, live ? 40 : 34, y, live ? th.on(th.acc[0]) : th.text);
    });
  }),
  piece('Slide in cards', (c, f, th) => rows(f, (text, i, age, y) => {
    const from = i % 2 ? 260 : -240, x = Math.round(from + (10 + (i % 2) * 8 - from) * EASES.back(ramp(age, 0, 8))), col = th.acc[i % th.acc.length];
    box(c, x, y - 7, 210, 24, th, { line: col, glow: col });
    c.rect(x + 6, y - 1, 12, 12, col);
    c.text(text, x + 26, y - 1, th.text);
  })),
  piece('Scramble in', (c, f, th) => rows(f, (text, i, age, y) => {
    c.icon('diamond', 8, y - 1, th.acc[i % th.acc.length]);
    c.text(scrambled(text, age, f), 28, y, age * 2 > text.length ? th.text : th.dim);
  }, 12, 96)),
  piece('Good and bad', (c, f, th) => {
    const k = f % 84, good = ['Fast', 'Loud', 'Cheap'], bad = ['Blurry', 'Slow', 'Beige'];
    box(c, 8, 8, 108, 112, th, { line: th.acc[3], glow: th.acc[3] }); box(c, 124, 8, 108, 112, th, { line: th.acc[1], glow: th.acc[1] });
    c.text('YES', 62, 18, th.acc[3], th.head, 1, 0.5); c.text('NO', 178, 18, th.acc[1], th.head, 1, 0.5);
    for (let i = 0; i < 3; i++) {
      if (k > 6 + i * 16) { c.icon('check', 18, 42 + i * 24, th.acc[3]); c.text(good[i], 36, 43 + i * 24, th.text); }
      if (k > 14 + i * 16) { c.icon('xmark', 134 + (k < 18 + i * 16 ? 2 : 0), 42 + i * 24, th.acc[1]); c.text(bad[i], 152, 43 + i * 24, th.text); }
    }
  }),
];

// ---------- timelines ----------

const EVENTS = [['2019', 'First pixel'], ['2021', 'First game'], ['2023', 'The channel'], ['2025', '100K subs']];
const WIDE = [400, 128];

export const TIMELINES = [
  piece('Dots on a line', (c, f, th) => {
    const k = f % 96, reach = Math.min(360, k * 6);
    c.rect(20, 63, 360, 3, th.line); c.rect(20, 63, reach, 3, th.acc[0]);
    if (reach < 360 && blink(f, 2)) c.rect(20 + reach, 60, 4, 9, th.text);
    EVENTS.forEach(([year, label], i) => {
      const x = 56 + i * 96, age = k - Math.round((x - 20) / 6);
      if (age < 0) { c.rect(x - 2, 61, 5, 7, th.line); return; }
      const r = Math.round(8 * EASES.back(ramp(age, 0, 5))), up = i % 2 === 0, col = th.acc[i % th.acc.length];
      c.disc(x + 2, 66, r, th.ink); c.disc(x, 64, r, col); c.ring(x, 64, r, th.text, 2);
      c.rect(x, up ? 40 : 74, 1, 14, th.line);
      c.text(year, x, up ? 12 : 92, col, th.head, 2, 0.5);
      c.text(label.slice(0, age * 2), x, up ? 88 : 22, th.text, 'gummy', 1, 0.5);
    });
  }, ...WIDE),
  piece('Left rail', (c, f, th) => {
    const k = f % 96, reach = Math.min(112, k * 2);
    c.rect(62, 8, 3, 112, th.line); c.rect(62, 8, 3, reach, th.acc[0]);
    if (reach < 112 && blink(f, 2)) c.rect(59, 8 + reach, 9, 3, th.text);
    EVENTS.forEach(([year, label], i) => {
      const y = 20 + i * 28, age = k - (y - 8) / 2;
      if (age < 0) return;
      const col = th.acc[i % th.acc.length];
      c.rect(58, y - 3, 11, 11, th.ink); c.rect(57, y - 4, 11, 11, col); c.frame(57, y - 4, 11, 11, th.text);
      c.text(year, 50, y - 3, col, th.head, 1, 1);
      c.text(label.slice(0, age * 2), Math.round(118 - 40 * EASES.out(ramp(age, 0, 5))), y - 4, th.text);
    });
  }),
  piece('The road', (c, f, th) => {
    const k = f % 108, car = Math.min(372, k * 4);
    c.rect(0, 84, 400, 30, th.ink); c.rect(0, 84, 400, 2, th.line); c.rect(0, 112, 400, 2, th.line);
    for (let x = -(f % 6) * 4; x < 400; x += 24) c.rect(x, 98, 12, 2, th.dim);
    EVENTS.forEach(([year, label], i) => {
      const x = 60 + i * 96, passed = car > x - 10, col = passed ? th.acc[i % th.acc.length] : th.raised;
      c.rect(x - 1, 50, 3, 34, th.line);
      box(c, x - 46, 14 - (passed && car < x + 14 ? 3 : 0), 92, 38, th, { fill: col, line: passed ? th.on(col) : th.line, glow: col });
      c.text(year, x, 19, passed ? th.on(col) : th.dim, th.head, 1, 0.5);
      c.text(label, x, 35, passed ? th.on(col) : th.dim, 'brick', 1, 0.5);
    });
    c.icon('car', car, 86 + (f % 2), th.acc[0], 2);
  }, ...WIDE),
  piece('Cards on a wire', (c, f, th) => {
    const k = f % 96;
    c.rect(0, 63, 400, 2, th.line);
    for (let x = (f % 8); x < 400; x += 8) c.rect(x, 63, 2, 2, th.acc[0]);
    EVENTS.forEach(([year, label], i) => {
      const x = 54 + i * 97, age = k - 6 - i * 10, up = i % 2 === 0, col = th.acc[i % th.acc.length];
      c.rect(x - 3, 60, 8, 8, th.text);
      if (age < 0) return;
      const s = EASES.back(ramp(age, 0, 6)), h = Math.round(40 * s), y = up ? 52 - h : 76;
      c.rect(x, up ? 52 : 68, 2, 8, col);
      box(c, x - 46, y, 94, h, th, { line: col, glow: col });
      if (h > 34) { c.text(year, x, y + 7, col, th.head, 1, 0.5); c.text(label, x, y + 23, th.text, 'brick', 1, 0.5); }
    });
  }, ...WIDE),
  piece('Year counter', (c, f, th) => {
    const k = f % 96, at = Math.min(EVENTS.length - 1, Math.floor(k / 22)), sub = k - at * 22, from = at ? Number(EVENTS[at - 1][0]) : 2017, to = Number(EVENTS[at][0]);
    const year = Math.round(from + (to - from) * EASES.snap(ramp(sub, 0, 9)));
    c.text(String(year), 122, 18, th.ink, th.display, 3, 0.5); c.text(String(year), 120, 16, th.acc[at % th.acc.length], th.display, 3, 0.5);
    if (sub >= 9) c.text(EVENTS[at][1].slice(0, (sub - 9) * 2), 120, 74, th.text, 'gummy', 1, 0.5);
    c.rect(20, 100, 200, 6, th.raised);
    c.rect(20, 100, Math.round(200 * ((year - 2017) / 8)), 6, th.acc[0]);
    EVENTS.forEach(([y], i) => c.rect(20 + Math.round(200 * ((Number(y) - 2017) / 8)) - 1, 96, 3, 14, i <= at ? th.text : th.line));
  }),
  piece('Gantt', (c, f, th) => {
    const k = f % 96, head = Math.min(300, k * 4), tasks = [['Script', 0, 90], ['Art', 50, 130], ['Code', 110, 150], ['Edit', 220, 80]];
    for (let d = 0; d < 6; d++) { c.rect(86 + d * 50, 22, 1, 100, th.raised); c.text(`W${d + 1}`, 90 + d * 50, 8, th.dim, 'brick'); }
    tasks.forEach(([name, start, len], i) => {
      const y = 30 + i * 23, w = clamp(head - start, 0, len), col = th.acc[i % th.acc.length];
      c.text(name, 10, y + 2, w ? th.text : th.dim);
      c.rect(88 + start, y + 2, len, 14, th.raised);
      if (w) { c.rect(90 + start, y + 4, w, 14, th.ink); c.rect(88 + start, y + 2, w, 14, col); c.check(88 + start, y + 2, w, 4, mix(col, th.light, 0.5), 2, f); }
      if (w >= len) c.icon('check', 88 + start + len - 14, y + 3, th.on(col));
    });
    c.rect(88 + head, 20, 2, 104, th.text); c.rect(85 + head, 18, 8, 4, th.text);
  }, ...WIDE),
];
