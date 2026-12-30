import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
const human = (R, s, p, pub, pv, now) => {
  const t = pub.tables?.find((x) => x.ids.includes(p.id));
  if (!t) return;
  const sum = [0, 0, 0, 0]; t.slots.forEach((c) => { if (c) sum[c[0]] += c[1]; });
  if (sum.includes(5) ? Math.random() < 0.15 : Math.random() < 0.002) R.act(s, p.id, { a: 'ring', n: t.n, rt: 300 + Math.random() * 1200 }, now);
};
let pots = 0;
const probe = (ok, s, pub) => {
  if (!pub.tables) return;
  const ids = pub.tables.flatMap((t) => t.ids);
  ok(new Set(ids).size === ids.length, 'one seat each');
  ok(s.players.every((p) => p.score >= 0), 'negative cards');
  ok(!JSON.stringify(pub).includes('"five"'), 'answer leaked');
  pots++;
};
const run = runKit(R, { modes: { tables: {}, all: { mode: 'all', mins: 2, speed: 'fast' }, slow: { speed: 'slow', mins: 2 } }, sizes: (process.argv[3] || '2,5,14,40').split(',').map(Number), games: Number(process.argv[2] || 1), human, probe });
for (const [k, v] of Object.entries(run.sum)) { const s = v.x[0]; const b = s.tables.reduce((a, t) => a + t.bells, 0) / s.tables.length; console.log(k.padEnd(12), 'bells per table', b.toFixed(0), 'tables', s.tables.length, 'top', Math.max(...s.players.map((p) => p.score))); run.ok(b >= 4, 'too few bells ' + k); }
const mk = () => { const s = R.newGame('a'); ['a', 'b'].forEach((id) => R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' })); R.startGame(s, 0); return s; };
const s = mk(); const t = s.tables[0];
Object.assign(t, { slots: [{ f: 0, n: 2, id: 1 }, { f: 0, n: 3, id: 2 }], n: 2, five: 2, fruit: 0, pot: 4, flipAt: 5000, at: 9000 });
R.act(s, 'a', { a: 'ring', n: 2, rt: 900 }, 6000); R.act(s, 'b', { a: 'ring', n: 2, rt: 600 }, 6500); R.tick(s, 6800);
run.ok(R.P(s, 'b').score === 12 && R.P(s, 'a').score === 8, 'the faster hand wins, not the faster connection');
const u = mk(); const q = u.tables[0];
Object.assign(q, { slots: [{ f: 0, n: 2, id: 1 }, { f: 0, n: 3, id: 2 }], n: 2, five: 2, fruit: 0, pot: 2, flipAt: 5000, at: 9000 });
R.act(u, 'a', { a: 'ring', n: 2, rt: 60 }, 5100);
run.ok(R.P(u, 'a').score === 6, 'a lucky early press is a wrong bell');
const v = mk(); const w = v.tables[0];
Object.assign(w, { slots: [{ f: 0, n: 2, id: 9 }, { f: 1, n: 3, id: 10 }], n: 10, flipAt: 5000, at: 9000 });
for (const n of [7, 8, 11, NaN]) R.act(v, 'a', { a: 'ring', n, rt: 700 }, 6000);
run.ok(R.P(v, 'a').score === 8, 'a ring that arrives late costs nothing');
R.act(v, 'a', { a: 'ring', n: 10, rt: 700 }, 6000);
run.ok(R.P(v, 'a').score === 6, 'a wrong ring still costs cards');
const h = mk(); for (let n = 0; n < 150000; n += 200) R.tick(h, n);
const left = h.deadline - 150000; h.deadline = 150000 + h.dur; R.resumed(h, 150000);
run.ok(Math.abs(h.deadline - 150000 - left) < 400, 'a host reload keeps the clock');
run.done();
