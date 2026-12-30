import * as R from '../js/rules.js';

const runs = Number(process.argv[2] || 40);
const mode = process.argv[3] || 'mixed';
const sizes = (process.argv[4] || '2,3,5,8,16,30,40').split(',').map(Number);

let seed = 12345;
const rng = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const origRandom = Math.random;
Math.random = rng;

function settingsFor(i) {
  const pick = (p) => (mode === 'all' ? true : mode === 'none' ? false : rng() < p);
  return {
    packs: { chaos: pick(0.5), mega: pick(0.5), party: true },
    house: { timer: pick(0.3), streak: pick(0.4), sudden: pick(0.3), double: pick(0.3), nohiss: mode === 'all' ? false : pick(0.15) },
    hand: 7, turnSecs: 20, reactSecs: 3, suddenMins: 2,
  };
}

const stats = { games: 0, steps: 0, booms: 0, cools: 0, hisses: 0, crits: 0, holds: 0, minutes: 0, kinds: {} };
let fails = 0;
let late = 0;
for (const n of sizes) {
  for (let r = 0; r < runs; r++) {
    const s = R.newGame('h');
    for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'p' + i, name: 'P' + i, avatar: 0, color: '#fff', bot: true });
    s.settings = settingsFor(r);
    let now = 1_000_000;
    const err = R.startGame(s, rng, now);
    if (err) { console.log('start error', n, err); fails++; continue; }
    const total = R.totalCards(s);
    let steps = 0;
    while (s.phase === 'play' && steps < 200000) {
      now += 250;
      R.botStep(s, now, rng);
      R.tick(s, now, rng);
      steps++;
      if (R.totalCards(s) !== total) { console.log('card leak', n, R.totalCards(s), total, s.stage); fails++; break; }
      if (s.round > 99) break;
    }
    if (s.phase !== 'over') { console.log('stalled', n, s.stage, s.turn, s.deck.length, JSON.stringify(s.settings)); fails++; continue; }
    const winners = s.players.filter((p) => !p.out);
    if (winners.length !== 1 || s.winner !== winners[0].id) { console.log('bad winner', n); fails++; }
    stats.games++;
    stats.steps += steps;
    stats.minutes += (steps * 250) / 60000;
    for (const e of s.log) stats.kinds[e.k] = (stats.kinds[e.k] || 0) + 1;
  }
  console.log(`n=${n}: ok`);
}
for (let r = 0; r < 400; r++) {
  const s = R.newGame('a');
  for (const id of 'abc') R.addPlayer(s, { id, name: id });
  R.startGame(s, rng, 1_000_000);
  const cut = 18 + (r % 12);
  s.discard.push(...s.deck.splice(cut));
  const top = s.deck.slice(0, 3).map((c) => c.i).join();
  const total = R.totalCards(s);
  R.addPlayer(s, { id: 'd', name: 'd' });
  if (!s.order.includes('d')) continue;
  if (s.deck.slice(0, 3).map((c) => c.i).join() !== top) { console.log('late joiner moved the top cards'); fails++; }
  if (R.totalCards(s) !== total + 2) { console.log('late joiner card count', R.totalCards(s), total); fails++; }
  late++;
}
if (!late) { console.log('no late joiner was seated'); fails++; }
const seat = {};
const leaves = {};
for (let r = 0; r < runs * 25; r++) {
  const away = r % 2 === 1;
  const n = 3 + (r % 5);
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'p' + i, name: 'P' + i, avatar: 0, color: '#fff', bot: !away });
  s.settings = settingsFor(r);
  if (away) s.settings.house.timer = false;
  let now = 1_000_000;
  const err = R.startGame(s, rng, now);
  if (err) { console.log('start error', n, err); fails++; continue; }
  if (away) for (const p of s.players) { p.on = false; p.offAt = 0; }
  const total = R.totalCards(s);
  const first = [...s.order];
  let steps = 0;
  let last = 0;
  let since = now;
  while (s.phase === 'play') {
    now += 250;
    steps++;
    if (away && rng() < 0.004) {
      const p = s.players.filter((x) => !x.out)[Math.floor(rng() * s.players.filter((x) => !x.out).length)];
      const who = p.id === s.bomb?.pid ? 'bomb' : p.id === s.turn ? 'turn' : p.id === s.who ? 'who' : 'other';
      leaves[`${s.stage}/${who}`] = (leaves[`${s.stage}/${who}`] || 0) + 1;
      R.removePlayer(s, p.id, now);
      const left = s.players.filter((x) => !x.out).length;
      const bombs = [s.deck, ...Object.values(s.hands)].flat().filter((c) => c.k === 'meltdown' || c.k === 'critical').length + (s.bomb ? 1 : 0);
      if (s.phase === 'play' && bombs < left - 1) { console.log('too few bombs after a leave', bombs, left, s.stage); fails++; }
      if (s.phase === 'play' && s.bomb && !['defuse', 'doom', 'place'].includes(s.stage)) { console.log('orphan bomb', s.stage); fails++; }
    }
    R.botStep(s, now, rng);
    R.tick(s, now, rng);
    if (s.phase === 'play' && R.totalCards(s) !== total) { console.log('card leak with leavers', R.totalCards(s), total, s.stage); fails++; break; }
    if (s.turnId !== last) { last = s.turnId; since = now; }
    if (now - since > 60000) { console.log('stuck with leavers', s.stage, s.turn, s.who); fails++; break; }
  }
  if (s.phase !== 'over') continue;
  R.removePlayer(s, s.winner, now);
  if (!s.winner || !s.players.some((p) => p.id === s.winner && p.place === 1)) { console.log('winner lost after leaving the results'); fails++; }
  if (!away) {
    const e = (seat[n] = seat[n] || { games: 0, min: 0, wins: Array(n).fill(0) });
    e.games++;
    e.min += (steps * 250) / 60000;
    e.wins[first.indexOf(s.winner)]++;
  }
}
console.log('leaves by stage/role', leaves);
for (const [n, e] of Object.entries(seat)) console.log(`${n} bots, ${e.games} games, ${(e.min / e.games).toFixed(1)} min, wins by turn order: ${e.wins.map((w) => (w / e.games * 100).toFixed(0) + '%').join(' ')}`);
Math.random = origRandom;
console.log(`games ${stats.games}, fails ${fails}, avg game ${(stats.minutes / Math.max(1, stats.games)).toFixed(1)} min (bot pace)`);
console.log('last-40 event mix', stats.kinds);
process.exit(fails ? 1 : 0);
