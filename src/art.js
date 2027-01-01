// Detailed illustrations for Pixel Illustration, drawn by code with the painter in art-kit.js.
// Each piece: { id, name, kind, w, h, draw(t) } where draw returns RGBA for `t` seconds in, and
// loops. Objects and creatures have a see-through background; rooms fill their frame.
// Motion is stepped at ART_FPS, like everything else in the app.

import { PIECES as OBJECTS_A } from './art-objects-a.js';
import { PIECES as OBJECTS_B } from './art-objects-b.js';
import { PIECES as CREATURES } from './art-creatures.js';
import { PIECES as EFFECTS } from './art-effects.js';
import { PIECES as ROOMS } from './art-rooms-a.js';
import { PIECES as WORLDS } from './art-rooms-b.js';
import { Art, ramp, hex, clamp, mix, hash, dith, LIGHT, ART_FPS, INK, GROUND, cut, floor, T, box3, orb, star, HLT, GOLD, STEEL, BROWN } from './art-kit.js';
export { ART_FPS };

// smooth noise from the hash, for flames and steam
const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, s = (k) => k * k * (3 - 2 * k); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v); };

// ---------- creatures ----------

function slime(t) {
  const a = new Art(48, 40), G = ramp('#0b3b33', '#117050', '#1fa862', '#52d67a', '#a4f59a', '#e9ffd8');
  const f = Math.floor(t * ART_FPS), ph = (f % 16) / 16;
  // squat, spring up and stretch, land and spread, settle
  let lift = 0, sq = 0;
  if (ph < 0.19) sq = Math.sin((ph / 0.19) * Math.PI) * 0.22;
  else if (ph < 0.69) { const k = (ph - 0.19) / 0.5; lift = Math.sin(k * Math.PI) * 13; sq = -0.2 * Math.sin(k * Math.PI); }
  else if (ph < 0.88) sq = Math.sin(((ph - 0.69) / 0.19) * Math.PI) * 0.3;
  const rx = 15 * (1 + sq), ry = 13 * (1 - sq), base = 35, cy = Math.round(base - lift - ry * 0.72);
  for (let y = Math.floor(cy - ry); y <= base - lift; y++) for (let x = Math.floor(24 - rx); x <= 24 + rx; x++) {
    const nx = (x - 24) / rx, ny = (y - cy) / (y < cy ? ry : ry * 0.72), d = nx * nx + ny * ny;
    if (d > 0.965) continue;
    const nz = Math.sqrt(1 - d), lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
    // jelly: light comes through, so the far lower edge glows a little too
    a.tone(x, y, G, clamp(0.42 + lit * 0.5 + (nx > 0.35 && ny > 0.2 ? 0.16 : 0) - (ny > 0.75 ? 0.12 : 0)));
  }
  // the shine, a smaller glint under it, and two bubbles inside
  const hx = Math.round(24 - rx * 0.45), hy = Math.round(cy - ry * 0.5);
  a.rect(hx - 1, hy, 4, 2, G[5]); a.rect(hx, hy - 1, 2, 4, G[5]); a.put(hx + 4, hy + 4, G[4]);
  a.put(Math.round(24 + rx * 0.4), Math.round(cy - ry * 0.1), G[4]); a.put(Math.round(24 + rx * 0.2), Math.round(cy + ry * 0.35), G[3]);
  // face: eyes that blink, a small mouth that opens in the air
  const ey = Math.round(cy + ry * 0.05), blink = f % 52 < 2;
  for (const ex of [18, 28]) { if (blink) a.rect(ex, ey + 2, 3, 1, G[0]); else { a.rect(ex, ey, 3, 4, INK); a.put(ex, ey, G[5]); } }
  if (lift > 4) a.rect(23, ey + 5, 3, 2, G[0]); else a.rect(22, ey + 5, 5, 1, G[0]);
  a.outline(INK);
  a.shadow(24, 36, 15 - lift * 0.45, 3 - lift * 0.08, GROUND, 0.75);
  return a.px;
}

// ---------- objects ----------

function chestRich(t) {
  const a = new Art(64, 56), f = Math.floor(t * ART_FPS), at = f % 66;
  const W = ramp('#2a160f', '#472716', '#6b3d1f', '#8f5729', '#b47638', '#d79a55'), M = ramp('#4a2c08', '#8a5a10', '#c8901a', '#f2c33a', '#ffe684', '#fffbd6');
  const open = at < 30 ? 0 : at < 33 ? 0.5 : at < 54 ? 1 : at < 57 ? 0.5 : 0;
  const wood = (x, y, base) => base + (hash(Math.floor(x / 7)) - 0.5) * 0.12 - (x % 7 === 0 ? 0.3 : 0) - (hash(x, Math.floor(y / 3)) > 0.88 ? 0.1 : 0);
  const glint = (x, y) => { const s = (f * 3) % 150 - 20 - (x + y); return s >= 0 && s < 3; };
  const metal = (x, y, w, h) => a.fill(x, y, w, h, M, (u, v, X, Y) => (glint(X, Y) ? 1 : 0.68 - v * 0.42 - (u > 0.7 ? 0.14 : 0) + (u < 0.25 && w > 2 ? 0.16 : 0)));
  // light pouring out when it is open
  if (open) for (let y = 0; y < 30; y++) for (let x = 6; x < 58; x++) {
    const spread = 1 - Math.abs(x - 32) / (12 + (30 - y) * 0.55), ray = 0.75 + 0.25 * Math.sin(x * 0.9 + Math.floor(f / 2));
    if (spread > 0 && spread * ray * open * (0.25 + y / 42) > dith(x, y) + 0.12) a.put(x, y, M[y > 18 ? 4 : 3]);
  }
  const lidTop = (x) => Math.round(4 * ((x - 31.5) / 22) ** 4);
  if (open === 1) {
    // the lid thrown back: we see its dark inside face
    for (let x = 11; x <= 52; x++) for (let y = 6 + lidTop(x); y <= 23; y++) a.tone(x, y, W, wood(x, y, 0.3 - (y - 6) / 60));
    metal(11, 6, 42, 2); for (const bx of [15, 46]) metal(bx, 8, 3, 16);
  }
  // the box
  a.fill(10, 30, 44, 20, W, (u, v, x, y) => wood(x, y, 0.66 - v * 0.3 - (u > 0.86 ? 0.16 : 0)));
  metal(10, 30, 44, 3); metal(10, 47, 44, 3);
  for (const bx of [14, 47]) metal(bx, 30, 4, 20);
  for (const [rx, ry] of [[15, 35], [15, 44], [48, 35], [48, 44]]) { a.put(rx, ry, M[5]); a.put(rx + 1, ry + 1, M[0]); }
  if (open) {
    // the dark mouth of the box, and the gold heaped inside
    a.rect(12, 24, 40, 6, hex('#140a08'));
    for (let x = 13; x <= 50; x++) { const top = 28 - Math.round(5 * Math.sin(((x - 13) / 37) * Math.PI) * open + hash(x, 3) * 1.5); for (let y = top; y < 30; y++) a.tone(x, y, M, 0.5 + hash(x, y) * 0.35 + (y === top ? 0.2 : 0)); }
    if (open === 1) {
      for (const [cx, cy] of [[20, 26], [28, 24], [37, 25], [44, 27]]) { a.rect(cx, cy, 4, 2, M[4]); a.rect(cx, cy, 4, 1, M[5]); a.rect(cx, cy + 2, 4, 1, M[1]); }
      a.rect(32, 21, 3, 3, hex('#ff5d7a')); a.put(32, 21, hex('#ffd0da')); a.put(34, 23, hex('#a81e44'));   // a ruby on top
      // sparkles that come and go above the gold
      for (let i = 0; i < 7; i++) { const life = (f + i * 5) % 14, sx = 12 + Math.floor(hash(i, Math.floor((f + i * 5) / 14)) * 40), sy = 4 + Math.floor(hash(i + 9, Math.floor((f + i * 5) / 14)) * 18); if (life < 6) { a.put(sx, sy, M[5]); if (life > 1 && life < 5) { a.put(sx - 1, sy, M[4]); a.put(sx + 1, sy, M[4]); a.put(sx, sy - 1, M[4]); a.put(sx, sy + 1, M[4]); } } }
    }
  }
  if (open < 1) {
    // the lid, closed or half lifted, its arched top catching the light
    const up = open ? 6 : 0, tall = open ? 9 : 12, y0 = 18 - up;
    for (let x = 10; x <= 53; x++) for (let y = y0 + lidTop(x); y < y0 + tall; y++) a.tone(x, y, W, wood(x, y, 0.95 - ((y - y0) / tall) * 0.5 - (x > 48 ? 0.14 : 0)));
    for (const bx of [14, 47]) metal(bx, y0 + 1, 4, tall - 1);
    metal(10, y0 + tall - 2, 44, 2);
    if (!open) a.rect(10, 29, 44, 1, hex('#1a0e0a'));
  }
  // the lock
  const ly = open === 1 ? 31 : 27 - (open ? 3 : 0);
  metal(29, ly, 6, 8); a.rect(31, ly + 3, 2, 2, INK); a.rect(31, ly + 5, 1, 2, INK);
  a.outline(INK);
  a.shadow(32, 51, 25, 3.5, GROUND, 0.8);
  return a.px;
}

