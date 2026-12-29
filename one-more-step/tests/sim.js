import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
const human = (R, s, p, pub, pv, now) => {
  if (pub.stage === 'dusk') { if (Math.random() < 0.1) R.act(s, p.id, { a: 'ready' }, now); return; }
  if (Math.random() > 0.12) return;
  if (pv.st === 'pick') R.act(s, p.id, { a: 'step', i: Math.floor(Math.random() * 3) }, now);
  else if (pv.st === 'roll') R.act(s, p.id, { a: pv.bust > 20 || Math.random() < 0.2 ? 'camp' : 'roll' }, now), R.act(s, p.id, { a: 'roll' }, now);
};
const probe = (ok, s, pub, pv, p) => {
  const x = s.c?.[p.id]; if (!x || pub.phase !== 'play') return;
  ok(Object.keys(x.up).length <= 3, 'three climbers');
  for (const c of R.COLS) ok((x.camp[c] || 0) <= R.lenOf(s.settings, c) && (x.up[c] || 0) <= R.lenOf(s.settings, c), 'above the top');
  ok(!pv.opts || pv.opts.every((o) => o.go.every((c) => o.s.includes(c))), 'pairs');
};
const run = runKit(R, { modes: { hill: {}, peak: { hill: 'peak' }, quick: { goal: 2, timer: 30 } }, sizes: (process.argv[3] || '2,4,7,20,40').split(',').map(Number), games: Number(process.argv[2] || 2), human, probe });
const s = R.newGame('a'); R.addPlayer(s, { id: 'a', name: 'a', emoji: 'x', color: '#000000' }); R.addPlayer(s, { id: 'b', name: 'b', emoji: 'x', color: '#000000' }); R.startGame(s, 1);
const x = s.c.a;
run.ok(Math.round(R.bustChance(s, x) * 100) === 0, 'free start never falls');
x.up = { 6: 1, 7: 1, 8: 1 }; run.ok(Math.abs(R.bustChance(s, x) - 0.08) < 0.005, '6 7 8 falls 8%');
x.up = { 2: 1, 3: 1, 12: 1 }; run.ok(Math.abs(R.bustChance(s, x) - 0.56) < 0.01, '2 3 12 falls 56%');
for (const [k, v] of Object.entries(run.sum)) console.log(k, 'days', (v.x.reduce((a, q) => a + q.day, 0) / v.g).toFixed(1), 'top', Math.max(...v.x.map((q) => Math.max(...q.players.map((p) => p.score)))));
run.done();
