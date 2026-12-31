import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
import { KINDS, make, makeBomb, valid, right, wrong, excerpt } from '../js/puzzles.js';

let bad = 0;
let tries = 0;
const must = (c, m) => { tries++; if (!c && ++bad < 20) console.log('FAIL', m); };
const get = (t, x) => { const l = t.filter((r) => String(r[0]) === String(x)); if (l.length !== 1) throw new Error('row not unique'); return l[0]; };
const solve = {
  wires: ({ w }, a, b) => { for (const c of a.list) { const n = w.filter((x) => x === c).length; if (!n) continue; if (n > 1) return b.many === 'first' ? w.indexOf(c) : w.lastIndexOf(c); const i = w.indexOf(c); if (b.one === 'it') return i; if (b.one === 'right') return i === 4 ? 0 : i + 1; return i === 0 ? 4 : i - 1; } return null; },
  dial: (v, a, b) => get(a.t, v.e)[1] + get(b.t, v.l)[1],
  toggles: (v, a, b) => { const up = [0, 0, 0, 0, 0]; get(a.t, v.c)[1].forEach((i) => { up[i] = 1; }); const f = [3, 5, 7, 9].includes(v.n) ? b.odd : b.even; up[f] = up[f] ? 0 : 1; return up; },
  weights: (v, a, b) => { const l = v.p.map((x, i) => [get(a.t, x)[1], i]); l.sort((x, y) => x[0] - y[0]); must(new Set(l.map((x) => x[0])).size === 4, 'equal weights'); must(b.up.includes(v.l) !== b.down.includes(v.l), 'lamp rule'); return (b.up.includes(v.l) ? l : l.reverse()).map((x) => x[1]); },
  mouse: (v, a, b) => { let x = v.at % 4; let y = Math.floor(v.at / 4); for (const r of [get(a.t, v.e), get(b.t, v.l)]) { for (let i = 0; i < Math.abs(r[1]); i++) { x += Math.sign(r[1]); if (x > 3) x = 0; if (x < 0) x = 3; } for (let i = 0; i < Math.abs(r[2]); i++) { y += Math.sign(r[2]); if (y > 3) y = 0; if (y < 0) y = 3; } } return y * 4 + x; },
  codes: (v, a, b) => { const l = v.c.map((c, i) => [c, i]).filter(([c]) => a.l.includes(c[0]) && b.n.includes(c[1])); must(l.length === 1, 'codes not unique'); must(v.c.filter((c) => a.l.includes(c[0])).length > 1 && v.c.filter((c) => b.n.includes(c[1])).length > 1, 'one page is enough'); return l[0][1]; },
  tape: (v, a, b) => { const c = get(b.t, get(a.t, v.p)[1])[1]; must(v.b.filter((x) => x === c).length === 1, 'tape button'); return c; },
  gauges: (v, a, b) => { const n = v.g[get(a.t, v.l)[1]]; const l = b.r.filter((r) => n >= r[0] && n <= r[1]); must(l.length === 1 && v.b.includes(l[0][2]), 'gauge range'); return l[0][2]; },
  faces: (v, a, b) => { const A = v.f.filter((f) => f[0] === a.hat && f[1] === a.gl); const l = v.f.map((f, i) => [f, i]).filter(([f]) => f[0] === a.hat && f[1] === a.gl && f[2] === b.mo && f[3] === b.bow); must(l.length === 1 && A.length > 1, 'faces not unique'); return l[0][1]; },
  wind: (v, a, b) => { const n = (k) => v.i.filter((x) => x === k).length; let z = n(0) * get(a.t, 0)[1] + n(1) * get(a.t, 1)[1] + n(2) * get(b.t, 2)[1]; if (n(b.more) > n(b.more ? 0 : 1)) z += b.by; return z; },
};
const hits = {};
for (let i = 0; i < 3000; i++) for (const k of KINDS) {
  const q = make(k);
  const v = solve[k](q.v, q.a, q.b);
  must(JSON.stringify(v) === JSON.stringify(q.ans), `${k} answer differs`);
  must(valid(q, v) && right(q, v), `${k} answer refused`);
  const w = wrong(q);
  must(valid(q, w) && !right(q, w), `${k} wrong() is not a wrong answer`);
  const ea = { ...q.a, ...excerpt(q, 'a') };
  const eb = { ...q.b, ...excerpt(q, 'b') };
  must(JSON.stringify(solve[k](q.v, ea, eb)) === JSON.stringify(v), `${k} read-aloud lines give another answer`);
  for (const x of [null, undefined, -1, 99, 1.5, '1', [], {}, [0, 0, 0, 0], NaN]) if (valid(q, x)) must(JSON.stringify(x) === JSON.stringify(q.ans) || !right(q, x), `${k} odd input`);
  (hits[k] ||= new Set()).add(JSON.stringify(v));
}
for (let i = 0; i < 4000; i++) {
  const { fin } = makeBomb(['dial']);
  const fits = (w, [x, y], j) => (x === 'g' ? w.g !== y : x === 'side' ? (y === 'l') === (j < 3) : w[x] === y);
  const left = (st) => fin.w.map((w, j) => j).filter((j) => st.every((q) => fits(fin.w[j], q, j)));
  must(left(fin.st.slice(0, 3)).join() === String(fin.ans) && left(fin.st).join() === String(fin.ans), 'final wire not unique');
  for (let k = 0; k < 3; k++) must(left(fin.st.slice(0, 3).filter((_, j) => j !== k)).length > 1, 'final clue not needed');
}
console.log('puzzles', tries, 'bad', bad, Object.entries(hits).map(([k, v]) => `${k}:${v.size}`).join(' '));

