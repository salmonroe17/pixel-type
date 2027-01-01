// Local server: serves the app and runs exports. Only reachable from this Mac.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportClip, exportLayers, exportUi, exportSet } from './src/export-node.js';
import { listPresets, savePreset, deletePreset, exportAll } from './src/presets-node.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5211;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.mov': 'video/quicktime', '.mp4': 'video/mp4' };
const MOUNTS = [
  ['/app/', 'app'],
  ['/src/', 'src'],
  ['/exports/', 'exports'],
  ['/vendor/phosphor/', 'node_modules/@phosphor-icons/web/src/regular'],
  ['/vendor/phosphor-fill/', 'node_modules/@phosphor-icons/web/src/fill'],
];

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'POST' && url.pathname === '/api/export') {
      let body = '';
      for await (const chunk of req) body += chunk;
      const { spec, format, layers, ui, set } = JSON.parse(body);
      if (set) {
        const r = await exportSet(set, format, path.join(ROOT, 'exports'));
        res.writeHead(200, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ file: path.relative(ROOT, r.folder) }));
      }
      if (ui) {
        // Rendered before the answer starts, so a bad request still comes back as an error.
        const r = await exportUi(ui, format, path.join(ROOT, 'exports'));
        res.writeHead(200, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ ...r, file: path.relative(ROOT, r.file) }));
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      if (layers) {
        const r = await exportLayers(spec, format, path.join(ROOT, 'exports'));
        return res.end(JSON.stringify({ file: path.relative(ROOT, r.folder), layers: r.layers }));
      }
      const r = await exportClip(spec, format, path.join(ROOT, 'exports'));
      return res.end(JSON.stringify({ ...r, file: path.relative(ROOT, r.file) }));
    }
    const json = (data) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
    const body = async () => { let b = ''; for await (const chunk of req) b += chunk; return JSON.parse(b || '{}'); };
    if (url.pathname === '/api/presets') {
      if (req.method === 'GET') return json(listPresets());
      if (req.method === 'POST') { const { name, spec } = await body(); return json(savePreset(name, spec)); }
      if (req.method === 'DELETE') { deletePreset(url.searchParams.get('id')); return json({ ok: true }); }
    }
    if (req.method === 'POST' && url.pathname === '/api/export-all') {
      const r = await exportAll((await body()).format);
      return json({ folder: path.relative(ROOT, r.folder), count: r.files.length });
    }
    let file = null;
    if (url.pathname === '/') file = path.join(ROOT, 'app/index.html');
    for (const [prefix, dir] of MOUNTS) {
      if (!url.pathname.startsWith(prefix)) continue;
      const base = path.join(ROOT, dir);
      const candidate = path.join(base, decodeURIComponent(url.pathname.slice(prefix.length)));
      if (candidate.startsWith(base + path.sep)) file = candidate;
    }
    if (!file) throw Object.assign(new Error('Not found'), { code: 'ENOENT' });
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  } catch (e) {
    const missing = e.code === 'ENOENT' || e.code === 'EISDIR';
    res.writeHead(missing ? 404 : 500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: missing ? 'Not found' : e.message }));
  }
});

server.listen(PORT, '127.0.0.1', () => console.log(`Pixel Type: http://localhost:${PORT}`));
