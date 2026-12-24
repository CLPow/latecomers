import * as R from '../js/rules.js';
import { LIBRARY } from '../js/library.js';
const N = Number(process.argv[2] || 1);
let checks = 0, fails = 0, slow = 0;
const ok = (c, m) => { checks++; if (!c && fails++ < 12) console.log('FAIL', m); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function game(id, people, bots, { leave = 0, late = 0, timer = 'off', quiet = 0 } = {}) {
  const C = R.byId(id);
  let now = 1e12;
  const s = R.newGame('p1');
  R.sanitizeSettings(s.settings, { case: id, timer });
  for (let i = 1; i <= people; i++) R.addPlayer(s, { id: 'p' + i, name: 'P' + i, emoji: 'a1', color: '#fff' });
  for (let i = 1; i <= bots; i++) R.addPlayer(s, { id: 'bx' + i, name: 'Bot ' + i, emoji: 'a1', color: '#fff', bot: true });
  const err = R.startGame(s, now);
  ok(err == null, 'start ' + err);
  const seen = [], t0 = now;
  let guard = 0, last = '';
  while (s.phase === 'play' && guard++ < 60000) {
    now += 200;
    const a = performance.now(); R.tick(s, now); slow = Math.max(slow, performance.now() - a);
    if (s.phase !== 'play') break;
    const key = s.step + ':' + s.stage;
    if (key !== last) { last = key; seen.push(s.stage + (s.ref || s.act)); if (leave && s.stage === 'search') { const x = s.players.find((p) => !p.bot && p.id !== 'p1'); if (x) R.removePlayer(s, x.id, now); } if (late && s.stage === 'talk') { R.addPlayer(s, { id: 'late' + s.step, name: 'L', emoji: 'a1', color: '#fff' }); const f = R.privateView(s, 'late' + s.step).free; if (f?.length) ok(R.act(s, 'late' + s.step, { a: 'take', tb: f[0][0], r: f[0][1] }, now) == null, 'take'); } }
    for (const p of s.players.filter((x) => !x.bot)) {
      if (quiet && p.id === 'p2') continue;
      if (Math.random() > 0.12) continue;
      const t = R.tableOf(s, p.id) || s.tables.find((x) => x.room.includes(p.id));
      if (!t) continue;
      if (s.stage === 'cast') { if (!s.ready[p.id]) { const f = Object.keys(t.seats).filter((r) => !t.seats[r]); R.act(s, p.id, Math.random() < 0.7 && f.length ? { a: 'role', r: pick(f) } : { a: 'ready' }, now); } }
      else if (s.stage === 'search') { if (t.picks[p.id] > 0) R.act(s, p.id, { a: 'search', at: pick(C.places)[0] }, now); else if (!s.ready[p.id]) R.act(s, p.id, { a: 'ready' }, now); }
      else if (s.stage === 'talk' && now - s.stageAt < 9000) { const c = Object.keys(t.cards).find((x) => t.cards[x].by === p.id && !t.cards[x].shown); if (c && Math.random() < 0.5) ok(R.act(s, p.id, { a: 'show', c }, now) == null, 'show'); else R.act(s, p.id, pick([{ a: 'claim', who: C.cast[0].id, pl: C.places[0][0], at: '21:40' }, { a: 'note', text: 'hm' }, { a: 'note', text: 'psst', to: Object.values(t.seats).find((x) => x && x !== p.id) }, { a: 'question', r: Object.keys(C.asks)[0], i: 0 }]), now); }
      else if (s.stage === 'vote') R.act(s, p.id, { a: 'vote', ...Object.fromEntries(C.ask.map(([q, o]) => [q, pick(o)])) }, now);
      else if (['read', 'talk'].includes(s.stage) && !s.ready[p.id]) R.act(s, p.id, { a: 'ready' }, now);
    }
    if (guard % 25 === 0) {
      const pub = JSON.stringify(R.publicView(s, now));
      for (const t of s.tables) {
        const ids = Object.values(t.seats).filter(Boolean);
        ok(new Set(ids).size === ids.length, 'seat twice');
        if (s.stage !== 'cast') ok(C.cast.every((c) => c.flex || t.seats[c.id]), 'empty core role');
        ok(ids.every((x) => R.P(s, x)), 'ghost seat');
        for (const [c, v] of Object.entries(t.cards)) if (!v.shown && s.tables.length === 1) ok(!pub.includes(`"${c}"`), 'public view shows hidden card ' + c);
        for (const id of ids) {
          const v = R.privateView(s, id);
          for (const e of v.log) ok(!((e.k === 'found' || e.k === 'whisper') && e.by !== id && e.to !== id), 'private entry leak');
          ok(v.log.every((e, i) => e.i === i && e.n == null), 'gap in log');
        }
        if (s.stage === 'vote') ok(!pub.includes('"tally"'), 'tally early');
      }
      ok(s.stage === 'cast' || s.act > 3 || !/"end":"/.test(pub), 'ending early');
    }
  }
  ok(s.phase === 'over', `${id} ${people}+${bots} stuck at ${s.stage}`);
  for (const t of s.tables) {
    const key = Object.values(C.surface).flat();
    ok(key.every((c) => t.cards[c]?.shown), 'key cards not public');
    ok(['caught', 'missed'].includes(t.end), 'no ending');
    const ids = t.log.filter((e) => e.k === 'line').map((e) => e.id);
    ok(C.scenes.every((x) => x.lines.every((l) => ids.includes(l.id))), 'line missing from log');
    ok(new Set(ids).size === ids.length, 'line logged twice');
  }
  return { min: (now - t0) / 60000, caught: s.tables.filter((t) => t.end === 'caught').length / s.tables.length, tables: s.tables.length };
}
for (const c of LIBRARY) {
  const r = [];
  for (let k = 0; k < 3 * N; k++) for (const n of [2, 3, 5, 6, 7, 13, 24, 40]) r.push(game(c.id, n, n < 5 ? 5 - n : 0));
  for (let k = 0; k < 4 * N; k++) { r.push(game(c.id, 6, 0, { leave: 1 })); r.push(game(c.id, 5, 0, { late: 1 })); r.push(game(c.id, 4, 1, { timer: 'on', quiet: 1 })); }
  let bots = 0; const g = 40 * N; for (let k = 0; k < g; k++) bots += game(c.id, 1, 5).caught;
  console.log(c.id, 'games', r.length + g, 'spoken+forced minutes', Math.min(...r.map((x) => x.min)).toFixed(1), 'to', Math.max(...r.map((x) => x.min)).toFixed(1), 'bots catch', Math.round(100 * bots / g) + '%');
}
console.log(`slowest tick ${slow.toFixed(1)} ms; checks ${checks} fails ${fails}`);
process.exitCode = fails ? 1 : 0;
