import { P, seated, shuffle, log, setStage } from '../../shared/kit-state.js';
import { say, stage, gone, tableClock } from '../../shared/tables.js';
import { WEATHER } from './board.js';
import { geo, armsFor, route, legTime, safeAt } from './big.js';

const AWAY = 6000;
const LAPS = 4;
const rnd = () => { const b = new Uint32Array(1); do { crypto.getRandomValues(b); } while (b[0] >= 4294967292); return (b[0] % 6) + 1; };
export function rulesAll(weather) {
  const r = { launch: [5, 6], jump: true, fly: true, hits: true, extra: false, leaps: 1 };
  if (weather === 'tailwind') r.leaps = 2;
  if (weather === 'fog') r.fly = false;
  if (weather === 'clear') r.launch = [4, 5, 6];
  if (weather === 'priority') r.extra = true;
  if (weather === 'calm') r.hits = false;
  return r;
}
const seatOf = (t, id) => t.seats.indexOf(id);
export const live = (t) => t.seats.map((id, k) => k).filter((k) => t.seats[k]);
const pct = (t, k) => { const h = geo(t.A).home; return t.planes[k].reduce((a, p) => a + Math.max(0, p + 1), 0) / ((h + 1) * t.planes[k].length); };
export const pctOf = (t, k) => Math.floor(pct(t, k) * 100);

