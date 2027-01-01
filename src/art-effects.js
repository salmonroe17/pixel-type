// Game-style effect loops, meant to be laid over video: no outline, no ground shadow, flat shapes
// in three or four tones, a few held frames each. An effect that ends leaves empty frames before
// it plays again.
import { Art, hash, ART_FPS, cut, T, HLT, GOLD } from './art-kit.js';

const W = [255, 255, 255];
const R = Math.round, TAU = Math.PI * 2;
const step = (t, n, hold = 2) => Math.floor(Math.floor(t * ART_FPS) / hold) % n;

// ---- shapes ----
const disc = (a, cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) a.put(cx + x, cy + y, c); };
const hole = (a, cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6 && cx + x >= 0 && cy + y >= 0 && cx + x < a.w && cy + y < a.h) cut(a, [cx + x, cy + y]); };
// an ellipse line `th` thick; `keep(x, y)` (offsets from the centre) can drop part of it
const ell = (a, cx, cy, rx, ry, th, c, keep) => {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const o = (x / (rx + 0.3)) ** 2 + (y / (ry + 0.3)) ** 2, i = rx > th && ry > th ? (x / (rx - th + 0.3)) ** 2 + (y / (ry - th + 0.3)) ** 2 : 0;
    if (o <= 1 && (i > 1 || i === 0) && (!keep || keep(x, y))) a.put(cx + x, cy + y, c);
  }
};
// a round shape with bumps round its edge, and the same shape cut out
const lobes = (r, turn) => [[0, 0, R(r * 0.8)], ...Array.from({ length: 7 }, (_, i) => [R(Math.cos(i * TAU / 7 + turn) * r * 0.62), R(Math.sin(i * TAU / 7 + turn) * r * 0.62), Math.max(1, R(r * 0.38))])];
const lob = (a, cx, cy, r, c, turn = 0) => { for (const [x, y, q] of lobes(r, turn)) disc(a, cx + x, cy + y, q, c); };
const unlob = (a, cx, cy, r, turn = 0) => { for (const [x, y, q] of lobes(r, turn)) hole(a, cx + x, cy + y, q); };
// a soft ball of smoke or dust in three flat tones, lit from the upper left
const puff = (a, cx, cy, r, [l, m, d]) => {
  if (r <= 0) return;
  if (r === 1) { a.rect(cx, cy, 2, 2, m); a.put(cx, cy, l); return; }
  disc(a, cx, cy, r, d); disc(a, cx - 1, cy - 1, r - 1, m); if (r > 2) disc(a, cx - R(r * 0.35), cy - R(r * 0.35), Math.max(1, R(r * 0.4)), l);
};
// a four-pointed sparkle, sizes 0 to 4
const spark = (a, x, y, n, c, c2) => {
  if (n <= 0) { a.put(x, y, c2); return; }
  for (let i = 1; i <= n + (n > 2 ? 1 : 0); i++) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(x + dx * i, y + dy * i, i < n ? c : c2);
  if (n > 1) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) a.put(x + dx, y + dy, c2);
  if (n > 3) for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) a.put(x + dx, y + dy, c2);
  a.put(x, y, c);
};
// a spiky star: `n` points reaching `ro`, valleys at `ri`
const burst = (a, cx, cy, n, ri, ro, c, turn = 0) => {
  for (let y = -ro; y <= ro; y++) for (let x = -ro; x <= ro; x++) {
    let k = (Math.atan2(y, x) / TAU * n + turn) % 1; if (k < 0) k += 1;
    if (Math.hypot(x, y) <= ri + (ro - ri) * Math.abs(k * 2 - 1) ** 1.6) a.put(cx + x, cy + y, c);
  }
};
const thick = (a, pts, th, c) => { const o = th >> 1; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) a.rect(R(x0 + (x1 - x0) * k / n) - o, R(y0 + (y1 - y0) * k / n) - o, th, th, c); } };
const plus = (a, x, y, arm, th, c) => { const o = th >> 1; a.rect(x - o, y - arm, th, arm * 2 + (th > 1 ? 0 : 1), c); a.rect(x - arm, y - o, arm * 2 + (th > 1 ? 0 : 1), th, c); };

// ---- the effects ----
const FIRE = T('#ffe45c', '#ff9a2e', '#d8432a'), SMOKE = T('#f2f2f6', '#b9bccb', '#7c8096'), ASH = T('#8d7684', '#5e4a5c', '#3c2f40');

function explosion(t) {
  const a = new Art(56, 56), s = step(t, 12), [Y, O, RD] = FIRE, x = 28, y = 28;
  if (s === 0) lob(a, x, y, 5, W);
  else if (s === 1) { lob(a, x, y, 12, Y, 0.3); lob(a, x, y, 8, W, 0.3); }
  else if (s === 2) { lob(a, x, y, 17, O, 0.6); lob(a, x, y, 13, Y, 0.6); lob(a, x, y, 7, W, 0.6); }
  else if (s === 3) { lob(a, x, y, 21, RD, 0.9); lob(a, x, y, 18, O, 0.9); lob(a, x, y, 12, Y, 0.9); lob(a, x, y, 4, W); }
  else if (s === 4) { lob(a, x, y, 23, ASH[1], 1.2); lob(a, x, y, 21, RD, 1.2); lob(a, x, y, 16, O, 1.2); unlob(a, x - 1, y - 1, 9, 0.4); disc(a, x + 9, y - 10, 2, Y); disc(a, x - 11, y + 7, 2, Y); }
  else if (s === 5) { lob(a, x, y, 24, ASH[1], 1.5); lob(a, x, y - 1, 22, ASH[0], 1.5); unlob(a, x - 1, y - 1, 17, 0.9); disc(a, x + 14, y - 13, 2, RD); disc(a, x - 15, y + 10, 2, RD); disc(a, x - 12, y - 14, 1, O); }
  else if (s < 8) for (let i = 0; i < 7; i++) { const g = i * TAU / 7 + 1.5, d = s === 6 ? 22 : 24, q = s === 6 ? (i % 2 ? 3 : 2) : i % 2; puff(a, x + R(Math.cos(g) * d), y + R(Math.sin(g) * d) - (s - 5) * 2, q, ASH); }
  return a.px;
}

