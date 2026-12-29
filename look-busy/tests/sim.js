import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
const human = (R, s, p, pub, pv, now) => {
  if (pub.stage === 'pick' && !pv.pick && Math.random() < 0.05) {
    const c = R.MOVES[Math.floor(Math.random() * 4)];
    R.act(s, p.id, { a: 'pick', c, to: s.players[Math.floor(Math.random() * s.players.length)].id }, now);
  }
  if (pub.stage === 'pick' && pv.pick && Math.random() < 0.01) R.act(s, p.id, { a: 'undo' }, now);
  if (pub.stage === 'door' && Math.random() < 0.1) R.act(s, p.id, { a: 'ready' }, now);
};
const probe = (ok, s, pub) => {
  if (pub.stage !== 'pick') return;
  ok(!('pick' in pub) && !('deck' in pub), 'pick leaked');
  ok(pub.boss + pub.calm === s.deck.length, 'deck count');
};
const modes = { normal: {}, calm: { boss: 'calm', hours: 5 }, strict: { boss: 'strict', hours: 10, timer: 10 }, plain: { cards: false } };
const run = runKit(R, { modes, sizes: (process.argv[3] || '3,5,12,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe });
const wins = { work: 0, slack: 0, mix: 0 };
for (let g = 0; g < 400; g++) {
  const s = R.newGame('h');
  ['work', 'slack', 'mix'].forEach((id) => R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' }));
  R.sanitizeSettings(s.settings, { cards: false });
  let now = 1;
  R.startGame(s, now);
  while (s.phase === 'play') {
    now += 6000;
    if (s.stage === 'pick') { const p = s.deck.reduce((a, b) => a + b, 0) / s.deck.length; R.act(s, 'work', { a: 'pick', c: 'work' }, now); R.act(s, 'slack', { a: 'pick', c: 'slack' }, now); R.act(s, 'mix', { a: 'pick', c: p < 0.38 ? 'slack' : 'work' }, now); }
    ['work', 'slack', 'mix'].forEach((id) => R.act(s, id, { a: 'ready' }, now));
    R.tick(s, now);
  }
  const top = Math.max(...s.players.map((p) => p.score));
  s.players.filter((p) => p.score === top).forEach((p) => { wins[p.id]++; });
}
console.log('strategy wins', wins);
run.ok(wins.mix > wins.work && wins.mix > wins.slack * 0.7, 'counting the boss cards should pay');
run.ok(wins.work > 30 && wins.slack > 30, 'one plan never wins');
run.done();
