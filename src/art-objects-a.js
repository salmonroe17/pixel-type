// Objects, set A: dev gear, desk and room things, food and drink. House style: three tones a
// material and one highlight, flat bands, light from the upper left, motion in a few held frames.
import { Art, hex, hash, ART_FPS, INK, GROUND, cut, floor, T, box3, orb, star, HLT, GOLD, STEEL, BROWN } from './art-kit.js';

const GREY = T('#e6e2f2', '#b4aece', '#7a7498'), DARK = T('#6a6a90', '#34344e', '#1a1a2c'), CREAM = T('#efe4c8', '#c4b694', '#8c7f66');
const RED = T('#ff8a9a', '#d8405a', '#8f2238'), BLUE = T('#7ab8ff', '#3a78d8', '#1f428c'), GREEN = T('#9af0c4', '#3ac88a', '#1c7a56');
const PURPLE = T('#a78bfa', '#6d4fd8', '#3e2a8c'), ORANGE = T('#ffc078', '#f08a2e', '#a8521a'), PAPER = T('#fffdf0', '#ece4cc', '#b8ac8c');
const NIGHT = hex('#0c1030'), WHITE = hex('#ffffff'), LED = hex('#6bff8f'), LEDOFF = hex('#1f7a46'), HOT = hex('#ff4d6d'), SUN = hex('#ffd23f'), SKY = hex('#7ad7ff');
// an ellipse in three flat bands, lit from the upper left; `keep` limits it to part of itself
const ell = (a, cx, cy, rx, ry, [l, m, d], keep) => {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const nx = x / (rx + 0.4), ny = y / (ry + 0.4);
    if (nx * nx + ny * ny <= 1 && (!keep || keep(cx + x, cy + y))) a.put(cx + x, cy + y, nx + ny < -0.55 ? l : nx + ny > 0.5 ? d : m);
  }
};
const dots = (a, pts, c) => { for (const [x, y] of pts) a.put(x, y, c); };
// steam in three held frames, drawn after the outline so it stays loose
const steam = (a, f, xs, y0, rows = 4) => { const ph = (f >> 2) % 3; xs.forEach((x, i) => { for (let k = 0; k < rows; k++) a.put(x + ((k + ph + i) % 2), y0 - k * 2 - ph + (i % 2 ? -1 : 0), hex(k > 1 ? '#8a8ec0' : '#d8dcff')); }); };

// ---------- tech and dev gear ----------

function laptop(t) {
  const a = new Art(44, 34), f = Math.floor(t * ART_FPS), sc = (f >> 2) % 8;
  box3(a, 8, 3, 28, 19, GREY, 2, 0); cut(a, [8, 3], [35, 3]);
  a.rect(10, 5, 24, 15, NIGHT); a.rect(29, 6, 3, 1, hex('#27306a')); a.put(31, 7, hex('#27306a'));
  // code scrolls up a line at a time
  const LINES = [[0, 9, '#ff7ab6'], [2, 12, '#7ad7ff'], [2, 7, '#9dff8a'], [4, 10, '#ffd36a'], [2, 5, '#7ad7ff'], [0, 3, '#ff7ab6'], [0, 0, '#000000'], [0, 11, '#c4b5fd']];
  for (let i = 0; i < 6; i++) { const [ind, len, c] = LINES[(i + sc) % 8]; if (len) { a.rect(12 + ind, 7 + i * 2, len, 1, hex(c)); a.rect(12 + ind, 7 + i * 2, 2, 1, WHITE); } }
  a.rect(8, 22, 28, 1, GREY[2]);
  a.rect(6, 23, 32, 2, GREY[0]); a.rect(4, 25, 36, 3, GREY[1]); a.rect(4, 25, 36, 1, GREY[0]); a.rect(4, 28, 36, 2, GREY[2]); a.rect(37, 25, 3, 3, GREY[2]);
  cut(a, [4, 29], [39, 29]);
  for (let x = 8; x < 36; x += 2) { a.put(x, 23, GREY[2]); a.put(x + 1, 24, GREY[2]); }
  a.rect(17, 26, 10, 1, GREY[2]); a.put(6, 28, f % 24 < 18 ? LED : LEDOFF);
  a.outline(INK); floor(a, 31, 2, 41);
  return a.px;
}

function monitor(t) {
  const a = new Art(44, 38), f = Math.floor(t * ART_FPS), st = (f >> 2) % 8;
  box3(a, 4, 3, 36, 23, DARK, 2, 2); cut(a, [4, 3], [39, 3], [4, 25], [39, 25]);
  // a small game being made: a runner hops a block under a sun
  a.rect(6, 5, 31, 18, SKY); a.rect(6, 19, 31, 4, GREEN[1]); a.rect(6, 19, 31, 1, GREEN[0]);
  a.rect(29, 7, 4, 4, SUN); a.put(29, 7, HLT);
  a.rect(9, 8, 6, 2, WHITE); a.rect(11, 7, 3, 1, WHITE);
  a.rect(22, 16, 4, 3, ORANGE[1]); a.rect(22, 16, 4, 1, ORANGE[0]);
  const hx = 8 + st * 3, hy = [16, 16, 15, 12, 10, 11, 15, 16][st];
  a.rect(hx, hy, 3, 3, HOT); a.put(hx + 2, hy, WHITE);
  a.rect(34, 24, 2, 1, f % 24 < 20 ? LED : LEDOFF);
  a.rect(20, 26, 4, 5, STEEL[1]); a.rect(22, 26, 2, 5, STEEL[2]);
  box3(a, 13, 31, 18, 3, STEEL, 3, 1); cut(a, [13, 31], [30, 31]);
  a.outline(INK); floor(a, 35, 10, 33);
  return a.px;
}

function keyboard(t) {
  const a = new Art(48, 26), f = Math.floor(t * ART_FPS), st = (f >> 1) % 18;
  box3(a, 3, 4, 42, 17, DARK, 2, 3); cut(a, [3, 4], [44, 4], [3, 20], [44, 20]);
  const RAIN = ['#ff7ab6', '#ffd36a', '#9dff8a', '#7ad7ff', '#c4b5fd'].map(hex);
  // keys light in turn, a wave leaning across the rows
  const keycap = (x, y, w, on, c) => { a.rect(x, y, w, 2, on ? c : GREY[1]); a.rect(x, y, w, 1, on ? WHITE : GREY[0]); };
  for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const d = st - r - i; keycap(5 + i * 3, 6 + r * 3, 2, d === 0 || d === 1, RAIN[(i + r) % 5]); }
  keycap(5, 15, 5, st === 16, RAIN[0]); keycap(11, 15, 2, st === 16, RAIN[1]); keycap(14, 15, 17, st === 17, RAIN[3]); keycap(32, 15, 2, st === 16, RAIN[2]); keycap(35, 15, 2, st === 16, RAIN[4]); keycap(38, 15, 3, st === 16, RAIN[0]);
  a.put(41, 5, f % 12 < 6 ? LED : LEDOFF);
  a.outline(INK); floor(a, 22, 2, 45);
  return a.px;
}

function mouse(t) {
  const a = new Art(30, 38), f = Math.floor(t * ART_FPS), at = f % 30, click = at >= 18 && at < 22;
  dots(a, [[15, 6], [15, 5], [16, 4], [17, 3], [18, 2], [19, 2], [20, 1]], DARK[1]);   // the tail of its cable
  ell(a, 15, 20, 8, 12, GREY);
  a.rect(7, 18, 17, 1, GREY[2]); a.rect(15, 8, 1, 10, GREY[2]);
  if (click) for (let y = 8; y < 18; y++) for (let x = 7; x < 15; x++) if (a.has(x, y)) a.put(x, y, x + y < 21 ? HLT : SUN);
  a.rect(14, 11, 3, 5, DARK[1]); a.rect(14, 11 + ((f >> 2) % 3), 3, 1, DARK[0]);
  a.rect(10, 22, 1, 5, WHITE);
  a.outline(INK); floor(a, 34, 6, 24);
  if (click) dots(a, [[5, 8], [4, 7], [3, 11], [2, 11], [8, 5], [8, 4]], SUN);
  return a.px;
}

function headphones(t) {
  const a = new Art(38, 38), f = Math.floor(t * ART_FPS), st = (f >> 2) % 4;
  // the band: a half ring, light on its left
  for (let y = -14; y <= 0; y++) for (let x = -13; x <= 13; x++) { const o = (x / 13.4) ** 2 + (y / 14.4) ** 2, i = (x / 10.4) ** 2 + (y / 11.4) ** 2; if (o <= 1 && i > 1) a.put(19 + x, 18 + y, x < -5 ? DARK[0] : x > 7 ? DARK[2] : DARK[1]); }
  a.rect(14, 5, 10, 1, DARK[0]);
  for (const [x, flip] of [[4, 0], [28, 1]]) {
    box3(a, x, 16, 6, 14, PURPLE, 2, 2); cut(a, [x, 16], [x + 5, 16], [x, 29], [x + 5, 29]);
    a.rect(flip ? x - 2 : x + 6, 18, 2, 10, DARK[flip ? 1 : 2]); a.rect(flip ? x - 2 : x + 6, 18, 2, 1, DARK[0]);
    a.rect(x + 2, 20 + (st % 2 === flip ? 0 : 1), 2, 5, st % 2 === flip ? HLT : PURPLE[0]);
  }
  a.outline(INK); floor(a, 32, 3, 34);
  // a note floats up from each side in turn
  const note = (x, y, c) => { a.rect(x + 2, y, 1, 4, c); a.rect(x + 3, y, 2, 1, c); a.rect(x, y + 3, 2, 2, c); };
  if (st < 2) note(12, 21 - st * 3, hex('#ff7ab6')); else note(20, 24 - (st - 2) * 3, SKY);
  return a.px;
}

