import * as R from '../js/rules.js';
import { waitKey } from '../../shared/tables.js';
import { read, beats, legal, options, RANKS, wild, TIER } from '../js/combos.js';
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
const used = new Map();
const C = (t) => { used.clear(); return t.split(' ').map((x) => { const b = x === 'BJ' ? 53 : x === 'SJ' ? 52 : RANKS.indexOf(x.slice(0, -1)) * 4 + 'dchs'.indexOf(x.slice(-1)); const n = used.get(b) || 0; used.set(b, n + 1); return b + 54 * n; }); };
const is = (L, t, k, v) => { const r = read(L, C(t)); ok(r.some((x) => x.k === k && (v == null || x.v === v)), `${t} at ${RANKS[L]} should be ${k} ${v ?? ''}, got ${JSON.stringify(r)}`); };
const no = (L, t) => ok(!read(L, C(t)).length, `${t} should be nothing: ${JSON.stringify(read(L, C(t)))}`);
const gt = (L, a, b) => { const x = read(L, C(a))[0], y = read(L, C(b))[0]; ok(x && y && beats(x, y) && !beats(y, x), `${a} > ${b}`); };
is(0, '2h', 'single', 13); is(0, 'Kd 2h', 'pair', 11); is(0, '2h 2h', 'pair', 13); no(0, 'BJ 2h'); no(0, 'BJ SJ'); is(0, 'BJ BJ', 'pair', 15); is(5, '3d 3s 7h', 'triple', 1);
is(0, 'Ad 2c 3d 4s 5d', 'straight', 3); is(0, '10d Jc Qd Kd Ad', 'straight', 12); no(0, 'Jd Qc Kd Ad 3s'); is(0, '3d 4d 5d 6d 2h', 'sflush', 5); is(0, 'Jd Qd Kc Ad 2h', 'straight', 12); is(4, '5d 6d 7c 8d 9d', 'straight', 7);
is(0, '3d 3s 4d 4c 2h', 'full', 2); is(0, '3d 3s 3c 4c 2h', 'full', 1); is(0, '3d 3s 3c BJ BJ', 'full', 1); no(0, '3d 3s 3c BJ SJ'); no(0, '3d 3s BJ BJ 2h SJ'); is(0, '3d 3s 3c 2h 2h', 'bomb', 1); is(0, '2d 2c 2s 2h', 'bomb', 13);
is(0, '3d 3s 4d 4c 5d 5c', 'tube', 3); is(0, 'Ad As 2d 2c 3d 3c', 'tube', 1); is(0, 'Qd Qs Kd Kc Ad Ac', 'tube', 12); no(0, 'Kd Ks Ad Ac 2d 2c'); is(0, '3d 3s 3c 4c 4d 4s', 'plate', 2); is(0, 'Ad As Ac 2c 2d 2s', 'plate', 0); is(0, 'SJ SJ BJ BJ', 'jokers'); no(0, 'SJ BJ BJ 2h');
ok(read(0, C('3d 3s 4d 4c 2h 2h')).length === 2, 'tube or plate'); is(0, '3d 3d 3c 3c 3h 3h 3s 3s 2h 2h', 'bomb', 1);
gt(0, '2d', 'Ad'); gt(0, 'SJ', '2d'); gt(0, '3d 3s 3c 3h', 'BJ BJ'); gt(0, '4d 5d 6d 7d 8d', '3d 3s 3c 3h 3h'); gt(0, '3d 3s 3c 3h 3h 3s', '10d Jd Qd Kd Ad'); gt(0, 'SJ SJ BJ BJ', '3d 3d 3c 3c 3h 3h 3s 3s 2h 2h'); gt(3, '5d 5c', 'Ad Ac'); gt(3, '6d 6c 6s 3d 3c', '4d 4c 4s Ad Ac');
for (let i = 0; i < 1500; i++) {
  const L = i % 13; const d = Array.from({ length: 108 }, (_, j) => j).sort(() => Math.random() - 0.5); const h = d.slice(0, 5 + (i % 23)); const lead = legal(L, d.slice(40, 67)); const last = i % 3 ? { ...lead[i % lead.length] } : null;
  for (const x of legal(L, h, last)) { const o = options(L, x.cards, last).find((y) => y.k === x.k && y.v === x.v); ok(o && new Set(x.cards).size === x.n && x.cards.every((c) => h.includes(c)), `gen ${JSON.stringify(x)} L${L}`); if (o) ok(o.as.length === 0 || o.as.length === x.cards.filter((c) => wild(L, c)).length, 'as'); }
  if (i < 500 && last) { const n = Math.min(last.n, 5); let found = false; const small = h.slice(0, 9); const rec = (a, j) => { if (found) return; if (a.length === n) { if (options(L, a, last).length) found = true; return; } for (let k = j; k < small.length; k++) rec([...a, small[k]], k + 1); }; if (last.n <= 5) { rec([], 0); if (found) ok(legal(L, small, last).length > 0, `missed play L${L} last ${last.k} ${last.v}`); } }
}
const table = (n, set, bots = 99) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i >= bots }); R.sanitizeSettings(s.settings, set); R.startGame(s, 1e6); return s; };
for (const back of [0, 1]) {
  const s = table(4, { autopass: false, timer: 0 }); let now = 1e6; R.act(s, 'h', { a: 'begin' }, now);
  const t = s.tables[0]; const id = t.turn; const tid = t.tid; now += 30000; R.tick(s, now); ok(t.tid === tid, 'idle player kept the turn');
  const p = R.P(s, id); p.on = false; p.offAt = now; now += 5000; R.tick(s, now); ok(t.tid === tid, 'grace counts from the drop');
  if (back) { R.hurry(s, now); ok(t.deadline === now + 20000 && t.dur === 20000, 'hurry gives 20 s'); p.on = true; now += 19000; R.tick(s, now); ok(t.tid === tid, 'hurry too early'); }
  now += 5000; R.tick(s, now); ok(t.tid !== tid, back ? 'hurry did nothing' : 'away player never played');
}
{
  const s = table(8, { timer: 0 }); let now = 1e6; R.act(s, 'h', { a: 'begin' }, now);
  const seats = (t) => t.seats || t.crews.flat(); const mine = s.tables.find((t) => seats(t).includes('h')); const other = s.tables.find((t) => t !== mine);
  other.at = now - 9000; mine.at = now; const pub = () => ({ ...R.publicView(s, now), wait: s.tables.map((t) => seats(t).find((id) => id !== 'h')) });
  const k = waitKey(pub()); mine.tid++; mine.at = now + 1; ok(k === `${other.id}:${other.tid}` && waitKey(pub()) === k, 'wait key follows the slowest table');
  ok(waitKey({ ...pub(), wait: ['h'] }) === '', 'host does not hurry the host');
}
for (const counts of [false, true]) {
  const s = table(4, { counts, timer: 0 }); let now = 1e6; R.act(s, 'h', { a: 'begin' }, now); const t = s.tables[0]; const lefts = new Map();
  while (t.stage !== 'end') { now += 1000; t.deadline = now; R.tick(s, now); for (const e of R.publicView(s, now).tables[0].log) if (e.k === 'play') lefts.set(e.n, e); }
  const l = [...lefts.values()]; ok(l.some((e) => e.left === 0), 'low counts stay'); ok(l.some((e) => (counts ? e.left > 10 : e.left === undefined)) && (counts || l.every((e) => e.left === undefined || e.left <= 10)), 'count leaked in the log');
  const out = t.seats.find((id) => t.res.left[id] && id !== 'h'); if (out) { const n = t.res.left[out].length; const i = t.seats.indexOf(out); R.removePlayer(s, out, now); ok(t.res.left[t.seats[i]]?.length === n, 'cards left lost'); }
}
const games = Number(process.argv[2]) || 1;
const sum = {};
let slow = 0;
for (const mode of R.MODES) for (const n of [1, 2, 4, 5, 11, 40]) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  if ((mode === 'climb' || mode === 'easy') && n > 5) continue;
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
  R.sanitizeSettings(s.settings, { mode, timer: g % 2 ? 20 : 0 });
  let now = 1e6;
  ok(R.startGame(s, now) === null, 'start');
  if (n > 1) { const t = R.tableOf(s, 'p1'); R.act(s, 'h', { a: 'sit', tb: t.id, i: t.seats.indexOf('p1') }, now); R.act(s, 'p1', { a: 'sit', tb: R.tableOf(s, 'h').id, i: R.tableOf(s, 'h').seats.indexOf('h') }, now); }
  ok(s.tables.every((t) => new Set(t.seats).size === 4 && t.seats.every((x) => R.P(s, x))), 'seats'); if (n > 1) ok(R.act(s, 'p1', { a: 'begin' }, now) === 'host-only', 'host only');
  R.act(s, 'h', { a: 'begin' }, now);
  let steps = 0; const seen = new Map(); const q = (sum[mode] ||= { d: 0, t: 0, g: 0, anti: 0, trib: 0, bombs: 0, up: [0, 0, 0, 0], decw: 0, dec: 0 });
  while (s.phase === 'play' && steps++ < 90000) {
    now += 300;
    for (const t of s.tables) {
      if (['play', 'back', 'swap', 'pay'].includes(t.stage)) { const all = Object.values(t.hands).flat(); ok(new Set(all).size === all.length && t.seats.every((id) => R.P(s, id) && t.hands[id]), 'cards or seats'); if (t.stage === 'play') ok(t.hands[t.turn]?.length > 0, 'turn on empty hand'); }
      const k = seen.get(t.id); if (!k || k.tid !== t.tid) { if (t.stage === 'end') { q.d++; q.up[t.res.up]++; if (t.res.from[0] !== t.res.from[1] || t.deal > 1) { q.dec++; } ok(t.res.to.every((x) => x >= 0 && x <= 12), 'level'); ok(new Set(t.res.order).size === 4, 'order'); } if (t.stage === 'pay') { q.trib++; if (t.trib.anti) q.anti++; } seen.set(t.id, { tid: t.tid, at: now }); } else if (now - k.at > 60000 && !s.settings.timer && t.stage !== 'done') { ok(false, `stuck ${mode} ${n} ${t.stage}`); steps = 1e9; }
      if (t.stage === 'play' && t.deal > 1) ok(true);
    }
    for (const p of s.players.filter((x) => !x.bot && x.on)) {
      const t = R.tableOf(s, p.id); if (!t || s.phase !== 'play' || Math.random() > 0.2) continue;
      const pv = R.privateView(s, p.id); const pub = R.publicView(s, now); ok(!JSON.stringify(pub.tables).includes('"hands"'), 'leak');
      if (t.stage === 'play' && t.turn === p.id) { const l = legal(t.L, pv.hand, t.last); if (l.length && Math.random() < 0.7) { const x = l[Math.floor(Math.random() * l.length)]; ok(R.act(s, p.id, { a: 'play', cards: x.cards, k: x.k, tid: t.tid }, now) === null, 'legal refused'); } else R.act(s, p.id, { a: 'pass', tid: t.tid }, now); ok(R.act(s, p.id, { a: 'play', cards: [999] }, now) !== null, 'junk'); } else if (t.stage === 'back' && pv.give) { ok(R.act(s, p.id, { a: 'back', c: pv.give[0] }, now) === null, 'return'); } else if (t.stage === 'end') R.act(s, p.id, { a: 'ready' }, now);
    }
    if (chaos && s.phase === 'play' && Math.random() < 0.003) { const z = s.players.find((x) => !x.bot && x.id !== 'h'); if (z) { if (Math.random() < 0.3) R.removePlayer(s, z.id, now); else { R.setConnected(s, z.id, !z.on); z.offAt = z.on ? 0 : now; } } }
    if (chaos && s.phase === 'play' && Math.random() < 0.001) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.002) R.hurry(s, now);
    if (s.phase === 'play') { const a = performance.now(); R.tick(s, now); slow = Math.max(slow, performance.now() - a); }
  }
  ok(s.phase === 'over', `unfinished ${mode} ${n}`); q.g++; q.t += (now - 1e6) / 60000; q.bombs += s.result?.awards.bomb?.n || 0;
  if (s.phase === 'over') { R.backToLobby(s); ok(!s.players.some((p) => p.house), 'house bots left'); }
}
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(6), v.g, 'games', (v.t / v.g).toFixed(1), 'min each,', v.d, 'deals, up 1/2/3:', v.up.slice(1).join('/'), 'tribute', v.trib, 'refused', v.anti);
console.log('slowest tick', slow.toFixed(1), 'ms; checks', checks, 'fails', fails);
process.exit(fails ? 1 : 0);
