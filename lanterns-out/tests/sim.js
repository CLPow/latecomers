import * as R from '../js/rules.js';
import { isBad, cast, helpersFor, NEEDS } from '../js/roles.js';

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
  const go = (m) => R.act(s, id, { tid: t.tid, ...m }, now);
  ok(go({ a: 'pick', to: ['__proto__', 'x'] }) !== null, 'junk pick');
  ok(go({ a: 'accuse', of: 'zz' }) !== null, 'junk accuse');
  ok(go({ a: 'whisper', to: 'tide', x: '' }) !== null, 'empty whisper');
  if (!isBad(t.role[id])) ok(go({ a: 'whisper', to: 'tide', x: 'hi' }) !== null, 'town in the tide room');
  if (!t.dead[id]) ok(go({ a: 'whisper', to: 'dead', x: 'hi' }) !== null, 'living in the dead room');
  if (Math.random() < 0.03) go({ a: 'say', k: pick(['trust', 'doubt', 'x']), of: pick(t.seats) });
  if (Math.random() < 0.03) go({ a: 'whisper', to: pick(t.seats), x: 'psst ' + id });
  if (Math.random() < 0.02) go({ a: 'claim', r: pick([...t.set, 'junk', null]) });
  if (Math.random() < 0.1 && t.notes[id].length) go({ a: 'share', i: Math.floor(Math.random() * t.notes[id].length) });
  const live = R.alive(t);
  if (t.stage === 'deal') go({ a: 'seen' });
  else if (t.stage === 'night') {
    if (t.dead[id]) { if (t.asks) go({ a: 'ballot', i: pick([0, 1, 2]) }); } else if (!t.acts[id]) {
      const n = R.needOf(t, id);
      const l = t.seats.filter((x) => R.canPick(t, id, x));
      const to = [];
      while (to.length < n) { const x = pick(l); if (!to.includes(x)) to.push(x); }
      if (Object.keys(t.dead).length) ok(go({ a: 'pick', to: [Object.keys(t.dead)[0]] }) !== null, 'picked the dead');
      ok(go({ a: 'pick', to }) === null, 'pick refused');
      ok(go({ a: 'pick', to }) !== null, 'picked twice');
    }
  } else if (t.stage === 'day' && !t.dead[id]) {
    if (Math.random() < 0.1 && t.accs < R.accCap(t) && !t.accusers.includes(id)) { const l = live.filter((x) => x !== id && !t.accused.includes(x)); if (l.length) { ok(go({ a: 'accuse', of: pick(l) }) === null, 'accuse refused'); return; } }
    if (R.seems(t, id) === 'clerk' && !t.used[id] && Math.random() < 0.1) ok(go({ a: 'inspect', of: pick(live.filter((x) => x !== id)) }) === null, 'inspect refused');
    if (!t.ready[id]) go({ a: 'ready' });
  } else if (t.stage === 'vote' && !(id in t.votes)) { const can = R.voters(t).includes(id); ok((go({ a: 'vote', yes: Math.random() < 0.5 }) === null) === can, 'vote rule'); } else if (t.stage === 'end') go({ a: 'ready' });
}
for (let n = 5; n <= 40; n++) for (const p of ['auto', 'first', 'harbour', 'full']) for (let i = 0; i < 20; i++) { const c = cast(n, p); ok(c.length === n && c.filter((r) => r === 'tide').length === 1 && c.filter(isBad).length === helpersFor(n) + 1 && c.every(Boolean) && [0, 2].includes(c.filter((r) => r === 'twin').length), `cast ${n} ${p}`); }
for (const preset of ['auto', 'first', 'harbour', 'full']) for (const [n, seating] of preset === 'auto' ? [[5], [6], [7], [8], [9], [10], [12], [13, 'all'], [15, 'all'], [16, 'all'], [20, 'all'], [30, 'all'], [40, 'all'], [24, 'boards'], [40, 'boards']] : [[6], [9], [12]]) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  if (only && !preset.startsWith(only)) continue;
  if (n > 15 && seating === 'all' && g >= Math.max(2, games / 4)) continue;
  const s = R.newGame('h');
  const bots = !chaos;
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: bots || i > 3 });
  R.sanitizeSettings(s.settings, { preset, seating: seating || 'boards', timer: chaos && g % 4 === 3 ? 90 : 0, council: !(chaos && g % 5 === 4), covers: !(chaos && g % 6 === 5) });
  let now = 1e6;
  ok(R.startGame(s, now) === null, 'start');
  ok(s.tables.every((t) => t.seats.length >= 5), 'table too small');
  let steps = 0;
  const seen = new Map();
  while (s.phase === 'play' && steps++ < 80000) {
    now += 300;
    for (const t of s.tables) {
      ok(t.seats.every((id) => R.P(s, id) && t.role[id] && t.notes[id]), 'seat lost');
      const key = `${t.tid}:${Object.keys(t.acts).length}:${Object.keys(t.votes).length}:${t.plan.length}:${Object.keys(t.ready).length}`; const k = seen.get(t.id); if (!k || k.key !== key) seen.set(t.id, { key, at: now }); else if (now - k.at > 120000 && t.stage !== 'done') { ok(false, `stuck ${t.stage}`); steps = 1e9; }
    }
    if (steps % 6 === 0) {
      const v = R.publicView(s, now);
      for (const t of v.tables) if (!['end', 'done'].includes(t.stage)) ok(!t.role && !t.story && !t.fake && !JSON.stringify(t.board).includes('"f"') && !JSON.stringify(t.board).includes('"c"'), 'secrets in the public view');
      for (const p of s.players.slice(0, 4)) { const t = R.tableOf(s, p.id); if (!t) continue; const pv = R.privateView(s, p.id); ok(!JSON.stringify(pv.notes || []).includes('"f":'), 'forged mark leaked'); ok(pv.role !== 'fogbound', 'fogbound told'); if (!pv.bad) ok(!pv.pals && !pv.cover, 'pals leaked'); ok((pv.mail || []).every((m) => m.from === p.id || m.to === p.id || pv.rooms.includes(m.to)), 'mail leaked'); }
    }
    for (const p of s.players.filter((x) => !x.bot && x.on)) if (s.phase === 'play' && Math.random() < 0.15) human(s, p.id, now);
    if (chaos && s.phase === 'play' && Math.random() < 0.002) { const q = s.players.find((x) => !x.bot && x.id !== 'h'); if (q) { if (Math.random() < 0.3) R.removePlayer(s, q.id, now); else { R.setConnected(s, q.id, !q.on); q.offAt = q.on ? 0 : now; } } }
    if (chaos && s.phase === 'play' && Math.random() < 0.001 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.001) R.hurry(s, now);
    if (s.phase === 'play') R.tick(s, now);
  }
  ok(s.phase === 'over', `unfinished ${preset} ${n} ${s.tables.map((t) => t.stage)}`);
  if (bots && s.phase === 'over') for (const t of s.tables) { const q = (stat[`${preset} ${n}${seating ? ' ' + seating : ''}`] ||= { g: 0, town: 0, days: 0, min: 0, votes: 0, ferry: 0, one: 0 }); q.g++; if (t.res.side === 'town') q.town++; q.days += t.day; q.min += (now - 1e6) / 60000; q.votes += (t.days || []).length; q.ferry += t.story.reduce((a, x) => a + (x.ferry?.length || 0), 0); if (t.res.side === 'town' && t.day === 1) q.one++; }
}
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 6; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 0 });
  R.startGame(s, now); const t = s.tables[0];
  t.ready.h = true; t.stage = 'dusk'; t.until = now; t.dusk = { ids: [], n: [], tide: true };
  t.seats.filter((id) => t.role[id] === 'tide').forEach((id) => { t.dead[id] = { d: 1, how: 'ferry', token: true }; });
  now += 200; R.tick(s, now);
  ok(t.stage === 'end' && !t.ready.h, 'day ready flags carried into the end');
}
const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 6; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000' });
  R.startGame(s, now); const t = s.tables[0]; t.stage = 'day'; t.at = now; t.plan = []; t.deadline = 0; t.dead = {}; const [x, ...rest] = t.seats;
  rest.forEach((id) => { t.ready[id] = true; }); now += 60000; drop(s, x, now); now += 8000; R.tick(s, now); ok(t.stage === 'day', 'a short drop keeps the day');
  now += 1200; R.tick(s, now); ok(t.stage !== 'day', 'a long drop lets the day end');
}
{
  let now = 1e6; const s = R.newGame('h'); for (let i = 0; i < 6; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000' });
  R.startGame(s, now); const t = s.tables[0]; const [x, ...rest] = t.seats; t.stage = 'vote'; t.at = now; t.dead = {}; t.votes = Object.fromEntries(rest.map((id) => [id, false])); t.accused = [rest[0]]; t.of = rest[0]; t.deadline = 0; t.botAts = {};
  now += 60000; drop(s, x, now); now += 8000; R.tick(s, now); ok(!(x in t.votes), 'a short drop keeps the vote');
}
for (const [k, q] of Object.entries(stat)) console.log(k.padEnd(16), 'town wins', Math.round((q.town / q.g) * 100) + '%', ' on day one', Math.round((q.one / q.g) * 100) + '%', ' days', (q.days / q.g).toFixed(1), ' votes', (q.votes / q.g).toFixed(1), ' ferried', (q.ferry / q.g).toFixed(1), ' min', (q.min / q.g).toFixed(1), ' games', q.g);
console.log('checks', checks, 'fails', [...bad.values()].reduce((a, b) => a + b, 0), [...bad].slice(0, 12));
process.exit(bad.size ? 1 : 0);
void NEEDS;
