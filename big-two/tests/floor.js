import * as R from '../js/rules.js';
let fails = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
const runs = Number(process.argv[2]) || 2;
const go = (seating, preset, n, g, chaos) => {
  const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
  R.sanitizeSettings(s.settings, { preset, seating, deals: 3, timer: g % 2 ? 20 : 0 }); let now = 1e6; ok(R.startGame(s, now) === null, 'start'); let steps = 0, key = '', since = now, laps = 0, deals = 0, play = 0, tot = 0; const sizes = [s.tables.length];
  while (s.phase === 'play' && steps++ < 60000) {
    now += 200;
    if (s.stage === 'bracket') { const on = s.cup.next.flat(); if (s.cup.round > sizes.length) sizes.push(s.cup.next.length); const o = s.players.find((p) => !on.includes(p.id)); if (o) ok(R.act(s, o.id, { a: 'back', id: on[0] }, now) === null, 'back'); ok(s.cup.next.every((x) => x.length > 1), 'lonely'); }
    const k = s.stage + s.tables.map((t) => t.tid).join(); if (k !== key) { key = k; since = now; } else if (now - since > 70000) { ok(false, `stuck ${seating} ${n} ${s.tables.map((t) => t.stage)}`); break; }
    const t = s.tables[0]; if (s.stage !== 'bracket' && t.open) {
      ok(t.seats.every((id) => t.hands[id].length <= 13 && new Set(t.hands[id]).size === t.hands[id].length), 'hand');
      const v = R.publicView(s, now); if (t.stage === 'open') { ok(!v.tables[0].shows && !JSON.stringify(v).includes('picks'), 'leak'); }
      if (t.stage === 'show' && t.seen !== t.tid) { t.seen = t.tid; laps++; play += t.shows.length; tot += t.seats.length - 1; } if (t.stage === 'end' && t.seenE !== t.tid) { t.seenE = t.tid; deals++; ok(Object.values(t.hands).some((h) => !h.length), 'nobody out'); }
      for (const id of ['h', 'p1', 'p2']) { if (!R.P(s, id)?.on || !t.seats.includes(id) || Math.random() > 0.15) continue; const pv = R.privateView(s, id); if (t.stage === 'open' && !t.picks[id] && id !== t.last.pid) { ok(R.act(s, id, { a: 'play', cards: [99] }, now) === 'bad', 'junk'); ok(R.act(s, id, { a: 'pass', tid: t.tid }, now) === null, 'pass'); ok(R.act(s, id, { a: 'pass', tid: t.tid }, now) !== null, 'twice'); } else if (t.stage === 'play' && t.seats[t.turn] === id) ok(R.act(s, id, { a: 'play', cards: [pv.hand[0]], tid: t.tid }, now) === null, 'lead'); else if (t.stage === 'end') R.act(s, id, { a: 'ready' }, now); else if (t.stage === 'call') R.act(s, id, { a: 'mod', mod: t.offers?.[0] }, now); }
    } else for (const x of s.tables) for (const id of ['h', 'p1', 'p2']) if (x.stage === 'end' && x.seats.includes(id)) R.act(s, id, { a: 'ready' }, now);
    if (chaos && Math.random() < 0.002) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.4) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && Math.random() < 0.001 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (s.phase === 'play') { for (const p of s.players) if (!p.bot && !['h', 'p1', 'p2'].includes(p.id)) p.on = false; R.tick(s, now); }
  }
  ok(s.phase === 'over', `unfinished ${seating} ${n}`); if (seating === 'cup' && s.phase === 'over') { const l = s.players.slice().sort((a, b) => b.score - a.score); ok(l[0].id === s.cup.champ[0], 'champion not first'); }
  return { laps, deals, play, tot, min: (now - 1e6) / 60000, sizes };
};
for (const preset of R.PRESET_IDS) for (const n of [5, 8, 20, 40]) { const a = []; for (let g = 0; g < runs; g++) { a.push(go('all', preset, n, g, 0)); go('all', preset, n, g, 1); } const m = (f) => a.reduce((x, y) => x + f(y), 0) / a.length; console.log(preset.padEnd(9), String(n).padStart(2), 'players', (m((x) => x.laps) / m((x) => x.deals)).toFixed(1), 'rounds a deal,', (m((x) => x.play) / m((x) => x.tot) * 100).toFixed(0) + '% answer,', m((x) => x.min).toFixed(1), 'min for 3 deals'); }
for (const n of [5, 9, 17, 40]) { const x = go('cup', 'mainland', n, 1, 0); go('cup', 'hk', n, 1, 1); console.log('tournament', n, x.sizes.join(' > '), x.min.toFixed(0), 'min'); }
console.log('checks', checks, 'fails', fails); process.exit(fails ? 1 : 0);
