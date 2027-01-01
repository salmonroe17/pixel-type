// Characters, all drawn by code. Two kinds:
//   bodies: faceless side-on figures (men, women, robots) posed by a small skeleton, with moves;
//   faces: head-and-shoulders portraits with reactions, for dialogue over a subtitle.
// Both return { w, h, data } where data is RGBA, see-through where nothing is drawn.
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tone = (c, f) => c.map((v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))));
const rad = (d) => (d * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

export const SKINS = ['#ffd9b8', '#f2c09a', '#d9a06e', '#b87a4a', '#8a5a36', '#5e3b24'];
export const HAIR_COLOURS = ['#2a1c18', '#6a3f22', '#c98a3a', '#f2d060', '#e0452f', '#f4f0ff', '#ff6fb5', '#4cc9f0', '#8a5cf0', '#3ddc97'];
export const CLOTH_COLOURS = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#3ddc97', '#4cc9f0', '#4a6cf0', '#b388ff', '#ff8fc7', '#f4f0ff', '#8a8fa8', '#3a3f5a', '#1c1830'];
export const BODIES = [{ id: 'man', name: 'Man' }, { id: 'woman', name: 'Woman' }, { id: 'robot', name: 'Robot' }];
export const HAIRS = [['short', 'Short'], ['spiky', 'Spiky'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['mohawk', 'Mohawk'], ['afro', 'Afro'], ['cap', 'Cap'], ['bald', 'Bald']].map(([id, name]) => ({ id, name }));
export const OUTFITS = [['tee', 'Tee and jeans'], ['hoodie', 'Hoodie'], ['dress', 'Dress'], ['suit', 'Suit'], ['armor', 'Armour'], ['gi', 'Fighter'], ['shorts', 'Shorts']].map(([id, name]) => ({ id, name }));
export const MOVES = [['idle', 'Idle'], ['walk', 'Walk'], ['run', 'Run'], ['jump', 'Jump'], ['punch', 'Punch'], ['kick', 'Kick'], ['attack', 'Sword'], ['hurt', 'Hit'], ['cheer', 'Cheer'], ['zoom', 'Zoom in']].map(([id, name]) => ({ id, name }));
export const MOVE_SECONDS = { idle: 1.2, walk: 0.9, run: 0.55, jump: 1, punch: 0.7, kick: 0.8, attack: 0.8, hurt: 0.8, cheer: 0.7, zoom: 2.2,
  guard: 0.8, block: 0.6, dodge: 0.7, uppercut: 0.7, spinkick: 0.8, flip: 0.9, backflip: 0.9, knockdown: 0.9, down: 1.6, getup: 1.3, stagger: 0.9, tired: 1.3, kneel: 1.5 };
// Fight moves, used by Pixel Cinema's fight scene (not listed in MOVES, so the Characters tab does not show them):
// guard, block, dodge, uppercut, spinkick, flip, backflip, knockdown, down, getup, stagger, tired, kneel.

export const VIEWS = [{ id: 'side', name: 'Side' }, { id: 'front', name: 'Front' }, { id: 'back', name: 'Back' }];
export const BODY_W = 64, BODY_H = 60;
const INK = [28, 22, 52];
// A dark line round the whole shape, so it reads on any background.
function outline(data, W, H) {
  const src = data.slice(), solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src[(y * W + x) * 4 + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) { const i = (y * W + x) * 4; data[i] = INK[0]; data[i + 1] = INK[1]; data[i + 2] = INK[2]; data[i + 3] = 255; }
}
const GROUND = 55, HIP_X = 28;

// Angles are degrees: 0 hangs straight down, positive swings towards the way the figure faces (right).
function pose(move, t) {
  const c = t * Math.PI * 2, s = Math.sin(c);
  const P = { lean: 2, air: 0, x: 0, sF: 8, eF: 12, sB: -8, eB: 12, hF: 6, kF: 4, hB: -6, kB: 4, zoom: 1 };
  if (move === 'idle' || move === 'zoom') {
    P.bob = s > 0 ? 1 : 0; P.eF = 12 + s * 4; P.eB = 12 + s * 4;
    if (move === 'zoom') P.zoom = 1 + ease(span(t, 0.1, 0.45)) * 1.4 - ease(span(t, 0.85, 1)) * 1.4;
  } else if (move === 'walk' || move === 'run') {
    const run = move === 'run', A = run ? 46 : 26;
    P.lean = run ? 14 : 4;
    P.hF = A * s; P.hB = -A * s;
    P.kF = (run ? 18 : 6) + (run ? 70 : 34) * Math.max(0, -Math.cos(c));
    P.kB = (run ? 18 : 6) + (run ? 70 : 34) * Math.max(0, Math.cos(c));
    P.sF = -A * 1.1 * s; P.sB = A * 1.1 * s; P.eF = P.eB = run ? 80 : 24;
    P.air = run ? Math.abs(Math.cos(c)) * 2 : 0;
  } else if (move === 'jump') {
    const down = ease(span(t, 0, 0.22)) - ease(span(t, 0.22, 0.32)), land = ease(span(t, 0.72, 0.8)) - ease(span(t, 0.8, 1)), up = span(t, 0.28, 0.74), crouch = Math.max(down, land);
    P.hF = 55 * crouch + (up > 0 && up < 1 ? 30 : 0); P.kF = 100 * crouch + (up > 0 && up < 1 ? 60 * Math.sin(up * Math.PI) : 0);
    P.hB = 40 * crouch + (up > 0 && up < 1 ? 5 : 0); P.kB = 90 * crouch + (up > 0 && up < 1 ? 40 * Math.sin(up * Math.PI) : 0);
    P.lean = 4 + 14 * crouch;
    P.sF = up > 0 && up < 1 ? 140 : -45 * crouch; P.sB = up > 0 && up < 1 ? -150 : -55 * crouch; P.eF = P.eB = 10;
    P.air = Math.sin(up * Math.PI) * 15;
  } else if (move === 'punch') {
    const wind = ease(span(t, 0, 0.25)), hit = ease(span(t, 0.25, 0.38)), back = ease(span(t, 0.6, 0.9));
    const out = hit - back;
    P.hF = 24; P.kF = 18; P.hB = -22; P.kB = 6;
    P.sF = lerp(lerp(20, -30, wind), 88, out); P.eF = lerp(lerp(100, 120, wind), 0, out);
    P.sB = 35; P.eB = 115; P.lean = 4 + out * 14; P.x = out * 3;
    if (t > 0.3 && t < 0.52) P.burst = 'fist';
  } else if (move === 'kick') {
    const wind = ease(span(t, 0, 0.28)), hit = ease(span(t, 0.28, 0.4)), back = ease(span(t, 0.62, 0.92));
    const out = hit - back;
    P.hB = -8; P.kB = 10;
    P.hF = lerp(lerp(6, 55, wind), 98, out) * (1 - back * 0.9 + (out > 0 ? back * 0.9 : 0)); P.kF = lerp(lerp(4, 100, wind), 0, out) * (1 - back);
    P.sF = 40; P.eF = 100; P.sB = -40; P.eB = 80; P.lean = 2 - out * 16;
    if (t > 0.33 && t < 0.55) P.burst = 'foot';
  } else if (move === 'attack') {
    const wind = ease(span(t, 0, 0.3)), cut = ease(span(t, 0.3, 0.45)), back = ease(span(t, 0.7, 1));
    P.hF = 26; P.kF = 20; P.hB = -24; P.kB = 6;
    P.sF = lerp(lerp(40, 175, wind), 35, cut) + back * 5; P.eF = lerp(20, 5, cut);
    P.sB = 20; P.eB = 90; P.lean = lerp(-4, 16, cut) * (1 - back); P.x = cut * 3 * (1 - back);
    P.sword = lerp(lerp(-20, -40, wind), 55, cut);
    if (t > 0.32 && t < 0.58) P.slash = span(t, 0.32, 0.58);
  } else if (move === 'hurt') {
    const hit = ease(span(t, 0, 0.12)) - ease(span(t, 0.45, 0.9));
    P.lean = 2 - 24 * hit; P.x = -5 * hit; P.sF = 8 - 70 * hit; P.sB = -8 - 90 * hit; P.eF = P.eB = 12 + 30 * hit;
    P.hF = 6 + 18 * hit; P.kF = 4 + 30 * hit; P.hB = -6 - 10 * hit; P.kB = 4 + 20 * hit;
    P.flash = t < 0.3 && Math.floor(t * 20) % 2 === 0;
  } else if (move === 'guard') {        // fighting stance, bouncing on the toes
    P.lean = 8; P.hF = 22; P.kF = 20; P.hB = -20; P.kB = 10; P.sF = 50; P.eF = 95 + s * 6; P.sB = 20; P.eB = 120; P.bob = s > 0 ? 1 : 0;
  } else if (move === 'block') {        // forearms up, rocked back by the blow
    const up = ease(span(t, 0, 0.15)), jolt = ease(span(t, 0.3, 0.4)) - ease(span(t, 0.4, 0.75));
    P.lean = 6 - 10 * jolt; P.x = -3 * jolt; P.hF = 26; P.kF = 30; P.hB = -24; P.kB = 14;
    P.sF = lerp(50, 88, up); P.eF = lerp(95, 128, up); P.sB = lerp(20, 76, up); P.eB = 126;
  } else if (move === 'dodge') {        // ducking under
    const d = ease(span(t, 0, 0.25)) - ease(span(t, 0.65, 1));
    P.lean = 8 + 38 * d; P.hF = 22 + 38 * d; P.kF = 20 + 76 * d; P.hB = -20 + 30 * d; P.kB = 10 + 82 * d;
    P.sF = 50 + 10 * d; P.eF = 95 + 20 * d; P.sB = 20 + 30 * d; P.eB = 120; P.nod = 2 * d;
  } else if (move === 'uppercut') {     // sink, then drive the fist up
    const wind = ease(span(t, 0, 0.3)), hit = ease(span(t, 0.3, 0.45)), back = ease(span(t, 0.7, 1)), out = hit - back, low = wind * (1 - hit);
    P.lean = 8 + 20 * low - 14 * out; P.hF = 22 + 30 * low; P.kF = 20 + 70 * low; P.hB = -20 + 10 * low; P.kB = 10 + 60 * low;
    P.sF = lerp(lerp(50, -20, wind), 165, out); P.eF = lerp(lerp(95, 110, wind), 15, out); P.sB = 30; P.eB = 115; P.air = out * 5; P.x = out * 3;
    if (t > 0.32 && t < 0.55) P.burst = 'fist';
  } else if (move === 'spinkick') {     // a high kick with the body thrown back
    const wind = ease(span(t, 0, 0.3)), hit = ease(span(t, 0.3, 0.42)), back = ease(span(t, 0.65, 0.95)), out = hit - back;
    P.lean = 4 - 26 * out; P.hF = lerp(lerp(10, 55, wind), 118, hit) * (1 - back) + 10 * back; P.kF = lerp(lerp(10, 100, wind), 0, hit) * (1 - back) + 10 * back;
    P.hB = -6; P.kB = 14; P.sF = 40 - 20 * out; P.eF = 90; P.sB = -50 * out; P.eB = 70; P.air = out * 3;
    if (t > 0.34 && t < 0.56) P.burst = 'foot';
  } else if (move === 'flip' || move === 'backflip') {   // a somersault in the air; the forward one ends in a kick
    const fwd = move === 'flip', tuck = Math.sin(Math.PI * span(t, 0.15, 0.8)), strike = fwd && t > 0.78 && t < 0.96;
    P.spin = (fwd ? 360 : -360) * ease(span(t, 0.12, 0.85)); P.lift = Math.sin(Math.PI * span(t, 0.08, 0.92)) * (fwd ? 19 : 16);
    P.hF = strike ? 82 : 20 + 70 * tuck; P.kF = strike ? 6 : 20 + 100 * tuck; P.hB = -10 + 70 * tuck; P.kB = 10 + 100 * tuck;
    P.sF = 40 + 40 * tuck; P.eF = 90; P.sB = 20 + 40 * tuck; P.eB = 100; P.lean = 6 + 10 * tuck;
    if (strike) P.burst = 'foot';
  } else if (move === 'knockdown') {    // thrown off the feet, landing flat on the back
    const fly = span(t, 0, 0.55), still = ease(span(t, 0.5, 0.85));
    P.spin = -90 * ease(span(t, 0.05, 0.5)); P.lift = t < 0.55 ? Math.sin(Math.PI * fly) * 9 : Math.sin(Math.PI * span(t, 0.55, 0.78)) * 2;
    P.sF = lerp(115, 10, still); P.eF = lerp(30, 10, still); P.sB = lerp(80, -5, still); P.eB = lerp(40, 10, still);
    P.hF = lerp(55, 12, still); P.kF = lerp(30, 18, still); P.hB = lerp(20, 0, still); P.kB = lerp(45, 5, still); P.lean = 0;
  } else if (move === 'down') {         // lying there, chest heaving
    P.spin = -90; P.lift = 0; P.lean = 0; P.sF = 10 + s * 4; P.eF = 10; P.sB = -5; P.eB = 10; P.hF = 12 + s * 3; P.kF = 18 + s * 4; P.hB = 0; P.kB = 5;
  } else if (move === 'getup') {        // rolling up to sit, then pushing up to the feet
    const sit = ease(span(t, 0, 0.42)), rise = ease(span(t, 0.42, 1));
    P.spin = lerp(lerp(-90, -32, sit), 0, rise); P.lift = 0; P.lean = 22 * sit * (1 - rise) + 8 * rise;
    P.hF = lerp(lerp(12, 82, sit), 22, rise); P.kF = lerp(lerp(18, 112, sit), 20, rise); P.hB = lerp(lerp(0, 70, sit), -20, rise); P.kB = lerp(lerp(5, 110, sit), 10, rise);
    P.sF = lerp(lerp(10, -40, sit), 50, rise); P.eF = lerp(10, 95, rise); P.sB = lerp(-30 * sit, 20, rise); P.eB = lerp(20, 120, rise);
  } else if (move === 'stagger') {      // reeling, off balance
    P.lean = -14 + s * 13; P.x = -2 + s * 3; P.hF = 12 + s * 16; P.kF = 18 + Math.max(0, s) * 20; P.hB = -16 + s * 14; P.kB = 14 + Math.max(0, -s) * 24; P.sF = -20 + s * 40; P.eF = 40; P.sB = -50 + s * 20; P.eB = 50; P.nod = -2 + s * 2;
  } else if (move === 'tired') {        // bent over, hands to the knees, heaving
    P.lean = 36 + s * 4; P.hF = 28; P.kF = 46; P.hB = -8; P.kB = 34; P.sF = 4; P.eF = 6; P.sB = -4; P.eB = 6; P.nod = 3 + s; P.bob = s > 0 ? 1 : 0;
  } else if (move === 'kneel') {        // down on one knee, spent
    P.lean = 12 + s * 3; P.hF = 88; P.kF = 88; P.hB = -22; P.kB = 68; P.sF = 24 + s * 2; P.eF = 4; P.sB = -14; P.eB = 6; P.nod = 2 + (s > 0 ? 1 : 0);
  } else if (move === 'cheer') {
    P.sF = 138 + s * 14; P.sB = -138 - s * 14; P.eF = P.eB = 14; P.air = Math.abs(s) * 4; P.kF = P.kB = 10 * (1 - Math.abs(s)); P.hF = 8; P.hB = -8;
  }
  return P;
}

// Draws one frame of a body character. t runs 0 to 1 through the move.
// `opts.plain` leaves out the move's own sparks, dust and white flash (a scene that adds its own);
// `opts.weary` (0 to 1) slumps the figure: more lean, a hanging head, lower hands.
export function drawBody(ch, move = 'idle', t = 0, view = 'side', opts = {}) {
  const W = BODY_W, H = BODY_H, data = new Uint8ClampedArray(W * H * 4);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; };
  const box = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const line = (x0, y0, x1, y1, w, c) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5)); for (let i = 0; i <= n; i++) { const u = i / n; box(lerp(x0, x1, u) - (w - 1) / 2, lerp(y0, y1, u) - (w - 1) / 2, w, w, c); } };
  const disc = (cx, cy, r, c, keep) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5 && (!keep || keep(x, y))) set(x, y, c); };

  const robot = ch.body === 'robot', woman = ch.body === 'woman';
  const metal = hex(ch.skin && robot ? ch.metal || '#aab4c8' : '#aab4c8');
  const skin = robot ? metal : hex(ch.skin || SKINS[1]), hair = hex(ch.hairColour || HAIR_COLOURS[0]);
  const top = hex(ch.top || CLOTH_COLOURS[4]), bottom = hex(ch.bottom || CLOTH_COLOURS[10]), shoe = robot ? tone(metal, 0.5) : hex(ch.shoes || '#1c1830');
  const outfit = robot ? 'robot' : ch.outfit || 'tee';
  const longSleeve = ['hoodie', 'suit', 'armor', 'gi'].includes(outfit), bareLeg = outfit === 'dress' || outfit === 'shorts';
  const P = pose(move, t);
  if (opts.plain) { P.burst = null; P.flash = false; }
  if (opts.weary && !P.spin && move !== 'tired' && move !== 'kneel') { const w = opts.weary; P.lean += 9 * w; P.nod = (P.nod || 0) + 2 * w; if (move === 'guard' || move === 'walk') { P.sF -= 22 * w; P.sB -= 14 * w; } }
  const thigh = 7, shin = 7, torso = woman ? 11 : 12, arm = 6, fore = 6, legW = 3, armW = woman ? 2 : 3, torsoW = robot ? 8 : woman ? 6 : 7;

  // Work the skeleton out with the hip at the origin, then stand it on the ground.
  const end = (x, y, a, len) => [x + Math.sin(rad(a)) * len, y + Math.cos(rad(a)) * len];
  const leg = (h, k) => { const knee = end(0, 0, h, thigh), foot = end(knee[0], knee[1], h - k, shin); return { knee, foot }; };
  const LF = leg(P.hF, P.kF), LB = leg(P.hB, P.kB);
  const low = Math.max(LF.foot[1], LB.foot[1]);
  const hx = HIP_X + P.x, hy = GROUND - 2 - low - P.air + (P.bob || 0);
  const sh = [hx + Math.sin(rad(P.lean)) * torso, hy - Math.cos(rad(P.lean)) * torso];
  const armAt = (s, e) => { const el = end(sh[0], sh[1] + 1, s, arm), hand = end(el[0], el[1], s + e, fore); return { el, hand }; };
  const AF = armAt(P.sF, P.eF), AB = armAt(P.sB, P.eB);
  const dark = (c) => tone(c, 0.72);

  const drawLeg = (L, back) => {
    const up = outfit === 'dress' ? skin : robot ? metal : bottom, lo = bareLeg ? skin : robot ? tone(metal, 0.85) : bottom, f = back ? dark : (c) => c;
    line(hx, hy, hx + L.knee[0], hy + L.knee[1], legW, f(up));
    line(hx + L.knee[0], hy + L.knee[1], hx + L.foot[0], hy + L.foot[1], legW, f(lo));
    if (robot) box(hx + L.knee[0] - 1, hy + L.knee[1] - 1, 2, 2, f(tone(metal, 0.5)));
    box(hx + L.foot[0] - 1, hy + L.foot[1], 5, 2, f(shoe)); box(hx + L.foot[0] - 1, hy + L.foot[1] + 1, 5, 1, f(tone(shoe, 1.5)));
    if (!back) line(hx - 1, hy + 1, hx + L.knee[0] - 1, hy + L.knee[1], 1, dark(up));
  };
  const drawArm = (A, back) => {
    const f = back ? dark : (c) => c, up = robot ? tone(metal, 0.9) : top, lo = robot ? metal : longSleeve ? top : skin;
    line(sh[0], sh[1] + 1, A.el[0], A.el[1], armW, f(up));
    line(A.el[0], A.el[1], A.hand[0], A.hand[1], armW, f(lo));
    box(A.hand[0] - 1, A.hand[1] - 1, 2, 2, f(robot ? tone(metal, 1.5) : skin));
    if (outfit === 'armor' && !back) box(sh[0] - 2, sh[1] - 1, 5, 3, tone(top, 1.5));
  };

  if (view !== 'side') {
    // Front and back: the same skeleton seen head-on, so a swinging limb shortens instead of moving sideways.
    const back = view === 'back', cx = 32, white = [255, 255, 255], spark = hex('#ffd23f');
    const drop = (a, len) => Math.cos(rad(a)) * len;
    const legLen = (h, k) => Math.max(3, drop(h, thigh) + drop(h - k, shin));
    const lenF = legLen(P.hF, P.kF), lenB = legLen(P.hB, P.kB);
    const hipY = Math.round(GROUND - 2 - Math.max(lenF, lenB) - P.air + (P.bob || 0)), shY = hipY - torso, tw = torsoW + 2, side = back ? 1 : -1;
    const headY = shY - 11, hx = cx - 4;
    if (!robot && ch.hair === 'long') box(hx - 2, headY + 2, 13, back ? 15 : 13, dark(hair));
    if (!robot && ch.hair === 'ponytail' && !back) box(cx + 4, headY + 3, 3, 8, dark(hair));
    const legAt = (len, s, towards) => {
      const x = cx + s * 2 - (s < 0 ? 2 : 0), n = Math.round(len), up = outfit === 'dress' ? skin : robot ? metal : bottom, lo = bareLeg ? skin : robot ? tone(metal, 0.85) : bottom;
      box(x, hipY, 3, Math.ceil(n / 2), up); box(x, hipY + Math.ceil(n / 2), 3, Math.floor(n / 2), lo);
      box(x + (s < 0 ? 0 : 2), hipY, 1, n, dark(n > 7 ? lo : up));
      if (robot && n > 6) box(x, hipY + Math.ceil(n / 2) - 1, 3, 2, tone(metal, 0.5));
      // A leg swung at the viewer shows the sole of the shoe.
      if (towards && n < 8) { box(x - 1, hipY + n - 1, 5, 4, shoe); box(x, hipY + n, 3, 2, tone(shoe, 1.6)); }
      else { box(x - (s < 0 ? 1 : 0), hipY + n, 4, 2, shoe); box(x - (s < 0 ? 1 : 0), hipY + n + 1, 4, 1, tone(shoe, 1.5)); }
      return [x + 1, hipY + n];
    };
    const footB = legAt(lenB, -side, false), footF = legAt(lenF, side, !back && P.hF > 50);
    // Torso, with the far side in shade.
    box(cx - tw / 2, shY, tw, torso, top); box(cx + tw / 2 - 2, shY + 1, 2, torso - 1, dark(top)); box(cx - tw / 2 + 1, shY - 1, tw - 2, 1, top);
    if (outfit === 'dress') for (let j = 0; j < 7; j++) { box(cx - 4 - j * 0.6, hipY - 2 + j, 8 + j * 1.2, 1, j === 6 ? tone(top, 0.75) : top); set(cx + 3 + j * 0.6, hipY - 2 + j, dark(top)); }
    else if (!robot) { box(cx - tw / 2, hipY - 2, tw, 3, bottom); box(cx - tw / 2, hipY - 2, tw, 1, outfit === 'gi' ? bottom : tone(bottom, 0.6)); if (!back && outfit !== 'gi') box(cx - 1, hipY - 2, 2, 1, hex('#ffd23f')); }
    if (outfit === 'gi') { box(cx - tw / 2, hipY - 3, tw, 2, bottom); if (!back) { for (let j = 0; j < 6; j++) { set(cx - 3 + j * 0.5, shY + j, dark(top)); set(cx + 2 - j * 0.5, shY + j, dark(top)); } box(cx - 1, shY, 2, 2, skin); } }
    if (outfit === 'suit') { if (!back) { box(cx - 1, shY, 2, torso - 3, hex('#f4f0ff')); box(cx - 1, shY + 1, 1, torso - 5, hex('#ff4d6d')); set(cx - 2, shY + 3, tone(top, 1.4)); set(cx + 1, shY + 3, tone(top, 1.4)); } else box(cx, shY + 2, 1, torso - 4, dark(top)); }
    if (outfit === 'hoodie') { if (back) { box(cx - 4, shY - 2, 8, 5, dark(top)); box(cx - 3, shY - 3, 6, 1, dark(top)); } else { box(cx - 3, hipY - 6, 6, 3, dark(top)); box(cx - 1, shY + 1, 1, 4, white); box(cx + 1, shY + 1, 1, 4, white); } }
    if (outfit === 'armor') { box(cx - tw / 2 - 1, shY - 1, 4, 3, tone(top, 1.5)); box(cx + tw / 2 - 3, shY - 1, 4, 3, tone(top, 1.3)); if (!back) { box(cx - 3, shY + 3, 6, 1, tone(top, 1.4)); box(cx - 2, shY + 5, 4, 1, tone(top, 0.7)); } }
    if ((outfit === 'tee' || outfit === 'shorts') && !back) box(cx - 2, shY + 3, 4, 1, tone(top, 1.35));
    if (robot) { box(cx - tw / 2, hipY - 2, tw, 2, tone(metal, 0.5)); if (back) { box(cx - 3, shY + 2, 6, 6, tone(top, 0.7)); for (let j = 0; j < 3; j++) box(cx - 2, shY + 3 + j * 2, 4, 1, tone(metal, 0.5)); } else { box(cx - 2, shY + 3, 4, 3, hex(ch.visor || '#4cc9f0')); box(cx - 3, shY + 8, 2, 1, hex('#ffd23f')); box(cx + 1, shY + 8, 2, 1, hex('#ff4d6d')); } }
    // Arms. One pointing at the viewer is drawn short, with a bigger hand.
    const armAt2 = (sa, ea, s) => {
      const ext = drop(sa, arm) + drop(sa + ea, fore), sx = cx + s * (tw / 2 + 1), flare = ext < 0 ? 3 : 1, hand = [sx + s * flare, shY + 1 + ext];
      const up = robot ? tone(metal, 0.9) : top, lo = robot ? metal : longSleeve ? top : skin, mid = [lerp(sx, hand[0], 0.5), lerp(shY + 1, hand[1], 0.5)];
      line(sx, shY + 1, mid[0], mid[1], armW, s > 0 ? dark(up) : up); line(mid[0], mid[1], hand[0], hand[1], armW, s > 0 ? dark(lo) : lo);
      const near = Math.abs(ext) < 5 && !back, hs = near ? 4 : 2;
      box(hand[0] - hs / 2, hand[1] - hs / 2, hs, hs, robot ? tone(metal, 1.5) : skin);
      return hand;
    };
    const handB = armAt2(P.sB, P.eB, -side), handF = armAt2(P.sF, P.eF, side);
    // Neck and head.
    box(cx - 1, shY - 2, 3, 2, robot ? tone(metal, 0.5) : dark(skin));
    if (robot) {
      box(cx - 6, headY, 12, 9, metal); box(cx + 4, headY + 1, 2, 8, tone(metal, 0.75)); box(cx - 6, headY, 12, 1, tone(metal, 1.4)); box(cx - 7, headY + 3, 1, 3, tone(metal, 0.5)); box(cx + 6, headY + 3, 1, 3, tone(metal, 0.5));
      if (back) { for (let j = 0; j < 3; j++) box(cx - 3, headY + 3 + j * 2, 6, 1, tone(metal, 0.6)); } else box(cx - 4, headY + 3, 8, 2, hex(ch.visor || '#4cc9f0'));
      box(cx, headY - 4, 1, 4, tone(metal, 0.6)); box(cx - 1, headY - 5, 3, 2, hex(ch.visor || '#ff4d6d'));
    } else {
      box(hx + 1, headY, 7, 9, skin); box(hx, headY + 1, 9, 7, skin); box(hx + 7, headY + 2, 2, 6, dark(skin));
      if (!back) { box(hx - 1, headY + 4, 1, 2, dark(skin)); box(hx + 9, headY + 4, 1, 2, dark(skin)); }
      const H0 = ch.hair || 'short', cap = hex(ch.top || CLOTH_COLOURS[0]), hi = tone(hair, 1.3);
      if (H0 === 'afro') disc(cx, headY + 2, 7, hair, (x, y) => back || !(Math.abs(x - cx) < 4 && y > headY + 2)), box(cx - 3, headY - 3, 3, 1, hi);
      else if (H0 === 'mohawk') { box(cx - 1, headY - 4, 3, back ? 12 : 6, hair); box(cx - 1, headY - 4, 1, 3, hi); }
      else if (H0 !== 'bald') {
        box(hx + 1, headY - 1, 7, 2, hair); box(hx, headY, 9, back ? 7 : 2, hair); box(hx, headY + 1, 1, 4, hair); box(hx + 8, headY + 1, 1, 4, dark(hair));
        if (!back) { box(hx + 1, headY + 2, 2, 1, hair); box(hx + 6, headY + 2, 2, 1, hair); } else box(hx + 1, headY + 7, 7, 1, dark(hair));
        box(hx + 2, headY - 1, 3, 1, hi);
        if (H0 === 'spiky') for (let i = 0; i < 5; i++) { box(hx + i * 2, headY - 3 + (i % 2), 1, 2, hair); }
        if (H0 === 'bun') { disc(cx, headY - 3, 2.4, hair); set(cx - 1, headY - 4, hi); }
        if (H0 === 'long') { box(hx - 1, headY + 1, 2, 12, hair); box(hx + 8, headY + 1, 2, 12, dark(hair)); if (back) box(hx, headY + 6, 9, 9, hair), box(hx + 2, headY + 3, 1, 10, dark(hair)), box(hx + 6, headY + 3, 1, 10, dark(hair)); }
        if (H0 === 'ponytail' && back) { box(cx - 1, headY + 3, 3, 9, hair); box(cx - 1, headY + 3, 3, 1, hex('#ff4d6d')); box(cx, headY + 12, 1, 2, dark(hair)); }
        if (H0 === 'cap') { box(hx, headY - 1, 9, 3, cap); box(hx + 1, headY - 2, 7, 1, cap); box(hx + 6, headY - 1, 3, 3, tone(cap, 0.8)); if (back) box(cx - 1, headY + 1, 3, 1, tone(cap, 0.6)); else box(hx - 1, headY + 2, 11, 1, tone(cap, 0.65)); }
      }
    }
    if (P.sword !== undefined) { const ty = handF[1] + Math.cos(rad(P.sF + P.eF + P.sword + 90)) * 13, tx = handF[0] + side * 4; line(handF[0], handF[1], tx, ty, 2, hex('#c8d4f0')); line(handF[0], handF[1], tx, ty, 1, hex('#e8f0ff')); box(handF[0] - 1, handF[1] - 1, 3, 3, hex('#ffd23f')); }
    // The cut comes straight at the viewer: a short bright flash beside the blade.
    if (P.slash !== undefined) for (let j2 = 0; j2 < 5; j2++) { set(handF[0] + side * (5 + j2), handF[1] - 6 + j2 * 3, white); set(handF[0] + side * (6 + j2), handF[1] - 5 + j2 * 3, hex('#a8d8ff')); }
    if (P.burst && !back) { const at = P.burst === 'fist' ? handF : [footF[0], footF[1] - 1]; for (let a = 0; a < 360; a += 45) { const r0 = 4, r1 = a % 90 ? 6 : 8; line(at[0] + Math.cos(rad(a)) * r0, at[1] + Math.sin(rad(a)) * r0, at[0] + Math.cos(rad(a)) * r1, at[1] + Math.sin(rad(a)) * r1, 1, a % 90 ? spark : white); } }
    void handB; void footB;
  } else {
  drawArm(AB, true);
  drawLeg(LB, true);
  // Hair that hangs behind the body.
  const hx0 = Math.round(sh[0] + Math.sin(rad(P.lean)) * 3 - 4 + (P.nod || 0)), hy0 = Math.round(sh[1] - 11 + (P.nod || 0) * 0.6);
  const swing = Math.round(-P.lean / 8 - P.x);
  if (!robot && ch.hair === 'long') box(hx0 - 2 + swing, hy0 + 2, 4, 14, dark(hair));
  if (!robot && ch.hair === 'ponytail') { line(hx0, hy0 + 3, hx0 - 3 + swing, hy0 + 6, 2, hair); line(hx0 - 3 + swing, hy0 + 6, hx0 - 4 + swing * 2, hy0 + 11, 2, dark(hair)); }
  if (outfit === 'hoodie') box(hx0 - 1, hy0 + 7, 5, 4, dark(top));
  // Torso.
  line(hx, hy, sh[0], sh[1] + 1, torsoW, top); line(hx - torsoW / 2 + 1, hy, sh[0] - torsoW / 2 + 1, sh[1] + 2, 2, dark(top));
  if (outfit === 'tee' || outfit === 'shorts') line(hx + 1, hy - 7, sh[0] + 2, sh[1] + 4, 1, tone(top, 1.35));
  if (outfit === 'hoodie') box(hx, hy - 6, 4, 3, dark(top));
  if (outfit === 'suit') { line(hx + 2, hy - 2, sh[0] + 2, sh[1] + 2, 1, hex('#f4f0ff')); line(hx + 2, hy - 4, sh[0] + 2, sh[1] + 3, 1, bottom); }
  if (outfit === 'gi' || outfit === 'armor') box(hx - torsoW / 2 + 0.5, hy - 2, torsoW, 2, outfit === 'gi' ? bottom : tone(top, 0.55));
  if (robot) { box(sh[0] - 1, sh[1] + 4, 4, 3, hex('#4cc9f0')); box(hx - torsoW / 2 + 0.5, hy - 1, torsoW, 2, tone(metal, 0.5)); }
  if (outfit === 'dress') for (let j = 0; j < 7; j++) box(hx - 3 - j * 0.5, hy - 2 + j, 7 + j, 1, j === 6 ? tone(top, 0.75) : top);
  if (outfit === 'shorts' || outfit === 'tee') { box(hx - torsoW / 2 + 0.5, hy - 1, torsoW, 2, bottom); box(hx - torsoW / 2 + 0.5, hy - 1, torsoW, 1, tone(bottom, 0.6)); box(hx + 2, hy - 1, 1, 1, hex('#ffd23f')); }
  // Neck and head. No face: the front of the head is left plain.
  box(sh[0] - 1, sh[1] - 2, 3, 3, robot ? tone(metal, 0.5) : dark(skin));
  if (robot) {
    box(hx0 - 1, hy0, 11, 9, metal); box(hx0 - 1, hy0 + 8, 11, 1, tone(metal, 0.7)); box(hx0 - 1, hy0, 2, 9, tone(metal, 0.8));
    box(hx0 + 3, hy0 + 3, 7, 2, hex(ch.visor || '#4cc9f0'));
    box(hx0 + 4, hy0 - 4, 1, 4, tone(metal, 0.6)); box(hx0 + 3, hy0 - 5, 3, 2, hex(ch.visor || '#ff4d6d'));
  } else {
    box(hx0 + 1, hy0, 7, 9, skin); box(hx0, hy0 + 1, 9, 7, skin); box(hx0 + 3, hy0 + 4, 1, 2, dark(skin)); box(hx0 + 1, hy0 + 7, 6, 1, dark(skin));
    const H0 = ch.hair || 'short', cap = hex(ch.top || CLOTH_COLOURS[0]);
    if (H0 === 'afro') disc(hx0 + 4, hy0 + 2, 7, hair, (x, y) => !(x > hx0 + 3 && y > hy0 + 2) || y < hy0 + 1);
    else if (H0 === 'mohawk') { box(hx0 + 2, hy0 - 3, 6, 4, hair); box(hx0 + 1, hy0 - 1, 2, 2, hair); }
    else if (H0 !== 'bald') {
      box(hx0 + 1, hy0 - 1, 7, 2, hair); box(hx0, hy0, 9, 2, hair); box(hx0 - 1, hy0 + 1, 3, 5, hair); box(hx0, hy0 + 2, 4, 1, hair); box(hx0 + 3, hy0 - 1, 3, 1, tone(hair, 1.3)); box(hx0 - 1, hy0 + 4, 1, 2, dark(hair));
      if (H0 === 'spiky') for (let i = 0; i < 4; i++) { box(hx0 + i * 2, hy0 - 3, 1, 2, hair); box(hx0 + 1 + i * 2, hy0 - 2, 1, 1, hair); }
      if (H0 === 'bun') disc(hx0, hy0 - 1, 2.2, hair);
      if (H0 === 'long') box(hx0 - 1, hy0 + 1, 3, 9, hair);
      if (H0 === 'cap') { box(hx0, hy0 - 1, 9, 3, cap); box(hx0 + 1, hy0 - 2, 7, 1, cap); box(hx0 + 8, hy0 + 1, 4, 1, tone(cap, 0.7)); }
    }
  }
  drawLeg(LF, false);
  drawArm(AF, false);

  // Props and hits.
  const white = [255, 255, 255], spark = hex('#ffd23f');
  if (P.sword !== undefined) {
    const tip = end(AF.hand[0], AF.hand[1], P.sF + P.eF + P.sword + 90, 13);
    line(AF.hand[0], AF.hand[1], tip[0], tip[1], 1, hex('#e8f0ff')); line(AF.hand[0], AF.hand[1], lerp(AF.hand[0], tip[0], 0.85), lerp(AF.hand[1], tip[1], 0.85), 2, hex('#c8d4f0'));
    box(AF.hand[0] - 1, AF.hand[1] - 1, 3, 3, hex('#ffd23f'));
  }
  if (P.slash !== undefined) for (let a = -70 + P.slash * 40; a < 40 + P.slash * 30; a += 3) { const r = 19 - Math.abs(a) * 0.04; set(sh[0] + 4 + Math.cos(rad(a)) * r, sh[1] + 6 + Math.sin(rad(a)) * r, white); if (a > -30) set(sh[0] + 4 + Math.cos(rad(a)) * (r - 1), sh[1] + 6 + Math.sin(rad(a)) * (r - 1), hex('#a8d8ff')); }
  if (P.burst) {
    const at = P.burst === 'fist' ? AF.hand : [hx + LF.foot[0], hy + LF.foot[1]], bx = at[0] + 5, by = at[1];
    for (let a = 0; a < 360; a += 45) { const r0 = 2, r1 = a % 90 ? 4 : 6; line(bx + Math.cos(rad(a)) * r0, by + Math.sin(rad(a)) * r0, bx + Math.cos(rad(a)) * r1, by + Math.sin(rad(a)) * r1, 1, a % 90 ? spark : white); }
  }
  if ((move === 'run') && !opts.plain && Math.abs(Math.sin(t * Math.PI * 2)) > 0.9) { box(hx - 9, GROUND - 2, 2, 1, white); box(hx - 12, GROUND - 3, 2, 2, tone(white, 0.8)); }
  }
  outline(data, W, H);
  if (P.flash) for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; }
  if (P.spin !== undefined) {
    // Turn the whole figure about its hip (positive is forwards), then set its lowest point on
    // the ground, or `lift` above it. Used for flips and for lying down.
    const src = data.slice(), a = rad(P.spin), ca = Math.cos(a), sa = Math.sin(a);
    let lowest = -99;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (src[(y * W + x) * 4 + 3]) lowest = Math.max(lowest, (x - hx) * sa + (y - hy) * ca);
    const dy = GROUND - (P.lift || 0) - Math.round(lowest) - hy;
    data.fill(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const rx = x - hx, ry = y - hy - dy, sx = Math.round(hx + rx * ca + ry * sa), sy = Math.round(hy - rx * sa + ry * ca);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const i = (sy * W + sx) * 4, o = (y * W + x) * 4;
      if (src[i + 3]) { data[o] = src[i]; data[o + 1] = src[i + 1]; data[o + 2] = src[i + 2]; data[o + 3] = 255; }
    }
  }
  if (P.zoom > 1.01) {
    const src = data.slice(), z = P.zoom, ax = HIP_X + 2, ay = GROUND - 26 - (z - 1) * 3;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = Math.floor((x - W / 2) / z + ax), sy = Math.floor((y - H / 2) / z + ay), o = (y * W + x) * 4;
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) { data[o + 3] = 0; continue; }
      const i = (sy * W + sx) * 4; data[o] = src[i]; data[o + 1] = src[i + 1]; data[o + 2] = src[i + 2]; data[o + 3] = src[i + 3];
    }
  }
  return { w: W, h: H, data };
}

