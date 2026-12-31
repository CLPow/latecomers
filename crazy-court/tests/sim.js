import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';

const human = (R, s, p, pub, pv, now) => {
  const r = Math.random();
  const k = pub.law?.indexOf(p.id);
  if (pub.stage === 'case' && k >= 0) { if (r < 0.03) R.act(s, p.id, { a: 'begin' }, now); else if (r < 0.034) R.act(s, p.id, { a: 'skip' }, now); }
  if (pub.stage === 'speech' || pub.stage === 'final') {
    if (k === pub.side) { if (r < 0.04) R.act(s, p.id, { a: 'go' }, now); else if (r < 0.1) R.act(s, p.id, { a: 'show', i: pv.hand[0] }, now); else if (r < 0.13) R.act(s, p.id, { a: 'say', x: ['hello', '', 'x'.repeat(400)][Math.floor(Math.random() * 3)] }, now); else if (r < 0.15) R.act(s, p.id, { a: 'rest' }, now); }
    else if (k >= 0) { if (r < 0.01) R.act(s, p.id, { a: 'object' }, now); } else if (r < 0.1) R.act(s, p.id, { a: 'noise', k: R.NOISE[Math.floor(Math.random() * 3)] }, now);
  }
  if ((pub.stage === 'twist' || pub.stage === 'vote') && r < 0.1) R.act(s, p.id, { a: 'vote', v: Math.floor(Math.random() * 4) }, now);
  if (pub.stage === 'reveal' && r < 0.1) R.act(s, p.id, { a: 'ready' }, now);
};
const probe = (ok, s, pub, pv, p) => {
  if (!pub.law || pub.phase !== 'play') return;
  ok(pub.law[0] !== pub.law[1], 'one person on both sides');
  ok(!('hands' in pub) && !('votes' in pub), 'secrets leak');
  ok(s.law.every((id) => s.votes[id] == null) || s.stage === 'case', 'a lawyer voted');
  ok(pub.table.every((t) => new Set(t).size === t.length && t.length <= 4), 'evidence twice');
  if (pub.stage === 'reveal') ok(pub.out.tally[0] + pub.out.tally[1] === Object.keys(pub.out.votes).length, 'votes do not add up');
};
const run = runKit(R, { modes: { normal: {}, timed: { timer: 30, rounds: 2 }, long: { rounds: 8 } }, sizes: (process.argv[3] || '3,5,10,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe, stuckMs: 240000 });
for (const [k, list] of Object.entries({ case: R.CASES, item: R.ITEMS, line: R.LINES, closer: R.CLOSERS })) {
  run.ok(list.every((x) => x.zh && x.en), k + ' missing a language');
  run.ok(new Set(list.map((x) => x.en)).size === list.length && new Set(list.map((x) => x.zh)).size === list.length, k + ' repeats');
}
const s = R.newGame('h');
for (let i = 0; i < 6; i++) R.addPlayer(s, { id: i ? 'q' + i : 'h', name: 'x', emoji: 'x', color: '#000000' });
s.settings.rounds = 3;
R.startGame(s, 1);
const seen = [];
for (let now = 1, g = 0; s.phase === 'play' && g < 9999; g++) { now += 500; if (s.stage === 'case') { if (seen.length < 2 * s.no) seen.push(...s.law); R.act(s, s.law[0], { a: 'begin' }, now); } else if (s.stage === 'speech' || s.stage === 'final') { R.act(s, s.law[s.side], { a: 'go' }, now); R.act(s, s.law[s.side], { a: 'rest' }, now); } else if (s.stage !== 'reveal') R.jurors(s).forEach((id) => R.act(s, id, { a: 'vote', v: 0 }, now)); else s.players.forEach((p) => R.act(s, p.id, { a: 'ready' }, now)); R.tick(s, now); }
run.ok(new Set(seen).size === 6, 'six players, three cases: everyone is a lawyer once ' + seen);
console.log('cases', R.CASES.length, 'evidence', R.ITEMS.length);
run.done();
