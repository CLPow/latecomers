import * as Room from '../js/room.js';
import { rushCtx } from '../js/rush.js';
import * as R from '../js/rules.js';
import { shantenStd, RS } from '../js/hand.js';
import { score, settle } from '../js/scoring.js';

let fails = 0;
const ok = (name, got, want) => { const a = JSON.stringify(got); const b = JSON.stringify(want); if (a !== b) { fails++; console.log('FAIL', name, 'got', a, 'want', b); } };
const m = (...r) => r.map((x) => x - 1);
const p = (...r) => r.map((x) => x + 8);
const s = (...r) => r.map((x) => x + 17);
const [E, S, W, N, RD, GD, WD] = [27, 28, 29, 30, 31, 32, 33];
const ctx = (o) => ({ melds: [], flowers: [34], seatWind: 1, wind: 0, self: false, src: null, last: false, isDealer: false, streak: 0, ...o });
const names = (r) => r.items.map((x) => x[0]).sort();

function table(rs, hands, o = {}) {
  const T = R.newTable(0, rs, hands.map((_, i) => 'p' + i), { minFan: 0, cap: 10, claimMs: 4000, turnMs: 0, rounds: 1, ...o });
  T.hands = hands.map((h) => h.slice());
  T.melds = hands.map(() => []);
  T.flowers = hands.map(() => [34]);
  T.ponds = hands.map(() => []);
  T.paid = hands.map(() => []);
  T.disc = hands.map(() => 1);
  T.discards = 9;
  T.claimed = true;
  T.wall = Array.from({ length: 40 }, () => N);
  T.stage = 'discard';
  T.turn = 0;
  return T;
}
const waitOn5 = [...m(1, 2, 3), ...s(1, 2, 3), ...s(7, 8, 9), ...p(3, 4), WD, WD];
const pung5 = [...p(5, 5), ...m(1, 1, 4, 7), ...s(1, 4, 7), E, S, W, RD];
const chow5 = [...p(6, 7), ...m(1, 1, 4, 7), ...s(1, 4, 7), E, S, W, RD];
const thrower = [...p(5), ...m(2, 2, 5, 8), ...s(2, 5, 8), E, S, W, N, GD, WD];

{
  const T = table('hk', [thrower, chow5, pung5, waitOn5]);
  R.discard(T, 0, p(5)[0], 0);
  ok('options', [1, 2, 3].map((x) => T.claim.opts[x]?.map((y) => y.a)), [['chow'], ['pung'], ['win']]);
  R.respond(T, 1, { a: 'chow', st: p(5)[0] }, 1);
  R.respond(T, 2, { a: 'pung' }, 2);
  ok('chow and pung wait for the possible win', T.stage, 'claim');
  R.respond(T, 3, { a: 'win' }, 3);
  ok('win beats pung beats chow', [T.result?.kind, T.result?.s, T.result?.from], ['win', 3, 0]);
}
{
  const T = table('hk', [thrower, chow5, pung5, waitOn5]);
  R.discard(T, 0, p(5)[0], 0);
  R.respond(T, 1, { a: 'chow', st: p(5)[0] }, 1);
  R.respond(T, 3, { a: 'pass' }, 2);
  ok('chow waits for pung', T.stage, 'claim');
  R.respond(T, 2, { a: 'pung' }, 3);
  ok('pung beats chow', [T.stage, T.turn, T.melds[2][0]?.t], ['discard', 2, 'pung']);
}
{
  const T = table('hk', [thrower, waitOn5, pung5, waitOn5]);
  R.discard(T, 0, p(5)[0], 0);
  R.respond(T, 3, { a: 'win' }, 1);
  ok('far winner waits for the near one', T.stage, 'claim');
  R.respond(T, 1, { a: 'win' }, 2);
  ok('nearest winner takes it', T.result?.s, 1);
}
{
  const T = table('hk', [thrower, waitOn5, pung5, waitOn5]);
  R.discard(T, 0, p(5)[0], 0);
  R.respond(T, 3, { a: 'win' }, 1);
  R.tick(T, 5000, Math.random, () => {});
  ok('time out gives it to the one who called', T.result?.s, 3);
}
{
  const T = table('hk', [thrower, pung5, chow5, waitOn5]);
  R.discard(T, 0, p(5)[0], 0);
  ok('chow only from the left', T.claim.opts[2], undefined);
  ok('wrong seat', R.respond(T, 0, { a: 'pung' }, 1), 'not-now');
  ok('not offered', R.respond(T, 1, { a: 'win' }, 1), 'bad-claim');
  ok('junk', R.respond(T, 1, { a: 'chow', st: NaN }, 1), 'bad-claim');
}
{
  const T = table('hk', [[...p(5), ...m(2, 2, 5, 8), ...s(2, 5, 8), E, S, W], pung5, chow5, waitOn5]);
  T.melds[0].push({ t: 'pung', tile: p(5)[0], from: 1 });
  R.kong(T, 0, p(5)[0], 0);
  R.respond(T, 3, { a: 'win' }, 1);
  ok('robbing the kong', [T.result?.s, T.result?.items.some((x) => x[0] === 'robKong')], [3, true]);
}

