// Pixel UI: a pixel design system for video. This file holds the foundations and tokens pages and
// the list of everything the sidebar shows; the components are in ui-steps.js, ui-graphs.js and ui-parts.js.
import { piece, box, mix, ramp, blink, SPACE, BORDERS, SHADOWS, EASES, UI_W } from './ui-kit.js';
import { STEPPERS, BULLETS, TIMELINES } from './ui-steps.js';
import { BARS, LINES, PIES, MORE_GRAPHS } from './ui-graphs.js';
import { CARDS, BUTTONS, CALLOUTS, BADGES, PROGRESS, STATS, TABLES, BUBBLES, RATINGS, COUNTERS } from './ui-parts.js';

export { UI_THEMES, UI_THEME, UI_FPS, renderUi, lookTheme, uiLabels, uiIcons, UI_DISPLAY_FONTS, UI_HEAD_FONTS, BORDERS as UI_BORDERS, SHADOWS as UI_SHADOWS } from './ui-kit.js';

const SMALL = [120, 80];

// ---------- foundations ----------

const COLOURS = [
  piece('Palette', (c, f, th) => {
    const list = [['BG', th.bg], ['PANEL', th.panel], ['RAISE', th.raised], ['LINE', th.line], ['INK', th.ink], ['TEXT', th.text], ['DIM', th.dim], ...th.acc.map((a, i) => [`A${i + 1}`, a])];
    list.forEach(([name, col], i) => {
      const x = 8 + (i % 4) * 57, y = 6 + Math.floor(i / 4) * 41, up = Math.floor(f / 3) % 16 === i ? 2 : 0;
      c.rect(x + 3, y + 3, 52, 22, th.ink);
      c.rect(x, y - up, 52, 22, col);
      c.frame(x, y - up, 52, 22, th.line);
      c.text(name, x + 26, y + 28, th.text, 'brick', 1, 0.5);
    });
  }),
  piece('Accents', (c, f, th) => {
    th.acc.forEach((a, i) => {
      const h = 50 + [0, 8, 16, 24, 16, 8][(Math.floor(f / 2) + i) % 6], x = 10 + i * 45;
      c.rect(x + 3, 112 - h + 3, 38, h, th.ink);
      c.rect(x, 112 - h, 38, h, a);
      c.check(x, 112 - h, 38, 6, mix(a, th.light, 0.6), 2, Math.floor(f / 2));
      c.text(`A${i + 1}`, x + 19, 96, th.on(a), 'brick', 1, 0.5);
    });
  }),
  piece('Surfaces', (c, f, th) => {
    const k = Math.floor(f / 12) % 3;
    c.text('BG', 8, 8, th.dim, 'brick');
    box(c, 24, 22, 200, 94, th, { fill: th.panel, line: k === 0 ? th.acc[0] : th.line });
    c.text('PANEL', 34, 32, k === 0 ? th.acc[0] : th.dim, 'brick');
    box(c, 50, 48, 160, 56, th, { fill: th.raised, shadow: 'none', line: k === 1 ? th.acc[0] : th.line });
    c.text('RAISED', 60, 58, k === 1 ? th.acc[0] : th.dim, 'brick');
    c.rect(120, 64, 78, 28, th.ink);
    c.text('INK', 159, 73, k === 2 ? th.acc[0] : th.text, 'brick', 1, 0.5);
  }),
  piece('Text on colour', (c, f, th) => {
    [th.acc[0], th.acc[1], th.acc[2], th.panel, th.ink, th.text].forEach((col, i) => {
      const x = 10 + (i % 3) * 76, y = 12 + Math.floor(i / 3) * 56;
      c.rect(x, y, 68, 46, col);
      c.frame(x, y, 68, 46, th.line);
      c.text('Aa', x + 34, y + 10, th.on(col), 'gummy', 2, 0.5);
    });
  }),
];

