// Reaction loops: short original scenes made from our own characters, shown in the Pixel Gif gallery.
// Every loop is drawn by code. They are our own takes on everyday reactions, not copies of existing GIFs.
import { FONTS } from './fonts/index.js';
import { CAST, FACES, CLOTH_COLOURS, drawBody, drawFace } from './characters.js';

export const LOOP_W = 128, LOOP_H = 104, LOOP_FPS = 12;
const W = LOOP_W, H = LOOP_H;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const WHITE = [255, 255, 255], INK = [28, 24, 48];
const BITS = CLOTH_COLOURS.slice(0, 8).map(hex);
const face = (name) => FACES.find((f) => f.name === name);
const cast = (name) => CAST.find((c) => c.name === name);

function stage() {
  const data = new Uint8ClampedArray(W * H * 4);
  const px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; };
  const rect = (x, y, w, h, c) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const s = {
    data, px, rect,
    fill: (c) => rect(0, 0, W, H, c),
    each: (fn) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y); if (c) px(x, y, c); } },
    disc: (cx, cy, r, c) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5) px(x, y, c); },
    // Draws a sprite with its top-left at x, y. shift(row) moves single rows sideways, for glitches.
    blit: (im, x, y, { scale = 1, flip = false, shift = null } = {}) => {
      x = Math.round(x); y = Math.round(y);
      for (let j = 0; j < im.h * scale; j++) {
        const sy = Math.floor(j / scale), dx = shift ? shift(sy) : 0;
        for (let i = 0; i < im.w * scale; i++) {
          const sx = Math.floor(i / scale), o = (sy * im.w + (flip ? im.w - 1 - sx : sx)) * 4;
          if (im.data[o + 3]) px(x + i + dx, y + j, [im.data[o], im.data[o + 1], im.data[o + 2]]);
        }
      }
    },
    // Text in Gummy, centred on cx, with a dark edge so it reads on any background.
    text: (str, cx, y, c = WHITE, edge = INK) => {
      const f = FONTS.gummy, glyphs = [...str].map((ch) => f.glyphs[ch] || null);
      const width = glyphs.reduce((n, g) => n + (g ? g.w + f.spacing : f.space), -f.spacing);
      for (const pass of [1, 0]) {
        let x = Math.round(cx - width / 2);
        for (const g of glyphs) {
          if (!g) { x += f.space; continue; }
          g.rows.forEach((row, ry) => row.forEach((on, rx) => {
            if (!on) return;
            if (pass) rect(x + rx - 1, y + ry - 1, 3, 3, edge); else px(x + rx, y + ry, c);
          }));
          x += g.w + f.spacing;
        }
      }
    },
    caption: (str) => s.text(str, W / 2, H - 14),
  };
  return s;
}

// ---- shared pieces ----
const portrait = (s, who, reaction, { x = 16, y = 8, scale = 2, talk = 0, blink = false, shift = null } = {}) => s.blit(drawFace(face(who), reaction, { talk, blink }), x, y, { scale, shift });
// Places a figure by where its feet stand: hip is the x of the middle of the body, ground the y of the floor.
const figure = (s, who, move, t, { view = 'side', hip = 64, ground = 86, scale = 2, flip = false } = {}) => {
  const im = drawBody(typeof who === 'string' ? cast(who) : who, move, ((t % 1) + 1) % 1, view);
  s.blit(im, hip - (flip ? im.w - 28 : 28) * scale, ground - 55 * scale, { scale, flip });
};
const confetti = (s, f, n = 34) => { for (let i = 0; i < n; i++) s.rect(rnd(i) * W + Math.sin((f + i * 3) / 3) * 2, (rnd(i + 90) * (H + 8) + f * (1.5 + rnd(i + 7) * 2)) % (H + 8) - 4, 2, i % 3 ? 2 : 3, BITS[i % BITS.length]); };
const rays = (s, cx, cy, f, a, b) => s.each((x, y) => (Math.floor((Math.atan2(y - cy, x - cx) + Math.PI + f * 0.09) / (Math.PI / 9)) % 2 ? a : b));
const bands = (s, top, bottom) => s.each((x, y) => { const u = Math.floor(y / H * 6) / 5; return [0, 1, 2].map((i) => top[i] + (bottom[i] - top[i]) * u); });
const floor = (s, y, c, line) => { s.rect(0, y, W, H - y, c); s.rect(0, y, W, 2, line); };
const sparkle = (s, x, y, on, c = WHITE) => { if (!on) return; s.rect(x - 2, y, 5, 1, c); s.rect(x, y - 2, 1, 5, c); };
const burst = (s, x, y, r, c) => { for (let a = 0; a < 8; a++) for (let d = 2; d <= r; d++) s.rect(x + Math.cos(a * Math.PI / 4) * d, y + Math.sin(a * Math.PI / 4) * d, 2, 2, a % 2 ? c : WHITE); s.disc(x, y, Math.max(1, r / 3), WHITE); };
const shake = (f, by) => [Math.round((rnd(f) - 0.5) * 2 * by), Math.round((rnd(f + 40) - 0.5) * 2 * by)];

