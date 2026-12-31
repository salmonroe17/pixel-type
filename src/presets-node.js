// Presets are saved looks, one JSON file each in presets/, so the app and the
// command line share them.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize } from './engine.js';
import { exportClip } from './export-node.js';
import { LOOKS } from './looks.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'presets');
const slug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

export function listPresets() {
  if (!existsSync(DIR)) return [];
  return readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
    .map((f) => JSON.parse(readFileSync(path.join(DIR, f), 'utf8')));
}

export function getPreset(name) {
  const file = path.join(DIR, `${slug(name)}.json`);
  if (!existsSync(file)) {
    // Fall back to the built-in recommended looks.
    const look = LOOKS.find((l) => slug(l.name) === slug(name));
    if (!look) throw new Error(`No preset or recommended look called "${name}".`);
    return { id: slug(look.name), name: look.name, spec: normalize(look) };
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

// Saving under a name that exists replaces that preset.
export function savePreset(name, spec) {
  const id = slug(name);
  if (!id) throw new Error('Give the preset a name with letters or numbers.');
  mkdirSync(DIR, { recursive: true });
  const preset = { id, name: String(name).trim().slice(0, 48), spec: normalize(spec) };
  writeFileSync(path.join(DIR, `${id}.json`), JSON.stringify(preset, null, 2) + '\n');
  return preset;
}

export function deletePreset(id) {
  if (slug(id)) rmSync(path.join(DIR, `${slug(id)}.json`), { force: true });
}

// Exports every preset, one after another, into one dated folder.
export async function exportAll(format = 'mov') {
  const presets = listPresets();
  if (!presets.length) throw new Error('There are no presets to export.');
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const outDir = path.join(ROOT, 'exports', `all-${stamp}`);
  const files = [];
  for (const p of presets) files.push((await exportClip(p.spec, format, outDir, p.id)).file);
  return { folder: outDir, files };
}
