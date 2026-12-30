import * as R from '../js/rules.js';

const runs = Number(process.argv[2] || 30);
const sizes = (process.argv[3] || '2,3,4,5,6,8,10,15,20,25,32').split(',').map(Number);
let seed = 4242;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
Math.random = rng;
let fails = 0;
const check = (ok, msg) => { if (!ok) { console.log('failed:', msg); fails++; } };
const turnsBy = {};
const kinds = {};
const seatWins = {};
for (const n of sizes) {
  let turns = 0;
  seatWins[n] = Array(n).fill(0);
  for (let r = 0; r < runs; r++) {
    const s = R.newGame('h');
    for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'b' + i, name: 'Bot ' + i, bot: true });
    s.settings.timer = r % 3 === 0;
    let t = 1e6;
    R.startGame(s, rng, t);
    const total = s.cards.length;
    let steps = 0;
    while (s.phase === 'play' && steps++ < 60000) {
      t += 500;
      if (!R.botStep(s, t, rng, true)) R.tick(s, t + 1e6);
      const count = s.deck.length + s.discard.length + Object.values(s.hands).flat().length + Object.values(s.bank).flat().length
        + Object.values(s.table).flat().length + Object.values(s.ups).flatMap((u) => Object.values(u).flatMap((x) => [x.sky, x.term].filter((v) => v != null))).length;
      if (count !== total) { console.log('card leak', n, count, total, s.stage); fails++; break; }
      for (const pid of s.order) for (const e of s.table[pid]) if (!R.cardInfo(s.cards[e.id]).gs.includes(e.g)) { console.log('bad group', e); fails++; }
    }
    if (s.phase !== 'over') { console.log('stalled', n, s.stage, steps); fails++; continue; }
    if (R.completeSets(s, s.winner).length < R.setsToWin(s.order.length)) { console.log('bad winner', n); fails++; }
    seatWins[n][s.order.indexOf(s.winner)]++;
    turns += s.turns;
    for (const e of s.log) kinds[e.k] = (kinds[e.k] || 0) + 1;
    JSON.stringify(R.publicView(s));
    check(s.log.every((e, i) => !i || e.n > s.log[i - 1].n), 'event numbers go backwards');
  }
  turnsBy[n] = Math.round(turns / runs);
}
for (const n of sizes) console.log(`n=${n}: avg ${turnsBy[n]} turns (${(turnsBy[n] / n).toFixed(1)} laps), seat wins ${seatWins[n].join(' ')}`);
console.log('event mix (last 60 per game)', kinds);
const setup = (n) => {
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'p' + i, name: 'P' + i });
  R.startGame(s, rng, 1e6);
  return s;
};
const cardOf = (s, k, n = 0) => s.cards.map((c, i) => (c === k ? i : -1)).filter((i) => i >= 0)[n];
{
  const s = setup(3);
  const [a, b, c] = [s.turn, ...s.order.filter((x) => x !== s.turn)];
  const lap = R.publicView(s).lap;
  check(!R.isLate(s, a, { a: 'end', lap }), 'a current end turn is late');
  s.settings.timer = false;
  R.hurry(s, 1e6);
  check(!R.isLate(s, a, { a: 'end', lap }), 'Hurry made the end turn late');
  const attack = () => {
    s.stage = 'act'; s.turn = a; s.plays = 0; s.pending = null;
    s.hands = { [a]: [cardOf(s, 'house')], [b]: [cardOf(s, 'veto', 0)], [c]: [cardOf(s, 'veto', 1)] };
    return R.play(s, a, { id: cardOf(s, 'house') }, 1e6);
  };
  check(!attack(), 'the test attack was refused');
  const old = { id: s.pending.id, on: R.vetoOn(s.pending, b) };
  check(R.publicView(s).pending.id === old.id, 'the action id is not sent');
  check(!R.veto(s, c, null, 1e6), 'the other veto was refused');
  check(!R.isLate(s, b, { a: 'veto', on: old.on }), 'a veto became late after another player vetoed');
  check(!R.veto(s, b, null, 1e6), 'the veto was refused');
  check(R.isLate(s, b, { a: 'veto', on: old.on }), 'a repeated veto was not late');
  attack();
  check(R.isLate(s, b, { a: 'veto', on: old.on }), 'a veto landed on the next card');
  check(R.isLate(s, b, { a: 'pay', on: old.id }), 'a payment landed on the next card');
  check(!R.isLate(s, b, { a: 'pay', on: s.pending.id }), 'a current payment is late');
  for (const m of ['play', 'end', 'veto', 'pay', 'discard', 'move']) check(!R.isLate(s, b, { a: m, ctx: 1 }), `${m} from an older page was refused`);
  s.turns++;
  check(R.isLate(s, a, { a: 'end', lap }), 'an end turn landed on a later turn');
}
{
  const s = setup(6);
  const a = s.turn;
  for (const g of R.GROUPS.slice(0, 3)) s.table[a].push(...s.cards.map((c, id) => ({ id, g: g.id })).filter((e) => { const c = R.cardInfo(s.cards[e.id]); return c.gs?.length === 1 && c.gs[0] === g.id; }).slice(0, g.size));
  check(R.completeSets(s, a).length === 3 && R.setsToWin(6) === 4 && R.setsToWin(5) === 3, 'the leaver test is set up wrongly');
  R.removePlayer(s, s.order.find((x) => x !== a));
  check(s.phase === 'over' && s.winner === a, 'three sets did not win when six players became five');
}
{
  const s = setup(2);
  s.deadline = 5000; s.at = 1000;
  R.shiftClock(s, 60000);
  check(s.deadline === 65000 && s.at === 61000, 'the clock did not move on resume');
  s.deadline = 0;
  R.shiftClock(s, 60000);
  check(s.deadline === 0, 'resume started a clock');
}
console.log(`fails ${fails}`);
process.exit(fails ? 1 : 0);