function microphone(t) {
  const a = new Art(30, 46), f = Math.floor(t * ART_FPS), lvl = [1, 2, 3, 3, 2, 3, 1, 0][(f >> 1) % 8];
  box3(a, 9, 3, 12, 15, STEEL, 3, 2); cut(a, [9, 3], [10, 3], [9, 4], [20, 3], [19, 3], [20, 4], [9, 17], [20, 17]);
  for (const y of [6, 9, 12, 15]) a.rect(10, y, 10, 1, STEEL[2]);
  a.rect(11, 5, 1, 9, WHITE);
  a.rect(8, 18, 14, 2, DARK[1]); a.rect(8, 18, 14, 1, DARK[0]);
  box3(a, 10, 20, 10, 8, DARK, 2, 1);
  // the level light climbs and falls: green, green, red
  for (let i = 0; i < 3; i++) a.rect(12 + i * 2, 23, 1, 2, i < lvl ? (i === 2 ? HOT : LED) : DARK[2]);
  a.rect(14, 28, 2, 10, STEEL[1]); a.rect(15, 28, 1, 10, STEEL[2]);
  box3(a, 7, 38, 16, 3, DARK, 3, 1); cut(a, [7, 38], [22, 38]);
  a.outline(INK); floor(a, 42, 5, 25);
  if (lvl === 3) dots(a, [[5, 8], [4, 10], [5, 12], [25, 8], [26, 10], [25, 12]], HOT);
  return a.px;
}

function webcam(t) {
  const a = new Art(36, 34), f = Math.floor(t * ART_FPS), look = [[0, 0], [0, 0], [-1, 0], [-1, 0], [0, 0], [1, 0], [1, -1], [0, 0]][(f >> 2) % 8];
  box3(a, 5, 4, 26, 16, DARK, 3, 2); cut(a, [5, 4], [6, 4], [5, 5], [30, 4], [29, 4], [30, 5], [5, 19], [6, 19], [5, 18], [30, 19], [29, 19], [30, 18]);
  orb(a, 17, 12, 6, STEEL); orb(a, 17, 12, 4, T('#3a78d8', '#1f2a6a', '#0c1030'));
  a.rect(16 + look[0], 11 + look[1], 2, 2, INK); a.put(15 + look[0], 10 + look[1], WHITE);   // it looks about
  a.rect(26, 7, 2, 2, f % 12 < 6 ? HOT : hex('#6a1c2c'));
  a.rect(15, 20, 6, 3, STEEL[1]); a.rect(19, 20, 2, 3, STEEL[2]);
  box3(a, 9, 23, 18, 4, DARK, 3, 1); cut(a, [9, 23], [26, 23]);
  a.outline(INK); floor(a, 28, 6, 30);
  return a.px;
}

function smartphone(t) {
  const a = new Art(28, 44), f = Math.floor(t * ART_FPS), at = f % 40, ring = at >= 18 && at < 24, o = 6 + (ring ? [1, -1][(at >> 1) % 2] : 0), note = at >= 18 && at < 36;
  box3(a, o, 3, 16, 34, DARK, 2, 2); cut(a, [o, 3], [o + 15, 3], [o, 36], [o + 15, 36]);
  a.rect(o + 2, 6, 12, 26, BLUE[2]); a.rect(o + 2, 6, 12, 9, PURPLE[1]); a.rect(o + 2, 15, 12, 6, BLUE[1]);
  const APPS = ['#ff7ab6', '#ffd36a', '#9dff8a', '#7ad7ff', '#ff8a4a', '#c4b5fd'].map(hex);
  for (let i = 0; i < 6; i++) { const x = o + 3 + (i % 3) * 4, y = 23 + Math.floor(i / 3) * 4; a.rect(x, y, 2, 2, APPS[i]); }
  a.rect(o + 6, 4, 4, 1, DARK[2]); a.rect(o + 6, 34, 4, 1, DARK[0]);
  if (note) { a.rect(o + 3, 8, 10, 5, WHITE); a.rect(o + 4, 9, 2, 2, HOT); a.rect(o + 7, 9, 5, 1, STEEL[2]); a.rect(o + 7, 11, 3, 1, STEEL[1]); }   // a message drops in
  a.outline(INK); floor(a, 38, 4, 23);
  if (ring) dots(a, [[2, 8], [1, 10], [2, 12], [25, 8], [26, 10], [25, 12]], SUN);
  return a.px;
}

function tablet(t) {
  const a = new Art(46, 38), f = Math.floor(t * ART_FPS), at = (f >> 1) % 28;
  box3(a, 3, 8, 32, 24, DARK, 2, 2); cut(a, [3, 8], [34, 8], [3, 31], [34, 31]);
  a.rect(5, 10, 27, 20, PAPER[0]); a.rect(5, 10, 27, 1, PAPER[1]);
  // a star is drawn stroke by stroke, held, then wiped
  const PATH = [[11, 18], [13, 18], [15, 18], [16, 16], [17, 14], [18, 12], [19, 14], [20, 16], [21, 18], [23, 18], [25, 18], [23, 20], [22, 21], [23, 23], [24, 26], [22, 25], [20, 23], [18, 22], [16, 23], [14, 25], [12, 26], [13, 23], [14, 21], [13, 20]];
  const n = Math.min(PATH.length, at), tip = PATH[Math.min(PATH.length - 1, Math.max(0, n - 1))];
  for (let i = 0; i < n; i++) { const p = PATH[i], q = PATH[(i + 1) % PATH.length]; if (i < n - 1 || n === PATH.length) a.line(p[0], p[1], q[0], q[1], PURPLE[1]); else a.put(p[0], p[1], PURPLE[1]); }
  a.rect(33, 19, 1, 2, DARK[0]);
  // the stylus leans up and to the right from the stroke's end
  const [sx, sy] = n < PATH.length ? tip : [29, 27];
  for (let k = 1; k < 13; k++) { a.put(sx + k, sy - k, k < 3 ? DARK[2] : k > 10 ? HOT : GREY[0]); a.put(sx + k + 1, sy - k, k < 3 ? DARK[2] : k > 10 ? RED[2] : GREY[2]); }
  a.outline(INK); floor(a, 33, 2, 37);
  return a.px;
}

function cartridge(t) {
  const a = new Art(32, 38), f = Math.floor(t * ART_FPS), hop = (f >> 2) % 4;
  box3(a, 5, 4, 22, 24, GREY, 3, 1); cut(a, [5, 4], [26, 4]);
  for (const x of [8, 11, 21, 24]) a.rect(x, 5, 1, 3, GREY[2]);
  a.rect(8, 28, 16, 4, DARK[1]); a.rect(21, 28, 3, 4, DARK[2]);
  for (let x = 10; x < 22; x += 2) a.rect(x, 29, 1, 3, GOLD[1]);
  // the label: a tiny hero hops across a hill under a sun
  a.rect(8, 10, 16, 14, NIGHT); a.rect(9, 11, 14, 12, PURPLE[1]); a.rect(9, 19, 14, 4, GREEN[1]); a.rect(9, 19, 14, 1, GREEN[0]);
  a.rect(18, 12, 3, 3, SUN); a.put(18, 12, HLT);
  a.rect(15, 17, 6, 2, GREEN[2]); a.rect(16, 16, 4, 1, GREEN[2]);
  a.rect(10 + hop, [16, 14, 13, 15][hop], 2, 3, HOT); a.put(10 + hop, [16, 14, 13, 15][hop], HLT);
  a.rect(6, 9, 1, 12, WHITE);
  a.outline(INK); floor(a, 33, 6, 26);
  if ((f >> 2) % 8 === 5) star(a, 25, 7, HLT, SUN);
  return a.px;
}

function joystick(t) {
  const a = new Art(36, 40), f = Math.floor(t * ART_FPS), st = (f >> 2) % 6, tilt = [0, -1, -1, 0, 1, 1][st], press = st === 2 || st === 5;
  box3(a, 4, 24, 28, 9, DARK, 3, 2); a.rect(5, 22, 26, 2, DARK[0]); a.rect(5, 22, 26, 1, hex('#8a8ab4'));
  a.rect(14, 20, 8, 3, DARK[2]); a.rect(15, 19, 6, 1, DARK[1]);
  for (let k = 0; k < 12; k++) { const x = 17 + Math.round(tilt * 5 * k / 11); a.rect(x, 19 - k, 2, 1, STEEL[1]); a.put(x + 1, 19 - k, STEEL[2]); }
  orb(a, 18 + tilt * 5, 7, 4, RED); a.put(16 + tilt * 5, 5, WHITE);
  a.rect(25, press ? 22 : 21, 4, press ? 1 : 2, SUN); a.put(25, press ? 22 : 21, HLT);
  a.rect(7, 27, 3, 1, DARK[0]); a.rect(7, 29, 5, 1, DARK[0]);
  a.outline(INK); floor(a, 34, 2, 33);
  return a.px;
}