function computerRich(t) {
  const a = new Art(64, 64), f = Math.floor(t * ART_FPS);
  const C = ramp('#3d352c', '#6b604f', '#988b72', '#c0b292', '#e0d4b4', '#f8f0d6'), S = ramp('#03110a', '#072616', '#0d4726', '#18803f', '#4fe884', '#d8ffe2');
  // the monitor: a rounded box, lighter on top, darker down its right side
  a.fill(10, 5, 44, 36, C, (u, v) => 0.82 - v * 0.3 - (u > 0.88 ? 0.22 : 0) + (v < 0.06 ? 0.14 : 0));
  for (const [x, y] of [[10, 5], [53, 5], [10, 40], [53, 40]]) a.px.fill(0, (y * 64 + x) * 4, (y * 64 + x) * 4 + 4);
  a.fill(14, 9, 36, 27, C, (u, v) => 0.2 + v * 0.16 + u * 0.08);   // the bezel dips inward
  // the screen: darker toward its corners, like curved glass
  a.fill(16, 11, 32, 23, S, (u, v) => 0.2 - ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 0.5);
  // text typing itself in, a row at a time, then the screen clears and it starts again
  const ROWS = 6, typed = (f * 2) % 150;
  let count = 0;
  for (let r = 0; r < ROWS; r++) {
    let x = 18 + (hash(r, 5) > 0.6 ? 3 : 0);
    const words = 2 + Math.floor(hash(r, 1) * 3);
    for (let wd = 0; wd < words; wd++) {
      const len = 2 + Math.floor(hash(r, wd + 2) * 5);
      for (let k = 0; k < len && x < 45; k++, x++) { if (count++ < typed) a.put(x, 13 + r * 3, k === 0 && wd === 0 ? S[5] : S[4]); }
      x += 1;
    }
    if (count >= typed && count - typed < 14 && f % 8 < 5) { a.rect(Math.min(x - 1, 45), 12 + r * 3, 1, 2, S[5]); break; }
  }
  // a band of light rolling down the tube, and the shine on the glass
  const roll = 11 + (f % 34);
  if (roll < 34) for (let x = 16; x < 48; x++) a.put(x, roll, S[3], 0.35);
  a.line(18, 17, 23, 12, S[5], 0.3); a.line(18, 19, 25, 12, S[5], 0.16);
  // badge, knob and power light under the screen
  a.rect(16, 37, 8, 2, C[1]); a.rect(44, 37, 2, 2, C[1]); a.put(44, 37, C[5]);
  a.rect(49, 37, 2, 2, f % 24 < 20 ? hex('#6bff8f') : hex('#1c6b34'));
  // neck, then the base unit with its disk slot, vents and a busy light
  a.fill(24, 41, 16, 3, C, (u, v) => 0.3 + v * 0.1);
  a.fill(6, 44, 52, 10, C, (u, v) => 0.78 - v * 0.34 - (u > 0.92 ? 0.2 : 0) + (v < 0.12 ? 0.14 : 0));
  a.rect(32, 47, 20, 2, C[0]); a.rect(32, 49, 20, 1, C[5]); a.rect(46, 50, 4, 2, C[2]);
  for (let i = 0; i < 4; i++) a.rect(10 + i * 4, 47, 2, 5, C[1]);
  a.rect(27, 48, 2, 2, hash(Math.floor(f / 2), 7) > 0.55 ? hex('#ff6a4a') : hex('#6a2014'));
  // keyboard: a wedge seen from the front, keys in rows
  a.fill(8, 56, 48, 5, C, (u, v) => 0.86 - v * 0.4);
  for (let r = 0; r < 2; r++) for (let x = 10 + r; x < 54; x += 3) a.rect(x, 57 + r * 2, 2, 1, C[r ? 1 : 2]);
  a.outline(INK);
  a.shadow(32, 61, 28, 2.5, GROUND, 0.8);
  return a.px;
}

function campfire(t) {
  const a = new Art(48, 56), f = Math.floor(t * ART_FPS), tq = f / ART_FPS;
  const F = ramp('#5e0e08', '#b41f0c', '#ea4f14', '#ff9424', '#ffd654', '#fff8d4'), W = ramp('#1f120d', '#3a2116', '#5a3520', '#7c4c2a', '#a06a3a'), R = ramp('#1b1a26', '#33323f', '#55556a', '#7f7f96', '#b1b1c4');
  const flick = 0.85 + 0.15 * hash(f, 2);
  // firelight pooled on the ground
  for (let y = 40; y < 55; y++) for (let x = 0; x < 48; x++) { const d = ((x - 24) / 24) ** 2 + ((y - 48) / 7) ** 2; if (d < 1 && (1 - d) * 0.8 * flick > dith(x, y)) a.put(x, y, d < 0.35 ? F[2] : F[1]); }
  // stones at the back, then the crossed logs, then stones in front
  const stone = (x, y, r) => { a.ball(x, y, r, r * 0.8, R, 0.1); a.put(x + (x < 24 ? r - 1 : 1 - r), y - 1, F[3]); a.put(x + (x < 24 ? r - 1 : 1 - r), y, F[2]); };
  stone(12, 44, 4); stone(36, 44, 4);
  const log = (x0, y0, x1, y1) => {
    for (let k = -2; k <= 2; k++) { const n = 26; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n + k; a.tone(Math.round(x), Math.round(y), W, 0.75 - (k + 2) * 0.16 + (hash(i, k) > 0.8 ? -0.12 : 0) + (Math.abs(x - 24) < 7 ? 0.1 : 0)); } }
    a.rect(Math.round(x0) - 1, Math.round(y0) - 2, 2, 5, W[4]); a.put(Math.round(x0) - 1, Math.round(y0), W[1]);   // the sawn end, with its ring
  };
  log(9, 47, 35, 40); log(39, 47, 13, 40);
  // the fire: columns of flame whose height and lean are driven by moving noise
  for (let x = 10; x <= 38; x++) {
    const dx = (x - 24) / 14, tall = (1 - dx * dx) * (20 + 16 * noise(x * 0.28, tq * 5));
    for (let k = 0; k < tall; k++) {
      const up = k / Math.max(1, tall), y = 43 - k, lean = Math.round(Math.sin(tq * 9 + k * 0.35) * (k / 34) * 2.6 + (noise(k * 0.3, tq * 6) - 0.5) * (k / 34) * 5);
      a.tone(x + lean, y, F, clamp((1 - up) * (1.15 - Math.abs(dx) * 0.75) + (noise(x * 0.5, k * 0.4 - tq * 8) - 0.5) * 0.3));
    }
  }
  // tongues that break off the top, and sparks riding the heat
  for (let i = 0; i < 3; i++) { const life = (f + i * 4) % 9, x = 20 + Math.round(hash(i, Math.floor((f + i * 4) / 9)) * 8), y = 18 - life * 2; if (life < 6) { a.rect(x, y, 2, 2, F[life < 3 ? 4 : 3]); if (life < 2) a.put(x, y + 2, F[3]); } }
  for (let i = 0; i < 7; i++) { const rise = (f * 1.4 + i * 7) % 40, x = 24 + Math.round(Math.sin(i * 2.1 + rise * 0.22) * (4 + rise * 0.18)), y = 36 - Math.round(rise); if (y > 0 && rise < 34) a.put(x, y, rise < 14 ? F[5] : rise < 24 ? F[4] : F[2]); }
  stone(7, 49, 4); stone(17, 51, 4.5); stone(28, 51.5, 4.5); stone(40, 49.5, 4.5);
  return a.px;
}

