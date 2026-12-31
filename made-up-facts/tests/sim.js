import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';

const human = (R, s, p, pub, pv, now) => {
  const r = Math.random();
  if (pub.stage === 'write' && !pv.lie && r < 0.05) R.act(s, p.id, { a: 'lie', x: ['a tin of beans', 'His hat', '', 'x'.repeat(200), '一只鸭子', R.FACTS.find((f) => f.id === s.fact).en.a][Math.floor(Math.random() * 6)] }, now);
  if (pub.stage === 'write' && pv.lie && r < 0.01) R.act(s, p.id, { a: 'undo' }, now);
  if (pub.stage === 'pick' && r < 0.08) R.act(s, p.id, { a: 'pick', i: Math.floor(Math.random() * 10) }, now);
  if (pub.stage === 'reveal' && r < 0.05) R.act(s, p.id, { a: 'like', i: Math.floor(Math.random() * 10) }, now);
  if (pub.stage === 'reveal' && r > 0.9) R.act(s, p.id, { a: 'ready' }, now);
};
const probe = (ok, s, pub, pv, p) => {
  if (pub.stage === 'write') { const f = R.FACTS.find((x) => x.id === s.fact)[s.settings.lang]; ok(!JSON.stringify({ ...pub, players: 0 }).includes(JSON.stringify(f.a)) && pub.tables.every((g) => !g.opts.length), 'answers leak while writing ' + f.id + JSON.stringify(pub).slice(0, 700)); }
  if (pub.stage === 'pick') {
    ok(pub.tables.every((g) => g.opts.every((o) => !('real' in o) && !('by' in o))), 'truth leaks while picking');
    for (const g of s.groups) {
      ok(g.opts.length >= 4 && g.opts.length <= 10, `options ${g.opts.length}`);
      ok(new Set(g.opts.map((o) => R.plain(o.x))).size === g.opts.length, 'same answer twice');
      ok(g.opts.filter((o) => o.real).length === 1, 'one truth');
    }
    const g = R.groupOf(s, p.id);
    if (g && s.picks[p.id] != null) ok(!g.opts[s.picks[p.id]].by.includes(p.id), 'voted for own');
  }
};
const modes = { normal: {}, quick: { rounds: 3, timer: 45, lang: 'zh' }, long: { rounds: 8, topic: 'life', lang: 'en' } };
const run = runKit(R, { modes, sizes: (process.argv[3] || '3,6,9,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe, stuckMs: 240000 });
const ids = new Set();
for (const f of R.FACTS) {
  run.ok(!ids.has(f.id), 'id ' + f.id); ids.add(f.id);
  run.ok(Object.values(R.TOPICS).flat().includes(f.t), 'topic ' + f.t);
  for (const L of ['en', 'zh']) {
    const x = f[L];
    run.ok(x.q.split('____').length === 2, `blank ${f.id} ${x.q}`);
    run.ok(x.d.length === 4 && x.n, `decoys ${f.id}`);
    run.ok([x.a, ...x.d].every((v) => v && v.length <= R.LIE), `long ${f.id} ${[x.a, ...x.d].find((v) => v.length > R.LIE)}`);
    run.ok(x.d.every((d, i) => !R.near(d, x.a) && x.d.every((e, j) => i === j || !R.near(d, e))), `decoy repeats ${f.id} ${L}`);
  }
}
run.ok(R.near('The grumpy barber', 'grumpy barber') && R.near('umbrela', 'umbrella') && !R.near('cat', 'bat') && !R.near('12 men', '13 men'), 'matching');
const s = R.newGame('h');
for (let i = 0; i < 4; i++) R.addPlayer(s, { id: i ? 'b' + i : 'h', name: 'x', emoji: 'x', color: '#000000', bot: i > 0 });
s.settings.topic = 'life';
const pool = R.FACTS.filter((f) => R.TOPICS.life.includes(f.t)).length;
const got = [];
let now = 1;
while (got.length < pool) { R.startGame(s, now); while (s.phase === 'play' && got.length < pool) { if (got[got.length - 1] !== s.fact) got.push(s.fact); now += 1000; if (s.stage === 'write') R.act(s, 'h', { a: 'lie', x: 'zzz' }, now); if (s.stage === 'pick') R.act(s, 'h', { a: 'pick', i: Math.floor(Math.random() * 6) }, now); if (s.stage === 'reveal') R.act(s, 'h', { a: 'ready' }, now); R.tick(s, now); } if (s.phase !== 'over') break; }
run.ok(new Set(got).size === pool, 'a fact came back before the pack ran out');
console.log('facts', R.FACTS.length);
run.done();
