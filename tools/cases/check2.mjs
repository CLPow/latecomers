import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const zhLen = (s) => [...s.replace(/\s/g, '')].length;
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const nums = (s) => (s.match(/\d+(?::\d\d)?/g) || []).filter((n) => /:|\d{3,}/.test(n)).sort().join();
let failed = 0;
for (const f of process.argv.slice(2)) {
  const s = (await import(pathToFileURL(resolve(f)).href)).default;
  const bad = [], note = [];
  const ok = (c, m) => { if (!c) bad.push(m); };
  const N = 4;
  ok(s.schema === 2 && s.acts === N, 'schema 2, acts 4');
  const cast = s.cast.map((c) => c.id), cul = cast.filter((c) => s.roles[c]?.culprit), inn = cast.filter((c) => !cul.includes(c)), sol = s.solution;
  const place = new Map(s.places.map((p) => [p.id, p])), people = new Set([...cast, s.narrator.id, s.victim.id]);
  const spokenScenes = s.scenes.flatMap((x) => x.beats.flat().map((l) => ({ ...l, act: x.act })));
  const breakLines = s.breaks.flatMap((b) => b.lines.map((l) => ({ ...l, act: b.act, broke: b.id })));
  const lines = [...spokenScenes, ...breakLines];
  const L = new Map(lines.map((l) => [l.id, l])), C = new Map(s.cards.map((c) => [c.id, c]));
  ok(L.size === lines.length && C.size === s.cards.length, 'duplicate ids');
  ok(s.cast.length === 6, 'six cast'); ok(s.cast.filter((c) => c.flex).length === 1, 'one flex');
  ok(cul.length === 1 && !s.cast.find((c) => c.flex && cul.includes(c.id)), 'one culprit, not flex');
  const pair = (p, m, le, lz) => { if (!Array.isArray(p) || p.length !== 2 || !p.every((v) => typeof v === 'string' && v)) { bad.push(`${m} not in both languages`); return; } ok(nums(p[0]) === nums(p[1]), `${m} numbers differ: ${nums(p[0])} / ${nums(p[1])}`); ok(!/—/.test(p[0]), `${m} dash`); if (le && p[0].length > le) bad.push(`${m} en ${p[0].length} > ${le}`); if (lz && zhLen(p[1]) > lz) bad.push(`${m} zh ${zhLen(p[1])} > ${lz}`); };
  for (const l of lines) { pair(l.text, l.id, 76, 32); ok(people.has(l.by), `${l.id} speaker`); if (l.claim) ok(cast.includes(l.claim[0]) && place.has(l.claim[1]) && /^\d\d:\d\d$/.test(l.claim[2]), `${l.id} claim`); }
  for (const x of s.scenes) { ok(place.has(x.place), `${x.id} place`); ok(x.tension?.length === x.beats.length && x.tension.every((v) => v >= 1 && v <= 5), `${x.id} tension`); x.beats.forEach((b, i) => ok(b.length <= 4, `${x.id} beat ${i} over 4 lines`)); pair(x.title, x.id + ' title'); }
  for (let a = 0; a <= N + 1; a++) ok(s.scenes.some((x) => x.act === a && !x.when), `no scene in act ${a}`);
  for (const w of ['caught', 'missed']) ok(s.scenes.filter((x) => x.act === N + 2 && x.when === w).length === 1, `ending ${w}`);
  const origin = (c) => (c.from ? c.from.split(':') : null);
  for (const c of s.cards) {
    pair(c.name, c.id + ' name', 34, 14); pair(c.text, c.id, 320, 160);
    ok(place.has(c.at) && place.get(c.at).opens <= c.act, `${c.id} place not open`); ok(c.act >= 1 && c.act <= N, `${c.id} act`); ok(c.cue, `${c.id} no sound`);
    if (c.from) { const [k, id] = origin(c); const src = { lock: s.locks, proof: s.proofs, break: s.breaks }[k]?.find((y) => y.id === id); ok(src && [].concat(src.gives || []).includes(c.id), `${c.id} from ${c.from}`); ok(src && c.act === src.act, `${c.id} act must equal its source's`); }
  }
  for (const [k, list] of [['lock', s.locks], ['proof', s.proofs], ['break', s.breaks]]) for (const y of list) for (const g of [].concat(y.gives || [])) ok(C.get(g)?.from === `${k}:${y.id}`, `${y.id} gives ${g} but the card lacks from`);
  const perAct = (a) => s.cards.filter((c) => c.act === a);
  ok(s.cards.length >= 44 && s.cards.length <= 54, `${s.cards.length} cards (44-54)`);
  for (let a = 1; a <= N; a++) { const n = perAct(a).filter((c) => !c.from).length; ok(n >= 8 && n <= 14, `act ${a}: ${n} searchable cards (8-14)`); }
  for (const c of s.cards.filter((x) => x.from && !x.from.startsWith('lock'))) c.bonus = 1;
  const hasCard = (id, a) => C.has(id) && C.get(id).act <= a && !C.get(id).bonus;
  ok(s.proofs.length >= 8 && s.proofs.length <= 10, `${s.proofs.length} proofs`);
  for (let a = 1; a <= N; a++) ok([2, 3].includes(s.proofs.filter((p) => p.act === a).length), `act ${a} needs 2-3 proofs`);
  const optIds = (q) => (q.options === 'cast' ? cast : q.options.map((o) => o[0]));
  for (const p of s.proofs) {
    pair(p.text, p.id, 110, 44); pair(p.hint, p.id + ' hint', 160, 70); pair(p.right, p.id + ' right', 76, 32);
    const o = optIds(p); ok(o.includes(p.answer), `${p.id} answer`); ok(o.length >= 4 && o.length <= 6, `${p.id} options`); if (p.options !== 'cast') p.options.forEach((q) => pair(q[1], `${p.id}/${q[0]}`, 64, 26));
    ok([2, 3].includes(p.need), `${p.id} need`); ok(p.act < 3 || s.proofs.some((q) => q.act === p.act && q.need === 3), `act ${p.act} needs a three-clue proof`);
    ok(p.cards.length >= 1 && p.cards.length <= 16, `${p.id} card sets`);
    for (const g of p.cards) { ok(g.length === p.need && new Set(g).size === g.length, `${p.id} set size`); for (const id of g) ok(hasCard(id, p.act), `${p.id} uses ${id}, not on the table by act ${p.act}`); ok(g.some((id) => C.get(id)?.act === p.act), `${p.id} set ${g} has nothing new from its act`); }
  }
  ok(s.locks.length >= 2 && s.locks.length <= 4, 'two to four locks');
  for (const k of s.locks) {
    pair(k.name, k.id + ' name', 34, 14); pair(k.text, k.id, 200, 90); pair(k.hint, k.id + ' hint', 160, 70); ok(place.has(k.at) && place.get(k.at).opens <= k.act, `${k.id} place`); ok(k.cue, `${k.id} sound`);
    if (k.kind === 'code') ok(/^\d{3,4}$/.test(k.answer), `${k.id} code`); else if (k.kind === 'order') { const o = k.items.map((i) => i[0]); k.items.forEach((i) => pair(i[1], `${k.id}/${i[0]}`, 40, 16)); ok(o.length >= 4 && o.length <= 6 && Array.isArray(k.answer) && k.answer.slice().sort().join() === o.slice().sort().join(), `${k.id} order`); ok(k.answer.join() !== o.join(), `${k.id} items already in order`); } else bad.push(`${k.id} kind`);
    ok(k.needs.length >= 2 && k.needs.every((id) => hasCard(id, k.act) && C.get(id).from !== `lock:${k.id}`), `${k.id} needs two cards already findable`); ok(k.gives?.length, `${k.id} gives nothing`);
    if (k.kind === 'code') for (const c of s.cards) if (c.text.some((t) => t.replace(/\D/g, ' ').split(/\s+/).includes(k.answer))) bad.push(`${k.id} code is printed on ${c.id}`);
  }
  ok(s.breaks.length >= 6 && s.breaks.length <= 12, 'six to twelve breaks');
  for (const b of s.breaks) { const l = spokenScenes.find((x) => x.id === b.line); ok(l && l.act <= b.act && cast.includes(l.by), `${b.id} line ${b.line}`); ok(b.cards.length >= 1 && b.cards.length <= 3 && b.cards.every((id) => hasCard(id, b.act)), `${b.id} cards`); ok(b.lines.length >= 2 && b.lines.length <= 4 && b.lines.some((x) => x.by === l?.by), `${b.id} lines`); }
  ok(new Set(s.breaks.map((b) => L.get(b.line)?.by)).size >= 5, 'breaks on five different people'); ok(s.breaks.some((b) => cul.includes(L.get(b.line)?.by)), 'one break on the culprit');
  for (const b of s.breaks) if (cul.includes(L.get(b.line)?.by)) ok(!b.lines.some((l) => /I (killed|did it)|是我杀的/.test(l.text.join())), `${b.id} confesses`);
  const avail = (id) => (C.has(id) ? (C.get(id).bonus ? 99 : C.get(id).act) : /^\w+:\d$/.test(id) ? Number(id.split(':')[1]) : L.has(id) ? (L.get(id).broke ? 99 : L.get(id).act) : -1);
  for (const id of [...sol.conclusions.flatMap((k) => k.from.flat()), ...Object.values(sol.exclude).flat(2), ...sol.replay.flatMap((r) => [...r.proof, ...(r.lie || [])])]) ok(avail(id) >= 0, `unknown ${id}`);
  const all = [...C.keys(), ...L.keys(), ...cast.flatMap((r) => [1, 2, 3, 4].map((a) => `${r}:${a}`))];
  const pool = (last, drop = () => false) => new Set(all.filter((id) => avail(id) <= last && !drop(id)));
  const holds = (set, k) => k.from.some((g) => g.every((x) => set.has(x)));
  const solved = (set) => sol.conclusions.every((k) => holds(set, k));
  ok(solved(pool(4)), 'not solvable'); ok(!solved(pool(3)), 'fully solvable in act 3');
  const whoC = sol.conclusions.filter((k) => k.q === 'who'); ok(whoC.length >= 1 && !whoC.every((k) => holds(pool(3), k)), 'culprit provable before act 4');
  ok(solved(pool(4, (x) => /:/.test(x))), 'needs private knowledge');
  for (const r of cast) ok(solved(pool(4, (x) => x.startsWith(r + ':'))), `breaks without ${r}`);
  const qids = s.questions.map((q) => q.id); ok(s.questions.length >= 7 && s.questions.length <= 8, 'seven or eight questions'); ok(qids[0] === 'who' && s.questions[0].options === 'cast' && s.questions[0].answer === cul[0], 'who first');
  for (const q of s.questions) { pair(q.text, q.id, 90, 36); const o = optIds(q); ok(o.includes(q.answer), `${q.id} answer`); ok(o.length >= 5, `${q.id} needs five options`); if (q.options !== 'cast') q.options.forEach((v) => pair(v[1], `${q.id}/${v[0]}`, 64, 26)); ok(sol.conclusions.some((k) => k.q === q.id), `${q.id} has no conclusion`); }
  for (const k of sol.conclusions) { ok(k.from.length >= 2, `${k.id} has one route`); for (const g of k.from) { ok(g.length >= 2, `${k.id} given away by ${g}`); } }
  for (const r of inn) { const x = sol.exclude[r]; ok(x?.length && x.every((g) => g.length >= 2), `${r} must need two or more things to be cleared`); }
  const clearedBy = (a) => inn.filter((r) => sol.exclude[r].some((g) => g.every((id) => avail(id) <= a)));
  ok(clearedBy(1).length <= 1, `act 1 already clears ${clearedBy(1)}`); ok(clearedBy(2).length <= 3, `act 2 clears ${clearedBy(2)}`); ok(clearedBy(3).length <= 4, `act 3 clears everyone`); ok(clearedBy(4).length === inn.length, `never cleared: ${inn.filter((r) => !clearedBy(4).includes(r))}`);
  ok(!sol.exclude[cul[0]], 'culprit cleared'); ok(sol.decoy && inn.includes(sol.decoy.who) && sol.decoy.points?.length >= 3 && sol.decoy.points.every((id) => C.has(id)) && sol.decoy.clearedBy?.every((id) => C.has(id)), 'decoy suspect with three clues against them');
  ok(sol.alibi?.looks?.length >= 2 && sol.alibi.looks.every((id) => avail(id) >= 0 && avail(id) <= 2) && sol.alibi.broken?.length >= 2 && Math.max(...sol.alibi.broken.map(avail)) >= 3, 'culprit needs an alibi that holds until act 3 or later');
  for (const l of sol.lies) { ok(L.has(l.line), `lie ${l.line}`); ok(l.brokenBy.every((x) => C.has(x)), `lie proof ${l.line}`); pair(l.truth, 'lie ' + l.line, 110, 44); }
  const tot = {};
  for (const r of cast) {
    const R = s.roles[r]; ok(R?.acts.length === N && R.links.length >= 3, `${r} needs four acts and three links`); ok(R.goals.length === 3, `${r} goals (3)`); R.goals.forEach((g) => pair(g, r + ' goal', 90, 36));
    let e = 0, z = 0;
    R.acts.forEach((a, i) => { ok(a.hide && a.tell, `${r} act ${i + 1} secret`); for (const p of [...a.pages, a.hide, a.tell]) { pair(p, `${r} act ${i + 1}`); ok(words(p[0]) <= 90 && zhLen(p[1]) <= 150, `${r} act ${i + 1} page long`); e += words(p[0]); z += zhLen(p[1]); } });
    tot[r] = [e, z]; ok(e >= 380, `${r} booklet only ${e} words (380+)`);
    if (r !== cul[0]) ok(!/I killed|凶手是/.test(R.acts.flatMap((a) => [...a.pages.flat(), ...a.hide, ...a.tell]).join()), `${r} names a killer`);
  }
  for (const c of s.cast.filter((x) => x.flex)) { const q = s.witness[c.id]; ok(q?.length >= 8 && [1, 2, 3, 4].every((a) => q.some((y) => y.act === a)), `${c.id} witness: 8+ answers over all four acts`); }
  for (const [r, qs] of Object.entries(s.witness)) for (const q of qs) { pair(q.q, r + ' question', 70, 28); pair(q.a, r + ' answer', 76, 32); }
  for (let a = 2; a <= N; a++) { ok(s.recap[a]?.length >= 3, `recap ${a}`); s.recap[a]?.forEach((r) => pair(r, 'recap ' + a, 140, 56)); }
  ok(sol.replay.length >= 9 && sol.replay.length <= 14, 'replay 9-14 moments'); for (const r of sol.replay) { pair(r.text, `replay ${r.at}`, 76, 32); ok(r.cue && place.has(r.where), `replay ${r.at} cue or place`); }
  const at = {}; for (const r of sol.replay) for (const w of r.who) (at[`${w} ${r.at}`] ||= new Set()).add(r.where);
  for (const [k, v] of Object.entries(at)) if (v.size > 1) note.push(`${k} in ${[...v].join(' and ')}`);
  const cues = [...new Set([...lines.map((l) => l.on), ...s.cards.map((c) => c.cue), ...s.locks.map((k) => k.cue), ...sol.replay.map((r) => r.cue)].filter(Boolean))];
  ok(cues.length >= 34 && cues.length <= 52, `${cues.length} different sounds (34-52)`);
  const spoken = lines.length + s.proofs.length + sol.replay.length + Object.values(s.witness).flat().length;
  ok(spoken >= 105 && spoken <= 150, `${spoken} recorded lines (105-150)`);
  const cw = s.cards.reduce((n, c) => n + words(c.text[0]), 0); ok(cw >= 1650, `cards only ${cw} words (1650+)`);
  const lw = lines.reduce((n, l) => n + words(l.text[0]), 0), one = Object.values(tot).reduce((n, v) => n + v[0], 0) / 6;
  console.log(`${s.id}: ${bad.length ? 'FAIL' : 'ok'} | ${s.cards.length} cards ${cw} words, ${spoken} recorded lines (${lw} words in scenes), booklet ${Math.round(one)} words, one player reads or hears ${Math.round(cw + lw + one)} words, ${s.proofs.length} proofs, ${s.locks.length} locks, ${s.breaks.length} breaks, ${cues.length} sounds`);
  bad.forEach((x) => console.log('  - ' + x)); note.forEach((x) => console.log('  note ' + x));
  failed += bad.length;
}
process.exitCode = failed ? 1 : 0;
