import * as R from '../js/rules.js';
import { legal } from '../js/combos.js';
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
const runs = Number(process.argv[2]) || 2; let slow = 0;
const go = (seating, mode, n, g, chaos) => {
  const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
  R.sanitizeSettings(s.settings, { mode, seating, timer: seating === 'cup' || g % 2 ? 20 : 0 }); let now = 1e6; ok(R.startGame(s, now) === null, 'start');
  const q = { laps: 0, deals: 0, play: 0, tot: 0, up: [0, 0, 0, 0], sizes: [s.tables.length], wins: [0, 0] }; let steps = 0, key = '', since = now; const seen = new Set();
  if (seating === 'all') ok(s.tables.length === 1 && s.tables[0].seats.length === n + (n % 2), 'one table');
  R.act(s, 'h', { a: 'begin' }, now);
  while (s.phase === 'play' && steps++ < 40000) {
    now += 250;
    if (s.stage === 'bracket') { if (s.cup.round > q.sizes.length) q.sizes.push(s.cup.next.length); ok(s.cup.next.every((x) => x.length === 4 && new Set(x).size === 4), 'cup table of 4'); const on = s.cup.next.flat(); const o = s.players.find((p) => !on.includes(p.id)); if (o) ok(R.act(s, o.id, { a: 'back', id: on[0] }, now) === null, 'back'); }
    const k = s.stage + s.tables.map((t) => t.tid).join(); if (k !== key) { key = k; since = now; } else if (now - since > 70000) { ok(false, `stuck ${seating} ${n} ${s.stage} ${s.tables.map((t) => t.stage)}`); break; }
    for (const t of s.stage === 'tables' ? s.tables : []) {
      if (t.open) {
        ok(t.seats.every((id) => t.hands[id] && new Set(t.hands[id]).size === t.hands[id].length && ((t.hands[id].length > 0) !== t.order.includes(id) || (t.stage === 'open' && id === t.last.pid))), 'hands and order');
        const v = R.publicView(s, now); if (t.stage === 'open') ok(!v.tables[0].shows && !JSON.stringify(v).includes('picks'), 'leak'); if (t.stage === 'play') ok(t.hands[t.turn]?.length > 0, 'empty leader');
        const m = t.stage + t.tid; if (!seen.has(m)) { seen.add(m); if (t.stage === 'show') { q.laps++; q.play += t.shows.length; q.tot += t.seats.length - 1; } if (t.stage === 'end') { q.deals++; q.up[t.res.up]++; q.wins[t.res.w]++; ok(t.res.outs[t.res.w] >= t.res.need && t.res.outs[1 - t.res.w] <= t.res.outs[t.res.w], 'winner'); } }
      }
      for (const id of ['h', 'p1', 'p2']) {
        if (!R.P(s, id)?.on || !t.seats.includes(id) || Math.random() > 0.15) continue; const pv = R.privateView(s, id);
        if (t.stage === 'open' && !t.picks[id] && id !== t.last.pid && pv.hand.length) { ok(R.act(s, id, { a: 'play', cards: [999] }, now) === 'bad', 'junk'); const l = legal(t.L, pv.hand, t.last); ok(!l.length === !!pv.stuck, 'stuck flag'); const x = l[Math.floor(Math.random() * l.length)]; ok(R.act(s, id, x ? { a: 'play', cards: x.cards, k: x.k, tid: t.tid } : { a: 'pass', tid: t.tid }, now) === null, 'answer'); ok(R.act(s, id, { a: 'pass', tid: t.tid }, now) !== null, 'twice'); } else if (t.stage === 'play' && t.turn === id) { const l = legal(t.L, pv.hand, t.last); ok(R.act(s, id, l.length ? { a: 'play', cards: l[0].cards, k: l[0].k, tid: t.tid } : { a: 'pass', tid: t.tid }, now) === null, 'lead'); } else if (t.stage === 'end') R.act(s, id, { a: 'ready' }, now);
      }
    }
    if (chaos && Math.random() < 0.002) { const z = s.players.find((x) => !x.bot && x.id !== 'h'); if (z) { if (Math.random() < 0.4) R.removePlayer(s, z.id, now); else { R.setConnected(s, z.id, !z.on); z.offAt = z.on ? 0 : now; } } }
    if (chaos && Math.random() < 0.001 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (s.phase === 'play') { for (const p of s.players) if (!p.bot && !['h', 'p1', 'p2'].includes(p.id)) p.on = false; const a = performance.now(); R.tick(s, now); slow = Math.max(slow, performance.now() - a); }
  }
  ok(s.phase === 'over', `unfinished ${seating} ${mode} ${n}`); if (seating === 'cup' && s.phase === 'over') ok(s.cup.champ.length === 2, 'two champions');
  q.min = (now - 1e6) / 60000; if (s.phase === 'over') { R.backToLobby(s); ok(!s.players.some((p) => p.house), 'house bots left'); } return q;
};
for (const n of [5, 6, 8, 13, 20, 40]) { const a = []; for (let g = 0; g < runs; g++) { a.push(go('all', 'club', n, g, 0)); go('all', 'club', n, g, 1); } const m = (f) => a.reduce((x, y) => x + f(y), 0); console.log(String(n).padStart(2), 'players', (m((x) => x.laps) / m((x) => x.deals)).toFixed(1), 'rounds a deal,', (m((x) => x.play) / m((x) => x.tot) * 100).toFixed(0) + '% answer,', (m((x) => x.min) / runs).toFixed(1), 'min for 3 deals, up 1/2/3', [1, 2, 3].map((i) => m((x) => x.up[i])).join('/'), 'side wins', [0, 1].map((i) => m((x) => x.wins[i])).join(':')); }
{ const x = go('all', 'easy', 12, 0, 0); console.log('climb to A, 12 players:', x.deals, 'deals', x.min.toFixed(0), 'min'); }
for (const n of [5, 9, 12, 22, 40]) { const x = go('cup', 'quick', n, 1, 0); go('cup', 'climb', n, 1, 1); console.log('tournament', n, x.sizes.join(' > '), x.min.toFixed(0), 'min'); }
console.log('slowest tick', slow.toFixed(0), 'ms; checks', checks, 'fails', fails); process.exit(fails ? 1 : 0);
