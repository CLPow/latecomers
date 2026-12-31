import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';

const human = (R, s, p, pub, pv, now) => {
  const r = Math.random();
  if (pub.stage === 'pick' && pv.hand && r < (pv.pick ? 0.01 : 0.06)) {
    const h = pv.hand;
    const any = () => h[Math.floor(Math.random() * h.length)];
    R.act(s, p.id, { a: 'pick', c: r < 0.004 ? [any(), any()] : r < 0.006 ? ['nope.1'] : R.choose(s, p.id) }, now);
  }
  if (pub.stage === 'score' && r < 0.1) R.act(s, p.id, { a: 'ready' }, now);
};
const probe = (ok, s, pub, pv, p) => {
  if (pub.phase !== 'play') return;
  const ids = s.tables[0].seats;
  ok(!('hands' in pub) && !('pick' in pub), 'hands leak');
  if (pub.stage === 'pick') ok(!pub.took && !JSON.stringify(pub).includes('.'.concat(String(s.hands[ids[0]][0]).split('.')[1], '"')), 'plate id leak');
  ok(new Set(ids).size === ids.length && ids.every((id) => R.P(s, id)), 'ring broken');
  ok(!pv.hand || pv.hand === s.hands[p.id], 'wrong hand');
  if (pub.stage === 'score') { ids.forEach((id) => { const { sum, ...x } = pub.rows[id] || { sum: 0 }; ok(Object.values(x).reduce((a, b) => a + b, 0) === sum, 'row sum'); }); return; }
  const held = ids.reduce((a, id) => a + (pub.stage === 'reveal' ? R.leftOf(s, id) : s.hands[id]).length + s.tab[id].length, 0);
  ok(held === s.total, `plates ${held} of ${s.total} ${pub.stage}`);
  ok(ids.every((id) => s.hands[id].length === s.size - s.turn), 'uneven hands');
};
const run = runKit(R, { modes: { normal: {}, short: { rounds: 1 }, timed: { rounds: 2, timer: 15 } }, sizes: (process.argv[3] || '2,3,5,12,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe });
const T = (o) => R.tally(o, Object.keys(o), 'a');
const eq = (a, b, m) => run.ok(a === b, `${m}: ${a} not ${b}`);
eq(T({ a: ['prawn', 'prawn', 'prawn'], b: [] }).prawn, 5, 'three prawns');
eq(T({ a: ['trio', 'trio', 'trio', 'trio'], b: [] }).trio, 10, 'four trios');
eq(T({ a: Array(6).fill('dumpling'), b: [] }).dumpling, 15, 'six dumplings');
eq(T({ a: ['sauce', 'tuna', 'egg'], b: [] }).nigiri, 7, 'sauce doubles one');
eq(T({ a: ['tuna', 'sauce'], b: [] }).nigiri, 3, 'sauce too late');
eq(T({ a: ['r3'], b: ['r2'] }).roll, 5, 'rolls for two');
eq(T({ a: ['r2'], b: ['r1', 'r1'], c: ['r1'] }).roll, 4, 'one tie one win');
eq(T({ a: [], b: [], c: [] }).roll, 0, 'no rolls');
eq(R.cakePts({ a: 2, b: 1 }, ['a', 'b', 'c'], 'a'), 6, 'cakes');
const wins = { good: 0, dull: 0 };
for (let g = 0; g < 300; g++) {
  const s = R.newGame('h');
  ['good', 'dull', 'x', 'y'].forEach((id) => R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' }));
  let now = 1;
  R.startGame(s, now);
  while (s.phase === 'play') {
    now += 30000;
    if (s.stage === 'pick') for (const id of ['good', 'dull', 'x', 'y']) R.act(s, id, { a: 'pick', c: id === 'good' ? R.choose(s, id, 0.3) : [s.hands[id][0]] }, now);
    R.tick(s, now);
  }
  wins[s.players[0].score > s.players[1].score ? 'good' : 'dull']++;
}
console.log('choosing against first plate', wins);
run.ok(wins.good > 240, 'choosing well should pay');
run.done();
