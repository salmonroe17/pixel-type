// Web copy only (scripts/build-web.js): there is no local server, so this answers the app's
// "/api/" requests in the browser. Presets live in this browser; clips go to the visitor's downloads.
import { normalize, visibleLayers, LAYERS } from '/src/engine.js';
import { slugOf } from '/src/export-args.js';
import { spotsText } from '/src/art-export.js';

const KEY = 'pixel-type-presets';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => localStorage.setItem(KEY, JSON.stringify(list.sort((a, b) => a.id.localeCompare(b.id))));

let worker;
const render = (spec, format, only, ui, set) => new Promise((resolve, reject) => {
  worker ??= new Worker(new URL('/app/web-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data.files));
  worker.onerror = () => { worker = null; reject(new Error('the exporter could not start')); };
  worker.postMessage({ spec, format, only, ui, set });
});

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = (d) => { let c = -1; for (const b of d) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
// A plain zip with nothing squeezed: clips and PNGs are already compressed.
function zip(files) {
  const parts = [], index = [];
  let at = 0;
  for (const { name, data } of files) {
    const title = new TextEncoder().encode(name), crc = crc32(data);
    const head = (sig, extra) => {
      const b = new DataView(new ArrayBuffer(extra ? 46 : 30));
      const o = extra ? 2 : 0;
      b.setUint32(0, sig, true); if (extra) b.setUint16(4, 20, true);
      b.setUint16(4 + o, 20, true); b.setUint16(6 + o, 0x800, true); b.setUint16(12 + o, 0x21, true);
      b.setUint32(14 + o, crc, true); b.setUint32(18 + o, data.length, true); b.setUint32(22 + o, data.length, true);
      b.setUint16(26 + o, title.length, true);
      if (extra) b.setUint32(42, at, true);
      return new Uint8Array(b.buffer);
    };
    index.push(head(0x02014b50, true), title);
    parts.push(head(0x04034b50), title, data);
    at += 30 + title.length + data.length;
  }
  const size = index.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...index, end.buffer], { type: 'application/zip' });
}

const TYPES = { mov: 'video/quicktime', mp4: 'video/mp4', gif: 'image/gif', still: 'image/png' };
function download(name, blob) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return name;
}

async function answer(url, method, body) {
  if (url.pathname === '/api/export' && body.set) {
    // The part behind the person, the part in front, and where the person goes, zipped together.
    const name = `${slugOf(body.set.name || body.set.set)}-set`, all = [];
    for (const [i, part] of ['background', 'foreground'].entries()) {
      const files = await render(null, body.format, undefined, undefined, { ...body.set, part, green: body.format === 'mp4' && part === 'foreground' });
      for (const f of files) all.push({ data: f.data, name: body.format === 'png' ? `${name}/${i + 1}-${part}/${f.name}` : `${name}/${i + 1}-${part}.${body.format === 'still' ? 'png' : body.format}` });
    }
    all.push({ data: new TextEncoder().encode(spotsText(body.set)), name: `${name}/spots.json` });
    return { file: `your downloads as ${download(`${name}.zip`, zip(all))}` };
  }
  if (url.pathname === '/api/export' && body.ui) {
    const name = slugOf(`${body.ui.name}-${body.ui.look?.theme || 'pixel-ui'}`) || 'pixel-ui';
    const files = await render(null, body.format, undefined, body.ui);
    const saved = body.format === 'png'
      ? download(`${name}.zip`, zip(files.map((f) => ({ ...f, name: `${name}/${f.name}` }))))
      : download(`${name}.${body.format === 'still' ? 'png' : body.format}`, new Blob([files[0].data], { type: TYPES[body.format] }));
    return { file: `your downloads as ${saved}` };
  }
  if (url.pathname === '/api/export') {
    const name = slugOf(`${body.spec.text}-${body.spec.font}`) || 'clip';
    if (body.layers) {
      // One file (or folder of frames) per layer, zipped together.
      const layers = visibleLayers(body.spec), all = [];
      for (const [i, layer] of LAYERS.entries()) {
        if (!layers.includes(layer.id)) continue;
        const part = `${i + 1}-${layer.id}`;
        for (const f of await render(body.spec, body.format, layer.id)) all.push({ data: f.data, name: body.format === 'png' ? `${name}-layers/${part}/${f.name}` : `${name}-layers/${part}.${body.format}` });
      }
      return { layers, file: `your downloads as ${download(`${name}-layers.zip`, zip(all))}` };
    }
    const files = await render(body.spec, body.format);
    const saved = body.format === 'png'
      ? download(`${name}.zip`, zip(files.map((f) => ({ ...f, name: `${name}/${f.name}` }))))
      : download(`${name}.${body.format === 'still' ? 'png' : body.format}`, new Blob([files[0].data], { type: TYPES[body.format] }));
    return { file: `your downloads as ${saved}` };
  }
  if (url.pathname === '/api/presets') {
    if (method === 'GET') return read();
    if (method === 'DELETE') { write(read().filter((p) => p.id !== url.searchParams.get('id'))); return { ok: true }; }
    const id = slugOf(body.name);
    if (!id) throw new Error('Give the preset a name with letters or numbers.');
    const preset = { id, name: String(body.name).trim().slice(0, 48), spec: normalize(body.spec) };
    write([...read().filter((p) => p.id !== id), preset]);
    return preset;
  }
  if (url.pathname === '/api/export-all') {
    const all = [], presets = read();
    for (const p of presets) {
      for (const f of await render(p.spec, body.format)) all.push({ data: f.data, name: body.format === 'png' ? `${p.id}/${f.name}` : `${p.id}.${body.format}` });
    }
    return { count: presets.length, folder: `your downloads as ${download('pixel-type.zip', zip(all))}` };
  }
  throw new Error('Not found');
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, options = {}) => {
  if (typeof input !== 'string' || !input.startsWith('/api/')) return realFetch(input, options);
  try {
    return Response.json(await answer(new URL(input, location.origin), options.method || 'GET', options.body ? JSON.parse(options.body) : null));
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
};