function smokePuff(t) {
  const a = new Art(48, 48), s = step(t, 10), r = [3, 6, 9, 10, 10, 9, 7, 5, 3, 0][s], y = 38 - s * 3;
  if (!r) return a.px;
  puff(a, 24 + 6 + s, y - 1, R(r * 0.7), SMOKE); puff(a, 24 - 7 - s, y + 3, R(r * 0.6), SMOKE);
  puff(a, 24, y, r, SMOKE); puff(a, 25 + (s >> 1), y - r - (s >> 1), R(r * 0.5), SMOKE);
  return a.px;
}

function dustCloud(t) {
  const a = new Art(64, 32), s = step(t, 10), D = T('#f4e6c8', '#cdb590', '#96805f');
  const r = [2, 4, 5, 6, 6, 5, 4, 3, 1, 0][s], up = [0, 1, 2, 3, 4, 5, 6, 7, 9, 0][s];
  if (s === 0) a.rect(24, 28, 16, 1, D[1]);
  if (s < 9) for (const m of [-1, 1]) {
    puff(a, 32 + m * (3 + s * 2), 26 - up - R(r * 0.6), R(r * 0.55), D);
    puff(a, 32 + m * (6 + s * 3), 27 - r - (up >> 1), r, D);
    if (s > 1 && s < 8) puff(a, 32 + m * (12 + s * 2), 29 - R(r * 0.45), R(r * 0.45), D);
  }
  return a.px;
}

// a flame: widest a third of the way up, leaning `lean` pixels at its tip
const flame = (a, cx, base, w, h, lean, c) => {
  if (w < 1 || h < 2) return;
  for (let i = 0; i < h; i++) { const u = i / (h - 1), hw = R(w * (u < 0.3 ? 0.5 + 1.67 * u : ((1 - u) / 0.7) ** 0.8)), x = cx + R(lean * u * u); a.rect(x - hw, base - i, hw * 2 + 1, 1, c); }
};
function fireBurst(t) {
  const a = new Art(48, 56), s = step(t, 12), [Y, O, RD] = FIRE;
  const h = [10, 24, 38, 46, 41, 47, 42, 46, 40, 26, 12, 0][s], w = [5, 9, 12, 13, 13, 13, 13, 13, 12, 9, 5, 0][s], lean = [0, -1, 2, -4, 3, -2, 4, -3, 2, -1, 0, 0][s];
  flame(a, 24, 53, w, h, lean, RD); flame(a, 24, 53, w - 3, h - 7, lean, O); flame(a, 24, 53, w - 6, h - 16, R(lean / 2), Y); flame(a, 24, 53, w - 9, h - 27, 0, W);
  if (s > 2) [[-13, 0], [10, 14], [-6, 25], [14, 7]].forEach(([dx, ph], i) => { const k = (s * 5 + ph) % 40, y = 44 - k; if (!a.has(24 + dx, y) && y > 2 && (s < 10 || k > 14)) { a.rect(24 + dx, y, i % 2 ? 1 : 2, 2, k > 26 ? RD : O); } });
  return a.px;
}

const miniCoin = (a, x, y, ph) => {
  const rx = [3, 2, 0, 2][ph % 4];
  for (let j = -3; j <= 3; j++) for (let i = -rx; i <= rx; i++) if (rx === 0 ? Math.abs(j) <= 3 : (i / (rx + 0.4)) ** 2 + (j / 3.4) ** 2 <= 1) a.put(x + i, y + j, rx === 0 ? GOLD[1] : i + j < -2 ? GOLD[0] : i + j > 2 ? GOLD[2] : GOLD[1]);
  if (rx === 0) a.rect(x - 1, y - 3, 1, 7, GOLD[0]);
  if (rx === 3) { a.put(x - 1, y - 2, HLT); a.rect(x, y - 1, 1, 3, GOLD[2]); }
};
function coinBurst(t) {
  const a = new Art(56, 56), s = step(t, 12);
  if (s === 0) { burst(a, 28, 44, 8, 2, 7, HLT); return a.px; }
  if (s === 1) burst(a, 28, 44, 8, 4, 10, GOLD[0], 0.5);
  if (s > 9) return a.px;
  [[-6, 11], [-3.5, 14], [-1.2, 16], [1.5, 15], [4, 13], [6.5, 10]].forEach(([vx, vy], i) => {
    const k = s - 0.4, x = R(28 + vx * k * 0.62), y = R(44 - vy * k + 2 * k * k);
    if (y < 53) miniCoin(a, x, y, s + i);
    else if (s < 9) spark(a, x, 52, 1, HLT, GOLD[0]);
  });
  return a.px;
}

function levelUp(t) {
  const a = new Art(56, 56), s = step(t, 12), [L, M, D] = GOLD;
  if (s < 10) {
    const y = 47 - s * 4, rx = s === 9 ? 12 : s === 0 ? 14 : 21, ry = s === 9 ? 3 : 6;
    ell(a, 28, y, rx, ry, 2, D, (x, j) => j < 0);                    // the far half of the ring
    for (const [x, len] of [[10, 9], [19, 14], [37, 12], [46, 8]]) if (s > 0 && s < 9) { const n = Math.min(len, s * 4); a.rect(x, y + 3, 2, n, M); a.rect(x, y + 3, 2, Math.min(3, n), L); }
    const ay = y - 9 - (s % 2);                                       // the arrow riding up inside it
    if (s > 0 && s < 9) { for (let i = 0; i < 6; i++) a.rect(28 - i, ay + i, i * 2 + 1, 1, i < 2 ? HLT : L); a.rect(26, ay + 6, 5, 5, L); a.rect(29, ay + 6, 2, 5, M); for (let i = 2; i < 6; i++) a.put(28 + i, ay + i, M); }
    ell(a, 28, y, rx, ry, 2, L, (x, j) => j >= 0); ell(a, 28, y + 1, rx - 3, ry - 2, 1, HLT, (x, j) => j > 0 && Math.abs(x) < rx - 8);
  }
  [[8, 40, 1], [47, 34, 2], [14, 24, 4], [43, 16, 5], [9, 10, 7], [34, 6, 8], [48, 46, 3], [22, 44, 6]].forEach(([x, y, t0]) => { const k = s - t0; if (k >= 0 && k < 4) spark(a, x, y, [1, 3, 2, 0][k], HLT, L); });
  return a.px;
}

