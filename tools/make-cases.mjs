// Usage: OPENCC=<folder with opencc-js installed> node tools/make-cases.mjs
import { mkdirSync, readdirSync, writeFileSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { mark } from '../velvet-case/js/mark.js';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'velvet-case', 'cases');
const FIX = [[/一齣(?!戲)/g, '一出'], [/幹(?=鞋|淨|的|了|燥)/g, '乾'], [/籤(?=成|了|約|字|名)/g, '簽'], [/(道|洞|屋|山|城|鎮|心|手|箱|櫃|袋|房)里/g, '$1裡']];
let conv = null;
const hant = (s) => {
  if (!conv) { const O = createRequire(join(process.env.OPENCC || HERE, 'x.js'))('opencc-js'); const raw = O.Converter({ from: 'cn', to: 'tw' }); conv = (v) => FIX.reduce((q, [a, b]) => q.replace(a, b), raw(v)); }
  return conv(s);
};
const library = [];
for (const f of readdirSync(join(HERE, 'cases')).filter((x) => /^[a-z]{2}-[a-z0-9]+\.mjs$/.test(x)).sort()) {
  const s = (await import(pathToFileURL(join(HERE, 'cases', f)).href)).default;
  const done = (n) => existsSync(join(HERE, '..', 'velvet-case', 'cases', s.id, ...n.split('/')));
  if (!process.argv.includes('--drafts') && !['art/cover.webp', 'sound.json', 'times.json'].every(done)) { console.log(s.id, 'not finished, left out'); continue; }
  const dir = join(OUT, s.id);
  mkdirSync(dir, { recursive: true });
  const tr = (v) => { if (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string') && /\p{Script=Han}/u.test(v[1])) return s.hant ? [...v, hant(v[1])] : v; if (Array.isArray(v)) return v.map(tr); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tr(x)])); return v; };
  const put = (name, v) => writeFileSync(join(dir, name + '.json'), JSON.stringify(tr(v)));
  const times = existsSync(join(dir, 'times.json')) ? JSON.parse(readFileSync(join(dir, 'times.json'), 'utf8')) : {};
  const sound = existsSync(join(dir, 'sound.json')) ? JSON.parse(readFileSync(join(dir, 'sound.json'), 'utf8')) : { cues: {} };
  const lead = (k) => (!k || sound.cues[k]?.after ? 120 : sound.cues[k]?.lead ?? 450);
  const ms = (id, text) => Math.max(...(times[id] || [text[0].length * 68 + 500, [...text[1]].length * 230 + 500]), Math.min(5200, 900 + text[0].length * 48));
  const N = s.acts || 2;
  const v2 = s.schema === 2;
  const line = (l) => ({ id: l.id, by: l.by, text: l.text, ...(l.on ? { on: l.on } : {}), ...(l.far ? { far: l.far } : {}), ...(l.time ? { time: l.time } : {}), ...(l.claim ? { claim: l.claim } : {}) });
  const pub = (x) => ({ id: x.id, title: x.title, place: x.place, tension: x.beats.flatMap((b, i) => b.map(() => x.tension[i])), lines: x.beats.flat().map(line) });
  put('pack', { id: s.id, title: s.title, hook: s.hook, notes: s.notes, setting: s.setting, narrator: { id: s.narrator.id, name: s.narrator.name, role: s.narrator.role }, victim: s.victim, cast: s.cast.map((c) => ({ id: c.id, name: c.name, role: c.role, line: c.line, flex: c.flex })), places: s.places, questions: s.questions.map(({ id, text, options }) => ({ id, text, options })), ask: Object.fromEntries(Object.entries(s.witness).map(([r, q]) => [r, q.map((x) => ({ act: x.act, q: x.q }))])) });
  for (let a = 0; a <= N + 1; a++) put('act-' + a, { scenes: s.scenes.filter((x) => x.act === a).map(pub), recap: s.recap[a] || null, ...(v2 ? { proofs: s.proofs.filter((p) => p.act === a).map((p) => ({ id: p.id, text: p.text, options: p.options, need: p.need, hint: p.hint })), locks: s.locks.filter((k) => k.act === a).map((k) => ({ id: k.id, at: k.at, name: k.name, text: k.text, kind: k.kind, len: k.kind === 'code' ? k.answer.length : k.answer.length, items: k.items, hint: k.hint, cue: k.cue })) } : {}) });
  if (v2) {
    for (const b of s.breaks) put('broke-' + b.id, { by: s.scenes.flatMap((x) => x.beats.flat()).find((l) => l.id === b.line).by, lines: b.lines.map(line), gives: [].concat(b.gives || []) });
    for (const p of s.proofs) put('proof-' + p.id, { text: p.right, gives: [].concat(p.gives || []) });
  }
  for (const [r, R] of Object.entries(s.roles)) { put('role-' + r, { culprit: R.culprit, goals: R.goals, acts: R.acts }); R.acts.forEach((a, i) => put(`tell-${r}-${i + 1}`, { text: a.tell })); }
  for (const c of s.cards) put('card-' + c.id, { id: c.id, at: c.at, name: c.name, text: c.text, cue: c.cue });
  for (const [r, qs] of Object.entries(s.witness)) qs.forEach((q, i) => put(`answer-${r}-${i + 1}`, { text: q.a }));
  put('end', { scenes: s.scenes.filter((x) => x.act === N + 2).map(pub), lies: s.solution.lies, replay: s.solution.replay, answers: Object.fromEntries(s.questions.map((q) => [q.id, q.answer])) });
  const scene = (x) => ({ id: x.id, act: x.act, place: x.place, lines: x.beats.flatMap((b, i) => b.map((l, j) => ({ id: l.id, by: l.by, ms: Math.round(ms(l.id, l.text)) + lead(l.on) + (l.quiet || 0) + (j === b.length - 1 ? 750 : 320), ...(l.flex ? { flex: l.flex } : {}) }))) });
  const ends = Object.fromEntries(s.scenes.filter((x) => x.when).map((x) => [x.when, scene(x)]));
  library.push(tr({ id: s.id, title: s.title, hook: s.hook, setting: s.setting, notes: s.notes, place: s.place, year: s.era[0], types: s.types, moods: s.moods, scare: s.scare, difficulty: s.difficulty, minutes: s.minutes, hant: s.hant, accent: s.accent, min: s.cast.filter((c) => !c.flex).length, max: s.cast.length,
    cast: s.cast.map((c) => ({ id: c.id, flex: c.flex })), places: s.places.map((p) => [p.id, p.opens]), acts: N, cards: s.cards.map((c) => [c.id, c.at, c.act, ...(c.from ? [1] : [])]), scenes: s.scenes.filter((x) => !x.when).map(scene), ends, asks: Object.fromEntries(Object.entries(s.witness).map(([r, q]) => [r, q.map((x) => x.act)])),
    ...(v2 ? {
      proofs: s.proofs.map((p) => [p.id, p.act, p.options === 'cast' ? s.cast.map((c) => c.id) : p.options.map((o) => o[0]), p.need, mark(s.id, p.id, p.answer), p.cards.map((g) => mark(s.id, p.id, `${p.answer}:${g.slice().sort().join()}`)), [].concat(p.gives || [])]),
      locks: s.locks.map((k) => [k.id, k.at, k.act, k.kind, k.answer.length, mark(s.id, k.id, [].concat(k.answer).join()), k.gives]),
      breaks: Object.fromEntries(s.breaks.flatMap((b) => b.cards.map((c) => [mark(s.id, b.line, c), [b.id, b.act, [].concat(b.gives || [])]]))),
    } : {}),
    surface: s.solution.surface || {}, ask: s.questions.map((q) => [q.id, q.options === 'cast' ? s.cast.map((c) => c.id) : q.options.map((o) => o[0]), mark(s.id, q.id, q.answer)]), replay: s.solution.replay.map((r, i) => Math.round(ms(`R-${i + 1}`, r.text)) + lead(r.cue) + 1700) }));
  console.log(s.id, readdirSync(dir).filter((x) => x.endsWith('.json')).length, 'files');
}
writeFileSync(join(HERE, '..', 'velvet-case', 'js', 'library.js'), `export const LIBRARY = ${JSON.stringify(library)};\n`);
