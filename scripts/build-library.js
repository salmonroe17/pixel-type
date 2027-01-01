// Writes the library's list and a folder ready to publish as a Claude artifact: npm run library
//   src/catalog.json   every illustration, set and piece (committed; one entry a line)
//   dist-library/      artifact/index.html, src/library.js, the files it needs, and the list
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog } from '../src/library.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'dist-library');
export const catalogText = () => `[\n${catalog().map((c) => JSON.stringify(c)).join(',\n')}\n]\n`;

// The files an entry pulls in, followed through its imports.
function needed(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const m of readFileSync(file, 'utf8').matchAll(/^import .*? from '(\.[^']+)'/gm)) needed(path.join(path.dirname(file), m[1]), seen);
  return seen;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(path.join(root, 'src/catalog.json'), catalogText());
  rmSync(out, { recursive: true, force: true });
  const files = [...needed(path.join(root, 'src/library.js')), ...needed(path.join(root, 'src/fonts/gummy.js')), path.join(root, 'src/catalog.json')];
  for (const f of files) { const to = path.join(out, path.relative(root, f)); mkdirSync(path.dirname(to), { recursive: true }); copyFileSync(f, to); }
  copyFileSync(path.join(root, 'artifact/index.html'), path.join(out, 'index.html'));
  console.log(`${catalog().length} entries, ${files.length + 1} files in ${out}`);
}
