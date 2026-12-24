import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const EN_LINE = 76, ZH_LINE = 32, PAGE_WORDS = 90, PAGE_ZH = 150, CARD_EN = 210, CARD_ZH = 105;
const zhLen = (s) => [...s.replace(/\s/g, '')].length;
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const nums = (s) => (s.match(/\d+(?::\d\d)?/g) || []).filter((n) => /:|\d{3,}/.test(n)).sort().join();
let failed = 0;
for (const f of process.argv.slice(2)) {
  const s = (await import(pathToFileURL(resolve(f)).href)).default;
  const bad = [], note = [];
  const ok = (c, m) => { if (!c) bad.push(m); };
  const cast = s.cast.map((c) => c.id), cul = cast.filter((c) => s.roles[c]?.culprit), inn = cast.filter((c) => !cul.includes(c)), sol = s.solution;
  const lines = s.scenes.flatMap((x) => x.beats.flat()), lineIds = new Set(lines.map((l) => l.id)), cards = new Map(s.cards.map((c) => [c.id, c]));
  const place = new Set(s.places.map((p) => p.id)), people = new Set([...cast, s.narrator.id, s.victim.id]);
  ok(lineIds.size === lines.length && cards.size === s.cards.length, 'duplicate ids');
  ok(cul.length === 1, 'needs one culprit'); ok(!s.cast.find((c) => c.flex && cul.includes(c.id)), 'flex culprit');
  const pair = (p, m, le, lz) => { ok(Array.isArray(p) && p.length === 2 && p.every(Boolean), `${m} not in both languages`); if (!p?.[1]) return; ok(nums(p[0]) === nums(p[1]), `${m} numbers differ: ${nums(p[0])} / ${nums(p[1])}`); ok(!/[—]/.test(p[0]), `${m} dash`); if (le && p[0].length > le) bad.push(`${m} en ${p[0].length}`); if (lz && zhLen(p[1]) > lz) bad.push(`${m} zh ${zhLen(p[1])}`); };
  for (const l of lines) { pair(l.text, l.id, EN_LINE, ZH_LINE); ok(people.has(l.by), `${l.id} speaker`); if (l.claim) ok(cast.includes(l.claim[0]) && place.has(l.claim[1]), `${l.id} claim`); }
  for (const x of s.scenes) { ok(place.has(x.place), `${x.id} place`); ok(x.tension?.length === x.beats.length, `${x.id} tension`); x.beats.forEach((b, i) => ok(b.length <= 4, `${x.id} beat ${i}`)); }
  for (const c of s.cards) { pair(c.text, c.id, CARD_EN, CARD_ZH); pair(c.name, c.id + ' name'); ok(place.has(c.at) && s.places.find((p) => p.id === c.at).opens <= c.act, `${c.id} place`); ok(c.cue, `${c.id} no sound`); }
  const avail = (id) => (cards.has(id) ? cards.get(id).act : /:/.test(id) ? Number(id.split(':')[1]) : s.scenes.find((x) => x.beats.flat().some((l) => l.id === id))?.act);
  const all = [...sol.conclusions.flatMap((k) => k.from.flat()), ...Object.values(sol.exclude).flat(), ...sol.replay.flatMap((r) => [...r.proof, ...(r.lie || [])]), ...Object.values(sol.surface).flat()];
  for (const id of all) ok(cards.has(id) || lineIds.has(id) || (/:/.test(id) && s.roles[id.split(':')[0]]), `unknown ${id}`);
  const holds = (set, k) => k.from.some((g) => g.every((x) => set.has(x)));
  const pool = (last, drop = () => false) => new Set([...s.cards.filter((c) => c.act <= last).map((c) => c.id), ...lines.map((l) => l.id).filter((id) => avail(id) <= last), ...cast.flatMap((r) => [1, 2].filter((a) => a <= last).map((a) => `${r}:${a}`))].filter((x) => !drop(x)));
  const solved = (set) => sol.conclusions.every((k) => holds(set, k));
  ok(solved(pool(2)), 'not solvable'); ok(!solved(pool(1)), 'solvable in act 1');
  for (const k of sol.conclusions) { ok(k.from.length >= 3, `${k.id} has ${k.from.length} routes`); const sig = k.from.map((g) => g.slice().sort().join()); ok(new Set(sig).size === sig.length, `${k.id} repeated route`); for (const a of k.from) for (const b of k.from) if (a !== b && a.every((x) => b.includes(x))) bad.push(`${k.id} nested`); }
  for (const c of cards.keys()) ok(solved(pool(2, (x) => x === c)), `breaks without ${c}`);
  for (const r of cast) ok(solved(pool(2, (x) => x.startsWith(r + ':'))), `breaks without ${r}`);
  ok(solved(pool(2, (x) => /:/.test(x))), 'needs private knowledge');
  for (const r of inn) ok(sol.exclude[r]?.length, `${r} cannot be cleared`);
  ok(!sol.exclude[cul[0]], 'culprit cleared');
  for (const l of sol.lies) { ok(lineIds.has(l.line), `lie ${l.line}`); ok(l.brokenBy.every((x) => cards.has(x)), `lie proof ${l.line}`); }
  const surf = new Set(Object.values(sol.surface).flat()), pub = new Set([...surf, ...lines.map((l) => l.id)]);
  for (const c of sol.conclusions) ok(holds(pub, c), `${c.id} can stay buried`);
  for (const c of s.cards) if (surf.has(c.id) !== !!c.key) bad.push(`${c.id} key flag and surface differ`);
  const tot = {};
  for (const r of cast) {
    const R = s.roles[r]; ok(R?.acts.length === 2 && R.links.length >= 3, `${r} acts or links`); ok(R.goals.length === 2, `${r} goals`);
    let e = 0, z = 0;
    R.acts.forEach((a, i) => { ok(a.hide && a.tell, `${r} act ${i + 1} secret`); for (const p of [...a.pages, a.hide, a.tell]) { pair(p, `${r} act ${i + 1}`); ok(words(p[0]) <= PAGE_WORDS && zhLen(p[1]) <= PAGE_ZH, `${r} page long`); e += words(p[0]); z += zhLen(p[1]); } });
    tot[r] = [e, z];
    if (r !== cul[0]) ok(!/killed|凶手是/.test(R.acts.flatMap((a) => [...a.pages.flat(), ...a.hide, ...a.tell]).join()), `${r} names a killer`);
  }
  for (const i of [0, 1]) { const v = Object.values(tot).map((x) => x[i]); const m = v.reduce((a, b) => a + b) / v.length; for (const r of cast) if (Math.abs(tot[r][i] / m - 1) > 0.25) bad.push(`${r} words ${tot[r][i]} vs ${Math.round(m)}`); }
  for (const c of s.cast.filter((x) => x.flex)) ok(s.witness[c.id]?.length >= 6, `${c.id} witness answers`);
  for (const [r, qs] of Object.entries(s.witness)) for (const q of qs) { pair(q.q, r); pair(q.a, r, EN_LINE, ZH_LINE); }
  for (const q of s.questions) { pair(q.text, q.id); const o = q.options === 'cast' ? cast : q.options.map((x) => x[0]); ok(o.includes(q.answer), `${q.id} answer`); }
  for (const r of sol.replay) { pair(r.text, `replay ${r.at}`, EN_LINE, ZH_LINE); }
  const at = {}; for (const r of sol.replay) for (const w of r.who) { const k = `${w} ${r.at}`; (at[k] ||= new Set()).add(r.where); }
  for (const [k, v] of Object.entries(at)) if (v.size > 1) note.push(`${k} in ${[...v].join(' and ')}`);
  const cues = [...new Set([...lines.map((l) => l.on), ...s.cards.map((c) => c.cue), ...sol.replay.map((r) => r.cue), ...sol.lies.map((l) => l.cue)].filter(Boolean))];
  const spoken = lines.reduce((a, l) => [a[0] + words(l.text[0]), a[1] + zhLen(l.text[1])], [0, 0]);
  console.log(`${s.id}: ${bad.length ? 'FAIL' : 'ok'} | ${cards.size} cards, ${lines.length} spoken lines (${spoken.join(' / ')}), ${cues.length} sounds | words per role ${Object.entries(tot).map(([k, v]) => k + ' ' + v.join('/')).join(', ')}`);
  bad.forEach((x) => console.log('  - ' + x)); note.forEach((x) => console.log('  note ' + x));
  if (process.argv.length === 3) console.log('  cues ' + cues.join(' '));
  failed += bad.length;
}
process.exitCode = failed ? 1 : 0;