const human = (R, s, p, pub, pv, now, chaos) => {
  const r = Math.random();
  if (pub.stage !== 'bomb') { if (r < 0.05) R.act(s, p.id, { a: 'ready' }, now); return; }
  if (r < 0.004) { for (const m of [{ a: 'try' }, { a: 'try', p: 99, v: 0 }, { a: 'try', p: 'f', v: 'x' }, { a: 'look', p: -1 }, { a: 'look', p: 'a' }, { a: 'tell', p: 0, v: null }, { a: 'zzz' }, { a: 'try', p: '__proto__', v: {} }]) R.act(s, p.id, m, now); return; }
  const t = R.teamOf(s, p.id);
  if (!t || t.state !== 'live') return;
  const ok = Math.random() < 0.9;
  const answer = (at) => { const q = s.bomb.panels[at]; return at === 'f' ? (ok ? s.bomb.fin.ans : (s.bomb.fin.ans + 2) % 6) : ok ? q.ans : wrong(q); };
  if (pv.role === 'hold') {
    if (r < 0.01) { const l = pv.done.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0); R.act(s, p.id, { a: 'look', p: l[Math.floor(Math.random() * l.length)] ?? 0 }, now); }
    else if (r < 0.02) R.act(s, p.id, { a: 'ask' }, now);
    else if (r < 0.028) { const at = pv.fin ? 'f' : pv.cur; R.act(s, p.id, { a: 'try', p: at, v: answer(at) }, now); }
  } else if (pv.bot && (pv.bot.face || pv.bot.fin) && r < 0.012) R.act(s, p.id, { a: 'tell', p: pv.bot.p, v: answer(pv.bot.p) }, now);
};
const why = {};
const count = new WeakMap();
const probe = (ok, s, pub, pv, p) => {
  if (pub.phase !== 'play') return;
  if ((count.set(s, (count.get(s) || 0) + 1), count.get(s) % 7)) return;
  const flat = JSON.stringify({ ...pub, log: 0, settings: 0 });
  ok(!/"(panels|fin|ans|own|said|plan|queue|told|pages|wire|st)":/.test(flat), 'secret in the public view');
  ok(!/"(ans|wire)":/.test(JSON.stringify(pv)), 'answer in a private view');
  const seat = s.teams.flatMap((t) => t.ids);
  ok(new Set(seat).size === seat.length, 'seated twice');
  if (s.stage !== 'bomb') return;
  for (const t of s.teams) {
    if (t.state !== 'live') continue;
    const on = t.ids.filter((id) => { const q = R.P(s, id); return q && (q.bot || q.on); });
    if (on.length < 2) continue;
    const got = {};
    for (const id of t.ids) {
      const v = R.privateView(s, id);
      if (v.role === 'hold') { ok(!v.pages && !v.clue, 'holder sees the manual'); continue; }
      ok(!v.panels && (!v.bot || R.P(s, t.holder).bot), 'reader sees the bomb');
      (v.pages || []).forEach((x) => { if (x.a) got[`${x.p}a`] = 1; if (x.b) got[`${x.p}b`] = 1; });
    }
    if (R.P(s, t.holder)?.on || R.P(s, t.holder)?.bot) ok(Object.keys(got).length === t.done.length * 2, `pages missing ${Object.keys(got).length}/${t.done.length * 2}`);
  }
  void p;
};
const modes = {};
for (const level of R.LEVELS) for (const clock of R.CLOCKS) modes[`${level} ${clock}`] = { level, clock };
const sizes = (process.argv[3] || '2,3,4,6,7,12,40').split(',').map(Number);
const run = runKit(R, { modes, sizes, games: Number(process.argv[2] || 1), human, probe, stuckMs: 400000, maxMin: 40 });
run.ok(!bad, 'puzzles');