export const CAST = [
  { name: 'Runner', body: 'man', skin: SKINS[1], hair: 'short', hairColour: HAIR_COLOURS[1], outfit: 'tee', top: '#ff4d6d', bottom: '#3a3f5a', move: 'run' },
  { name: 'Striker', body: 'woman', skin: SKINS[3], hair: 'ponytail', hairColour: HAIR_COLOURS[0], outfit: 'gi', top: '#f4f0ff', bottom: '#ff4d6d', move: 'kick' },
  { name: 'Unit 7', body: 'robot', visor: '#4cc9f0', outfit: 'robot', top: '#8a8fa8', move: 'punch' },
  { name: 'Knight', body: 'man', skin: SKINS[2], hair: 'short', hairColour: HAIR_COLOURS[2], outfit: 'armor', top: '#8a8fa8', bottom: '#3a3f5a', move: 'attack' },
  { name: 'Skater', body: 'woman', skin: SKINS[0], hair: 'cap', hairColour: HAIR_COLOURS[6], outfit: 'hoodie', top: '#b388ff', bottom: '#1c1830', move: 'jump' },
  { name: 'Champ', body: 'man', skin: SKINS[4], hair: 'afro', hairColour: HAIR_COLOURS[0], outfit: 'shorts', top: '#ffd23f', bottom: '#4a6cf0', move: 'cheer' },
  { name: 'Dancer', body: 'woman', skin: SKINS[2], hair: 'bun', hairColour: HAIR_COLOURS[4], outfit: 'dress', top: '#ff8fc7', bottom: '#ff8fc7', move: 'walk' },
  { name: 'Punk', body: 'man', skin: SKINS[0], hair: 'mohawk', hairColour: HAIR_COLOURS[9], outfit: 'tee', top: '#1c1830', bottom: '#ff4d6d', move: 'punch' },
  { name: 'Bolt', body: 'robot', visor: '#ffd23f', metal: '#e0a040', outfit: 'robot', top: '#ff9f1c', move: 'run' },
  { name: 'Agent', body: 'woman', skin: SKINS[5], hair: 'long', hairColour: HAIR_COLOURS[0], outfit: 'suit', top: '#3a3f5a', bottom: '#1c1830', move: 'idle' },
  { name: 'Rookie', body: 'man', skin: SKINS[3], hair: 'spiky', hairColour: HAIR_COLOURS[3], outfit: 'hoodie', top: '#3ddc97', bottom: '#3a3f5a', move: 'hurt' },
  { name: 'Guard', body: 'robot', visor: '#3ddc97', metal: '#6a7a9a', outfit: 'robot', top: '#3a3f5a', move: 'attack' },
];