const sample = (font, text) => piece(`${font[0].toUpperCase()}${font.slice(1)}`, (c, f, th) => {
  c.text(text.slice(0, Math.max(0, (f % 60) - 2)), 80, 20, th.acc[0], font, 1, 0.5);
  c.text('0123456789', 80, 48, th.text, font, 1, 0.5);
  c.rect(10, 70, 140, 1, th.line);
}, 160, 80);
const TYPE = [
  piece('Display', (c, f, th) => {
    const k = f % 72, text = 'PIXEL UI';
    c.text(text.slice(0, Math.min(text.length, k >> 1)), 120, 24, th.ink, th.display, 3, 0.5);
    c.text(text.slice(0, Math.min(text.length, k >> 1)), 118, 22, th.acc[0], th.display, 3, 0.5);
    c.text(`DISPLAY: ${th.display}`, 120, 104, th.dim, 'brick', 1, 0.5);
  }),
  piece('Heading', (c, f, th) => {
    c.text('HEADING ONE', 12, 14, th.text, th.head, 2);
    c.text('HEADING TWO 0123', 12, 52, th.acc[1], th.head, 1);
    c.rect(12, 70, blink(f, 12) ? 216 : 108, 2, th.acc[0]);
    c.text(`HEAD: ${th.head}`, 12, 100, th.dim, 'brick');
  }),
  piece('Body', (c, f, th) => {
    const lines = ['Body text is set in', 'Gummy, the font of', 'every label here.'], shown = (f % 96) * 2;
    let used = 0;
    lines.forEach((l, i) => { c.text(l.slice(0, Math.max(0, shown - used)), 12, 16 + i * 20, th.text); used += l.length; });
    c.text('BODY: gummy', 12, 100, th.dim, 'brick');
  }),
  piece('Sizes', (c, f, th) => {
    const on = Math.floor(f / 10) % 3;
    [1, 2, 3].forEach((s, i) => {
      const x = [14, 56, 128][i];
      c.text('Aa', x, 84 - 10 * s, on === i ? th.acc[0] : th.text, 'gummy', s);
      c.text(`${s}X`, x, 100, on === i ? th.acc[0] : th.dim, 'brick');
    });
    c.rect(10, 94, 220, 1, th.line);
  }),
  ...['brick', 'quill', 'wire', 'dash', 'turbo', 'doodle', 'bubble', 'gummy', 'fizz', 'saloon'].map((id) => sample(id, id.toUpperCase())),
];

// ---------- tokens ----------

const SPACING = [
  piece('Scale', (c, f, th) => {
    const on = Math.floor(f / 6) % SPACE.length;
    SPACE.forEach((s, i) => {
      const x = 8 + i * 29;
      c.rect(x, 84 - s, s, s, on === i ? th.acc[0] : th.acc[2]);
      c.rect(x, 88, 24, 1, th.line);
      c.text(String(s), x, 96, on === i ? th.acc[0] : th.text, 'brick');
    });
    c.text('SPACE, IN PIXELS', 8, 12, th.dim, 'brick');
  }),
  piece('Padding', (c, f, th) => {
    const p = SPACE[2 + (Math.floor(f / 9) % 5)];
    box(c, 30, 14, 180, 84, th, { shadow: 'none' });
    c.check(34, 18, 172, 76, th.acc[1], 2);
    c.rect(34 + p, 18 + p, 172 - p * 2, 76 - p * 2, th.raised);
    c.text('CONTENT', 120, 51, th.text, 'brick', 1, 0.5);
    c.text(`PAD ${p}`, 120, 108, th.acc[0], 'brick', 1, 0.5);
  }),
  piece('Gap', (c, f, th) => {
    const g = SPACE[1 + (Math.floor(f / 9) % 6)], w = 36, total = w * 4 + g * 3, x0 = Math.round((UI_W - total) / 2);
    for (let i = 0; i < 4; i++) { c.rect(x0 + i * (w + g) + 3, 37, w, 40, th.ink); c.rect(x0 + i * (w + g), 34, w, 40, th.acc[i]); }
    for (let i = 0; i < 3; i++) c.check(x0 + w + i * (w + g), 50, g, 8, th.text, 1);
    c.text(`GAP ${g}`, 120, 96, th.acc[0], 'brick', 1, 0.5);
  }),
];
const BORDER_PIECES = Object.entries(BORDERS).map(([id, b]) => piece(b.name, (c, f, th) => {
  const line = th.acc[Math.floor(f / 12) % 3];
  box(c, 14, 12, 92, 56, th, { border: id, shadow: 'none', line });
  c.text(b.name.toUpperCase(), 60, 36, th.text, 'brick', 1, 0.5);
}, ...SMALL));
const SHADOW_PIECES = Object.entries(SHADOWS).map(([id, s]) => piece(s.name, (c, f, th) => {
  const up = blink(f, 16) ? 0 : 2;
  box(c, 18 - up, 12 - up, 80, 50, th, { border: 'thin', shadow: id, fill: th.raised, line: th.text });
  c.text(s.name.toUpperCase(), 58 - up, 33 - up, th.text, 'brick', 1, 0.5);
}, ...SMALL));

