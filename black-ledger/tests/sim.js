import * as R from '../js/rules.js';
import { isBad, cast, moleCount } from '../js/roles.js';

let checks = 0;
const bad = new Map();
const ok = (c, m) => { checks++; if (!c) bad.set(m, (bad.get(m) || 0) + 1); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const games = Number(process.argv[2]) || 6;
const only = process.argv[3];
const stat = {};
function human(s, id, now) {
  const t = R.tableOf(s, id);
  if (!t) return;
  const pv = R.privateView(s, id);
  const go = (m) => R.act(s, id, { tid: t.tid, ...m }, now);
  ok(go({ a: 'pick', id: '__proto__' }) !== null, 'junk pick');
  ok(go({ a: 'audit', x: 'zz', y: id }) !== null, 'junk audit');
  if (Math.random() < 0.05) go({ a: 'say', k: pick(['trust', 'doubt', 'x']), of: pick(t.seats) });
  if (t.stage === 'deal') go({ a: 'seen' });
  else if (t.stage === 'pick' && t.seats[t.lead] === id) { const q = t.jobs[t.job].q; if (t.crew.length < q) ok(go({ a: 'pick', id: pick(t.seats.filter((x) => !t.crew.includes(x))) }) === null, 'pick refused'); else { ok(go({ a: 'pick', id: pick(t.seats.filter((x) => !t.crew.includes(x))) }) === 'crew-full', 'overfull'); ok(go({ a: 'propose' }) === null, 'propose refused'); } } else if (t.stage === 'vote' && !(id in t.votes)) ok(go({ a: 'vote', yes: Math.random() < 0.6 }) === null, 'vote refused');
  else if (t.stage === 'run' && t.crew.includes(id) && !(id in t.plays)) { if (!pv.bad) ok(go({ a: 'run', cut: true }) === 'runner-cut', 'runner could cut'); ok(go({ a: 'run', cut: pv.bad && Math.random() < 0.7 }) === null, 'run refused'); } else if (t.stage === 'audit' && t.asker === id) { const l = t.seats.filter((x) => x !== id); ok(go({ a: 'audit', x: l[0], y: l[1] }) === null, 'audit refused'); } else if (t.stage === 'guess' && pv.bad) { const g = pick(t.seats.filter((x) => !isBad(t.role[x]))); ok(go({ a: 'point', id: g }) === null, 'point refused'); if (pv.role === 'cleaner') ok(go({ a: 'accuse', id: g }) === null, 'accuse refused'); } else if (t.stage === 'end') go({ a: 'ready' });
}
for (let n = 5; n <= 40; n++) for (const p of R.PRESETS) { const c = cast(n, p); ok(c.length === n && c.filter(isBad).length === moleCount(n, p) && moleCount(n, p) * 2 < n, `cast ${n} ${p}`); }
for (const preset of R.PRESETS) for (const [n, seating] of [[5], [6], [7], [8], [9], [10], [11, 'boards'], [12, 'all'], [16, 'all'], [24, 'all'], [24, 'boards'], [40, 'all'], [40, 'boards']]) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  if (only && !preset.startsWith(only)) continue;
  const s = R.newGame('h');
  const bots = !chaos;
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: bots || i > 2 });
  R.sanitizeSettings(s.settings, { preset, seating: seating || 'boards', nights: chaos ? pick([1, 2]) : 1, timer: g % 4 === 3 ? 60 : 0, audit: g % 5 !== 4 });
  let now = 1e6;
  ok(R.startGame(s, now) === null, 'start');
  ok(s.tables.every((t) => t.seats.length >= 5), 'table too small');
  let steps = 0;
  const seen = new Map();
  while (s.phase === 'play' && steps++ < 60000) {
    now += 300;
    for (const t of s.tables) {
      ok(t.seats.every((id) => R.P(s, id) && t.role[id]), 'seat lost');
      ok(t.crew.length <= t.jobs[t.job].q && new Set(t.crew).size === t.crew.length, 'crew');
      const key = `${t.tid}:${t.crew.length}:${Object.keys(t.votes).length}:${Object.keys(t.plays).length}`; const k = seen.get(t.id); if (!k || k.key !== key) seen.set(t.id, { key, at: now }); else if (now - k.at > 90000 && t.stage !== 'done') { ok(false, `stuck ${t.stage}`); steps = 1e9; }
    }
    if (steps % 5 === 0) { const v = R.publicView(s, now); for (const t of v.tables) if (!['end', 'done'].includes(t.stage)) ok(!t.role && !t.hist.some((h) => h.cut) && !JSON.stringify(t).includes('bookkeeper'), 'roles leaked'); }
    for (const p of s.players.filter((x) => !x.bot && x.on)) if (s.phase === 'play' && Math.random() < 0.2) human(s, p.id, now);
    if (chaos && s.phase === 'play' && Math.random() < 0.004) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.3) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && s.phase === 'play' && Math.random() < 0.002 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.002) R.hurry(s, now);
    if (s.phase === 'play') R.tick(s, now);
  }
  ok(s.phase === 'over', `unfinished ${preset} ${n}`);
  if (bots) for (const t of s.tables) { const q = (stat[`${preset} ${n}${n > 10 ? ' ' + seating : ''}`] ||= { g: 0, good: 0, jobs: 0, hunt: 0, min: 0, props: 0, forced: 0 }); q.g++; if (t.res.side === 'good') q.good++; if (t.won >= t.goal) q.jobs++; if (t.res.why === 'hunt') q.hunt++; q.min += (now - 1e6) / 60000; q.props += t.hist.length; q.forced += t.hist.filter((h) => h.forced).length; }
}
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 10; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 0 });
  R.startGame(s, now); const t = s.tables[0]; t.lead = t.seats.findIndex((id) => id !== 'h'); R.act(s, 'h', { a: 'seen' }, now);
  for (let i = 0; i < 200 && !(t.stage === 'pick' && t.crew.length); i++) { now += 200; R.tick(s, now); }
  ok(t.plan?.length === t.jobs[0].q, 'bot has a plan');
  const boss = t.seats[t.lead]; R.P(s, boss).bot = false;
  for (const id of t.seats) if (t.crew.length < t.jobs[0].q && !t.crew.includes(id)) R.act(s, boss, { a: 'pick', id, tid: t.tid }, now);
  ok(R.act(s, boss, { a: 'propose', tid: t.tid }, now) === null, 'taken over seat proposes');
  for (let i = 0; i < 200 && t.stage !== 'pick'; i++) { now += 200; for (const id of t.seats) if (!R.P(s, id).bot || t.tries < 1) R.act(s, id, { a: 'vote', yes: false, tid: t.tid }, now); R.tick(s, now); }
  ok(t.stage === 'pick' && !t.plan, 'old plan kept for the next leader');
}
const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 6; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000' });
  R.startGame(s, now); const t = s.tables[0]; t.seats.forEach((id) => R.act(s, id, { a: 'seen' }, now)); now += 3600; R.tick(s, now); ok(t.stage === 'pick', 'to pick');
  const boss = t.seats[t.lead]; now += 60000; R.tick(s, now); drop(s, boss, now); now += 8000; R.tick(s, now); ok(t.stage === 'pick' && !t.crew.length, 'a short drop keeps the turn');
  now += 1200; R.tick(s, now); ok(t.stage === 'vote', 'a long drop plays the turn');
}
for (const [k, q] of Object.entries(stat)) console.log(k.padEnd(18), 'good wins', Math.round((q.good / q.g) * 100) + '%', ' three jobs', Math.round((q.jobs / q.g) * 100) + '%', ' hunted', q.jobs ? Math.round((q.hunt / q.jobs) * 100) + '%' : '-', ' crews', (q.props / q.g).toFixed(1), ' forced', (q.forced / q.g).toFixed(2), ' min', (q.min / q.g).toFixed(1), ' games', q.g);
console.log('checks', checks, 'fails', [...bad.values()].reduce((a, b) => a + b, 0), [...bad].slice(0, 12));
process.exit(bad.size ? 1 : 0);
