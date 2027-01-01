// Takes the README's pictures with Google Chrome, which must be installed.
// The app must be running (npm start) for the screenshots.
//   node scripts/shots.js            every picture
//   node scripts/shots.js comic      only the ones whose name contains "comic"
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'docs/images');
const APP = 'http://localhost:5211/';
// name, address, width, height, seconds to wait, optional script to run in the page first
const SHOTS = [
  ['gallery', `${APP}?view=gallery`, 1440, 1500, 2.6],
  ['editor', `${APP}?look=Space%20cadet`, 1440, 900, 2.4],
  ['icons', `${APP}?view=icons`, 1440, 900, 1.5],
  ['your-text', `${APP}?view=gallery`, 1440, 1100, 2.6,
    `document.querySelector('#mytext-toggle').click(); document.querySelector('#mytext').value = 'Side quest'; document.querySelector('#mytext-save').click(); scrollTo(0, 700); document.querySelector('.gallery-view, main, body').scrollTop = 0;`],
  ['play', `${APP}?look=Game%20over`, 1440, 900, 2.2,
    `document.querySelector('[data-tab=play]').click(); document.querySelector('#play-modes button[value=explode]').click();
     setTimeout(() => { const s = document.querySelector('#stage'), r = document.querySelector('#play-canvas').getBoundingClientRect(), o = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true };
       s.dispatchEvent(new PointerEvent('pointermove', o)); s.dispatchEvent(new PointerEvent('pointerdown', o)); }, 2050);`],
  ['comic', pathToFileURL(path.join(out, 'comic.svg')).href, 1536, 972, 0.8],
];

const only = process.argv[2];
const port = 9333;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'pixel-type-shots-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

try {
  let page;
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(0.25);
    page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
  }
  if (!page) throw new Error('Chrome did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d.result); waiting.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });

  for (const [name, url, width, height, wait, script] of SHOTS) {
    if (only && !name.includes(only)) continue;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url });
    await sleep(script ? 1 : wait);
    if (script) { await send('Runtime.evaluate', { expression: script }); await sleep(wait); }
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
    console.log(`${name}.png`);
  }
  ws.close();
} finally {
  chrome.kill();
}
