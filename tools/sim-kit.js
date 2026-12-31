export function runKit(R, { modes, sizes, games = 3, human, probe, stuckMs = 180000, step = 200, maxMin = 45 }) {
  let fails = 0;
  let checks = 0;
  const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
  const sum = {};
  for (const [name, patch] of Object.entries(modes)) for (const n of sizes) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
    const s = R.newGame('h');
    let now = 1e6;
    for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
    R.sanitizeSettings(s.settings, patch);
    if (R.cantStart(s.settings, n)) continue;
    ok(R.startGame(s, now) === null, `start ${name} n${n}`);
    let stale = now;
    let last = '';
    let late = 0;
    while (s.phase === 'play' && now < 1e6 + maxMin * 60000) {
      now += step;
      for (const p of s.players.filter((x) => !x.bot && x.on && !x.spectator)) {
        if (s.phase !== 'play') break;
        const pub = R.publicView(s, now);
        for (const l of [pub.log || [], ...(pub.tables || []).map((t) => t.log || [])]) ok(l.every((e, i) => !i || e.n > l[i - 1].n), `${name} event numbers go backwards`);
        const pv = R.privateView(s, p.id);
        probe?.(ok, s, pub, pv, p);
        human(R, s, p, pub, pv, now, chaos);
      }
      if (s.phase !== 'play') break;
      if (chaos && Math.random() < 0.006) {
        const q = s.players.filter((x) => x.id !== 'h' && !x.bot)[Math.floor(Math.random() * 2)];
        if (q) { if (Math.random() < 0.15 && s.players.length > 3) R.removePlayer(s, q.id, now); else { q.on = !q.on; q.offAt = q.on ? 0 : now; } }
      }
      if (chaos && late < 4 && Math.random() < 0.003) { late++; R.addPlayer(s, { id: 'late' + late, name: 'L', emoji: 'x', color: '#000000', bot: late % 2 === 0 }); }
      if (chaos && Math.random() < 0.002) R.hurry(s, now);
      if (chaos && Math.random() < 0.001) { const c = JSON.parse(JSON.stringify(s)); Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, c); R.resumed?.(s, now); }
      if (s.phase === 'play') R.tick(s, now);
      const key = `${s.turnId}:${s.n}`;
      if (key !== last) { last = key; stale = now; } else if (now - stale > stuckMs) { ok(false, `stuck ${name} n${n} ${s.stage} ${JSON.stringify(R.publicView(s, now)).slice(-Number(process.env.TAIL || 300))}`); break; }
    }
    ok(s.phase === 'over', `unfinished ${name} n${n}`);
    ok(s.players.every((p) => Number.isFinite(p.score)), 'score nan');
    ok(JSON.stringify(R.publicView(s, now)).length < 60000, 'view too big');
    if (!chaos) { const k = (sum[`${name} n${n}`] ||= { g: 0, t: 0, x: [] }); k.g++; k.t += now - 1e6; k.x.push(s); }
  }
  return { ok, sum, done() { for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(18), `${(v.t / v.g / 60000).toFixed(1)} min`); console.log('checks', checks, 'fails', fails); process.exit(fails ? 1 : 0); } };
}