function vr(t) {
  const a = new Art(46, 38), f = Math.floor(t * ART_FPS), st = (f >> 1) % 12, bl = (f >> 2) % 2;
  // the head strap: a loop going back round the head, and a band over the top
  for (let y = -8; y <= 8; y++) for (let x = -13; x <= 13; x++) { const nx = x / 13.4, ny = y / 8.4, d = nx * nx + ny * ny; if (d <= 1 && d > 0.5) a.put(29 + x, 17 + y, nx > 0.55 ? DARK[2] : ny < -0.6 ? DARK[0] : DARK[1]); }
  for (let i = 0; i <= 21; i++) { const u = i / 21, y = Math.round(12 - 32 * u * (1 - u) - 2 * u); a.rect(15 + i, y, 1, 3, i > 15 ? DARK[2] : DARK[1]); a.put(15 + i, y, DARK[0]); }
  // the visor: a box seen from the front left, top lit, side in shade
  for (let j = 1; j <= 4; j++) a.rect(4 + j * 2, 16 - j, 22, 1, j === 4 ? GREY[1] : GREY[0]);
  for (let i = 0; i < 8; i++) { const sh = i >> 1; a.rect(26 + i, 16 - sh, 1, 14, GREY[2]); if (i > 2) a.rect(26 + i, 19 - sh, 1, 6, DARK[1]); }
  box3(a, 4, 16, 22, 14, GREY, 0, 2); cut(a, [4, 16], [4, 29], [13, 29], [14, 29], [15, 29], [16, 29], [14, 28], [15, 28]);
  a.rect(7, 15, 6, 1, WHITE);
  // the dark front panel, a light sweeping across it, and a lens sensor in each top corner
  a.rect(6, 18, 18, 9, NIGHT);
  if (st < 10) for (let r = 0; r < 9; r++) for (let k = 0; k < 4; k++) { const x = 2 + st * 2 + ((8 - r) >> 1) + k; if (x >= 6 && x <= 23) a.put(x, 18 + r, k === 1 || k === 2 ? SKY : PURPLE[1]); }
  for (const [x, y] of [[7, 19], [22, 19], [7, 25], [22, 25]]) a.put(x, y, SKY);
  // tracking lights blink in turn
  a.rect(12, 14, 2, 1, bl ? LED : LEDOFF); a.rect(24, 13, 2, 1, bl ? LEDOFF : LED); a.put(28, 26, bl ? HOT : RED[2]);
  a.outline(INK); floor(a, 32, 4, 41);
  return a.px;
}

function usb(t) {
  const a = new Art(40, 24), f = Math.floor(t * ART_FPS), busy = [1, 0, 1, 1, 0, 1, 0, 0][(f >> 1) % 8];
  box3(a, 4, 6, 20, 11, GREEN, 2, 2); cut(a, [4, 6], [4, 16]);
  a.rect(6, 10, 3, 3, GREEN[2]); a.put(7, 11, INK);   // the loop for a cord
  a.rect(12, 8, 8, 1, GREEN[0]); a.rect(11, 13, 10, 1, GREEN[2]);
  a.rect(21, 10, 1, 2, busy ? HLT : GREEN[2]);
  box3(a, 24, 7, 11, 9, STEEL, 2, 1);
  a.rect(27, 9, 3, 2, DARK[1]); a.rect(27, 12, 3, 2, DARK[1]);
  a.outline(INK); floor(a, 19, 3, 36);
  if (busy) dots(a, [[21, 3], [21, 2], [18, 3], [24, 3]], LED);
  return a.px;
}

function harddrive(t) {
  const a = new Art(40, 38), f = Math.floor(t * ART_FPS), st = (f >> 1) % 6, busy = [1, 1, 0, 1, 0, 0][st];
  box3(a, 5, 3, 30, 29, DARK, 3, 2); cut(a, [5, 3], [34, 3], [5, 31], [34, 31]);
  dots(a, [[7, 5], [31, 5], [7, 29], [31, 29]], STEEL[1]);
  orb(a, 17, 15, 10, STEEL); orb(a, 17, 15, 3, DARK); a.put(16, 14, WHITE);
  a.rect(10, 10, 1, 4, WHITE); a.put(11, 9, WHITE);
  // the arm seeks across the platter
  const tip = [[21, 19], [19, 18], [22, 20], [20, 17], [23, 20], [21, 18]][st];
  a.line(29, 26, tip[0], tip[1], GOLD[1]); a.line(30, 26, tip[0] + 1, tip[1], GOLD[2]); a.rect(28, 25, 3, 3, GOLD[0]); a.put(29, 26, INK);
  a.rect(8, 28, 6, 1, DARK[0]); a.rect(8, 26, 4, 1, DARK[0]);
  a.rect(24, 6, 6, 3, PAPER[0]); a.rect(25, 7, 3, 1, STEEL[2]);
  a.rect(20, 28, 2, 2, busy ? SUN : hex('#6a4a14'));
  a.outline(INK); floor(a, 33, 3, 36);
  return a.px;
}

function server(t) {
  const a = new Art(32, 48), f = Math.floor(t * ART_FPS);
  box3(a, 5, 3, 22, 39, DARK, 2, 2); a.rect(5, 3, 22, 2, DARK[0]); a.rect(5, 3, 22, 1, hex('#8a8ab4'));
  for (let u = 0; u < 5; u++) {
    const y = 6 + u * 7;
    a.rect(7, y, 17, 6, hex('#4a4a6a')); a.rect(7, y, 17, 1, DARK[0]); a.rect(7, y + 5, 17, 1, DARK[2]);
    for (let k = 0; k < 3; k++) a.put(9 + k * 2, y + 2, hash(u * 7 + k, f >> 2) > 0.45 ? (k === 2 && u === 3 ? SUN : LED) : LEDOFF);   // lights blink out of step
    for (let x = 16; x < 23; x += 2) a.rect(x, y + 2, 1, 3, DARK[2]);
    a.rect(9, y + 4, 5, 1, DARK[2]);
  }
  a.rect(6, 42, 3, 2, DARK[2]); a.rect(23, 42, 3, 2, DARK[2]);
  a.outline(INK); floor(a, 45, 3, 29);
  return a.px;
}

function router(t) {
  const a = new Art(40, 38), f = Math.floor(t * ART_FPS), st = (f >> 2) % 4;
  for (const [x, c] of [[8, 1], [30, 2]]) { a.rect(x, 12, 2, 12, DARK[c]); a.rect(x, 12, 1, 12, DARK[c - 1]); a.rect(x - 1, 22, 4, 2, DARK[2]); }
  box3(a, 4, 24, 32, 8, GREY, 3, 2); cut(a, [4, 24], [35, 24], [4, 31], [35, 31]);
  for (let i = 0; i < 5; i++) a.rect(8 + i * 3, 27, 2, 1, (f >> 1) % 5 === i || i === 0 ? LED : LEDOFF);
  for (let x = 25; x < 32; x += 2) a.rect(x, 26, 1, 3, GREY[2]);
  a.rect(7, 32, 3, 1, DARK[1]); a.rect(30, 32, 3, 1, DARK[1]);
  a.outline(INK); floor(a, 34, 2, 37);
  // the signal: arcs step outward one at a time
  for (let k = 0; k < st; k++) { const r = 4 + k * 4; for (let x = -r; x <= r; x++) if (Math.abs(x) <= r * 0.75) a.put(20 + x, 20 - Math.round(Math.sqrt(r * r - x * x)), k === 2 ? BLUE[1] : SKY); }
  a.rect(19, 19, 2, 2, SKY);
  return a.px;
}

function lamp(t) {
  const a = new Art(40, 42), f = Math.floor(t * ART_FPS), at = f % 54, on = at >= 18 || at === 10 || at === 11 || at === 14;
  box3(a, 5, 33, 16, 3, DARK, 3, 1); cut(a, [5, 33], [20, 33]);
  a.line(12, 32, 9, 20, STEEL[1]); a.line(13, 32, 10, 20, STEEL[2]); a.line(9, 20, 22, 9, STEEL[1]); a.line(10, 21, 23, 10, STEEL[2]);
  a.rect(8, 19, 3, 3, DARK[1]); a.put(8, 19, DARK[0]);
  // the shade: a cone opening downward
  for (let j = 0; j < 8; j++) { const w = 3 + j, x0 = 27 - w; a.rect(x0, 7 + j, w * 2, 1, RED[1]); a.rect(x0, 7 + j, 3, 1, RED[0]); a.rect(27 + w - 3, 7 + j, 3, 1, RED[2]); }
  a.rect(25, 5, 4, 2, RED[1]); a.rect(25, 5, 4, 1, RED[0]);
  a.rect(23, 15, 8, 2, on ? HLT : STEEL[2]); a.rect(24, 17, 6, 1, on ? SUN : STEEL[2]);
  a.outline(INK); floor(a, 37, 3, 34);
  if (on) { const far = at >= 18 ? (f >> 2) % 2 : 0; for (const [dx, x0] of [[-1, 21], [0, 26], [0, 27], [1, 32]]) for (let k = 0; k < 6 + far * 2; k += 2) a.put(x0 + dx * (k >> 1), 21 + k, SUN); }
  return a.px;
}

function speaker(t) {
  const a = new Art(32, 44), f = Math.floor(t * ART_FPS), beat = (f >> 1) % 4 === 0, mid = (f >> 1) % 4 === 1;
  box3(a, 5, 3, 22, 35, BROWN, 3, 2);
  a.rect(7, 5, 17, 31, DARK[1]); a.rect(7, 5, 17, 1, DARK[2]); a.rect(7, 5, 1, 31, DARK[2]);
  orb(a, 15, 11, 3, DARK); a.rect(14, 10, 2, 2, STEEL[1]); a.put(14, 10, WHITE);
  // the cone pushes out on the beat
  orb(a, 15, 25, 8, T('#8a8ab4', '#6a6a90', '#4a4a6a')); orb(a, 15, 25, beat ? 7 : 6, DARK); orb(a, 15, 25, beat ? 4 : mid ? 3 : 2, STEEL); 
  a.put(beat ? 12 : 13, beat ? 22 : 23, WHITE);
  a.rect(6, 38, 3, 2, DARK[2]); a.rect(23, 38, 3, 2, DARK[2]);
  a.outline(INK); floor(a, 41, 3, 29);
  if (beat) dots(a, [[2, 22], [1, 25], [2, 28], [29, 22], [30, 25], [29, 28]], SUN); else if (mid) dots(a, [[3, 24], [3, 26], [28, 24], [28, 26]], ORANGE[1]);
  return a.px;
}

