import { CAST, FACES, VIEWS, BODIES, BODY_W, BODY_H, FACE_W, FACE_H, HAIRS, OUTFITS, MOVES, MOVE_SECONDS, REACTIONS, SKINS, HAIR_COLOURS, CLOTH_COLOURS, drawBody, drawFace, pickReaction } from '/src/characters.js';
import { shrinkGif, reduceGif, writeGif, GIF_SHAPES, GIF_TINTS } from '/src/gif.js';
import { GIPHY_HOME, GIPHY_MORE, giphySmall } from '/src/giphy.js';
import { drawShot, CINE_W, CINE_H, CINE_FPS, CINE_DEFAULTS, CINE_MOODS } from '/src/cinema.js';
import { drawRain, RAIN_DEFAULTS, RAIN_GRADES } from '/src/cinema-rain.js';
import { ICON_TOPICS, iconTopic } from '/src/icon-topics.js';
import { ART, ART_FPS } from '/src/art.js';
import { PARTS, SETS, stack } from '/src/art-parts.js';
import { UI_NAV, UI_PAGES, UI_THEMES, UI_THEME, UI_FPS, renderUi, lookTheme, uiLabels, uiIcons, UI_DISPLAY_FONTS, UI_HEAD_FONTS, UI_BORDERS, UI_SHADOWS } from '/src/ui.js';
import {
  DEFAULTS, FONT_LIST, FONTS, TREATMENT_LIST, TREATMENTS, PALETTE_LIST, PALETTES, IN_LIST, IN_ANIMS, LOOP_LIST, LOOP_ANIMS, ICON_LIST, ICONS,
  renderFrame, renderStill, clipInfo, normalize, textSize, isHex, PICTURE_LIST, iconArt, iconColour, versionId, ICON_COLOURS, BACKDROP_LIST, SKY_LIST, SKIES, SCENERY_LIST, SCENERIES, FX_LIST, MAX_FX, SCENE_INS,
} from '/src/engine.js';
import { LOOKS, mixLook, seeded } from '/src/looks.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const SAVE_KEY = 'pixel-type-settings-2';
const MY_KEY = 'pixel-type-my-text';   // your own words, shown on every gallery card
let myText = localStorage.getItem(MY_KEY) || '';
const FAV_KEY = 'pixel-type-favourites';
let favs = [];   // what the hearts have kept: looks, icons and illustrations
try { favs = JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { /* none saved */ }
// A tool's hearts: a list of keys kept in the browser, and the heart buttons that show and change it.
function keeper(storeKey, seed = []) {
  let list = null;
  try { list = JSON.parse(localStorage.getItem(storeKey)); } catch { /* none saved */ }
  if (!Array.isArray(list)) list = seed;
  let hearts = [];
  return {
    has: (key) => list.includes(key),
    heart(key, name, after) {
      const icon = el('i'), fav = el('button', { type: 'button', className: 'fav' }, icon);
      const paint = () => {
        const on = list.includes(key);
        fav.setAttribute('aria-pressed', String(on));
        fav.setAttribute('aria-label', on ? `Remove ${name} from Saved` : `Save ${name}`);
        icon.className = on ? 'ph-fill ph-heart' : 'ph ph-heart';
      };
      paint();
      fav.onclick = (e) => {
        e.stopPropagation();
        list = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
        localStorage.setItem(storeKey, JSON.stringify(list));
        hearts = hearts.filter((h) => h.fav.isConnected || h.fav === fav);
        for (const h of hearts) if (h.key === key) h.paint();
        if (after) after();
      };
      fav.onkeydown = (e) => e.stopPropagation();
      hearts.push({ key, fav, paint });
      return fav;
    },
  };
}

let state = normalize(DEFAULTS);
try { state = normalize(JSON.parse(localStorage.getItem(SAVE_KEY)) || DEFAULTS); } catch { /* start fresh */ }
let lastColour = isHex(state.bg) ? state.bg : '#1a1433';

const canvas = $('canvas');
let playing = true, startedAt = performance.now(), shownFrame = -1, dirty = true, scrubTo = 0;
const stale = { gallery: true, play: true };
const refreshers = [];   // run after any change, to keep every control in step

function draw(target, pixels, W, H) {
  if (target.width !== W || target.height !== H) { target.width = W; target.height = H; }
  target.getContext('2d').putImageData(new ImageData(pixels, W, H), 0, 0);
}

function change(fn, { replay = false } = {}) {
  fn();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  dirty = true;
  for (const r of refreshers) r();
  if (replay) restart();
  stale.gallery = stale.play = true;
}

function restart() { startedAt = performance.now(); playing = true; setPlayIcon(); }
function setPlayIcon() {
  $('play').firstElementChild.className = playing ? 'ph ph-pause' : 'ph ph-play';
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
}

// ---------- control builders ----------

function segmented(box, options, get, set) {
  box.replaceChildren(...options.map(([value, label, icon]) => {
    const b = el('button', { type: 'button' });
    if (icon) { b.append(el('i', { className: `ph ${icon}` })); b.setAttribute('aria-label', label); b.title = label; } else b.textContent = label;
    b.onclick = () => set(value);
    b.value = value;
    return b;
  }));
  refreshers.push(() => { for (const b of box.children) b.setAttribute('aria-pressed', String(String(get()) === b.value)); });
}

// options() returns [{ id, name }] with { head: 'Label' } rows between groups.
function dropdown(box, options, get, set) {
  const label = el('span');
  const btn = el('button', { type: 'button', className: 'dd-btn' }, label, el('i', { className: 'ph ph-caret-down' }));
  btn.setAttribute('aria-haspopup', 'listbox');
  const list = el('ul', { className: 'dd-list', hidden: true });
  list.setAttribute('role', 'listbox');
  let rows = [], active = 0;

  const build = () => {
    rows = [];
    list.replaceChildren(...options().map((o) => {
      if (o.head) return el('li', { className: 'head', textContent: o.head });
      const li = el('li', {}, o.name, el('i', { className: 'ph ph-check' }));
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(o.id === get()));
      const idx = rows.length;
      li.onmouseenter = () => mark(idx);
      li.onclick = () => choose(idx);
      rows.push({ li, id: o.id });
      return li;
    }));
  };
  const mark = (idx) => {
    active = (idx + rows.length) % rows.length;
    rows.forEach((r, k) => r.li.classList.toggle('active', k === active));
    rows[active].li.scrollIntoView({ block: 'nearest' });
  };
  const open = () => { build(); list.hidden = false; btn.setAttribute('aria-expanded', 'true'); mark(Math.max(0, rows.findIndex((r) => r.id === get()))); };
  const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const choose = (idx) => { close(); btn.focus(); set(rows[idx].id); };

  btn.onclick = () => (list.hidden ? open() : close());
  btn.onkeydown = (e) => {
    if (list.hidden) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(active - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') close();
  };
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) close(); });
  box.replaceChildren(btn, list);
  refreshers.push(() => { label.textContent = options().find((o) => o.id === get())?.name ?? ''; });
}

function slider(id, get, set, format) {
  const input = $(id);
  const out = input.parentElement.querySelector('output');
  input.oninput = () => set(Number(input.value));
  refreshers.push(() => { input.value = get(); out.textContent = format(get()); });
}

const sensibleScale = (fontId, pixel) => Math.max(1, Math.min(8, Math.round((30 * 6) / (FONTS[fontId].height * pixel))));

// A still of some text, scaled up as far as it fits the thumbnail.
function thumb(target, extra, W, H) {
  const spec = { ...state, icon: '', decor: [], fx: [], sky: 'none', scenery: 'none', kicker: '', sub: '', backdrop: 'none', view: 'flat', depth: 0, dir: 'dr', width: W, height: H, pixel: 1, bg: PALETTES[state.palette].bg, ...extra };
  const size = textSize(spec);
  // Tall fonts that overflow even at the smallest size get a finer canvas.
  if (size.w > W - 10 || size.h > H - 6) { W *= 2; H *= 2; spec.width = W; spec.height = H; }
  spec.scale = Math.max(1, Math.floor(Math.min((W - 10) / size.w, (H - 6) / size.h)));
  draw(target, renderStill(spec), W, H);
}

function cardGrid(box, list, get, set, paint, label = true) {
  box.replaceChildren(...list.map((item) => {
    const c = el('canvas');
    const b = el('button', { type: 'button', className: 'card' }, c);
    if (label) b.append(el('span', { textContent: item.name }));
    else { b.setAttribute('aria-label', item.name); b.title = item.name; }
    b.onclick = () => set(item.id);
    b.refresh = () => { const v = get(); b.setAttribute('aria-pressed', String(Array.isArray(v) ? v.includes(item.id) : v === item.id)); paint(item, c); };
    return b;
  }));
  refreshers.push(() => { for (const b of box.children) b.refresh(); });
}

// ---------- tabs ----------

let tab = 'text';
function showTab(name) {
  tab = name;
  // The Play tab swaps the preview for the playground.
  $('canvas').hidden = name === 'play'; $('play-canvas').hidden = name !== 'play'; $('transport').hidden = name === 'play';
  $('stage').classList.toggle('playing', name === 'play');
  for (const b of $('tabs').children) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const p of document.querySelectorAll('.pane')) p.hidden = p.dataset.pane !== name;
  localStorage.setItem('pixel-type-tab', name);
}
for (const b of $('tabs').children) b.onclick = () => showTab(b.dataset.tab);

// ---------- Text tab ----------

refreshers.push(() => { if (document.activeElement !== $('text')) $('text').value = state.text; });
$('text').oninput = (e) => change(() => { state.text = e.target.value; });
for (const id of ['kicker', 'sub']) {
  $(id).oninput = (e) => change(() => { state[id] = e.target.value; });
  refreshers.push(() => { if (document.activeElement !== $(id)) $(id).value = state[id] || ''; });
}
slider('scale', () => state.scale, (v) => change(() => { state.scale = v; }), String);

cardGrid($('fonts'), FONT_LIST, () => state.font, (id) => change(() => {
  state.font = id;
  // Keep the text a sensible size when switching between small and tall fonts.
  state.scale = sensibleScale(id, state.pixel);
}, { replay: true }), (font, c) => thumb(c, { text: font.sample || font.name, font: font.id, treatment: 'flat' }, 96, 38), false);

const iconTiles = [{ id: '', name: 'No icon' }, ...ICON_LIST].map((icon) => {
  const b = el('button', { type: 'button', className: 'tile', title: icon.name });
  b.setAttribute('aria-label', icon.name);
  if (!icon.bm) b.append(el('i', { className: 'ph ph-prohibit' }));
  else {
    const c = el('canvas', { width: 12, height: 12 });
    const g = c.getContext('2d');
    g.fillStyle = '#ececf1';
    icon.bm.rows.forEach((r, y) => r.forEach((v, x) => { if (v) g.fillRect(x, y, 1, 1); }));
    b.append(c);
  }
  b.onclick = () => change(() => { state.icon = icon.id; }, { replay: true });
  b.value = icon.id;
  return b;
});
$('icons').replaceChildren(...iconTiles);
segmented($('icon-pos'), [['left', 'Left'], ['right', 'Right'], ['above', 'Above']], () => state.iconPos, (v) => change(() => { state.iconPos = v; }));
refreshers.push(() => {
  for (const b of iconTiles) b.setAttribute('aria-pressed', String(b.value === state.icon));
  $('icon-pos-row').hidden = !state.icon;
  $('icon-name').textContent = ICONS[state.icon]?.name ?? 'None';
  $('font-name').textContent = FONTS[state.font].name[0] + FONTS[state.font].name.slice(1).toLowerCase();
});

// ---------- Scene tab ----------

// Sky, scenery and patterns need a colour background, so picking one switches to it.
const needColour = () => { if (!isHex(state.bg)) state.bg = lastColour; };
const skyButtons = SKY_LIST.map((sky) => {
  const b = el('button', { type: 'button', className: 'swatch', title: sky.name, value: sky.id });
  b.setAttribute('aria-label', `Sky: ${sky.name}`);
  if (sky.swatch) b.style.background = `linear-gradient(${sky.swatch.join(',')})`;
  else b.append(el('i', { className: 'ph ph-prohibit' }));
  b.onclick = () => change(() => { state.sky = sky.id; if (sky.id !== 'none') needColour(); });
  return b;
});
$('skies').replaceChildren(...skyButtons);
const sceneThumb = (extra, frame) => (item, c) => draw(c, renderFrame({ ...DEFAULTS, text: '', width: 96, height: 54, pixel: 1, palette: state.palette, bg: isHex(state.bg) ? state.bg : '#1a1433', sky: state.sky, ...extra(item) }, frame), 96, 54);
segmented($('scene-in'), SCENE_INS.map((x) => [x.id, x.name]), () => state.sceneIn, (v) => change(() => { state.sceneIn = v; }, { replay: true }));
cardGrid($('sceneries'), SCENERY_LIST, () => state.scenery, (id) => change(() => { state.scenery = id; if (id !== 'none') needColour(); }), sceneThumb((item) => ({ scenery: item.id }), 0), false);
cardGrid($('fxs'), FX_LIST, () => state.fx, (id) => change(() => {
  state.fx = state.fx.includes(id) ? state.fx.filter((x) => x !== id) : [...state.fx, id].slice(-MAX_FX);
}), sceneThumb((item) => ({ fx: [item.id], sky: 'none', bg: '#1a1433' }), 30), false);
refreshers.push(() => {
  if (!Array.isArray(state.fx)) state.fx = [];
  for (const b of skyButtons) b.setAttribute('aria-pressed', String(b.value === state.sky));
  $('sky-name').textContent = SKIES[state.sky]?.name ?? '';
  $('scenery-name').textContent = SCENERIES[state.scenery]?.name ?? '';
  $('fx-count').textContent = state.fx.length ? `${state.fx.length} of ${MAX_FX}` : 'None';
});
dropdown($('backdrop'), () => BACKDROP_LIST, () => state.backdrop, (v) => change(() => { state.backdrop = v; if (v !== 'none') needColour(); }));

// Scattered icons: click to add one to the scene, click again to take it out.
const MAX_DECOR = 8;
const decorTiles = [...PICTURE_LIST, ...ICON_LIST].map((icon) => {
  const b = el('button', { type: 'button', className: 'tile', title: icon.name, value: icon.id });
  b.setAttribute('aria-label', icon.name);
  const n = icon.size || 12;
  const c = el('canvas', { width: n, height: n });
  const g = c.getContext('2d');
  g.fillStyle = '#ececf1';
  if (icon.bm) icon.bm.rows.forEach((r, y) => r.forEach((v, x) => { if (v) g.fillRect(x, y, 1, 1); }));
  else icon.rows.forEach((r, y) => r.forEach((col, x) => { if (col) { g.fillStyle = `rgb(${col})`; g.fillRect(x, y, 1, 1); } }));
  b.append(c);
  b.onclick = () => change(() => {
    // A coloured version of an icon ("heart@3s@ff4d6d") counts as that icon.
    state.decor = state.decor.some((id) => id.split('@')[0] === icon.id) ? state.decor.filter((id) => id.split('@')[0] !== icon.id) : [...state.decor, icon.id].slice(0, MAX_DECOR);
  });
  return b;
});
$('decor').replaceChildren(...decorTiles);
refreshers.push(() => {
  if (!Array.isArray(state.decor)) state.decor = [];
  for (const b of decorTiles) b.setAttribute('aria-pressed', String(state.decor.some((id) => id.split('@')[0] === b.value)));
  $('decor-count').textContent = state.decor.length ? `${state.decor.length} of ${MAX_DECOR}` : 'None';
});

// ---------- Look tab ----------

cardGrid($('styles'), TREATMENT_LIST, () => state.treatment, (id) => change(() => { state.treatment = id; }), (t, c) => thumb(c, { text: 'Ab', treatment: t.id }, 62, 40));

const paletteChips = PALETTE_LIST.map((p) => {
  const b = el('button', { type: 'button', className: 'chip', title: p.name, value: p.id });
  b.setAttribute('aria-label', p.name);
  for (const col of [p.bg, p.fill, p.fill2, p.shade]) b.append(el('i', { style: `background:${col}` }));
  b.onclick = () => change(() => { state.palette = p.id; });
  return b;
});
$('palettes').replaceChildren(...paletteChips);
refreshers.push(() => {
  for (const b of paletteChips) b.setAttribute('aria-pressed', String(b.value === state.palette));
  $('palette-name').textContent = PALETTES[state.palette].name;
  $('style-name').textContent = TREATMENTS[state.treatment].name;
});

slider('depth', () => state.depth, (v) => change(() => { state.depth = v; }), (v) => (v ? String(v) : 'Auto'));
segmented($('dir'), [
  ['dr', 'Down right', 'ph-arrow-down-right'], ['d', 'Down', 'ph-arrow-down'], ['dl', 'Down left', 'ph-arrow-down-left'],
  ['ur', 'Up right', 'ph-arrow-up-right'], ['ul', 'Up left', 'ph-arrow-up-left'],
], () => state.dir, (v) => change(() => { state.dir = v; }));
segmented($('view'), [['flat', 'Flat'], ['iso-up', 'Isometric up'], ['iso-down', 'Isometric down']], () => state.view, (v) => change(() => { state.view = v; }));

// ---------- Motion tab ----------

const fits = () => FONTS[state.font].fits || { in: [], loop: [], why: '' };
function picks(box, ids, lookup, get, set) {
  box.replaceChildren(...ids().map((id) => {
    const b = el('button', { type: 'button', textContent: lookup[id].name });
    b.setAttribute('aria-pressed', String(get() === id));
    b.onclick = () => set(id);
    return b;
  }));
}
// Suggested animations first, under the font's name, then everything.
const grouped = (list, key) => () => {
  const top = fits()[key].filter((id) => list.some((a) => a.id === id));
  const name = FONTS[state.font].name;
  return [{ head: `Fits ${name[0] + name.slice(1).toLowerCase()}` }, ...top.map((id) => list.find((a) => a.id === id)), { head: 'All' }, ...list.filter((a) => !top.includes(a.id))];
};
const setIn = (v) => change(() => { state.anim.in = v; }, { replay: true });
const setLoop = (v) => change(() => { state.anim.loop = v; });
const setOut = (v) => change(() => { state.anim.out = v; });
dropdown($('anim-in'), grouped(IN_LIST, 'in'), () => state.anim.in, setIn);
dropdown($('anim-loop'), grouped(LOOP_LIST, 'loop'), () => state.anim.loop, setLoop);
dropdown($('anim-out'), grouped(IN_LIST, 'in'), () => state.anim.out, setOut);
segmented($('unit'), [['letter', 'Letter'], ['word', 'Word'], ['line', 'Line'], ['all', 'All']], () => state.unit, (v) => change(() => { state.unit = v; }, { replay: true }));
refreshers.push(() => {
  const name = FONTS[state.font].name;
  $('fits-font').textContent = name[0] + name.slice(1).toLowerCase();
  $('fits-why').textContent = fits().why;
  picks($('fits-in'), () => fits().in, IN_ANIMS, () => state.anim.in, setIn);
  picks($('fits-loop'), () => fits().loop, LOOP_ANIMS, () => state.anim.loop, setLoop);
});

const secs = (v) => `${v.toFixed(1)}s`;
slider('t-in', () => state.timing.in, (v) => change(() => { state.timing.in = v; }), secs);
slider('t-hold', () => state.timing.hold, (v) => change(() => { state.timing.hold = v; }), secs);
slider('t-out', () => state.timing.out, (v) => change(() => { state.timing.out = v; }), secs);
slider('step', () => state.stepRate, (v) => change(() => { state.stepRate = v; }), String);