// ---------- the house style: small, flat, deliberate ----------
// Three tones a material and one highlight. Shading is solid bands with hard edges, never a
// computed gradient and never dither. Texture is a few marks put there on purpose. Motion is a
// handful of held frames. (chestRich and computerRich above are the earlier, smoother versions.)

function chest(t) {
  const a = new Art(40, 36), f = Math.floor(t * ART_FPS), at = f % 60;
  const Wl = hex('#c98a4b'), Wm = hex('#9a5f2e'), Wd = hex('#643a1e'), Ml = hex('#ffe27a'), Mm = hex('#e0a92e'), Md = hex('#9a6a14'), HL = hex('#fff6c8'), DARK = hex('#1a0e0a');
  const open = at < 26 ? 0 : at < 29 ? 1 : at < 54 ? 2 : at < 57 ? 1 : 0;
  const strap = (x, y, h) => { a.rect(x, y, 3, h, Mm); a.rect(x, y, 1, h, Ml); a.rect(x + 2, y, 1, h, Md); };
  // the box: lit face, shadow down the right and along the bottom, two plank lines
  a.rect(4, 19, 32, 13, Wm); a.rect(31, 19, 5, 13, Wd); a.rect(4, 30, 32, 2, Wd); a.rect(4, 20, 1, 10, Wl);
  a.rect(15, 21, 1, 9, Wd); a.rect(25, 21, 1, 9, Wd); a.rect(27, 25, 2, 1, Wd); a.rect(12, 27, 2, 1, Wl);
  if (!open) a.rect(4, 19, 32, 1, Wd);
  for (const x of [7, 30]) { strap(x, 19, 13); a.rect(x, 30, 3, 2, Md); a.put(x + 1, 22, HL); a.put(x + 1, 28, Md); }
  const lid = (dy) => {
    a.rect(4, 9 + dy, 32, 10, Wm); a.rect(4, 9 + dy, 32, 3, Wl); a.rect(31, 12 + dy, 5, 7, Wd); a.rect(31, 9 + dy, 5, 3, Wm);
    a.rect(15, 12 + dy, 1, 5, Wd); a.rect(25, 12 + dy, 1, 5, Wd);
    for (const x of [7, 30]) strap(x, 9 + dy, 8);
    a.rect(4, 17 + dy, 32, 2, Mm); a.rect(4, 17 + dy, 32, 1, Ml); a.rect(31, 17 + dy, 5, 2, Md);
    cut(a, [4, 9 + dy], [5, 9 + dy], [4, 10 + dy], [35, 9 + dy], [34, 9 + dy], [35, 10 + dy]);
  };
  if (open === 0) { lid(0); if (at >= 8 && at < 12) a.rect(6 + (at - 8) * 7, 17, 2, 1, HL); }   // a glint runs along the rim
  if (open === 1) { a.rect(5, 15, 30, 4, DARK); a.rect(8, 17, 24, 1, Mm); lid(-4); }
  if (open === 2) {
    // the lid thrown back, its inside in shadow; gold heaped to the brim
    a.rect(5, 2, 30, 13, Wd); a.rect(5, 2, 30, 2, Mm); a.rect(5, 2, 30, 1, Ml); a.rect(7, 4, 3, 11, Md); a.rect(30, 4, 3, 11, Md); cut(a, [5, 2], [34, 2]);
    a.rect(5, 15, 30, 4, DARK);
    for (let x = 6; x <= 33; x++) { const top = 17 - Math.round(4 * Math.sin(((x - 6) / 27) * Math.PI)); a.rect(x, top, 1, 19 - top, Mm); a.put(x, top, Ml); }
    for (const [x, y, w] of [[10, 17, 2], [15, 15, 3], [23, 16, 2], [28, 17, 2]]) a.rect(x, y, w, 1, Md);
    for (const [x, y] of [[13, 15], [21, 14], [26, 15]]) a.put(x, y, HL);
    a.rect(18, 12, 3, 2, hex('#ff5d7a')); a.put(18, 12, hex('#ffd0da')); a.put(20, 13, hex('#a81e44'));
    const stars = [[[9, 8], [29, 6]], [[22, 6], [13, 10]], [[26, 10], [11, 5]]][(at >> 2) % 3];
    for (const [x, y] of stars) { a.put(x, y, HL); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(x + dx, y + dy, Ml); }
  }
  const ly = open ? 19 : 16;
  a.rect(18, ly, 4, 6, Mm); a.rect(18, ly, 1, 6, Ml); a.rect(21, ly, 1, 6, Md); a.rect(19, ly + 2, 2, 2, INK); a.put(19, ly + 4, INK);
  a.outline(INK);
  floor(a, 33, 2, 37);
  return a.px;
}

function computer(t) {
  const a = new Art(40, 42), f = Math.floor(t * ART_FPS);
  const Cl = hex('#efe4c8'), Cm = hex('#c4b694'), Cd = hex('#8c7f66'), Cdd = hex('#4a4234'), BG = hex('#0d2b1c'), TXT = hex('#62f08e'), DIM = hex('#1f7a46'), HL = hex('#ffffff');
  // the monitor: light on top, shadow down the right and under it
  a.rect(6, 2, 28, 23, Cm); a.rect(6, 2, 28, 2, Cl); a.rect(6, 4, 1, 19, Cl); a.rect(31, 4, 3, 21, Cd); a.rect(6, 23, 28, 2, Cd);
  cut(a, [6, 2], [33, 2], [6, 24], [33, 24]);
  // the screen sits in a dip: dark along its top and left, light along its bottom and right
  a.rect(9, 5, 21, 15, BG); a.rect(9, 5, 21, 1, Cd); a.rect(9, 5, 1, 15, Cd); a.rect(9, 19, 21, 1, Cl); a.rect(29, 5, 1, 15, Cl);
  a.rect(25, 7, 3, 1, DIM); a.put(27, 8, DIM);   // one shine on the glass
  // lines of text arrive one at a time, hold, then the screen clears
  const LINES = [[11, 9], [13, 6], [13, 10], [11, 4], [11, 7]], shown = Math.min(5, Math.floor((f % 48) / 6));
  LINES.slice(0, shown).forEach(([x, len], i) => { a.rect(x, 8 + i * 2, len, 1, TXT); if (i === 1 || i === 2) a.rect(x, 8 + i * 2, 2, 1, DIM); });
  const cur = shown ? [LINES[shown - 1][0] + LINES[shown - 1][1] + 1, 6 + shown * 2] : [11, 8];
  if (f % 8 < 4) a.rect(cur[0], cur[1], 2, 1, HL);
  a.rect(10, 21, 5, 1, Cd); a.rect(28, 21, 2, 1, f % 24 < 20 ? hex('#6bff8f') : DIM);
  a.rect(15, 25, 10, 2, Cd);
  // the base: a disk slot, three vents, a busy light
  a.rect(3, 27, 34, 7, Cm); a.rect(3, 27, 34, 1, Cl); a.rect(34, 28, 3, 6, Cd); a.rect(3, 33, 34, 1, Cd);
  a.rect(19, 30, 12, 1, Cdd); for (let i = 0; i < 3; i++) a.rect(6 + i * 3, 29, 1, 3, Cd);
  a.put(16, 30, (f >> 2) % 3 ? hex('#ff6a4a') : hex('#7a2a1c'));
  a.rect(5, 36, 30, 3, Cm); a.rect(5, 36, 30, 1, Cl); a.rect(5, 38, 30, 1, Cd);
  for (let x = 7; x < 34; x += 2) a.put(x, 37, Cd);
  a.outline(INK);
  floor(a, 40, 3, 36);
  return a.px;
}

