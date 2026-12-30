import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, best, rnd, pickOf } from '../../shared/round.js';

export { P };
export const MAX_PLAYERS = MAX;
export const MODES = ['tables', 'all'];
export const MINS = [2, 3, 5];
export const SPEEDS = ['slow', 'normal', 'fast'];
export const PENALTY = 2;
const GAP = { slow: [1900, 2700], normal: [1300, 2100], fast: [900, 1500] };
const WINDOW = 2600;
const EARLY = 160;
const START = 8;

export const newGame = (hostId) => newState(hostId, { mode: 'tables', mins: 3, speed: 'normal' });
export function sanitizeSettings(st, p) {
  if ('mode' in p) st.mode = oneOf(p.mode, MODES, st.mode);
  if ('mins' in p) st.mins = oneOf(p.mins, MINS, st.mins);
  if ('speed' in p) st.speed = oneOf(p.speed, SPEEDS, st.speed);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
const stat = (s, id) => (s.stats[id] ||= { ok: 0, bad: 0, fast: 0 });
const tableOf = (s, id) => s.tables.find((t) => t.ids.includes(id));
export function addPlayer(s, p) {
  const q = add(s, p);
  if (s.phase === 'play' && !q.spectator && !tableOf(s, q.id)) {
    s.tables.slice().sort((a, b) => a.ids.length - b.ids.length)[0].ids.push(q.id);
    q.score = Math.max(2, Math.round(seated(s).reduce((a, x) => a + x.score, 0) / seated(s).length * 0.7));
  }
  return q;
}
export const setConnected = conn;
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && tableOf(s, id);
  drop(s, id);
  if (!t) return;
  t.ids = t.ids.filter((x) => x !== id);
  t.got = t.got.filter((x) => x.id !== id);
  if (seated(s).length < 2) { finish(s, now); return; }
  if (t.ids.length < 2 && s.tables.length > 1) {
    s.tables = s.tables.filter((x) => x !== t);
    s.tables.slice().sort((a, b) => a.ids.length - b.ids.length)[0].ids.push(...t.ids);
  }
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.stats = {};
  const ids = shuffle(active(s).map((p) => p.id));
  const n = s.settings.mode === 'all' ? 1 : Math.ceil(ids.length / 6);
  s.tables = Array.from({ length: n }, (_, k) => ({ k, ids: ids.filter((_, i) => i % n === k), slots: [], n: 0, pot: 0, at: now + 3600 + k * 90, five: 0, got: [], until: 0, dry: 0, bots: [], lock: {}, bells: 0, show: null }));
  seated(s).forEach((p) => { p.score = START; });
  setStage(s, 'ring', now, s.settings.mins * 60000 + 3600);
  log(s, 'start');
  return null;
}
export const backToLobby = lobby;
export const waiting = () => [];

const size = (s, t) => (s.settings.mode === 'all' || t.ids.length > 4 ? 6 : 4);
const sums = (slots) => { const a = [0, 0, 0, 0]; slots.forEach((c) => { if (c) a[c.f] += c.n; }); return a; };
export const fiveIn = (slots) => sums(slots).findIndex((n) => n === 5);
const COUNTS = [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5];