// ---- Faces ----
export const FACE_W = 48, FACE_H = 48;
export const REACTIONS = [['neutral', 'Neutral'], ['happy', 'Happy'], ['laughing', 'Laughing'], ['angry', 'Angry'], ['sad', 'Sad'], ['surprised', 'Surprised'], ['smug', 'Smug'], ['worried', 'Worried'], ['thinking', 'Thinking']].map(([id, name]) => ({ id, name }));

// Chooses a reaction from the words of a line. First match wins.
const CUES = [
  ['laughing', /\b(ha(ha)+|lol|lmao|hehe|rofl|hilarious|so funny)\b/i],
  ['angry', /\b(hate|angry|mad|furious|stupid|idiot|shut up|how dare|ugh|damn|annoy\w*|worst|never again)\b/i],
  ['sad', /\b(sorry|sad|miss(ed)?|lost|lose|cry\w*|alone|goodbye|gone|hurts?|failed|my fault)\b/i],
  ['worried', /\b(uh oh|oh no|worried|scared|afraid|nervous|careful|trouble|help me|hurry|what if|not sure)\b/i],
  ['smug', /\b(of course|obviously|told you|easy|too easy|naturally|as expected|knew it|watch this|amateurs?)\b/i],
  ['surprised', /\b(what|wow|whoa|no way|really|seriously|wait|huh|impossible|unbelievable)\b[^.]*[!?]/i],
  ['happy', /\b(love|great|yay|thanks?|thank you|nice|awesome|win|won|perfect|amazing|good|glad|happy|yes|congrat\w*|finally)\b/i],
  ['thinking', /\b(hmm+|um+|uh+|maybe|i wonder|let me think|perhaps|i guess|suppose)\b|\.\.\.|\?$/i],
];
export function pickReaction(text) {
  const line = String(text || '').trim();
  if (!line) return 'neutral';
  for (const [id, cue] of CUES) if (cue.test(line)) return id;
  if (/!{2,}$/.test(line) || (line.length > 3 && line === line.toUpperCase() && /[A-Z]/.test(line))) return 'surprised';
  return 'neutral';
}

