import * as R from '../js/rules.js';
import { PRESETS, read, beats, legal, rulesOf, combos } from '../js/combos.js';
import { split, waitKey } from '../../shared/tables.js';
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
const S = 'dchs', K = '3 4 5 6 7 8 9 10 J Q K A 2'.split(' ');
const C = (t) => t.split(' ').map((x) => K.indexOf(x.slice(0, -1)) * 4 + S.indexOf(x.slice(-1)));
const M = PRESETS.mainland, H = PRESETS.hk, T = PRESETS.taiwan;
const gt = (r, a, b, m) => { const x = read(r, C(a)), y = read(r, C(b)); ok(x && y && beats(r, x, y) && !beats(r, y, x), `${m}: ${a} > ${b}`); };
gt(M, '2d', 'As', 'two high'); gt(M, '9s', '9h', 'suits'); gt(T, '9d', '9c', 'taiwan suits'); gt(M, '9c', '9d', 'mainland suits');
gt(M, '9s 9d', '9h 9c', 'pair by top suit'); gt(M, '4d 4c 4h', '3s 3c 3h', 'triple');
gt(M, '10d Jc Qd Kd Ad', '9d 10c Jc Qd Kd', 'top straight'); gt(M, '2d 3c 4d 5d 6d', 'Ad 2c 3d 4d 5h', 'low straights'); gt(M, '3d 4c 5d 6d 7d', '2d 3c 4d 5d 6s', 'natural order');
gt(H, 'Ad 2c 3d 4d 5d', '2d 3c 4d 5d 6d', 'hk'); gt(H, '2d 3c 4d 5d 6d', '10d Jc Qd Kd Ad', 'hk2'); gt(T, '2d 3c 4d 5d 6d', '10d Jc Qd Kd Ad', 'tw'); gt(T, '3d 4c 5d 6d 7d', 'Ad 2c 3d 4d 5h', 'tw low');
for (const r of [M, H, T]) { ok(!read(r, C('Jd Qc Kd Ad 2d')), 'JQKA2'); ok(!read(r, C('Qd Kc Ad 2d 3d')), 'wrap'); ok(!read(r, C('9d 9c 9h 9s')), 'four alone'); }
gt(M, '3s 5s 6s 7s 9s', '4h 8h Jh Kh 2h', 'suit first'); gt(H, '4h 8h Jh Kh 2h', '3s 5s 6s 7s As', 'rank first'); ok(!read(T, C('3s 5s 6s 7s 9s')), 'tw no flush');
gt(M, '3d 5d 6d 7d 9d', '10d Jc Qd Kd Ad', 'flush>straight'); gt(M, '3d 3c 3h 4d 4c', '3s 5s 6s 7s 9s', 'full>flush'); gt(M, '3d 3c 3h 3s 4c', '2d 2c 2h Ad Ac', 'quad>full'); gt(M, '3d 4d 5d 6d 7d', '2d 2c 2h 2s 3c', 'sf>quad');
ok(beats(T, read(T, C('3d 3c 3h 3s 4c')), read(T, C('2s'))), 'cut single'); ok(!beats(M, read(M, C('3d 3c 3h 3s 4c')), read(M, C('2s'))), 'no cut'); ok(!beats(T, read(T, C('3d 3c 3h 4d 4c')), read(T, C('10d Jc Qd Kd Ad'))), 'tw same kind'); ok(!read(T, C('3d 3c 3h')), 'tw triple');
ok(!legal(H, C('2s'), read(H, C('As')), null).length && legal(H, C('2s'), null, null).length === 1, 'hk last 2');
for (let n = 2; n <= 40; n++) { const g = split(Array.from({ length: n }, (_, i) => i)); ok(g.flat().length === n && g.every((x) => x.length <= 4 && x.length >= 2), `split ${n} ${g.map((x) => x.length)}`); }
ok(combos(M, C('3d 3c 4d 5d')).length === 5, 'combo count');

