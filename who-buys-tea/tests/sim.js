import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
const human = (R, s, p, pub, pv, now) => {
  if (Math.random() > 0.06) return;
  if (pub.stage === 'reveal') { R.act(s, p.id, { a: 'ready' }, now); return; }
  if (pub.stage === 'race') R.act(s, p.id, { a: 'cheer' }, now);
  if (pub.stage === 'cups') R.act(s, p.id, { a: 'cup', i: Math.random() < 0.2 ? Math.floor(Math.random() * pub.cups.length) : pub.cups.findIndex((c, i) => c === 0 && !Object.values(pub.own).includes(i)) }, now);
  if (pub.stage === 'straw') R.act(s, p.id, { a: 'straw', to: Math.random() < 0.5 ? 'keep' : pub.in[Math.floor(Math.random() * pub.in.length)] }, now);
  if (pub.stage === 'pour') R.act(s, p.id, { a: 'pour', v: 30 + Math.random() * 80 }, now);
};
const probe = (ok, s, pub, pv, p) => {
  if (pub.stage === 'cups') ok(!pub.cups.includes(1), 'cold cup leaked');
  if (pub.stage === 'straw') ok(!pub.len && !pub.was, 'straw leaked');
  if (pub.stage === 'pour') ok(!pub.pour, 'pour leaked');
  if (pub.stage === 'cups') { const o = Object.values(pub.own); ok(new Set(o).size === o.length, 'cup taken twice'); }
};
const modes = {}; for (const m of R.MODES) { modes[m] = { mode: m }; modes[m + '3'] = { mode: m, pay: 3 }; }
const run = runKit(R, { modes, sizes: (process.argv[3] || '2,5,12,40').split(',').map(Number), games: Number(process.argv[2] || 6), human, probe });
for (const [k, v] of Object.entries(run.sum)) for (const s of v.x) run.ok(s.result.pay.length === Math.min(k.includes('3 ') ? 3 : 1, s.in.length - 1), `payer count ${k} ${s.result.pay.length}`);
const paid = {};
for (let g = 0; g < 4000; g++) {
  const s = R.newGame('a'); ['a', 'b', 'c', 'd'].forEach((id) => R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000', bot: true }));
  R.sanitizeSettings(s.settings, { mode: R.MODES[g % 3] }); let now = 1; R.startGame(s, now);
  while (s.phase === 'play') { now += 400; R.tick(s, now); }
  const k = R.MODES[g % 3]; (paid[k] ||= {})[s.result.pay[0]] = (paid[k][s.result.pay[0]] || 0) + 1;
}
for (const [k, v] of Object.entries(paid)) { console.log(k, v); const t = Object.values(v).reduce((a, b) => a + b, 0); run.ok(Object.values(v).length === 4 && Object.values(v).every((n) => Math.abs(n / t - 0.25) < 0.06), `${k} is not fair`); }
for (let g = 0; g < 200; g++) {
  const s = R.newGame('a'); ['a', 'b', 'c', 'd'].forEach((id) => R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' }));
  R.sanitizeSettings(s.settings, { mode: 'cups', pay: 3 }); R.startGame(s, 1); R.removePlayer(s, 'd', 2);
  ['a', 'b', 'c'].forEach((id) => R.act(s, id, { a: 'cup', i: s.cups.findIndex((c, i) => !c.gone && !Object.values(s.own).includes(i)) }, 3));
  run.ok(s.pay.length === 2, 'someone goes free after a player leaves');
}
run.done();
