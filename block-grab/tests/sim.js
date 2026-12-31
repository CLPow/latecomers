import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
import { cellsAt, maskOf, movesOf, ORI, PIECES, STANDARD, sizeOf } from '../js/pieces.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const boardOf = (t) => { const c = Array(t.w * t.w).fill(0); t.put.forEach(([k, p, o, at]) => cellsAt(p, o, at, t.w).forEach((x) => { c[x] = k + 1; })); return c; };
let slow = 0;
let heavy = 0;
let ticks = 0;
const late = [];
const note = (c, m) => { if (!c) late.push(m); };
const human = (R, s, p, pub, pv, now, chaos) => {
  if (pub.stage !== 'tables' || Math.random() > 0.05) return;
  const t = pub.tables.find((x) => x.seats.includes(p.id));
  if (!t || t.stage !== 'pick' || !t.act.includes(p.id)) return;
  if (t.picked.includes(p.id)) { if (chaos && Math.random() < 0.05) R.act(s, p.id, { a: 'undo' }, now); return; }
  if (chaos && Math.random() < 0.004) { R.act(s, p.id, { a: 'quit' }, now); return; }
  if (chaos && Math.random() < 0.1) R.act(s, p.id, { a: 'place', p: pick(PIECES), o: Math.floor(Math.random() * 9), at: Math.floor(Math.random() * 700) - 20 }, now);
  const k = t.teams.findIndex((g) => g.includes(p.id));
  const mask = maskOf(boardOf(t), t.w, k, t.flags[k]);
  const all = pv.rack.flatMap((id) => movesOf(mask, id).map(([o, at]) => ({ id, o, at })));
  note(all.length, 'asked to move without a legal move');
  const big = Math.max(...all.map((m) => sizeOf(m.id)));
  const m = pick(all.filter((x) => sizeOf(x.id) === big));
  note(R.act(s, p.id, { a: 'place', p: m.id, o: m.o, at: m.at }, now) === null, 'legal move refused');
};
const seen = new WeakMap();
const probe = (ok, s, pub, pv, p) => {
  if (pub.stage !== 'tables' || p.id !== 'h') return;
  for (const t of s.tables) {
    const from = seen.get(t) ?? 0;
    if (t.put.length === from) continue;
    seen.set(t, t.put.length);
    const own = Array(t.w * t.w).fill(-1);
    const team = Array(t.w * t.w).fill(-1);
    const sum = t.teams.map(() => 0);
    t.put.forEach(([k, id, o, at], i) => {
      const cs = cellsAt(id, o, at, t.w);
      ok(at % t.w + ORI[id][o].w <= t.w && cs.every((c) => c >= 0 && c < t.w * t.w), 'off the board');
      const hook = cs.some((c) => t.flags[k].includes(c) || [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([dx, dy]) => { const x = c % t.w + dx; const n = c + dy * t.w + dx; return x >= 0 && x < t.w && n >= 0 && n < t.w * t.w && team[n] === k; }));
      ok(hook, 'no corner contact');
      cs.forEach((c) => { ok(own[c] < 0, 'overlap'); own[c] = i; team[c] = k; });
      sum[k] += cs.length;
    });
    for (let c = 0; c < own.length; c++) for (const n of [(c + 1) % t.w ? c + 1 : -1, c + t.w]) if (n > 0 && n < own.length && team[c] >= 0 && team[c] === team[n]) ok(own[c] === own[n], 'same colour edges touch');
    ok(sum.every((v, k) => v === t.ts[k]), 'team score is not squares');
    ok(team.every((k, c) => t.cells[c] === k + 1), 'cells differ from pieces');
    if (s.format !== 'all') ok(t.teams.every((g, k) => t.got[g[0]] === t.ts[k]), 'score is not squares');
  }
  const raw = JSON.stringify({ ...pub, tables: pub.tables.map((t) => ({ ...t, last: 0, put: 0 })) });
  ok(!/"(rack|picks)"/.test(raw), 'secrets in public view');
};
const T0 = R.tick;
const timed = { ...R, tick: (s, now) => { const a = performance.now(); const r = T0(s, now); const d = performance.now() - a; slow = Math.max(slow, d); if (d > 30) heavy++; ticks++; return r; } };
const sizes = (process.argv[3] || '2,3,4,8,16,40').split(',').map(Number);
const run = runKit(timed, { modes: { tables: {}, 'one by one': { turns: 'one' }, cup: { seating: 'cup' }, 'cup one': { seating: 'cup', turns: 'one' }, all: { seating: 'all' }, 'all timed': { seating: 'all', timer: 30 } }, sizes, games: Number(process.argv[2] || 2), human, probe, stuckMs: 4e6, maxMin: 60 });
for (const [k, v] of Object.entries(run.sum)) if (v.x[0].tables.length === 1 && !v.x[0].cup) { const t = v.x.map((s) => s.tables[0]); console.log(k.padEnd(18), 'filled', Math.round(t.reduce((a, x) => a + x.put.reduce((q, m) => q + sizeOf(m[1]), 0) / x.w ** 2, 0) / t.length * 100) + '%', 'turns', Math.round(t.reduce((a, x) => a + x.no, 0) / t.length), 'scores', t[0].ts.join('/'), 'bumps', t[0].seats.reduce((a, id) => a + t[0].st[id][2], 0)); }
const setup = (n, set) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'cat', color: '#888' }); Object.assign(s.settings, set); const e = R.startGame(s, 1000); run.ok(!e, 'setup ' + e); return s; };
const step = (s, now, f) => { for (let i = 0; i < 400 && s.phase === 'play' && !f(); i++) { now += 500; R.tick(s, now); } return now; };
for (const how of ['quit', 'pass', 'mixed']) {
  const s = setup(4, { turns: 'one' });
  const t = s.tables[0];
  let now = 1000;
  for (let i = 0; i < 3; i++) { now = step(s, now, () => t.stage === 'pick' && !t.picks[t.act[0]]); R.act(s, t.act[0], { a: how === 'mixed' ? (i < 2 ? 'pass' : 'quit') : how }, now); now = step(s, now, () => t.stage !== 'pick'); }
  now = step(s, now, () => t.stage === 'pick' || t.stage === 'final');
  run.ok(t.stage === 'pick' && t.act.length === 1, `one by one ended early after ${how}`);
}
{
  const s = setup(5, { seating: 'all' });
  const t = s.tables[0];
  const k = t.teams[0].length < t.teams[1].length ? 0 : 1;
  t.ts[k] = 50;
  t.ts[1 - k] = 20;
  t.teams[k].slice().forEach((id) => R.removePlayer(s, id, 2000));
  t.seats.forEach((id) => R.act(s, id, { a: 'quit' }, 2100));
  step(s, 2100, () => false);
  run.ok(s.phase === 'over' && s.result.win.length === t.teams[1 - k].length, 'no winner after the leading team left');
}
{
  const s = R.newGame('h');
  for (let i = 0; i < 8; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'cat', color: '#888', bot: i > 1 });
  R.startGame(s, 1000);
  run.ok(s.tables.length === 2 && !s.tables.some((t) => t.seats.includes('h') && t.seats.includes('p1')), 'people not spread out');
  R.removePlayer(s, 'p1', 2000);
  run.ok(s.tables.length === 1 && s.tables[0].seats.includes('h') && s.players.length === 4, 'left waiting for a table of bots');
  R.removePlayer(s, s.tables[0].seats.find((x) => x !== 'h'), 2100);
  run.ok(s.tables.length === 1 && s.tables[0].seats.length === 4, 'last table changed size');
}
run.ok(!late.length, late.length + ' ' + late[0]);
run.ok(STANDARD.length === 12 && PIECES.length === 21, 'piece count');
console.log('slowest tick', slow.toFixed(1), 'ms, over 30 ms:', heavy, 'of', ticks);
run.ok(heavy / ticks < 0.0002, 'ticks too slow');
run.done();
