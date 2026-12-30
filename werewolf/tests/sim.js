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

const role = (B, r) => B.g.ids.filter((x) => B.g.roles[x] === r);
for (const stage of ['enlist', 's-speak']) for (const calm of [true, false]) {
  const B = game(12, { sheriff: true });
  const g = B.g;
  const [hunter] = role(B, 'hunter');
  const wolves = role(B, 'wolf');
  wait(B, 60000);
  for (let i = 0; i < 9 && g.phase !== 'enlist'; i++) {
    if (g.phase === 'n-wolf') for (const w of wolves) act(B, w, { a: 'kill', target: calm ? null : hunter, lock: true });
    if (g.phase !== 'enlist') wait(B, 60000);
  }
  if (stage === 's-speak') {
    for (const w of wolves.slice(0, 2)) act(B, w, { a: 'enlist', on: true });
    wait(B, 15100);
  }
  ok(g.phase === stage && !act(B, wolves[0], { a: 'explode' }) && g.phase === 'boom', `a wolf can explode in ${stage}`);
  ok(X.publicView(B).g.alive.includes(hunter), 'the night deaths stay secret until dawn');
  wait(B, 5100);
  ok(g.phase === 'dawn' && X.publicView(B).g.lastDeaths.join() === (calm ? '' : hunter), 'the night deaths are announced');
  wait(B, 60000);
  if (!calm) {
    ok(g.phase === 'shoot' && g.shooter === hunter, 'the hunter still shoots');
    act(B, hunter, { a: 'shoot', target: wolves[1] });
    ok(!g.alive.includes(wolves[1]), 'the shot lands');
  }
  ok(g.phase.startsWith('n-') && g.day === 2, 'then night falls');
}
{
  const B = game(9, { judge: true }, 'offline');
  const g = B.g;
  wait(B, 60000);
  while (g.phase !== 'n-witch') act(B, 'p0', { a: 'next', host: true });
  const [witch] = role(B, 'witch');
  act(B, 'p0', { a: 'witch', as: 'witch', use: 'poison', target: g.alive.find((x) => x !== witch), host: true });
  ok(!g.potions.poison, 'the judge can enter a potion');
  X.handover(B, now);
  ok(g.judge === 'p0', 'the same host keeps judging');
  B.hostId = 'p1';
  X.handover(B, now);
  ok(!g.judge && g.phase === 'n-all' && g.day === 1 && g.potions.poison, 'a new host restarts the night');
  for (let i = 0; i < 6 && g.phase.startsWith('n-'); i++) wait(B, 120000);
  ok(!g.phase.startsWith('n-'), 'the night ends without a judge');
}
{
  const B = game(9, { voteSecs: 0 });
  const g = B.g;
  wait(B, 60000);
  const old = key(B);
  g.day++;
  ok(act(B, g.alive[0], { a: 'done', mk: old }) === 'not-now' && key(B) !== old, 'a move from yesterday is refused');
}

if (bad) process.exit(1);
sim(rules);