// ---------- batch one: desk things and game items, in the house style ----------

function mug(t) {
  const a = new Art(32, 34), f = Math.floor(t * ART_FPS), R = T('#ff8a9a', '#d8405a', '#8f2238');
  box3(a, 8, 14, 14, 15, R, 3, 2); a.rect(9, 14, 12, 1, hex('#3a1c10')); a.rect(8, 13, 14, 1, R[0]);
  a.rect(22, 17, 3, 1, R[1]); a.rect(24, 18, 1, 6, R[1]); a.rect(22, 24, 3, 1, R[2]);
  a.rect(10, 18, 1, 6, R[0]);                                   // one streak of shine
  a.rect(13, 19, 4, 1, HLT); a.rect(13, 21, 4, 1, HLT); a.rect(13, 20, 1, 1, HLT); a.rect(16, 20, 1, 1, HLT);   // a small square printed on it
  a.outline(INK); floor(a, 30, 6, 25);
  const ph = (f >> 2) % 3;                                       // steam in three held frames
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) a.put(11 + i * 4 + ((k + ph + i) % 2), 10 - k * 2 - ph + (i === 1 ? -1 : 0), hex(k > 1 ? '#8a8ec0' : '#d8dcff'));
  return a.px;
}

function floppy(t) {
  const a = new Art(34, 34), f = Math.floor(t * ART_FPS), B = T('#6aa8f2', '#2f6fc8', '#1c3f7a'), shut = f % 36 < 24 ? 12 : 9;
  box3(a, 6, 5, 22, 23, B, 3, 2); cut(a, [27, 5], [26, 5], [27, 6]);
  a.rect(9, 5, 14, 8, B[2]);                                     // the dip the shutter slides in
  a.rect(shut, 5, 10, 8, STEEL[1]); a.rect(shut, 5, 10, 1, STEEL[0]); a.rect(shut + 6, 6, 2, 5, INK); a.rect(shut + 9, 6, 1, 7, STEEL[2]);
  a.rect(9, 16, 16, 12, HLT); a.rect(9, 16, 16, 2, hex('#ff7ab6')); a.rect(11, 20, 12, 1, STEEL[1]); a.rect(11, 23, 8, 1, STEEL[1]); a.rect(23, 18, 2, 10, hex('#d8d0a8'));
  a.rect(7, 25, 1, 2, B[2]);
  a.outline(INK); floor(a, 29, 4, 29);
  return a.px;
}

function controller(t) {
  const a = new Art(40, 28), f = Math.floor(t * ART_FPS), G = T('#e6e2f2', '#b4aece', '#7a7498'), hit = (f >> 2) % 6;
  box3(a, 5, 9, 30, 10, G, 0, 0); a.rect(5, 17, 9, 7, G[1]); a.rect(26, 17, 9, 7, G[1]);
  a.rect(5, 22, 9, 2, G[2]); a.rect(26, 22, 9, 2, G[2]); a.rect(14, 17, 12, 2, G[2]); a.rect(32, 10, 3, 12, G[2]);
  cut(a, [5, 9], [34, 9], [5, 23], [13, 23], [26, 23], [34, 23]);
  const dx = hit === 1 ? -1 : hit === 2 ? 1 : 0;                 // the pad rocks left and right, the buttons take turns
  a.rect(10, 11, 2, 6, INK); a.rect(8, 13, 6, 2, INK); a.put(11 + dx * 2, 13, G[2]);
  for (const [x, y, n, c] of [[26, 14, 4, T('#ff8a9a', '#e0405a', '#8f2238')], [30, 11, 5, T('#9af0c4', '#3ac88a', '#1c7a56')]]) { a.rect(x, y, 3, 3, hit === n ? c[0] : c[1]); a.put(x, y, hit === n ? HLT : c[0]); a.rect(x, y + 2, 3, 1, c[2]); }
  a.rect(17, 14, 2, 1, G[2]); a.rect(21, 14, 2, 1, G[2]);
  a.outline(INK); floor(a, 25, 4, 35);
  return a.px;
}

function arcade(t) {
  const a = new Art(34, 46), f = Math.floor(t * ART_FPS), P = T('#a78bfa', '#6d4fd8', '#3e2a8c'), st = (f >> 1) % 12;
  box3(a, 7, 3, 20, 37, P, 3, 2);
  a.rect(7, 3, 20, 6, hex('#ffd23f')); a.rect(7, 3, 20, 1, HLT); a.rect(24, 4, 3, 5, GOLD[2]);
  for (const [x, w] of [[10, 3], [14, 2], [17, 4], [22, 1]]) a.rect(x, 5, w, 2, hex('#ff4d6d'));   // the sign
  a.rect(9, 10, 16, 12, P[2]); a.rect(10, 11, 14, 10, hex('#0c1030'));
  // a bat-and-ball game on the screen: the ball bounces off three bricks and the bat follows it
  const path = [[13, 18], [15, 16], [17, 14], [19, 16], [21, 18], [19, 16], [17, 14], [15, 16], [13, 18], [12, 16], [13, 14], [12, 16]][st], bat = Math.max(10, Math.min(19, path[0] - 2));
  for (let i = 0; i < 4; i++) a.rect(11 + i * 3, 12, 2, 1, ['#ff7ab6', '#ffd36a', '#7ad7ff', '#9dff8a'].map(hex)[i]);
  a.put(path[0], path[1], HLT); a.rect(bat, 20, 5, 1, hex('#7ad7ff'));
  a.rect(6, 23, 22, 4, P[0]); a.rect(6, 26, 22, 1, P[1]); a.rect(25, 23, 3, 4, P[1]);   // the control shelf juts out
  a.rect(11, 21, 1, 3, STEEL[1]); a.rect(10, 20, 3, 2, hex('#ff4d6d')); a.put(10, 20, HLT);
  a.rect(17, 24, 2, 1, hex('#ffd23f')); a.rect(21, 24, 2, 1, hex('#3ac88a'));
  a.rect(14, 30, 6, 7, P[2]); a.rect(16, 31, 2, 3, hex('#ffd23f')); a.rect(16, 35, 2, 1, INK);      // the coin door
  a.rect(6, 40, 22, 2, P[2]);
  a.outline(INK); floor(a, 43, 4, 29);
  return a.px;
}