function sparkles(t) {
  const a = new Art(48, 48), s = step(t, 8), C = T('#ffffff', '#ffe27a', '#ffb43a');
  [[12, 12, 0, 4], [34, 9, 3, 3], [24, 25, 5, 4], [9, 35, 6, 3], [38, 36, 2, 4], [40, 21, 7, 1], [20, 41, 1, 1], [23, 6, 4, 1]].forEach(([x, y, ph, big]) => {
    const k = (s + ph) % 8, n = big > 1 ? [0, 1, 2, big, big, 2, 1, -1][k] : [0, 1, 1, 0, -1, -1, -1, -1][k];
    if (n >= 0) spark(a, x, y, n, C[0], n > 2 ? C[1] : C[2]);
  });
  return a.px;
}

function hitImpact(t) {
  const a = new Art(48, 48), s = step(t, 8), [Y, O] = FIRE, x = 24, y = 24;
  if (s === 0) burst(a, x, y, 8, 3, 9, W);
  else if (s === 1) { burst(a, x, y, 8, 8, 22, Y); burst(a, x, y, 8, 5, 16, W); }
  else if (s === 2) { burst(a, x, y, 8, 11, 23, O, 0.5); burst(a, x, y, 8, 8, 19, Y, 0.5); hole(a, x, y, 6); }
  else if (s < 5) for (let i = 0; i < 8; i++) { const g = (i + 0.5) * TAU / 8, c = Math.cos(g), n = Math.sin(g), r0 = s === 3 ? 13 : 20, r1 = s === 3 ? 22 : 23; thick(a, [[x + R(c * r0), y + R(n * r0)], [x + R(c * r1), y + R(n * r1)]], s === 3 && i % 2 ? 2 : 1, s === 3 ? Y : O); }
  return a.px;
}

function speedLines(t) {
  const a = new Art(64, 48), s = step(t, 6), C = T('#ffffff', '#bfe6ff', '#6aa8f0');
  [[3, 22, 0, 2], [8, 12, 40, 1], [14, 30, 64, 2], [19, 14, 20, 1], [24, 26, 80, 2], [29, 10, 48, 1], [34, 24, 8, 2], [39, 16, 72, 1], [44, 20, 32, 2]].forEach(([y, len, off, th]) => {
    const x = 80 - ((s * 16 + off) % 96);
    a.rect(x + 6, y, len - 6, th, C[2]); a.rect(x + 2, y, R(len / 2), th, C[1]); a.rect(x, y, 5, th, C[0]);
  });
  return a.px;
}

function lightning(t) {
  const a = new Art(48, 64), s = step(t, 10), Y = FIRE[0], B = T('#ffffff', '#a8d4ff', '#5a8cf0');
  const P = [[27, 0], [20, 12], [28, 20], [17, 34], [25, 42], [20, 59]], Q = [[27, 0], [23, 10], [17, 22], [26, 30], [18, 44], [20, 59]], BR = [[28, 20], [37, 27], [35, 37]];
  const flash = (rx, c, c2) => { ell(a, 20, 59, rx, 3, 9, c); ell(a, 20, 59, rx - 4, 1, 9, c2); };
  if (s === 0) thick(a, P.slice(0, 4), 1, W);
  else if (s === 1) { thick(a, BR, 2, Y); thick(a, P, 5, Y); thick(a, P, 3, W); flash(9, Y, W); }
  else if (s === 2) { thick(a, BR, 1, B[1]); thick(a, P, 3, B[1]); thick(a, P, 1, W); flash(13, Y, W); for (const [x, y] of [[4, 52], [36, 51], [9, 47], [31, 46]]) a.rect(x, y, 2, 2, Y); }
  else if (s === 3) { thick(a, Q, 3, Y); thick(a, Q, 1, W); flash(11, B[1], W); }
  else if (s === 4) { thick(a, P.slice(1, 3), 1, B[2]); thick(a, P.slice(3, 5), 1, B[2]); flash(7, B[2], B[1]); for (const [x, y] of [[2, 48], [39, 46], [7, 41], [33, 40]]) a.rect(x, y, 2, 2, B[1]); }
  else if (s === 5) for (const [x, y] of [[1, 46], [41, 44], [6, 37], [35, 36], [20, 57]]) a.put(x, y, B[2]);
  return a.px;
}

