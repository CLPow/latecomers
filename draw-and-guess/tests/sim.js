import { sim } from '../../tools/party-sim.js';
import { setup } from '../../shared/party/game.js';
import * as X from '../../shared/party/box.js';
import * as rules from '../js/rules.js';

setup({ rules, id: rules.id });
let bad = 0;
let now = 1e9;
const ok = (cond, what) => { if (!cond) { console.log('check failed:', what); bad++; } };
const game = (n, set = {}, mode = 'online') => {
  const B = X.newBox('p0');
  X.setSettings(B, { mode, set });
  for (let i = 0; i < n; i++) X.addPlayer(B, { id: 'p' + i, name: 'P' + i }, now);
  const err = X.startGame(B, now);
  if (err) throw new Error(err);
  return B;
};
const act = (B, id, m) => X.act(B, id, m, now);
const wait = (B, ms) => { now += ms; X.tick(B, now); };
const key = (B) => X.publicView(B).g.moveKey;

{
  const B = game(3);
  act(B, B.g.drawer, { a: 'choose', k: 0 });
  X.setConnected(B, B.g.drawer, false, now - 20000);
  wait(B, 250);
  ok(B.g.phase === 'reveal' && X.publicView(B).g.dpts === 0, 'no points for a drawer who dropped');
}
for (const [score, winners, pts] of [
  [{ p0: 100, p1: 100, p2: 50 }, 'p0,p1', '5,5,2'],
  [{ p0: 0, p1: 0, p2: 0 }, '', '0,0,0'],
  [{ p0: 10, p1: 30, p2: 20 }, 'p1', '2,5,3'],
]) {
  const B = game(3);
  Object.assign(B.g, { score, turn: 99, phase: 'reveal', deadline: now });
  wait(B, 0);
  ok(B.result.winners.join() === winners && ['p0', 'p1', 'p2'].map((x) => B.result.pts[x]).join() === pts, `ranking ${JSON.stringify(score)}`);
}
{
  const B = game(3);
  X.addPlayer(B, { id: 'late', name: 'Late' }, now);
  ok(B.g.drawers.at(-1) === 'late' && B.g.drawers.length === 4, 'a late joiner draws last');
  const C = game(4, { drawers: 2 });
  X.addPlayer(C, { id: 'late', name: 'Late' }, now);
  ok(C.g.drawers.length === 2, 'a set number of drawers stays');
}
{
  const B = game(2);
  const old = key(B);
  wait(B, 13000);
  ok(B.g.phase === 'draw' && !act(B, B.g.ids.find((x) => x !== B.g.drawer), { a: 'guess', text: 'zzz', mk: old }), 'a guess counts within the turn');
  for (let i = 0; i < 9 && !(B.g.turn === 1 && B.g.phase === 'draw'); i++) wait(B, 81000);
  ok(B.g.phase === 'draw' && act(B, B.g.ids.find((x) => x !== B.g.drawer), { a: 'guess', text: 'zzz', mk: old }) === 'not-now', 'a guess for the last drawing is refused');
}

if (bad) process.exit(1);
sim(rules);
