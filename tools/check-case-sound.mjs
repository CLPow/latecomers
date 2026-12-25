import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const used = new Map();
const bad = [];
for (const f of readdirSync(join(HERE, 'cases')).filter((x) => x.endsWith('.sound.json'))) {
  const id = f.replace('.sound.json', '');
  const say = (m) => bad.push(`${id}: ${m}`);
  const src = JSON.parse(readFileSync(join(HERE, 'cases', f), 'utf8'));
  const s = (await import(pathToFileURL(join(HERE, 'cases', `${id}.mjs`)).href)).default;
  const dir = join(HERE, '..', 'velvet-case', 'cases', id);
  const out = JSON.parse(readFileSync(join(dir, 'sound.json'), 'utf8'));
  const file = (p, min = 1500) => { if (!existsSync(join(dir, p))) say(`missing ${p}`); else if (statSync(join(dir, p)).size < min) say(`empty ${p}`); };
  for (const [k, v] of Object.entries(src.sources)) { if (used.has(v) && used.get(v) !== id) say(`${k} (${v}) is also in ${used.get(v)}`); used.set(v, id); }
  for (const k of Object.keys(out.cues)) file(`s/${k}.mp3`);
  for (const [k, c] of Object.entries(out.cues)) for (const q of [...(c.stops || []), ...Object.keys(c.with || {})]) if (!out.cues[q]) say(`${k} points at ${q}`);
  for (const p of s.places.map((x) => x.id)) if (!out.places[p]) say(`no background for ${p}`);
  for (const [p, v] of Object.entries(out.places)) { file(`s/${v.bed}.mp3`, 60000); if (!out.loops[v.bed]) say(`${v.bed} has no loop length`); for (const q of v.spots || []) file(`s/${q}.mp3`); }
  for (const m of s.schema === 2 ? ['act1', 'act2', 'act3', 'vote', 'reveal'] : ['act1', 'act2', 'vote', 'reveal']) file(`m/${m}.mp3`, 60000);
  const ids = [...s.scenes.flatMap((x) => x.beats.flat().map((l) => l.id)), ...Object.entries(s.witness).flatMap(([r, q]) => q.map((_, i) => `W-${r}-${i + 1}`)), ...s.solution.replay.map((_, i) => `R-${i + 1}`), ...(s.breaks || []).flatMap((b) => b.lines.map((l) => l.id)), ...(s.proofs || []).map((p) => `Q-${p.id}`)];
  for (const k of s.locks || []) if (!out.cues[k.cue]) say(`lock ${k.id} has no sound`);
  for (const l of [...s.scenes.flatMap((x) => x.beats.flat()), ...(s.breaks || []).flatMap((b) => b.lines)]) if (l.on && !out.cues[l.on]) say(`line ${l.id} asks for ${l.on}`);
  for (const l of ['en', 'zh']) if (!existsSync(join(dir, l))) say(`no ${l} voices`); else for (const i of ids) file(`${l}/${i}.mp3`, 2000);
  for (const c of s.cards) if (!out.cues[c.cue]) say(`clue ${c.id} has no sound`);
  for (const r of s.solution.replay) if (!r.cue) say(`replay ${r.at} has no sound`);
  const size = (d) => !existsSync(join(dir, d)) ? 0 : readdirSync(join(dir, d)).reduce((n, x) => n + statSync(join(dir, d, x)).size, 0);
  console.log(id, `${Object.keys(out.cues).length} cues, ${ids.length} lines x2, one language ${((size('s') + size('m') + size('en') + size('art')) / 1e6).toFixed(1)} MB`);
}
console.log(bad.length ? `${bad.length} PROBLEMS\n  ${bad.slice(0, 30).join('\n  ')}` : 'sound gate passed');
process.exit(bad.length ? 1 : 0);