const table = (n, set, bots = 99) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i >= bots }); R.sanitizeSettings(s.settings, set); R.startGame(s, 1e6); return s; };
for (const back of [0, 1]) {
  const s = table(4, { autopass: false, timer: 0 }); let now = 1e6;
  const t = s.tables[0]; const id = t.seats[t.turn]; const tid = t.tid; now += 30000; R.tick(s, now); ok(t.tid === tid, 'idle player kept the turn');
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
for (const who of ['winner', 'loser']) {
  const s = table(4, { preset: 'hk', deals: 3, twist: false }); let now = 1e6; const t = s.tables[0];
  while (t.stage !== 'end') { now += 1000; t.deadline = now; R.tick(s, now); }
  const i = t.seats.findIndex((id) => (id === t.winner) === (who === 'winner')); const id = t.seats[i]; const pts = t.res.rows[id]?.pts;
  R.removePlayer(s, id, now); const b = t.seats[i];
  if (who === 'loser') ok(pts > 0 && t.res.rows[b]?.pts === pts && t.res.hands[b]?.length, 'loser row lost'); else { ok(t.winner === b && t.wins[b] === 1, 'win lost'); t.deadline = now; R.tick(s, now); ok(t.deal === 2 && t.turn === i && t.must == null, 'winner seat leads'); }
}
const games = Number(process.argv[2]) || 2;
const sum = {};
for (const preset of R.PRESET_IDS) for (const n of [2, 3, 4, 5, 7, 13, 24, 40]) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 1 });
  R.sanitizeSettings(s.settings, { preset, deals: [1, 3, 5][g % 3], timer: g % 2 ? 20 : 0 });
  let now = 1e6;
  ok(R.startGame(s, now) === null, 'start');
  let steps = 0;
  const seen = new Map();
  while (s.phase === 'play' && steps++ < 60000) {
    now += 250;
    for (const t of s.tables) {
      if (t.stage === 'play') { const all = Object.values(t.hands).flat(); if (new Set(all).size !== all.length) ok(false, 'duplicate card'); ok(t.seats.every((id) => R.P(s, id) && t.hands[id]), 'seat lost'); }
      const k = seen.get(t.id); if (!k || k.tid !== t.tid) seen.set(t.id, { tid: t.tid, at: now }); else if (now - k.at > 60000 && !s.settings.timer && t.stage !== 'done') { ok(false, `stuck ${preset} ${n} ${t.stage}`); steps = 1e9; }
    }
    for (const p of s.players.filter((x) => !x.bot && x.on)) {
      const t = R.tableOf(s, p.id); if (!t || s.phase !== 'play') continue;
      if (Math.random() > 0.15) continue;
      const pv = R.privateView(s, p.id), pub = R.publicView(s, now);
      ok(!JSON.stringify(pub.tables).includes('"hands"') || t.stage !== 'play' || pub.tables.some((x) => x.res), 'hands leaked');
      if (t.stage === 'play' && t.seats[t.turn] === p.id) { const l = legal(rulesOf(s.settings, t.mod), pv.hand, t.last, pv.must); if (l.length && Math.random() < 0.85) ok(R.act(s, p.id, { a: 'play', cards: l[Math.floor(Math.random() * l.length)].cards, tid: t.tid }, now) === null, 'legal refused'); else R.act(s, p.id, { a: 'pass', tid: t.tid }, now); ok(R.act(s, p.id, { a: 'play', cards: [99] }, now) !== null, 'junk'); }
      else if (t.stage === 'end') R.act(s, p.id, { a: 'ready' }, now);
      else if (t.stage === 'call') R.act(s, p.id, { a: 'mod', mod: t.offers[0], tid: t.tid }, now);
    }
    if (chaos && s.phase === 'play' && Math.random() < 0.004) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.3) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && s.phase === 'play' && Math.random() < 0.002 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.002) R.hurry(s, now);
    if (s.phase === 'play') R.tick(s, now);
  }
  ok(s.phase === 'over', `unfinished ${preset} ${n}`);
  if (!chaos) ok(s.players.reduce((a, p) => a + p.score, 0) === 0, 'zero sum');
  const k = (sum[preset] ||= { d: 0, t: 0 }); k.d += s.settings.deals; k.t += (now - 1e6) / 1000;
}
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(9), v.d, 'deals,', Math.round(v.t / v.d), 's per deal');
console.log('checks', checks, 'fails', fails);
process.exit(fails ? 1 : 0);