function camera(t) {
  const a = new Art(40, 48), f = Math.floor(t * ART_FPS), rec = f % 12 < 7;
  for (const [x1, c] of [[7, 1], [19, 1], [30, 2]]) { a.line(19, 21, x1, 42, STEEL[c]); a.line(20, 21, x1 + 1, 42, STEEL[2]); a.rect(x1 - 1, 42, 4, 1, DARK[1]); }
  a.rect(12, 31, 15, 1, STEEL[2]);
  a.rect(17, 17, 6, 4, DARK[1]); a.rect(17, 17, 6, 1, DARK[0]); a.rect(23, 19, 6, 1, STEEL[1]); a.put(29, 20, STEEL[1]);
  box3(a, 6, 5, 20, 12, DARK, 2, 2); cut(a, [6, 5], [6, 16]);
  box3(a, 9, 2, 8, 3, DARK, 2, 0);
  box3(a, 26, 6, 6, 10, STEEL, 0, 2); box3(a, 32, 5, 3, 12, DARK, 1, 2); a.rect(33, 8, 1, 5, SKY); a.put(33, 8, WHITE);
  a.rect(9, 8, 2, 2, rec ? HOT : hex('#6a1c2c'));   // recording
  a.rect(13, 8, 9, 6, hex('#4a4a6a')); a.rect(14, 9, 7, 4, SKY); a.rect(14, 11, 7, 2, GREEN[1]); a.put(16 + ((f >> 3) % 3), 10, HOT);
  a.rect(8, 13, 3, 1, DARK[0]);
  a.outline(INK); floor(a, 44, 4, 35);
  if (rec) dots(a, [[4, 2], [3, 4], [2, 6]], HOT);
  return a.px;
}

function vacuum(t) {
  const a = new Art(46, 30), f = Math.floor(t * ART_FPS), st = (f >> 2) % 4, o = [0, 1, 1, 0][st], cx = 18 + o, sp = (f >> 1) % 2;
  // a low drum seen from above and in front: underside, bumper, seam, rim, lid
  ell(a, cx, 19, 16, 6, [DARK[2], DARK[2], DARK[2]]);
  ell(a, cx, 18, 16, 6, [GREY[1], GREY[2], DARK[0]]);
  ell(a, cx, 15, 16, 6, [DARK[2], DARK[2], DARK[2]]);
  ell(a, cx, 14, 16, 6, [GREY[1], GREY[2], GREY[2]]);
  ell(a, cx, 13, 16, 6, [GREY[0], GREY[1], GREY[1]]);
  a.rect(cx - 9, 9, 6, 1, WHITE);
  // the bumper's sensor window, with a light that paces
  a.rect(cx - 2, 22, 11, 2, NIGHT); a.rect(cx - 1 + [0, 3, 6, 3][st], 22, 2, 1, HOT);
  // the lidar turret, its eye going round
  ell(a, cx - 2, 12, 5, 2, [DARK[1], DARK[1], DARK[2]]); a.rect(cx - 7, 10, 11, 2, DARK[1]); a.rect(cx + 2, 10, 2, 2, DARK[2]);
  ell(a, cx - 2, 9, 5, 2, [DARK[0], DARK[0], DARK[1]]);
  const [ex, ey] = [[-5, 9], [-2, 8], [1, 9], [-2, 10]][(f >> 1) % 4]; a.rect(cx + ex, ey, 2, 1, ORANGE[0]);
  // the status ring
  a.rect(cx + 6, 14, 5, 3, GREEN[2]); a.rect(cx + 7, 13, 3, 5, GREEN[2]); a.rect(cx + 7, 14, 3, 3, st % 2 ? GREEN[1] : LED); a.put(cx + 8, 15, st % 2 ? GREEN[2] : WHITE);
  a.outline(INK);
  // side brushes spin in two held frames, and dust is pulled in from ahead
  for (const hx of [cx - 13, cx + 13]) for (let k = 1; k <= 3; k++) for (const [dx, dy] of sp ? [[1, 0], [-1, 0], [0, 1]] : [[1, 1], [-1, 1], [0, -1]]) if (!a.has(hx + dx * k, 25 + dy * k)) a.put(hx + dx * k, 25 + dy * k, k === 3 ? SUN : ORANGE[1]);
  floor(a, 27, cx - 15, cx + 15);
  for (let k = 0; k < 4; k++) { const x = 44 - ((st * 2 + k * 3) % 8), y = 25 - (k % 2) * 2 - (x < 40 ? 1 : 0); if (x > cx + 18) a.put(x, y, k % 2 ? SUN : PAPER[1]); }
  return a.px;
}

function battery(t) {
  const a = new Art(26, 42), f = Math.floor(t * ART_FPS), st = (f >> 2) % 8, n = Math.min(4, st);
  box3(a, 10, 3, 6, 3, STEEL, 2, 0);
  box3(a, 5, 6, 16, 30, DARK, 2, 2); cut(a, [5, 6], [20, 6], [5, 35], [20, 35]);
  a.rect(7, 9, 12, 24, hex('#0d2b1c'));
  // bars fill from the bottom, flash when full, then start again
  for (let i = 0; i < n; i++) { const y = 28 - i * 6, c = st >= 6 && st % 2 === 0 ? T('#ffffff', '#c8ffd8', '#6bff8f') : n === 1 ? T('#ffb0a0', '#ff6a4a', '#a8301c') : T('#c8ffd8', '#6bff8f', '#2a9a56'); a.rect(8, y, 10, 4, c[1]); a.rect(8, y, 10, 1, c[0]); a.rect(8, y + 3, 10, 1, c[2]); }
  a.rect(6, 8, 1, 10, DARK[0]);
  a.outline(INK); floor(a, 37, 3, 23);
  if (st >= 5) star(a, 22, 5, HLT, SUN);
  return a.px;
}

function cd(t) {
  const a = new Art(34, 36), f = Math.floor(t * ART_FPS), st = (f >> 2) % 8;
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) {
    const d = x * x + y * y; if (d > 13 * 13 + 8) continue;
    const sec = (Math.floor((Math.atan2(y, x) / (Math.PI * 2) + 1) * 16) + st * 2) % 16;
    let c = d > 11 * 11 + 6 ? (x + y < -8 ? STEEL[0] : x + y > 8 ? STEEL[2] : STEEL[1]) : STEEL[1];
    if (d <= 11 * 11 + 6 && d > 28) c = sec === 0 || sec === 8 ? WHITE : sec === 1 ? SKY : sec === 9 ? hex('#ff9fd0') : sec === 15 ? hex('#ffe9a0') : sec === 7 ? hex('#c8ffd8') : STEEL[0];
    if (d <= 28) c = d <= 3 ? null : GREY[2];
    if (c) a.put(17 + x, 16 + y, c);
  }
  a.outline(INK); floor(a, 32, 8, 26);
  return a.px;
}

// ---------- desk and room things ----------

function notebook(t) {
  const a = new Art(42, 38), f = Math.floor(t * ART_FPS), at = (f >> 1) % 30, row = Math.min(4, Math.floor(at / 6)), col = at % 6;
  box3(a, 4, 6, 26, 26, BLUE, 2, 2);
  a.rect(6, 9, 21, 21, PAPER[0]); a.rect(25, 10, 2, 20, PAPER[1]); a.rect(6, 29, 21, 1, PAPER[2]);
  for (let x = 7; x < 27; x += 3) { a.rect(x, 5, 1, 4, STEEL[1]); a.put(x, 9, INK); }   // the spiral along the top
  a.rect(8, 12, 1, 16, hex('#ff9fb0'));
  // lines of writing arrive a word at a time, then the page clears
  const LEN = [14, 11, 15, 8];
  for (let r = 0; r < 4; r++) { const n = at >= 24 ? LEN[r] : r < row ? LEN[r] : r === row ? Math.min(LEN[r], col * 3) : 0; if (n) a.rect(10, 14 + r * 4, n, 1, BLUE[2]); if (n > 6) a.put(15, 14 + r * 4, PAPER[0]); }
  const px = at >= 24 ? 28 : 10 + Math.min(LEN[row], col * 3), py = at >= 24 ? 29 : 13 + row * 4;
  // the pencil
  for (let k = 0; k < 13; k++) { const c = k < 1 ? INK : k < 3 ? BROWN[0] : k > 10 ? hex('#ff9fb0') : k > 9 ? STEEL[1] : SUN; a.put(px + k, py - k, c); a.put(px + k + 1, py - k, k < 1 ? INK : k < 3 ? BROWN[1] : k > 10 ? RED[1] : k > 9 ? STEEL[2] : GOLD[1]); if (k > 1) a.put(px + k + 1, py - k + 1, k > 10 ? RED[2] : k > 9 ? STEEL[2] : k < 3 ? BROWN[1] : GOLD[2]); }
  a.outline(INK); floor(a, 33, 2, 33);
  return a.px;
}