const WATER = T('#bfe6ff', '#5fb0f0', '#2f6fc0');
function rainSplash(t) {
  const a = new Art(48, 48), s = step(t, 12), [L, M, D] = WATER, cx = 24, gy = 39;
  const ball = (x, y, r) => { disc(a, x, y, r, D); disc(a, x - 1, y - 1, r - 1, M); if (r > 2) disc(a, x - 1, y - 2, r - 3, L); else a.put(x - 1, y - 1, L); a.put(x - (r > 2 ? 2 : 1), y - (r > 2 ? 3 : 1), W); };
  const ring = (rx, th, c, c2, keep) => { const ry = Math.max(1, rx >> 2); ell(a, cx, gy + 3, rx, ry, th, c2, keep); ell(a, cx, gy + 2, rx, ry, th, c, keep); };
  if (s < 3) {                                                       // one fat drop falling
    const y = [7, 21, 34][s];
    for (let i = 1; i <= 9; i++) { const hw = Math.max(1, 4 - (i >> 1)); a.rect(cx - hw + 1, y - 3 - i, hw * 2 - 1, 1, M); a.put(cx - hw + 1, y - 3 - i, L); if (hw > 1) a.put(cx + hw - 1, y - 3 - i, D); }
    ball(cx, y, 4);
    return a.px;
  }
  if (s > 9) return a.px;
  if (s === 3) { ring(7, 2, L, M); ell(a, cx, gy, 8, 3, 99, M); ell(a, cx - 1, gy - 1, 6, 2, 99, L); a.rect(cx - 4, gy - 3, 6, 1, W); for (const m of [-1, 1]) { a.rect(cx + m * 10 - 1, gy - 3, 2, 2, L); a.rect(cx + m * 12 - 1, gy - 5, 2, 2, W); } return a.px; }
  const k = s - 3;
  if (s < 9) ring(5 + k * 4 - (k > 4 ? k - 4 : 0), s < 8 ? 2 : 1, s < 6 ? L : s < 8 ? M : D, s < 6 ? M : D, s === 8 ? (x) => (x + 48 >> 2) % 3 !== 0 : null);
  else ring(22, 1, D, D, (x) => (x + 48 >> 2) % 3 === 1);
  if (s > 4 && s < 8) ring(k * 3 - 3, 1, s < 7 ? L : M, M);
  const V = [[-11, 10], [-6, 14], [0, 17], [6, 14], [11, 10]], at = (i, q) => [R(cx + V[i][0] * (0.55 + 0.45 * q)), R(gy - V[i][1] * q + 3 * q * q)];
  if (k < 4) V.forEach(([vx], i) => {                                // the crown: five prongs, sinking back
    const [tx, ty] = at(i, 1), f = [1, 0.6, 0.25][k - 1], bx = R(cx + vx * 0.6), ex = R(bx + (tx - bx) * f), ey = R(gy + (ty - gy) * f);
    thick(a, [[bx + 1, gy + 1], [ex + 1, ey]], k < 2 ? 3 : 2, i > 2 ? D : M); thick(a, [[bx, gy + 1], [ex, ey]], k < 2 ? 3 : 2, i < 2 ? L : M); if (k < 3) thick(a, [[bx - 1, gy], [ex - 1, ey]], 1, i < 3 ? W : L);
  });
  V.forEach((v, i) => {                                              // five thick droplets thrown off it
    const [x, y] = at(i, k);
    if (y < gy) ball(x, y, k < 4 || i === 2 ? 2 : 1); else if (at(i, k - 1)[1] < gy) { a.rect(x - 2, gy + 1, 5, 1, W); a.rect(x - 1, gy - 1, 3, 2, L); }
  });
  return a.px;
}

function waterSplash(t) {
  const a = new Art(56, 56), s = step(t, 12), [L, M, D] = WATER, gy = 45;
  if (s > 9) return a.px;
  const rx = 6 + s * 2, keep = s > 6 ? (x) => (x + 60 >> 2) % 2 === 0 : null;
  ell(a, 28, gy + 2, rx, Math.max(1, rx >> 2), s < 3 ? 2 : 1, s < 5 ? L : s < 8 ? M : D, keep); if (s > 2 && s < 8) ell(a, 28, gy + 2, rx - 7, Math.max(1, (rx - 7) >> 2), 1, M);
  const h = [6, 19, 29, 33, 24, 12, 4][s] || 0, w = [4, 4, 4, 3, 2, 2, 1][s] || 0;
  if (h) {                                                           // the column thrown up in the middle
    for (let i = 0; i < h; i++) { const hw = i > h - 4 ? Math.max(1, w - (i - h + 4)) : w + (i < 3 ? 2 - i : 0), y = gy + 1 - i; a.rect(28 - hw, y, hw * 2, 1, M); a.rect(28 - hw, y, Math.max(1, hw >> 1), 1, L); a.put(28 + hw - 1, y, D); }
    if (s > 0 && s < 4) { disc(a, 28, gy - h + 1, w + 1, M); disc(a, 27, gy - h, w - 1, L); a.put(26, gy - h - 1, W); }
    if (h > 12) a.rect(27 - w + 1, gy - h + 6, 1, h - 14, W);
  }
  if (s > 0 && s < 6) for (const m of [-1, 1]) {                    // the crown either side
    const ch = [0, 9, 14, 12, 7, 3][s], cx = 28 + m * (5 + s * 2);
    for (let i = 0; i < ch; i++) { const x = cx + m * R(i * i / 22); a.rect(x - 1, gy + 1 - i, i > ch - 3 ? 2 : 3, 1, m < 0 ? L : M); if (m > 0) a.put(x + 1, gy + 1 - i, D); }
  }
  if (s > 1) [[-5, 10], [-3, 13], [0, 15], [3, 13], [5, 10], [-8, 7], [8, 7]].forEach(([vx, vy], i) => {   // droplets
    const k = s - 1, x = R(28 + vx * k * 0.8), y = R(gy - vy * k + 1.55 * k * k);
    if (y < gy) { disc(a, x, y, i === 2 ? 2 : 1, i % 2 ? M : L); a.put(x - 1, y - 1, W); } else if (y < gy + 14 && s < 9) a.rect(x - 1, gy + 1, 3, 1, W);
  });
  return a.px;
}

const bubble = (a, x, y, r, [l, m, d], hl) => {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = i * i + j * j; if (q <= r * r + r * 0.6 && q > (r - 1) * (r - 1) + (r - 1) * 0.6) a.put(x + i, y + j, i + j < -r * 0.5 ? l : i + j > r * 0.7 ? d : m); }
  if (r > 2) { a.put(x - R(r * 0.45), y - R(r * 0.45), hl); if (r > 4) { a.put(x - R(r * 0.45) + 1, y - R(r * 0.45) - 1, hl); a.put(x + R(r * 0.4), y + R(r * 0.4), d); } }
};
const pop = (a, x, y, r, c) => { for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { a.put(x + dx * (r - 1), y + dy * (r - 1), c); a.put(x + dx * r, y + dy * r, c); } for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.put(x + dx * (r + 2), y + dy * (r + 2), c); };
function bubbles(t) {
  const a = new Art(48, 56), s = step(t, 12), C = T('#e8f8ff', '#8fd0f8', '#4a90d8');
  [[9, 5, 0], [20, 3, 5], [30, 6, 2], [41, 4, 8], [24, 2, 10], [14, 3, 7]].forEach(([x0, r0, ph]) => {
    const k = (s + ph) % 12, y = 49 - k * 4, x = x0 + [0, 1, 1, 0, -1, -1][k % 6], r = k === 0 ? Math.max(1, r0 - 2) : k === 1 ? r0 - 1 : r0;
    if (k < 10) bubble(a, x, y, r, C, W); else if (k === 10) pop(a, x, y + 2, r0, C[0]);
  });
  return a.px;
}

