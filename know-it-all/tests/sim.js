import * as R from '../js/rules.js';
import { inject, load, pool, CATS, PACKS } from '../js/bank/index.js';
let fails = 0;
let checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
const fake = process.argv.includes('fake');
for (const k of [...CATS, ...PACKS]) {
  if (fake) inject(k, Array.from({ length: 50 }, (_, i) => (i % 5 === 4 ? { id: `${k}:${i}`, cat: k, type: 'n', d: 1 + (i % 3), en: { q: 'n', u: '', fact: 'f' }, zh: { q: 'n', u: '', fact: 'f' }, ans: 30, min: 0, max: 100, step: 1 } : { id: `${k}:${i}`, cat: k, type: 'c', d: 1 + (i % 3), en: { q: 'q', o: ['a', 'b', 'c', 'd'], fact: 'f' }, zh: { q: 'q', o: ['a', 'b', 'c', 'd'], fact: 'f' } })));
  else await load([k]);
}
if (!fake) {
  const seen = new Set();
  for (const q of pool([...CATS, ...PACKS])) {
    for (const l of ['en', 'zh']) {
      ok(q[l].q && q[l].fact, `${q.id} ${l} text`);
      const max = l === 'en' ? [100, 28, 110] : [44, 13, 50];
      ok([...q[l].q].length <= max[0], `${q.id} ${l} question long ${[...q[l].q].length}`);
      ok([...q[l].fact].length <= max[2], `${q.id} ${l} fact long`);
      if (q.type === 'c') { ok(q[l].o.length === 4 && new Set(q[l].o).size === 4 && q[l].o.every(Boolean), `${q.id} ${l} options`); ok(q[l].o.every((o) => [...o].length <= max[1]), `${q.id} ${l} option long ${q[l].o}`); }
      ok(!seen.has(l + q[l].q), `${q.id} duplicate ${q[l].q}`); seen.add(l + q[l].q);
    }
    ok([1, 2, 3].includes(q.d), `${q.id} difficulty`);
    if (q.type === 'n') { const k = (q.ans - q.min) / q.step; ok(q.ans > q.min && q.ans < q.max && Math.abs(k - Math.round(k)) < 1e-6 && (q.max - q.min) / q.step >= 10, `${q.id} range`); }
  }
  console.log('questions', pool([...CATS, ...PACKS]).length);
}
const games = Number(process.argv[2]) || 3;
const sum = {};
for (const mode of R.MODES) for (const n of [1, 2, 5, 9, 24, 40]) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
  R.sanitizeSettings(s.settings, { mode, teams: R.TEAMS[g % 4], timer: g % 2 ? 20 : 0, level: R.LEVELS[g % 3] });
  if (g % 3 === 1) R.sanitizeSettings(s.settings, { pack: 'china' });
  if (R.cantStart(s.settings, n)) continue;
  let now = 1e6;
  ok(R.startGame(s, now) === null, `start ${mode} ${n}`);
  ok(new Set(s.qs.map((x) => x.q.id)).size === s.qs.length, 'repeat question');
  let last = -1;
  let since = now;
  let steps = 0;
  while (s.phase === 'play' && steps++ < 20000) {
    now += 200;
    for (const p of s.players.filter((x) => !x.bot && x.on)) {
      if (s.phase !== 'play') break;
      if (Math.random() > 0.08) continue;
      const pub = R.publicView(s, now);
      if (pub.stage === 'ask') { ok(!pub.show && !JSON.stringify(pub).includes('"right"'), 'answer leaked'); R.act(s, p.id, { a: 'pick', v: pub.type === 'c' ? Math.floor(Math.random() * 4) : Math.random() * 100 }, now); }
      if (pub.stage === 'cat') { if (pub.wager) R.act(s, p.id, { a: 'stake', n: R.STAKES[Math.floor(Math.random() * 4)] }, now); if (n > 1) R.act(s, p.id, { a: 'back', pid: s.players.find((x) => x.id !== p.id).id }, now); }
      if (pub.stage === 'reveal') R.act(s, p.id, { a: 'ready' }, now);
    }
    if (s.phase !== 'play') break;
    if (chaos && Math.random() < 0.004) { const q = s.players.find((x) => x.id === 'p1' || x.id === 'p2'); if (q) { if (Math.random() < 0.2 && s.players.length > 2) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && Math.random() < 0.002 && s.players.length < 45) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000', bot: true });
    if (chaos && Math.random() < 0.003) R.hurry(s, now);
    R.tick(s, now);
    if (s.turnId !== last) { last = s.turnId; since = now; } else if (now - since > 200000) { ok(false, `stuck ${mode} n${n} ${s.stage} ${R.waiting(s)}`); break; }
  }
  ok(s.log.every((e, i, a) => !i || e.n > a[i - 1].n), 'log numbers out of order');
  ok(s.phase === 'over', `unfinished ${mode} ${n}`);
  ok(s.players.every((p) => Number.isFinite(p.score) && p.score >= 0), 'score');
  const k = (sum[mode] ||= { g: 0, t: 0, q: 0 });
  k.g++; k.t += (now - 1e6) / 1000; k.q += s.i + 1;
}
{
  const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
  const go = () => { let now = 1e6; const s = R.newGame('h'); for (const id of ['h', 'a', 'b']) R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' }); R.startGame(s, now); while (s.stage !== 'ask') { now += 200; R.tick(s, now); } now = s.openAt + 200; return [s, now]; };
  { let [s, now] = go(); drop(s, 'b', now); R.act(s, 'h', { a: 'pick', v: 0 }, now); R.act(s, 'a', { a: 'pick', v: 0 }, now); now += 7000; R.tick(s, now); ok(s.stage === 'ask', 'a short drop keeps the question'); R.setConnected(s, 'b', true); ok(R.act(s, 'b', { a: 'pick', v: 0 }, now) === null && s.stage === 'reveal', 'back in time to answer'); }
  { let [s, now] = go(); drop(s, 'b', now); R.act(s, 'h', { a: 'pick', v: 0 }, now); R.act(s, 'a', { a: 'pick', v: 0 }, now); now += 8200; R.tick(s, now); ok(s.stage === 'reveal', 'a long drop ends the question'); }
  { let [s, now] = go(); drop(s, 'b', now - 20000); R.act(s, 'h', { a: 'pick', v: 0 }, now); R.act(s, 'a', { a: 'pick', v: 0 }, now); ok(s.stage === 'reveal', 'no wait for someone long gone'); }
  { let [s, now] = go(); R.act(s, 'h', { a: 'pick', v: 0 }, now); R.act(s, 'a', { a: 'pick', v: 0 }, now); R.removePlayer(s, 'b', now); R.tick(s, now); ok(s.stage === 'reveal', 'no wait for someone who left'); }
  { let [s, now] = go(); R.hurry(s, now); ok(s.deadline === now + 20000, 'hurry gives 20 seconds'); }
}
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(9), v.g, 'games,', Math.round(v.t / v.g), 's,', (v.q / v.g).toFixed(1), 'questions');
console.log('checks', checks, 'fails', fails);
process.exit(fails ? 1 : 0);