function books(t) {
  const a = new Art(40, 38), f = Math.floor(t * ART_FPS), st = (f >> 2) % 10, up = [0, 0, 2, 4, 6, 6, 6, 6, 4, 2][st], blink = st === 6;
  // a bookworm looks out from behind the stack
  if (up) { a.rect(25, 12 - up, 4, up, GREEN[1]); a.rect(25, 12 - up, 4, 1, GREEN[0]); a.rect(28, 13 - up, 1, up - 1, GREEN[2]); if (up > 2) { a.put(26, 14 - up, blink ? GREEN[2] : INK); a.put(28, 14 - up, blink ? GREEN[2] : INK); } }
  const book = (x, y, w, h, C, band) => {
    box3(a, x, y, w, h, C, 0, 1); a.rect(x + w - 4, y + 1, 4, h - 2, PAPER[0]); for (let j = y + 2; j < y + h - 1; j += 2) a.rect(x + w - 4, j, 4, 1, PAPER[2]);
    a.rect(x, y, 2, h, C[0]); a.rect(x + band, y, 2, h, GOLD[1]); a.put(x + band, y, GOLD[0]); a.rect(x + band + 4, y + (h >> 1), 6, 1, C[0]);
  };
  book(4, 24, 32, 8, RED, 4); book(7, 17, 27, 7, GREEN, 5); book(5, 12, 26, 5, BLUE, 3);
  a.rect(18, 24, 2, 5 + ((f >> 3) % 2), SUN); a.put(19, 24, GOLD[1]);   // a ribbon marks the place
  a.outline(INK); floor(a, 33, 2, 37);
  return a.px;
}

function sticky(t) {
  const a = new Art(38, 40), f = Math.floor(t * ART_FPS), st = (f >> 1) % 12;
  const dy = [0, 0, 0, 0, 0, -3, -7, -10, -10, -5, 0, 0][st], c = [0, 3, 5, 7, 5, 7, 4, 0, 0, 0, 0, 0][st];
  const Y = T('#fff2a0', '#ffd84a', '#d8a020'), P = T('#ffc0dc', '#ff7ab6', '#c04080');
  box3(a, 11, 10, 22, 20, P, 2, 2);                                              // a pink pad behind
  box3(a, 5, 15, 22, 19, Y, 0, 0); a.rect(5, 34, 22, 3, Y[2]); a.rect(5, 35, 22, 1, Y[1]);   // the yellow pad
  a.rect(10, 20, 12, 1, Y[2]); a.rect(10, 24, 9, 1, Y[2]);
  // the top note: its corner peels and flutters, then it lifts off and slaps back down
  const n = new Art(21, 19);
  n.rect(0, 0, 21, 19, GREEN[1]); n.rect(0, 0, 21, 2, GREEN[0]); n.rect(0, 18, 21, 1, GREEN[2]);
  n.rect(3, 5, 12, 1, GREEN[2]); n.rect(3, 8, 15, 1, GREEN[2]); n.rect(3, 11, 9, 1, GREEN[2]); n.rect(14, 11, 2, 1, HOT);
  for (let j = 0; j <= c && c; j++) for (let i = 0; i <= c; i++) { const x = 20 - i, y = 18 - j; if (i + j < c) cut(n, [x, y]); else if (i + j === c) n.put(x, y, GREEN[2]); else n.put(x, y, PAPER[0]); }
  a.stamp(n, 8, 13 + dy);
  a.outline(INK); floor(a, 38, 4, 33);
  if (st === 10) dots(a, [[2, 18], [1, 17], [2, 31], [1, 32], [31, 33], [32, 34], [35, 9], [36, 8], [6, 10], [5, 9]], HLT);
  return a.px;
}

function plant(t) {
  const a = new Art(34, 44), f = Math.floor(t * ART_FPS), s = [0, 1, 1, 0, -1, -1][(f >> 3) % 6], TC = T('#f0a070', '#c8683a', '#8a3f22');
  // three leaves sway on their stems
  const leaf = (cx, cy, rx, ry, k) => { a.line(17, 27, cx + s * k, cy + ry, GREEN[2]); ell(a, cx + s * k, cy, rx, ry, GREEN); a.line(cx + s * k, cy - ry + 2, cx + s * k, cy + ry, GREEN[2]); };
  leaf(9, 18, 4, 6, 1); leaf(25, 16, 4, 6, 1); leaf(17, 11, 4, 8, 2);
  a.put(15 + s * 2, 7, HLT); a.put(15 + s * 2, 8, HLT);
  box3(a, 8, 26, 18, 3, TC, 3, 1);
  for (let j = 0; j < 9; j++) { const ins = j >> 2; a.rect(10 + ins, 29 + j, 14 - ins * 2, 1, TC[1]); a.rect(21 - ins, 29 + j, 3, 1, TC[2]); a.put(10 + ins, 29 + j, TC[0]); }
  a.rect(10, 29, 14, 1, TC[2]); a.rect(12, 37, 10, 1, TC[2]);
  a.outline(INK); floor(a, 39, 6, 27);
  return a.px;
}

function alarm(t) {
  const a = new Art(36, 40), f = Math.floor(t * ART_FPS), at = f % 40, ring = at < 16, o = 18 + (ring ? [1, -1][(at >> 1) % 2] : 0);
  a.rect(o - 1, 4, 2, 4, STEEL[1]); a.rect(o - 2, 3, 4, 1, STEEL[0]);                    // the hammer
  orb(a, o - 7, 8, 4, GOLD); orb(a, o + 7, 8, 4, GOLD);                                  // two bells
  a.line(o - 8, 30, o - 11, 34, STEEL[2]); a.line(o + 8, 30, o + 11, 34, STEEL[2]);
  orb(a, o, 21, 12, RED); orb(a, o, 21, 9, [PAPER[0], PAPER[0], PAPER[1]]);
  for (const [dx, dy] of [[0, -8], [8, 0], [0, 8], [-8, 0]]) a.put(o + dx, 21 + dy, DARK[1]);
  a.line(o, 21, o, 15, DARK[2]); a.line(o, 21, o - 4, 23, DARK[2]); a.put(o, 21, HOT);  // seven o'clock
  a.put(o - 9, 13, WHITE); a.put(o - 8, 12, WHITE);
  a.outline(INK); floor(a, 36, 6, 29);
  if (ring) { const far = (at >> 1) % 2; dots(a, [[3 - far, 5], [2 - far, 8], [32 + far, 5], [33 + far, 8], [6, 2], [29, 2]], SUN); }
  return a.px;
}

function wallclock(t) {
  const a = new Art(36, 36), f = Math.floor(t * ART_FPS), tick = Math.floor(f / 6) % 12;
  orb(a, 17, 17, 14, BROWN); orb(a, 17, 17, 11, [PAPER[0], PAPER[0], PAPER[1]]);
  for (let k = 0; k < 12; k++) { const x = Math.round(17 + Math.sin(k * Math.PI / 6) * 9), y = Math.round(17 - Math.cos(k * Math.PI / 6) * 9); a.put(x, y, k % 3 ? PAPER[2] : DARK[2]); }
  a.line(17, 17, 22, 13, DARK[2]); a.line(17, 17, 17, 10, DARK[1]);                       // ten past two-ish
  // the second hand ticks round
  a.line(17, 17, Math.round(17 + Math.sin(tick * Math.PI / 6) * 8), Math.round(17 - Math.cos(tick * Math.PI / 6) * 8), HOT); a.put(17, 17, INK);
  a.put(7, 8, HLT); a.put(8, 7, HLT); a.put(9, 6, HLT);
  a.outline(INK);
  for (let x = 12; x <= 26; x++) if (!a.has(x, 33)) a.put(x, 33, GROUND);
  return a.px;
}

function calendar(t) {
  const a = new Art(34, 40), f = Math.floor(t * ART_FPS), at = f % 72, half = at >= 36 ? 1 : 0, ph = at % 36, flip = ph < 26 ? 0 : ph < 29 ? 1 : ph < 32 ? 2 : 3;
  box3(a, 5, 6, 24, 28, PAPER, 2, 2);
  a.rect(5, 6, 24, 7, RED[1]); a.rect(5, 6, 24, 1, RED[0]); a.rect(27, 7, 2, 6, RED[2]);
  for (const x of [10, 22]) { a.rect(x, 3, 2, 6, STEEL[1]); a.put(x, 3, STEEL[0]); a.rect(x, 9, 2, 1, INK); }
  a.rect(13, 9, 8, 1, RED[0]);
  // the days: one is circled, and the page turns to the next
  const page = (h, day) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const y = 16 + r * 4; if (y < 15 + h) { const n = r * 6 + c; a.rect(8 + c * 3, y, 2, 2, n === day ? HOT : c === 5 ? hex('#ff9fb0') : PAPER[2]); } } };
  const DAYS = [8, 15];
  page(18, DAYS[flip ? 1 - half : half]);
  if (flip) { const h = [0, 12, 7, 2][flip]; a.rect(5, 13, 22, h + 1, PAPER[0]); page(h, DAYS[half]); a.rect(5, 13 + h, 22, 2, PAPER[2]); a.rect(5, 15 + h, 22, 1, PAPER[1]); }
  a.outline(INK); floor(a, 35, 3, 30);
  return a.px;
}

