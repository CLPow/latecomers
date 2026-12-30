import { readFileSync } from 'node:fs';
import { newGame, addPlayer, startGame, tick, botStep, setConnected, removePlayer, setRando, swapHand, backToLobby, resumeClock } from '../js/rules.js';
import { buildLibrary, catalogue, presetPacks } from '../js/cards.js';

const path = process.argv[2];
const dataset = path ? JSON.parse(readFileSync(path, 'utf8')) : null;
const cat = catalogue(dataset);

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function play(n, preset, opts = {}) {
  const s = newGame('p0');
  s.settings.packs = presetPacks(cat, preset);
  Object.assign(s.settings, opts);
  for (let i = 0; i < n; i++) addPlayer(s, { id: 'p' + i, name: 'Bot ' + i, bot: true });
  if (opts.rando) setRando(s, true);
  const lib = buildLibrary(dataset, s.settings.packs);
  let now = 0;
  startGame(s, lib, rnd, now);
  let steps = 0;
  const picks = new Set();
  while (s.phase !== 'over' && steps < 20000) {
    steps++;
    now += 1000;
    if (s.black) picks.add(s.black.pick);
    if (!botStep(s, rnd, now)) tick(s, rnd, now);
    if (steps % 97 === 0) setConnected(s, 'p' + (1 + (steps % (n - 1))), false, now);
    if (steps % 101 === 0) setConnected(s, 'p' + (1 + ((steps - 4) % (n - 1))), true, now);
    if (steps === 500 && n > 4) removePlayer(s, 'p' + (n - 1), rnd, now);
    if (steps % 53 === 0) swapHand(s, 'p2', rnd);
    for (const [pid, h] of Object.entries(s.hands)) if (new Set(h).size !== h.length) throw new Error('duplicate card in hand of ' + pid);
    if (s.phase === 'wait') throw new Error('stuck waiting with ' + s.players.filter((p) => p.on).length + ' online');
  }
  if (s.phase !== 'over') throw new Error(`game did not finish (${n} players, ${preset}) phase=${s.phase}`);
  const top = [...s.players].sort((a, b) => b.score - a.score)[0];
  console.log(`${String(n).padStart(2)} players, ${preset.padEnd(8)} rounds=${String(s.round).padStart(3)} winner=${top.name} (${top.score}) picks=${[...picks].sort()} lib=${lib.white.length}w/${lib.black.length}b`);
}

const presets = dataset ? ['starter', 'base', 'official', 'all'] : ['starter'];
for (const preset of presets) for (const n of [3, 8, 25, 50]) play(n, preset, { goal: n > 20 ? 4 : 6, blanks: 5, rando: n === 3 });
play(50, 'starter', { goal: 30, hand: 12 });
{
  const s = newGame('p0');
  for (let i = 0; i < 4; i++) addPlayer(s, { id: 'p' + i, name: 'P' + i });
  startGame(s, buildLibrary(null, ['s']), rnd, 1000);
  const { judge, round } = s;
  setConnected(s, judge, false, 2000);
  tick(s, rnd, 5000);
  if (s.judge !== judge || s.round !== round) throw new Error('a judge reload lost the round');
  addPlayer(s, { id: judge });
  tick(s, rnd, 20000);
  if (s.round !== round) throw new Error('the judge came back but the round was skipped');
  setConnected(s, judge, false, 21000);
  tick(s, rnd, 31000);
  if (s.round !== round + 1 || !s.note) throw new Error('an absent judge should skip the round with a note');
}
{
  const want = (ok, why) => { if (!ok) throw new Error(why); };
  const game = (n) => { const s = newGame('p0'); for (let i = 0; i < n; i++) addPlayer(s, { id: 'p' + i, name: 'P' + i }); return s; };
  const lib = buildLibrary(null, ['s']);
  for (const fix of ['bot', 'rando']) {
    const s = game(3);
    startGame(s, lib, rnd, 1000);
    removePlayer(s, s.judge, rnd, 1000);
    tick(s, rnd, 1200);
    want(s.phase === 'wait', 'two players should wait');
    if (fix === 'bot') addPlayer(s, { id: 'botx', name: 'Bot', bot: true });
    else setRando(s, true);
    tick(s, rnd, 1400);
    want(s.phase === 'submit', fix + ' joined but the room kept waiting');
  }
  let s = game(4);
  startGame(s, lib, rnd, 1000);
  setConnected(s, 'p3', false, 2000);
  setConnected(s, 'p0', false, 2000);
  backToLobby(s);
  want(s.players.map((p) => p.id).join() === 'p0,p1,p2', 'the lobby kept a dropped player or lost the host');
  s = game(4);
  s.settings.submitSecs = 30;
  startGame(s, lib, rnd, 1000);
  resumeClock(s, 900000);
  tick(s, rnd, 929000);
  want(s.phase === 'submit' && !s.subs.length, 'a resumed room played cards at once');
  tick(s, rnd, 930000);
  want(s.phase === 'judge', 'the resumed clock never ran out');
}
for (const crude of [false, true]) {
  const lib = buildLibrary(dataset, presetPacks(cat, 'zh'), crude);
  console.log('zh', crude ? 'crude' : 'default', lib.white.length, lib.black.length);
}
for (const n of [3, 20, 50]) play(n, 'zh', { goal: 5 });
if (dataset) {
  const slur = /nigg|faggot|retard|bestial|auschwitz/i;
  const off = buildLibrary(dataset, cat.packs.map((p) => p.id));
  if ([...off.white, ...off.black.map((b) => b.text)].some((x) => slur.test(x))) throw new Error('crude cards in the default deck');
}
console.log('ok');
