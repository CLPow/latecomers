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

for (let i = 0; i < 40; i++) {
  const B = game(4, { picker: 'wheel' });
  const gone = B.g.ids.find((x) => x !== B.g.spinner && x !== 'p0');
  X.setConnected(B, gone, false, now - 20000);
  B.g.picked = Object.fromEntries(B.g.ids.map((x) => [x, x === gone ? 0 : 1]));
  act(B, B.g.spinner, { a: 'spin' });
  ok(B.g.target !== gone && B.g.target !== B.g.spinner, 'the wheel skips absent players');
}
{
  const B = game(3, { picker: 'wheel' });
  const old = key(B);
  ok(!act(B, B.g.spinner, { a: 'spin', mk: old }), 'a fresh spin counts');
  B.g.round++;
  B.g.phase = 'judge';
  ok(act(B, B.g.ids.find((x) => x !== B.g.target), { a: 'judge', v: 1, mk: old }) === 'not-now', 'a late judge vote is refused');
}

if (bad) process.exit(1);
sim(rules);