function backpack(t) {
  const a = new Art(36, 42), f = Math.floor(t * ART_FPS), sw = [0, 1, 0, -1][(f >> 2) % 4];
  for (let x = 13; x <= 21; x++) a.put(x, x < 15 || x > 19 ? 4 : 3, DARK[1]); a.rect(13, 5, 2, 3, DARK[1]); a.rect(20, 5, 2, 3, DARK[2]);   // the grab loop
  a.rect(5, 16, 2, 14, ORANGE[2]); a.rect(29, 16, 2, 14, ORANGE[2]);                       // the straps show at the sides
  box3(a, 7, 7, 22, 29, ORANGE, 3, 2); cut(a, [7, 7], [8, 7], [7, 8], [9, 7], [7, 9], [28, 7], [27, 7], [28, 8], [26, 7], [28, 9], [7, 35], [28, 35]);
  a.rect(9, 15, 17, 1, ORANGE[2]); for (let x = 10; x < 25; x += 2) a.put(x, 15, STEEL[1]);   // the zip
  box3(a, 10, 21, 14, 11, T('#ffd8a8', '#ffc078', '#f08a2e'), 2, 1); a.rect(10, 24, 14, 1, ORANGE[2]);
  a.rect(12, 26, 4, 3, BLUE[1]); a.put(12, 26, BLUE[0]);                                    // a sewn-on patch
  a.rect(10, 10, 1, 4, HLT);
  // a star charm swings from the zip
  a.put(25, 16, STEEL[1]); a.put(25 + (sw > 0 ? 1 : sw < 0 ? -1 : 0), 17, STEEL[1]); star(a, 25 + sw, 19, HLT, SUN);
  a.outline(INK); floor(a, 37, 5, 31);
  return a.px;
}

function chair(t) {
  const a = new Art(36, 48), f = Math.floor(t * ART_FPS), d = [0, 0, 0, 0, 1, 2, 3, 3, 3, 3, 2, 1][(f >> 1) % 12];
  // the seat sinks and rises on its gas lift
  box3(a, 9, 3 + d, 18, 17, PURPLE, 3, 2); cut(a, [9, 3 + d], [10, 3 + d], [9, 4 + d], [26, 3 + d], [25, 3 + d], [26, 4 + d], [9, 19 + d], [26, 19 + d]);
  a.rect(12, 6 + d, 1, 9, PURPLE[0]); a.rect(13, 16 + d, 9, 1, PURPLE[2]);
  a.rect(16, 20 + d, 4, 3, DARK[1]);
  a.rect(5, 18 + d, 2, 6, DARK[1]); a.rect(4, 17 + d, 5, 2, DARK[0]); a.rect(29, 18 + d, 2, 6, DARK[2]); a.rect(27, 17 + d, 5, 2, DARK[1]);
  box3(a, 6, 23 + d, 24, 5, PURPLE, 3, 2); cut(a, [6, 23 + d], [29, 23 + d], [6, 27 + d], [29, 27 + d]);
  a.rect(16, 28 + d, 4, 3, DARK[1]); a.rect(17, 31, 2, 7, STEEL[1]); a.rect(18, 31, 1, 7, STEEL[2]);
  a.rect(16, 28 + d, 4, 10 - d > 6 ? 3 : 3, DARK[1]);
  a.rect(6, 38, 24, 2, DARK[1]); a.rect(6, 38, 24, 1, DARK[0]); a.rect(16, 36, 4, 2, DARK[1]);
  for (const x of [6, 17, 28]) { a.rect(x - 1, 40, 3, 3, DARK[2]); a.put(x - 1, 40, DARK[0]); }
  a.outline(INK); floor(a, 44, 2, 33);
  return a.px;
}

function trash(t) {
  const a = new Art(34, 42), f = Math.floor(t * ART_FPS), at = (f >> 1) % 16;
  const ball = (x, y) => { orb(a, x, y, 3, PAPER); a.put(x + 1, y - 1, PAPER[2]); a.put(x - 1, y + 1, PAPER[2]); };
  ball(12, 13); ball(19, 11); if (at >= 6) ball(16, 8 + (at === 6 ? -1 : 0));
  // a ball of paper arcs in from the right
  if (at < 6) ball([29, 27, 25, 22, 19, 17][at], [12, 7, 4, 3, 4, 6][at]);
  for (let j = 0; j < 20; j++) { const ins = Math.floor(j / 7); a.rect(7 + ins, 17 + j, 20 - ins * 2, 1, STEEL[1]); a.rect(24 - ins, 17 + j, 3, 1, STEEL[2]); a.put(7 + ins, 17 + j, STEEL[0]); }
  for (const x of [11, 14, 17, 20]) a.rect(x, 19, 1, 16, STEEL[2]);
  a.rect(9, 27, 16, 1, STEEL[2]);
  box3(a, 6, 14, 22, 3, STEEL, 3, 1);
  ball(28, 35);
  a.outline(INK); floor(a, 38, 5, 31);
  return a.px;
}

function trophy(t) {
  const a = new Art(36, 44), f = Math.floor(t * ART_FPS), at = f % 36;
  const HW = [8, 8, 8, 8, 7, 7, 7, 6, 6, 5, 4, 3, 2];
  for (const [x0, sx] of [[7, -1], [28, 1]]) { a.rect(sx < 0 ? 4 : 28, 7, 4, 2, GOLD[sx < 0 ? 1 : 2]); a.rect(sx < 0 ? 4 : 30, 9, 2, 5, GOLD[sx < 0 ? 1 : 2]); a.rect(sx < 0 ? 5 : 27, 14, 4, 2, GOLD[2]); a.put(sx < 0 ? 4 : 28, 7, GOLD[0]); }
  HW.forEach((w, j) => { a.rect(18 - w, 5 + j, w * 2, 1, GOLD[1]); a.rect(18 - w, 5 + j, Math.min(3, w), 1, GOLD[0]); a.rect(18 + w - Math.min(4, w), 5 + j, Math.min(4, w), 1, GOLD[2]); });
  a.rect(9, 4, 18, 2, GOLD[1]); a.rect(9, 4, 18, 1, GOLD[0]); a.rect(24, 5, 3, 1, GOLD[2]);
  star(a, 18, 11, HLT, GOLD[0]);
  a.rect(16, 18, 4, 6, GOLD[1]); a.rect(19, 18, 1, 6, GOLD[2]); a.rect(16, 18, 1, 6, GOLD[0]);
  box3(a, 12, 24, 12, 3, GOLD, 3, 1);
  box3(a, 8, 27, 20, 8, BROWN, 3, 2); a.rect(13, 29, 10, 3, GOLD[1]); a.rect(13, 29, 10, 1, GOLD[0]); a.rect(15, 30, 6, 1, GOLD[2]);
  // a glint runs down the cup, then a star on the rim
  if (at < 8) for (let j = 0; j < 12; j++) { const x = 11 + at * 2 - (j >> 1); if (Math.abs(x - 18) < HW[j] - 1) a.put(x, 6 + j, HLT); }
  a.outline(INK); floor(a, 36, 5, 31);
  if (at >= 8 && at < 14) star(a, 27, 3, HLT, GOLD[0]);
  return a.px;
}

// ---------- food and drink ----------

const BUN = T('#f6c87a', '#d8923c', '#8f5a22'), CHEESE = T('#fff2a0', '#ffc83a', '#d88a1a');

function pizza(t) {
  const a = new Art(36, 42), f = Math.floor(t * ART_FPS), st = (f >> 2) % 8, drip = [0, 1, 2, 3, 4, 4, 0, 0][st];
  for (let j = 0; j < 24; j++) { const w = 13 - Math.floor(j * 13 / 24), x0 = 18 - w; a.rect(x0, 10 + j, w * 2, 1, CHEESE[1]); a.rect(x0, 10 + j, Math.min(2, w), 1, CHEESE[0]); a.rect(18 + w - Math.min(3, w), 10 + j, Math.min(3, w), 1, CHEESE[2]); }
  box3(a, 3, 5, 30, 6, BUN, 3, 2); cut(a, [3, 5], [32, 5], [3, 10], [32, 10], [4, 10], [31, 10]);
  a.rect(7, 7, 6, 1, HLT);
  for (const [x, y] of [[12, 15], [21, 17], [16, 24]]) { orb(a, x, y, 2, RED); }
  dots(a, [[17, 13], [18, 13], [10, 19], [24, 13], [25, 13], [19, 29], [14, 20], [22, 22]], GREEN[1]);
  // a string of cheese stretches from the tip and lets go
  if (drip) { a.rect(18, 34, 1, drip, CHEESE[1]); a.put(18, 33 + drip, CHEESE[0]); }
  if (st === 6) a.rect(18, 38, 1, 2, CHEESE[1]);
  a.outline(INK); floor(a, 39, 9, 27);
  return a.px;
}

function burger(t) {
  const a = new Art(40, 36), f = Math.floor(t * ART_FPS), up = [0, 0, 0, 1, 3, 4, 3, 1][(f >> 1) % 8];
  // the top bun hops and lands
  ell(a, 20, 14 - up, 15, 9, BUN, (x, y) => y <= 14 - up); a.rect(5, 15 - up, 31, 1, BUN[2]);
  dots(a, [[13, 8 - up], [18, 7 - up], [24, 8 - up], [21, 10 - up], [15, 11 - up], [27, 11 - up]], HLT);
  for (let x = 4; x <= 36; x++) { a.put(x, 16, GREEN[0]); a.put(x, 17, x % 4 < 2 ? GREEN[1] : GREEN[2]); if (x % 4 === 1) a.put(x, 18, GREEN[1]); }
  a.rect(5, 18, 31, 2, CHEESE[1]); a.rect(5, 18, 31, 1, CHEESE[0]); for (let k = 0; k < 4; k++) a.rect(11 + k, 20 + k, 7 - k * 2, 1, CHEESE[1]);
  box3(a, 5, 20, 31, 5, T('#a86a3a', '#6e3a1e', '#43200f'), 3, 1); cut(a, [5, 20], [35, 20], [5, 24], [35, 24]);
  for (let k = 0; k < 4; k++) a.rect(11 + k, 20 + k, 7 - k * 2, 1, CHEESE[k ? 1 : 0]);
  a.rect(6, 25, 29, 1, RED[1]);
  box3(a, 5, 26, 31, 5, BUN, 3, 2); cut(a, [5, 30], [35, 30], [6, 30], [34, 30], [5, 29], [35, 29]);
  a.outline(INK); floor(a, 32, 4, 36);
  return a.px;
}

