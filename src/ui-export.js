// Turns one Pixel UI piece into the frames of a clip. Shared by the Mac exporter (export-node.js)
// and the web copy (app/web-worker.js); keep it free of browser and Node APIs.
import { UI_PAGES, UI_FPS, renderUi, lookTheme } from './ui.js';
import { slugOf } from './export-args.js';

export const UI_BACKS = [['transparent', 'See-through'], ['theme', 'Theme colour'], ['green', 'Green']];
export const UI_SIZES = [4, 6, 8];

// How many frames until a piece repeats, so the clip loops without a jump. Pieces that never
// repeat (or take longer than 35 seconds to) get one pass of the usual 7 second loop.
function loopLength(raw) {
  const N = 840, hash = new Int32Array(N);
  for (let f = 0; f < N; f++) { const px = raw(f); let h = 0; for (let i = 0; i < px.length; i += 4) h = (Math.imul(h, 31) + px[i] * 65536 + px[i + 1] * 256 + px[i + 2]) | 0; hash[f] = h; }
  for (let p = 12; p <= 420; p++) {
    let same = true;
    for (let f = 0; f + p < N && same; f++) same = hash[f] === hash[f + p];
    if (same) return p * Math.ceil(48 / p);   // a very short loop plays a few times, to make at least 4 seconds
  }
  return 84;
}

// spec: { page, name, look, words, bg, scale, frame }. `look` and `words` are what the detail view edits;
// `bg` is 'transparent', 'theme' or 'green'; `scale` is how many screen pixels each grid pixel becomes;
// `frame` is the one a still shows.
export function uiClip(spec) {
  const item = UI_PAGES.find((p) => p.id === spec.page)?.pieces.find((i) => i.name === spec.name);
  if (!item) throw new Error('No such Pixel UI piece.');
  const th = lookTheme(spec.look || {}), words = spec.words && Object.keys(spec.words).length ? Object.entries(spec.words) : null;
  const scale = Math.max(1, Math.min(12, Math.round(Number(spec.scale)) || 8)), bg = UI_BACKS.some(([id]) => id === spec.bg) ? spec.bg : 'transparent';
  const raw = (f) => renderUi(item, f, th, words);
  const frames = loopLength(raw), [r, g, b] = th.bg;
  // The backdrop is wherever the theme's background colour shows, holes inside a piece included.
  const frame = (f) => {
    const px = raw(f);
    if (bg !== 'theme') for (let o = 0; o < px.length; o += 4) if (px[o] === r && px[o + 1] === g && px[o + 2] === b) { px[o] = 0; px[o + 1] = bg === 'green' ? 255 : 0; px[o + 2] = 0; px[o + 3] = bg === 'green' ? 255 : 0; }
    return px;
  };
  return {
    info: { W: item.w, H: item.h, fps: UI_FPS, width: item.w * scale, height: item.h * scale, frames, duration: frames / UI_FPS },
    frame, still: ((Math.round(Number(spec.frame)) || 0) % frames + frames) % frames, slug: slugOf(`${item.name}-${th.id}`) || 'pixel-ui',
  };
}