const easeDemo = (id) => piece(`Ease: ${id}`, (c, f, th) => {
  const k = f % 40, p = ramp(k, 4, 18), e = EASES[id];
  for (let i = 0; i <= 18; i++) c.rect(10 + i * 5, Math.round(50 - e(i / 18) * 34), 2, 2, i / 18 <= p ? th.acc[0] : th.line);
  c.rect(10, 66, 100, 1, th.line);
  const x = Math.round(10 + e(p) * 88);
  c.rect(x + 2, 72, 10, 6, th.ink); c.rect(x, 70, 10, 6, th.acc[1]);
}, ...SMALL);
const entrance = (name, draw) => piece(name, (c, f, th) => draw(c, f % 36, th), ...SMALL);
const chip = (c, th, x, y, w = 64, h = 28, col = th.acc[0]) => { c.rect(x + 3, y + 3, w, h, th.ink); c.rect(x, y, w, h, col); c.frame(x, y, w, h, th.on(col)); };
const MOTION = [
  piece('Step rates', (c, f, th) => {
    [[4, '4'], [6, '6'], [12, '12']].forEach(([rate, label], i) => {
      const y = 8 + i * 33, n = Math.floor((f * rate) / 12) % 16;
      c.text(label, 30, y + 4, th.text, 'brick', 1, 1);
      c.rect(40, y + 18, 188, 1, th.line);
      for (let g = 0; g < n; g += 2) c.rect(40 + g * 11, y + 6, 4, 4, th.line);
      c.rect(42 + n * 11, y + 2, 12, 12, th.ink); c.rect(40 + n * 11, y, 12, 12, th.acc[i]);
    });
    c.text('STEPS A SECOND', 232, 112, th.dim, 'brick', 1, 1);
  }),
  ...Object.keys(EASES).map(easeDemo),
  entrance('Pop in', (c, k, th) => { const s = EASES.back(ramp(k, 2, 8)); if (k >= 2) chip(c, th, 60 - Math.round(32 * s), 40 - Math.round(14 * s), Math.round(64 * s), Math.round(28 * s)); }),
  entrance('Slide in', (c, k, th) => { chip(c, th, Math.round(-70 + 98 * EASES.out(ramp(k, 2, 8))), 26); }),
  entrance('Drop and bounce', (c, k, th) => { chip(c, th, 28, Math.round(-30 + 56 * EASES.bounce(ramp(k, 2, 14)))); }),
  entrance('Wipe on', (c, k, th) => { chip(c, th, 28, 26); const w = Math.round(70 * (1 - EASES.snap(ramp(k, 2, 9)))); c.rect(98 - w, 24, w, 36, th.bg); }),
  entrance('Blink on', (c, k, th) => { if (k > 10 || (k > 2 && k % 2)) chip(c, th, 28, 26); }),
  entrance('Build up', (c, k, th) => { const rows = Math.min(7, Math.max(0, k - 2)); for (let r = 0; r < rows; r++) c.rect(28, 50 - r * 4, 64, 4, r % 2 ? th.acc[0] : th.acc[1]); }),
  entrance('Type on', (c, k, th) => { const t = 'HELLO!'.slice(0, Math.max(0, k - 2)); const w = c.text(t, 20, 32, th.acc[0], 'brick', 2); if (blink(k, 4)) c.rect(22 + w, 32, 4, 20, th.text); }),
  entrance('Shake', (c, k, th) => { const dx = k > 6 && k < 16 ? [0, 3, -3, 2, -2][k % 5] : 0; chip(c, th, 28 + dx, 26, 64, 28, th.acc[1]); }),
];