function ramen(t) {
  const a = new Art(42, 40), f = Math.floor(t * ART_FPS), B = T('#ff8a9a', '#d8405a', '#8f2238');
  // chopsticks rest in the bowl
  a.line(24, 16, 35, 5, BROWN[0]); a.line(25, 16, 36, 5, BROWN[2]); a.line(27, 17, 38, 8, BROWN[0]); a.line(28, 17, 39, 8, BROWN[2]);
  for (let j = 0; j < 14; j++) { const w = Math.round(17 * Math.sqrt(1 - (j / 14.5) ** 2)), x0 = 20 - w; a.rect(x0, 17 + j, w * 2, 1, B[1]); a.rect(x0, 17 + j, Math.min(3, w), 1, B[0]); a.rect(20 + w - Math.min(5, w), 17 + j, Math.min(5, w), 1, B[2]); }
  a.rect(5, 22, 30, 2, PAPER[0]); a.rect(31, 22, 4, 2, PAPER[2]);
  ell(a, 20, 16, 17, 4, [PAPER[0], PAPER[1], PAPER[2]]); ell(a, 20, 16, 15, 3, [ORANGE[0], ORANGE[1], ORANGE[1]]);
  for (const [x, y, w] of [[8, 15, 6], [10, 17, 8], [15, 14, 5], [20, 18, 6]]) { a.rect(x, y, w, 1, CHEESE[0]); a.put(x + w, y + 1, CHEESE[0]); }   // noodles
  a.rect(24, 14, 5, 4, WHITE); a.rect(25, 15, 3, 2, SUN); a.put(24, 14, ORANGE[1]); a.put(28, 17, ORANGE[1]);   // half an egg
  a.rect(16, 15, 3, 3, WHITE); a.put(17, 16, HOT);                                       // a slice of fish cake
  dots(a, [[12, 14], [21, 15], [13, 18], [30, 16]], GREEN[1]);
  box3(a, 13, 31, 14, 2, B, 3, 1);
  a.outline(INK); floor(a, 34, 6, 34);
  steam(a, f, [10, 15, 20], 10);
  return a.px;
}

function soda(t) {
  const a = new Art(28, 42), f = Math.floor(t * ART_FPS), ph = (f >> 1) % 4, drop = (f >> 2) % 6;
  box3(a, 8, 4, 12, 2, STEEL, 2, 0); a.rect(12, 3, 4, 1, STEEL[1]); a.rect(13, 4, 3, 1, DARK[1]);
  box3(a, 6, 6, 16, 28, RED, 3, 0); cut(a, [6, 6], [21, 6]);
  a.rect(8, 8, 1, 22, HLT);
  // one wave of white round the middle
  for (let x = 6; x < 22; x++) { const y = 18 + [0, 1, 2, 2, 1, 0, -1, -1][x % 8]; a.rect(x, y, 1, 3, x > 18 ? PAPER[2] : WHITE); }
  box3(a, 7, 34, 14, 2, STEEL, 2, 1);
  a.put(17, 10 + drop * 3, SKY); a.put(17, 11 + drop * 3, WHITE);                        // a bead of water runs down
  a.outline(INK); floor(a, 37, 4, 24);
  // fizz pops above the opening
  dots(a, [[[13, 1]], [[12, 0], [15, 1]], [[11, 1], [16, 0]], [[14, 0]]][ph], WHITE);
  return a.px;
}

function energy(t) {
  const a = new Art(26, 46), f = Math.floor(t * ART_FPS), st = (f >> 1) % 6, hot = st < 2, N = hot ? T('#ffffff', '#d8ff6a', '#8ad81a') : T('#d8ff6a', '#8ad81a', '#4a8a10');
  box3(a, 9, 3, 8, 2, STEEL, 2, 0);
  box3(a, 7, 5, 12, 33, DARK, 2, 0); cut(a, [7, 5], [18, 5]);
  a.rect(7, 5, 12, 3, N[2]); a.rect(7, 35, 12, 3, N[2]); a.rect(17, 35, 2, 3, hex('#2f5a0a'));
  a.rect(9, 10, 1, 22, DARK[0]);
  // a bolt down the front that pulses
  for (const [x, y, w] of [[14, 11, 3], [13, 13, 3], [12, 15, 3], [11, 17, 3], [11, 19, 6], [13, 21, 4], [13, 23, 3], [12, 25, 3], [11, 27, 3], [10, 29, 2]]) { a.rect(x, y, w, 2, N[1]); a.put(x, y, N[0]); }
  box3(a, 8, 38, 10, 2, STEEL, 2, 1);
  a.outline(INK); floor(a, 41, 5, 21);
  if (hot) dots(a, st ? [[3, 14], [22, 20], [4, 27], [21, 9]] : [[4, 12], [21, 22], [3, 25], [22, 11]], N[1]);
  return a.px;
}

function doughnut(t) {
  const a = new Art(38, 32), f = Math.floor(t * ART_FPS), st = (f >> 2) % 5, PINK = T('#ffc0dc', '#ff7ab6', '#c04080');
  ell(a, 19, 15, 15, 10, BUN); ell(a, 19, 13, 14, 8, PINK);
  for (const [x, w] of [[6, 3], [12, 4], [19, 3], [25, 4], [30, 2]]) a.rect(x, 20 + (x % 3 === 0 ? 1 : 0), w, 2, PINK[1]);   // icing runs down in scallops
  for (let y = 11; y <= 15; y++) for (let x = 14; x <= 24; x++) if (((x - 19) / 5.4) ** 2 + ((y - 13) / 2.4) ** 2 <= 1) cut(a, [x, y]);
  a.rect(15, 15, 9, 1, BUN[2]); a.rect(16, 16, 7, 1, BUN[2]);
  // sprinkles, lighting up in turn
  const SP = [[9, 9, 1, 0, '#7ad7ff'], [14, 7, 0, 1, '#ffd23f'], [21, 6, 1, 0, '#9dff8a'], [27, 9, 0, 1, '#ffffff'], [29, 14, 1, 0, '#ffd23f'], [24, 18, 0, 1, '#7ad7ff'], [13, 18, 1, 0, '#9dff8a'], [8, 14, 0, 1, '#ffffff'], [18, 9, 1, 0, '#c4b5fd'], [11, 12, 0, 1, '#c4b5fd']];
  SP.forEach(([x, y, dx, dy, c], i) => { const on = i % 5 === st; a.put(x, y, on ? WHITE : hex(c)); a.put(x + dx, y + dy, on ? WHITE : hex(c)); });
  a.rect(8, 8, 3, 1, WHITE); a.put(7, 9, WHITE);
  a.outline(INK); floor(a, 27, 6, 32);
  return a.px;
}

function icecream(t) {
  const a = new Art(32, 48), f = Math.floor(t * ART_FPS), st = (f >> 2) % 8, drip = [1, 2, 3, 4, 5, 5, 1, 1][st];
  const PINK = T('#ffc0dc', '#ff7ab6', '#c04080'), MINT = T('#d8ffe8', '#8ae8c0', '#3aa884'), W = T('#f6c87a', '#d8923c', '#8f5a22');
  for (let j = 0; j < 20; j++) { const w = 8 - Math.floor(j * 8 / 20), x0 = 16 - w; a.rect(x0, 23 + j, w * 2 + 1, 1, W[1]); a.put(x0, 23 + j, W[0]); a.rect(16 + w - Math.min(2, w), 23 + j, Math.min(3, w + 1), 1, W[2]); }
  for (const [x, y, n] of [[10, 25, 6], [14, 25, 8], [18, 25, 6], [21, 26, 3]]) for (let k = 0; k < n; k++) if (a.has(x - k + 2, y + k * 2)) a.put(x - k + 2, y + k * 2, W[2]);   // the waffle's cross lines
  orb(a, 16, 17, 8, PINK); orb(a, 16, 8, 6, MINT);
  a.rect(8, 22, 17, 2, PINK[1]); a.rect(21, 22, 4, 2, PINK[2]); a.rect(7, 21, 2, 2, PINK[0]);
  a.put(12, 4, WHITE); a.put(11, 5, WHITE); a.put(10, 13, WHITE);
  dots(a, [[14, 15], [19, 13], [17, 19]], PINK[2]);
  // one drip runs down the cone and falls
  a.rect(11, 24, 2, drip, PINK[1]); a.put(11, 23 + drip, PINK[0]);
  if (st === 6) a.rect(11, 33, 2, 2, PINK[1]); if (st === 7) a.rect(11, 39, 1, 2, PINK[1]);
  a.outline(INK); floor(a, 44, 10, 22);
  return a.px;
}

