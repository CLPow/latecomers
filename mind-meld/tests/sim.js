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
  const B = game(4);
  const old = key(B);
  for (const id of ['p0', 'p1', 'p2']) act(B, id, { a: 'answer', text: 'cat', mk: old });
  ok(act(B, 'p0', { a: 'next', mk: old }) === null && B.g.phase === 'groups', 'the host can close a prompt');
  act(B, 'p0', { a: 'next' });
  act(B, 'p0', { a: 'next' });
  ok(act(B, 'p3', { a: 'answer', text: 'cat', mk: old }) === 'not-now' && !B.g.answers.p3, 'a late answer is refused');
  ok(!act(B, 'p3', { a: 'answer', text: 'cat', mk: key(B) }) && !act(B, 'p2', { a: 'answer', text: 'cat' }), 'new and old pages can answer');
}
for (const [ui, lang, zh] of [['en', 'auto', false], ['zh', 'auto', true], ['zh', 'en', false], ['en', 'zh', true]]) {
  const B = X.newBox('p0');
  B.ui = ui;
  B.lang = lang;
  for (let i = 0; i < 12; i++) X.addPlayer(B, { id: 'p' + i, name: 'P' + i, bot: i > 0 }, now);
  X.startGame(B, now);
  X.tick(B, now);
  wait(B, 11000);
  const seen = /[\u3400-\u9fff]/.test(Object.values(B.g.answers).join(''));
  ok(!seen || zh, `bots answer in the room language (${ui}, ${lang})`);
}

if (bad) process.exit(1);
sim(rules);
