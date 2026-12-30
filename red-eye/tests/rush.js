import * as R from '../js/rules.js';
import { geo } from '../js/big.js';
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
for (let A = 5; A <= 8; A++) {
  const G = geo(A);
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 0; i < G.N; i++) { const x = d(G.cell(i), G.cell((i + 1) % G.N)); ok(x > 0.9 && x < 1.45, `gap ${A} ${i} ${x}`); for (let j = i + 1; j < G.N; j++) ok(d(G.cell(i), G.cell(j)) > 0.8, `overlap ${A} ${i} ${j}`); }
  for (let c = 0; c < A; c++) { for (let p = 2; p <= G.end; p += A) ok(G.tint(G.idx(c, p)) === c, 'tint'); ok(Math.abs(d(G.at(c, G.end), G.at(c, G.end + 1)) - 1) < 1e-9, 'lane'); }
  ok(G.own(G.f0) && G.own(G.f1), 'flight squares');
}
const runs = Number(process.argv[2]) || 3;
for (const preset of ['redeye']) for (const n of [5, 6, 8, 12, 20, 32, 40]) {
  let laps = 0, time = 0, hits = 0, mx = 0, w = 0;
  for (let g = 0; g < runs; g++) for (const chaos of [0, 1]) {
    const s = R.newGame('h');
    for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
    R.sanitizeSettings(s.settings, { preset, seating: 'all', timer: g % 2 ? 10 : 0 });
    let now = 1e6; ok(R.startGame(s, now) === null && s.all, 'start'); let steps = 0, lap = 0, since = now;
    while (s.phase === 'play' && steps++ < 40000) {
      now += 150;
      const t = s.all; const G = geo(t.A);
      ok(t.planes.flat().every((p) => p >= -1 && p <= G.home), 'pos'); if (t.lap !== lap) { lap = t.lap; since = now; } else if (now - since > 60000) { ok(false, `stuck ${preset} ${n} ${t.stage}`); break; }
      for (const id of t.seats.filter((x) => x && !R.P(s, x)?.bot)) { const k = t.seats.indexOf(id); if (k < 0 || t.stage !== 'pick' || Math.random() > 0.2 || !R.P(s, id)?.on) continue; const st = t.st[k]; if (!st.d) ok(R.act(s, id, { a: 'roll', tid: t.tid }, now) === null, 'roll'); else if (st.pick == null) { ok(R.act(s, id, { a: 'move', i: 9 }, now) === 'bad', 'junk'); ok(R.act(s, id, { a: 'move', i: Math.floor(Math.random() * st.opts.length) }, now) === null, 'pick'); } }
      const v = R.publicView(s, now); if (v.all?.stage === 'pick') ok(!JSON.stringify(v.all.st).includes('"opts"'), 'choices leak'); if (steps % 50 === 0) mx = Math.max(mx, JSON.stringify(v).length);
      if (chaos && Math.random() < 0.003) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.3) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
      if (chaos && Math.random() < 0.001 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
      if (chaos && Math.random() < 0.002) R.hurry(s, now);
      if (s.phase === 'play') R.tick(s, now);
    }
    ok(s.phase === 'over', `unfinished ${preset} ${n}`); if (!chaos) { laps += lap; time += now - 1e6; hits += s.all.hits.reduce((a, b) => a + b, 0) / n; w++; }
  }
  console.log(preset.padEnd(8), String(n).padStart(2), 'players', (laps / w).toFixed(0), 'laps', (time / w / 60000).toFixed(1), 'min', (hits / w).toFixed(1), 'bumps each', 'state', mx, 'B');
}
for (const n of [5, 9, 17, 40]) for (let g = 0; g < runs; g++) for (const chaos of [0, 1]) {
  const s = R.newGame('h');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 1 });
  R.sanitizeSettings(s.settings, { seating: 'cup', timer: 10 });
  let now = 1e6, steps = 0; R.startGame(s, now); ok(s.cup, 'cup'); const sizes = [s.tables.length];
  while (s.phase === 'play' && steps++ < 90000) {
    now += 200;
    if (s.stage === 'bracket') { const on = s.cup.next.flat(); const out = s.players.find((p) => !on.includes(p.id)); if (out) ok(R.act(s, out.id, { a: 'back', id: on[0] }, now) === null, 'back'); ok(R.act(s, on[0], { a: 'back', id: on[1] }, now) !== null, 'no self interest'); ok(s.cup.next.every((x) => x.length > 1), 'lonely table'); if (sizes[sizes.length - 1] !== s.cup.next.length || s.cup.round > sizes.length) { if (s.cup.round > sizes.length) sizes.push(s.cup.next.length); } JSON.stringify(R.publicView(s, now)); }
    if (chaos && Math.random() < 0.001) { const q = s.players.find((x) => x.id === 'p1'); if (q) R.removePlayer(s, 'p1', now); }
    if (s.phase === 'play') R.tick(s, now);
  }
  ok(s.phase === 'over' && s.cup.champ.length === 1, `cup unfinished ${n}`); const top = s.players.slice().sort((a, b) => b.score - a.score)[0]; ok(!s.cup.champ[0] || top.id === s.cup.champ[0], 'champion is not first'); if (!g && !chaos) console.log('tournament', n, 'tables per round', sizes.join(' > '), ((now - 1e6) / 60000).toFixed(0), 'min');
}
console.log('checks', checks, 'fails', fails); process.exit(fails ? 1 : 0);