function bulb(t) {
  const a = new Art(30, 38), f = Math.floor(t * ART_FPS), on = f % 48 < 40, Y = on ? T('#fffbd6', '#ffd84a', '#e09a1a') : T('#d8dcea', '#9aa0b8', '#666c88');
  orb(a, 15, 13, 9, Y); a.rect(11, 20, 8, 4, Y[1]); a.rect(17, 20, 2, 4, Y[2]);
  for (const [x, y] of [[13, 15], [14, 14], [15, 15], [16, 14], [17, 15]]) a.put(x, y, on ? hex('#ff7a1a') : Y[2]);   // the filament
  a.rect(13, 16, 1, 4, Y[2]); a.rect(17, 16, 1, 4, Y[2]);
  box3(a, 11, 24, 8, 6, STEEL, 2, 0); for (const y of [25, 27, 29]) a.rect(11, y, 8, 1, STEEL[2]);
  a.rect(13, 30, 4, 2, STEEL[2]);
  a.outline(INK); floor(a, 34, 8, 22);
  if (on) { const far = (f >> 2) % 2; for (const [dx, dy] of [[0, -1], [1, -1], [1, 0], [-1, 0], [-1, -1]]) for (let k = 0; k < 2 + far; k++) a.put(15 + dx * (12 + k) - (dx && dy ? dx * 3 : 0), 13 + dy * (12 + k) - (dx && dy ? dy * 3 : 0), Y[1]); }
  return a.px;
}

function handheld(t) {
  const a = new Art(30, 42), f = Math.floor(t * ART_FPS), G = T('#8fe8d8', '#3fb8a8', '#1f7a78'), L = T('#e8f0c8', '#a8b890', '#3a4a3a');
  box3(a, 5, 3, 20, 34, G, 3, 2); cut(a, [5, 3], [24, 3], [5, 36], [24, 36], [23, 36], [24, 35]);
  a.rect(8, 6, 14, 13, G[2]); a.rect(10, 8, 10, 9, L[0]);
  // blocks fall and stack: six held frames, then the row clears
  const st = (f >> 2) % 8, x = [12, 12, 14, 14, 16, 16, 16, 16][st], y = Math.min(13, 8 + st * 2);
  a.rect(10, 15, 10, 2, L[0]); a.rect(10, 15, 4, 2, L[2]); a.rect(18, 15, 2, 2, L[2]);
  if (st < 6) a.rect(x, y, 2, 2, L[2]); else if (st === 6) a.rect(10, 15, 10, 2, L[2]); else a.rect(10, 15, 10, 2, L[1]);
  a.rect(9, 24, 2, 6, INK); a.rect(7, 26, 6, 2, INK);
  for (const [bx, by] of [[17, 27], [21, 24]]) { a.rect(bx, by, 2, 2, hex('#ffd23f')); a.put(bx, by, HLT); }
  a.rect(13, 32, 2, 1, G[2]); a.rect(16, 32, 2, 1, G[2]);
  for (let i = 0; i < 3; i++) a.put(19 + i, 34 - i, G[2]);
  a.outline(INK); floor(a, 38, 3, 26);
  return a.px;
}

function coin(t) {
  const a = new Art(28, 32), f = Math.floor(t * ART_FPS), st = (f >> 1) % 8, rx = [9, 8, 5, 1, 5, 8, 9, 9][st], back = st > 3 && st < 6;
  for (let y = -9; y <= 9; y++) for (let x = -rx; x <= rx; x++) if ((x / (rx + 0.4)) ** 2 + (y / 9.4) ** 2 <= 1) a.put(14 + x, 13 + y, rx < 2 ? (x < 0 ? GOLD[0] : GOLD[1]) : x < -rx * 0.45 ? GOLD[0] : x > rx * 0.45 ? GOLD[2] : GOLD[1]);
  if (rx >= 8) { a.rect(13, 8, 2, 10, GOLD[2]); a.put(12, 9, GOLD[2]); a.rect(12, 18, 4, 1, GOLD[2]); a.put(9, 8, HLT); a.put(10, 7, HLT); }   // the 1 stamped on its face
  else if (rx === 5 && !back) a.rect(14, 8, 1, 10, GOLD[2]);
  a.outline(INK); floor(a, 27, 6, 21);
  if (st === 7) star(a, 21, 5, HLT, GOLD[0]);
  return a.px;
}

function potion(t) {
  const a = new Art(28, 36), f = Math.floor(t * ART_FPS), GL = T('#eef6ff', '#b8cfe8', '#7d94b4'), LQ = T('#ff9fd0', '#e0489a', '#8f1f66'), ph = (f >> 2) % 4;
  orb(a, 14, 22, 9, GL); orb(a, 14, 22, 8, LQ, (x, y) => y >= 19); a.rect(7, 19, 15, 1, LQ[0]);
  a.rect(12, 8, 4, 7, GL[1]); a.rect(12, 8, 1, 7, GL[0]); a.rect(15, 8, 1, 7, GL[2]); a.rect(11, 7, 6, 2, GL[0]); a.rect(15, 7, 2, 2, GL[1]);
  box3(a, 12, 3, 4, 4, BROWN, 1, 1);
  a.rect(8, 17, 1, 5, HLT); a.put(9, 16, HLT);                    // the shine on the glass
  for (const [x, y0] of [[12, 28], [16, 26], [18, 29]]) { const y = y0 - ((ph + x) % 4) * 2; if (y > 20) a.put(x, y, LQ[0]); }   // bubbles
  a.outline(INK); floor(a, 33, 5, 23);
  return a.px;
}

function sword(t) {
  const a = new Art(28, 46), f = Math.floor(t * ART_FPS), at = f % 40;
  a.rect(12, 4, 2, 24, STEEL[0]); a.rect(14, 4, 2, 24, STEEL[1]); a.rect(15, 6, 1, 22, STEEL[2]); a.rect(13, 2, 2, 2, STEEL[0]); a.put(14, 3, STEEL[1]);
  a.rect(13, 8, 1, 18, STEEL[1]);                                 // the groove down the blade
  box3(a, 7, 28, 14, 3, GOLD, 2, 1); a.put(7, 28, HLT);
  a.rect(12, 31, 4, 7, BROWN[1]); a.rect(12, 31, 1, 7, BROWN[0]); for (const y of [32, 34, 36]) a.rect(12, y, 4, 1, BROWN[2]);
  box3(a, 11, 38, 6, 3, GOLD, 2, 1); cut(a, [11, 38], [16, 38], [11, 40], [16, 40]);
  a.rect(13, 29, 2, 1, hex('#ff5d7a'));
  if (at < 6) a.rect(12, 24 - at * 4, 2, 3, HLT);                 // a glint climbs the blade
  a.outline(INK); floor(a, 42, 6, 21);
  if (at === 6 || at === 7) star(a, 17, 3, HLT, STEEL[0]);
  return a.px;
}

function key(t) {
  const a = new Art(38, 26), f = Math.floor(t * ART_FPS), up = (f >> 3) % 2, y = 9 - up;
  orb(a, 9, y + 1, 6, GOLD); for (let j = 0; j < 4; j++) cut(a, [7, y - 1 + j], [8, y - 1 + j], [9, y - 1 + j], [10, y - 1 + j]);
  a.rect(15, y, 17, 3, GOLD[1]); a.rect(15, y, 17, 1, GOLD[0]); a.rect(15, y + 2, 17, 1, GOLD[2]);
  a.rect(25, y + 3, 2, 3, GOLD[1]); a.rect(29, y + 3, 3, 4, GOLD[1]); a.rect(26, y + 3, 1, 3, GOLD[2]); a.rect(31, y + 3, 1, 4, GOLD[2]); a.rect(30, y + 5, 1, 2, INK);
  a.put(5, y - 2, HLT); a.put(6, y - 3, HLT);
  a.outline(INK); floor(a, 21, 4 + up, 33 - up);
  if ((f >> 2) % 6 === 0) star(a, 33, y - 3, HLT, GOLD[0]);
  return a.px;
}