const mk = (n, set = {}) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? `p${i}` : 'h', name: `P${i}`, emoji: 'x', color: '#000000' }); R.sanitizeSettings(s.settings, set); R.startGame(s, 1000); let now = 1000; while (s.stage !== 'bomb') { now += 500; R.tick(s, now); } return [s, now]; };
{
  const [s, now] = mk(4);
  const t = s.teams[0];
  const was = t.holder;
  if (was === 'h') { R.act(s, 'h', { a: 'look', p: 1 }, now); }
  Object.assign(R.P(s, was), { on: false, offAt: now });
  R.tick(s, now + 3000);
  run.ok(t.holder === was, 'holder replaced too soon');
  R.tick(s, now + 7500);
  run.ok(t.holder !== was && !Object.values(t.own).includes(t.holder) && !Object.values(t.own).includes(was), 'holder not replaced');
  R.addPlayer(s, { id: 'new', name: 'N', emoji: 'x', color: '#000000' });
  run.ok(R.privateView(s, 'new').pages.length > 0, 'late joiner has no page');
  t.ids.slice().filter((x) => x !== 'h').forEach((x) => R.removePlayer(s, x, now + 8000));
  run.ok(t.ids.length >= 2 && t.ids.includes('h') && t.ids.some((x) => R.P(s, x).bot), 'no bot help for the last one');
}
{
  const [s, now] = mk(2, { clock: 'off' });
  const t = s.teams[0];
  const q = s.bomb.panels[0];
  R.act(s, t.holder, { a: 'try', p: 0, v: wrong(q) }, now);
  run.ok(t.miss === 1 && t.state === 'live' && R.act(s, t.holder, { a: 'try', p: 0, v: wrong(q) }, now + 100) === 'busy', 'mistake 1');
  R.act(s, t.holder, { a: 'try', p: 0, v: wrong(q) }, now + 2000);
  R.act(s, t.holder, { a: 'try', p: 0, v: wrong(q) }, now + 4000);
  run.ok(t.state === 'boom', 'three mistakes');
}
{
  const [s, now] = mk(2);
  const t = s.teams[0];
  const end = t.end;
  R.act(s, t.holder, { a: 'try', p: 0, v: wrong(s.bomb.panels[0]) }, now);
  run.ok(t.end === end - 20000, 'penalty');
  run.ok(R.act(s, t.holder, { a: 'try', p: 'f', v: 0 }, now + 1500) === 'not-now', 'final too early');
  s.bomb.panels.forEach((q, i) => run.ok(R.act(s, t.holder, { a: 'try', p: i, v: q.ans }, now + 2000 + i) === null && t.done[i], 'solve'));
  R.act(s, t.holder, { a: 'try', p: 'f', v: s.bomb.fin.ans }, now + 9000);
  run.ok(t.state === 'cut' && !JSON.stringify(R.publicView(s, now)).includes('"wire"'), 'cut');
  R.tick(s, now + 12000);
  run.ok(t.state === 'safe' && t.safe === 1, 'safe');
}
for (const [name, safe, pts, winners] of [['none defused', [0, 0], [9, 4], 0], ['tie', [2, 2], [50, 50], 2], ['more bombs', [1, 2], [90, 10], 1], ['more time', [1, 1], [90, 10], 1], ['time beats panels', [1, 1], [10, 90], 1]]) {
  let [s, now] = mk(8);
  for (let i = 0; i < 900 && s.phase === 'play'; i++) { now += 1000; s.teams.forEach((t, k) => { if (t.state === 'live' && t.end) t.end = now; t.safe = safe[k]; t.secs = pts[k]; }); R.tick(s, now); }
  run.ok(s.phase === 'over' && s.teams.filter((t) => s.result.win.includes(t.ids[0])).length === winners, `winner: ${name}`);
}
{
  const [s, now] = mk(6);
  const t = s.teams[0];
  for (let i = 0; i < 4; i++) R.addPlayer(s, { id: 'x' + i, name: 'X' + i, emoji: 'x', color: '#000000' });
  R.act(s, t.holder, { a: 'look', p: 1 }, now);
  R.act(s, t.holder, { a: 'try', p: 0, v: s.bomb.panels[0].ans }, now + 100);
  run.ok(t.done[0] && t.cur === 1, 'solving one panel moved the holder off another');
  s.bomb.panels.forEach((q, i) => { if (i) R.act(s, t.holder, { a: 'try', p: i, v: q.ans }, now + 2000 + i * 1000); });
  const l = t.ids.filter((x) => x !== t.holder).map((x) => R.privateView(s, x).clue);
  run.ok(l.length > 5 && l.every((c) => c?.length), 'a reader has no last clue');
}
const won = {};
for (const [k, v] of Object.entries(run.sum)) v.x.forEach((s) => { if (!s.result) return; const m = k.split(' n')[0]; (won[m] ||= [0, 0]); s.result.teams.forEach((t) => t.hist.forEach((h) => { won[m][h]++; })); });
console.log(Object.entries(won).map(([k, [b, g]]) => `${k}: ${Math.round(g / (b + g) * 100)}% defused`).join(' · '));
void why;
run.done();
