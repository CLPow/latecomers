// Usage: node blind.mjs <case.mjs> show <act> | proof <id> <answer> <card,card> | lock <id> <answer> | break <line> <card> | hint <id> | final <q=a,q=a>
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [f, cmd, ...a] = process.argv.slice(2);
const s = (await import(pathToFileURL(resolve(f)).href)).default;
const out = (x) => console.log(x);
const name = (id) => [...s.cast, s.narrator, s.victim].find((c) => c.id === id)?.name[0] || id;
const card = (id) => { const c = s.cards.find((x) => x.id === id); return `[${c.id}] ${c.name[0]} (${s.places.find((p) => p.id === c.at).name[0]}): ${c.text[0]}`; };
const opts = (q) => (q.options === 'cast' ? s.cast.map((c) => `${c.id}=${c.name[0]}`) : q.options.map((o) => `${o[0]}=${o[1][0]}`)).join(' | ');
if (cmd === 'show') {
  const n = Number(a[0]);
  if (n === 1) { out(`# ${s.title[0]}. ${s.setting[0]}\nVictim: ${s.victim.name[0]}, ${s.victim.role[0]}\nCast: ${s.cast.map((c) => `${c.name[0]} (${c.role[0]}: ${c.line[0]})`).join('; ')}`); }
  for (const x of s.scenes.filter((y) => !y.when && (y.act === n || (n === 1 && y.act === 0)))) { out(`\n## Scene ${x.title[0]} (${s.places.find((p) => p.id === x.place).name[0]})`); x.beats.flat().forEach((l) => out(`${l.id} ${name(l.by)}: ${l.text[0]}`)); }
  if (n <= s.acts) { out('\n## Clues found'); s.cards.filter((c) => c.act === n && !c.from).forEach((c) => out(card(c.id))); out('\n## Locks'); s.locks.filter((k) => k.act === n).forEach((k) => out(`${k.id} ${k.name[0]}: ${k.text[0]} (${k.kind === 'code' ? k.answer.length + ' digits' : 'put in order: ' + k.items.map((i) => `${i[0]}=${i[1][0]}`).join(' | ')})`)); for (const [r, q] of Object.entries(s.witness)) { out(`\n## ${name(r)} answers`); q.filter((y) => y.act === n).forEach((y) => out(`Q ${y.q[0]} A ${y.a[0]}`)); } out('\n## Prove it'); s.proofs.filter((p) => p.act === n).forEach((p) => out(`${p.id} ${p.text[0]} [${opts(p)}] + ${p.need} clues`)); } else { out('\n## Final questions'); s.questions.forEach((q) => out(`${q.id}: ${q.text[0]} [${opts(q)}]`)); }
}
if (cmd === 'proof') { const p = s.proofs.find((x) => x.id === a[0]); const want = a[2].split(',').sort().join(); const r = p.answer === a[1], c = p.cards.some((g) => g.slice().sort().join() === want); out(r && c ? `RIGHT. ${p.right[0]}\n${[].concat(p.gives || []).map(card).join('\n')}` : r ? 'The answer is right, but those clues do not prove it.' : 'Wrong.'); }
if (cmd === 'lock') { const k = s.locks.find((x) => x.id === a[0]); out([].concat(k.answer).join() === a[1] ? `OPEN\n${k.gives.map(card).join('\n')}` : 'It does not open.'); }
if (cmd === 'break') { const b = s.breaks.find((x) => x.line === a[0] && x.cards.includes(a[1])); out(b && b.act > Number(process.env.ACT || 9) ? 'That card does not contradict that line (or not yet).' : b ? `BROKEN\n${b.lines.map((l) => `${name(l.by)}: ${l.text[0]}`).join('\n')}\n${[].concat(b.gives || []).map(card).join('\n')}` : 'It does not contradict that.'); }
if (cmd === 'hint') out([...s.proofs, ...s.locks].find((x) => x.id === a[0]).hint[0]);
if (cmd === 'final') { const v = Object.fromEntries(a[0].split(',').map((x) => x.split('='))); const n = s.questions.filter((q) => v[q.id] === q.answer).length; out(`${n} of ${s.questions.length} right; culprit ${v.who === s.questions[0].answer ? 'right' : 'wrong'}`); s.questions.forEach((q) => out(`${q.id} ${v[q.id] === q.answer ? 'ok' : 'WRONG'}`)); }
