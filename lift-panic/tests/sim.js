import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
const human = (R, s, p, pub, pv, now) => {
  if (pub.stage === 'choose' && pub.wait.includes(p.id) && Math.random() < 0.08) R.act(s, p.id, { a: 'go', off: Math.random() < 0.18 }, now);
  if (pub.stage === 'choose' && pv.pick && Math.random() < 0.01) R.act(s, p.id, { a: 'undo' }, now);
  if (Math.random() < 0.02) R.act(s, p.id, { a: 'shake' }, now);
  if (['drop', 'home'].includes(pub.stage) && Math.random() < 0.1) R.act(s, p.id, { a: 'ready' }, now);
};
const probe = (ok, s, pub) => { ok(!('pick' in pub) && !('deck' in pub), 'leak'); ok(pub.held >= 0 && pub.rest >= 0, 'loot'); };
const run = runKit(R, { modes: { normal: {}, calm: { risk: 'calm', rides: 2 }, wild: { risk: 'wild', rides: 5, timer: 8 } }, sizes: (process.argv[3] || '3,6,14,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe });
const sum = {};
const plans = { 2: 0, 4: 0, 6: 0, 9: 0, bot: 0 };
let floors = 0; let drops = 0; let rides = 0;
for (let g = 0; g < 500; g++) {
  const s = R.newGame('2');
  Object.keys(plans).forEach((id) => R.addPlayer(s, { id: id === 'bot' ? 'bot1x' : id, name: id, emoji: 'x', color: '#000000', bot: id === 'bot' }));
  let now = 1; let last = '';
  R.startGame(s, now);
  while (s.phase === 'play') {
    now += 3500;
    if (s.stage === 'choose') for (const id of ['2', '4', '6', '9']) if (s.inside.includes(id)) R.act(s, id, { a: 'go', off: s.floor >= Number(id) }, now);
    ['2', '4', '6', '9'].forEach((id) => R.act(s, id, { a: 'ready' }, now));
    if (['drop', 'home'].includes(s.stage) && last !== s.ride + s.stage) { last = s.ride + s.stage; rides++; floors += s.floor; if (s.stage === 'drop') drops++; }
    R.tick(s, now);
  }
  s.players.forEach((p) => { sum[p.id] = (sum[p.id] || 0) + p.score / 500; });
}
console.log('mean score by plan', Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v.toFixed(1)])), 'mean floors', (floors / rides).toFixed(1), 'drops', (drops / rides).toFixed(2));
run.ok(sum.bot1x > 0.8 * Math.max(...Object.values(sum)), 'a careful plan should hold its own');
run.done();