import { BARS2, LINES2, PIES2, GRAPHS2 } from './ui-graphs2.js';
import { TITLES, WINDOWS, HUD, COMPARE, DIAGRAMS } from './ui-more.js';
import { CARDS2, STEPPERS2, BULLETS2, TIMELINES2, CALLOUTS2 } from './ui-extra.js';
import { BADGES2, PROGRESS2, TABLES2, STATS2, COUNTERS2, BUTTONS2, BUBBLES2, RATINGS2 } from './ui-extra2.js';
// ---------- the sidebar ----------

const page = (id, name, icon, pieces) => ({ id, name, icon, pieces });
export const UI_NAV = [
  { group: 'Foundations', pages: [
    page('colours', 'Colours', 'ph-palette', COLOURS),
    page('type', 'Type', 'ph-text-aa', TYPE),
  ] },
  { group: 'Tokens', pages: [
    page('spacing', 'Spacing', 'ph-ruler', SPACING),
    page('borders', 'Borders', 'ph-square', BORDER_PIECES),
    page('shadows', 'Shadows', 'ph-stack', SHADOW_PIECES),
    page('motion', 'Motion', 'ph-lightning', MOTION),
  ] },
  { group: 'Components', pages: [
    page('steppers', 'Steppers', 'ph-steps', [...STEPPERS, ...STEPPERS2]),
    page('bullets', 'Bullet lists', 'ph-list-bullets', [...BULLETS, ...BULLETS2]),
    page('timelines', 'Timelines', 'ph-git-commit', [...TIMELINES, ...TIMELINES2]),
    page('bars', 'Bar graphs', 'ph-chart-bar', [...BARS, ...BARS2]),
    page('lines', 'Line graphs', 'ph-chart-line', [...LINES, ...LINES2]),
    page('pies', 'Pie graphs', 'ph-chart-pie-slice', [...PIES, ...PIES2]),
    page('graphs', 'More graphs', 'ph-chart-scatter', [...MORE_GRAPHS, ...GRAPHS2]),
    page('diagrams', 'Diagrams', 'ph-tree-structure', DIAGRAMS),
    page('compare', 'Comparisons', 'ph-scales', COMPARE),
    page('titles', 'Title cards', 'ph-text-h', TITLES),
    page('cards', 'Cards', 'ph-cards', [...CARDS, ...CARDS2]),
    page('stats', 'Stats', 'ph-trend-up', [...STATS, ...STATS2]),
    page('counters', 'Counters', 'ph-timer', [...COUNTERS, ...COUNTERS2]),
    page('progress', 'Progress bars', 'ph-spinner', [...PROGRESS, ...PROGRESS2]),
    page('callouts', 'Callouts', 'ph-megaphone', [...CALLOUTS, ...CALLOUTS2]),
    page('bubbles', 'Speech bubbles', 'ph-chat-circle', [...BUBBLES, ...BUBBLES2]),
    page('badges', 'Badges', 'ph-seal', [...BADGES, ...BADGES2]),
    page('ratings', 'Ratings', 'ph-star', [...RATINGS, ...RATINGS2]),
    page('tables', 'Tables', 'ph-table', [...TABLES, ...TABLES2]),
    page('windows', 'Windows', 'ph-app-window', WINDOWS),
    page('hud', 'Game HUD', 'ph-game-controller', HUD),
    page('buttons', 'Buttons', 'ph-cursor-click', [...BUTTONS, ...BUTTONS2]),
  ] },
];
export const UI_PAGES = UI_NAV.flatMap((g) => g.pages);
