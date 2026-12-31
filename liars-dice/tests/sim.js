import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';

const rand = (n) => Math.floor(Math.random() * n);
const human = (R, s, p, pub, pv, now) => {
  if (Math.random() > 0.08) return;
  const t = pub.tables?.find((x) => x.seats.includes(p.id));
  if (!t || !pub.wait.includes(p.id)) { if (pub.cup?.next) R.act(s, p.id, { a: 'back', id: pub.cup.next.flat()[0] }, now); return; }
  if (t.stage === 'pick') { R.act(s, p.id, { a: 'pick', v: rand(2), tid: t.tid }, now); return; }
  if (t.bid && Math.random() < 0.3) { R.act(s, p.id, { a: 'call' }, now); return; }
  const f = 1 + rand(6);
  const z = rand(2) === 1;
  const r = R.range({ total: t.total, bid: t.bid, all: t.all, ones: s.settings.ones }, f, z);
  R.act(s, p.id, { a: 'claim', f, z, q: r ? r[0] + rand(2) : rand(9) }, now);
};
const seen = new WeakMap();
const probe = (ok, s, pub, pv, p) => {
  if (!pub.tables) return;
  ok(!/"dice":\{/.test(JSON.stringify(pub.tables.filter((t) => t.stage !== 'lift'))) && pub.tables.every((t) => t.stage === 'lift' || !t.show), 'dice leak');
  ok(pub.tables.every((t) => t.bids.every((b) => !('ok' in b))), 'truth leak');
  const mine = s.tables.find((t) => t.seats.includes(p.id));
  ok(!pv.dice || pv.dice === mine.dice[p.id], 'someone else’s dice');
  for (const t of s.tables) {
    if (t.stage !== 'done') ok(t.seats.every((id) => (t.dice[id]?.length || 0) === (t.left[id] || 0)), 'dice conservation');
    ok(t.seats.every((id) => t.left[id] >= 0 && t.left[id] <= s.settings.dice), 'dice out of range');
    ok(!t.bid || (t.bid.q >= 1 && t.bid.q <= R.totalOf(t) && !(t.bid.f === 1 && s.settings.ones === 'wild')), 'illegal claim');
    if (!t.all) for (let i = 1; i < t.bids.length; i++) { const [a, b] = [t.bids[i - 1], t.bids[i]]; ok(b.q > a.q || (b.q === a.q && (b.z && !a.z ? true : !!a.z === !!b.z && (b.f === 1 ? s.settings.ones === 'zhai' : b.f > a.f && !(a.f === 1 && a.z)))), `claim not higher ${JSON.stringify([a, b])}`); if (a.z && !b.z) ok(b.q >= a.q + 2, 'strict to wild'); }
    if (t.show) { ok(t.show.ok === (t.show.count >= t.bid.q), 'verdict'); if (!t.all) ok(t.show.lose.length === 1, 'one loser'); }
    const was = seen.get(t);
    const total = R.totalOf(t);
    if (was && !t.all && t.no === was.no + 1) ok(total === was.total - 1, 'one die lost');
    if (was && !t.all && t.no > was.no + 1) ok(total === was.total - (t.no - was.no), 'dice lost per round');
    seen.set(t, { no: t.no, total });
  }
};
const modes = {};
for (const seating of ['boards', 'cup', 'all']) for (const ones of R.ONES) modes[`${seating} ${ones}`] = { seating, ones };
modes['boards timed 3'] = { dice: 3, timer: 20 };
const run = runKit(R, { modes, sizes: (process.argv[3] || '2,3,6,12,40').split(',').map(Number), games: Number(process.argv[2] || 2), human, probe, stuckMs: 240000, maxMin: 90 });
const c = (o) => ({ total: 20, bid: null, all: false, ones: 'zhai', ...o });
const is = (a, b, m) => run.ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
is(R.range(c({}), 4, false), [4, 20], 'opening');
is(R.range(c({ bid: { q: 6, f: 4 } }), 5, false), [6, 20], 'same number, higher face');
is(R.range(c({ bid: { q: 6, f: 4 } }), 4, false), [7, 20], 'same face');
is(R.range(c({ bid: { q: 6, f: 6 } }), 2, true), [6, 20], 'strict beats an equal wild claim');
is(R.range(c({ bid: { q: 6, f: 2, z: true } }), 6, false), [8, 20], 'back to wild needs two more');
is(R.range(c({ bid: { q: 6, f: 6, z: true } }), 1, false), [6, 20], 'strict ones top strict sixes');
is(R.range(c({ bid: { q: 6, f: 1, z: true } }), 6, true), [7, 20], 'nothing tops ones');
is(R.range(c({ ones: 'wild' }), 1, false), null, 'no claiming wild ones');
is(R.range(c({ ones: 'off', bid: { q: 3, f: 1 } }), 2, true), [3, 20], 'plain ones are lowest');
is([R.hits([1, 4, 4, 2, 1], 4, false, 'wild'), R.hits([1, 4, 4, 2, 1], 4, true, 'zhai'), R.hits([1, 4, 4, 2, 1], 4, false, 'off')], [4, 2, 2], 'counting');
let truth = 0;
let calls = 0;
for (const v of Object.values(run.sum)) for (const s of v.x) for (const x of Object.values(s.stats)) { truth += x.right; calls += x.right + x.wrong; }
console.log('calls and picks right', `${Math.round((truth / calls) * 100)}%`);
run.done();