function shield(t) {
  const a = new Art(32, 38), f = Math.floor(t * ART_FPS), B = T('#7ab8ff', '#3a78d8', '#1f428c'), sweep = (f % 44) * 3;
  const half = (y) => (y < 4 || y > 31 ? -1 : y < 18 ? 12 : 12 - Math.round((y - 18) * 0.9));
  for (let y = 4; y <= 31; y++) for (let x = -half(y); x <= half(y); x++) {
    const edge = half(y) - Math.abs(x) < 2 || y < 6 || half(y + 2) < Math.abs(x), px = 16 + x;
    a.put(px, y, edge ? (x < -4 ? STEEL[0] : x > 6 ? STEEL[2] : STEEL[1]) : x < 0 ? (y < 12 ? B[0] : B[1]) : y > 22 ? B[2] : x > 6 ? B[2] : B[1]);
  }
  for (let j = -5; j <= 5; j++) for (let i = -(5 - Math.abs(j)); i <= 5 - Math.abs(j); i++) a.put(16 + i, 15 + j, i + j < -2 ? GOLD[0] : i + j > 2 ? GOLD[2] : GOLD[1]);   // a gold diamond
  for (let y = 6; y < 30; y++) { const x = sweep - y - 20; if (x >= 16 - half(y) + 2 && x <= 16 + half(y) - 2) { a.put(x, y, HLT); a.put(x + 1, y, HLT); } }   // light sliding across
  a.outline(INK); floor(a, 34, 7, 25);
  return a.px;
}

function bomb(t) {
  const a = new Art(32, 38), f = Math.floor(t * ART_FPS), D = T('#6a6a90', '#34344e', '#1a1a2c'), ph = (f >> 1) % 3;
  orb(a, 15, 23, 10, D); a.rect(10, 16, 2, 3, hex('#c4c4e4')); a.put(12, 15, hex('#c4c4e4'));
  box3(a, 12, 10, 6, 4, STEEL, 2, 1);
  for (const [x, y] of [[15, 9], [16, 8], [17, 7], [18, 6], [19, 6], [20, 5]]) a.put(x, y, BROWN[1]);
  a.outline(INK); floor(a, 35, 6, 25);
  // the spark at the end of the fuse, three shapes in turn
  const S = [hex('#ffffff'), hex('#ffd23f'), hex('#ff7a1a')];
  a.put(21, 4, S[0]);
  for (const [dx, dy] of [[[1, 0], [-1, 0], [0, -1], [0, 1]], [[1, -1], [-1, 1], [1, 1], [-1, -1]], [[2, 0], [0, -2], [1, 1], [-1, -1]]][ph]) a.put(21 + dx, 4 + dy, S[1 + ((dx + dy + ph) & 1)]);
  if (ph === 2) a.put(23, 2, S[2]);
  return a.px;
}

// ---------- rooms ----------

