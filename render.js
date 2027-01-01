#!/usr/bin/env node
// Render a clip without opening the app.
//   node render.js '{"text":"HELLO","font":"quill"}' mov
//   node render.js clip.json mp4 my-title
//   node render.js --preset my-look mov "New words"
//   node render.js --all mov
//   node render.js --look "Tower defence" gif "My words"
//   node render.js --random 7 still "My words"
//   node render.js --options
// Add --out <folder> to any of them to choose where the file goes, and --layers to save
// the background, illustrations and text as separate files.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportClip as exportWhole, exportLayers, exportSet } from './src/export-node.js';
import { SETS } from './src/art-parts.js';

import { getPreset, listPresets, exportAll } from './src/presets-node.js';
import { normalize, clipInfo, textSize, FONTS, DEFAULTS, FONT_LIST, TREATMENT_LIST, PALETTE_LIST, IN_LIST, LOOP_LIST, SKY_LIST, SCENE_INS, SCENERY_LIST, FX_LIST, BACKDROP_LIST, ICON_LIST, PICTURE_LIST, DIRS } from './src/engine.js';
import { LOOKS, mixLook, seeded } from './src/looks.js';

const args = process.argv.slice(2);
let outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'exports');
const at = args.indexOf('--out');
if (at >= 0) outDir = path.resolve(args.splice(at, 2)[1]);
// --layers saves the background, illustrations and text as separate files in one folder.
const layered = args.includes('--layers');
if (layered) args.splice(args.indexOf('--layers'), 1);
const exportClip = async (spec, format, dir, name) => {
  if (!layered) return exportWhole(spec, format, dir, name);
  const r = await exportLayers(spec, format, dir, name);
  return { ...r, file: `${r.folder}  [${r.layers.join(', ')}]` };
};
// A look's own small lines belong to its own words, so new words drop them.
const clean = (t) => String(t).replace(/\\n|\n/g, ' ');
const reword = (spec, text) => (text ? { ...spec, text: text.replace(/\\n/g, '\n'), kicker: '', sub: '' } : spec);
// A look carries no size of its own, so size its words to the frame the way the app does.
function fit(look) {
  const s = normalize(look);
  if (look.scale == null) s.scale = Math.max(1, Math.min(8, Math.round((30 * 6) / ((FONTS[s.font] || FONT_LIST[0]).height * s.pixel))));
  const room = clipInfo(s);
  const fits = () => { const t = textSize({ ...s, kicker: '', sub: '' }); return t.w * s.scale <= room.W - 12 && t.h * s.scale <= room.H * 0.8; };
  while (s.scale > 1 && !fits()) s.scale--;
  // Small lines need the title at size 2 or more to come out smaller than it, so use finer pixels.
  if ((s.kicker || s.sub) && s.scale === 1 && s.pixel > 3) { s.pixel = 3; s.scale = 2; }
  return s;
}
const report = (r) => console.log(`${r.file}  (${r.frames} frames, ${r.seconds.toFixed(1)}s)`);
const stamp = () => new Date().toISOString().replace(/[-:T]/g, '').slice(4, 14);

