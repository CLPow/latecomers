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

const voteOut = (B, who) => {
  act(B, 'p0', { a: 'next' });
  for (const x of [...B.g.alive]) if (B.g.phase === 'vote') act(B, x, { a: 'vote', target: x === who ? B.g.alive.find((y) => y !== who) : who });
  wait(B, 6100);
};
for (const right of [true, false]) {
  const B = game(8, { blanks: 1, uc: 1 });
  const of = (r) => B.g.ids.find((x) => B.g.roles[x] === r);
  wait(B, 12100);
  voteOut(B, of('uc'));
  voteOut(B, of('blank'));
  ok(B.g.phase === 'guess', 'the last blank out still gets a guess');
  act(B, of('blank'), { a: 'guess', text: right ? B.g.civ.en : 'zzzz' });
  wait(B, 100);
  ok(B.result?.win === (right ? 'odd' : 'civ'), 'the guess decides the game');
}
{
  const B = game(6, { uc: 1 });
  wait(B, 12100);
  voteOut(B, B.g.ids.find((x) => B.g.roles[x] === 'uc'));
  ok(B.result?.win === 'civ', 'civilians win at once without a blank');
}
{
  const B = game(5);
  wait(B, 12100);
  const keys = [];
  let old;
  for (let i = 0; i < 2; i++) {
    act(B, 'p0', { a: 'next' });
    keys.push(X.publicView(B).g.hurryKey);
    if (i) ok(act(B, 'p1', { a: 'vote', target: 'p0', mk: old }) === 'not-now', 'a late vote is refused');
    old = key(B);
    for (const x of [...B.g.alive]) act(B, x, { a: 'vote', target: 'x', mk: old });
    wait(B, 6100);
  }
  ok(keys[0] && keys[1] && keys[0] !== keys[1], 'each vote can be hurried');
}

if (bad) process.exit(1);
sim(rules);
