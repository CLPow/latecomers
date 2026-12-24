import * as R from '../js/rules.js';

const games = Number(process.argv[2] || 30);
const mode = process.argv[3] || 'mixed';
const ALL = R.PACKS.map((p) => p.id);
const sizes = [3, 4, 5, 6, 7, 8, 10, 12, 15, 16, 20, 24, 28, 32];
let rounds = 0, gold = 0, turnsTotal = 0, maxTurns = 0, claims = 0;
const t0 = Date.now();
const by = { size: {}, seat: {}, role: {} };
const add = (kind, key, won, pay = 0, len = 0) => { const r = by[kind][key] ||= { n: 0, won: 0, pay: 0, len: 0 }; r.n++; r.won += won ? 1 : 0; r.pay += pay; r.len += len; };
function tally(s, len) {
  const r = s.result;
  add('size', String(s.players.length).padStart(2, '0'), r.side === 'dig', 0, len);
  s.players.forEach((p, i) => {
    const pay = r.pay[p.id] || 0;
    add('seat', ['1 first', '2 early', '3 late', '4 last'][i === 0 ? 0 : i === s.players.length - 1 ? 3 : i < s.players.length / 2 ? 1 : 2], pay > 0, pay);
    add('role', r.roles[p.id], pay > 0, pay);
  });
}

function check(s) {
  const rs = R.reach(s);
  for (const [kk, b] of Object.entries(s.board)) {
    if (b.k === 'start') continue;
    const [x, y] = kk.split(',').map(Number);
    for (const [bit, dx, dy] of R.DIRS) {
      const nb = R.cellInfo(s, x + dx, y + dy);
      if (!nb || nb.hidden || nb.k === 'goal') continue;
      if (!!(b.mask & bit) !== !!(nb.mask & R.rot(bit))) throw new Error(`edge mismatch at ${kk} dir ${bit}`);
    }
  }
  const pub = JSON.stringify({ ...R.publicState(s), rolesInPlay: null });
  if (s.phase === 'play' && /"(traitor|digger|amber|cobalt|foreman|fence|geologist)"/.test(pub)) throw new Error('role leaked');
  if (/"hands"|"peeks"|"intel"|"deck":\[/.test(pub)) throw new Error('private data leaked');
  if (s.phase === 'play' && R.publicState(s).result) throw new Error('result during play');
  return rs;
}

for (let g = 0; g < games; g++) {
  const n = sizes[g % sizes.length];
  const s = R.newGame('p0');
  s.fast = true;
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'p' + i, name: 'P' + i, avatar: '🤖', color: '#888', bot: true });
  s.settings.packs = mode === 'all' ? ALL : mode === 'none' ? [] : ALL.filter(() => Math.random() < 0.5);
  s.settings.rounds = 3;
  R.startGame(s);
  let guard = 0;
  let turns = 0;
  let mark = 0;
  while (s.phase !== 'over') {
    if (s.phase === 'end') {
      rounds++;
      tally(s, turns - mark);
      mark = turns;
      if (s.result.side === 'dig') gold++;
      const pub = R.publicState(s);
      if (!pub.result.roles) throw new Error('roles hidden at end');
      R.startRound(s);
      continue;
    }
    if (s.await) { claims++; if (!R.botClaim(s)) throw new Error('claim failed'); continue; }
    const before = s.turnNo;
    const who = s.turn;
    const hand = s.hands[who].length;
    R.botMove(s, who);
    if (s.await) continue;
    turns++;
    if (s.phase === 'play' && s.turnNo === before) throw new Error(`stall: ${who} hand ${hand}`);
    if (guard++ % 7 === 0) check(s);
    if (guard > 20000) throw new Error('runaway game');
  }
  rounds++;
  tally(s, turns - mark);
  if (s.result.side === 'dig') gold++;
  turnsTotal += turns;
  maxTurns = Math.max(maxTurns, turns);
  const priv = R.privateState(s, 'p1');
  if (!Array.isArray(priv.hand)) throw new Error('bad private state');
  const total = s.players.reduce((a, p) => a + p.gold, 0);
  if (g < sizes.length) console.log(`n=${String(n).padStart(2)} packs=[${s.settings.packs.join(',')}] turns=${turns} gold=${total} hist=${s.hist.map((h) => h.side).join('/')}`);
}
console.log(`${games} games, ${claims} survey claims, ${rounds} rounds, diggers won ${Math.round((gold / rounds) * 100)}%, avg turns/game ${Math.round(turnsTotal / games)}, max ${maxTurns}, ${Date.now() - t0} ms`);
for (const [kind, rows] of Object.entries(by)) {
  console.log(kind === 'size' ? 'players: digger win %, turns per round' : `${kind}: paid %, average gold per round`);
  for (const k of Object.keys(rows).sort()) { const r = rows[k]; console.log(`  ${k.padEnd(10)} ${String(Math.round((r.won / r.n) * 100)).padStart(3)}%  ${(kind === 'size' ? r.len / r.n : r.pay / r.n).toFixed(2)}  (${r.n})`); }
}
