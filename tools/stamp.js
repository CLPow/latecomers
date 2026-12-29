import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';

import { GAME_IDS as GAMES } from '../shared/games.js';
import { checkGames } from './check-games.js';

checkGames();
const v = Date.now().toString(36);
const shared = readdirSync('shared').filter((f) => f.endsWith('.js'));
const party = readdirSync('shared/party').filter((f) => f.endsWith('.js')).map((f) => `party/${f}`);

const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]/g;

function graph(pageDir, entry) {
  const seen = new Set();
  const walk = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    let src;
    try { src = readFileSync(join(pageDir, rel), 'utf8'); } catch { return; }
    for (const m of src.matchAll(IMPORT_RE)) {
      const spec = m[1] || m[2];
      if (!spec.startsWith('.')) continue;
      walk(posix.normalize(posix.join(posix.dirname(rel), spec)));
    }
  };
  walk(entry);
  return [...seen];
}

function stampPage(file, mods, entry) {
  let html = readFileSync(file, 'utf8');
  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  html = html.replace(/[ \t]*<script type="importmap">[\s\S]*?<\/script>\r?\n/g, '');
  html = html.replace(/[ \t]*<link rel="modulepreload"[^>]*>\r?\n/g, '');
  html = html.replace(/href="([^"]*\.css)(\?v=\w+)?"/g, (m, href) => (href.startsWith('http') ? m : `href="${href}?v=${v}"`));
  const re = new RegExp(`<script type="module" src="${entry.replace(/[.]/g, '\\.')}(\\?v=\\w+)?"></script>`);
  if (!re.test(html)) throw new Error(`${file}: entry ${entry} not found`);
  html = html.replace(re, `<script type="module" src="${entry}?v=${v}"></script>`);
  const pre = graph(dirname(file), entry).map((f) => `  <link rel="modulepreload" href="${f}?v=${v}">`).join(nl);
  html = html.replace(/\r?\n<\/head>/, `${nl}  <script type="importmap">${JSON.stringify({ imports: mods })}</script>${nl}${pre}${nl}</head>`);
  writeFileSync(file, html);
}

for (const g of GAMES) {
  const own = readdirSync(join(g, 'js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.replaceAll('\\', '/'));
  const map = Object.fromEntries([
    ...own.map((f) => [`./js/${f}`, `./js/${f}?v=${v}`]),
    ...[...shared, ...(graph(g, 'js/main.js').some((f) => f.includes('shared/party/')) ? party : [])].map((f) => [`../shared/${f}`, `../shared/${f}?v=${v}`]),
  ]);
  stampPage(join(g, 'index.html'), map, 'js/main.js');
  const swp = join(g, 'sw.js');
  writeFileSync(swp, readFileSync(swp, 'utf8').replace(/const VERSION = '[^']*';/, `const VERSION = '${v}';`));
}
stampPage('stats.html', Object.fromEntries(shared.map((f) => [`./shared/${f}`, `./shared/${f}?v=${v}`])), 'stats.js');
writeFileSync('sw.js', readFileSync('sw.js', 'utf8').replace(/const VERSION = '[^']*';/, `const VERSION = '${v}';`));
stampPage('index.html', Object.fromEntries(shared.map((f) => [`./shared/${f}`, `./shared/${f}?v=${v}`])), 'hub.js');
console.log('stamped', v);