export function allStart(s, now) {
  const ids = shuffle(seated(s).map((p) => p.id));
  const A = armsFor(ids.length);
  s.all = { id: 1, A, seats: ids, colors: ids.map((_, k) => k % A), planes: ids.map(() => [-1, -1]), miss: ids.map(() => 0), extra: ids.map(() => false), hits: ids.map(() => 0), far: ids.map(() => 0), dice: ids.map(() => [0, 0, 0, 0, 0, 0]), st: [], lap: 0, weather: null, moves: null, win: null };
  log(s, 'start', { n: 1 });
  setStage(s, 'all', now);
  say(s.all, 'board');
  toPick(s, now, 2200);
}
function toPick(s, now, lead = 0) {
  const t = s.all;
  t.lap++;
  t.moves = null;
  if (s.settings.weather && t.lap > 1 && (t.lap - 1) % LAPS === 0) { t.weather = shuffle(WEATHER.filter((w) => w !== t.weather))[0]; say(t, 'weather', { w: t.weather }); lead += 2000; }
  t.st = t.seats.map((id) => (id ? { d: null, opts: null, pick: null, at: now + lead + 500 + Math.random() * 1500 } : { pick: -1 }));
  stage(t, 'pick', now, s.settings.timer ? s.settings.timer * 1000 + lead : 0);
  t.go = 0;
}
export function allRoll(s, k, now) {
  const t = s.all;
  const G = geo(t.A);
  const r = rulesAll(t.weather);
  const st = t.st[k];
  const free = s.settings.help && t.miss[k] >= 2 && t.planes[k].every((p) => p < 0 || p >= G.home);
  const n = t.extra[k] ? 2 : 1;
  st.d = Array.from({ length: n }, () => (free ? r.launch[Math.floor(Math.random() * r.launch.length)] : rnd()));
  if (!free) st.d.forEach((v) => { t.dice[k][v - 1]++; });
  t.extra[k] = false;
  const seen = new Set();
  st.opts = [];
  for (const v of new Set(st.d)) t.planes[k].forEach((p, j) => { const key = `${v}:${p}`; const legs = !seen.has(key) && route(G, r, t.colors, t.planes, k, j, v); if (legs) { seen.add(key); st.opts.push({ j, v, legs }); } });
  const stuck = t.planes[k].every((p) => p < 0 || p >= G.home);
  t.miss[k] = stuck && !st.opts.length ? t.miss[k] + 1 : 0;
  st.free = free || undefined;
  st.rolled = now;
  st.from = t.planes[k].slice();
  if (st.opts.length < 2) st.pick = st.opts.length ? 0 : -1;
}
function resolve(s, now) {
  const t = s.all;
  const G = geo(t.A);
  const r = rulesAll(t.weather);
  const list = live(t).filter((k) => t.st[k].pick >= 0).map((k) => ({ k, o: t.st[k].opts[t.st[k].pick], b: pct(t, k), z: Math.random() })).sort((a, b) => b.o.v - a.o.v || a.b - b.b || a.z - b.z);
  const gap = Math.max(70, Math.min(420, 2600 / Math.max(1, list.length)));
  const busy = {};
  const moves = [];
  let clock = 250;
  let hits = 0;
  t.win = null;
  for (const { k, o } of list) {
    const from = t.planes[k][o.j];
    const id = t.seats[k];
    if (t.win) break;
    const legs = from === t.st[k].from[o.j] ? route(G, r, t.colors, t.planes, k, o.j, o.v) : null;
    if (!legs) { moves.push({ k, j: o.j, v: o.v, from, legs: null, at: Math.round(clock) }); continue; }
    const times = legTime(legs, from);
    let at = Math.max(clock, busy[`${k}:${o.j}`] || 0);
    let acc = 0;
    legs.forEach((l, i) => { acc += times[i]; l.hits.forEach(([a, b]) => { at = Math.max(at, (busy[`${a}:${b}`] || 0) - acc + 60); }); });
    acc = 0;
    legs.forEach((l, i) => { acc += times[i]; l.hits.forEach(([a, b, to]) => { t.planes[a][b] = to; busy[`${a}:${b}`] = at + acc + 650; }); });
    t.planes[k][o.j] = legs[legs.length - 1].to;
    const n = legs.reduce((a, l) => a + l.hits.length, 0);
    hits += n;
    t.hits[k] += n;
    if (legs.some((l) => l.k === 'fly')) t.far[k]++;
    if (o.v === 6 || (r.extra && n)) t.extra[k] = true;
    const home = t.planes[k][o.j] === G.home;
    busy[`${k}:${o.j}`] = at + acc + (home ? 500 : 0);
    moves.push({ k, j: o.j, v: o.v, from, legs, at: Math.round(at), home: home || undefined, end: Math.round(at + acc) });
    if (t.planes[k].every((p) => p === G.home)) { t.win = id; t.winAt = at + acc; }
    clock = Math.max(clock, at) + gap;
  }
  t.moves = moves;
  const last = Math.max(700, ...Object.values(busy));
  say(t, 'go', { lap: t.lap, n: list.length, hits: hits || undefined });
  if (t.win) say(t, 'win', { pid: t.win });
  stage(t, 'fly', now, 0);
  t.until = now + last + 450 + (t.win ? 3200 : 0);
}
export function allFinish(s, now) {
  const t = s.all;
  const ks = live(t);
  ks.forEach((k) => { const p = P(s, t.seats[k]); if (p) p.score = t.seats[k] === t.win ? 100 : Math.min(99, pctOf(t, k)); });
  const w = P(s, t.win);
  if (w) w.wins++;
  s.phase = 'over';
  setStage(s, 'over', now);
  const best = (f, min) => { const k = ks.slice().sort((a, b) => f(b) - f(a))[0]; return k != null && f(k) >= min ? { id: t.seats[k], n: f(k) } : null; };
  s.result = { all: true, awards: { ace: best((k) => t.hits[k], 1), far: best((k) => t.far[k], 1), six: best((k) => t.dice[k][5], 2) }, tables: [] };
}
export function allAct(s, pid, m, now) {
  const t = s.all;
  const k = seatOf(t, pid);
  if (k < 0) return 'not-now';
  if (m.tid != null && m.tid !== t.tid) return 'stale';
  if (t.stage !== 'pick') return 'not-now';
  const st = t.st[k];
  if (m.a === 'roll') { if (st.d) return 'not-now'; allRoll(s, k, now); return null; }
  if (m.a === 'move') { const i = Number(m.i); if (!st.opts || st.pick != null || !st.opts[i]) return 'bad'; st.pick = i; return null; }
  return 'unknown';
}
export function allPick(s, k) {
  const t = s.all;
  const G = geo(t.A);
  const R = rulesAll(t.weather);
  const c = t.colors[k];
  const risk = (p) => { if (p < 0 || !R.hits || safeAt(G, c, p)) return 0; const i = G.idx(c, p); return t.planes.reduce((n, row, a) => n + (t.colors[a] === c ? 0 : row.filter((q) => { if (q < 0 || q > G.end) return false; const d = (i - G.idx(t.colors[a], q) + G.N) % G.N; return d > 0 && d < 7; }).length), 0); };
  const val = (o) => { const from = t.planes[k][o.j]; const to = o.legs[o.legs.length - 1].to; return (to === G.home ? 60 : 0) + o.legs.flatMap((l) => l.hits).reduce((a, [x, y]) => a + 16 + (t.planes[x][y] % 13) * 1.5, 0) + (from < 0 ? 26 : to - from) + Math.min(30, risk(from) * (from % 13) * 0.6) - Math.min(40, risk(to) * (to % 13) * 0.35); };
  const o = t.st[k].opts;
  return o.map((x, i) => i).sort((a, b) => val(o[b]) - val(o[a]))[0];
}
export function allTick(s, now) {
  const t = s.all;
  if (t.stage === 'fly') { if (now < t.until) return false; if (t.win) allFinish(s, now); else toPick(s, now); return true; }
  let hit = false;
  const late = t.deadline && now >= t.deadline;
  const ks = live(t);
  for (const k of ks) {
    const st = t.st[k];
    const id = t.seats[k];
    const bot = P(s, id)?.bot;
    const auto = late || (bot && now >= st.at) || (gone(s, id) && now - t.at > AWAY);
    if (!auto || st.pick != null) continue;
    if (!st.d) allRoll(s, k, now);
    if (st.pick == null && (!bot || now >= st.at + 700 || late)) st.pick = allPick(s, k);
    hit = true;
  }
  if (!t.go && ks.every((k) => t.st[k].pick != null)) { t.go = Math.max(now, ...ks.map((k) => (t.st[k].rolled || 0) + 1000)); hit = true; }
  if (t.go && now >= t.go) { resolve(s, now); hit = true; }
  return hit;
}
export function allJoin(s, q) {
  const t = s.all;
  const n = Array(t.A).fill(0);
  live(t).forEach((k) => n[t.colors[k]]++);
  t.seats.push(q.id); t.colors.push(n.indexOf(Math.min(...n))); t.planes.push([-1, -1]); t.miss.push(0); t.extra.push(false); t.hits.push(0); t.far.push(0); t.dice.push([0, 0, 0, 0, 0, 0]); t.st.push({ pick: -1 });
  say(t, 'sit', { pid: q.id });
}
export function allLeave(s, id, now) {
  const t = s.all;
  const k = seatOf(t, id);
  if (k < 0) return;
  t.seats[k] = null;
  t.planes[k] = [-1, -1];
  if (t.st[k]) t.st[k].pick = -1;
  if (t.stage === 'fly' && t.win === id) t.win = null;
  if (live(t).length < 2) { t.win = t.seats.find(Boolean) || null; allFinish(s, now); }
}
export const allHurry = (s, now) => { const t = s.all; if (t.stage === 'pick' && (!t.deadline || t.deadline - now > 10000)) { t.dur = 10000; t.deadline = now + 10000; } };
export function allView(s, now) {
  const t = s.all;
  return { id: 1, A: t.A, seats: t.seats, colors: t.colors, planes: t.planes, stage: t.stage, tid: t.tid, lap: t.lap, weather: t.weather, extra: t.extra, hits: t.hits, dice: t.dice, win: t.win, moves: t.moves,
    st: t.st.map((x) => ({ d: x.d || undefined, ok: x.pick != null || undefined, free: x.free })), pct: t.seats.map((id, k) => (id ? pctOf(t, k) : 0)), log: (t.log || []).slice(-6), ...tableClock(t, now) };
}
export const allPriv = (s, pid) => { const t = s.all; const k = seatOf(t, pid); const st = t.st[k]; return st && t.stage === 'pick' ? { opts: st.opts, pick: st.pick, lap: t.lap } : {}; };
export const allWait = (s) => { const t = s.all; return t.stage === 'pick' ? live(t).filter((k) => t.st[k].pick == null).map((k) => t.seats[k]) : []; };
