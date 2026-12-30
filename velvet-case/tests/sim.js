import * as R from '../js/rules.js';
import { LIBRARY } from '../js/library.js';
import { mark } from '../js/mark.js';
import { readFileSync } from 'node:fs';
const N = Number(process.argv[2] || 1);
let checks = 0, fails = 0, slow = 0;
const ok = (c, m) => { checks++; if (!c && fails++ < 12) console.log('FAIL', m); };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const keyOf = new Map();
function key(C, p) {
  const k = C.id + p[0];
  if (keyOf.has(k)) return keyOf.get(k);
  const x = p[2].find((o) => mark(C.id, p[0], o) === p[4]);
  const ids = C.cards.filter((c) => c[2] <= p[1] && !(c[3] && !C.locks.some((l) => l[6].includes(c[0])))).map((c) => c[0]);
  const out = [];
  const go = (from, set) => { if (set.length === p[3]) { if (p[5].includes(mark(C.id, p[0], R.theory(x, set)))) out.push(set); return; } for (let i = from; i < ids.length; i++) go(i + 1, [...set, ids[i]]); };
  go(0, []);
  keyOf.set(k, { x, sets: out });
  return keyOf.get(k);
}
const stat = { ok: 0, out: 0, open: 0, broke: 0 };
function prove(s, t, p, C, now, clever) {
  const open = C.proofs.filter((q) => q[1] === s.act && !t.proofs[q[0]]?.end);
  if (!open.length) return;
  if (t.prop) { if (t.prop.by !== p.id && !t.prop.yes.includes(p.id)) R.act(s, p.id, { a: 'second', v: Math.random() < 0.85 ? 1 : 0 }, now); else if (Math.random() < 0.05) R.act(s, p.id, { a: 'second', v: 0 }, now); return; }
  const q = pick(open); const k = key(C, q); const shown = Object.keys(t.cards).filter((c) => t.cards[c].shown);
  if (Math.random() < 0.1) R.act(s, p.id, { a: 'hint', id: q[0] }, now);
  if (Math.random() < 0.02) { R.act(s, p.id, { a: 'propose', p: q[0] }, now); return; }
  const good = Math.random() < clever;
  ok(k.sets.length > 0 && k.sets.some((g) => g.every((c) => shown.includes(c))), `${C.id} ${q[0]} cannot be proved with what is on the table`);
  const e = R.act(s, p.id, { a: 'propose', p: q[0], x: good ? k.x : pick(q[2]), cards: good ? pick(k.sets) : Array.from({ length: q[3] }, () => pick(shown)) }, now);
  if (good) ok(e == null, `propose ${e}`);
}
function game(id, people, bots, { leave = 0, late = 0, timer = 'off', quiet = 0, mode = 'parts', clever = 0.6 } = {}) {
  const C = R.byId(id);
  let now = 1e12;
  const s = R.newGame('p1');
  R.sanitizeSettings(s.settings, { case: id, timer, mode });
  for (let i = 1; i <= people; i++) R.addPlayer(s, { id: 'p' + i, name: 'P' + i, emoji: 'a1', color: '#fff' });
  for (let i = 1; i <= bots; i++) R.addPlayer(s, { id: 'bx' + i, name: 'Bot ' + i, emoji: 'a1', color: '#fff', bot: true });
  const err = R.startGame(s, now);
  ok(err == null, 'start ' + err);
  ok(!!s.det === (mode === 'detective' || people + bots < 2), 'bots without parts');
  const seen = [], t0 = now;
  let guard = 0, last = '';
  while (s.phase === 'play' && guard++ < 60000) {
    now += 200;
    const a = performance.now(); R.tick(s, now); slow = Math.max(slow, performance.now() - a);
    if (s.phase !== 'play') break;
    const key = s.step + ':' + s.stage;
    if (key !== last) { last = key; seen.push(s.stage + (s.ref || s.act)); if (leave && s.stage === 'search') { const x = s.players.find((p) => !p.bot && p.id !== 'p1'); if (x) R.removePlayer(s, x.id, now); } if (late && s.stage === 'talk') { R.addPlayer(s, { id: 'late' + s.step, name: 'L', emoji: 'a1', color: '#fff' }); if (s.det) { R.tick(s, now); ok(!!R.tableOf(s, 'late' + s.step), 'late detective has no table'); } const f = R.privateView(s, 'late' + s.step).free; if (f?.length) ok(R.act(s, 'late' + s.step, { a: 'take', tb: f[0][0], r: f[0][1] }, now) == null, 'take'); } }
    for (const p of s.players.filter((x) => !x.bot)) {
      if (quiet && p.id === 'p2') continue;
      if (Math.random() > 0.12) continue;
      const t = R.tableOf(s, p.id) || s.tables.find((x) => x.room.includes(p.id));
      if (!t) continue;
      if (s.stage === 'cast') { if (!s.ready[p.id]) { const f = Object.keys(t.seats).filter((r) => !t.seats[r]); R.act(s, p.id, Math.random() < 0.7 && f.length ? { a: 'role', r: pick(f) } : { a: 'ready' }, now); } }
      else if (s.stage === 'search') { if (t.picks[p.id] > 0) R.act(s, p.id, { a: 'search', at: pick(C.places)[0] }, now); else if (!s.ready[p.id]) R.act(s, p.id, { a: 'ready' }, now); }
      else if (C.breaks && s.stage === 'talk' && Math.random() < 0.6 && now - s.stageAt < 9000) {
        const said = t.log.filter((e) => e.k === 'line').map((e) => e.id); const shown = Object.keys(t.cards).filter((c) => t.cards[c].shown);
        if (Math.random() < 0.3) R.act(s, p.id, { a: 'press', l: pick(said), c: pick(shown) || '' }, now);
        else if (Math.random() < 0.5) { for (const l of said) for (const c of shown) { const b = C.breaks[mark(C.id, l, c)]; if (b && b[1] <= s.act && !t.broke[b[0]]) { ok(R.act(s, p.id, { a: 'press', l, c }, now) == null && t.broke[b[0]], 'break'); } } }
        else { const k = C.locks.find((q) => q[2] <= s.act && !t.locks[q[0]]); if (k && k[3] === 'code') { ok(R.act(s, p.id, { a: 'unlock', k: k[0], v: 'nope' }, now + 5000) === 'wrong-code', 'bad code opens'); const g = Array.from({ length: 10 ** k[4] }, (_, i) => String(i).padStart(k[4], '0')).find((v) => mark(C.id, k[0], v) === k[5]); ok(R.act(s, p.id, { a: 'unlock', k: k[0], v: g }, now + 9000) == null, 'code'); t.lockAt = 0; } }
      }
      else if (s.stage === 'talk' && now - s.stageAt < 9000) { const c = Object.keys(t.cards).find((x) => t.cards[x].by === p.id && !t.cards[x].shown); if (c && Math.random() < 0.5) ok(R.act(s, p.id, { a: 'show', c }, now) == null, 'show'); else R.act(s, p.id, pick([{ a: 'claim', who: C.cast[0].id, pl: C.places[0][0], at: '21:40' }, { a: 'note', text: 'hm' }, { a: 'note', text: 'psst', to: Object.values(t.seats).find((x) => x && x !== p.id) }, { a: 'question', r: Object.keys(C.asks)[0], i: 0 }]), now); }
      else if (s.stage === 'prove') prove(s, t, p, C, now, clever);
      else if (s.stage === 'vote') R.act(s, p.id, { a: 'vote', ...Object.fromEntries(C.ask.map(([q, o]) => [q, pick(o)])) }, now);
      else if (['read', 'talk'].includes(s.stage) && !s.ready[p.id]) R.act(s, p.id, { a: 'ready' }, now);
    }
    if (guard % 25 === 0) {
      const pub = JSON.stringify(R.publicView(s, now));
      for (const t of s.tables) {
        const ids = Object.values(t.seats).filter(Boolean);
        ok(new Set(ids).size === ids.length, 'seat twice');
        ok(!t.det || !ids.length, 'detective table with parts');
        if (s.stage !== 'cast' && !t.det) ok(C.cast.every((c) => c.flex || t.seats[c.id]), 'empty core role');
        ok(ids.every((x) => R.P(s, x)), 'ghost seat');
        for (const [c, v] of Object.entries(t.cards)) if (!v.shown && s.tables.length === 1) ok(!JSON.stringify(R.publicView(s, now).tables[0].shown).includes(`"${c}"`), 'public view shows hidden card ' + c);
        for (const id of ids) {
          const v = R.privateView(s, id);
          for (const e of v.log) ok(!((e.k === 'found' || e.k === 'whisper') && e.by !== id && e.to !== id), 'private entry leak');
          ok(v.log.every((e, i) => e.i === i && e.n == null), 'gap in log');
        }
        if (s.stage === 'vote') ok(!pub.includes('"tally"'), 'tally early');
      }
      ok(s.stage === 'cast' || s.act > (C.acts || 2) + 1 || R.publicView(s, now).tables.every((q) => q.end == null && q.grade == null), 'ending early');
    }
  }
  ok(s.phase === 'over', `${id} ${people}+${bots} stuck at ${s.stage}`);
  for (const t of s.tables) {
    const key = Object.values(C.surface).flat();
    ok(key.every((c) => t.cards[c]?.shown), 'key cards not public');
    ok(['caught', 'missed'].includes(t.end), 'no ending');
    for (const p of C.proofs || []) { const e = t.proofs[p[0]]?.end; ok(e, 'theory left open ' + p[0]); stat[e]++; }
    if (C.proofs) { ok(t.grade && t.grade.pc >= 0 && t.grade.pc <= 100, 'grade'); stat.broke += t.grade.broke; stat.open += t.grade.locks; stat.n = (stat.n || 0) + 1; }
    const ids = t.log.filter((e) => e.k === 'line').map((e) => e.id);
    ok(C.scenes.every((x) => x.lines.every((l) => ids.includes(l.id))), 'line missing from log');
    ok(new Set(ids).size === ids.length, 'line logged twice');
  }
  return { min: (now - t0) / 60000, caught: s.tables.filter((t) => t.end === 'caught').length / s.tables.length, tables: s.tables.length };
}
{
  let now = 1e6; const s = R.newGame('h'); for (const id of ['h', 'a', 'b']) R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' });
  R.startGame(s, now); const t = s.tables[0]; const r = Object.keys(t.seats)[3];
  R.addPlayer(s, { id: 'late', name: 'late', emoji: 'x', color: '#000000' }); R.addPlayer(s, { id: 'late', name: 'late', emoji: 'x', color: '#000000' });
  ok(t.room.filter((id) => id === 'late').length === 1, 'joiner seated once'); ok(R.act(s, 'late', { a: 'role', r }, now) === null, 'joiner picks a role');
  for (const id of ['h', 'a', 'b']) R.act(s, id, { a: 'ready' }, now);
  for (let i = 0; i < 20 && s.stage === 'cast'; i++) { now += 500; R.tick(s, now); }
  ok(s.stage !== 'cast' && R.roleOf(t, 'late') === r, 'joiner keeps the role');
}
{
  const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
  let now = 1e6; const s = R.newGame('h'); for (const id of ['h', 'a', 'b']) R.addPlayer(s, { id, name: id, emoji: 'x', color: '#000000' });
  R.startGame(s, now); const t = s.tables[0]; Object.keys(t.seats).slice(0, 2).forEach((r, i) => R.act(s, ['h', 'a'][i], { a: 'role', r }, now));
  ok(s.ready.h && s.ready.a && !s.ready.b, 'two of three ready'); drop(s, 'b', now); now += 7000; R.tick(s, now); ok(s.stage === 'cast', 'a short drop keeps the stage'); now += 1200; R.tick(s, now); ok(s.stage !== 'cast', 'a long drop moves on');
}
const words = readFileSync(new URL('../js/strings.js', import.meta.url), 'utf8');
for (const c of LIBRARY) for (const k of [`pl_${c.place}`, ...c.types.map((x) => `ty_${x}`), ...c.moods.map((x) => `mo_${x}`)]) ok(words.split(`${k}:`).length === 3, `${c.id} label ${k}`);
const only = process.argv[3]; for (const c of LIBRARY.filter((q) => !only || only.split(',').includes(q.id))) {
  const r = [];
  for (let k = 0; k < 3 * N; k++) for (const n of [1, 2, 3, 5, 6, 7, 13, 24, 40]) { r.push(game(c.id, n, n < 5 ? 5 - n : 0)); if (n === 1) { r.push(game(c.id, 1, 0)); r.push(game(c.id, 1, 1)); r.push(game(c.id, 1, 9)); } if (n < 14) r.push(game(c.id, n, 0, { mode: 'detective', late: n === 3 ? 1 : 0, leave: n === 5 ? 1 : 0 })); }
  for (let k = 0; k < 4 * N; k++) { r.push(game(c.id, 6, 0, { leave: 1 })); r.push(game(c.id, 5, 0, { late: 1 })); r.push(game(c.id, 4, 1, { timer: 'on', quiet: 1 })); }
  let bots = 0; const g = 30 * N; for (let k = 0; k < g; k++) bots += game(c.id, 2, 4).caught;
  console.log(c.id, 'games', r.length + g, 'spoken+forced minutes', Math.min(...r.map((x) => x.min)).toFixed(1), 'to', Math.max(...r.map((x) => x.min)).toFixed(1), 'two random people catch', Math.round(100 * bots / g) + '%');
}
if (stat.n) console.log('long cases: theories proved', stat.ok, 'given up', stat.out, 'statements broken per game', (stat.broke / stat.n).toFixed(1), 'locks', (stat.open / stat.n).toFixed(1));
console.log(`slowest tick ${slow.toFixed(1)} ms; checks ${checks} fails ${fails}`);
process.exitCode = fails ? 1 : 0;