function flip(s, t, now) {
  const k = size(s, t);
  const i = t.n % k;
  const rest = t.slots.slice();
  rest[i] = null;
  const all = [];
  for (let f = 0; f < 4; f++) for (let n = 1; n <= 5; n++) { const q = rest.slice(); q[i] = { f, n }; all.push({ f, n, five: fiveIn(q) >= 0 }); }
  const want = t.dry >= 4 + Math.floor(Math.random() * 4);
  let c = null;
  if (want) c = pickOf(all.filter((x) => x.five));
  for (let g = 0; !c && g < 6; g++) { c = { f: Math.floor(Math.random() * 4), n: pickOf(COUNTS) }; if (t.dry < 2 && g < 5 && all.find((x) => x.f === c.f && x.n === c.n).five) c = null; }
  t.wasSums = sums(t.slots);
  t.slots[i] = { f: c.f, n: c.n, id: t.n + 1 };
  t.n++;
  t.pot++;
  t.was = t.five;
  t.wasFruit = t.fruit;
  const f = fiveIn(t.slots);
  t.five = f >= 0 ? t.n : 0;
  t.fruit = f;
  t.dry = f >= 0 ? 0 : t.dry + 1;
  t.flipAt = now;
  t.show = null;
  const [lo, hi] = GAP[s.settings.speed];
  t.at = now + (f >= 0 ? Math.max(WINDOW, hi) : rnd(lo, hi));
  t.bots = [];
  for (const id of t.ids) {
    if (!P(s, id)?.bot) continue;
    if (f >= 0 && Math.random() < 0.86) { const rt = Math.max(520, 1150 + (id.charCodeAt(id.length - 1) % 5) * 90 + rnd(-450, 700)); t.bots.push({ id, rt, at: now + rt }); }
    else if (f < 0 && Math.random() < 0.012) t.bots.push({ id, rt: 800, at: now + 800 });
  }
}
function ring(s, t, id, n, rt, now) {
  if (t.show?.ok || (t.lock[id] || 0) > now || !(n === t.n || n === t.n - 1)) return null;
  const wait = now - t.flipAt;
  let r = Number.isFinite(rt) ? Math.max(0, Math.min(rt, n === t.n ? wait + 120 : 9000)) : wait;
  const early = n === t.n && r < EARLY;
  if (early) { n--; r = 2200; }
  const hit = (t.five && n === t.five) || (t.was && n === t.was);
  if (hit) {
    if (t.got.some((x) => x.id === id)) return null;
    t.got.push({ id, rt: Math.round(r) });
    if (!t.until) { t.until = now + 700; t.rungFruit = t.five && n === t.five ? t.fruit : t.wasFruit; }
    return null;
  }
  t.lock[id] = now + 1300;
  const p = P(s, id);
  const lost = Math.min(PENALTY, p.score);
  p.score -= lost;
  t.pot += lost;
  stat(s, id).bad++;
  log(s, 'wrong', { pid: id, t: t.k, early: (early && t.five === t.n) || undefined, sums: early ? t.wasSums || [0, 0, 0, 0] : sums(t.slots) });
  return null;
}
function award(s, t, now) {
  const got = t.got.slice().sort((a, b) => a.rt - b.rt);
  const w = got[0];
  t.until = 0;
  t.got = [];
  t.bells++;
  if (w && P(s, w.id)) {
    P(s, w.id).score += t.pot;
    const st = stat(s, w.id);
    st.ok++;
    st.fast = st.fast ? Math.min(st.fast, w.rt) : w.rt;
    const rows = got.slice(0, 5).map((x, i) => ({ id: x.id, rt: x.rt, n: i ? 0 : t.pot }));
    if (s.settings.mode === 'all') rows.slice(1, 3).forEach((r, i) => { r.n = 2 - i; P(s, r.id).score += r.n; });
    t.show = { ok: true, f: t.rungFruit, rows };
    log(s, 'win', { pid: w.id, t: t.k, q: t.pot, rt: w.rt });
    t.pot = 0;
  }
  t.at = now + 3000;
  t.five = 0;
  t.was = 0;
  t.dry = 0;
  t.clear = true;
}
function finish(s, now) {
  const st = s.stats || {};
  close(s, now, {
    awards: { quick: Object.entries(st).filter(([id, x]) => P(s, id) && x.fast).sort((a, b) => a[1].fast - b[1].fast)[0]?.[0] || null, ringer: best(s, st, (x) => x.ok, 2), jumpy: best(s, st, (x) => x.bad, 2) },
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))),
  });
}

export function act(s, pid, m, now) {
  if (!P(s, pid)) return 'not-now';
  if (m.a !== 'ring') return 'unknown';
  const t = s.stage === 'ring' && tableOf(s, pid);
  if (!t || !t.n || P(s, pid).spectator) return null;
  return ring(s, t, pid, Number(m.n), Number(m.rt), now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  s.leftMs = s.deadline - now;
  let hit = false;
  const over = now >= s.deadline;
  for (const t of s.tables) {
    for (const b of t.bots.filter((x) => now >= x.at)) { t.bots = t.bots.filter((x) => x !== b); ring(s, t, b.id, t.n, b.rt, now); hit = true; }
    if (t.until) { if (now >= t.until) { award(s, t, now); hit = true; } continue; }
    if (now < t.at || over) continue;
    if (t.clear) { t.slots = []; t.n = Math.ceil(t.n / 6) * 12 + 12; t.clear = false; t.bots = []; }
    flip(s, t, now);
    hit = true;
  }
  if (over && s.tables.every((t) => !t.until && (!t.show || now >= t.at - 600) && (!t.five || now >= t.at))) { finish(s, now); return true; }
  return hit;
}
export const hurry = () => 'not-now';
export function resumed(s, now) { s.tables?.forEach((t) => { t.at = now + 2500; t.until = 0; t.got = []; t.bots = []; t.five = 0; t.was = 0; t.lock = {}; t.clear = true; }); if (s.phase === 'play') s.deadline = now + Math.max(15000, s.leftMs ?? s.deadline - now); }

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  const show = active(s).length;
  return { ...v, wait: [], here: show, tables: s.tables.map((t) => ({ k: t.k, ids: t.ids, size: size(s, t), slots: Array.from({ length: size(s, t) }, (_, i) => (t.slots[i] ? [t.slots[i].f, t.slots[i].n, t.slots[i].id] : 0)), n: t.n, pot: t.pot, show: t.show, rang: t.got.map((x) => x.id), lock: Object.keys(t.lock).filter((id) => t.lock[id] > now) })) };
}
export const privateView = () => ({});