const HEART = T('#ffa3c0', '#ff4f7e', '#b81f55');
const heart = (a, cx, cy, n, [l, m, d]) => {
  if (n <= 1) { a.put(cx - 1, cy - 1, m); a.put(cx + 1, cy - 1, m); a.rect(cx - 1, cy, 3, 1, m); a.put(cx, cy + 1, d); return; }
  if (n === 2) { a.rect(cx - 2, cy - 2, 2, 1, l); a.rect(cx + 1, cy - 2, 2, 1, m); a.rect(cx - 3, cy - 1, 7, 2, m); a.put(cx - 2, cy - 1, l); a.rect(cx - 2, cy + 1, 5, 1, m); a.rect(cx - 1, cy + 2, 3, 1, m); a.put(cx, cy + 3, d); a.rect(cx + 3, cy - 1, 1, 2, d); a.put(cx + 2, cy + 1, d); a.put(cx + 1, cy + 2, d); return; }
  const k = n / 1.15;
  for (let j = -n - 2; j <= n + 2; j++) for (let i = -n - 2; i <= n + 2; i++) { const X = i / k, Y = -j / k + 0.15, q = X * X + Y * Y - 1; if (q * q * q - X * X * Y * Y * Y <= 0) a.put(cx + i, cy + j, i + j > n * 0.75 ? d : m); }
  const q = Math.max(1, R(n * 0.22)); a.rect(cx - R(n * 0.62), cy - R(n * 0.62), q + 1, q, l); a.rect(cx - R(n * 0.62) - 1, cy - R(n * 0.62) + 1, q, q, l);
};
function heartBurst(t) {
  const a = new Art(56, 56), s = step(t, 12), x = 28, y = 28;
  if (s > 3 && s < 9) for (let i = 0; i < 6; i++) {
    const g = i * TAU / 6 - Math.PI / 2, d = [13, 18, 22, 24, 25][s - 4], hx = x + R(Math.cos(g) * d), hy = y + R(Math.sin(g) * d * 0.92) + (s - 4);
    if (s < 8) heart(a, hx, hy, s < 6 ? 2 : s < 7 ? 2 : 1, HEART); else a.put(hx, hy, HEART[2]);
  }
  if (s === 3) ell(a, x, y, 17, 17, 2, W, (i, j) => Math.abs(Math.abs(i) - Math.abs(j)) > 5);
  if (s === 4) for (let i = 0; i < 6; i++) { const g = (i + 0.5) * TAU / 6 - Math.PI / 2; a.rect(x + R(Math.cos(g) * 21), y + R(Math.sin(g) * 21), 2, 2, W); }
  const n = [2, 6, 11, 13, 10, 6, 0][s] || 0;
  if (s < 6) heart(a, x, y + (s < 2 ? 0 : 1), n, s === 1 ? [W, HEART[0], HEART[1]] : HEART);
  return a.px;
}

function confetti(t) {
  const a = new Art(56, 56), s = step(t, 12), ox = 28, oy = 49;
  const C = [T('#ff7a9a', '#c93a66'), T('#ffd84a', '#c9952a'), T('#5fd0ff', '#2f86c8'), T('#7fe07a', '#3a9a4f'), T('#c79bff', '#7a4fd0'), T('#ffa04a', '#c9602a')];
  if (s > 9) return a.px;
  if (s === 0) { burst(a, ox, oy - 2, 8, 3, 9, C[1][0], 0.5); burst(a, ox, oy - 2, 8, 2, 6, W, 0.5); disc(a, ox, oy - 2, 3, W); return a.px; }
  // three arcs of a fan: ribbons outside, big squares in the middle, small bits inside
  const RING = [[6, 1, 0], [7, 0.7, 1], [6, 0.42, 2]];
  let n = 0;
  for (const [count, far, kind] of RING) for (let i = 0; i < count; i++, n++) {
    const g = -Math.PI * (0.09 + 0.82 * (i + (kind === 1 ? 0.5 : kind ? 0.8 : 0.5)) / (count + (kind ? 0.6 : 0))), reach = (24 + 23 * Math.abs(Math.sin(g)) ** 1.5) * far, col = C[(i + kind * 2) % 6];
    const d = reach * (1 - 0.58 ** s), x = R(ox + Math.cos(g) * d * (1 + s * 0.012)), y = R(oy + Math.sin(g) * d + 0.27 * s * s), tw = (s + i + kind) % 2;
    if (s === 1) { thick(a, [[R(ox + Math.cos(g) * d * 0.35), R(oy + Math.sin(g) * d * 0.35)], [x, y]], kind === 2 ? 2 : 3, col[0]); continue; }
    if (s > 6 && hash(n, 7) < (s - 6) * 0.27) continue;              // thinning out as it falls
    if (kind === 0) {                                                // a ribbon, twisting between two shapes
      if (tw) { a.rect(x - 3, y - 1, 4, 2, col[0]); a.rect(x, y, 3, 2, col[1]); }
      else { a.rect(x - 1, y - 3, 2, 4, col[0]); a.rect(x, y, 2, 3, col[1]); }
    } else if (kind === 1) {
      if (tw) { a.rect(x - 2, y - 2, 5, 5, col[0]); a.rect(x - 2, y + 2, 5, 1, col[1]); a.rect(x + 2, y - 1, 1, 4, col[1]); }
      else { a.rect(x - 2, y - 1, 5, 3, col[0]); a.rect(x - 2, y + 1, 5, 1, col[1]); }
    } else { a.rect(x - 1, y - 1, 3, tw ? 2 : 3, col[0]); a.rect(x - 1, y + (tw ? 0 : 1), 3, 1, col[1]); }
  }
  if (s === 1) { burst(a, ox, oy - 2, 8, 2, 5, C[1][0], 0.5); disc(a, ox, oy - 2, 2, W); }
  return a.px;
}