function cookie(t) {
  const a = new Art(36, 34), f = Math.floor(t * ART_FPS), st = (f >> 3) % 5, bites = Math.min(3, st);
  const C = T('#f0c080', '#c88a44', '#8a5424'), CH = T('#8a5a3a', '#5a3018', '#341808');
  orb(a, 17, 15, 12, C);
  for (const [x, y] of [[11, 10], [18, 8], [9, 17], [15, 15], [21, 19], [14, 22], [23, 12]]) { a.rect(x, y, 3, 2, CH[1]); a.put(x, y, CH[0]); a.put(x + 2, y + 1, CH[2]); }
  a.put(8, 9, HLT); a.put(9, 8, HLT);
  // bites are taken one at a time, then a fresh cookie
  const BITE = [[27, 6, 5], [29, 14, 5], [25, 23, 5]];
  for (let b = 0; b < bites; b++) { const [bx, by, r] = BITE[b]; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 2 && bx + x >= 0 && bx + x < 36 && by + y >= 0) cut(a, [bx + x, by + y]); }
  for (let b = 0; b < bites; b++) { const [bx, by, r] = BITE[b]; for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = x * x + y * y; if (d > r * r + 2 && d <= (r + 1) * (r + 1) + 2 && a.has(bx + x, by + y)) a.put(bx + x, by + y, C[2]); } }
  a.outline(INK); floor(a, 29, 7, 27);
  if (bites) dots(a, [[31, 26], [33, 27], [29, 27]].slice(0, bites), C[1]);
  if (st === 4) star(a, 27, 5, HLT, SUN);
  return a.px;
}

function bubbletea(t) {
  const a = new Art(30, 46), f = Math.floor(t * ART_FPS), st = (f >> 2) % 4, TEA = T('#f6dcb8', '#d8a878', '#9a6a40'), PINK = T('#ffc0dc', '#ff7ab6', '#c04080');
  for (let k = 0; k < 12; k++) { a.rect(16 + Math.floor(k / 4), 12 - k, 3, 1, PINK[1]); a.put(16 + Math.floor(k / 4), 12 - k, PINK[0]); a.put(18 + Math.floor(k / 4), 12 - k, PINK[2]); }   // a fat straw
  for (let j = 0; j < 26; j++) { const ins = Math.floor(j / 9), x0 = 6 + ins, w = 18 - ins * 2, c = j < 3 ? GREY : TEA; a.rect(x0, 13 + j, w, 1, c[1]); a.rect(x0, 13 + j, 2, 1, c[0]); a.rect(x0 + w - 3, 13 + j, 3, 1, c[2]); }
  a.rect(8, 16, 14, 1, TEA[0]);
  box3(a, 5, 10, 20, 3, GREY, 3, 1); cut(a, [5, 10], [24, 10]);
  a.rect(9, 18, 1, 12, WHITE);
  // the pearls bob at the bottom, one drifting up
  const PEARL = [[10, 35], [14, 36], [18, 35], [12, 32], [16, 32], [19, 31], [9, 31]];
  PEARL.forEach(([x, y], i) => { const dy = (i + st) % 4 === 0 ? -1 : 0; a.rect(x, y + dy, 2, 2, hex('#3a1c10')); a.put(x, y + dy, hex('#8a5a3a')); });
  { const y = 28 - st * 3; a.rect(14, y, 2, 2, hex('#3a1c10')); a.put(14, y, hex('#8a5a3a')); }
  a.outline(INK); floor(a, 40, 5, 25);
  return a.px;
}

function apple(t) {
  const a = new Art(34, 38), f = Math.floor(t * ART_FPS), fl = (f >> 3) % 2, at = f % 36;
  orb(a, 13, 21, 9, RED); orb(a, 20, 21, 9, RED, (x, y) => x > 13);
  cut(a, [16, 11], [17, 11], [16, 12], [17, 12], [15, 11], [18, 11]);
  a.rect(16, 6, 2, 7, BROWN[1]); a.put(17, 5, BROWN[1]); a.rect(17, 7, 1, 6, BROWN[2]);
  // the leaf flutters
  if (fl) { a.rect(19, 6, 6, 3, GREEN[1]); a.rect(19, 6, 5, 1, GREEN[0]); a.rect(21, 8, 4, 1, GREEN[2]); cut(a, [24, 6], [19, 8]); }
  else { a.rect(19, 4, 5, 4, GREEN[1]); a.rect(19, 4, 4, 1, GREEN[0]); a.rect(21, 7, 3, 1, GREEN[2]); cut(a, [23, 4], [19, 7], [23, 7]); a.put(24, 3, GREEN[1]); }
  a.rect(8, 17, 2, 5, HLT); a.put(9, 16, HLT); a.put(10, 15, HLT);
  a.outline(INK); floor(a, 33, 7, 26);
  if (at < 6) star(a, 27, 12, HLT, RED[0]);
  return a.px;
}

export const PIECES = [
  { id: 'oa-laptop', name: 'Laptop', kind: 'objects', w: 44, h: 34, draw: laptop },
  { id: 'oa-monitor', name: 'Flat monitor', kind: 'objects', w: 44, h: 38, draw: monitor },
  { id: 'oa-keyboard', name: 'Mechanical keyboard', kind: 'objects', w: 48, h: 26, draw: keyboard },
  { id: 'oa-mouse', name: 'Computer mouse', kind: 'objects', w: 30, h: 38, draw: mouse, at: 1.6 },
  { id: 'oa-headphones', name: 'Headphones', kind: 'objects', w: 38, h: 38, draw: headphones },
  { id: 'oa-microphone', name: 'Microphone', kind: 'objects', w: 30, h: 46, draw: microphone },
  { id: 'oa-webcam', name: 'Webcam', kind: 'objects', w: 36, h: 34, draw: webcam },
  { id: 'oa-smartphone', name: 'Smartphone', kind: 'objects', w: 28, h: 44, draw: smartphone, at: 2.2 },
  { id: 'oa-tablet', name: 'Tablet and stylus', kind: 'objects', w: 46, h: 38, draw: tablet, at: 4.2 },
  { id: 'oa-cartridge', name: 'Game cartridge', kind: 'objects', w: 32, h: 38, draw: cartridge },
  { id: 'oa-joystick', name: 'Joystick', kind: 'objects', w: 36, h: 40, draw: joystick },
  { id: 'oa-vr-headset', name: 'VR headset', kind: 'objects', w: 46, h: 38, draw: vr },
  { id: 'oa-usb-stick', name: 'USB stick', kind: 'objects', w: 40, h: 24, draw: usb },
  { id: 'oa-hard-drive', name: 'Hard drive', kind: 'objects', w: 40, h: 38, draw: harddrive },
  { id: 'oa-server-rack', name: 'Server rack', kind: 'objects', w: 32, h: 48, draw: server },
  { id: 'oa-wifi-router', name: 'Wifi router', kind: 'objects', w: 40, h: 38, draw: router, at: 0.8 },
  { id: 'oa-desk-lamp', name: 'Desk lamp', kind: 'objects', w: 40, h: 42, draw: lamp, at: 2 },
  { id: 'oa-speaker', name: 'Speaker', kind: 'objects', w: 32, h: 44, draw: speaker },
  { id: 'oa-camera-tripod', name: 'Camera on tripod', kind: 'objects', w: 40, h: 48, draw: camera },
  { id: 'oa-robot-vacuum', name: 'Robot vacuum', kind: 'objects', w: 46, h: 30, draw: vacuum },
  { id: 'oa-battery', name: 'Battery', kind: 'objects', w: 26, h: 42, draw: battery, at: 1.4 },
  { id: 'oa-cd', name: 'CD', kind: 'objects', w: 34, h: 36, draw: cd },
  { id: 'oa-notebook', name: 'Notebook and pencil', kind: 'objects', w: 42, h: 38, draw: notebook, at: 1.6 },
  { id: 'oa-books', name: 'Stack of books', kind: 'objects', w: 40, h: 38, draw: books, at: 1.4 },
  { id: 'oa-sticky-notes', name: 'Sticky notes', kind: 'objects', w: 38, h: 40, draw: sticky },
  { id: 'oa-desk-plant', name: 'Desk plant', kind: 'objects', w: 34, h: 44, draw: plant },
  { id: 'oa-alarm-clock', name: 'Alarm clock', kind: 'objects', w: 36, h: 40, draw: alarm },
  { id: 'oa-wall-clock', name: 'Wall clock', kind: 'objects', w: 36, h: 36, draw: wallclock },
  { id: 'oa-calendar', name: 'Calendar', kind: 'objects', w: 34, h: 40, draw: calendar },
  { id: 'oa-backpack', name: 'Backpack', kind: 'objects', w: 36, h: 42, draw: backpack },
  { id: 'oa-office-chair', name: 'Office chair', kind: 'objects', w: 36, h: 48, draw: chair },
  { id: 'oa-trash-bin', name: 'Trash bin', kind: 'objects', w: 34, h: 42, draw: trash },
  { id: 'oa-trophy', name: 'Trophy', kind: 'objects', w: 36, h: 44, draw: trophy },
  { id: 'oa-pizza-slice', name: 'Pizza slice', kind: 'objects', w: 36, h: 42, draw: pizza },
  { id: 'oa-burger', name: 'Burger', kind: 'objects', w: 40, h: 36, draw: burger },
  { id: 'oa-ramen', name: 'Ramen bowl', kind: 'objects', w: 42, h: 40, draw: ramen },
  { id: 'oa-soda-can', name: 'Soda can', kind: 'objects', w: 28, h: 42, draw: soda },
  { id: 'oa-energy-drink', name: 'Energy drink', kind: 'objects', w: 26, h: 46, draw: energy },
  { id: 'oa-doughnut', name: 'Doughnut', kind: 'objects', w: 38, h: 32, draw: doughnut },
  { id: 'oa-ice-cream', name: 'Ice cream cone', kind: 'objects', w: 32, h: 48, draw: icecream },
  { id: 'oa-cookie', name: 'Cookie', kind: 'objects', w: 36, h: 34, draw: cookie },
  { id: 'oa-bubble-tea', name: 'Bubble tea', kind: 'objects', w: 30, h: 46, draw: bubbletea },
  { id: 'oa-apple', name: 'Apple', kind: 'objects', w: 34, h: 38, draw: apple },
];
