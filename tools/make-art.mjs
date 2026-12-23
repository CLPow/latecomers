// Usage: THREE_DIR=<three package> PLAYWRIGHT=<playwright package> node tools/make-art.mjs [game ...]
import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const run = promisify(execFile);
const { chromium } = await import(pathToFileURL(join(process.env.PLAYWRIGHT, 'index.mjs')).href);
const GAMES = ['hub', 'one-left', 'deal-rush', 'landlords', 'tunnel-traitors', 'meowltdown', 'mean-meme-card-club', 'hi-fan-tian', 'mahjong'];
const want = process.argv.slice(2).length ? process.argv.slice(2) : GAMES;
const TYPES = { '.js': 'text/javascript', '.html': 'text/html' };
const server = createServer(async (q, s) => {
  const p = q.url.split('?')[0];
  try {
    const body = await readFile(p.startsWith('/three/') ? join(process.env.THREE_DIR, p.slice(7)) : new URL('./art/scene.html', import.meta.url));
    s.writeHead(200, { 'content-type': TYPES[extname(p)] || 'text/html' });
    s.end(body);
  } catch { s.writeHead(404); s.end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const SHOTS = [['hero', 1400, 1400, 700], ['wide', 2400, 1350, 1920], ['tall', 1500, 2700, 1080], ...[0, 1, 2, 3, 4].map((i) => [`prop${i}`, 480, 480, 240]), ['icon', 1024, 1024, 0], ['mask', 1024, 1024, 0]];
const ICONS = { icon: [['favicon-64', 64], ['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180], ['logo', 512]], mask: [['icon-maskable-512', 512]] };
const jobs = want.flatMap((g) => SHOTS.map((s) => [g, ...s]));
async function worker() {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error', e.message));
  for (let j; (j = jobs.shift());) {
    const [g, k, w, h, out] = j;
    const dir = g === 'hub' ? 'hub/art' : `${g}/art`;
    await mkdir(dir, { recursive: true });
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${base}?g=${g}&k=${k}`);
    await page.waitForFunction(() => document.title === 'ok', null, { timeout: 40000 });
    const png = join(dir, `${k}.png`);
    await page.screenshot({ path: png, omitBackground: !ICONS[k] });
    if (ICONS[k]) {
      const to = g === 'hub' ? 'hub' : `${g}/icons`;
      for (const [name, size] of ICONS[k]) await run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `scale=${size}:${size}:flags=lanczos`, join(to, `${name}.png`)]);
      await rm(png);
      continue;
    }
    await run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `scale=${out}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', k === 'wide' || k === 'tall' ? '80' : '86', '-compression_level', '6', join(dir, `${k}.webp`)]);
    await rm(png);
  }
}
await Promise.all([1, 2, 3].map(worker));
await browser.close();
server.close();