if (args[0] === '--list') {
  for (const p of listPresets()) console.log(`${p.id}  "${p.spec.text.replace(/\n/g, ' / ')}"  ${p.spec.font}, ${p.spec.treatment}, ${p.spec.palette}`);
} else if (args[0] === '--set') {
  // A green-screen set as two clips: what goes behind you and what goes in front.
  const want = String(args[1] || '').toLowerCase(), set = SETS.find((s) => s.id === want || s.id === `st-${want}` || s.name.toLowerCase() === want);
  if (!set) { console.error(`No set called "${args[1] || ''}". The sets are:\n${SETS.map((s) => `  ${s.id.slice(3)}  (${s.name})`).join('\n')}`); process.exit(1); }
  const r = await exportSet({ set: set.id, scale: 8 }, args[2] || 'mov', outDir);
  console.log(`${r.folder}\n${r.files.map((f) => `  ${path.basename(f)}`).join('\n')}\n  spots.json  (${r.frames} frames, ${r.seconds.toFixed(1)}s)`);
} else if (args[0] === '--options') {
  const ids = (list) => list.map((x) => x.id).join(' ');
  console.log(`FONTS (id: best in / best loop animations)
${FONT_LIST.map((f) => `  ${f.id}: ${f.fits ? `${f.fits.in.join(' ')} / ${f.fits.loop.join(' ')}` : ''}`).join('\n')}
TREATMENTS  ${ids(TREATMENT_LIST)}
PALETTES  ${ids(PALETTE_LIST)}
ANIM IN AND OUT  ${ids(IN_LIST)}
ANIM LOOP  ${ids(LOOP_LIST)}
SKIES  ${ids(SKY_LIST)}
SCENERY ENTRANCE (sceneIn)  ${ids(SCENE_INS)}
SCENERY  ${ids(SCENERY_LIST)}
FX (up to 3)  ${ids(FX_LIST)}
BACKDROPS  ${ids(BACKDROP_LIST)}
DIRS  ${Object.keys(DIRS).join(' ')}
VIEWS  flat iso-up iso-down
PICTURES (for icon or decor)  ${ids(PICTURE_LIST)}
ICONS (for icon or decor; add @3sq@ff4d6d style endings for coloured versions)  ${ids(ICON_LIST)}
LOOKS  ${LOOKS.map((l) => l.name).join(' | ')}
DEFAULTS  ${JSON.stringify(DEFAULTS)}`);
} else if (args[0] === '--look') {
  const [, name, format = 'mov', text] = args;
  const look = LOOKS.find((l) => l.name.toLowerCase() === String(name).toLowerCase());
  if (!look) { console.error(`No look called "${name}". Run --options to see them.`); process.exit(1); }
  report(await exportClip(fit(reword(look, text)), format, outDir, `${clean(text || look.name)}-${stamp()}`));
} else if (args[0] === '--random') {
  const [, seed = Date.now() % 100000, format = 'mov', text] = args;
  const look = mixLook(seeded(Number(seed)));
  console.log(`seed ${seed}: ${JSON.stringify({ ...look, name: undefined })}`);
  report(await exportClip(fit(reword(look, text)), format, outDir, `${clean(text || look.text)}-${stamp()}`));
} else if (args[0] === '--all') {
  const r = await exportAll(args[1] || 'mov');
  console.log(`${r.files.length} clips in ${r.folder}`);
} else if (args[0] === '--preset') {
  // An optional last value replaces the preset's text, to reuse a look for new words.
  const [, name, format = 'mov', text] = args;
  const p = getPreset(name);
  const r = await exportClip(text ? { ...p.spec, text } : p.spec, format, outDir, `${text || p.id}-${stamp()}`);
  console.log(`${r.file}  (${r.frames} frames, ${r.seconds.toFixed(1)}s)`);
} else if (args[0]) {
  const [input, format = 'mov', name] = args;
  const spec = JSON.parse(existsSync(input) ? readFileSync(input, 'utf8') : input);
  const r = await exportClip(spec, format, outDir, name && `${name}-${stamp()}`);
  console.log(`${r.file}  (${r.frames} frames, ${r.seconds.toFixed(1)}s)`);
} else {
  console.error(`Usage:
  node render.js <settings.json | JSON text> [mov|mp4|gif|png|still] [name]
  node render.js --look <name> [format] ["New text"]
  node render.js --random [seed] [format] ["New text"]
  node render.js --preset <name> [format] ["New text"]
  node render.js --all [format]
  node render.js --list      saved presets
  node render.js --set <name> [format]   a green-screen set as two clips, behind you and in front
  node render.js --options   every font, style, colour, scene and icon
  Add --out <folder> to choose where the file goes.
  Add --layers to save the background, illustrations and text as separate files.`);
  process.exit(1);
}