// ---- the loops: id, name, seconds, draw(stage, t from 0 to 1, frame number) ----
const LOOPS = [
  ['wait-what', 'Wait what', 2.5, (s, t, f) => {
    const z = t < 0.3 ? 1 : t < 0.55 ? 2 : 3, [dx, dy] = z === 3 ? shake(f, 1) : [0, 0];
    s.fill(hex(z === 1 ? '#2d1f60' : z === 2 ? '#432d87' : '#6a3fd0'));
    portrait(s, 'Juno', z === 1 ? 'neutral' : 'surprised', { scale: z, x: (W - 48 * z) / 2 + dx, y: 50 - 21 * z + dy });
    if (z > 1) s.caption('WAIT WHAT');
  }],
  ['nope', 'Nope', 2.2, (s, t) => {
    s.fill(hex('#24174a')); s.rect(0, 84, W, 20, hex('#1b1036'));
    const go = Math.max(0, (t - 0.4) / 0.35);
    portrait(s, 'Otto', 'neutral', { x: 16 + Math.round(go * go * 15) * 10, blink: t > 0.2 && t < 0.3 });
    s.caption('NOPE');
  }],
  ['ha-ha', 'Ha ha ha', 1, (s, t, f) => {
    rays(s, 64, 52, f, hex('#ffd23f'), hex('#ffb627'));
    portrait(s, 'Pax', 'laughing', { y: f % 4 < 2 ? 8 : 11, talk: f % 4 < 2 ? 1 : 0 });
    s.caption('HA HA HA');
  }],
  ['hmmm', 'Hmmm', 2.5, (s, t, f) => {
    s.fill(hex('#1f3a5c'));
    portrait(s, 'Mika', 'thinking', { x: 0, blink: f % 20 < 2 });
    [[98, 52], [110, 34], [96, 18]].forEach(([x, y], i) => { if (t > 0.2 + i * 0.22) s.text('?', x, y - (f % 6 < 3 ? 0 : 1), hex('#ffd23f')); });
    s.caption('HMMM');
  }],
  ['oh-no', 'Oh no', 1.5, (s, t, f) => {
    s.fill(hex('#1d4a4f'));
    const [dx] = shake(f, 1);
    portrait(s, 'Otto', 'worried', { x: 16 + dx });
    for (let i = 0; i < 4; i++) { const y = 22 + ((f * 3 + i * 11) % 44), x = i % 2 ? 94 + i * 3 : 30 - i * 3; s.rect(x, y, 2, 4, hex('#9be4ff')); s.rect(x, y + 3, 2, 1, WHITE); }
    s.caption('OH NO');
  }],
  ['told-you', 'Told you', 2, (s, t, f) => {
    s.fill(hex('#3a2a78'));
    const nod = [0, 0, 0, 2, 4, 2, 0, 0, 2, 4, 2, 0][Math.floor(t * 12) % 12];
    portrait(s, 'Rex', 'smug', { y: 8 + nod });
    sparkle(s, 104, 30, f % 8 < 4, hex('#ffd23f')); sparkle(s, 20, 42, (f + 4) % 8 < 4, hex('#ffd23f'));
    s.caption('TOLD YOU');
  }],
  ['so-mad', 'So mad', 1, (s, t, f) => {
    s.fill(hex(f % 4 < 2 ? '#b3202a' : '#7a1420'));
    const [dx, dy] = shake(f, 2);
    portrait(s, 'Sol', 'angry', { x: 16 + dx, y: 10 + dy });
    for (let i = 0; i < 2; i++) { const u = ((f + i * 6) % 12) / 12, x = i ? 100 : 22; s.disc(x + (i ? 4 : -4) * u, 34 - u * 18, 2 + u * 4, WHITE); }
    s.caption('SO MAD');
  }],
  ['why', 'Why', 1.5, (s, t, f) => {
    bands(s, hex('#3a4a6a'), hex('#1c2438'));
    portrait(s, 'Nova', 'sad', { blink: f % 18 < 2 });
    for (let i = 0; i < 26; i++) s.rect(rnd(i) * W, (rnd(i + 30) * H + f * 6) % H, 1, 4, hex('#8fb4e8'));
    s.caption('WHY');
  }],
  ['yay', 'Yay', 1.5, (s, t, f) => {
    s.fill(hex('#ff8fc7'));
    portrait(s, 'Mika', 'happy', { y: f % 6 < 3 ? 6 : 9 });
    confetti(s, f);
    s.caption('YAY');
  }],
  ['rebooting', 'Rebooting', 2.5, (s, t, f) => {
    s.each((x, y) => (y % 4 < 2 ? hex('#101c2c') : hex('#162436')));
    const bad = t < 0.6;
    portrait(s, 'Bolt', bad ? 'surprised' : 'neutral', { shift: bad ? (row) => (rnd(row * 3 + Math.floor(f / 2)) < 0.25 ? Math.round((rnd(row + f) - 0.5) * 16) : 0) : null, blink: !bad && f % 6 < 2 });
    if (bad && f % 4 < 2) s.rect(0, rnd(f) * 80, W, 3, hex('#4cc9f0'));
    s.caption(bad ? 'ERROR' : 'REBOOTING');
  }],
  ['excuse-me', 'Excuse me', 2.5, (s, t, f) => {
    const late = t > 0.6;
    s.fill(hex(late ? '#5a2a6a' : '#2d1f60'));
    portrait(s, 'Nova', late ? 'surprised' : 'neutral', { blink: !late && (f === 6 || f === 7 || f === 11 || f === 12), y: late ? 6 : 8 });
    if (late) s.caption('EXCUSE ME');
  }],
  ['mind-blown', 'Mind blown', 1.5, (s, t, f) => {
    rays(s, 64, 50, f * 2, hex('#ff9f1c'), hex('#ff4d6d'));
    const [dx, dy] = shake(f, 1);
    portrait(s, 'Sol', 'surprised', { x: 16 + dx, y: 12 + dy });
    burst(s, 64, 14, 6 + (f % 6) * 2, hex('#ffd23f'));
    s.caption('MIND BLOWN');
  }],
  ['no-comment', 'No comment', 2.5, (s, t, f) => {
    s.fill(hex('#33226a'));
    portrait(s, 'Ivy', 'neutral', { x: 0, blink: f % 24 < 2 });
    const n = Math.floor(t * 4);
    for (let i = 0; i < Math.min(3, n); i++) s.disc(98 + i * 10, 46, 2.5, WHITE);
    s.caption('NO COMMENT');
  }],
  ['loading', 'Loading', 1.5, (s, t, f) => {
    s.fill(hex('#1f2a44'));
    portrait(s, 'Clank', 'thinking', { x: 0, blink: f % 9 < 2 });
    for (let i = 0; i < 8; i++) { const on = (Math.floor(f / 2) - i + 80) % 8; s.disc(106 + Math.cos(i * Math.PI / 4) * 12, 44 + Math.sin(i * Math.PI / 4) * 12, 2.5, on === 0 ? WHITE : on < 3 ? hex('#8fa4d8') : hex('#3a4a74')); }
    s.caption('LOADING');
  }],
  ['lets-go', 'Lets go', 1.4, (s, t, f) => {
    s.fill(hex(f % 6 < 3 ? '#4a6cf0' : '#6a4af0')); floor(s, 86, hex('#24174a'), hex('#ffd23f'));
    figure(s, 'Champ', 'cheer', t * 2, { view: 'front' });
    confetti(s, f);
    s.caption('LETS GO');
  }],
  ['im-out', 'Im out', 1.6, (s, t, f) => {
    bands(s, hex('#ffb86b'), hex('#ff6f91')); floor(s, 86, hex('#3a2a58'), hex('#24174a'));
    const x = -20 + Math.round(t * 17) * 10;
    figure(s, 'Runner', 'run', t * 4, { hip: x });
    for (let i = 1; i < 4; i++) s.disc(x - 18 - i * 12, 84 - i, 3 - i * 0.6, hex('#f4e6d8'));
    s.caption("I'M OUT");
  }],
  ['bonk', 'Bonk', 1.4, (s, t, f) => {
    s.fill(hex('#2d4a3a')); floor(s, 86, hex('#1c2c24'), hex('#3ddc97'));
    const hit = t > 0.42 && t < 0.8;
    figure(s, 'Rookie', hit ? 'hurt' : 'idle', hit ? (t - 0.42) / 0.38 : t * 2, { hip: 92, flip: true });
    figure(s, 'Punk', 'punch', t, { hip: 38 });
    if (t > 0.4 && t < 0.58) burst(s, 74, 40, 5 + (f % 3) * 3, hex('#ffd23f'));
    if (hit) s.caption('BONK');
  }],
  ['nailed-it', 'Nailed it', 1.6, (s, t, f) => {
    // The view follows the jump, so the floor drops away and comes back.
    const u = Math.min(1, t * 1.4), g = 86 + Math.round(Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.2) / 0.6))) * 24);
    s.fill(hex('#1f3a5c')); floor(s, g, hex('#15273e'), hex('#4cc9f0'));
    figure(s, 'Skater', 'jump', u, { ground: g });
    const done = t > 0.72;
    sparkle(s, 30, 62, done && f % 4 < 2, hex('#ffd23f')); sparkle(s, 100, 54, done && f % 4 >= 2, hex('#ffd23f')); sparkle(s, 94, 76, done && f % 4 < 2);
    if (done) s.caption('NAILED IT');
  }],
  ['friday', 'Friday', 1.6, (s, t, f) => {
    s.fill(hex('#1b1036'));
    for (let i = 0; i < 8; i++) s.rect(i * 16, 86, 16, 18, BITS[(i + Math.floor(f / 3)) % BITS.length]);
    for (let i = 0; i < 5; i++) { const x = 12 + i * 26; s.rect(x, 0, 3, 10 + ((i + Math.floor(f / 3)) % 3) * 6, BITS[(i * 3) % BITS.length]); }
    const step = Math.floor(t * 8);
    figure(s, 'Dancer', step % 2 ? 'cheer' : 'walk', step % 2 ? 0.5 : (step % 4) / 4 + 0.1, { view: step % 2 ? 'front' : 'side', flip: step % 4 === 2, hip: 64 + (step % 4 === 0 ? -6 : step % 4 === 2 ? 6 : 0) });
    s.caption('FRIDAY');
  }],
  ['on-my-way', 'On my way', 1.1, (s, t, f) => {
    s.fill(hex('#24174a')); floor(s, 86, hex('#33226a'), hex('#4b3794'));
    for (let i = 0; i < 6; i++) s.rect(((rnd(i) * W - f * 14) % W + W) % W, 89 + (i % 2) * 8, 14, 2, hex('#6a55c0'));
    for (let i = 0; i < 7; i++) s.rect(((rnd(i + 20) * W - f * 18) % W + W) % W, 10 + i * 9, 10 + rnd(i) * 14, 1, hex('#8a7ae0'));
    figure(s, 'Bolt', 'run', t * 2, { hip: 60 });
    s.caption('ON MY WAY');
  }],
  ['fight-me', 'Fight me', 1.6, (s, t, f) => {
    s.fill(hex('#5a1f2a')); floor(s, 86, hex('#3a1420'), hex('#ff4d6d'));
    figure(s, 'Knight', 'attack', t * 2, { hip: 54 });
    s.caption('FIGHT ME');
  }],
  ['bye-monday', 'Bye Monday', 1.6, (s, t, f) => {
    bands(s, hex('#7ad0f0'), hex('#c8f0ff')); floor(s, 86, hex('#3a8a5a'), hex('#2a6a44'));
    figure(s, 'Striker', 'kick', Math.min(1, t * 1.5), { hip: 44 });
    const u = Math.max(0, (t - 0.3) / 0.5), bx = 78 + u * 90, by = 72 - u * 130 + u * u * 60;
    if (u < 1) { s.rect(bx, by, 18, 14, hex('#8a8fa8')); s.rect(bx, by, 18, 2, hex('#c8ccdc')); s.rect(bx + 4, by + 5, 10, 2, INK); s.rect(bx + 4, by + 9, 6, 2, INK); }
    if (u > 0 && u < 0.25) burst(s, 80, 72, 6, hex('#ffd23f'));
    s.caption('BYE MONDAY');
  }],
  ['backing-away', 'Backing away', 2.4, (s, t) => {
    s.fill(hex('#33226a')); floor(s, 86, hex('#24174a'), hex('#4b3794'));
    const step = Math.floor(Math.max(0, t - 0.25) * 16);
    figure(s, 'Agent', t < 0.25 ? 'idle' : 'walk', t < 0.25 ? t * 2 : 1 - (step % 4) / 4, { hip: 84 - step * 9 });
    s.caption('BACKING AWAY');
  }],
  ['we-did-it', 'We did it', 1.4, (s, t, f) => {
    bands(s, hex('#4a6cf0'), hex('#8a5cf0')); floor(s, 86, hex('#24174a'), hex('#ffd23f'));
    ['Rookie', 'Striker', 'Champ', 'Dancer', 'Unit 7'].forEach((who, i) => figure(s, who, 'cheer', t * 2 + i * 0.22, { view: 'front', scale: 1, hip: 18 + i * 23, ground: 86 }));
    confetti(s, f, 40);
    s.caption('WE DID IT');
  }],
  ['later', 'Later', 1.8, (s, t, f) => {
    bands(s, hex('#ff9f6b'), hex('#ff5f8a')); s.disc(64, 56, 26, hex('#ffe08a')); floor(s, 86, hex('#3a2048'), hex('#24142e'));
    figure(s, 'Rookie', 'walk', t * 2, { view: 'back' });
    s.caption('LATER');
  }],
  ['beep-boop', 'Beep boop', 1.4, (s, t, f) => {
    s.each((x, y) => ((x + Math.floor(f / 2)) % 16 === 0 || y % 16 === 0 ? hex('#2a4a6a') : hex('#101c2c')));
    floor(s, 86, hex('#162436'), hex('#3ddc97'));
    figure(s, 'Guard', 'punch', (t * 2) % 1, { flip: t >= 0.5, hip: t >= 0.5 ? 70 : 58 });
    s.caption('BEEP BOOP');
  }],
  ['its-on', 'Its on', 1.2, (s, t, f) => {
    s.fill(hex(f % 6 < 1 ? '#6a55c0' : '#1b1036')); floor(s, 86, hex('#24174a'), hex('#b388ff'));
    figure(s, 'Knight', 'idle', t, { hip: 30 });
    figure(s, 'Guard', 'idle', t + 0.5, { hip: 98, flip: true });
    let y = 24;
    for (let x = 52; x < 78; x += 3) { const ny = 24 + Math.round((rnd(x + Math.floor(f / 2) * 9) - 0.5) * 18); s.rect(x, Math.min(y, ny), 3, Math.abs(ny - y) + 2, f % 4 < 2 ? hex('#ffd23f') : WHITE); y = ny; }
    s.caption("IT'S ON");
  }],
];

export const REACTION_LOOPS = LOOPS.map(([id, name, seconds, draw]) => ({ id, name, seconds, frames: Math.round(seconds * LOOP_FPS), draw }));

// One frame of a loop as RGBA, LOOP_W by LOOP_H.
export function drawLoop(loop, frame) {
  const s = stage(), f = ((frame % loop.frames) + loop.frames) % loop.frames;
  loop.draw(s, f / loop.frames, f);
  return s.data;
}
