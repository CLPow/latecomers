import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { GAME_IDS } from '../shared/games.js';

const LISTS = ['hub.js', 'README.md', 'shared/lc.css', 'shared/lobby.js', 'tools/sim-all.js', 'tools/make-art.mjs', 'tools/make-icons.py', 'tools/make-music.py'];
const FILES = ['index.html', 'sw.js', 'manifest.webmanifest', 'js/main.js', 'art/hero.webp', 'icons/icon-192.png', 'audio/bed.mp3'];

export function checkGames() {
  const bad = [];
  for (const f of LISTS) { const s = readFileSync(f, 'utf8'); for (const id of GAME_IDS) if (!new RegExp(`['"\`(/]${id}['"\`/)]|\\b${id}:`).test(s)) bad.push(`${f} does not list ${id}`); }
  for (const id of GAME_IDS) for (const f of FILES) if (!existsSync(`${id}/${f}`)) bad.push(`${id}/${f} is missing`);
  for (const d of readdirSync('.', { withFileTypes: true })) if (d.isDirectory() && existsSync(`${d.name}/js/main.js`) && !GAME_IDS.includes(d.name)) bad.push(`${d.name} is not in shared/games.js`);
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
}