// A desk at night: the only light is the monitor and a small lamp, and the city through the window.
function desk(t) {
  const W = 320, H = 180, a = new Art(W, H), f = Math.floor(t * ART_FPS), ts = f / ART_FPS;
  const glow = new Uint8Array(W * H);   // pixels that make their own light and are left alone by the lighting
  const lit = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) glow[(y + j) * W + x + i] = 1; };
  const WALL = ramp('#1b1436', '#251b49', '#30245e', '#3c2e74', '#4a3a8c'), WOOD = ramp('#24130f', '#3d2116', '#5b3420', '#7c4a2a', '#9f6638', '#c18a4f');
  // wall, with a faint stripe in the paper
  a.fill(0, 0, W, 124, WALL, (u, v, x) => 0.55 - v * 0.12 - (x % 20 === 0 ? 0.12 : 0));

  // string of lights along the ceiling
  const BULBS = ['#ffd36a', '#ff7ab6', '#7ad7ff', '#9dff8a'].map(hex);
  for (let x = 0; x < W; x++) a.put(x, 7 + Math.round(4 * Math.sin(x / 26)), hex('#0e0a1c'));
  for (let i = 0, x = 10; x < W; x += 21, i++) { const y = 9 + Math.round(4 * Math.sin(x / 26)), on = (i + Math.floor(ts * 1.5)) % 4 !== 0, c = BULBS[i % 4]; a.rect(x, y, 2, 3, on ? c : mix(c, hex('#1b1436'), 0.7)); if (on) { lit(x, y, 2, 3); for (const [dx, dy] of [[-1, 1], [2, 1], [0, 3], [1, 3], [0, -1]]) a.put(x + dx, y + dy, c, 0.3); } }

  // the window: night sky, a moon, the city, its frame and sill
  const SKY = ramp('#060920', '#0c123a', '#162058', '#2a3884', '#4a5aac');
  a.fill(26, 22, 79, 71, SKY, (u, v) => 0.1 + v * 0.85);
  for (let i = 0; i < 46; i++) { const x = 27 + Math.floor(hash(i, 1) * 77), y = 23 + Math.floor(hash(i, 2) * 44); if (hash(i, Math.floor(ts * 2 + i)) > 0.22) a.put(x, y, hash(i, 3) > 0.6 ? hex('#ffffff') : hex('#9fb0ea')); }
  a.ball(84, 38, 8, 8, ramp('#7f86b4', '#b9c0e2', '#e6e9fb', '#ffffff'), 0.25);
  for (const [x, y] of [[82, 35], [87, 40], [83, 42]]) a.rect(x, y, 2, 2, hex('#b0b7dc'));
  for (let x = 26, i = 0; x < 105; i++) {
    const w = 6 + Math.floor(hash(i, 11) * 8), tall = 14 + Math.floor(hash(i, 12) * 30), far = hash(i, 13) > 0.5;
    for (let bx = x; bx < Math.min(105, x + w); bx++) for (let y = 93 - tall; y < 93; y++) a.put(bx, y, bx === x ? hex(far ? '#1a2250' : '#161a3c') : hex(far ? '#121838' : '#0a0d24'));
    for (let wy = 93 - tall + 3; wy < 91; wy += 4) for (let wx = x + 2; wx < Math.min(104, x + w - 1); wx += 3) { const k = hash(wx, wy); if (k > 0.66 && !(k > 0.95 && Math.floor(ts / 0.75 + k * 9) % 5 === 0)) a.put(wx, wy, k > 0.86 ? hex('#8fd8ff') : hex('#ffd36a')); }
    if (hash(i, 14) > 0.7) a.rect(x + (w >> 1), 93 - tall - 4, 1, 4, hex('#161a3c'));
    x += w;
  }
  lit(26, 22, 79, 71);
  const FR = ramp('#2a1a2e', '#44304a', '#62496a', '#86688e');
  a.fill(22, 18, 87, 4, FR, () => 0.75); a.fill(22, 18, 4, 79, FR, (u) => 0.75 - u * 0.4); a.fill(105, 18, 4, 79, FR, (u) => 0.45 - u * 0.3);
  a.fill(64, 22, 3, 71, FR, (u) => 0.6 - u * 0.3); a.fill(26, 55, 79, 3, FR, (u, v) => 0.65 - v * 0.3);
  a.fill(18, 93, 95, 5, FR, (u, v) => 0.95 - v * 0.55);

  // a shelf of books, a small trophy and a plant that trails down
  a.fill(212, 58, 94, 4, WOOD, (u, v) => 0.8 - v * 0.45); a.rect(220, 62, 2, 6, WOOD[1]); a.rect(296, 62, 2, 6, WOOD[1]);
  const BOOKS = [['#7a1f3a', '#c8385a', '#f2708a'], ['#1c3f7a', '#2f6fc8', '#6aa8f2'], ['#1f6a4a', '#2fa870', '#7be0a8'], ['#7a5a14', '#c8962a', '#f2cc6a'], ['#4a2a7a', '#7a4ac8', '#b08af2'], ['#6a6a7a', '#a8a8b8', '#e0e0ea']].map((b) => ramp(...b));
  for (let x = 236, i = 0; x < 284; i++) {
    const w = 4 + Math.floor(hash(i, 21) * 4), tall = 15 + Math.floor(hash(i, 22) * 9), B = BOOKS[Math.floor(hash(i, 23) * BOOKS.length)];
    a.fill(x, 58 - tall, w, tall, B, (u) => (u < 0.01 ? 1 : u > 0.8 ? 0.1 : 0.5));
    a.rect(x + 1, 58 - tall + 3, w - 2, 1, B[2]); a.rect(x + 1, 58 - tall + 5, w - 2, 1, B[0]); a.rect(x, 58 - tall, w, 1, B[2]);
    x += w + (hash(i, 24) > 0.8 ? 2 : 0);
  }
  const GOLD = ramp('#6a4410', '#b88420', '#f2c33a', '#fff0a0');
  a.fill(288, 46, 8, 7, GOLD, (u, v) => 0.85 - u * 0.5 - v * 0.2); a.rect(291, 53, 2, 3, GOLD[1]); a.fill(288, 56, 8, 2, GOLD, (u) => 0.7 - u * 0.4); a.put(289, 47, hex('#ffffff'));
  const POT = ramp('#5a2414', '#8f3f22', '#c06036', '#e08a58'), LEAF = ramp('#0d3326', '#155a36', '#24854a', '#4cb866', '#8be08a');
  a.fill(216, 48, 12, 10, POT, (u, v) => 0.85 - u * 0.5 - v * 0.15); a.fill(215, 46, 14, 3, POT, (u, v) => 0.95 - u * 0.4);
  for (let i = 0; i < 4; i++) { const x0 = 217 + i * 3, len = 18 + Math.floor(hash(i, 31) * 22); for (let k = 0; k < len; k++) { const x = x0 + Math.round(Math.sin(k * 0.22 + i * 1.7 + Math.sin(ts * 1.1 + i) * 0.35) * (2 + k * 0.1)) - (i < 2 ? 4 : -2), y = 47 + k; a.put(x, y, LEAF[2]); if (k % 4 === 1) { const s = (k >> 2) % 2 ? 1 : -1; a.rect(x + s, y, 2, 2, LEAF[3]); a.put(x + s * 2, y - 1, LEAF[4]); a.put(x + s, y + 2, LEAF[1]); } } }

  // a poster pinned under the shelf
  const PAPER = ramp('#8a7a6a', '#c8b89c', '#eadcbc', '#fbf3da');
  a.fill(232, 72, 34, 42, PAPER, (u, v) => 0.8 - u * 0.25 - v * 0.15);
  a.fill(236, 76, 26, 20, ramp('#2a1a5a', '#4a2a8a', '#8a4ac8', '#ff7ab6', '#ffd36a'), (u, v) => 0.1 + v * 0.9);
  a.ball(249, 90, 6, 6, ramp('#c8501a', '#ff9424', '#ffd654', '#fff8d4'), 0.5); a.rect(236, 93, 26, 3, hex('#1a1040'));
  for (let i = 0; i < 4; i++) a.rect(236, 100 + i * 3, i === 3 ? 12 : 26 - (i % 2) * 6, 1, PAPER[0]);
  a.rect(247, 70, 4, 3, hex('#f2e6b0'));

  // the desk: a lit top edge and a darker front with a drawer
  a.fill(0, 124, W, 8, WOOD, (u, v, x) => 0.82 - v * 0.3 - (x % 53 === 0 ? 0.2 : 0) - (hash(x, 3) > 0.93 ? 0.08 : 0));
  a.fill(0, 132, W, 48, WOOD, (u, v, x, y) => 0.42 - v * 0.2 - (x % 80 === 0 ? 0.18 : 0) - (hash(Math.floor(x / 3), y) > 0.9 ? 0.06 : 0));
  a.rect(0, 132, W, 1, WOOD[0]);
  a.fill(212, 138, 92, 26, WOOD, (u, v) => (u < 0.02 || v < 0.05 ? 0.6 : u > 0.98 || v > 0.95 ? 0.12 : 0.46 - v * 0.1)); a.fill(250, 149, 16, 3, GOLD, (u, v) => 0.75 - v * 0.5);

  // the monitor: stand, bezel, and a screen of code that scrolls while the last line types
  const DARK = ramp('#07070e', '#10101c', '#1c1c2e', '#2e2e46', '#48486a');
  a.fill(144, 120, 32, 4, DARK, (u, v) => 0.7 - v * 0.4); a.fill(156, 110, 8, 10, DARK, (u) => 0.6 - u * 0.4);
  a.fill(116, 50, 88, 61, DARK, (u, v) => (v < 0.03 || u < 0.02 ? 0.85 : u > 0.97 || v > 0.96 ? 0.1 : 0.4));
  const SX = 120, SY = 54, SW = 80, SH = 53, flickr = f % 6 === 0 ? 0.03 : 0;
  a.rect(SX, SY, SW, SH, mix(hex('#0b1026'), hex('#16204a'), 0.25 + flickr));
  a.rect(SX, SY, SW, 4, hex('#1c2652')); for (let i = 0; i < 3; i++) a.put(SX + 2 + i * 3, SY + 1, ['#ff6a6a', '#ffd36a', '#6bff8f'].map(hex)[i]);
  a.rect(SX, SY + 4, 14, SH - 4, hex('#0a0e20')); for (let i = 0; i < 9; i++) a.rect(SX + 2 + (i % 3 ? 2 : 0), SY + 7 + i * 5, 5 + Math.floor(hash(i, 41) * 5), 1, hex(i === 3 ? '#7ad7ff' : '#3a4678'));
  const INKS = ['#ff7ab6', '#7ad7ff', '#ffd36a', '#9dff8a', '#c9b8ff', '#8a96c8'].map(hex), top = Math.floor(ts * 1.6), into = (ts * 1.6) % 1;
  for (let r = 0; r < 9; r++) {
    const row = top + r, last = r === 8;
    let x = SX + 17 + Math.floor(hash(row, 51) * 3) * 4;
    a.rect(SX + 15, SY + 7 + r * 5, 1, 2, hex('#2a3566'));
    const words = 1 + Math.floor(hash(row, 52) * 4), room = last ? 6 + into * 56 : 99;
    for (let wd = 0; wd < words; wd++) { const len = 3 + Math.floor(hash(row, 53 + wd) * 12); for (let k = 0; k < len && x < SX + SW - 3 && x - SX - 17 < room; k++, x++) a.rect(x, SY + 7 + r * 5, 1, 2, INKS[Math.floor(hash(row, 60 + wd) * INKS.length)]); x += 2; }
    if (last && f % 8 < 5) a.rect(Math.min(x - 1, SX + SW - 3), SY + 6 + r * 5, 2, 4, hex('#ffffff'));
  }
  a.line(SX + 3, SY + 16, SX + 15, SY + 5, hex('#ffffff'), 0.1); a.line(SX + 3, SY + 20, SX + 19, SY + 5, hex('#ffffff'), 0.06);
  lit(SX, SY, SW, SH);
  a.rect(158, 108, 4, 1, hex('#6bff8f')); lit(158, 108, 4, 1);

  // keyboard and mouse
  a.fill(124, 125, 72, 6, DARK, (u, v) => 0.75 - v * 0.45);
  for (let r = 0; r < 2; r++) for (let x = 126 + r; x < 194; x += 3) a.rect(x, 126 + r * 2, 2, 1, hex(hash(x, r) > 0.85 ? '#7ad7ff' : '#5a5a80'));
  a.fill(202, 125, 7, 5, DARK, (u, v) => 0.9 - u * 0.4 - v * 0.3); a.put(205, 125, hex('#ff7ab6'));

  // a mug with steam curling off it
  const MUG = ramp('#5a1424', '#9a2238', '#d8405a', '#ff8a9a');
  a.fill(214, 113, 10, 12, MUG, (u, v) => 0.9 - u * 0.6 - v * 0.1); a.rect(214, 113, 10, 1, hex('#2a1208')); a.rect(224, 116, 2, 1, MUG[2]); a.rect(226, 117, 1, 4, MUG[2]); a.rect(224, 121, 2, 1, MUG[1]);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 16; k++) { const rise = (k + f * 0.5 + i * 5) % 16, x = 216 + i * 3 + Math.round(Math.sin(rise * 0.5 + i * 2 + ts) * 2), y = 111 - rise; if ((rise | 0) % 2 === 0) a.put(x, y, hex('#d8dcff'), 0.5 * (1 - rise / 16)); }

  // a plant on the left of the desk, its leaves moving a little
  a.fill(70, 108, 16, 16, POT, (u, v) => 0.9 - u * 0.55 - v * 0.15); a.fill(68, 105, 20, 4, POT, (u) => 1 - u * 0.45);
  for (let i = 0; i < 9; i++) {
    const ang = -Math.PI / 2 + (i - 4) * 0.24 + Math.sin(ts * 1.3 + i * 0.9) * 0.05, len = 18 + Math.floor(hash(i, 71) * 12);
    for (let k = 0; k < len; k++) { const u = k / len, x = 78 + Math.cos(ang) * k + (i - 4) * u * u * 3, y = 105 + Math.sin(ang) * k + u * u * u * 12, wide = Math.round(Math.sin(u * Math.PI) * 2.6); for (let wv = -wide; wv <= wide; wv++) a.tone(Math.round(x + wv), Math.round(y), LEAF, 0.62 - (wv > 0 ? 0.3 : 0) + (wv === -wide ? 0.25 : 0) - u * 0.1); }
  }

  // the lamp: base, two arms, a shade, and a bright bulb under it
  const LAMP = ramp('#2a2a36', '#4a4a5e', '#74748c', '#a8a8c0');
  a.fill(266, 121, 18, 3, LAMP, (u, v) => 0.8 - u * 0.4 - v * 0.3);
  for (let k = 0; k < 2; k++) { a.line(274 + k, 121, 262 + k, 94, LAMP[2 - k]); a.line(262 + k, 94, 282 + k, 80, LAMP[2 - k]); }
  a.rect(261, 92, 4, 4, LAMP[3]);
  for (let y = 0; y < 10; y++) a.fill(276 - y, 74 + y, 16 + y * 2, 1, ramp('#1c5a4a', '#2a8a6a', '#4ac896', '#9af0c4'), (u) => 0.95 - u * 0.7 - y * 0.03);
  a.rect(270, 84, 28, 1, hex('#fff6c8')); lit(270, 84, 28, 1);

  // a chair back close to us, dark against the screen
  const chair = [];
  const inBox = (x, y, x0, y0, x1, r) => x >= x0 && x <= x1 && y >= y0 && !((x < x0 + r || x > x1 - r) && y < y0 + r && Math.hypot(x - (x < x0 + r ? x0 + r : x1 - r), y - y0 - r) > r);
  for (let y = 140; y < H; y++) for (let x = 118; x < 202; x++) if (inBox(x, y, 126, 156, 194, 12) || inBox(x, y, 144, 142, 176, 7)) chair.push([x, y]);
  for (const [x, y] of chair) a.put(x, y, hex('#0c0918'));

  // the lighting: cool light from the screen, warm from the lamp, in dithered steps
  const COOL = hex('#5f86ff'), WARM = hex('#ffcf8a'), NIGHT = hex('#070414');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, p = i * 4;
    if (glow[i]) continue;
    const ds = Math.hypot(Math.max(SX - x, 0, x - SX - SW), Math.max(SY - y, 0, (y - SY - SH) * 1.3)), cool = Math.exp(-ds / 46) * (0.9 + flickr * 3);
    const lx = x - 284, ly = y - 84, warm = ly > 0 && Math.abs(lx) < 12 + ly * 0.95 ? Math.exp(-ly / 62) * (1 - Math.abs(lx) / (12 + ly * 0.95)) * 1.15 : Math.exp(-Math.hypot(lx, ly) / 10) * 0.5;
    const moon = x > 18 && x < 113 && y > 14 && y < 104 ? 0.12 : 0;
    const level = Math.floor((0.3 + cool * 0.62 + warm * 0.75 + moon) * 7 + dith(x, y)) / 7, k = clamp(level);
    let c = mix(NIGHT, [a.px[p], a.px[p + 1], a.px[p + 2]], k);
    c = mix(c, COOL, clamp(cool * 0.2)); c = mix(c, WARM, clamp(warm * 0.26));
    a.px[p] = c[0]; a.px[p + 1] = c[1]; a.px[p + 2] = c[2];
  }
  // the chair's top edge catches the screen
  for (const [x, y] of chair) if (!chair.some(([cx, cy]) => cx === x && cy === y - 1)) a.put(x, y, hex('#4a66c8'));
  return a.px;
}