// Draws a portrait. talk opens and closes the mouth while a line is being spoken; blink closes the eyes.
export function drawFace(ch, reaction = 'neutral', { talk = 0, blink = false } = {}) {
  const W = FACE_W, H = FACE_H, data = new Uint8ClampedArray(W * H * 4);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; };
  const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const robot = ch.body === 'robot', woman = ch.body === 'woman', iris = hex(ch.eyes || '#5a3a22');
  const skin = hex(ch.skin || SKINS[1]), skinD = tone(skin, 0.82), hair = hex(ch.hairColour || HAIR_COLOURS[0]), hairD = tone(hair, 0.75), top = hex(ch.top || CLOTH_COLOURS[4]);
  const ink = hex('#1c1830'), white = [255, 255, 255], cx = 24, cy = 21;
  const inHead = (x, y, grow = 0) => { const ry = 13 + grow, rx = (y > cy ? 11 - ((y - cy) / 13) ** 2 * 4.5 : 11) + grow; return ((x - cx + 0.5) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1; };

  // Hair behind the head, shoulders, neck.
  const style = robot ? 'none' : ch.hair || 'short';
  if (style === 'long') for (let y = 12; y < 44; y++) for (let x = 9; x < 39; x++) if (Math.abs(x - 23.5) < 14.5 - Math.max(0, 16 - y) * 0.6) set(x, y, hairD);
  if (style === 'afro') for (let y = 0; y < 34; y++) for (let x = 4; x < 44; x++) if ((x - 23.5) ** 2 + (y - 16) ** 2 <= 17 * 17) set(x, y, (x + y * 3) % 7 === 0 ? hairD : hair);
  if (style === 'ponytail') for (let y = 14; y < 40; y++) for (let x = 34; x < 44; x++) if (Math.abs(x - 38 - Math.sin(y / 5) * 1.5) < 3.5 - Math.max(0, y - 34) * 0.5) set(x, y, hairD);
  if (style === 'bun') for (let y = 1; y < 11; y++) for (let x = 19; x < 29; x++) if ((x - 23.5) ** 2 + (y - 6) ** 2 <= 20) set(x, y, hair);
  for (let y = 38; y < H; y++) { const half = Math.min(22, 11 + (y - 38) * 2.2); for (let x = Math.round(cx - half); x < cx + half; x++) set(x, y, y === 38 ? tone(top, 1.25) : x > cx + half * 0.45 ? tone(top, 0.8) : top); }
  if (robot) { box(20, 34, 8, 5, tone(skin, 0.55)); box(22, 41, 4, 3, hex(ch.visor || '#4cc9f0')); }
  else { box(20, 32, 8, 7, skinD); if (ch.outfit !== 'suit' && ch.outfit !== 'hoodie') { for (let j = 0; j < 3; j++) { set(19 - j, 38 + j, tone(top, 0.7)); set(28 + j, 38 + j, tone(top, 0.7)); } box(14, 44, 1, 4, tone(top, 0.8)); box(33, 44, 1, 4, tone(top, 0.7)); } for (let j = 0; j < 4; j++) box(20 + j, 38 + j, 8 - j * 2, 1, skin); if (ch.outfit === 'hoodie') { box(12, 36, 6, 4, tone(top, 0.8)); box(30, 36, 6, 4, tone(top, 0.8)); } if (ch.outfit === 'suit') { box(23, 41, 2, 7, hex('#ff4d6d')); box(21, 40, 2, 3, white); box(25, 40, 2, 3, white); } }

  if (robot) {
    const metal = hex(ch.metal || '#aab4c8'), screen = hex('#14203a');
    for (let y = 8; y < 35; y++) for (let x = 11; x < 37; x++) { const corner = (x < 13 || x > 34) && (y < 10 || y > 32); if (!corner) set(x, y, x > 33 ? tone(metal, 0.75) : y < 10 ? tone(metal, 1.3) : metal); }
    box(8, 18, 3, 8, tone(metal, 0.6)); box(37, 18, 3, 8, tone(metal, 0.6));
    box(23, 2, 2, 6, tone(metal, 0.6)); box(22, 0, 4, 3, hex(ch.visor || '#ff4d6d'));
    box(14, 13, 20, 17, screen); box(14, 13, 20, 1, tone(screen, 0.6));
  } else {
    for (let y = 6; y < 36; y++) for (let x = 10; x < 38; x++) if (inHead(x, y)) set(x, y, x - cx > 7 - (y - cy) * 0.1 ? skinD : !inHead(x, y + 2) && y > 28 ? skinD : skin);
    box(11, 20, 2, 5, skin); box(35, 20, 2, 5, skinD); box(12, 21, 1, 3, skinD); set(36, 22, tone(skin, 0.68));
    // Nose and the shadow the chin drops on the neck.
    box(24, 24, 1, 2, skinD); box(23, 26, 3, 1, skinD); set(22, 26, tone(skin, 1.12)); box(20, 34, 8, 2, tone(skin, 0.68));
    // Hair over the top of the head, with a fringe that differs by style.
    if (style !== 'bald') {
      const fringe = (x) => style === 'mohawk' ? (Math.abs(x - 23.5) < 4 ? 11 : 0) : style === 'spiky' ? 12 + ((x + 1) % 4 < 2 ? 2 : 0) : style === 'long' ? 11 + Math.abs(x - 17) * 0.35 : style === 'cap' ? 12 : style === 'afro' ? 12 + (x % 3 === 0 ? 1 : 0) : style === 'bun' || style === 'ponytail' ? 10 + Math.abs(x - 23.5) * 0.3 : 12 + (x > 24 ? (x - 24) * 0.25 : 0);
      for (let y = 4; y < 22; y++) for (let x = 8; x < 40; x++) if (inHead(x, y, 1.2) && y <= fringe(x)) set(x, y, y === 8 && x > 14 && x < 30 && style !== 'afro' ? tone(hair, 1.45) : y < 8 ? tone(hair, 1.2) : y >= fringe(x) - 0.99 ? hairD : (x * 3 + y) % 9 === 0 ? hairD : hair);
      if (style === 'mohawk') for (let y = 0; y < 8; y++) box(21, y, 6, 1, y % 3 === 0 ? tone(hair, 1.25) : hair);
      if (style === 'spiky') for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) box(12 + i * 4 + j * 0.5, 9 - j + (i % 2), 4 - j, 1, hair);
      if (style === 'long') { for (let y = 12; y < 36; y++) { box(10, y, 2, 1, hair); box(36, y, 2, 1, hairD); } }
      if (style === 'cap') { const cap = top; for (let y = 3; y < 13; y++) for (let x = 9; x < 39; x++) if (inHead(x, y + 1, 1.6)) set(x, y, y > 10 ? tone(cap, 0.75) : cap); box(8, 12, 32, 2, tone(cap, 0.6)); box(4, 13, 14, 2, tone(cap, 0.6)); }
    }
  }

  // Features. The robot's are the same shapes, lit on its screen.
  const eyeC = robot ? hex(ch.visor || '#4cc9f0') : ink, ey = robot ? 20 : 22, mouthY = robot ? 26 : 29, r = reaction;
  const brow = (x, slope, lift = 0) => { if (robot) return; for (let i = 0; i < 5; i++) set(x - 2 + i, 17 - lift + Math.round((i - 2) * slope), hairD[0] + hairD[1] + hairD[2] > 560 ? tone(hair, 0.55) : style === 'bald' ? ink : hairD); };
  const eye = (x, side) => {
    const closed = blink || r === 'happy' || r === 'laughing';
    if (closed) { if (blink && r !== 'happy' && r !== 'laughing') box(x - 1, ey + 1, 4, 1, eyeC); else { set(x - 1, ey + 1, eyeC); set(x, ey, eyeC); set(x + 1, ey, eyeC); set(x + 2, ey + 1, eyeC); } return; }
    if (r === 'surprised') { if (!robot) box(x - 2, ey - 2, 5, 6, white); box(x - 1, ey - 1, 3, 4, eyeC); if (!robot) set(x - 1, ey - 1, white); return; }
    if (r === 'smug') { box(x - 1, ey, 4, 1, eyeC); box(x, ey + 1, 2, 1, eyeC); return; }
    if (r === 'angry') { box(x - 1, ey, 3, 3, eyeC); set(x + (side < 0 ? 1 : -1), ey, robot ? hex('#14203a') : skin); return; }
    const look = r === 'thinking' ? 1 : 0;
    if (robot) { box(x - 1 + look, ey - 1, 3, 4, eyeC); return; }
    box(x - 2, ey - 1, 5, 4, white); box(x - 2, ey - 2, 5, 1, ink); if (woman) { set(x + (side < 0 ? -3 : 3), ey - 2, ink); set(x + (side < 0 ? -3 : 3), ey - 3, ink); }
    box(x - 1 + look, ey - 1, 3, 4, iris); box(x + look, ey, 1, 2, ink); set(x - 1 + look, ey - 1, white); box(x - 2, ey + 3, 5, 1, skinD);
  };
  eye(18, -1); eye(29, 1);
  const B = { neutral: [0, 0, 0], happy: [-0.25, 0.25, 1], laughing: [-0.25, 0.25, 2], angry: [0.6, -0.6, -1], sad: [-0.5, 0.5, 0], surprised: [0, 0, 3], smug: [0, -0.4, 0], worried: [-0.6, 0.6, 1], thinking: [0.3, -0.2, 0] }[r];
  brow(18, B[0], r === 'smug' ? 0 : B[2]); brow(30, B[1], r === 'smug' ? 2 : B[2]);
  const mc = robot ? eyeC : hex('#7a2a3a'), open = talk > 0.5;
  const M = (pts) => pts.forEach(([x, y]) => set(cx + x, mouthY + y, mc));
  if (r === 'laughing') { box(20, mouthY - 1, 8, 4 + (open ? 1 : 0), mc); box(21, mouthY - 1, 6, 1, robot ? hex('#14203a') : white); if (!robot) box(22, mouthY + 2, 4, 1, hex('#ff8fa0')); }
  else if (r === 'surprised') { box(22, mouthY - 1, 4, 4 + (open ? 1 : 0), mc); if (!robot) box(23, mouthY, 2, 2, hex('#3a1420')); }
  else if (open && r !== 'smug') { box(21, mouthY - 1, 6, 3, mc); if (!robot) box(22, mouthY, 4, 1, hex('#3a1420')); }
  else if (r === 'happy') M([[-4, -1], [-3, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 0], [3, -1]]);
  else if (r === 'angry') { M([[-3, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 1]]); if (!robot) box(22, mouthY + 1, 4, 1, white); }
  else if (r === 'sad') M([[-3, 1], [-2, 0], [-1, -1], [0, -1], [1, 0], [2, 1]]);
  else if (r === 'smug') M([[-2, 0], [-1, 0], [0, 0], [1, 0], [2, -1], [3, -2]]);
  else if (r === 'worried') M([[-3, 0], [-2, -1], [-1, 0], [0, -1], [1, 0], [2, -1]]);
  else if (r === 'thinking') M([[0, 0], [1, 0], [2, 0]]);
  else M([[-2, 0], [-1, 0], [0, 0], [1, 0]]);
  if (!robot && !open && r !== 'laughing' && r !== 'surprised') box(23, mouthY + 2, 3, 1, skinD);
  // Small extras that sell the feeling.
  if (!robot && (r === 'happy' || r === 'laughing')) { box(14, 26, 3, 1, hex('#ff8fa0')); box(31, 26, 3, 1, hex('#ff8fa0')); }
  if (r === 'sad' && !blink) { box(16, 25, 1, 3, hex('#7fd8ff')); set(16, 28, white); }
  if (r === 'worried') { box(38, 9, 2, 3, hex('#7fd8ff')); set(38, 8, hex('#7fd8ff')); set(38, 10, white); }
  if (r === 'angry') { const a = hex('#ff4d6d'); [[39, 6], [40, 6], [42, 6], [43, 6], [41, 8], [39, 10], [40, 10], [42, 10], [43, 10], [39, 7], [43, 7], [39, 9], [43, 9]].forEach(([x, y]) => set(x, y, a)); }
  if (r === 'thinking') { box(40, 8, 1, 1, white); box(42, 5, 2, 2, white); }
  if (r === 'surprised') { const y0 = hex('#ffd23f'); box(41, 3, 2, 5, y0); box(41, 9, 2, 2, y0); }
  outline(data, W, H);
  return { w: W, h: H, data };
}