function starTrail(t) {
  const a = new Art(64, 40), s = step(t, 14), C = T('#fff6c8', '#ffd84a', '#ff9a2e', '#c9582a');
  const at = (k) => [8 + k * 7, 31 - R(22 * Math.sin(Math.PI * (4 + k * 7) / 57))];
  for (let j = 6; j >= 1; j--) { const k = s - j; if (k < 0 || k > 6) continue; const [x, y] = at(k), dy = j > 3 ? j - 3 : 0; if (j < 3) spark(a, x, y, 3 - j, C[1], C[2]); else a.rect(x, y + dy, j < 5 ? 2 : 1, j < 5 ? 2 : 1, j < 5 ? C[2] : C[3]); if (j === 2) a.rect(x - 4, y + 3, 1, 1, C[2]); }
  if (s < 7) { const [x, y] = at(s), tw = 0.25 + (s % 2) * 0.1; burst(a, x, y, 5, s ? 3 : 2, s ? 7 : 4, C[1], tw); burst(a, x, y, 5, s ? 2 : 1, s ? 4 : 2, C[0], tw); a.put(x, y, W); }
  else if (s < 9) { const [x, y] = at(6); spark(a, x, y, s === 7 ? 4 : 2, s === 7 ? W : C[1], s === 7 ? C[1] : C[2]); if (s === 8) for (const [dx, dy] of [[-6, -5], [6, -4], [-5, 6], [7, 5]]) a.put(x + dx, y + dy, C[1]); }
  return a.px;
}

function magicSwirl(t) {
  const a = new Art(56, 56), s = step(t, 8), C = T('#ffffff', '#f6b6ff', '#b46bf0', '#6a3fc0'), LEN = 2.5, turn = s * TAU / 16;
  const head = (arm, back = 0) => { const g = turn + arm * Math.PI - back; return [28 + R(Math.cos(g) * 19), 28 + R(Math.sin(g) * 19)]; };
  // two comet ribbons: four pixels wide at the head, thinning and curling inward along the tail
  for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) for (let arm = 0; arm < 2; arm++) {
    let b = (turn + arm * Math.PI - Math.atan2(y - 28, x - 28)) % TAU; if (b < 0) b += TAU;
    if (b > LEN) continue;
    const q = b / LEN, d = Math.hypot(x - 28, y - 28) - (19 - 8 * q * q), w = 2.6 - 2.2 * q;
    if (Math.abs(d) > w) continue;
    a.put(x, y, q > 0.72 ? C[3] : q > 0.3 ? (d < -w + 1.2 && q < 0.6 ? C[3] : C[2]) : d > w - 1.3 ? C[0] : C[1]);
  }
  for (let arm = 0; arm < 2; arm++) {
    const [x, y] = head(arm), big = (s + arm) % 2;
    disc(a, x, y, 2, C[1]); disc(a, x, y, 1, C[0]);
    spark(a, x, y, big ? 4 : 3, C[0], C[1]); if (big) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) a.rect(x + dx * 2 - (dx > 0 ? 1 : 0), y + dy * 2 - (dy > 0 ? 1 : 0), dx ? 2 : 1, dy ? 2 : 1, C[0]);
    const [ox, oy] = [28 + R(Math.cos(turn + arm * Math.PI - 0.5) * 25), 28 + R(Math.sin(turn + arm * Math.PI - 0.5) * 25)];
    spark(a, ox, oy, big ? 1 : 2, C[0], C[1]);                       // a sparkle shed just behind each head
  }
  spark(a, 28, 28, [2, 3, 2, 1][s % 4], C[0], C[1]);
  return a.px;
}

function shieldBubble(t) {
  const a = new Art(56, 56), s = step(t, 8), C = T('#d8f6ff', '#5fd0ff', '#2a86d8'), r = [21, 23, 25, 24, 23, 22, 21, 21][s], x = 28, y = 28;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const q = i * i + j * j, out = q <= r * r + r * 0.6, th = s === 2 ? 3 : 2, inn = q <= (r - th) * (r - th) + (r - th) * 0.6;
    if (out && !inn) a.put(x + i, y + j, i + j > r * 0.75 ? C[2] : i + j < -r * 0.9 ? C[0] : C[1]);
  }
  ell(a, x, y, r - 5, r - 5, 1, W, (i, j) => i < -5 && j < -5 && i + j < -r);                   // the shine, upper left
  ell(a, x, y, r - 5, r - 5, 1, C[2], (i, j) => i > 8 && j > 8);                                // and its echo, lower right
  if (s === 1 || s === 2) ell(a, x, y, r - (s === 1 ? 8 : 5), r - (s === 1 ? 8 : 5), 1, C[0], (i, j) => (Math.abs(i) > 6) !== (Math.abs(j) > 6) ? false : Math.abs(i) > 6);   // the pulse passing outward
  const g = s * TAU / 8 - 0.6; spark(a, x + R(Math.cos(g) * (r - 1)), y + R(Math.sin(g) * (r - 1)), 2, W, C[0]);
  return a.px;
}

function healPlus(t) {
  const a = new Art(48, 56), s = step(t, 12), C = T('#d2ffd8', '#5fe07a', '#1f9a4f');
  [[10, 1, 0], [24, 1, 4], [37, 1, 8], [17, 0, 9], [31, 0, 1], [42, 0, 5], [6, 0, 6]].forEach(([x, big, ph]) => {
    const k = (s + ph) % 12, y = 49 - k * 4;
    if (k > 10) return;
    if (k === 10) { a.put(x, y, C[2]); return; }
    if (big && k < 8) { a.rect(x - 1, y - 4, 3, 9, C[1]); a.rect(x - 4, y - 1, 9, 3, C[1]); a.rect(x - 1, y - 4, 3, 1, C[0]); a.rect(x - 4, y - 1, 3, 1, C[0]); a.rect(x - 1, y - 4, 1, 4, C[0]); a.rect(x - 4, y - 1, 1, 3, C[0]); a.rect(x + 1, y + 2, 1, 3, C[2]); a.rect(x - 1, y + 4, 3, 1, C[2]); a.rect(x + 2, y + 1, 3, 1, C[2]); a.rect(x + 4, y - 1, 1, 3, C[2]); a.rect(x - 4, y + 1, 3, 1, C[2]); a.put(x - 1, y - 1, W); }
    else if (k < 8) { plus(a, x, y, 2, 1, C[1]); a.put(x, y, W); a.put(x + 2, y, C[2]); a.put(x, y + 2, C[2]); }
    else plus(a, x, y, 1, 1, k === 8 ? C[1] : C[2]);
  });
  return a.px;
}