const OWN = [
  { id: 'desk-night', name: 'Desk at night', kind: 'rooms', w: 320, h: 180, draw: desk },
  { id: 'chest', name: 'Treasure chest', kind: 'objects', w: 40, h: 36, at: 3, draw: chest },
  { id: 'computer', name: 'Old computer', kind: 'objects', w: 40, h: 42, at: 2, draw: computer },
  { id: 'mug', name: 'Coffee mug', kind: 'objects', w: 32, h: 34, draw: mug },
  { id: 'floppy', name: 'Floppy disk', kind: 'objects', w: 34, h: 34, draw: floppy },
  { id: 'controller', name: 'Game controller', kind: 'objects', w: 40, h: 28, draw: controller },
  { id: 'arcade', name: 'Arcade cabinet', kind: 'objects', w: 34, h: 46, draw: arcade },
  { id: 'bulb', name: 'Light bulb', kind: 'objects', w: 30, h: 38, draw: bulb },
  { id: 'handheld', name: 'Handheld console', kind: 'objects', w: 30, h: 42, draw: handheld },
  { id: 'coin', name: 'Coin', kind: 'objects', w: 28, h: 32, draw: coin },
  { id: 'potion', name: 'Potion', kind: 'objects', w: 28, h: 36, draw: potion },
  { id: 'sword', name: 'Sword', kind: 'objects', w: 28, h: 46, draw: sword },
  { id: 'key', name: 'Key', kind: 'objects', w: 38, h: 26, draw: key },
  { id: 'shield', name: 'Shield', kind: 'objects', w: 32, h: 38, draw: shield },
  { id: 'bomb', name: 'Bomb', kind: 'objects', w: 32, h: 38, draw: bomb },
  { id: 'campfire', name: 'Campfire', kind: 'objects', w: 48, h: 56, draw: campfire },
  { id: 'slime', name: 'Slime', kind: 'creatures', w: 48, h: 40, at: 0.5, draw: slime },
];
// Left out until it is redrawn: the platformer level reads too close to a well-known game.
const HELD = new Set(['rb-platformer']);
export const ART = [...OWN, ...OBJECTS_A, ...OBJECTS_B, ...CREATURES, ...ROOMS, ...WORLDS, ...EFFECTS].filter((p) => !HELD.has(p.id));