// ---------- Output tab ----------

const bgMode = () => (state.bg === 'transparent' || state.bg === 'green' ? state.bg : 'colour');
segmented($('bg-mode'), [['transparent', 'See-through'], ['colour', 'Colour'], ['green', 'Green screen']], bgMode, (v) => change(() => { state.bg = v === 'colour' ? lastColour : v; }));
const SWATCHES = ['#000000', '#ffffff', '#1a1433', '#0b1d33', '#0f1f1a', '#26060c', '#f6ecd8', '#ffe3f1', '#e8f4ff', '#0000ff'];
const swatchButtons = SWATCHES.map((hex) => {
  const b = el('button', { type: 'button', className: 'swatch', title: hex, value: hex, style: `background:${hex}` });
  b.setAttribute('aria-label', `Background ${hex}`);
  b.onclick = () => change(() => { state.bg = lastColour = hex; });
  return b;
});
$('bg-swatches').replaceChildren(...swatchButtons);
$('bg-hex').oninput = (e) => {
  const v = e.target.value.trim().replace(/^#?/, '#').toLowerCase();
  e.target.classList.toggle('bad', !isHex(v));
  if (isHex(v)) change(() => { state.bg = lastColour = v; });
};
refreshers.push(() => {
  $('bg-colour').hidden = bgMode() !== 'colour';
  for (const b of swatchButtons) b.setAttribute('aria-pressed', String(b.value === state.bg));
  if (document.activeElement !== $('bg-hex')) { $('bg-hex').value = lastColour; $('bg-hex').classList.remove('bad'); }
  // MP4 cannot be see-through, so say what it will come out on.
  document.querySelector('[data-format="mov"] span').textContent = state.bg === 'transparent' ? 'MOV, see-through' : 'MOV';
  document.querySelector('[data-format="mp4"] span').textContent = state.bg === 'transparent' ? 'MP4, on green' : 'MP4';
  document.querySelector('[data-format="png"] span').textContent = state.bg === 'transparent' ? 'PNG frames, see-through' : 'PNG frames';
});

segmented($('pixel'), [3, 4, 5, 6, 8, 10, 12].map((n) => [n, String(n)]), () => state.pixel, (v) => change(() => { state.pixel = v; }));

for (const b of document.querySelectorAll('.exports .btn')) {
  b.onclick = async () => {
    const status = $(b.dataset.layers ? 'layer-status' : 'status');
    const all = document.querySelectorAll('.exports .btn');
    all.forEach((x) => { x.disabled = true; });
    status.className = 'status';
    status.textContent = 'Rendering…';
    try {
      const res = await fetch('/api/export', { method: 'POST', body: JSON.stringify({ spec: state, format: b.dataset.format, layers: Boolean(b.dataset.layers) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      status.textContent = data.layers ? `Saved ${data.layers.length} ${data.layers.length === 1 ? 'layer' : 'layers'} to ${data.file}` : `Saved to ${data.file}`;
    } catch (e) {
      status.className = 'status error';
      status.textContent = `Export failed: ${e.message}`;
    }
    all.forEach((x) => { x.disabled = false; });
  };
}

// ---------- Presets tab ----------

let presets = [];
let allFormat = 'mov';
const api = async (url, options) => {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
};
const say = (id, text, error = false) => { $(id).className = error ? 'status error' : 'status'; $(id).textContent = text; };

function drawPresets() {
  $('preset-count').textContent = presets.length ? String(presets.length) : '';
  $('export-all-section').hidden = !presets.length;
  if (!presets.length) { $('preset-list').replaceChildren(el('p', { className: 'empty', textContent: 'Nothing saved yet.' })); return; }
  $('preset-list').replaceChildren(...presets.map((p) => {
    const c = el('canvas');
    const open = el('button', { type: 'button', className: 'card', title: `Load ${p.name}` }, c, el('span', { textContent: p.name }));
    open.onclick = () => {
      change(() => { state = normalize(p.spec); if (isHex(state.bg)) lastColour = state.bg; }, { replay: true });
      $('preset-name').value = p.name;
    };
    // A still of the preset as saved, on its own background or its palette's.
    const pal = PALETTES[p.spec.palette] || PALETTE_LIST[0];
    const spec = { ...p.spec, width: 96, height: 44, pixel: 1, bg: isHex(p.spec.bg) ? p.spec.bg : pal.bg };
    const size = textSize(spec);
    if (size.w > 86 || size.h > 38) { spec.width = 192; spec.height = 88; }
    spec.scale = Math.max(1, Math.floor(Math.min((spec.width - 10) / size.w, (spec.height - 6) / size.h)));
    draw(c, renderStill(spec), spec.width, spec.height);

    // Deleting takes two clicks: the bin, then "Delete".
    const del = el('button', { type: 'button', className: 'del', title: `Delete ${p.name}` }, el('i', { className: 'ph ph-trash' }));
    del.setAttribute('aria-label', `Delete ${p.name}`);
    del.onclick = async () => {
      if (!del.classList.contains('sure')) {
        del.classList.add('sure');
        del.textContent = 'Delete';
        setTimeout(() => { if (del.isConnected) { del.classList.remove('sure'); del.replaceChildren(el('i', { className: 'ph ph-trash' })); } }, 3000);
        return;
      }
      try { await api(`/api/presets?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' }); await loadPresets(); say('preset-status', `Deleted ${p.name}.`); }
      catch (e) { say('preset-status', `Could not delete: ${e.message}`, true); }
    };
    return el('div', { className: 'preset' }, open, del);
  }));
}
async function loadPresets() {
  try { presets = await api('/api/presets'); drawPresets(); stale.gallery = true; if (view === 'gallery') buildGallery(); }
  catch (e) { say('preset-status', `Could not load presets: ${e.message}`, true); }
}

async function savePreset() {
  const name = $('preset-name').value.trim();
  if (!name) { say('preset-status', 'Type a name first.', true); $('preset-name').focus(); return; }
  try {
    const saved = await api('/api/presets', { method: 'POST', body: JSON.stringify({ name, spec: state }) });
    const replaced = presets.some((p) => p.id === saved.id);
    await loadPresets();
    say('preset-status', replaced ? `Updated ${saved.name}.` : `Saved ${saved.name}.`);
  } catch (e) { say('preset-status', `Could not save: ${e.message}`, true); }
}
$('preset-save').onclick = savePreset;
$('preset-name').onkeydown = (e) => { if (e.key === 'Enter') savePreset(); };

segmented($('all-format'), [['mov', 'MOV'], ['mp4', 'MP4'], ['png', 'PNG frames']], () => allFormat, (v) => { allFormat = v; for (const r of refreshers) r(); });
$('export-all').onclick = async () => {
  $('export-all').disabled = true;
  say('all-status', `Rendering ${presets.length} ${presets.length === 1 ? 'clip' : 'clips'}…`);
  try {
    const r = await api('/api/export-all', { method: 'POST', body: JSON.stringify({ format: allFormat }) });
    say('all-status', `Saved ${r.count} ${r.count === 1 ? 'clip' : 'clips'} to ${r.folder}`);
  } catch (e) { say('all-status', `Export failed: ${e.message}`, true); }
  $('export-all').disabled = false;
};
loadPresets();

// ---------- views: gallery, editor, icons, saved ----------

let view = 'gallery', galleryFor = '';
function showView(name) {
  if (!['gallery', 'editor', 'icons', 'illustrations', 'saved', 'gif', 'cinema', 'ui'].includes(name)) name = 'editor';
  view = name;
  const shown = name === 'saved' ? 'gallery' : name;   // Saved is the gallery showing only your favourites
  for (const v of document.querySelectorAll('.view')) v.hidden = v.dataset.view !== shown;
  for (const b of $('views').children) b.setAttribute('aria-current', String(b.dataset.go === name));
  // Pixel Gif is its own small app: its own name and tabs in the top bar.
  $('views').hidden = ['gif', 'cinema', 'ui', 'icons', 'illustrations'].includes(name); $('gif-views').hidden = name !== 'gif'; $('cine-views').hidden = name !== 'cinema'; $('icon-views').hidden = name !== 'icons'; $('ui-views').hidden = name !== 'ui'; $('art-views').hidden = name !== 'illustrations'; brandShown = -1;
  $('brand').setAttribute('aria-label', `${{ gif: 'Pixel Gif', cinema: 'Pixel Cinema', ui: 'Pixel UI', icons: 'Pixel Icons', illustrations: 'Pixel Illustration' }[name] || 'Pixel Type'}, open the gallery`);
  localStorage.setItem('pixel-type-view', name);
  $('gallery-tools').hidden = $('hero').hidden = name === 'saved';
  $('mytext-bar').hidden = name === 'saved' || $('mytext-toggle').getAttribute('aria-expanded') !== 'true';
  if (shown === 'gallery' && (stale.gallery || galleryFor !== name)) buildGallery();
  if (name === 'illustrations' && !artBuilt) buildArt();
  if (name === 'editor') { dirty = true; restart(); }
}
for (const b of $('views').children) b.onclick = () => showView(b.dataset.go);
$('brand').onclick = () => { if (view === 'gif') { gifTab = 'gallery'; showGifTab(); } else if (view === 'icons') showIconsTab('library'); else if (view === 'ui') showUiTab('gallery'); else if (view === 'cinema') showCineTab('gallery'); else if (view === 'illustrations') showArtTab('gallery'); else showView('gallery'); };

// ---------- playground: pixels that dodge the pointer ----------

// Each mode: id, name, Phosphor icon, and what to do with the pointer.
const PLAY_MODES = [
  ['push', 'Push', 'ph-hand-pointing', 'Move over the pixels to push them away. Click to blast them.'],
  ['magnet', 'Magnet', 'ph-magnet', 'Pixels are pulled towards the pointer.'],
  ['swirl', 'Swirl', 'ph-spiral', 'Pixels spin around the pointer.'],
  ['hole', 'Black hole', 'ph-circle-notch', 'Everything nearby is dragged in and spun.'],
  ['jelly', 'Jelly', 'ph-drop', 'Push the pixels and they wobble back.'],
  ['wind', 'Wind', 'ph-wind', 'Sweep the pointer to blow pixels the way it moves.'],
  ['scatter', 'Scatter', 'ph-shuffle', 'Pixels fly off in every direction.'],
  ['melt', 'Melt', 'ph-drop-half-bottom', 'Touched pixels drip to the floor, then climb back.'],
  ['drop', 'Drop', 'ph-arrow-fat-line-down', 'Click and the whole thing falls and bounces.'],
  ['explode', 'Explode', 'ph-fire', 'Click to blow everything outwards.'],
  ['wave', 'Wave', 'ph-waves', 'Ripples spread out from the pointer.'],
  ['stretch', 'Stretch', 'ph-arrows-out-line-horizontal', 'The pixels lean towards the pointer.'],
  ['lens', 'Lens', 'ph-magnifying-glass-plus', 'The pointer magnifies what is under it.'],
  ['shake', 'Shake', 'ph-vibrate', 'Pixels near the pointer rattle.'],
  ['glitch', 'Glitch', 'ph-lightning', 'Rows near the pointer jump sideways.'],
  ['paint', 'Paint', 'ph-paint-brush', 'Brush rainbow colour onto the pixels.'],
  ['glow', 'Glow', 'ph-sun', 'The pointer is a light that brightens the pixels.'],
];
let playMode = localStorage.getItem('pixel-type-play-mode') || 'push';
if (!PLAY_MODES.some((m) => m[0] === playMode)) playMode = 'push';
const plays = [];
const noise = (a, b) => { let h = (Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 7919, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hue = (h) => [0, 2, 4].map((o) => Math.round(128 + 127 * Math.cos(((h / 60 + o) * Math.PI) / 3)));

function makePlay(canvas, stage) {
  const P = { W: 1, H: 1, parts: [], bg: [0, 0, 0], mx: -999, my: -999, lx: -999, ly: -999, blast: 0, t: 0 };
  // px is RGBA; every pixel that is not see-through becomes a loose part.
  P.load = (px, W, H, bg) => {
    P.W = W; P.H = H; P.bg = bg; P.parts = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      if (px[o + 3]) P.parts.push({ hx: x, hy: y, x, y, vx: 0, vy: 0, r: px[o], g: px[o + 1], b: px[o + 2], r0: px[o], g0: px[o + 1], b0: px[o + 2], loose: 0 });
    }
  };
  // Back to the drawing as it was, for a change of mode.
  P.reset = () => { for (const p of P.parts) { p.loose = 0; p.r = p.r0; p.g = p.g0; p.b = p.b0; } };
  P.step = () => {
    const { W, H, parts, bg, mx, my } = P, m = playMode, t = P.t++, s = Math.max(1, W / 320), away = mx < -900;
    const pvx = away || P.lx < -900 ? 0 : mx - P.lx, pvy = away || P.lx < -900 ? 0 : my - P.ly;
    P.lx = mx; P.ly = my;
    const img = new Uint8ClampedArray(W * H * 4);
    for (let k = 0; k < img.length; k += 4) { img[k] = bg[0]; img[k + 1] = bg[1]; img[k + 2] = bg[2]; img[k + 3] = 255; }
    const far = Math.hypot(W, H);
    for (const p of parts) {
      const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy) || 1;
      const hdx = p.hx - mx, hdy = p.hy - my, hd = Math.hypot(hdx, hdy);
      let spring = 0.05, damp = 0.86, cr = p.r, cg = p.g, cb = p.b, tx = null, ty = p.hy;
      const push = (R, f) => { if (d < R) { const a = ((R - d) / R) * f; p.vx += (dx / d) * a; p.vy += (dy / d) * a; } };
      if (m === 'push') push((P.blast ? 60 : 16) * s, P.blast ? 9 : 2.2);
      else if (m === 'jelly') { push((P.blast ? 60 : 22) * s, P.blast ? 9 : 2.6); spring = 0.09; damp = 0.965; }
      else if (m === 'magnet') { if (d > 2) push(48 * s, -1.4); }
      else if (m === 'swirl') { const R = 58 * s; if (d < R) { const a = ((R - d) / R) * 1.7; p.vx += (-dy / d) * a - (dx / d) * 0.3; p.vy += (dx / d) * a - (dy / d) * 0.3; } }
      else if (m === 'hole') { const R = 120 * s; spring = 0.02; if (d < R && d > 2) { const a = (R - d) / R; p.vx += ((-dx / d) * 1.3 - (dy / d) * 1.6) * a; p.vy += ((-dy / d) * 1.3 + (dx / d) * 1.6) * a; } }
      else if (m === 'wind') { const R = 52 * s; if (d < R) { p.vx += pvx * 0.3 * ((R - d) / R); p.vy += pvy * 0.3 * ((R - d) / R); } }
      else if (m === 'scatter') { if (d < 20 * s) { p.vx += (Math.random() - 0.5) * 12; p.vy += (Math.random() - 0.5) * 12; } }
      else if (m === 'explode') { if (P.blast) { const a = 16 * (1 - d / far); p.vx += (dx / d) * a; p.vy += (dy / d) * a; } }
      else if (m === 'melt') { if (hd < 14 * s || d < 8 * s) p.loose = 150; }
      else if (m === 'drop') { if (P.blast) { p.loose = 190; p.vx += (Math.random() - 0.5) * 3; } push(16 * s, 2.2); }
      else if (m === 'paint') { if (hd < 12 * s) [p.r, p.g, p.b] = hue(t * 5 + hd * 8); cr = p.r; cg = p.g; cb = p.b; }
      else if (m === 'glow') { const a = Math.max(0, 1 - hd / (46 * s)); cr += (255 - cr) * a; cg += (255 - cg) * a; cb += (255 - cb) * a; if (!away && a === 0) { cr *= 0.45; cg *= 0.45; cb *= 0.45; } }
      else if (m === 'wave') { tx = p.hx; ty = p.hy + Math.sin(hd / (5 * s) - t * 0.35) * 5 * s * Math.max(0, 1 - hd / (95 * s)); }
      else if (m === 'stretch') { const a = Math.max(0, 1 - hd / (85 * s)) * 0.6; tx = p.hx - hdx * a; ty = p.hy - hdy * a; }
      else if (m === 'lens') { const R = 44 * s, a = hd < R ? 1 + (1 - hd / R) * 1.1 : 1; tx = mx + hdx * a; ty = my + hdy * a; if (away) { tx = p.hx; ty = p.hy; } }
      else if (m === 'shake') { const a = Math.max(0, 1 - hd / (70 * s)) * 5 * s; tx = p.hx + (Math.random() - 0.5) * 2 * a; ty = p.hy + (Math.random() - 0.5) * 2 * a; }
      else if (m === 'glitch') { const band = 14 * s, a = Math.max(0, 1 - Math.abs(hdy) / band); tx = p.hx + (noise(Math.floor(p.hy / (2 * s)), Math.floor(t / 3)) - 0.5) * 26 * s * a; }

      if (tx !== null) {
        // These modes place the pixel directly, easing towards the spot.
        const ease = m === 'shake' || m === 'glitch' ? 1 : 0.35;
        p.vx = p.vy = 0; p.x += (tx - p.x) * ease; p.y += (ty - p.y) * ease;
      } else if (p.loose > 0) {
        // Falling: no pull home until the time runs out; the floor stops or bounces it.
        p.loose--;
        p.vy += 0.3 * s; p.vx *= 0.97;
        p.x += p.vx; p.y += p.vy;
        if (p.y > H - 1) { p.y = H - 1; p.vy = m === 'drop' ? -p.vy * 0.55 : 0; }
        if (p.x < 0 || p.x > W - 1) { p.x = Math.max(0, Math.min(W - 1, p.x)); p.vx = -p.vx * 0.5; }
      } else {
        p.vx = (p.vx + (p.hx - p.x) * spring) * damp;
        p.vy = (p.vy + (p.hy - p.y) * spring) * damp;
        p.x += p.vx; p.y += p.vy;
      }
      const X = Math.round(p.x), Y = Math.round(p.y);
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const o = (Y * W + X) * 4;
      img[o] = cr; img[o + 1] = cg; img[o + 2] = cb;
    }
    P.blast = 0;
    draw(canvas, img, W, H);
  };
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    P.mx = ((e.clientX - box.left) / box.width) * P.W;
    P.my = ((e.clientY - box.top) / box.height) * P.H;
  };
  stage.addEventListener('pointermove', point);
  stage.addEventListener('pointerdown', (e) => { point(e); P.blast = 1; });
  stage.addEventListener('pointerleave', () => { P.mx = P.my = P.lx = P.ly = -999; });
  plays.push(P);
  return P;
}
// The list of play modes, shown beside the editor's playground and an icon's.
function modeGrid(box, note) {
  box.replaceChildren(...PLAY_MODES.map(([id, name, icon]) => {
    const b = el('button', { type: 'button', className: 'card mode', value: id }, el('i', { className: `ph ${icon}` }), el('span', { textContent: name }));
    b.onclick = () => { playMode = id; localStorage.setItem('pixel-type-play-mode', id); for (const P of plays) P.reset(); for (const r of refreshers) r(); };
    return b;
  }));
  refreshers.push(() => {
    for (const b of box.children) b.setAttribute('aria-pressed', String(b.value === playMode));
    const hint = PLAY_MODES.find((x) => x[0] === playMode)[3];
    if (note.dataset.hint !== hint) { note.dataset.hint = hint; note.textContent = hint; }
  });
}
const hexRgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
const textPlay = makePlay($('play-canvas'), $('stage'));
modeGrid($('play-modes'), $('play-hint'));
function loadTextPlay() {
  stale.play = false;
  const spec = { ...state, bg: 'transparent', fx: [] };
  const info = clipInfo(spec);
  textPlay.load(renderStill(spec), info.W, info.H, hexRgb(isHex(state.bg) ? state.bg : PALETTES[state.palette].bg));
}

// ---------- icon pack: every icon in its coloured versions, and the pictures ----------

const ICON_FILTERS = [['all', 'All'], ['1', 'Solid'], ['2', '2 colours'], ['3', '3 colours'], ['shadow', 'Shadow'], ['back', 'Background'], ['pics', 'Pictures']];
const MIXED = [{ tones: 1 }, { tones: 2 }, { tones: 3 }, { tones: 3, shadow: true }, { tones: 2, back: 'square' }, { tones: 3, shadow: true, back: 'circle' }];
let iconFilter = localStorage.getItem('pixel-type-icon-filter') || 'all';
function versionFor(icon, i) {
  const pick = iconFilter === 'shadow' ? { tones: 1 + (i % 3), shadow: true }
    : iconFilter === 'back' ? { tones: 1 + (i % 3), shadow: i % 2 === 1, back: i % 2 ? 'circle' : 'square' }
      : ['1', '2', '3'].includes(iconFilter) ? { tones: Number(iconFilter) } : MIXED[i % MIXED.length];
  return { tones: 1, shadow: false, back: 'none', colour: iconColour(icon.id), ...pick };
}
const artOf = (icon, v) => (icon.bm ? iconArt(versionId(icon.id, v)) : icon);
// `shown` rows are drawn, counted from the bottom, so a card can build its art up row by row.
function paintArt(c, art, zoom, shown = art.size) {
  c.width = c.height = art.size;
  c.style.width = c.style.height = `${art.size * zoom}px`;
  const g = c.getContext('2d');
  art.rows.forEach((r, y) => { if (y >= art.size - shown) r.forEach((col, x) => { if (col) { g.fillStyle = `rgb(${col})`; g.fillRect(x, y, 1, 1); } }); });
}
// A heart that keeps something in Saved. `entry` is what Saved needs to draw it again.
function favButton(key, name, entry) {
  const heart = el('i');
  const fav = el('button', { type: 'button', className: 'fav' }, heart);
  const paint = () => {
    const on = favs.some((f) => f.key === key);
    fav.setAttribute('aria-pressed', String(on));
    fav.setAttribute('aria-label', on ? `Remove ${name} from Saved` : `Save ${name}`);
    heart.className = on ? 'ph-fill ph-heart' : 'ph ph-heart';
  };
  paint();
  fav.onclick = (e) => {
    e.stopPropagation();
    favs = favs.some((f) => f.key === key) ? favs.filter((f) => f.key !== key) : [...favs, { key, name, ...entry }];
    localStorage.setItem(FAV_KEY, JSON.stringify(favs));
    stale.gallery = true;
    paint();
    paintSavedFilters();
  };
  return fav;
}
const asButton = (b, open) => {
  b.setAttribute('role', 'button');
  b.onclick = open;
  b.onkeydown = (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } };
  return b;
};
// An icon or picture card: it builds up row by row under the pointer, opens its details, and can be saved.
function iconCard(icon, v) {
  const c = el('canvas'), art = artOf(icon, v);
  paintArt(c, art, 4);
  const fav = favButton(`art:${v ? versionId(icon.id, v) : icon.id}`, icon.name, { type: icon.bm ? 'icon' : 'illustration', icon: icon.id, v });
  const b = el('div', { className: 'gcard icard', tabIndex: 0 }, el('span', { className: 'art' }, c), el('div', { className: 'cap' }, el('span', { textContent: icon.name }), fav));
  let timer = 0;
  b.onpointerenter = () => {
    let n = 0;
    clearInterval(timer);
    timer = setInterval(() => { n += 1; paintArt(c, art, 4, n); if (n >= art.size) clearInterval(timer); }, 45);
  };
  b.onpointerleave = () => { clearInterval(timer); paintArt(c, art, 4); };
  return asButton(b, () => { showView('icons'); openDetail(icon, v); });
}
let iconTopicNow = localStorage.getItem('pixel-type-icon-topic') || 'all';
// Pixel Icons has two tabs in its top bar: every icon, and the ones the hearts have kept.
let iconsTab = 'library';
const findIcon = (id) => ICONS[id] || PICTURE_LIST.find((p) => p.id === id);
function showIconsTab(tab) {
  iconsTab = tab;
  detail = null; $('icon-detail').hidden = true; $('icon-browse').hidden = false;
  buildIcons();
}
function buildIcons() {
  for (const b of $('icon-views').children) b.setAttribute('aria-current', String(b.dataset.tab === iconsTab));
  const kept = iconsTab === 'saved' ? favs.filter((f) => f.icon && findIcon(f.icon)) : null;
  $('icon-filters').hidden = $('icon-topics').hidden = !!kept; $('icon-none').hidden = !kept || kept.length > 0;
  if (kept) { $('icon-pack').replaceChildren(...kept.map((f) => iconCard(findIcon(f.icon), f.v))); return; }
  // A topic narrows the icons to one subject; the pictures have no topic, so they show only under every topic.
  const icons = iconTopicNow === 'all' ? ICON_LIST : ICON_LIST.filter((i) => iconTopic(i.id) === iconTopicNow), pics = iconTopicNow === 'all' ? PICTURE_LIST : [];
  const list = iconFilter === 'pics' ? pics : iconFilter === 'all' ? [...icons, ...pics] : icons;
  $('icon-pack').replaceChildren(...list.map((icon, i) => {
    const v = icon.bm ? versionFor(icon, i) : null;
    return iconCard(icon, v);
  }));
}
segmented($('icon-topics'), [['all', `Every topic ${ICON_LIST.length}`], ...ICON_TOPICS.map((t) => [t.id, `${t.name} ${t.icons.length}`])], () => iconTopicNow, (v) => { iconTopicNow = v; localStorage.setItem('pixel-type-icon-topic', v); for (const r of refreshers) r(); buildIcons(); });
// Each filter says how many it holds, so the size of the library is always on show.
segmented($('icon-filters'), ICON_FILTERS.map(([id, label]) => [id, `${label} ${id === 'all' ? ICON_LIST.length + PICTURE_LIST.length : id === 'pics' ? PICTURE_LIST.length : ICON_LIST.length}`]), () => iconFilter, (v) => { iconFilter = v; localStorage.setItem('pixel-type-icon-filter', v); for (const r of refreshers) r(); buildIcons(); });
// Icon details: pick the version, use it in the editor, or play with it.
let detail = null, iconTab = 'details';
buildIcons();
for (const b of $('icon-views').children) b.onclick = () => showIconsTab(b.dataset.tab);
const iconPlay = makePlay($('icon-play-canvas'), $('icon-play-stage'));
modeGrid($('icon-play-modes'), $('icon-play-hint'));
const setDetail = (fn) => { fn(); drawDetail(); };
function drawDetail() {
  const art = artOf(detail.icon, detail.v);
  $('detail-name').textContent = detail.icon.name;
  $('detail-fav').replaceChildren(favButton(`art:${detail.v ? versionId(detail.icon.id, detail.v) : detail.icon.id}`, detail.icon.name, { type: detail.icon.bm ? 'icon' : 'illustration', icon: detail.icon.id, v: detail.v ? { ...detail.v } : null }));
  paintArt($('detail-canvas'), art, 14);
  $('detail-still').hidden = iconTab === 'play'; $('icon-play-stage').hidden = iconTab !== 'play';
  $('detail-options').hidden = !detail.v || iconTab === 'play';
  $('detail-actions').hidden = iconTab === 'play';
  $('icon-play-options').hidden = iconTab !== 'play';
  $('detail-beside').hidden = !detail.v;
  // The playground shows the same art, four times larger, in the middle of a small stage.
  const W = 160, H = 90, z = 4, px = new Uint8ClampedArray(W * H * 4), x0 = (W - art.size * z) >> 1, y0 = (H - art.size * z) >> 1;
  art.rows.forEach((r, y) => r.forEach((col, x) => {
    if (col) for (let v = 0; v < z; v++) for (let u = 0; u < z; u++) { const o = ((y0 + y * z + v) * W + x0 + x * z + u) * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255; }
  }));
  iconPlay.load(px, W, H, [27, 16, 54]);
  for (const r of refreshers) r();
}
function openDetail(icon, v) {
  detail = { icon, v: v ? { ...v } : null };
  iconTab = 'details';
  $('icon-browse').hidden = true; $('icon-detail').hidden = false;
  drawDetail();
}
$('detail-back').onclick = () => { detail = null; $('icon-detail').hidden = true; $('icon-browse').hidden = false; };
segmented($('detail-tabs'), [['details', 'Details'], ['play', 'Playground']], () => iconTab, (v) => setDetail(() => { iconTab = v; }));
segmented($('detail-tones'), [['1', 'Solid'], ['2', '2'], ['3', '3']], () => detail?.v?.tones, (v) => setDetail(() => { detail.v.tones = Number(v); }));
segmented($('detail-shadow'), [['false', 'Off'], ['true', 'On']], () => !!detail?.v?.shadow, (v) => setDetail(() => { detail.v.shadow = v === 'true'; }));
segmented($('detail-back-kind'), [['none', 'None'], ['square', 'Square'], ['circle', 'Circle']], () => detail?.v?.back, (v) => setDetail(() => { detail.v.back = v; }));
const colourButtons = ICON_COLOURS.map((hex) => {
  const b = el('button', { type: 'button', className: 'swatch', title: hex, value: hex });
  b.style.background = hex;
  b.setAttribute('aria-label', hex);
  b.onclick = () => setDetail(() => { detail.v.colour = hex; });
  return b;
});
$('detail-colours').replaceChildren(...colourButtons);
refreshers.push(() => { for (const b of colourButtons) b.setAttribute('aria-pressed', String(detail?.v?.colour === b.value)); });
$('detail-beside').onclick = () => { change(() => { state.icon = detail.icon.id; }, { replay: true }); showTab('text'); showView('editor'); };
$('detail-scatter').onclick = () => {
  const id = detail.v ? versionId(detail.icon.id, detail.v) : detail.icon.id;
  change(() => { state.decor = [...state.decor.filter((d) => d !== id), id].slice(-MAX_DECOR); }, { replay: true });
  showTab('scene'); showView('editor');
};

// ---------- Pixel Illustration: a wall of every scene, sky, effect, film backdrop, character and face ----------

const ART_KINDS = [['rooms', 'Rooms'], ['worlds', 'Worlds'], ['sets', 'Sets'], ['objects', 'Objects'], ['creatures', 'Creatures'], ['nature', 'Nature'], ['water', 'Water'], ['space', 'Space'], ['city', 'City'], ['castles', 'Castles'], ['skies', 'Skies'], ['effects', 'Effects'], ['cinema', 'Cinema'], ['people', 'People'], ['faces', 'Faces'], ['pieces', 'Pieces']];
// A piece's still: the first moment it has something to show (a sign that blinks starts dark).
const pieceAt = (p) => [0, 0.5, 1, 2, 4].find((t) => p.draw(t).some((v, i) => i % 4 === 3 && v)) || 0;
const artKindName = (id) => ART_KINDS.find(([k]) => k === id)[1];
// Scenes hearted before Pixel Illustration had its own Saved come along.
const artKeep = keeper('pixel-type-art-saved', favs.filter((f) => f.scenery).map((f) => f.key));
let artFilter = 'all', artTabNow = 'gallery', artBuilt = false, artList = [], artOpen = null, artHover = null, artShown = -1;
let artIn = localStorage.getItem('pixel-type-art-in') || 'none';
// Each scene is shown under the sky of a look that uses it.
const artSky = (id) => LOOKS.find((l) => l.scenery === id)?.sky || 'dusk';
const artSpec = (extra, w, h) => normalize({ text: '', bg: '#1a1433', width: w, height: h, pixel: 1, timing: { in: 0, hold: 3600, out: 0 }, anim: { in: 'none', loop: 'none', out: 'none' }, ...extra });
const useInType = (fn, tabName) => () => { change(() => { fn(); needColour(); }, { replay: true }); showTab(tabName); showView('editor'); };
// A piece drawn by the engine: a card-sized clip, and a larger one for its detail view (a scene can arrive with an entrance there).
function engineArt(key, name, kind, extra, h, use, entrance = false) {
  const spec = artSpec(extra, 240, h);
  let bigFor = null, big = null;
  return {
    key, name, kind, w: 240, h, fps: spec.fps, use, entrance,
    still: () => renderStill(spec), frame: (f) => renderFrame(spec, f % 9000),
    detail() {
      const arrive = entrance && artIn !== 'none', k = arrive ? artIn : '';
      if (bigFor !== k) {
        bigFor = k;
        const sp = artSpec({ ...extra, ...(arrive ? { sceneIn: artIn, timing: { in: 0.9, hold: 6, out: 0 } } : {}) }, 320, Math.round(h * 4 / 3)), n = clipInfo(sp).frames;
        big = { w: 320, h: sp.height, frame: (f) => renderFrame(sp, arrive ? Math.min(f % (n + 12), n - 1) : f % 9000) };
      }
      return big;
    },
  };
}
// A piece that draws itself: film backdrops, characters and faces.
const ownArt = (key, name, kind, w, h, fps, frame, more = {}) => { const it = { key, name, kind, w, h, fps, frame, still: () => frame(more.at || 0), detail: () => it, ...more }; return it; };
const openShotWith = (id, set) => () => { const shot = CINE_SHOTS.find((x) => x.id === id); Object.assign(shot.set, set); localStorage.setItem(shot.key, JSON.stringify(shot.set)); showCineTab('gallery'); showView('cinema'); openCine(shot); };
const artItems = () => [
  // A small piece sits in the middle of an 80 by 60 frame, so a duck is not drawn as large as a barn.
  ...PARTS.map((p) => {
    const at = pieceAt(p), W = Math.max(80, p.w), H = Math.max(60, p.h), ox = (W - p.w) >> 1, oy = (H - p.h) >> 1;
    const frame = (f) => { const px = p.draw(at + f / ART_FPS); if (W === p.w && H === p.h) return px; const out = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < p.h; y++) out.set(px.subarray(y * p.w * 4, (y + 1) * p.w * 4), ((y + oy) * W + ox) * 4); return out; };
    return ownArt(`part:${p.id}`, p.name, 'pieces', W, H, ART_FPS, frame);
  }),
  // The green-screen sets, each stacked from its pieces.
  ...SETS.map((s) => ownArt(`set:${s.id}`, s.name, 'sets', s.w, s.h, ART_FPS, (f) => stack(s, f / ART_FPS), { set: s.id })),
  ...ART.map((p) => ownArt(`art:${p.id}`, p.name, p.kind, p.w, p.h, ART_FPS, (f) => p.draw((p.at || 0) + f / ART_FPS))),
  ...SCENERY_LIST.filter((x) => x.id !== 'none').map((x) => engineArt(`scene:${x.id}`, x.name, sceneKind(x.id), { scenery: x.id, sky: artSky(x.id) }, 135,
    { label: 'Use in Pixel Type', go: useInType(() => { state.scenery = x.id; if (state.sky === 'none') state.sky = artSky(x.id); state.sceneIn = artIn; }, 'scene') }, true)),
  ...SKY_LIST.filter((x) => x.id !== 'none').map((x) => engineArt(`sky:${x.id}`, x.name, 'skies', { sky: x.id }, 100,
    { label: 'Use in Pixel Type', go: useInType(() => { state.sky = x.id; }, 'scene') })),
  ...FX_LIST.map((x) => engineArt(`fx:${x.id}`, x.name, 'effects', { sky: 'dusk', fx: [x.id] }, 150,
    { label: 'Use in Pixel Type', go: useInType(() => { state.fx = [...state.fx.filter((f) => f !== x.id), x.id].slice(-MAX_FX); }, 'scene') })),
  ...CINE_MOODS.map((m) => ownArt(`cine:field:${m.id}`, `Flower field, ${m.name.toLowerCase()}`, 'cinema', CINE_W, CINE_H, CINE_FPS, (f) => drawShot(f / CINE_FPS, { mood: m.id, people: 0 }),
    { use: { label: 'Open in Pixel Cinema', go: openShotWith('field', { mood: m.id }) } })),
  ...RAIN_GRADES.map((g) => ownArt(`cine:street:${g.id}`, `Rainy street, ${g.name.toLowerCase()}`, 'cinema', CINE_W, CINE_H, CINE_FPS, (f) => drawRain(f / CINE_FPS, { grade: g.id, people: 0 }),
    { use: { label: 'Open in Pixel Cinema', go: openShotWith('rain', { grade: g.id }) } })),
  ownArt('cine:fight', 'Street fight', 'cinema', CINE_W, CINE_H, CINE_FPS, (f) => drawRain(f / CINE_FPS, { only: 'people', shake: 0, bars: 0, fringe: 0, grain: 0, drift: 0 }),
    { at: 30, use: { label: 'Open in Pixel Cinema', go: openShotWith('rain', {}) } }),
  ...CAST.map((c) => ownArt(`person:${c.name}`, c.name, 'people', BODY_W, BODY_H, 12, (f) => drawBody(c, c.move, ((f / 12) / MOVE_SECONDS[c.move]) % 1, 'side').data, { person: c })),
  ...FACES.map((who, i) => ownArt(`face:${who.name}`, who.name, 'faces', FACE_W, FACE_H, 12, (f) => drawFace(who, f ? ['happy', 'surprised', 'smug', 'laughing'][Math.floor(f / 12) % 4] : 'neutral', { blink: f % 44 < 2 }).data, { face: i })),
];
// A card is still until the pointer is on it, then it plays.
function artCard(item) {
  const canvas = el('canvas');
  draw(canvas, item.still(), item.w, item.h);
  const b = el('div', { className: 'gcard', tabIndex: 0 }, canvas, el('div', { className: 'cap' }, el('span', { textContent: item.name }), artKeep.heart(item.key, item.name, () => { if (artTabNow === 'saved') filterArt(); })));
  b.onpointerenter = () => { artHover = { item, canvas, t0: performance.now(), shown: -1 }; };
  b.onpointerleave = () => { if (artHover && artHover.canvas === canvas) artHover = null; draw(canvas, item.still(), item.w, item.h); };
  item.card = asButton(b, () => openArt(item));
  return item.card;
}
function filterArt() {
  let shown = 0;
  for (const it of artList) { it.card.hidden = (artFilter === 'all' ? it.kind === 'pieces' && artTabNow !== 'saved' : it.kind !== artFilter) || (artTabNow === 'saved' && !artKeep.has(it.key)); if (!it.card.hidden) shown++; }
  $('art-none').hidden = shown > 0;
}
function buildArt() {
  artBuilt = true;
  artList = artItems();
  // Shuffled the same way every time, so the kinds mix on the wall.
  const rand = seeded(20270101);
  for (let i = artList.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [artList[i], artList[j]] = [artList[j], artList[i]]; }
  $('art-grid').replaceChildren(...artList.map(artCard));
  segmented($('art-filters'), [['all', `All ${artList.filter((x) => x.kind !== 'pieces').length}`], ...ART_KINDS.map(([id, label]) => [id, `${label} ${artList.filter((x) => x.kind === id).length}`])], () => artFilter, (v) => { artFilter = v; filterArt(); document.querySelector('[data-view="illustrations"]').scrollTop = 0; for (const r of refreshers) r(); });
  filterArt();
  buildArtHero();
  for (const r of refreshers) r();
}
function showArtTab(tab) {
  artTabNow = tab;
  $('art-hero').hidden = tab !== 'gallery' || !artHeroList.length;
  closeArt();
  for (const b of $('art-views').children) b.setAttribute('aria-current', String(b.dataset.tab === tab));
  if (artBuilt) filterArt();
}
function openArt(item) {
  artOpen = item; artHover = null; artShown = -1;
  $('art-browse').hidden = true; $('art-detail').hidden = false;
  $('art-name').textContent = item.name;
  $('art-kind').textContent = artKindName(item.kind);
  $('art-fav').replaceChildren(artKeep.heart(item.key, item.name));
  $('art-scene').hidden = !!item.person || item.face != null; $('art-chars').hidden = !item.person; $('art-talk').hidden = item.face == null;
  $('art-in-row').hidden = !item.entrance;
  $('art-use').hidden = !item.use;
  $('art-set-out').hidden = !item.set; $('art-set-status').hidden = true;
  { const bare = !item.use && !item.entrance && !item.set; $('art-scene').classList.toggle('alone', bare); $('art-scene').lastElementChild.hidden = bare; }
  if (item.use) $('art-use-label').textContent = item.use.label;
  if (item.person) pickPerson(item.person);
  if (item.face != null) { talk.who = item.face; talk.t0 = performance.now(); }
  peopleShown = -1;
  for (const r of refreshers) r();
}
// A set goes out as two clips in one folder: what is behind the person and what is in front.
async function exportSetNow() {
  const b = $('art-set-out'), status = $('art-set-status'), it = artOpen;
  b.disabled = true; status.hidden = false; status.className = 'status'; status.textContent = 'Rendering…';
  try {
    const res = await fetch('/api/export', { method: 'POST', body: JSON.stringify({ set: { set: it.set, name: it.name, scale: 8 }, format: 'mov' }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    status.textContent = `Saved to ${data.file}`;
  } catch (e) { status.className = 'status error'; status.textContent = `Export failed: ${e.message}`; }
  b.disabled = false;
}
function closeArt() {
  artOpen = null;
  $('art-detail').hidden = true; $('art-browse').hidden = false;
}
// The carousel on Pixel Illustration's first page: the worlds, one large in the middle and playing,
// its neighbours smaller at the sides. It moves on by itself unless the pointer is on it.
let artHeroList = [], artHeroAt = 0, artHeroShown = -1, artHeroNext = 0, artHeroHeld = false;
function drawArtHero() {
  const n = artHeroList.length, at = (d) => artHeroList[(artHeroAt + d + n) % n];
  for (const [id, d] of [['art-hero-a', -1], ['art-hero-c', 1]]) { const it = at(d); draw($(id), it.still(), it.w, it.h); }
  $('art-hero-name').textContent = at(0).name; artHeroShown = -1; artHeroNext = performance.now() + 7000;
}
const artHeroStep = (d) => { artHeroAt = (artHeroAt + d + artHeroList.length) % artHeroList.length; drawArtHero(); };
function buildArtHero() {
  artHeroList = artList.filter((it) => it.kind === 'worlds');
  $('art-hero').hidden = !artHeroList.length;
  if (!artHeroList.length) return;
  $('art-hero-prev').onclick = () => artHeroStep(-1); $('art-hero-next').onclick = () => artHeroStep(1);
  $('art-hero-a').onclick = () => artHeroStep(-1); $('art-hero-c').onclick = () => artHeroStep(1);
  $('art-hero-main').onclick = () => openArt(artHeroList[artHeroAt]);
  $('art-hero').onkeydown = (e) => { if (e.key === 'ArrowLeft') artHeroStep(-1); if (e.key === 'ArrowRight') artHeroStep(1); if (e.key === 'Enter') openArt(artHeroList[artHeroAt]); };
  $('art-hero').onpointerenter = () => { artHeroHeld = true; }; $('art-hero').onpointerleave = () => { artHeroHeld = false; artHeroNext = performance.now() + 4000; };
  drawArtHero();
}
function artStep(now) {
  if (!artOpen && artHeroList.length && artTabNow === 'gallery') {
    if (!artHeroHeld && now > artHeroNext) artHeroStep(1);
    const it = artHeroList[artHeroAt], f = Math.floor((now / 1000) * it.fps);
    if (f !== artHeroShown) { artHeroShown = f; draw($('art-hero-b'), it.frame(f), it.w, it.h); }
  }
  if (artOpen) {
    if (artOpen.person || artOpen.face != null) { peopleStep(now); return; }
    const d = artOpen.detail(), f = Math.floor((now / 1000) * artOpen.fps);
    if (f !== artShown) { artShown = f; draw($('art-canvas'), d.frame(f), d.w, d.h); }
    return;
  }
  const h = artHover;
  if (!h) return;
  const f = 1 + Math.floor(((now - h.t0) / 1000) * h.item.fps);
  if (f !== h.shown) { h.shown = f; draw(h.canvas, h.item.frame(f), h.item.w, h.item.h); }
}
function buildArtFilters() {
  dropdown($('art-in'), () => SCENE_INS, () => artIn, (v) => { artIn = v; localStorage.setItem('pixel-type-art-in', v); artShown = -1; for (const r of refreshers) r(); });
  $('art-back').onclick = closeArt;
  $('art-use').onclick = () => artOpen.use.go();
  $('art-set-out').onclick = exportSetNow;
  for (const b of $('art-views').children) b.onclick = () => showArtTab(b.dataset.tab);
  $('foot-art').onclick = () => { showArtTab('gallery'); showView('illustrations'); };
  $('scenes-all').onclick = () => { showArtTab('gallery'); showView('illustrations'); };
  $('icons-all').onclick = () => { showIconsTab('library'); showView('icons'); };
  showArtTab('gallery');
}

const favType = (f) => f.type || 'look';
// Pixel Type's Saved shows looks; icons and illustrations are kept in their own tools' Saved tabs.
function paintSavedFilters() { $('sub-saved').hidden = true; }

// ---------- gallery ----------

const FILTERS = [['looks', 'Looks'], ['fonts', 'Fonts'], ['styles', 'Styles'], ['colours', 'Colours'], ['scenes', 'Scenes'], ['motion', 'Motion'], ['yours', 'Yours']];
const PAGE = 24;
let filter = localStorage.getItem('pixel-type-filter') || 'looks';
// How readable a generated look must be (0 turns the check off); see readability in engine.js.
let minContrast = localStorage.getItem('pixel-type-contrast') === null ? 50 : Number(localStorage.getItem('pixel-type-contrast'));
let seed = Number(localStorage.getItem('pixel-type-seed')) || 0;   // changes on Refresh
let cards = [];   // { canvas, spec, W, H, frames, playing, shown }
let source = null;
segmented($('filters'), FILTERS, () => filter, (v) => { filter = v; localStorage.setItem('pixel-type-filter', v); for (const r of refreshers) r(); buildGallery(); });

// The second row of filters, for the views with the most cards. Each card carries a `kind`.
const SCENE_KIND = {
  space: 'planets ringed alien blackhole galaxy battle asteroids earthrise nebula twinsuns wormhole comet orrery ufos supernova station moonbase launch spacewalk eclipse constellations pulsar binary gasgiant mars mothership limb shattered telescopes crescent hypergrid',
  water: 'ocean icebergs waves palms beach lighthouse island waterfall pier reef seastacks sails surf huts kelp moonbeach whale lake river pond',
  city: 'city towers neon bridge rooftops waterfront fair stage floor',
  castles: 'pyramids castle keep fortress spires ruins ziggurat',
};
const sceneKind = (id) => Object.keys(SCENE_KIND).find((k) => SCENE_KIND[k].split(' ').includes(id)) || 'nature';
const COLOUR_KIND = { warm: 'arcade gold lava cherry hot cream peach royal', pink: 'bubblegum sunset candy grape', cool: 'cyber ocean ice soda', green: 'mint lime forest handheld toxic', neutral: 'mono slate paper' };
const colourKind = (id) => Object.keys(COLOUR_KIND).find((k) => COLOUR_KIND[k].split(' ').includes(id)) || 'warm';
const SUBS = {
  scenes: [['all', 'All'], ['nature', 'Nature'], ['water', 'Water'], ['space', 'Space'], ['city', 'City'], ['castles', 'Castles'], ['skies', 'Skies'], ['effects', 'Effects']],
  colours: [['all', 'All'], ['warm', 'Warm'], ['pink', 'Pink and purple'], ['cool', 'Cool'], ['green', 'Green'], ['neutral', 'Neutral'], ['gradients', 'Sky gradients']],
};
const sub = { scenes: localStorage.getItem('pixel-type-sub-scenes') || 'all', colours: localStorage.getItem('pixel-type-sub-colours') || 'all' };
function buildSubFilters() {
  for (const mode of Object.keys(SUBS)) {
    const all = galleryItems(mode, true);
    // Each button shows how many cards it holds.
    const options = SUBS[mode].map(([id, label]) => [id, `${label} ${id === 'all' ? all.length : all.filter((x) => x.kind === id).length}`]);
    segmented($(`sub-${mode}`), options, () => sub[mode], (v) => { sub[mode] = v; localStorage.setItem(`pixel-type-sub-${mode}`, v); for (const r of refreshers) r(); buildGallery(); });
  }
}
const showSubFilters = () => { for (const mode of Object.keys(SUBS)) $(`sub-${mode}`).hidden = filter !== mode; };

// Each item: a name, the settings it shows, the editor tab to open, and whether it plays without hovering.
function galleryItems(mode, everything) {
  const list = allItems(mode);
  return everything || !SUBS[mode] || sub[mode] === 'all' ? list : list.filter((x) => x.kind === sub[mode]);
}
function allItems(mode) {
  const title = (n) => n[0] + n.slice(1).toLowerCase();
  if (mode === 'saved') return favs.filter((f) => favType(f) === 'look').map((f) => ({ name: f.name, tab: f.tab, spec: f.spec, keepText: true }));
  if (mode === 'looks') return LOOKS.map(lookItem);
  if (mode === 'fonts') return FONT_LIST.map((f) => ({ name: title(f.name), tab: 'text', spec: { ...state, font: f.id, text: f.sample || title(f.name), kicker: '', sub: '', scale: sensibleScale(f.id, state.pixel) } }));
  if (mode === 'styles') return TREATMENT_LIST.map((t) => ({ name: t.name, tab: 'look', spec: { ...state, treatment: t.id } }));
  if (mode === 'colours') return [
    ...PALETTE_LIST.map((p) => ({ name: p.name, tab: 'look', kind: colourKind(p.id), spec: { ...state, palette: p.id } })),
    ...SKY_LIST.filter((x) => x.id !== 'none').map((x) => ({ name: x.name, tab: 'scene', kind: 'gradients', spec: { ...state, decor: [], bg: isHex(state.bg) ? state.bg : '#1a1433', scenery: 'none', fx: [], sky: x.id } })),
  ];
  if (mode === 'scenes') {
    // A sky or effect card shows that one thing alone, so the scenery you have on is not repeated on every card.
    const base = { ...state, decor: [], bg: isHex(state.bg) ? state.bg : '#1a1433' };
    return [
      ...SCENERY_LIST.filter((x) => x.id !== 'none').map((x) => ({ name: x.name, tab: 'scene', kind: sceneKind(x.id), spec: { ...base, scenery: x.id, sky: state.sky === 'none' ? 'dusk' : state.sky } })),
      ...FX_LIST.map((x) => ({ name: x.name, tab: 'scene', kind: 'effects', auto: true, spec: { ...base, scenery: 'none', fx: [x.id], anim: { in: 'none', loop: 'none', out: 'none' } } })),
      ...SKY_LIST.filter((x) => x.id !== 'none').map((x) => ({ name: x.name, tab: 'scene', kind: 'skies', spec: { ...base, scenery: 'none', fx: [], sky: x.id } })),
    ];
  }
  if (mode === 'motion') return [
    ...IN_LIST.filter((a) => a.id !== 'none').map((a) => ({ name: a.name, tab: 'motion', auto: true, spec: { ...state, anim: { in: a.id, loop: 'none', out: a.id } } })),
    ...LOOP_LIST.filter((a) => a.id !== 'none').map((a) => ({ name: a.name, tab: 'motion', auto: true, spec: { ...state, anim: { in: 'none', loop: a.id, out: 'none' } } })),
  ];
  return presets.map((p) => ({ name: p.name, tab: 'text', spec: p.spec, keepText: true }));
}
const lookItem = (l) => ({ name: l.name, tab: 'text', spec: { ...DEFAULTS, ...l, scale: sensibleScale(l.font, DEFAULTS.pixel) } });

// Hands out the cards a page at a time. Refresh changes the seed, which reshuffles
// the list; Looks also mixes in freshly generated looks and never runs out.
function gallerySource(mode) {
  const rand = seeded(seed * 7919 + 13);
  let list = galleryItems(mode);
  if (seed && mode !== 'saved') { list = [...list]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } }
  const endless = mode === 'looks' ? () => lookItem(mixLook(rand, minContrast)) : null;
  let i = 0, n = 0;
  return {
    next(count) {
      const out = [];
      while (out.length < count) {
        n++;
        if (endless && (n % 3 === 0 || i >= list.length)) out.push(endless());
        else if (i < list.length) out.push(list[i++]);
        else break;
      }
      return out;
    },
    more: () => !!endless || i < list.length,
  };
}

// Your own text replaces a card's words, and its small lines go.
const withMyText = (item) => (myText && !item.keepText ? { ...item.spec, text: myText, kicker: '', sub: '' } : item.spec);
function openInEditor(shown, tabName) {
  change(() => {
    const keep = { width: state.width, height: state.height, pixel: state.pixel, fps: state.fps };
    state = normalize({ ...shown, ...keep });
    if (isHex(state.bg)) lastColour = state.bg;
    // Shrink text that would run off the frame.
    const room = clipInfo(state);
    const fits = () => { const t = textSize({ ...state, kicker: '', sub: '' }); return t.w * state.scale <= room.W - 12 && t.h * state.scale <= room.H * 0.8; };
    while (state.scale > 1 && !fits()) state.scale--;
    // Small lines need the title at size 2 or more to come out smaller than it, so use finer pixels.
    if ((state.kicker || state.sub) && state.scale === 1 && state.pixel > 3) { state.pixel = 3; state.scale = 2; }
  }, { replay: true });
  showTab(tabName);
  showView('editor');
}

// ---------- hero: looks as game cartridges, one large in the middle ----------

const HERO_BG = normalize({ text: '', bg: '#1b1036', sky: 'grape', fx: ['twinkle', 'shapes'], width: 320, height: 80, pixel: 1, timing: { in: 0, hold: 600, out: 0 }, anim: { in: 'none', loop: 'none', out: 'none' } });
let heroList = [], heroAt = 0, heroCard = null, heroBgShown = -1;
const heroCarts = new Map();   // look number -> its cartridge on screen
function cartSpec(item) {
  const full = normalize(withMyText(item));
  const W = 540, H = 340, spec = { ...full, pixel: 1, width: W, height: H, bg: isHex(full.bg) ? full.bg : PALETTES[full.palette].bg, timing: { ...full.timing, hold: Math.min(full.timing.hold, 1.6) } };
  const size = textSize({ ...spec, scale: 1 });
  spec.scale = Math.max(full.kicker || full.sub ? 2 : 1, Math.floor(Math.min((W - 90) / size.w, (H * 0.55) / size.h)));
  return spec;
}
// Where a cartridge sits: 0 is the big middle one, 1 either side, 2 just off stage.
function placeCart(cart, d) {
  const far = Math.abs(d);
  cart.el.style.setProperty('--d', d);
  cart.el.style.setProperty('--s', far ? 0.42 : 1);
  cart.el.style.setProperty('--o', far === 0 ? 1 : far === 1 ? 0.5 : 0);
  cart.el.style.setProperty('--z', 2 - far);
  cart.el.style.pointerEvents = far > 1 ? 'none' : '';
  cart.el.tabIndex = far > 1 ? -1 : 0;
  cart.el.setAttribute('aria-label', d ? `Show ${cart.item.name}` : `Open ${cart.item.name} in the editor`);
  cart.d = d;
}
function makeCart(n, d) {
  const item = heroList[n], spec = cartSpec(item), canvas = el('canvas');
  draw(canvas, renderStill(spec), spec.width, spec.height);
  const node = el('div', { className: 'cart' }, el('div', { className: 'cart-top' }), el('div', { className: 'cart-label' }, canvas, el('div', { className: 'cart-name', textContent: item.name })), el('div', { className: 'cart-grip' }));
  node.setAttribute('role', 'button');
  const cart = { el: node, item, canvas, spec, W: spec.width, H: spec.height, frames: clipInfo(spec).frames, t0: 0, shown: -1, d };
  const act = () => { if (cart.d) heroStep(cart.d); else openInEditor(withMyText(item), item.tab); };
  node.onclick = act;
  node.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
  placeCart(cart, d);
  return cart;
}
// Moves every cartridge to its new place; `dir` says which side new ones slide in from.
function drawHero(dir = 0) {
  const n = heroList.length, want = new Map([-2, -1, 0, 1, 2].map((d) => [(heroAt + d + n) % n, d]));
  for (const [k, cart] of heroCarts) if (!want.has(k)) { cart.el.remove(); heroCarts.delete(k); }
  for (const [k, d] of want) if (!heroCarts.has(k)) {
    const cart = makeCart(k, d + dir);
    heroCarts.set(k, cart);
    $('carts').append(cart.el);
  }
  void $('carts').offsetWidth;   // let new cartridges take their starting place before they move
  for (const [k, d] of want) placeCart(heroCarts.get(k), d);
  if (heroCard && heroCard !== heroCarts.get(heroAt)) draw(heroCard.canvas, renderStill(heroCard.spec), heroCard.W, heroCard.H);
  heroCard = heroCarts.get(heroAt);
  heroCard.t0 = performance.now(); heroCard.shown = -1;
}
function buildHero() {
  const rand = seeded(seed * 104729 + 7);
  heroList = LOOKS.filter((l) => l.sky).map(lookItem);
  for (let i = heroList.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [heroList[i], heroList[j]] = [heroList[j], heroList[i]]; }
  heroList = heroList.slice(0, 16);
  heroAt = 0; heroCard = null;
  heroCarts.clear();
  $('carts').replaceChildren();
  drawHero();
}
// Steps one place at a time, so a click on a side cartridge slides it into the middle.
const heroStep = (d) => { const dir = Math.sign(d); heroAt = (heroAt + dir + heroList.length) % heroList.length; drawHero(dir); };
$('hero-prev').onclick = () => heroStep(-1);
$('hero-next').onclick = () => heroStep(1);
$('hero').onkeydown = (e) => { if (e.key === 'ArrowLeft') heroStep(-1); if (e.key === 'ArrowRight') heroStep(1); };

function makeCard(item) {
  const shown = withMyText(item);
  const full = normalize(shown);
  const pal = PALETTES[full.palette];
  // Fit the text to a card about 200 wide; the card is as tall as its text needs.
  const spec = { ...full, pixel: 1, width: 200, height: 100, bg: isHex(full.bg) ? full.bg : pal.bg, timing: { ...full.timing, hold: Math.min(full.timing.hold, 1.4) } };
  const size = textSize(spec);
  const small = !!(full.kicker || full.sub);   // small lines need a finer canvas to come out smaller than the title
  const big = small || size.w > 176 || size.h > 120 ? 2 : 1;
  const W = 200 * big;
  const scale = Math.max(small ? 2 : 1, Math.floor(Math.min((W - (full.decor.length ? 64 : 24) * big) / size.w, ((full.scenery !== 'none' ? 70 : 110) * big) / size.h)));
  const tilt = full.view === 'flat' ? 0 : (size.w * scale) / 2;
  // Scenes get a widescreen card so the scenery and scattered icons have room.
  const scene = full.decor.length || full.fx.length || full.scenery !== 'none' || full.sky !== 'none';
  const H = Math.round(Math.max(scene ? W * 0.6 : 64 * big, size.h * scale + tilt + (36 + full.depth * 2) * big + (full.decor.length ? 56 * big : 0)));
  Object.assign(spec, { width: W, height: H, scale });
  const canvas = el('canvas');
  draw(canvas, renderStill(spec), W, H);
  const card = { canvas, spec, W, H, frames: clipInfo(spec).frames, playing: !!item.auto, auto: !!item.auto, t0: performance.now(), shown: -1 };
  cards.push(card);

  const key = JSON.stringify([item.name, shown]);
  const fav = favButton(key, item.name, { tab: item.tab, spec: shown });
  const open = () => openInEditor(shown, item.tab);
  const b = el('div', { className: 'gcard', tabIndex: 0 }, canvas, el('div', { className: 'cap' }, el('span', { textContent: item.name }), fav));
  b.setAttribute('role', 'button');
  b.onpointerenter = () => { card.playing = true; card.t0 = performance.now(); };
  b.onpointerleave = () => { if (!card.auto) { card.playing = false; draw(canvas, renderStill(spec), W, H); card.shown = -1; } };
  b.onclick = open;
  b.onkeydown = (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } };
  return b;
}

function addPage() {
  $('gallery').append(...source.next(PAGE).map(makeCard));
  $('more').hidden = !source.more();
}
function buildGallery() {
  stale.gallery = false;
  galleryFor = view;
  const mode = view === 'saved' ? 'saved' : filter;
  showSubFilters();
  paintSavedFilters();
  source = gallerySource(mode);
  cards = [];
  if (mode !== 'saved') buildHero();
  $('gallery').replaceChildren();
  addPage();
  if (!$('gallery').children.length) $('gallery').replaceChildren(el('p', { className: 'empty', textContent: mode === 'saved' ? 'Nothing saved yet. Press the heart on a card to keep it here.' : 'Nothing saved yet. Save a look in the editor and it shows up here.' }));
}
$('more').onclick = addPage;
$('refresh').onclick = () => {
  seed = 1 + Math.floor(Math.random() * 1e9);
  localStorage.setItem('pixel-type-seed', String(seed));
  buildGallery();
};
$('contrast').value = minContrast;
$('contrast').onchange = () => {
  minContrast = Number($('contrast').value);
  localStorage.setItem('pixel-type-contrast', String(minContrast));
  buildGallery();
};

// Your own text: open the bar, type, save, and every card shows your words. Save it empty to go back.
$('mytext').value = myText;
$('mytext-toggle').onclick = () => {
  const open = $('mytext-toggle').getAttribute('aria-expanded') !== 'true';
  $('mytext-toggle').setAttribute('aria-expanded', String(open));
  $('mytext-bar').hidden = !open;
  if (open) $('mytext').focus();
};
const saveMyText = () => { myText = $('mytext').value.trim(); localStorage.setItem(MY_KEY, myText); buildGallery(); };
$('mytext-save').onclick = saveMyText;
$('mytext').onkeydown = (e) => { if (e.key === 'Enter') saveMyText(); };

// ---------- pixel text: every label is drawn in our own Gummy font ----------

const UI_FONT = FONTS.gummy;
const wordCache = new Map();
function wordImage(word, s) {
  const key = `${s}|${word}`;
  if (wordCache.has(key)) return wordCache.get(key);
  const glyphs = [...word].map((ch) => UI_FONT.glyphs[ch] || UI_FONT.glyphs[ch.toUpperCase()] || null);
  const w = glyphs.reduce((sum, g) => sum + (g ? g.w : UI_FONT.space) + UI_FONT.spacing, -UI_FONT.spacing);
  const c = el('canvas', { width: Math.max(1, w * s), height: UI_FONT.height * s });
  const g2 = c.getContext('2d');
  g2.fillStyle = '#fff';
  let x = 0;
  for (const g of glyphs) {
    if (g) g.rows.forEach((row, y) => row.forEach((v, i) => { if (v) g2.fillRect((x + i) * s, y * s, s, s); }));
    x += (g ? g.w : UI_FONT.space) + UI_FONT.spacing;
  }
  const out = { url: c.toDataURL(), w: c.width, h: c.height };
  wordCache.set(key, out);
  return out;
}
function pixelate(node) {
  const parent = node.parentElement;
  const text = node.nodeValue.replace(/…/g, '...').replace(/["“”]/g, "'").replace(/[()]/g, '');
  if (!parent || !text.trim() || parent.closest('textarea, script, style, .pxl')) return;
  const s = Number(getComputedStyle(parent).getPropertyValue('--px')) || 1;
  const wrap = el('span', { className: 'pxl' });
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', text.trim());
  for (const word of text.trim().split(/\s+/)) {
    const im = wordImage(word, s);
    wrap.append(el('span', { className: 'pxt', style: `--m:url(${im.url});width:${im.w}px;height:${im.h}px` }));
  }
  node.replaceWith(wrap);
}
function pixelateAll(root) {
  if (root.nodeType === 3) { pixelate(root); return; }
  if (root.nodeType !== 1) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walker.nextNode()) found.push(walker.currentNode);
  found.forEach(pixelate);
}
new MutationObserver((changes) => {
  for (const c of changes) {
    if (c.type === 'characterData') pixelate(c.target);
    else c.addedNodes.forEach(pixelateAll);
  }
}).observe(document.body, { childList: true, subtree: true, characterData: true });

// The name in the top bar, drawn by the engine itself.
// The three app names share one build: the same letter height (12 pixel caps), an icon on the
// left, the same raised style and a gentle loop. Only the font, colours and icon differ.
const brandLike = (text, font, palette, icon, loop, width = 220) => normalize({ text, font, palette, icon, iconPos: 'left', treatment: 'arcade', anim: { in: 'none', loop, out: 'none' }, timing: { in: 0, hold: 10, out: 0 }, width, height: 28, pixel: 1, scale: 1, bg: 'transparent' });
const BRAND = brandLike('PIXEL TYPE', 'bubble', 'cyber', 'keyboard', 'wave');
const BRAND_GIF = brandLike('PIXEL GIF', 'doodle', 'bubblegum', 'play', 'bob');
const BRAND_CINE = brandLike('PIXEL CINEMA', 'quill', 'gold', 'clapper', 'wave');
const BRAND_UI = brandLike('PIXEL UI', 'turbo', 'lime', 'grid', 'bob');
const BRAND_ICONS = brandLike('PIXEL ICONS', 'gummy', 'lava', 'gem', 'wave');
const BRAND_ART = brandLike('PIXEL ILLUSTRATION', 'brick', 'candy', 'brush', 'bob', 360);
let footPeek = null;   // [logo, canvas] of the footer link under the pointer
const brandNow = () => (view === 'gif' ? BRAND_GIF : view === 'cinema' ? BRAND_CINE : view === 'ui' ? BRAND_UI : view === 'icons' ? BRAND_ICONS : view === 'illustrations' ? BRAND_ART : BRAND);
// Each logo is cut to its own ink, measured while still, so all three start at the same left edge
// and sit at the same height in the bar, with the same room above and below for the loop to move in.
const BRAND_H = 24, brandCuts = new Map();
function brandCut(b) {
  if (brandCuts.has(b)) return brandCuts.get(b);
  const d = renderFrame({ ...b, anim: { ...b.anim, loop: 'none' } }, 0);
  let x0 = b.width, x1 = 0, y0 = b.height, y1 = 0;
  for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) if (d[(y * b.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cut = { x: x0, y: Math.round((y0 + y1 + 1) / 2 - BRAND_H / 2), w: x1 - x0 + 1 };
  brandCuts.set(b, cut);
  return cut;
}
function drawBrand(frame, b = brandNow(), canvas = $('brand-canvas')) {
  const cut = brandCut(b), src = renderFrame(b, frame), out = new Uint8ClampedArray(cut.w * BRAND_H * 4);
  for (let y = 0; y < BRAND_H; y++) { const sy = y + cut.y; if (sy < 0 || sy >= b.height) continue; out.set(src.subarray((sy * b.width + cut.x) * 4, (sy * b.width + cut.x + cut.w) * 4), y * cut.w * 4); }
  draw(canvas, out, cut.w, BRAND_H);
}
const brandFrames = clipInfo(BRAND).frames;
let brandShown = -1;

// ---------- transport and preview ----------

$('play').onclick = () => {
  playing = !playing;
  if (playing) startedAt = performance.now() - (shownFrame / state.fps) * 1000;
  setPlayIcon();
};
$('restart').onclick = restart;
$('scrub').oninput = (e) => { playing = false; setPlayIcon(); scrubTo = Number(e.target.value); };

buildSubFilters();
buildArtFilters();
for (const r of refreshers) r();
showTab(localStorage.getItem('pixel-type-tab') || 'text');
// An address ending in ?view=icons (or editor, saved, gallery) opens on that view,
// and ?look=Tower%20defence opens that look in the editor.
const asked = new URLSearchParams(location.search);
const askedLook = LOOKS.find((l) => l.name.toLowerCase() === (asked.get('look') || '').toLowerCase());
showView(['gallery', 'editor', 'icons', 'illustrations', 'saved', 'gif', 'cinema', 'ui'].includes(asked.get('view')) ? asked.get('view') : localStorage.getItem('pixel-type-view') || 'gallery');
if (askedLook) openInEditor(lookItem(askedLook).spec, 'text');
pixelateAll(document.body);

function tick(now) {
  const bf = Math.floor((now / 1000) * BRAND.fps) % brandFrames;
  if (bf !== brandShown) { drawBrand(bf); if (footPeek) drawBrand(bf, ...footPeek); brandShown = bf; }
  if (view === 'icons' && detail && iconTab === 'play') iconPlay.step();
  if (view === 'illustrations') artStep(now);
  if (view === 'gif') gifStep(now);
  if (view === 'cinema') cineStep(now);
  if (view === 'ui') uiStep(now);
  if (view === 'gallery') {
    // The hero's backdrop drifts slowly, and the middle cartridge plays its clip.
    const hb = Math.floor((now / 1000) * 8);
    if (hb !== heroBgShown) { draw($('hero-bg'), renderFrame(HERO_BG, hb % 9000), 320, 80); heroBgShown = hb; }
    if (heroCard) {
      const f = Math.min(Math.floor(((now - heroCard.t0) / 1000) * heroCard.spec.fps) % (heroCard.frames + 20), heroCard.frames - 1);
      if (f !== heroCard.shown) { draw(heroCard.canvas, renderFrame(heroCard.spec, f), heroCard.W, heroCard.H); heroCard.shown = f; }
    }
  }
  for (const c of view === 'gallery' || view === 'saved' ? cards : []) {
    if (!c.playing) continue;
    // Cards loop with a short empty beat between plays.
    const f = Math.floor(((now - c.t0) / 1000) * c.spec.fps) % (c.frames + 12);
    const frame = Math.min(f, c.frames - 1);
    if (frame !== c.shown) { draw(c.canvas, renderFrame(c.spec, frame), c.W, c.H); c.shown = frame; }
  }
  if (view !== 'editor') { requestAnimationFrame(tick); return; }
  if (tab === 'play') { if (stale.play) loadTextPlay(); textPlay.step(); requestAnimationFrame(tick); return; }
  const info = clipInfo(state);
  const scrub = $('scrub');
  if (Number(scrub.max) !== info.frames - 1) scrub.max = info.frames - 1;
  // A short pause on the empty last frame before the clip loops.
  const loopFrames = info.frames + Math.round(info.fps * 0.5);
  let frame = playing ? Math.floor(((now - startedAt) / 1000) * info.fps) % loopFrames : scrubTo;
  frame = Math.min(frame, info.frames - 1);
  if (frame !== shownFrame || dirty) {
    draw(canvas, renderFrame(state, frame), info.W, info.H);
    shownFrame = frame;
    dirty = false;
    if (playing) { scrub.value = frame; scrubTo = frame; }
    $('time').textContent = `${(frame / info.fps).toFixed(1)} / ${info.duration.toFixed(1)}s`;
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---- Characters and dialogue: two more tabs inside the Illustration view ----
const person = { ...CAST[0] };
let personMove = CAST[0].move, personView = localStorage.getItem('pixel-type-char-view') || 'side', peopleCards = [], peopleShown = -1;
const talk = { who: 0, text: 'We won! Thanks for the help.', react: 'auto', t0: -1e6, line: null, name: null };
function pickPerson(c) { for (const k of Object.keys(person)) delete person[k]; Object.assign(person, { skin: SKINS[1], hair: 'short', hairColour: HAIR_COLOURS[0], outfit: 'tee', bottom: CLOTH_COLOURS[10] }, c); personMove = c.move; }
function colourPicks(box, colours, get, set) {
  box.replaceChildren(...colours.map((c) => { const b = el('button', { type: 'button', value: c }); b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { set(c); for (const r of refreshers) r(); }; return b; }));
  refreshers.push(() => { for (const b of box.children) b.setAttribute('aria-pressed', String(get() === b.value)); });
}
function buildPeople() {
  const again = () => { peopleShown = -1; for (const r of refreshers) r(); };
  segmented($('char-view'), VIEWS.map((o) => [o.id, o.name]), () => personView, (v) => { personView = v; localStorage.setItem('pixel-type-char-view', v); again(); });
  segmented($('char-body'), BODIES.map((o) => [o.id, o.name]), () => person.body, (v) => { person.body = v; again(); });
  dropdown($('char-move'), () => MOVES, () => personMove, (v) => { personMove = v; again(); });
  dropdown($('char-hair'), () => HAIRS, () => person.hair || 'short', (v) => { person.hair = v; again(); });
  dropdown($('char-outfit'), () => OUTFITS, () => person.outfit || 'tee', (v) => { person.outfit = v; again(); });
  colourPicks($('char-skin'), SKINS, () => person.skin, (c) => { person.skin = c; });
  colourPicks($('char-haircol'), HAIR_COLOURS, () => person.hairColour, (c) => { person.hairColour = c; });
  colourPicks($('char-top'), CLOTH_COLOURS, () => person.top, (c) => { person.top = c; });
  colourPicks($('char-bottom'), CLOTH_COLOURS, () => person.bottom, (c) => { person.bottom = c; });
  peopleCards = CAST.map((c) => {
    const canvas = el('canvas', { className: 'pix' });
    const b = el('button', { type: 'button', className: 'char-card' }, canvas, el('span', { textContent: c.name }));
    b.onclick = () => { pickPerson(c); again(); };
    return { c, canvas, b };
  });
  $('char-grid').replaceChildren(...peopleCards.map((k) => k.b));
  $('talk-text').value = talk.text;
  $('talk-text').oninput = (e) => { talk.text = e.target.value; talk.t0 = -1e6; };
  dropdown($('talk-react'), () => [{ id: 'auto', name: 'Auto from the line' }, ...REACTIONS], () => talk.react, (v) => { talk.react = v; talk.t0 = performance.now(); again(); });
  $('talk-cast').replaceChildren(...FACES.map((f, i) => {
    const canvas = el('canvas', { className: 'pix' }), im = drawFace(f, 'neutral');
    draw(canvas, im.data, im.w, im.h);
    const b = el('button', { type: 'button', className: 'char-card', value: String(i) }, canvas);
    b.setAttribute('aria-label', f.name);
    b.onclick = () => { talk.who = i; talk.t0 = performance.now(); again(); };
    return b;
  }));
  refreshers.push(() => { for (const b of $('talk-cast').children) b.setAttribute('aria-pressed', String(String(talk.who) === b.value)); });
  again();
}
// Characters move in steps, twelve a second, like the rest of the app.
function peopleStep(now) {
  const f = Math.floor((now / 1000) * 12);
  if (f === peopleShown || !artOpen) return;
  peopleShown = f;
  if (artOpen.person) {
    const at = (m) => ((f / 12) / MOVE_SECONDS[m]) % 1;
    const im = drawBody(person, personMove, at(personMove), personView);
    draw($('char-canvas'), im.data, im.w, im.h);
    for (const k of peopleCards) { const c = drawBody(k.c, k.c.move, at(k.c.move), personView); draw(k.canvas, c.data, c.w, c.h); }
    return;
  }
  // Dialogue: the line types itself out, the mouth moves while it does, and the face is chosen from the words.
  const who = FACES[talk.who], typed = Math.min(talk.text.length, Math.floor(((now - talk.t0) / 1000) * 28)), line = talk.text.slice(0, typed);
  if (line !== talk.line) { talk.line = line; $('talk-line').textContent = line; }
  if (who.name !== talk.name) { talk.name = who.name; $('talk-name').textContent = who.name; }
  const im = drawFace(who, talk.react === 'auto' ? pickReaction(talk.text) : talk.react, { talk: typed < talk.text.length && f % 4 < 2 ? 1 : 0, blink: f % 44 < 2 });
  draw($('talk-canvas'), im.data, im.w, im.h);
}
buildPeople();

// ---- Pixel Gif: any GIF redrawn as pixel art (reached from the footer) ----
const gif = { src: null, kept: false, bytes: null, name: 'pixel', small: null, art: null, cols: +localStorage.getItem('pixel-type-gif-cols') || 64, colours: +localStorage.getItem('pixel-type-gif-colours') || 16, shape: localStorage.getItem('pixel-type-gif-shape') || 'circle', zoom: +localStorage.getItem('pixel-type-gif-zoom') || 1, tint: localStorage.getItem('pixel-type-gif-tint') || 'none', at: 0, frame: -1, due: 0 };
let gifTab = 'gallery', gifCards = [], savedCards = [], gifShown = -1;
let galleryColours = +localStorage.getItem('pixel-type-gif-gallery-colours') || 24;
// The gallery's filters: every GIF there is drawn with this many colours, cropped to this shape. Kept between visits.
let galleryShape = localStorage.getItem('pixel-type-gif-gallery-shape') || 'circle', galleryShapePick = galleryShape;
let galleryTint = localStorage.getItem('pixel-type-gif-gallery-tint') || 'none', galleryTintPick = galleryTint;
// A row of colour swatches for choosing a tint.
function tintPicker(box, get, set) {
  box.replaceChildren(...GIF_TINTS.map((t) => {
    const b = el('button', { type: 'button' });
    if (t.colour) b.style.background = `rgb(${t.colour.join(',')})`; else b.append(el('i', { className: 'ph ph-prohibit' }));
    b.setAttribute('aria-label', t.name); b.title = t.name; b.value = t.id;
    b.onclick = () => { set(t.id); for (const r of refreshers) r(); };
    return b;
  }));
  refreshers.push(() => { for (const b of box.children) b.setAttribute('aria-pressed', String(get() === b.value)); });
}
function showGifTab() { $('gif-gallery').hidden = gifTab !== 'gallery'; $('gif-make').hidden = gifTab !== 'convert'; $('gif-saved').hidden = gifTab !== 'saved'; $('gif-all').hidden = gifTab === 'convert'; for (const id of ['gif-find', 'gif-find-go', 'gif-refresh']) $(id).hidden = gifTab !== 'gallery'; if (gifTab === 'gallery' && gifCards.length) gifHearts(); gifShown = -1; gifFit(); for (const b of $('gif-views').children) b.setAttribute('aria-current', String(b.dataset.tab === gifTab)); if (gifTab === 'saved') buildSaved(); }
function gifFit() {
  if (!gif.art) return;
  const box = $('gif-stage').getBoundingClientRect(), c = $('gif-canvas');
  const k = Math.min((box.width - 40) / gif.art.w, (box.height - 40) / gif.art.h);
  const z = k >= 1 ? Math.floor(k) : k;
  c.style.width = `${gif.art.w * z}px`; c.style.height = `${gif.art.h * z}px`;
}
function gifConvert(reshrink) {
  if (!gif.bytes && !gif.small) return;
  try {
    if (gif.bytes && (reshrink || !gif.small)) gif.small = shrinkGif(gif.bytes, gif.cols, { shape: gif.shape, zoom: gif.zoom });
    gif.art = reduceGif(gif.small, gif.colours, gif.tint);
  } catch (e) {
    gif.bytes = gif.small = gif.art = null;
    $('gif-note').textContent = e.message || 'That GIF could not be read.';
  }
  $('gif-canvas').hidden = !gif.art; $('gif-empty').hidden = !!gif.art; $('gif-save').disabled = $('gif-keep').disabled = !gif.art;
  gif.frame = -1; gif.at = 0; gif.due = 0;
  gifFit();
}
async function gifOpen(file) {
  if (!file) return;
  gif.bytes = new Uint8Array(await file.arrayBuffer());
  gif.src = null; gifKept(false);
  $('gif-cols-row').hidden = false;
  gif.name = file.name.replace(/\.gif$/i, '') || 'pixel';
  gifConvert(true);
}
// Loads a GIF from a web address. A Giphy page address is turned into the address of its GIF file.
async function gifOpenLink(text) {
  let url = String(text || '').trim();
  if (!url) return;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  const giphy = url.match(/giphy\.com\/(?:gifs|clips|stickers|embed)\/(?:[^/?#]*-)?([A-Za-z0-9]+)(?:[/?#]|$)/i) || url.match(/giphy\.com\/media\/(?:v1\.[^/]+\/)?([A-Za-z0-9]+)\//i);
  if (giphy) url = `https://i.giphy.com/${giphy[1]}.gif`;
  const fail = (why) => { gif.bytes = gif.small = gif.art = null; gifConvert(false); $('gif-canvas').hidden = true; $('gif-empty').hidden = false; $('gif-save').disabled = true; $('gif-note').textContent = why; };
  $('gif-load').disabled = true;
  try {
    const res = await fetch(url, { headers: { Accept: 'image/gif' } });
    if (!res.ok) throw new Error('missing');
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (String.fromCharCode(bytes[0], bytes[1], bytes[2]) !== 'GIF') { fail('That link is not a GIF file.'); return; }
    gif.bytes = bytes; gif.src = url; gifKept(false); gif.name = (url.split(/[?#]/)[0].split('/').pop() || 'pixel').replace(/\.gif$/i, '') || 'pixel';
    $('gif-cols-row').hidden = false;
    gifConvert(true);
  } catch {
    fail('That site would not share the GIF. Save it, then drop it here.');
  } finally { $('gif-load').disabled = false; }
}
// Giphy search window. The key is the user's own and is kept in this browser only.
const giphy = { q: '', used: '', tries: [''], offset: 0, busy: false, key: () => localStorage.getItem('pixel-type-giphy-key') || '' };
function giphyState(text) { $('gif-status').textContent = text; }
const giphyCard = (id, title, small) => {
  const img = el('img', { src: small, alt: title || 'GIF', loading: 'lazy' });
  const b = el('button', { type: 'button' }, img);
  b.onclick = () => { $('gif-modal').hidden = true; gifOpenLink(`https://i.giphy.com/${id}.gif`); };
  return b;
};
// Without a key: a random handful from our own list, or the ones whose name matches the search.
function giphyLocal() {
  const all = [...GIPHY_HOME, ...GIPHY_MORE], q = giphy.q.toLowerCase();
  const found = q ? all.filter((p) => q.split(/\s+/).every((w) => p.name.toLowerCase().includes(w))) : all.map((p) => [Math.random(), p]).sort((a, b) => a[0] - b[0]).slice(0, 24).map((x) => x[1]);
  $('gif-results').replaceChildren(...found.map((p) => giphyCard(p.id, p.name, giphySmall(p.id))));
  $('gif-more').hidden = true;
  $('gif-key-box').hidden = !(q && !found.length);
  giphyState(q && !found.length ? 'Not in the built-in list.' : '');
}
async function giphyFetch(more) {
  if (!giphy.key()) { giphyLocal(); return; }
  if (giphy.busy) return;
  giphy.busy = true;
  if (!more) { giphy.offset = 0; $('gif-results').replaceChildren(); }
  $('gif-more').hidden = true; giphyState('Loading');
  try {
    // A phrase Giphy knows nothing about is tried again with only its main words, then its longest word.
    if (!more) {
      const words = giphy.q.split(/\s+/).filter(Boolean), main = words.filter((w) => w.length > 3);
      giphy.tries = [...new Set([giphy.q, main.join(' '), [...words].sort((a, b) => b.length - a.length)[0] || ''])].filter((t, i) => t || i === 0);
      giphy.used = giphy.q;
    }
    let body = null, list = [];
    for (const term of more ? [giphy.used] : giphy.tries) {
      const url = `https://api.giphy.com/v1/gifs/${term ? 'search' : 'trending'}?api_key=${encodeURIComponent(giphy.key())}&limit=24&offset=${giphy.offset}&rating=pg-13${term ? `&q=${encodeURIComponent(term)}` : ''}`;
      const res = await fetch(url);
      if (res.status === 401 || res.status === 403) { giphyState('Giphy did not accept that key.'); $('gif-key-box').hidden = false; return; }
      if (res.status === 429) { giphyState(gifLimitText()); return; }
      if (!res.ok) throw new Error('giphy');
      body = await res.json(); list = body.data || [];
      giphy.used = term;
      if (list.length) break;
    }
    for (const g of list) {
      const small = g.images?.fixed_width;
      if (!small || !/^[A-Za-z0-9]+$/.test(g.id || '')) continue;
      $('gif-results').append(giphyCard(g.id, g.title, small.webp || small.url));
    }
    giphy.offset += list.length;
    const total = body.pagination?.total_count ?? giphy.offset;
    $('gif-more').hidden = !list.length || giphy.offset >= total;
    giphyState(!$('gif-results').children.length ? 'Nothing found.' : giphy.used !== giphy.q ? `Showing ${giphy.used}` : '');
  } catch {
    giphyState('Giphy could not be reached.');
  } finally { giphy.busy = false; }
}
function giphyOpen() {
  $('gif-modal').hidden = false;
  $('gif-key-box').hidden = true;
  $('gif-key-change').hidden = false;
  if (!$('gif-results').children.length) giphyFetch(false);
  $('gif-q').focus();
}
function buildGiphy() {
  const search = () => { giphy.q = $('gif-q').value.trim(); giphyFetch(false); };
  $('gif-search-open').onclick = giphyOpen;
  $('gif-modal-close').onclick = () => { $('gif-modal').hidden = true; };
  $('gif-modal').onclick = (e) => { if (e.target === $('gif-modal')) $('gif-modal').hidden = true; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('gif-modal').hidden) $('gif-modal').hidden = true; });
  $('gif-q-go').onclick = search;
  $('gif-q').onkeydown = (e) => { if (e.key === 'Enter') search(); };
  $('gif-more').onclick = () => giphyFetch(true);
  const saveKey = () => { const k = $('gif-key').value.trim(); if (!k) return; localStorage.setItem('pixel-type-giphy-key', k); $('gif-key').value = ''; $('gif-key-box').hidden = true; giphyFetch(false); };
  $('gif-key-save').onclick = saveKey;
  $('gif-key').onkeydown = (e) => { if (e.key === 'Enter') saveKey(); };
  $('gif-key-change').onclick = () => { $('gif-key-box').hidden = false; $('gif-key').focus(); };
}
// Saved GIFs live in this browser only (IndexedDB). One from a link keeps the link and its settings;
// one from a file keeps the file itself, since there is nowhere to load it from again.
const gifBytesFrom = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); }).then((b) => new Uint8Array(b));
const savedRun = (mode, fn) => new Promise((ok, no) => {
  const open = indexedDB.open('pixel-type', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('gifs', { keyPath: 'key', autoIncrement: true });
  open.onerror = () => no(open.error);
  open.onsuccess = () => {
    const db = open.result, tx = db.transaction('gifs', mode), req = fn(tx.objectStore('gifs'));
    tx.oncomplete = () => { db.close(); ok(req.result); };
    tx.onerror = () => { db.close(); no(tx.error); };
  };
});
function gifKept(on) { gif.kept = on; $('gif-keep').firstElementChild.className = on ? 'ph-fill ph-heart' : 'ph ph-heart'; }
async function gifKeep() {
  if (!gif.art || gif.kept) return;
  await savedRun('readwrite', (st) => st.add({ name: gif.name, url: gif.src || null, bytes: gif.src ? null : gif.bytes, cols: gif.cols, colours: gif.colours, shape: gif.shape, zoom: gif.zoom, tint: gif.tint, at: Date.now() }));
  gifKept(true);
}
function gifUse(cols, colours, shape = 'full', zoom = 1, tint = 'none') {
  gif.cols = cols; gif.colours = colours; gif.shape = shape; gif.zoom = zoom; gif.tint = tint;
  $('gif-cols').value = cols; $('gif-cols-out').textContent = cols;
  $('gif-zoom').value = Math.round(zoom * 100); $('gif-zoom-out').textContent = Math.round(zoom * 100);
}
// One gallery card for a Giphy GIF ({ id, name }).
function gifCard(pick) {
  const canvas = el('canvas', { className: 'pix', width: 4, height: 3 });
  const b = el('button', { type: 'button', className: 'gif-open' }, canvas);
  b.setAttribute('aria-label', `Open ${pick.name}`);
  const slug = pick.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'gif', url = giphySmall(pick.id);
  const heart = el('button', { type: 'button', className: 'fav' }, el('i', { className: 'ph ph-heart' }));
  const c = { pick, canvas, b, heart, url, key: null, state: 'wait', get: () => gifBytesFrom(url) };
  c.wrap = el('div', { className: 'gif-card' }, b, el('div', { className: 'cap' }, el('span', { textContent: pick.name }), heart));
  b.onclick = () => { if (c.state !== 'ready') return; gif.shape = galleryShape; gif.tint = galleryTint; localStorage.setItem('pixel-type-gif-shape', galleryShape); localStorage.setItem('pixel-type-gif-tint', galleryTint); gifOpenBytes(c.bytes, slug, url, c.key != null); };
  // The heart keeps this GIF in Saved GIFs as it looks here, or takes it out again.
  heart.onclick = async () => {
    if (c.key != null) await savedRun('readwrite', (st) => st.delete(c.key));
    else await savedRun('readwrite', (st) => st.add({ name: slug, url, bytes: null, cols: 80, colours: galleryColours, shape: galleryShape, zoom: 1, tint: galleryTint, at: Date.now() }));
    gifHearts();
  };
  return c;
}
// Our first 30 picks are put into Saved GIFs once, so they stay when the gallery moves on.
async function gifSeed() {
  if (localStorage.getItem('pixel-type-gif-seeded')) return;
  const have = new Set((await savedRun('readonly', (st) => st.getAll())).map((r) => r.url));
  const add = GIPHY_HOME.filter((p) => !have.has(giphySmall(p.id)));
  if (add.length) await savedRun('readwrite', (st) => { let last; add.forEach((p, i) => { last = st.add({ name: p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), url: giphySmall(p.id), bytes: null, cols: 80, colours: 24, at: Date.now() - i }); }); return last; });
  localStorage.setItem('pixel-type-gif-seeded', '1');
}
// The gallery shows what is trending on Giphy right now, 30 at a time. Without a Giphy key it
// falls back to our own list of well-known ones.
const gallery = { offset: 0, busy: false, local: false, q: '', used: '' };
// When Giphy says the key has used up its calls (it allows a set number an hour), the gallery shows
// a page saying how long to wait, with a GIF in a circle. The wait is counted from the first refusal.
const GIF_LIMIT_ID = '2UCt7zbmsLoCXybx6t', limitCards = [];
function gifLimitText() {
  let since = +localStorage.getItem('pixel-type-giphy-limit') || 0;
  if (!since || Date.now() - since > 3600000) { since = Date.now(); localStorage.setItem('pixel-type-giphy-limit', since); }
  const mins = Math.max(1, Math.ceil((since + 3600000 - Date.now()) / 60000));
  return `Please wait about ${mins} ${mins === 1 ? 'minute' : 'minutes'} before loading more GIFs.`;
}
function gifLimit(on) {
  $('gif-limit').hidden = !on; $('gif-grid').hidden = on;
  if (!on) { localStorage.removeItem('pixel-type-giphy-limit'); return; }
  $('gif-limit-note').textContent = gifLimitText();
  $('gif-grid-more').hidden = true; $('gif-grid-none').hidden = true;
  if (!limitCards.length) { limitCards.push({ canvas: $('gif-limit-art'), state: 'wait', cols: 96, colours: 32, crop: { shape: 'circle' }, rec: { tint: 'none' }, get: () => gifBytesFrom(giphySmall(GIF_LIMIT_ID)) }); gifLoadNext(); }
}
setInterval(() => { if (!$('gif-limit').hidden) $('gif-limit-note').textContent = gifLimitText(); }, 30000);
// A new search (or an empty one, for trending) starts the gallery again from the top.
function gifFind() {
  if (gallery.busy) return;
  gallery.q = $('gif-find').value.trim(); gallery.used = gallery.q; gallery.offset = 0; gallery.turn = 0;
  gifCards = []; $('gif-grid').replaceChildren();
  gifMore();
}
// Refresh: the same search or trending list, started from somewhere else in it, so other GIFs show.
function gifRefresh() {
  if (gallery.busy) return;
  const pages = Math.floor(Math.min(gallery.total || 0, 480) / 30), was = gallery.start || 0;
  let start = was;
  for (let i = 0; i < 8 && start === was && pages > 1; i++) start = Math.floor(Math.random() * pages) * 30;
  gallery.start = start; gallery.offset = gallery.local ? 0 : start; gallery.turn = gallery.local ? 1 + Math.floor(Math.random() * 1e6) : 0;
  gifCards = []; $('gif-grid').replaceChildren();
  gifMore();
}
async function gifMore() {
  if (gallery.busy) return;
  gallery.busy = true; $('gif-grid-more').disabled = true;
  let picks = [], more = true;
  const key = localStorage.getItem('pixel-type-giphy-key') || '';
  if (key && !gallery.local) {
    try {
      // As in the search window, a phrase that finds nothing is tried again with its main words.
      const words = gallery.q.split(/\s+/).filter(Boolean);
      const tries = gallery.offset ? [gallery.used] : [...new Set([gallery.q, words.filter((x) => x.length > 3).join(' '), [...words].sort((a, b) => b.length - a.length)[0] || ''])].filter((t, i) => t || i === 0);
      let body = null, list = [];
      for (const term of tries) {
        const res = await fetch(`https://api.giphy.com/v1/gifs/${term ? 'search' : 'trending'}?api_key=${encodeURIComponent(key)}&limit=30&offset=${gallery.offset}&rating=pg-13${term ? `&q=${encodeURIComponent(term)}` : ''}`);
        if (res.status === 429) { gifLimit(true); gallery.busy = false; $('gif-grid-more').disabled = false; return; }
        if (!res.ok) throw new Error('giphy');
        gifLimit(false);
        body = await res.json(); list = body.data || [];
        gallery.used = term;
        if (list.length) break;
      }
      picks = list.filter((g) => /^[A-Za-z0-9]+$/.test(g.id || '')).map((g) => ({ id: g.id, name: (g.title || '').replace(/\s+GIF(\s+by\s+.*)?$/i, '').trim().slice(0, 28) || 'GIF' }));
      gallery.offset += list.length; gallery.total = body.pagination?.total_count ?? 0;
      more = list.length > 0 && gallery.offset < gallery.total;
    } catch { gallery.local = true; gallery.offset = 0; }
  } else gallery.local = true;
  if (gallery.local) {
    const find = gallery.q.toLowerCase().split(/\s+/).filter(Boolean);
    let all = [...GIPHY_HOME, ...GIPHY_MORE].filter((p) => find.every((x) => p.name.toLowerCase().includes(x)));
    if (gallery.turn && all.length) { const cut = gallery.turn % all.length; all = [...all.slice(cut), ...all.slice(0, cut)]; }
    picks = all.slice(gallery.offset, gallery.offset + 30);
    gallery.offset += picks.length;
    more = gallery.offset < all.length;
  }
  const seen = new Set(gifCards.map((c) => c.pick.id));
  const fresh = picks.filter((p) => !seen.has(p.id) && seen.add(p.id)).map(gifCard);
  gifCards.push(...fresh);
  $('gif-grid').append(...fresh.map((c) => c.wrap));
  $('gif-grid-more').hidden = !more; $('gif-grid-more').disabled = false;
  $('gif-grid-none').hidden = gifCards.length > 0;
  gallery.busy = false;
  gifHearts(); gifLoadNext();
}
// Fills in the hearts on the gallery from what is saved.
async function gifHearts() {
  const recs = await savedRun('readonly', (st) => st.getAll());
  for (const c of gifCards) {
    const rec = recs.find((r) => r.url === c.url);
    c.key = rec ? rec.key : null;
    c.heart.firstElementChild.className = rec ? 'ph-fill ph-heart' : 'ph ph-heart';
    c.heart.setAttribute('aria-label', `${rec ? 'Remove' : 'Save'} ${c.pick.name}`);
    c.heart.setAttribute('aria-pressed', String(!!rec));
  }
}
async function buildSaved() {
  const recs = (await savedRun('readonly', (st) => st.getAll())).sort((a, b) => b.at - a.at);
  if (gifTab !== 'saved') return;
  savedCards = recs.map((rec) => {
    const canvas = el('canvas', { className: 'pix', width: 4, height: 3 });
    const b = el('button', { type: 'button', className: 'gif-open' }, canvas);
    b.setAttribute('aria-label', `Open ${rec.name}`);
    const del = el('button', { type: 'button', className: 'fav' }, el('i', { className: 'ph ph-trash' }));
    del.setAttribute('aria-label', `Remove ${rec.name}`);
    const wrap = el('div', { className: 'gif-card' }, b, el('div', { className: 'cap' }, el('span', { textContent: rec.name }), del));
    const c = { rec, canvas, b, state: 'wait', cols: Math.min(rec.cols, 120), colours: rec.colours, crop: { shape: rec.shape, zoom: rec.zoom }, get: () => (rec.bytes ? Promise.resolve(rec.bytes) : gifBytesFrom(rec.url)) };
    b.onclick = () => { if (c.state !== 'ready') return; gifUse(rec.cols, rec.colours, rec.shape, rec.zoom, rec.tint); gifOpenBytes(c.bytes, rec.name, rec.url, true); };
    del.onclick = async () => { await savedRun('readwrite', (st) => st.delete(rec.key)); buildSaved(); };
    c.wrap = wrap;
    return c;
  });
  $('gif-saved-grid').replaceChildren(...savedCards.map((c) => c.wrap));
  $('gif-saved-none').hidden = savedCards.length > 0;
  gifLoadNext();
}
// The gallery: Giphy GIFs loaded a few at a time and redrawn as pixel art.
function gifOpenBytes(bytes, name, src = null, kept = false) {
  gif.bytes = bytes; gif.name = name; gif.small = null; gif.src = src; gifKept(kept);
  $('gif-cols-row').hidden = false;
  gifTab = 'convert'; showGifTab();
  gifConvert(true);
  for (const r of refreshers) r();
}
let gifLoading = 0, gifStarted = false;
function gifLoadNext() {
  while (gifLoading < 4) {
    const c = [...limitCards, ...gifCards, ...savedCards].find((x) => x.state === 'wait');
    if (!c) return;
    c.state = 'busy'; gifLoading++;
    c.get().then((bytes) => {
      c.bytes = bytes;
      c.small = shrinkGif(c.bytes, c.cols || 80, c.crop || { shape: galleryShape });
      c.art = reduceGif(c.small, c.colours || galleryColours, c.rec ? c.rec.tint : galleryTint);
      c.state = 'ready'; c.frame = -1; c.due = 0;
      c.canvas.width = c.art.w; c.canvas.height = c.art.h;
    }).catch(() => { c.state = 'gone'; if (!c.rec) c.wrap.hidden = true; }).finally(() => { gifLoading--; gifLoadNext(); });
  }
}
function gifPaint(canvas, a, f) {
  const idx = a.frames[f], data = new Uint8ClampedArray(a.w * a.h * 4);
  for (let i = 0; i < idx.length; i++) {
    const c = a.palette[idx[i]];
    if (idx[i] !== a.transparent && c) { data[i * 4] = c[0]; data[i * 4 + 1] = c[1]; data[i * 4 + 2] = c[2]; data[i * 4 + 3] = 255; }
  }
  draw(canvas, data, a.w, a.h);
}
function gifStep(now) {
  if (gifTab !== 'convert') {
    if (!gifStarted) { gifStarted = true; gifLoadNext(); }
    for (const c of gifTab === 'gallery' ? [...gifCards, ...limitCards] : savedCards) {
      if (c.state !== 'ready' || (c.frame >= 0 && now < c.due)) continue;
      c.frame = c.frame < 0 ? 0 : (c.frame + 1) % c.art.frames.length;
      c.due = Math.max(now - 200, c.due || now) + c.art.delays[c.frame];
      gifPaint(c.canvas, c.art, c.frame);
    }
    return;
  }
  const a = gif.art;
  if (!a) return;
  if (gif.frame >= 0 && now < gif.due) return;
  gif.frame = gif.frame < 0 ? 0 : (gif.frame + 1) % a.frames.length;
  gif.due = Math.max(now, gif.due || now) + a.delays[gif.frame];
  if (now > gif.due) gif.due = now + a.delays[gif.frame];
  gifPaint($('gif-canvas'), a, gif.frame);
}
function buildGif() {
  const cols = $('gif-cols');
  let wait = 0;
  cols.value = gif.cols; $('gif-cols-out').textContent = gif.cols;
  cols.oninput = () => {
    gif.cols = +cols.value; $('gif-cols-out').textContent = gif.cols;
    localStorage.setItem('pixel-type-gif-cols', gif.cols);
    clearTimeout(wait); wait = setTimeout(() => { if (gif.bytes) gifConvert(true); }, 120);
  };
  segmented($('gif-colours'), [4, 8, 16, 32, 64].map((n) => [n, String(n)]), () => gif.colours, (v) => {
    gif.colours = +v; localStorage.setItem('pixel-type-gif-colours', v);
    gifConvert(false);
    for (const r of refreshers) r();
  });
  const SHAPE_ICONS = { full: 'ph-frame-corners', circle: 'ph-circle', square: 'ph-square', wide: 'ph-rectangle', tall: 'ph-device-mobile', heart: 'ph-heart', star: 'ph-star', hexagon: 'ph-hexagon' };
  segmented($('gif-shape'), GIF_SHAPES.map((s) => [s.id, s.name, SHAPE_ICONS[s.id]]), () => gif.shape, (v) => {
    gif.shape = v; localStorage.setItem('pixel-type-gif-shape', v);
    if (gif.bytes) gifConvert(true);
    for (const r of refreshers) r();
  });
  const zoom = $('gif-zoom');
  zoom.value = Math.round(gif.zoom * 100); $('gif-zoom-out').textContent = zoom.value;
  zoom.oninput = () => {
    gif.zoom = +zoom.value / 100; $('gif-zoom-out').textContent = zoom.value;
    localStorage.setItem('pixel-type-gif-zoom', gif.zoom);
    clearTimeout(wait); wait = setTimeout(() => { if (gif.bytes) gifConvert(true); }, 120);
  };
  $('gif-refresh').onclick = gifRefresh;
  for (const b of $('gif-views').children) b.onclick = () => { gifTab = b.dataset.tab; showGifTab(); };
  $('foot-type').onclick = () => showView('gallery');
  // One slider for the whole gallery: Apply redraws every GIF with that many colours.
  const all = $('gif-all-colours');
  all.value = galleryColours; $('gif-all-out').textContent = galleryColours;
  all.oninput = () => { $('gif-all-out').textContent = all.value; };
  $('gif-all-apply').onclick = () => {
    galleryColours = +all.value; localStorage.setItem('pixel-type-gif-gallery-colours', galleryColours);
    const reshape = galleryShapePick !== galleryShape;
    galleryShape = galleryShapePick; localStorage.setItem('pixel-type-gif-gallery-shape', galleryShape);
    galleryTint = galleryTintPick; localStorage.setItem('pixel-type-gif-gallery-tint', galleryTint);
    // On Saved GIFs, Apply writes the filters into every saved GIF, so they stay that way.
    if (gifTab === 'saved') {
      savedRun('readwrite', (st) => { let last = null; for (const c of savedCards) last = st.put({ ...c.rec, colours: galleryColours, shape: galleryShape, tint: galleryTint }); return last || st.count(); }).then(buildSaved);
    }
    for (const c of gifCards) if (c.state === 'ready') {
      if (reshape) c.small = shrinkGif(c.bytes, 80, { shape: galleryShape });
      c.art = reduceGif(c.small, galleryColours, galleryTint); c.frame = -1; c.due = 0;
      c.canvas.width = c.art.w; c.canvas.height = c.art.h;
    }
  };
  segmented($('gif-all-shape'), GIF_SHAPES.map((s) => [s.id, s.name, SHAPE_ICONS[s.id]]), () => galleryShapePick, (v) => { galleryShapePick = v; for (const r of refreshers) r(); });
  tintPicker($('gif-all-tint'), () => galleryTintPick, (v) => { galleryTintPick = v; });
  tintPicker($('gif-tint'), () => gif.tint, (v) => { gif.tint = v; localStorage.setItem('pixel-type-gif-tint', v); gifConvert(false); });
  const filters = $('gif-filters'), showFilters = (on) => { filters.hidden = !on; $('gif-filters-open').setAttribute('aria-expanded', String(on)); localStorage.setItem('pixel-type-gif-filters', on ? '1' : '0'); };
  showFilters(localStorage.getItem('pixel-type-gif-filters') === '1');
  $('gif-filters-open').onclick = () => showFilters(filters.hidden);
  showGifTab();
  $('gif-grid-more').onclick = gifMore;
  $('gif-find-go').onclick = gifFind;
  $('gif-find').onkeydown = (e) => { if (e.key === 'Enter') gifFind(); };
  gifSeed().then(gifMore);
  $('gif-keep').onclick = gifKeep;
  $('gif-pick').onclick = () => $('gif-file').click();
  $('gif-load').onclick = () => gifOpenLink($('gif-link').value);
  $('gif-link').onkeydown = (e) => { if (e.key === 'Enter') gifOpenLink($('gif-link').value); };
  $('gif-file').onchange = () => { gifOpen($('gif-file').files[0]); $('gif-file').value = ''; };
  const stage = $('gif-stage');
  stage.ondragover = (e) => { e.preventDefault(); stage.classList.add('over'); };
  stage.ondragleave = () => stage.classList.remove('over');
  stage.ondrop = (e) => { e.preventDefault(); stage.classList.remove('over'); gifOpen(e.dataTransfer.files[0]); };
  $('gif-save').onclick = () => {
    if (!gif.art) return;
    const scale = Math.max(1, Math.min(12, Math.round(640 / gif.art.w)));
    const a = el('a', { href: URL.createObjectURL(new Blob([writeGif(gif.art, scale)], { type: 'image/gif' })), download: `${gif.name}-pixel.gif` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('foot-gif').onclick = () => { gifTab = 'gallery'; showGifTab(); for (const r of refreshers) r(); showView('gif'); };
  addEventListener('resize', gifFit);
  for (const r of refreshers) r();
}
buildGif();
buildGiphy();

// ---------- Pixel Cinema: film shots, each with a slider on every light, shadow and effect ----------
const FILM = [['drift', 'Drift'], ['bars', 'Bars'], ['fringe', 'Fringe'], ['grain', 'Grain'], ['tones', 'Colours', 4, 32]];
const CINE_SHOTS = [
  { id: 'field', name: 'Flower field', kind: 'calm', at: 2, draw: drawShot, defaults: CINE_DEFAULTS, key: 'pixel-type-cinema',
    pick: ['mood', 'Time', CINE_MOODS, { golden: 'ph-sun-horizon', dawn: 'ph-cloud-sun', dusk: 'ph-cloud-moon', night: 'ph-moon-stars' }],
    groups: [
      ['Light', [['sun', 'Sun'], ['height', 'Height'], ['glow', 'Glow'], ['rim', 'Rim light'], ['rays', 'Rays']]],
      ['Shadow', [['shadow', 'Shadows'], ['vignette', 'Corners']]],
      ['Scene', [['haze', 'Haze'], ['clouds', 'Clouds'], ['wind', 'Wind'], ['flowers', 'Flowers'], ['foreground', 'Close up'], ['pollen', 'Pollen'], ['birds', 'Birds']]],
      ['Camera', FILM],
    ] },
  { id: 'rain', name: 'Rain fight', kind: 'action', at: 6.4, draw: drawRain, defaults: RAIN_DEFAULTS, key: 'pixel-type-cinema-rain',
    pick: ['grade', 'Grade', RAIN_GRADES, { teal: 'ph-drop', steel: 'ph-snowflake', violet: 'ph-moon', amber: 'ph-lamp' }],
    groups: [
      ['Light', [['lamps', 'Lamps'], ['lightning', 'Lightning'], ['flash', 'Flash'], ['rim', 'Rim light']]],
      ['Shadow', [['shadow', 'Shadows'], ['vignette', 'Corners']]],
      ['Scene', [['rain', 'Rain'], ['wind', 'Wind'], ['splash', 'Splashes'], ['mist', 'Mist'], ['puddles', 'Puddles'], ['pace', 'Pace']]],
      ['Camera', [['shake', 'Shake'], ...FILM]],
    ] },
];
const CINE_KINDS = [['calm', 'Calm'], ['action', 'Action']];
const cineKeep = keeper('pixel-type-cine-saved');
let cineShot = CINE_SHOTS[0], cineFrame = -1, cineTab = 'gallery', cineFilter = 'all', cineOpen = false, cineHover = null;
function cineStep(now) {
  const f = Math.floor((now / 1000) * CINE_FPS);
  if (f === cineFrame) return;
  cineFrame = f;
  if (cineOpen) draw($('cine-canvas'), cineShot.draw(f / CINE_FPS, cineShot.set), CINE_W, CINE_H);
  else if (cineHover) draw(cineHover.canvas, cineHover.draw(f / CINE_FPS, cineHover.set), CINE_W, CINE_H);
}
const cineStill = (shot) => draw(shot.canvas, shot.draw(shot.at, shot.set), CINE_W, CINE_H);
function filterCine() {
  let shown = 0;
  for (const s of CINE_SHOTS) { s.card.hidden = (cineFilter !== 'all' && s.kind !== cineFilter) || (cineTab === 'saved' && !cineKeep.has(s.id)); if (!s.card.hidden) shown++; }
  $('cine-none').hidden = shown > 0;
}
function showCineTab(tab) {
  cineTab = tab;
  closeCine();
  for (const b of $('cine-views').children) b.setAttribute('aria-current', String(b.dataset.tab === tab));
  filterCine();
}
function openCine(shot) {
  cineShot = shot; cineOpen = true; cineHover = null;
  $('cine-browse').hidden = true; $('cine-detail').hidden = false;
  $('cine-name').textContent = shot.name;
  $('cine-fav').replaceChildren(cineKeep.heart(shot.id, shot.name));
  showCineShot();
}
function closeCine() {
  if (cineOpen) for (const s of CINE_SHOTS) cineStill(s);   // the cards show the shot as its sliders now have it
  cineOpen = false;
  $('cine-detail').hidden = true; $('cine-browse').hidden = false;
}
function buildCinema() {
  for (const shot of CINE_SHOTS) {
    const set = shot.set = { ...shot.defaults, ...JSON.parse(localStorage.getItem(shot.key) || '{}') }, keep = () => { localStorage.setItem(shot.key, JSON.stringify(set)); };
    const [pickKey, pickLabel, options, icons] = shot.pick, seg = el('div', { className: 'seg', role: 'group' });
    segmented(seg, options.map((m) => [m.id, m.name, icons[m.id]]), () => set[pickKey], (v) => { set[pickKey] = v; keep(); for (const r of refreshers) r(); });
    const groups = shot.groups.map(([title, sliders], n) => {
      const rows = [el('div', { className: 'cine-h', textContent: title })];
      if (!n) rows.push(el('div', { className: 'row' }, el('label', { textContent: pickLabel }), seg));
      for (const [key, label, min, max] of sliders) {
        const whole = min != null, input = el('input', { type: 'range', id: `cine-${shot.id}-${key}`, min: whole ? min : 0, max: whole ? max : 100, step: 1 }), out = el('output');
        const show = () => { out.textContent = input.value; };
        input.value = whole ? set[key] : Math.round(set[key] * 100); show();
        input.oninput = () => { set[key] = whole ? +input.value : +input.value / 100; show(); keep(); };
        const lab = el('label', { textContent: label }); lab.htmlFor = input.id;
        rows.push(el('div', { className: 'row' }, lab, input, out));
      }
      return el('div', { className: 'cine-group' }, ...rows);
    });
    shot.side = el('div', { className: 'detail-side cine-side' }, ...groups);
    // The shot's card in the gallery: still until the pointer is on it, then it plays.
    shot.canvas = el('canvas');
    cineStill(shot);
    const card = el('div', { className: 'gcard', tabIndex: 0 }, shot.canvas, el('div', { className: 'cap' }, el('span', { textContent: shot.name }), cineKeep.heart(shot.id, shot.name, () => { if (cineTab === 'saved') filterCine(); })));
    card.onpointerenter = () => { cineHover = shot; };
    card.onpointerleave = () => { if (cineHover === shot) cineHover = null; cineStill(shot); };
    shot.card = asButton(card, () => openCine(shot));
  }
  $('cine-sides').replaceChildren(...CINE_SHOTS.map((s) => s.side));
  $('cine-wall').replaceChildren(...CINE_SHOTS.map((s) => s.card));
  segmented($('cine-filters'), [['all', `All ${CINE_SHOTS.length}`], ...CINE_KINDS.map(([id, label]) => [id, `${label} ${CINE_SHOTS.filter((x) => x.kind === id).length}`])], () => cineFilter, (v) => { cineFilter = v; filterCine(); for (const r of refreshers) r(); });
  for (const b of $('cine-views').children) b.onclick = () => showCineTab(b.dataset.tab);
  $('cine-back').onclick = closeCine;
  $('foot-cine').onclick = () => { showCineTab('gallery'); showView('cinema'); };
  showCineTab('gallery');
  for (const r of refreshers) r();
}
function showCineShot() {
  for (const s of CINE_SHOTS) s.side.hidden = s !== cineShot;
  cineFrame = -1;
}
buildCinema();

// ---------- Pixel UI: a pixel design system. A gallery of every component, a detail view to edit one, and the system with its sidebar ----------
let uiTheme = UI_THEME[localStorage.getItem('pixel-type-ui-theme')] || UI_THEMES[0];
let uiPage = UI_PAGES.find((p) => p.id === localStorage.getItem('pixel-type-ui-page')) || UI_PAGES.find((p) => p.id === 'steppers');
let uiCards = [], uiFrame = -1, uiDetail = null;
// What you changed in the detail view, kept per piece: a look (theme, fonts, border, shadow, lead colour) and your own words.
const UI_EDIT_KEY = 'pixel-type-ui-edits';
let uiEdits = {};
try { uiEdits = JSON.parse(localStorage.getItem(UI_EDIT_KEY)) || {}; } catch { /* none kept */ }
const UI_ICON_ROWS = 8;
let uiIconRows = [];
const uiThemes = new Map();
const themeFor = (look) => {
  const k = [look.theme, look.display, look.head, look.border, look.shadow, look.rot].join('|');
  if (!uiThemes.has(k)) uiThemes.set(k, lookTheme(look));
  return uiThemes.get(k);
};
// A gallery card has a look of its own, then your edits on top. A card in the design system just follows the sidebar's theme.
const cardLook = (c) => (c.base ? { ...c.base, ...(uiEdits[c.key] || {}) } : { theme: uiTheme.id });
const cardWords = (c) => { const w = c.base && uiEdits[c.key]?.words; return w ? Object.entries(w) : null; };
const paintUi = (c, canvas, f) => draw(canvas, renderUi(c.item, f, themeFor(cardLook(c)), cardWords(c)), c.item.w, c.item.h);
function uiStep(now) {
  const f = Math.floor((now / 1000) * UI_FPS);
  if (f === uiFrame) return;
  uiFrame = f;
  if (uiDetail) { paintUi(uiDetail.c, $('ui-detail-canvas'), f); return; }
  for (const c of uiCards) if (c.seen) paintUi(c, c.canvas, f);
}
// The theme's colours go onto the view as the app's own colour variables, so the sidebar and cards follow it too.
function showUiTheme() {
  const h = uiTheme.hex, box = document.querySelector('.ui-view');
  for (const [k, v] of Object.entries({ bg: h.bg, panel: h.panel, raised: h.raised, hover: h.line, line: h.line, ink: h.ink, text: h.text, dim: h.dim, accent: h.acc[0], 'accent-2': h.acc[1] })) box.style.setProperty(`--${k}`, v);
  box.style.setProperty('--on-accent', `rgb(${uiTheme.on(uiTheme.acc[0])})`);
  localStorage.setItem('pixel-type-ui-theme', uiTheme.id);
  uiFrame = -1;
}
// Only the pieces on screen are redrawn, so the gallery can hold every piece at once.
const uiSeen = new IntersectionObserver((list) => { for (const e of list) { const c = uiCards.find((x) => x.canvas === e.target); if (c) c.seen = e.isIntersecting; } uiFrame = -1; }, { rootMargin: '120px' });
const themeButtons = (get, set) => {
  const box = UI_THEMES.map((t) => {
    const b = el('button', { type: 'button', value: t.id, title: t.name }, el('span', { className: 'ui-chips' }, ...[t.hex.bg, t.hex.acc[0], t.hex.acc[1], t.hex.acc[2]].map((c) => el('i', { style: `background:${c}` }))), el('span', { textContent: t.name }));
    b.onclick = () => set(t);
    return b;
  });
  refreshers.push(() => { for (const b of box) b.setAttribute('aria-pressed', String(b.value === get())); });
  return box;
};

// The gallery: every component once, shuffled so the kinds mix, each in a theme and fonts of its own.
const UI_COMPONENTS = UI_NAV.find((g) => g.group === 'Components').pages;
let uiWall = null, uiFilter = 'all', uiPageCards = [];
// Hearted pieces, by key. The Saved tab is the gallery showing only these.
const uiKeep = keeper('pixel-type-ui-saved');
const uiHeart = (c) => uiKeep.heart(c.key, c.item.name, () => { if (uiTab === 'saved') filterUiWall(); });
function filterUiWall() {
  const saved = uiTab === 'saved';
  let shown = 0;
  for (const c of uiWall) { c.card.hidden = (uiFilter !== 'all' && c.page.id !== uiFilter) || (saved && !uiKeep.has(c.key)); if (!c.card.hidden) shown++; }
  $('ui-none').hidden = shown > 0;
  uiFrame = -1;
}
function buildUiWall() {
  const pins = UI_COMPONENTS.flatMap((page) => page.pieces.map((item) => ({ page, item })));
  let seed = 20270101;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let i = pins.length - 1; i > 0; i--) { const j = rnd(i + 1); [pins[i], pins[j]] = [pins[j], pins[i]]; }
  const borders = Object.keys(UI_BORDERS), shadows = Object.keys(UI_SHADOWS);
  uiWall = pins.map(({ page, item }, i) => {
    // Most cards keep their theme's own fonts and edges; some swap one, so the wall shows the range.
    const base = { theme: UI_THEMES[(i * 3 + rnd(2)) % UI_THEMES.length].id, rot: i % 2 ? rnd(5) : 0 };
    if (i % 3 === 0) base.display = UI_DISPLAY_FONTS[rnd(UI_DISPLAY_FONTS.length)];
    if (i % 4 === 1) base.head = UI_HEAD_FONTS[rnd(UI_HEAD_FONTS.length)];
    if (i % 5 === 2) base.border = borders[rnd(borders.length)];
    if (i % 5 === 4) base.shadow = shadows[rnd(shadows.length)];
    const canvas = el('canvas', { width: item.w, height: item.h });
    const c = { item, page, key: `${page.id}/${item.name}`, base, canvas, seen: false };
    c.card = asButton(el('figure', { className: 'ui-card ui-pin', tabIndex: 0 }, canvas, el('figcaption', {}, el('span', { textContent: item.name }), el('small', { textContent: page.name }), uiHeart(c))), () => openUiDetail(c));
    uiSeen.observe(canvas);
    return c;
  });
  $('ui-pins').replaceChildren(...uiWall.map((c) => c.card));
  segmented($('ui-filters'), [['all', `All ${pins.length}`], ...UI_COMPONENTS.map((p) => [p.id, `${p.name} ${p.pieces.length}`])], () => uiFilter, (v) => {
    uiFilter = v;
    filterUiWall();
    $('ui-wall').scrollTop = 0;
    for (const r of refreshers) r();
  });
}

// The detail view: one piece, large, with its look and its words open to change.
const uiEdit = (fn) => {
  const e = uiEdits[uiDetail.c.key] || (uiEdits[uiDetail.c.key] = {});
  fn(e);
  localStorage.setItem(UI_EDIT_KEY, JSON.stringify(uiEdits));
  uiFrame = -1;
  for (const r of refreshers) r();
};
function fitUiDetail() {
  if (!uiDetail) return;
  const { w, h } = uiDetail.c.item, stage = $('ui-stage');
  $('ui-detail-canvas').style.width = `${w * Math.max(1, Math.floor(Math.min((stage.clientWidth - 32) / w, (stage.clientHeight - 32) / h)))}px`;
}
function drawUiWords() {
  const kept = uiEdits[uiDetail.c.key]?.words || {};
  $('ui-words').replaceChildren(...(uiDetail.labels.length ? uiDetail.labels.map((label) => {
    const input = el('input', { type: 'text', maxLength: 40, spellcheck: false, autocomplete: 'off', value: kept[label] ?? label });
    input.setAttribute('aria-label', `Words for ${label}`);
    input.oninput = () => uiEdit((e) => { e.words = e.words || {}; if (input.value === label) delete e.words[label]; else e.words[label] = input.value; });
    return input;
  }) : [el('p', { className: 'note', textContent: 'This one has no words.' })]));
}
function openUiDetail(c) {
  // The words are read from the piece as it first came, so a retyped line keeps its own box.
  uiDetail = { c, labels: uiLabels(c.item, themeFor(c.base)), icons: uiIcons(c.item, themeFor(c.base)).slice(0, UI_ICON_ROWS) };
  $('ui-icons-h').hidden = $('ui-icons').hidden = !uiDetail.icons.length;
  uiIconRows.forEach((row, i) => { row.hidden = i >= uiDetail.icons.length; if (!row.hidden) row.firstElementChild.textContent = ICONS[uiDetail.icons[i]].name; });
  $('ui-wall').hidden = true; $('ui-detail').hidden = false;
  $('ui-detail-name').textContent = c.item.name;
  $('ui-detail-kind').textContent = c.page.name;
  $('ui-detail-fav').replaceChildren(uiHeart(c));
  $('ui-x-status').textContent = '';
  drawUiWords();
  fitUiDetail();
  uiFrame = -1;
  for (const r of refreshers) r();
}
function closeUiDetail() {
  if (!uiDetail) return;
  uiDetail = null;
  $('ui-detail').hidden = true; $('ui-wall').hidden = uiTab === 'system';
  uiFrame = -1;
}

// Pixel UI's two tabs: the gallery, which is where it opens, and the design system with its sidebar.
var uiTab = 'gallery';
function showUiTab(tab) {
  uiTab = tab;
  closeUiDetail();
  for (const b of $('ui-views').children) b.setAttribute('aria-current', String(b.dataset.tab === tab));
  $('ui-wall').hidden = tab === 'system'; $('ui-side').hidden = $('ui-main').hidden = tab !== 'system';
  uiCards = tab === 'system' ? uiPageCards : uiWall;
  if (uiWall) { filterUiWall(); $('ui-wall').scrollTop = 0; }
  uiFrame = -1;
}
function showUiPage() {
  localStorage.setItem('pixel-type-ui-page', uiPage.id);
  $('ui-title').textContent = uiPage.name;
  $('ui-count').textContent = `${uiPage.pieces.length} variations`;
  for (const c of uiPageCards) uiSeen.unobserve(c.canvas);
  uiPageCards = uiPage.pieces.map((item) => {
    const canvas = el('canvas', { width: item.w, height: item.h, style: `width:${item.w * 2}px` });
    uiSeen.observe(canvas);
    return { item, canvas, seen: false, card: el('figure', { className: 'ui-card' }, canvas, el('figcaption', { textContent: item.name })) };
  });
  if (uiTab === 'system') uiCards = uiPageCards;
  $('ui-grid').replaceChildren(...uiPageCards.map((c) => c.card));
  $('ui-main').scrollTop = 0;
  uiFrame = -1;
}
function buildUi() {
  const pages = [];
  const groups = UI_NAV.flatMap((g) => [el('div', { className: 'ui-h', textContent: g.group }), ...g.pages.map((p) => {
    const b = el('button', { type: 'button', className: 'ui-link', value: p.id }, el('i', { className: `ph ${p.icon}` }), el('span', { textContent: p.name }));
    b.onclick = () => { uiPage = p; showUiPage(); for (const r of refreshers) r(); };
    pages.push(b);
    return b;
  })]);
  refreshers.push(() => { for (const b of pages) b.setAttribute('aria-current', String(b.value === uiPage.id)); });
  $('ui-side').replaceChildren(el('div', { className: 'ui-h', textContent: 'Theme' }), el('div', { className: 'ui-themes' }, ...themeButtons(() => uiTheme.id, (t) => { uiTheme = t; showUiTheme(); for (const r of refreshers) r(); })), ...groups);

  // The detail view's controls all read and write the open piece's look.
  const look = () => (uiDetail ? themeFor(cardLook(uiDetail.c)) : uiTheme);
  const named = (ids) => () => ids.map((id) => ({ id, name: `${id[0].toUpperCase()}${id.slice(1)}` }));
  $('ui-d-themes').replaceChildren(...themeButtons(() => look().id, (t) => uiEdit((e) => { e.theme = t.id; })));
  dropdown($('ui-d-display'), named(UI_DISPLAY_FONTS), () => look().display, (v) => uiEdit((e) => { e.display = v; }));
  dropdown($('ui-d-head'), named(UI_HEAD_FONTS), () => look().head, (v) => uiEdit((e) => { e.head = v; }));
  dropdown($('ui-d-border'), () => Object.entries(UI_BORDERS).map(([id, b]) => ({ id, name: b.name })), () => look().border, (v) => uiEdit((e) => { e.border = v; }));
  dropdown($('ui-d-shadow'), () => Object.entries(UI_SHADOWS).map(([id, b]) => ({ id, name: b.name })), () => look().shadow, (v) => uiEdit((e) => { e.shadow = v; }));
  segmented($('ui-d-rot'), [0, 1, 2, 3, 4].map((n) => [String(n), String(n + 1)]), () => (uiDetail ? cardLook(uiDetail.c).rot || 0 : 0), (v) => uiEdit((e) => { e.rot = Number(v); }));
  // The piece's icons: each can be swapped for any icon in Pixel Icons. A swap is kept with the piece's words.
  const iconNames = ICON_LIST.map((i) => ({ id: i.id, name: i.name })).sort((a, b) => a.name.localeCompare(b.name));
  uiIconRows = Array.from({ length: UI_ICON_ROWS }, (_, i) => {
    const dd = el('div', { className: 'dd' }), row = el('div', { className: 'row', hidden: true }, el('label'), dd);
    const from = () => uiDetail?.icons[i];
    dropdown(dd, () => iconNames, () => (from() ? uiEdits[uiDetail.c.key]?.words?.[`icon:${from()}`] || from() : ''), (v) => uiEdit((e) => { e.words = e.words || {}; if (v === from()) delete e.words[`icon:${from()}`]; else e.words[`icon:${from()}`] = v; }));
    return row;
  });
  $('ui-icons').replaceChildren(...uiIconRows);
  $('ui-d-reset').onclick = () => { delete uiEdits[uiDetail.c.key]; localStorage.setItem(UI_EDIT_KEY, JSON.stringify(uiEdits)); drawUiWords(); uiFrame = -1; for (const r of refreshers) r(); };
  $('ui-back').onclick = closeUiDetail;

  // Export: the open piece, as edited, through the same exporter as Pixel Type's clips.
  const UI_OUT_KEY = 'pixel-type-ui-export';
  let uiOut = { bg: 'transparent', scale: 8 };
  try { uiOut = { ...uiOut, ...JSON.parse(localStorage.getItem(UI_OUT_KEY)) }; } catch { /* keep the defaults */ }
  const setOut = (fn) => { fn(); localStorage.setItem(UI_OUT_KEY, JSON.stringify(uiOut)); for (const r of refreshers) r(); };
  const outButtons = [...$('ui-exports').children];
  segmented($('ui-x-bg'), [['transparent', 'See-through'], ['theme', 'Theme'], ['green', 'Green']], () => uiOut.bg, (v) => setOut(() => { uiOut.bg = v; }));
  segmented($('ui-x-size'), [4, 6, 8].map((n) => [String(n), '']), () => String(uiOut.scale), (v) => setOut(() => { uiOut.scale = Number(v); }));
  refreshers.push(() => {
    // The width buttons say what the open piece comes out as; MP4 cannot be see-through, so it says what it will be on.
    const w = uiDetail ? uiDetail.c.item.w : 240;
    [...$('ui-x-size').children].forEach((b, i) => { b.textContent = String(w * [4, 6, 8][i]); });
    $('ui-exports').querySelector('[data-format="mp4"] span').textContent = uiOut.bg === 'transparent' ? 'MP4, on green' : 'MP4';
  });
  for (const b of outButtons) {
    b.onclick = async () => {
      const status = $('ui-x-status'), c = uiDetail.c;
      outButtons.forEach((x) => { x.disabled = true; });
      status.className = 'status';
      status.textContent = 'Rendering…';
      try {
        const ui = { page: c.page.id, name: c.item.name, look: cardLook(c), words: uiEdits[c.key]?.words || {}, bg: uiOut.bg, scale: uiOut.scale, frame: uiFrame };
        const res = await fetch('/api/export', { method: 'POST', body: JSON.stringify({ ui, format: b.dataset.format }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        status.textContent = `Saved to ${data.file}`;
      } catch (e) {
        status.className = 'status error';
        status.textContent = `Export failed: ${e.message}`;
      }
      outButtons.forEach((x) => { x.disabled = false; });
    };
  }
  addEventListener('resize', fitUiDetail);

  $('foot-ui').onclick = () => { showUiTab('gallery'); showView('ui'); };
  $('foot-icons').onclick = () => { showIconsTab('library'); showView('icons'); };
  for (const b of $('ui-views').children) b.onclick = () => showUiTab(b.dataset.tab);
  buildUiWall();
  showUiTheme(); showUiPage(); showUiTab('gallery');
  for (const r of refreshers) r();
}
buildUi();

// ---- A footer link shows a small copy of its tool's logo, in the footer, while the pointer is on it ----
for (const [id, b] of [['foot-type', BRAND], ['foot-gif', BRAND_GIF], ['foot-cine', BRAND_CINE], ['foot-ui', BRAND_UI], ['foot-icons', BRAND_ICONS], ['foot-art', BRAND_ART]]) {
  const canvas = el('canvas', { className: 'foot-logo pix', hidden: true });
  $(id).append(canvas);
  const peek = (on) => () => { canvas.hidden = !on; $(id).classList.toggle('peek', on); footPeek = on ? [b, canvas] : footPeek && footPeek[1] === canvas ? null : footPeek; brandShown = -1; };
  $(id).addEventListener('pointerenter', peek(true)); $(id).addEventListener('focus', peek(true));
  for (const ev of ['pointerleave', 'blur']) $(id).addEventListener(ev, peek(false));
}

// ---- Every gallery has the same bar: a search box, Refresh, and a button that shows its filters ----
// The filter rows move into a box the faders button shows and hides (each tool remembers its
// choice). Search hides the cards whose name does not hold the words; Refresh reshuffles the wall.
function galleryBar({ grid, cards, key, ids, host, refresh = true }) {
  const g = $(grid), icon = (name, label) => { const b = el('button', { type: 'button', className: 'btn', title: label }, el('i', { className: `ph ph-${name}` })); b.setAttribute('aria-label', label); return b; };
  const find = el('input', { type: 'text', className: 'plain', spellcheck: false, autocomplete: 'off' }), go = icon('magnifying-glass', 'Search');
  find.setAttribute('aria-label', 'Search');
  const bar = [el('div', { className: 'gal-find' }, find, go)];
  const name = (c) => (c.querySelector('.cap .pxl[aria-label]') || c.querySelector('.pxl[aria-label]'))?.getAttribute('aria-label') || c.textContent;
  const apply = () => { const q = find.value.trim().toLowerCase(); for (const c of g.querySelectorAll(cards)) c.classList.toggle('miss', !!q && !name(c).toLowerCase().includes(q)); };
  // The list under the box: searches worth trying while it is empty (the words most card names
  // share), then the names that match as you type. Arrow keys and Enter work; Escape closes it.
  const drop = el('div', { className: 'gal-drop', hidden: true }), SKIP = new Set(['with', 'from', 'that', 'this', 'your', 'and', 'the']);
  bar[0].append(drop);
  let at = -1;
  const names = () => [...new Set([...g.querySelectorAll(cards)].map((c) => name(c).trim()).filter(Boolean))];
  const ideas = () => { const n = new Map(); for (const nm of names()) for (const w of new Set(nm.toLowerCase().split(/[^a-z]+/))) if (w.length > 3 && !SKIP.has(w)) n.set(w, (n.get(w) || 0) + 1); return [...n].filter(([, k]) => k > 1).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([w]) => w); };
  const pick = (text) => { find.value = text; apply(); drop.hidden = true; };
  const list = () => {
    const q = find.value.trim().toLowerCase(), all = names();
    const rows = q ? [...all.filter((n) => n.toLowerCase().startsWith(q)), ...all.filter((n) => !n.toLowerCase().startsWith(q) && n.toLowerCase().includes(q))].slice(0, 7) : ideas();
    at = -1;
    drop.replaceChildren(...rows.map((text) => { const b = el('button', { type: 'button', textContent: text }); b.onmousedown = (e) => { e.preventDefault(); pick(text); }; return b; }));
    drop.hidden = !rows.length || (rows.length === 1 && rows[0].toLowerCase() === q);
  };
  find.oninput = () => { apply(); list(); }; find.onfocus = list; find.onblur = () => { drop.hidden = true; };
  find.onkeydown = (e) => {
    const rows = [...drop.children];
    if (e.key === 'Escape') { drop.hidden = true; return; }
    if (drop.hidden || !rows.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; rows.forEach((b, i) => b.setAttribute('aria-selected', String(i === at))); }
    if (e.key === 'Enter' && at >= 0) { e.preventDefault(); rows[at].onmousedown(e); }
  };
  go.onclick = () => { apply(); find.focus(); };
  new MutationObserver(() => { if (find.value.trim()) apply(); }).observe(g, { childList: true });
  if (refresh) {
    const again = icon('arrows-clockwise', 'Refresh');
    again.onclick = () => { const list = [...g.querySelectorAll(cards)]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } for (const c of list) c.parentElement.append(c); };
    bar.push(again);
  }
  let box = null;
  if (ids) {
    box = el('div', { className: 'fold', hidden: true });
    const btn = icon('faders', 'Filters'); btn.classList.add('fold-btn');
    $(ids[0]).before(box);
    for (const id of ids) box.append($(id));
    const show = (on) => { box.hidden = !on; btn.setAttribute('aria-expanded', String(on)); localStorage.setItem(key, on ? '1' : '0'); };
    show(localStorage.getItem(key) === '1');
    btn.onclick = () => show(box.hidden);
    bar.push(btn);
  }
  if (host) host.prepend(...bar); else (box || g).before(el('div', { className: 'fold-head' }, ...bar));
}
$('gallery-tools').after($('filters'));
galleryBar({ grid: 'gallery', cards: '.gcard', key: 'pixel-type-filters-type', ids: ['filters', 'sub-scenes', 'sub-colours'], host: document.querySelector('#gallery-tools .tools'), refresh: false });
$('gallery-tools').prepend(document.querySelector('#gallery-tools .gal-find'));   // Pixel Type's search sits on the left, as in the other tools
galleryBar({ grid: 'art-grid', cards: '.gcard', key: 'pixel-type-filters-art', ids: ['art-filters'] });
galleryBar({ grid: 'icon-pack', cards: '.gcard', key: 'pixel-type-filters-icons', ids: ['icon-filters', 'icon-topics'] });
galleryBar({ grid: 'ui-pins', cards: '.ui-pin', key: 'pixel-type-filters-ui', ids: ['ui-filters'] });
galleryBar({ grid: 'cine-wall', cards: '.gcard' });
$('cine-wall').previousElementSibling.after($('cine-filters'));