export const FACES = [
  { name: 'Juno', eyes: '#3a8a5a', body: 'woman', skin: SKINS[1], hair: 'long', hairColour: HAIR_COLOURS[4], outfit: 'hoodie', top: '#4cc9f0' },
  { name: 'Pax', eyes: '#3a2418', body: 'man', skin: SKINS[3], hair: 'short', hairColour: HAIR_COLOURS[0], outfit: 'tee', top: '#ffd23f' },
  { name: 'Mika', eyes: '#4a6cf0', body: 'woman', skin: SKINS[0], hair: 'bun', hairColour: HAIR_COLOURS[6], outfit: 'tee', top: '#b388ff' },
  { name: 'Rex', eyes: '#5a3a22', body: 'man', skin: SKINS[4], hair: 'mohawk', hairColour: HAIR_COLOURS[9], outfit: 'tee', top: '#1c1830' },
  { name: 'Ivy', eyes: '#2a1c18', body: 'woman', skin: SKINS[5], hair: 'afro', hairColour: HAIR_COLOURS[0], outfit: 'suit', top: '#3a3f5a' },
  { name: 'Otto', eyes: '#6a4a2a', body: 'man', skin: SKINS[2], hair: 'cap', hairColour: HAIR_COLOURS[1], outfit: 'hoodie', top: '#ff4d6d' },
  { name: 'Nova', eyes: '#3a9ad8', body: 'woman', skin: SKINS[2], hair: 'ponytail', hairColour: HAIR_COLOURS[3], outfit: 'tee', top: '#3ddc97' },
  { name: 'Sol', eyes: '#8a5cf0', body: 'man', skin: SKINS[0], hair: 'spiky', hairColour: HAIR_COLOURS[7], outfit: 'tee', top: '#ff9f1c' },
  { name: 'Bolt', body: 'robot', skin: '#aab4c8', metal: '#aab4c8', visor: '#4cc9f0', top: '#3a3f5a' },
  { name: 'Clank', body: 'robot', skin: '#e0a040', metal: '#e0a040', visor: '#3ddc97', top: '#8a5a36' },
];
