import * as R from '../js/rules.js';
import { waitKey } from '../../shared/tables.js';
import { TRACK, base, idx, tint, xy, route, rulesOf, HOME, TURN_IN } from '../js/board.js';
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
ok(TRACK.length === 52 && new Set(TRACK.map(String)).size === 52, 'track');
TRACK.forEach(([r, c], i) => { const [a, b] = TRACK[(i + 1) % 52]; ok(Math.abs(a - r) <= 1 && Math.abs(b - c) <= 1, 'gap ' + i); });
for (let c = 0; c < 4; c++) { for (let p = 2; p <= 50; p += 4) ok(tint(idx(c, p)) === c, `tint ${c} ${p}`); const [r1, c1] = xy(c, 50), [r2, c2] = xy(c, 51); ok(Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1, 'home entry'); const a = xy(c, 18), z = xy(c, 30), m = xy((c + 2) % 4, 54); ok(a[0] + z[0] === 2 * m[0] && a[1] + z[1] === 2 * m[1], 'flight crosses home'); }
const rr = rulesOf({ preset: 'redeye' }, null), col = [0, 2];
const legs = (p, roll, other = -1, r = rr) => route(r, col, [[p, -1], [other, -1]], 0, 0, roll);
const kinds = (l) => l && l.map((x) => x.k + x.to).join(' ');
ok(kinds(legs(-1, 4)) === null, 'no launch on 4'); ok(kinds(legs(-1, 5)) === 'launch0', 'launch');
ok(kinds(legs(0, 2)) === 'hop2 jump6', 'jump'); ok(kinds(legs(12, 2)) === 'hop14 jump18 fly30', 'jump then fly'); ok(kinds(legs(15, 3)) === 'hop18 fly30 jump34', 'fly then jump'); ok(kinds(legs(47, 3)) === 'hop50', 'no jump at turn-in');
ok(kinds(legs(54, 5)) === 'hop56 bounce53', 'bounce'); ok(kinds(legs(54, 2)) === 'hop56', 'exact'); ok(legs(15, 3, 54)[1].hits.length === 1, 'hit under flight'); ok(kinds(legs(54, 5, -1, rulesOf({ preset: 'ludo' }))) === null, 'ludo overshoot');
const op = (p) => (idx(0, p) - base(2) + 52) % 52;
ok(legs(0, 1, op(1))[0].hits.length === 1, 'hit'); ok(legs(5, 3, op(8), rulesOf({ preset: 'ludo' }))[0].hits.length === 0, 'star safe');
const table = (n, set, bots = 99) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i >= bots }); R.sanitizeSettings(s.settings, set); R.startGame(s, 1e6); return s; };
for (const back of [0, 1]) {
  const s = table(4, { timer: 0 }); let now = 1e6;
  const t = s.tables[0]; const id = t.pid; const tid = t.tid; now += 30000; R.tick(s, now); ok(t.tid === tid, 'idle player kept the turn');
  const p = R.P(s, id); p.on = false; p.offAt = now; now += 5000; R.tick(s, now); ok(t.tid === tid, 'grace counts from the drop');
  if (back) { R.hurry(s, now); ok(t.deadline === now + 20000 && t.dur === 20000, 'hurry gives 20 s'); p.on = true; now += 19000; R.tick(s, now); ok(t.tid === tid, 'hurry too early'); }
  now += 5000; R.tick(s, now); ok(t.tid !== tid, back ? 'hurry did nothing' : 'away player never played');
}
{
  const s = table(8, { timer: 0 }); let now = 1e6;
  const seats = (t) => t.seats || t.crews.flat(); const mine = s.tables.find((t) => seats(t).includes('h')); const other = s.tables.find((t) => t !== mine);
  other.at = now - 9000; mine.at = now; const pub = () => ({ ...R.publicView(s, now), wait: s.tables.map((t) => seats(t).find((id) => id !== 'h')) });
  const k = waitKey(pub()); mine.tid++; mine.at = now + 1; ok(k === `${other.id}:${other.tid}` && waitKey(pub()) === k, 'wait key follows the slowest table');
  ok(waitKey({ ...pub(), wait: ['h'] }) === '', 'host does not hurry the host');
}
for (const seating of ['boards', 'cup']) for (const lobby of [0, 1]) {
  const s = table(6, { seating }); s.endAt = 1e6 + 4600; if (lobby) R.backToLobby(s); else s.phase = 'over';
  R.startGame(s, 2e6); R.tick(s, 2e6 + 200); ok(s.phase === 'play' && s.stage === 'tables', 'old end time ended a new game');
}
{ const s = table(6, { seating: 'all', timer: 0 }); let now = 1e6 + 30000; R.tick(s, now); const p = R.P(s, 'p1'); const st = s.all.st[s.all.seats.indexOf('p1')]; p.on = false; p.offAt = now; now += 4000; R.tick(s, now); ok(!st.d, 'rush grace'); R.hurry(s, now); ok(s.all.deadline === now + 20000, 'rush hurry 20 s'); now += 3000; R.tick(s, now); ok(st.pick != null, 'rush away'); }
const games = Number(process.argv[2]) || 3; const sum = {};
for (const preset of R.PRESET_IDS) for (const n of [2, 3, 4, 7, 16, 40]) for (const seating of ['boards', 'crews']) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 1 });
  R.sanitizeSettings(s.settings, { preset, seating, timer: g % 2 ? 10 : 0 });
  let now = 1e6; ok(R.startGame(s, now) === null, 'start'); let steps = 0; const seen = new Map();
  while (s.phase === 'play' && steps++ < 60000) {
    now += 200;
    for (const t of s.tables) {
      ok(t.planes.flat().every((p) => p >= -1 && p <= HOME), 'pos'); ok(t.crews.every((c) => c.length && c.every((id) => R.P(s, id))), 'crew lost');
      const k = seen.get(t.id); if (!k || k.tid !== t.tid) seen.set(t.id, { tid: t.tid, at: now }); else if (now - k.at > 60000 && t.stage !== 'done') { ok(false, `stuck ${preset} ${n} ${t.stage}`); steps = 1e9; }
      if (R.P(s, t.pid) && !R.P(s, t.pid).bot && R.P(s, t.pid).on && Math.random() < 0.2) { ok(R.act(s, 'p2', { a: 'roll', tid: t.tid }, now) !== null || t.pid === 'p2' || R.tableOf(s, 'p2') !== t || t.stage !== 'roll', 'not your roll'); if (t.stage === 'roll') R.act(s, t.pid, { a: 'roll', tid: t.tid }, now); else if (t.stage === 'move') { ok(R.act(s, t.pid, { a: 'move', j: 9 }, now) === 'bad', 'junk'); R.act(s, t.pid, { a: 'move', j: t.opts[0].j }, now); } }
    }
    if (chaos && Math.random() < 0.002) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.3) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && Math.random() < 0.001 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.001) R.hurry(s, now);
    if (s.phase === 'play') R.tick(s, now);
  }
  ok(s.phase === 'over', `unfinished ${preset} ${n}`);
  if (seating === 'boards' && !chaos) { const k = (sum[preset + ' ' + Math.min(n, 4)] ||= { g: 0, t: 0, w: [0, 0, 0, 0], hits: 0 }); k.g++; k.t += (now - 1e6) / 1000; k.hits += s.tables.reduce((a, t) => a + t.hits.reduce((x, y) => x + y, 0), 0) / s.tables.length; }
}
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(10), v.g, 'games', (v.t / v.g / 60).toFixed(1), 'min (longest board),', (v.hits / v.g).toFixed(1), 'hits per board');
console.log('checks', checks, 'fails', fails); process.exit(fails ? 1 : 0);
