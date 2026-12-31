// Usage: MODULES=<node_modules with three@0.170, three-gpu-pathtracer@0.0.23, three-mesh-bvh@0.7.8, playwright> node tools/make-art.mjs [game[:shot] ...]
import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const run = promisify(execFile);
const { chromium } = await import(pathToFileURL(join(process.env.MODULES, 'playwright', 'index.mjs')).href);
const GAMES = ['hub', 'made-up-facts', 'draw-and-pass', 'crazy-court', 'noise-mimic', 'look-busy', 'lift-panic', 'one-more-step', 'who-buys-tea', 'snap-bell', 'undercover', 'draw-and-guess', 'number-bomb', 'truth-or-dare', 'mind-meld', 'werewolf', 'one-left', 'fine-tuning', 'know-it-all', 'big-two', 'loaded-favours', 'lanterns-out', 'black-ledger', 'red-eye', 'cellar-list', 'wild-heart', 'velvet-case', 'deal-rush', 'landlords', 'tunnel-traitors', 'meowltdown', 'mean-meme-card-club', 'mahjong'];
const SPP = Number(process.env.SPP) || 320;
const SHOTS = [['hero', 900, 900, 700], ['wide', 1920, 1080, 1920], ['tall', 1080, 1944, 1080], ['icon', 768, 768, 0], ['mask', 768, 768, 0]];
const NIGHT = [['night-wide', 1920, 1080, 1920], ['night-tall', 1080, 1944, 1080]];
const TEX = ['felt', 'wood', 'rosewood', 'marble', 'steel', 'rock'].map((k) => [`tex-${k}`, k === 'felt' ? 200 : 512, k === 'felt' ? 200 : 512, k === 'felt' ? 200 : 512]);
const ICONS = { icon: [['favicon-64', 64], ['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180], ['logo', 512]], mask: [['icon-maskable-512', 512]] };
const all = [...GAMES.flatMap((g) => SHOTS.map((s) => [g, ...s])), ...NIGHT.map((s) => ['werewolf', ...s]), ...TEX.map((s) => ['tex', ...s])];
const want = process.argv.slice(2);
const jobs = want.length ? all.filter(([g, k]) => want.includes(g) || want.includes(`${g}:${k}`)) : all;
const TYPES = { '.js': 'text/javascript', '.html': 'text/html' };
const server = createServer(async (q, s) => {
  const p = q.url.split('?')[0];
  try {
    const body = await readFile(p.startsWith('/n/') ? join(process.env.MODULES, p.slice(3)) : new URL('./art/scene.html', import.meta.url));
    s.writeHead(200, { 'content-type': TYPES[extname(p)] || 'text/html' });
    s.end(body);
  } catch { s.writeHead(404); s.end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { if (!/texture|painted/.test(e.message)) console.log('page error', e.message); });
for (const [g, k, w, h, out] of jobs) {
  const t0 = Date.now();
  const dir = g === 'tex' ? 'shared/tex' : `${g}/art`;
  await mkdir(dir, { recursive: true });
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${base}?g=${g}&k=${k}&n=${ICONS[k] ? Math.min(SPP, 260) : SPP}`);
  await page.waitForFunction(() => document.title === 'ok', null, { timeout: 180000 });
  const png = join(dir, `${k}.png`);
  await page.screenshot({ path: png, omitBackground: k === 'tex-felt' });
  if (ICONS[k]) {
    for (const [name, size] of ICONS[k]) await run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `scale=${size}:${size}:flags=lanczos`, join(g === 'hub' ? 'hub' : `${g}/icons`, `${name}.png`)]);
  } else {
    const name = g === 'tex' ? k.slice(4) : k;
    const clean = g === 'tex' || k.startsWith('night') ? '' : 'hqdn3d=2:1.5:0:0,';
    await run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', `${clean}scale=${out}:-1:flags=lanczos`, '-c:v', 'libwebp', '-quality', k === 'tex-felt' ? '40' : g === 'tex' ? '70' : '82', '-compression_level', '6', join(dir, `${name}.webp`)]);
  }
  await rm(png);
  console.log(g, k, `${Date.now() - t0}ms`);
}
await browser.close();
server.close();
