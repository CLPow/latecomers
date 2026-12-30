import * as R from '../js/rules.js';
import { ACTS, ACT_IDS, live, canAct } from '../js/roles.js';

let checks = 0;
const bad = new Map();
const ok = (c, m) => { checks++; if (!c) bad.set(m, (bad.get(m) || 0) + 1); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const games = Number(process.argv[2]) || 6;
const stat = {};
const acts = {};
function human(s, id, now) {
  const t = R.tableOf(s, id);
  if (!t) return;
  const pv = R.privateView(s, id);
  const go = (m) => R.act(s, id, { tid: t.tid, ...m }, now);
  ok(R.act(s, id, { a: 'keep', idx: [9, -1], tid: t.tid }, now) !== null, 'junk keep');
  ok(R.act(s, id, { a: 'do', k: '__proto__', tid: t.tid }, now) !== null, 'junk act');
  if (Math.random() < 0.1) go({ a: 'hush', on: Math.random() < 0.5 });
  const act = () => { const list = ACT_IDS.flatMap((k) => (ACTS[k].aim ? t.seats : [undefined]).map((to) => [k, to])).filter(([k, to]) => !canAct(t, id, k, to)); const [k, to] = pick(list); ok(go({ a: 'do', k, to }) === null, 'legal refused ' + k); };
  if (t.stage === 'turn' && t.seats[t.turn] === id) act();
  else if (pv.opt) { const o = Object.keys(pv.opt).filter((k) => pv.opt[k]); ok(go({ a: Math.random() < 0.6 ? 'pass' : pick([...o, 'pass']) }) === null, 'reaction refused'); } else if (t.stage === 'lose' && t.lose.pid === id) { if (t.lose.owe && Math.random() < 0.5) go({ a: 'owe' }); else ok(go({ a: 'lose', i: pv.cards.findIndex((c) => !c.up) }) === null, 'lose refused'); } else if (pv.swap) { const n = pv.cards.filter((c) => !c.up).length; ok(go({ a: 'keep', idx: Array.from({ length: n }, (_, i) => i) }) === null, 'swap refused'); } else if (t.stage === 'pick' && live(t.cards[id]).length && !t.picks[id]) act();
  else if (t.stage === 'calls' && live(t.cards[id]).length && !t.ans[id]) { const q = Object.keys(t.picks).find((x) => x !== id && ACTS[t.picks[x].k].role); ok(go(pv.blocks.length && Math.random() < 0.5 ? { a: 'block', role: pv.blocks[0] } : q && Math.random() < 0.3 ? { a: 'call', of: q } : { a: 'pass' }) === null, 'crowd refused'); } else if (t.stage === 'counter' && t.counters.includes(id) && !(id in t.counter)) go({ a: pick(['call', 'pass']) });
  else if (pv.mustLose) go({ a: 'lose', i: pv.cards.findIndex((c) => !c.up) });
  else if (t.stage === 'end') go({ a: 'ready' });
  else if (!live(t.cards[id]).length && !pv.bet) go({ a: 'bet', id: pick(R.alive(t)) });
}
const ref = {};
for (const preset of R.PRESETS) for (const seating of ['boards', 'cup', 'all']) for (const n of [2, 3, 4, 6, 7, 13, 24, 40]) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  if (n <= 6 && seating !== 'boards') continue;
  const s = R.newGame('h');
  const bots = g % 3 === 0;
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: bots ? i > 0 : i > 2 });
  R.sanitizeSettings(s.settings, { preset, seating, rounds: [1, 3][g % 2], timer: g % 4 === 3 ? 15 : 0, marker: g % 5 !== 4 });
  let now = 1e6;
  ok(R.startGame(s, now) === null, 'start');
  let steps = 0;
  const seen = new Map();
  while (s.phase === 'play' && steps++ < 60000) {
    now += 300;
    for (const t of s.tables) {
      if (s.stage === 'bracket') break;
      const total = Object.values(t.cards).flat().length + t.deck.length + (t.swap ? t.swap.length - live(t.cards[t.seats[t.turn]]).length : 0) + Object.entries(t.need || {}).reduce((a, [id, q]) => a + (q.swap && t.stage === 'show' ? q.swap.length - live(t.cards[id]).length : 0), 0);
      ok(total === t.copies * 5, `cards lost ${t.stage}`);
      ok(Object.values(t.coins).every((c) => c >= 0 && c < 20), 'coins');
      ok(t.seats.every((id) => R.P(s, id)), 'seat lost');
      const k = seen.get(t.id); const key = `${s.cup?.round}:${t.tid}:${Object.keys(t.ans || {}).length}:${Object.keys(t.picks || {}).length}`; if (!k || k.key !== key) seen.set(t.id, { key, at: now }); else if (now - k.at > 90000 && t.stage !== 'done') { ok(false, `stuck ${t.stage}`); steps = 1e9; }
    }
    if (steps % 7 === 0) { const pub = JSON.stringify(R.publicView(s, now)); ok(!pub.includes('"deck"') && !pub.includes('"up"'), 'hidden cards leaked'); }
    if (s.stage !== 'bracket') for (const p of s.players.filter((x) => !x.bot && x.on)) if (s.phase === 'play' && Math.random() < 0.2) human(s, p.id, now);
    if (chaos && s.phase === 'play' && Math.random() < 0.004) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.3) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && s.phase === 'play' && Math.random() < 0.002 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.002) R.hurry(s, now);
    if (s.phase === 'play') R.tick(s, now);
    for (const t of s.tables) if (bots && t.log) for (const e of t.log) if (!t._c || e.n > t._c) { t._c = e.n; const q = (acts[n > 6 ? seating : 'small'] ||= {}); const kk = e.k === 'act' ? 'act:' + e.a : e.k === 'call' ? (e.ok ? 'call wrong' : 'call right') : e.k; q[kk] = (q[kk] || 0) + 1; }
  }
  ok(s.log.every((e, i, a) => !i || e.n > a[i - 1].n), 'log numbers out of order');
  ok(s.phase === 'over', `unfinished ${preset} ${seating} ${n}`);
  if (seating !== 'cup') ok(s.players.some((p) => p.score > 0), 'no score');
  if (bots && !chaos) { const k = `${preset} ${n > 6 ? seating : ''} ${n}`; const q = (stat[k] ||= [0, 0]); q[0] += (now - 1e6) / 60000; q[1] += s.settings.rounds; }
}
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 8; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000' });
  R.sanitizeSettings(s.settings, { seating: 'all' }); R.startGame(s, now); const t = s.tables[0]; const { tid } = t;
  for (const id of t.seats) R.act(s, id, { a: 'do', k: 'wages', tid: t.tid }, now);
  for (let i = 0; i < 300 && !(t.stage === 'pick' && t.lap === 2); i++) { now += 200; if (t.stage === 'calls') for (const id of t.seats) R.act(s, id, { a: 'pass', tid: t.tid }, now); R.tick(s, now); }
  ok(t.stage === 'pick' && t.lap === 2, 'second lap');
  ok(R.act(s, 'h', { a: 'do', k: 'wages', tid }, now) === 'stale' && !t.picks.h, 'late move from the last lap');
  ok(R.act(s, 'h', { a: 'do', k: 'wages', tid: t.tid }, now) === null, 'fresh move');
}
const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 6; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000' });
  R.startGame(s, now); const t = s.tables[0]; const n = t.tid; const id = t.wait?.[0] || R.publicView(s, now).tables[0].wait[0];
  now += 60000; R.tick(s, now); drop(s, id, now); now += 7000; R.tick(s, now); ok(t.tid === n, 'a short drop keeps the turn'); now += 1200; R.tick(s, now); ok(t.tid !== n, 'a long drop plays the turn');
  const v = t.stage === 'turn' ? t : null; if (!v) for (let i = 0; i < 200 && t.stage !== 'turn'; i++) { now += 200; for (const p of t.seats) R.act(s, p, { a: 'pass', tid: t.tid }, now); R.tick(s, now); }
  R.hurry(s, now); ok(t.stage === 'turn' && t.deadline === now + 20000, 'hurry gives 20 seconds');
}
for (const [k, v] of Object.entries(stat)) console.log(k.padEnd(18), (v[0] / v[1]).toFixed(1), 'min a round');
for (const [k, v] of Object.entries(acts)) console.log(k, JSON.stringify(v));
console.log('checks', checks, 'fails', [...bad.values()].reduce((a, b) => a + b, 0), [...bad].slice(0, 12));
process.exit(bad.size ? 1 : 0);
