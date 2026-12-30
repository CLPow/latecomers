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
  const B = game(2, { max: 1000, cards: false });
  Object.assign(B.g, { cur: 'p0', bomb: 500, lo: 0, hi: 1001 });
  const old = key(B);
  ok(!act(B, 'p0', { a: 'guess', n: 10, mk: old }), 'a fresh guess counts');
  act(B, 'p1', { a: 'guess', n: 20, mk: key(B) });
  ok(act(B, 'p0', { a: 'guess', n: 500, mk: old }) === 'not-now' && B.g.phase === 'turn', 'a late guess is refused');
  ok(!act(B, 'p0', { a: 'guess', n: 30 }), 'a guess without a key still counts');
  for (let n = 31; n < 60; n++) act(B, B.g.cur, { a: 'guess', n });
  ok(X.publicView(B).g.moves === 32, 'moves keep counting past the log limit');
}
{
  const B = X.newBox('p0');
  for (const id of ['p0', 'p1', 'p2', 'p3']) X.addPlayer(B, { id, name: id }, now);
  X.P(B, 'p1').score = 7;
  X.P(B, 'p2').score = 4;
  X.P(B, 'p3').score = 9;
  X.parkPlayer(B, 'p1');
  ok(X.addPlayer(B, { id: 'p1', name: 'p1' }, now).score === 7, 'score survives a drop in the lobby');
  X.setConnected(B, 'p2', false, now);
  X.backToLobby(B);
  ok(!X.P(B, 'p2') && X.addPlayer(B, { id: 'p2', name: 'p2' }, now).score === 4, 'score survives a drop during a game');
  X.removePlayer(B, 'p3', now);
  ok(X.addPlayer(B, { id: 'p3', name: 'p3' }, now).score === 0, 'a removed player starts at zero');
  X.parkPlayer(B, 'p1');
  X.resetScores(B);
  ok(X.addPlayer(B, { id: 'p1', name: 'p1' }, now).score === 0, 'reset clears saved scores');
  X.parkPlayer(B, 'p2');
  X.resetScores(B);
  X.P(B, 'p1').score = 3;
  X.parkPlayer(B, 'p1');
  X.addPlayer(B, { id: 'bot1', name: 'Bot 1', bot: true }, now);
  X.startGame(B, now);
  ok(X.addPlayer(B, { id: 'p1', name: 'p1' }, now).score === 3 && B.g.ids.includes('p1'), 'score survives taking a bot seat');
}

if (bad) process.exit(1);
sim(rules);