const big3 = { hand: [RD, RD, RD, GD, GD, GD, WD, WD, WD, ...p(1, 2, 3), E, E], win: p(3)[0] };
for (const cap of [0, 5, 10]) ok('big three dragons, cap ' + cap, score('my4', ctx(big3), cap).total, cap || RS.my4.cap);
ok('my pure suit', names(score('my4', ctx({ hand: p(1, 2, 3, 2, 3, 4, 5, 6, 7, 7, 8, 9, 9, 9), win: p(9)[0] }), 10)), ['menQing', 'pingHu', 'qingYiSe']);
ok('hk mixed suit pungs', score('hk', ctx({ hand: [...p(1, 1, 1, 5, 5, 5, 8, 8, 8), N, N, N, W, W], win: N, self: false, melds: [] }), 10).total, 7);
ok('hk orphans', score('hk', ctx({ hand: [...m(1, 9), ...p(1, 9), ...s(1, 9), E, S, W, N, RD, GD, WD, WD], win: WD }), 0).total, 13);
ok('tw dealer streak', score('tw', ctx({ hand: [...m(1, 2, 3, 4, 5, 6), ...p(2, 3, 4, 6, 7, 8), ...s(3, 4, 5), WD, WD], win: s(5)[0], isDealer: true, streak: 2, seatWind: 0 }), 0).items.filter((x) => ['dealer', 'streak'].includes(x[0])), [['dealer', 1], ['streak', 4]]);
ok('my discard pay', settle('my4', 4, 1, 0, 5, 0, 0), [-12, 24, -6, -6]);
ok('my self draw pay', settle('my4', 4, 1, null, 5, 0, 0), [-12, 36, -12, -12]);
ok('hk discard pay', settle('hk', 4, 1, 0, 3, 0, 0), [-8, 8, 0, 0]);
ok('hk self draw pay', settle('hk', 4, 1, null, 3, 0, 0), [-4, 12, -4, -4]);
ok('tw loses to a dealer streak', settle('tw', 4, 1, 0, 3, 0, 2), [-10, 10, 0, 0]);

{
  let bad = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) {
    const a = Array(34).fill(0); a[i] = 5; if (j !== i) a[j] += 3;
    const b = Array(34).fill(0); b[i + 1] = 1; if (j !== i) b[j] += 3;
    const x = shantenStd(b, 4);
    const y = shantenStd(a, 4);
    if (x <= y) bad++;
  }
  ok('five copies never share a memo entry', bad, 0);
}

{
  let seed = 9;
  const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const room = (set = {}, n = 4) => { const S = Room.newRoom('p0'); for (let i = 0; i < n; i++) Room.addPlayer(S, { id: 'p' + i, name: 'P' + i }); Object.assign(S.settings, set); Room.startGame(S, rng, 1000); return S; };
  let S = room();
  let T = S.tables[0];
  let ctx = R.ctxOf(T);
  ok('table view gives the same turn stamp', R.ctxOf(R.publicTable(T, 1000)), ctx);
  const pid = T.seats[T.turn];
  const c = T.hands[T.turn].at(-1);
  ok('a prompt discard', Room.act(S, pid, { a: 'discard', c, hn: 1, ctx }, 1000), null);
  ok('the same discard again', Room.act(S, pid, { a: 'discard', c, hn: 1, ctx }, 1100), 'stale');
  T = table('hk', [thrower, chow5, pung5, waitOn5]);
  S.tables = [T];
  R.discard(T, 0, p(5)[0], 0);
  ctx = R.ctxOf(T);
  ok('an old pass cannot give up a win', [Room.act(S, 'p3', { a: 'pass', hn: 0, ctx: '0:0:claim' }, 1), !!T.claim.resp[3]], ['stale', false]);
  ok('two answers to one claim', [Room.act(S, 'p1', { a: 'pass', ctx }, 1), Room.act(S, 'p2', { a: 'pass', ctx }, 1)], [null, null]);
  ok('an older page sends only the hand number', Room.act(S, 'p3', { a: 'win', hn: 0 }, 1), null);

  S = room({ mode: 'rush' });
  Room.step(S, 2500, rng);
  const old = rushCtx(S.rush);
  ok('rush view gives the same flip stamp', rushCtx(Room.publicView(S, 2500).rush), old);
  ok('a prompt rush pass', Room.act(S, 'p0', { a: 'pass', ctx: old }, 2600), null);
  Room.step(S, 11000, rng);
  ok('a pass for the last flip', [S.rush.beat, Room.act(S, 'p0', { a: 'pass', ctx: old }, 11000), S.rush.acted.p0 ?? null], [2, 'stale', null]);
  ok('a rush pass from an older page', Room.act(S, 'p0', { a: 'pass' }, 11000), null);

  S = room({ fill3: 'bot' }, 3);
  Room.addPlayer(S, { id: 'late', name: 'Late' });
  Room.act(S, 'late', { a: 'prefs', win: true, pass: true }, 1000);
  Room.sitForBot(S, 'late');
  const [T2, s2] = Room.tableOf(S, 'late');
  ok('auto choices follow into a bot seat', T2?.auto[s2], { win: true, pass: true });

  S = room({ turnSecs: 20 });
  T = S.tables[0];
  ctx = R.ctxOf(T);
  Room.resumeClock(S, 900000);
  Room.step(S, 919000, rng);
  ok('a resumed table waits a full turn', R.ctxOf(T), ctx);
  Room.step(S, 920000, rng);
  ok('then the clock runs out', R.ctxOf(T) !== ctx, true);

  S = room();
  T = S.tables[0];
  T.pts = [5, -5, 5, -5];
  T.stage = 'done';
  Room.step(S, 2000, rng);
  ok('level scores share the win', [S.phase, S.winners.length], ['over', 2]);
}

console.log(`rule checks done, fails ${fails}`);
process.exit(fails ? 1 : 0);