function poisonBubbles(t) {
  const a = new Art(48, 56), s = step(t, 12), C = T('#e2a6ff', '#a64fe0', '#5e2a99'), HL = [246, 224, 255], G = [168, 240, 96];
  const blob = (x, y, r) => { disc(a, x, y, r, C[1]); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6 && i + j > r * 0.6) a.put(x + i, y + j, C[2]); if (r > 1) { a.put(x - R(r * 0.5), y - R(r * 0.5), HL); if (r > 3) a.put(x - R(r * 0.5) + 1, y - R(r * 0.5) - 1, HL); } };
  [[12, 4, 0], [25, 6, 4], [37, 3, 8], [19, 2, 10], [32, 2, 6]].forEach(([x0, r, ph]) => {
    const k = (s + ph) % 12, y = 46 - k * 5 + (k > 4 ? (k - 4) * 2 : 0), x = x0 + [0, 1, 0, -1][k % 4];
    if (k < 7) blob(x, k === 0 ? 47 : y, k === 0 ? Math.max(1, r - 2) : r);
    else if (k === 7) { pop(a, x, y + 3, r, C[0]); a.rect(x, y + 3, 2, 2, G); }
    else if (k === 8) for (const [dx, dy] of [[-r - 3, 2], [r + 3, 3], [0, -r - 2]]) a.put(x + dx, y + 6 + dy, G);
  });
  const w = [0, 1, 0, -1][s % 4];                                     // the pool they rise from
  for (let i = -20; i <= 20; i++) { const hgt = R(4 * Math.sqrt(1 - (i / 20.5) ** 2)), top = 51 - hgt + (Math.abs(i) > 6 && Math.abs(i) < 15 ? w * (i < 0 ? 1 : -1) : 0); a.rect(24 + i, top, 1, 54 - top, C[1]); a.put(24 + i, top, C[0]); a.rect(24 + i, 52, 1, 2, C[2]); }
  cut(a, [4, 53], [44, 53], [4, 52], [44, 52], [5, 53], [43, 53]); a.rect(10, 50, 4, 1, HL); a.rect(30 + w, 51, 3, 1, G);
  return a.px;
}

const ICE = T('#e6f8ff', '#8fd6f8', '#3f8ed0');
// one ice spike from (bx, by) to (tx, ty), grown to `g` of its length
const spike = (a, bx, by, tx, ty, hw, g) => {
  const ex = bx + (tx - bx) * g, ey = by + (ty - by) * g, tall = Math.abs(ty - by) >= Math.abs(tx - bx), n = R(tall ? Math.abs(ey - by) : Math.abs(ex - bx));
  for (let i = 0; i <= n; i++) {
    const u = n ? i / n : 0, w = Math.max(0, R(hw * g * (u < 0.18 ? 0.55 + u * 2.5 : (1 - u) / 0.82))), x = R(bx + (ex - bx) * u), y = R(by + (ey - by) * u);
    for (let k = -w; k <= w; k++) { const c = k < 0 ? (k === -w && w > 1 ? W : ICE[0]) : k === 0 ? ICE[0] : k === w && w > 1 ? ICE[2] : ICE[1]; if (tall) a.put(x + k, y, c); else a.put(x, y + k, c); }
  }
  return [R(ex), R(ey)];
};
function freeze(t) {
  const a = new Art(56, 56), s = step(t, 12), SP = [[5, 38, 4, 0.8], [51, 40, 4, 0.7], [13, 17, 5, 0.9], [43, 20, 5, 1], [28, 5, 7, 1.1]];
  if (s < 9) {
    const tips = SP.map(([tx, ty, hw, sp]) => spike(a, 28, 52, tx, ty, hw, Math.min(1, [0.25, 0.55, 0.85, 1, 1, 1, 1, 1, 1][s] * (s < 3 ? sp : 1))));
    a.rect(20, 51, 17, 3, ICE[1]); a.rect(20, 51, 17, 1, ICE[0]); a.rect(22, 53, 13, 1, ICE[2]); cut(a, [20, 53], [36, 53]);
    if (s > 3) { const [x, y] = tips[[4, 2, 3, 4, 0][s - 4]]; spark(a, x, y + (s === 4 || s === 7 ? 3 : 2), s === 8 ? 1 : 3, W, ICE[0]); }
    if (s === 8) for (const [x0, y0, x1, y1] of [[28, 14, 25, 24], [25, 24, 29, 32], [18, 26, 21, 34], [38, 28, 35, 36]]) thick(a, [[x0, y0], [x1, y1]], 1, ICE[2]);   // it cracks
  } else if (s < 11) {
    SP.forEach(([tx, ty], i) => { for (let j = 0; j < 3; j++) { const u = 0.35 + j * 0.3, k = s - 8, x = R(28 + (tx - 28) * u * (1 + k * 0.18) + (j - 1) * k * 2), y = R(52 + (ty - 52) * u + k * k * 3 - k * 2); if (s === 9 || (i + j) % 2) { a.rect(x - 1, y, 3, 1, ICE[j % 2]); a.put(x, y - 1, s === 9 ? W : ICE[0]); a.put(x, y + 1, ICE[2]); } } });
    if (s === 9) a.rect(22, 52, 13, 2, ICE[2]);
  }
  return a.px;
}

function zap(t) {
  const a = new Art(56, 40), s = step(t, 6), C = T('#ffffff', '#8fe8ff', '#2fa8f0');
  const V = [[-7, 6, -4, 8, -5], [5, -8, 7, -3, 6], [-3, 9, -9, 4, -7], [8, -4, 3, -9, 4]][[0, 1, 2, 0, 3, 1][s]], xs = [14, 21, 28, 35, 42];
  const P = [[7, 20], ...xs.map((x, i) => [x + (s % 2 ? 1 : -1), 20 + V[i]]), [49, 20]];
  if (s !== 3) thick(a, P, 3, s === 5 ? C[2] : C[1]);
  thick(a, P, 1, C[0]);
  if (s !== 3) { const [bx, by] = P[2 + (s % 3)], d = V[(s % 3) + 1] > 0 ? 1 : -1; thick(a, [[bx, by], [bx + 4, by + d * 5], [bx + 2, by + d * 9]], 1, C[1]); }   // a stray fork
  for (const [x, m] of [[7, 0], [49, 1]]) { const n = [3, 2, 4, 1, 3, 2][(s + m * 2) % 6]; disc(a, x, 20, n > 2 ? 3 : 2, C[2]); spark(a, x, 20, n, C[0], C[1]); }
  [[18, 6], [38, 33], [30, 5], [24, 34]].forEach(([x, y], i) => { if ((s + i) % 3 === 0) a.rect(x, y, 2, 2, C[1]); });
  return a.px;
}

function glitch(t) {
  const a = new Art(56, 48), s = step(t, 8), CY = [64, 232, 255], MG = [255, 64, 168], DK = [36, 28, 64];
  for (let i = 0; i < 7; i++) {
    const h = 2 + 2 * Math.floor(hash(s, i + 9) * 3), y = 2 * Math.floor(hash(s, i) * (46 - h) / 2) + 1, w = 8 + 2 * Math.floor(hash(s + 3, i) * 16), x = 2 + 2 * Math.floor(hash(s + 7, i) * (50 - w) / 2), kind = Math.floor(hash(s * 5 + 1, i) * 5);
    if (kind === 0) { a.rect(x - 2, y, w, h, CY); a.rect(x + 2, y, w, h, MG); a.rect(x, y, w, h, W); }
    else if (kind === 1) { a.rect(x, y, w, h, CY); a.rect(x + w - 4, y, 4, h, W); }
    else if (kind === 2) { a.rect(x, y, w, h, MG); a.rect(x, y, 4, h, DK); }
    else if (kind === 3) { for (let j = 0; j < h; j += 2) for (let k = 0; k < w; k += 2) a.rect(x + k, y + j, 2, 2, (j + k) % 4 ? DK : W); }
    else { a.rect(x, y, w, 2, W); a.rect(x + 4, y + 2, w, 2, CY); }
  }
  return a.px;
}

function spinner(t) {
  const a = new Art(40, 40), s = step(t, 8), C = T('#ffffff', '#9fe8ff', '#4fb0f0', '#2a5fa8');
  [[0, -13], [9, -9], [13, 0], [9, 9], [0, 13], [-9, 9], [-13, 0], [-9, -9]].forEach(([dx, dy], k) => {
    const age = (s - k + 8) % 8, x = 20 + dx, y = 20 + dy;
    if (age === 0) { a.rect(x - 3, y - 3, 7, 7, C[1]); a.rect(x - 2, y - 2, 5, 5, C[0]); }
    else if (age < 3) { a.rect(x - 2, y - 2, 5, 5, C[age]); a.rect(x - 2, y - 2, 5, 1, C[age - 1]); a.rect(x - 2, y - 2, 1, 5, C[age - 1]); }
    else a.rect(x - 1, y - 1, 3, 3, age < 5 ? C[2] : C[3]);
  });
  return a.px;
}

export const PIECES = [
  { id: 'fx-explosion', name: 'Explosion', kind: 'effects', w: 56, h: 56, at: 0.5, draw: explosion },
  { id: 'fx-smoke-puff', name: 'Smoke puff', kind: 'effects', w: 48, h: 48, at: 0.5, draw: smokePuff },
  { id: 'fx-dust-cloud', name: 'Dust cloud', kind: 'effects', w: 64, h: 32, at: 0.5, draw: dustCloud },
  { id: 'fx-fire-burst', name: 'Fire burst', kind: 'effects', w: 48, h: 56, at: 0.5, draw: fireBurst },
  { id: 'fx-coin-burst', name: 'Coin burst', kind: 'effects', w: 56, h: 56, at: 0.5, draw: coinBurst },
  { id: 'fx-level-up', name: 'Level-up ring', kind: 'effects', w: 56, h: 56, at: 0.67, draw: levelUp },
  { id: 'fx-sparkles', name: 'Sparkle cluster', kind: 'effects', w: 48, h: 48, draw: sparkles },
  { id: 'fx-hit-impact', name: 'Hit impact', kind: 'effects', w: 48, h: 48, at: 0.17, draw: hitImpact },
  { id: 'fx-speed-lines', name: 'Speed lines', kind: 'effects', w: 64, h: 48, draw: speedLines },
  { id: 'fx-lightning', name: 'Lightning strike', kind: 'effects', w: 48, h: 64, at: 0.17, draw: lightning },
  { id: 'fx-rain-splash', name: 'Rain splash', kind: 'effects', w: 48, h: 48, at: 0.84, draw: rainSplash },
  { id: 'fx-water-splash', name: 'Water splash', kind: 'effects', w: 56, h: 56, at: 0.5, draw: waterSplash },
  { id: 'fx-bubbles', name: 'Bubbles rising', kind: 'effects', w: 48, h: 56, draw: bubbles },
  { id: 'fx-heart-burst', name: 'Heart burst', kind: 'effects', w: 56, h: 56, at: 0.5, draw: heartBurst },
  { id: 'fx-confetti', name: 'Confetti pop', kind: 'effects', w: 56, h: 56, at: 0.5, draw: confetti },
  { id: 'fx-star-trail', name: 'Star trail', kind: 'effects', w: 64, h: 40, at: 0.67, draw: starTrail },
  { id: 'fx-magic-swirl', name: 'Magic swirl', kind: 'effects', w: 56, h: 56, draw: magicSwirl },
  { id: 'fx-shield-bubble', name: 'Shield bubble', kind: 'effects', w: 56, h: 56, draw: shieldBubble },
  { id: 'fx-heal', name: 'Heal', kind: 'effects', w: 48, h: 56, draw: healPlus },
  { id: 'fx-poison-bubbles', name: 'Poison bubbles', kind: 'effects', w: 48, h: 56, draw: poisonBubbles },
  { id: 'fx-freeze', name: 'Freeze crystals', kind: 'effects', w: 56, h: 56, at: 0.67, draw: freeze },
  { id: 'fx-zap', name: 'Electric zap', kind: 'effects', w: 56, h: 40, draw: zap },
  { id: 'fx-glitch', name: 'Glitch blocks', kind: 'effects', w: 56, h: 48, draw: glitch },
  { id: 'fx-spinner', name: 'Loading spinner', kind: 'effects', w: 40, h: 40, draw: spinner },
];
