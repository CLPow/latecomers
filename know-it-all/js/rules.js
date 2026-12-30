import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { CATS, PACKS, ready, pool } from './bank/index.js';

export { P, CATS, PACKS };
export const MAX_PLAYERS = MAX;
export const MODES = ['classic', 'teams', 'quick', 'survivor'];
export const TIMERS = [0, 15, 20, 30, 45];
export const TEAMS = [2, 3, 4, 6];
export const LEVELS = ['easy', 'mix', 'hard'];
export const STAKES = [0, 50, 100, 200];
const MIN = { classic: 1, quick: 1, teams: 4, survivor: 2 };
const AWAY_MS = 9000;
const DROP_MS = 8000;
const near = (p, now) => here(p) || (!!p && !p.bot && !p.spectator && now - p.offAt < DROP_MS);
const READ_MS = 2600;
const HIT = [0, 0.82, 0.58, 0.34];
const LIVES = 3;

export const newGame = (hostId) => newState(hostId, { mode: 'classic', timer: 0, teams: 2, level: 'mix', packs: [], shared: true }, { seen: [] });
export function sanitizeSettings(st, p) {
  if ('mode' in p) st.mode = oneOf(p.mode, MODES, st.mode);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  if ('teams' in p) st.teams = oneOf(p.teams, TEAMS, st.teams);
  if ('level' in p) st.level = oneOf(p.level, LEVELS, st.level);
  if ('shared' in p) st.shared = !!p.shared;
  if ('pack' in p && PACKS.includes(p.pack)) st.packs = st.packs.includes(p.pack) ? st.packs.filter((x) => x !== p.pack) : [...st.packs, p.pack];
  if (!st.packs.some((k) => k !== 'late')) st.shared = true;
}
export const wantKeys = (st) => [...(st.shared ? CATS : []), ...st.packs];
export const minPlayers = (st) => (st?.mode === 'teams' ? st.teams * 2 : MIN[st?.mode] || 1);
export const cantStart = (st, n) => (n < minPlayers(st) ? { n: minPlayers(st) - n } : null);

const teamSize = (s, t) => seated(s).filter((p) => p.team === t).length;
export function addPlayer(s, p) {
  const known = !!P(s, p.id);
  const q = add(s, p);
  if (!known && s.phase === 'play' && !q.spectator) {
    if (s.settings.mode === 'teams') q.team = Array.from({ length: s.settings.teams }, (_, i) => i).sort((a, b) => teamSize(s, a) - teamSize(s, b))[0];
    else if (s.settings.mode !== 'survivor') q.score = Math.max(0, Math.min(...seated(s).filter((x) => x.id !== q.id).map((x) => x.score)));
    Object.assign(q, { lives: s.settings.mode === 'survivor' ? 1 : LIVES, run: 0, back: null });
    if (s.settings.mode === 'teams') q.score = s.teamScore[q.team];
  }
  return q;
}
export const setConnected = conn;
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  delete s.picks[id];
  s.players.forEach((p) => { if (p.back === id) p.back = null; });
  if (!seated(s).length) finish(s, now);
}

function plan(s) {
  const st = s.settings;
  if (st.mode === 'quick') return Array.from({ length: 10 }, (_, i) => ({ r: 0, type: i % 5 === 4 ? 'n' : 'c' }));
  if (st.mode === 'survivor') return Array.from({ length: 24 }, () => ({ r: 0, type: 'c' }));
  return Array.from({ length: 15 }, (_, i) => ({ r: Math.floor(i / 5), type: i >= 5 && i < 10 ? 'n' : 'c' }));
}
function choose(s, slots) {
  const st = s.settings;
  const seen = new Set(s.seen);
  const all = pool(wantKeys(st));
  const regional = st.packs.length && st.shared;
  const used = new Set();
  let lastCat = null;
  return slots.map((slot, i) => {
    const climb = st.mode === 'survivor' ? Math.min(3, 1 + Math.floor(i / 5)) : 0;
    const want = climb || (st.level === 'easy' ? (Math.random() < 0.75 ? 1 : 2) : st.level === 'hard' ? (Math.random() < 0.5 ? 3 : 2) : [1, 1, 2, 2, 3][Math.floor(Math.random() * 5)]);
    const fromPack = regional && Math.random() < 0.4;
    let list = all.filter((q) => q.type === slot.type && !used.has(q.id));
    for (const f of [(q) => !seen.has(q.id), (q) => !regional || st.packs.includes(q.cat) === fromPack, (q) => q.d === want, (q) => q.cat !== lastCat]) { const n = list.filter(f); if (n.length) list = n; }
    const byCat = [...new Set(list.map((q) => q.cat))];
    const cat = byCat[Math.floor(Math.random() * byCat.length)];
    list = list.filter((q) => q.cat === cat);
    const q = list[Math.floor(Math.random() * list.length)];
    if (!q) return null;
    used.add(q.id);
    lastCat = q.cat;
    return { ...slot, q, ord: q.type === 'c' ? shuffle([0, 1, 2, 3]) : null };
  }).filter(Boolean);
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  if (!ready(wantKeys(s.settings))) return 'loading';
  s.players = s.players.filter((p) => p.bot || p.on);
  s.players.forEach((p) => { p.spectator = false; });
  seated(s).slice(MAX_PLAYERS).forEach((p) => { p.spectator = true; });
  s.phase = 'play';
  s.round++;
  s.log = [];
  s.qs = choose(s, plan(s));
  if (!s.qs.length) { s.phase = 'lobby'; return 'loading'; }
  s.seen = [...new Set([...s.seen, ...s.qs.map((x) => x.q.id)])].slice(-1200);
  s.i = -1;
  s.result = null;
  s.stats = {};
  s.teamScore = Array(s.settings.teams).fill(0);
  s.teamRun = Array(s.settings.teams).fill(0);
  s.picks = {};
  s.players.forEach((p) => { Object.assign(p, { score: 0, run: 0, lives: LIVES, back: null, ghost: 0 }); delete p.team; });
  if (s.settings.mode === 'teams') shuffle(seated(s).slice()).sort((a, b) => a.bot - b.bot).forEach((p, i) => { p.team = i % s.settings.teams; });
  log(s, 'start', { q: s.qs.length });
  next(s, now);
  return null;
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.deadline = 0;
  s.players.forEach((p) => { p.spectator = false; });
}

const cur = (s) => s.qs[s.i];
const isWager = (s) => s.settings.mode === 'classic' && cur(s).r === 2;
const alive = (s) => seated(s).filter((p) => p.lives > 0);
const botStake = (s, p) => { s.stake[p.id] = cap(p, STAKES[1 + Math.floor(Math.random() * 3)]); };
const people = (s) => active(s).filter((p) => !p.bot);

function next(s, now) {
  if (s.i + 1 >= s.qs.length || (s.settings.mode === 'survivor' && s.i >= 0 && alive(s).length <= 1)) { finish(s, now); return; }
  s.i++;
  s.picks = {};
  s.stake = {};
  s.ready = {};
  s.show = null;
  setStage(s, 'cat', now, isWager(s) ? (s.settings.timer ? 20000 : 0) : s.i === 0 || cur(s).r !== s.qs[s.i - 1].r ? 6500 : 3600);
  if (isWager(s)) for (const p of active(s)) if (p.bot) botStake(s, p);
}
const cap = (p, n) => (n <= 50 ? n : Math.min(n, Math.max(50, p.score)));

function ask(s, now) {
  const q = cur(s);
  setStage(s, 'ask', now, s.settings.timer ? s.settings.timer * 1000 + READ_MS : 0);
  s.openAt = now + READ_MS;
  s.botAt = {};
  log(s, 'ask', { cat: q.q.cat });
  for (const p of active(s)) if (p.bot) s.botAt[p.id] = s.openAt + 900 + Math.random() * 5200;
}

function botPick(s, p) {
  const { q, ord } = cur(s);
  const know = Math.random() < HIT[q.d];
  if (q.type === 'c') { const k = know ? 0 : 1 + Math.floor(Math.random() * 3); return ord.indexOf(k); }
  const span = q.max - q.min;
  const off = (know ? 0.05 : 0.3) * span * (Math.random() + Math.random() - 1);
  return snap(q, q.ans + off);
}
const snap = (q, v) => { const n = q.min + Math.round((Math.max(q.min, Math.min(q.max, v)) - q.min) / q.step) * q.step; return Math.round(n * 1e4) / 1e4; };

export function waiting(s, now = Infinity) {
  if (s.phase !== 'play') return [];
  const folk = s.players.filter((p) => near(p, now));
  if (s.stage === 'cat') return isWager(s) ? folk.filter((p) => s.stake[p.id] == null).map((p) => p.id) : [];
  if (s.stage === 'ask') return folk.filter((p) => s.picks[p.id] == null).map((p) => p.id);
  return [];
}

const median = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor((b.length - 1) / 2)]; };
function teamAnswer(s, t) {
  const v = seated(s).filter((p) => p.team === t && s.picks[p.id]).map((p) => s.picks[p.id]).sort((a, b) => a.at - b.at);
  if (!v.length) return null;
  if (cur(s).q.type === 'n') return { v: median(v.map((x) => x.v)), at: v[v.length - 1].at };
  const n = new Map();
  v.forEach((x) => n.set(x.v, (n.get(x.v) || 0) + 1));
  const top = Math.max(...n.values());
  const pick = v.find((x) => n.get(x.v) === top).v;
  return { v: pick, at: v.find((x) => x.v === pick).at };
}
const speed = (s, at) => Math.max(0, Math.round(20 * (1 - Math.max(0, at - s.openAt) / 15000)));

function numberPoints(q, list) {
  const span = q.max - q.min;
  const best = Math.min(...list.map((x) => Math.abs(x.v - q.ans)));
  return list.map((x) => {
    const d = Math.abs(x.v - q.ans);
    const base = Math.max(0, Math.round((100 * (1 - (d / span) * 4)) / 5) * 5);
    return { ...x, d, pts: base + (d === best ? 50 : 0), hit: d === best, exact: d === 0 };
  });
}

function reveal(s, now) {
  const { q, ord } = cur(s);
  const mode = s.settings.mode;
  const right = q.type === 'c' ? ord.indexOf(0) : q.ans;
  const out = { right, type: q.type, pts: {}, picks: Object.fromEntries(Object.entries(s.picks).map(([id, x]) => [id, x.v])), en: q.en.fact, zh: q.zh.fact, hits: [], back: [], stake: {} };
  const units = mode === 'teams'
    ? Array.from({ length: s.settings.teams }, (_, t) => ({ t, ...teamAnswer(s, t) })).filter((x) => x.v != null)
    : seated(s).filter((p) => s.picks[p.id] && near(p, now)).map((p) => ({ id: p.id, ...s.picks[p.id] }));
  const scored = q.type === 'n' && units.length ? numberPoints(q, units) : units.map((x) => ({ ...x, hit: x.v === right, pts: x.v === right ? 100 + speed(s, x.at) : 0 }));
  const aliveBefore = alive(s).length;
  const anyHit = scored.some((x) => x.hit && (mode !== 'survivor' || P(s, x.id).lives > 0));
  for (const x of scored) {
    if (mode === 'teams') {
      s.teamRun[x.t] = x.hit ? s.teamRun[x.t] + 1 : 0;
      const n = x.pts + (x.hit && s.teamRun[x.t] >= 3 ? 20 : 0);
      s.teamScore[x.t] += n;
      (out.teams ||= []).push({ t: x.t, v: x.v, hit: x.hit, n });
      seated(s).filter((p) => p.team === x.t).forEach((p) => { p.score = s.teamScore[x.t]; });
      continue;
    }
    const p = P(s, x.id);
    const st = (s.stats[x.id] ||= { ok: 0, n: 0, best: 0, fast: 0, back: 0 });
    st.n++;
    if (x.hit) st.ok++;
    p.run = x.hit ? p.run + 1 : 0;
    st.best = Math.max(st.best, p.run);
    let n = x.pts;
    if (x.hit && p.run >= 3) { n += 20; (out.run ||= {})[x.id] = p.run; }
    if (q.type === 'c' && x.hit) st.fast += speed(s, x.at);
    if (isWager(s)) { const k = s.stake[x.id] || 0; out.stake[x.id] = x.hit ? k : -k; n += out.stake[x.id]; }
    if (mode === 'survivor') {
      n = x.hit ? 1 : 0;
      if (p.lives > 0) { if (!x.hit && anyHit) { p.lives--; (out.lost ||= []).push(x.id); if (!p.lives) { p.ghost = 0; p.outAt = s.i; (out.out ||= []).push(x.id); log(s, 'out', { pid: x.id }); } } } else {
        p.ghost = x.hit ? (p.ghost || 0) + 1 : 0;
        if (p.ghost >= 3 && aliveBefore > 1) { p.lives = 1; p.ghost = 0; (out.risen ||= []).push(x.id); log(s, 'risen', { pid: x.id }); }
      }
    }
    p.score = Math.max(0, p.score + n);
    out.pts[x.id] = n;
    if (x.hit) out.hits.push(x.id);
  }
  if (mode === 'survivor' && anyHit) for (const p of alive(s)) if (!s.picks[p.id] && here(p)) { p.lives--; (out.lost ||= []).push(p.id); if (!p.lives) { p.ghost = 0; p.outAt = s.i; (out.out ||= []).push(p.id); } }
  if (mode === 'classic' || mode === 'quick') {
    for (const p of active(s)) {
      if (!p.back || !out.hits.includes(p.back)) continue;
      p.score += 40;
      (s.stats[p.id] ||= { ok: 0, n: 0, best: 0, fast: 0, back: 0 }).back++;
      const f = P(s, p.back);
      f.score += 10;
      out.pts[p.id] = (out.pts[p.id] || 0) + 40;
      out.pts[f.id] = (out.pts[f.id] || 0) + 10;
      out.back.push([p.id, p.back]);
    }
  }
  if (mode === 'teams') out.hits = seated(s).filter((p) => out.teams?.find((x) => x.t === p.team)?.hit).map((p) => p.id);
  s.show = out;
  s.ready = {};
  setStage(s, 'reveal', now, 30000);
  s.revealMin = now + (q.type === 'c' ? 5600 : 4800);
  log(s, 'reveal', { q: out.hits.length, of: Object.keys(s.picks).length, one: out.hits.length === 1 ? out.hits[0] : undefined });
}

function finish(s, now) {
  s.phase = 'over';
  s.stage = 'over';
  s.deadline = 0;
  s.turnId++;
  const list = seated(s);
  if (s.settings.mode === 'survivor') list.forEach((p) => { p.score += p.lives > 0 ? 100 + p.lives : (p.outAt ?? 0); });
  const top = Math.max(0, ...list.map((p) => p.score));
  if (top > 0) list.filter((p) => p.score === top).forEach((p) => { p.wins++; });
  const st = Object.entries(s.stats).filter(([id]) => P(s, id));
  const best = (f, min) => { const r = st.map(([id, x]) => [id, f(x)]).filter(([, v]) => v >= min).sort((a, b) => b[1] - a[1])[0]; return r ? { id: r[0], n: Math.round(r[1]) } : null; };
  s.result = {
    awards: s.settings.mode === 'teams' ? {} : { brain: best((x) => (x.n >= 4 ? (100 * x.ok) / x.n : 0), 40), run: best((x) => x.best, 3), quick: best((x) => x.fast, 20), friend: best((x) => x.back, 2) },
    teams: s.settings.mode === 'teams' ? s.teamScore : null, n: s.i + 1,
  };
  log(s, 'over', { at: now });
}

export function act(s, pid, m, now) {
  const p = P(s, pid);
  if (!p) return 'not-now';
  switch (m.a) {
    case 'pick': {
      if (s.stage !== 'ask' || now < s.openAt - 250) return 'not-now';
      const { q } = cur(s);
      const v = Number(m.v);
      if (!Number.isFinite(v)) return 'bad';
      if (q.type === 'c' && ![0, 1, 2, 3].includes(v)) return 'bad';
      const old = s.picks[pid];
      if (old && s.settings.mode !== 'teams') return 'locked';
      s.picks[pid] = { v: q.type === 'n' ? snap(q, v) : v, at: now };
      if (!waiting(s, now).length) reveal(s, now);
      return null;
    }
    case 'stake': {
      if (s.stage !== 'cat' || !isWager(s) || !STAKES.includes(Number(m.n))) return 'not-now';
      s.stake[pid] = cap(p, Number(m.n));
      return null;
    }
    case 'back': {
      if (s.stage === 'ask' || s.settings.mode === 'teams' || s.settings.mode === 'survivor') return 'not-now';
      const id = m.pid ? String(m.pid) : null;
      if (id && (id === pid || !P(s, id) || P(s, id).spectator)) return 'bad';
      p.back = id;
      return null;
    }
    case 'ready': if (s.stage !== 'reveal') return 'not-now'; s.ready[pid] = true; return null;
    default: return 'unknown';
  }
}

export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'cat') {
    if (isWager(s)) for (const id of waiting(s)) { const p = P(s, id); if (p?.bot) botStake(s, p); }
    if (isWager(s) ? !waiting(s, now).length && now - s.stageAt > 2600 || (s.deadline && now >= s.deadline) : now >= s.deadline) { ask(s, now); return true; }
    return false;
  }
  if (s.stage === 'ask') {
    let hit = false;
    for (const id of waiting(s)) { const p = P(s, id); if (p.bot && now >= (s.botAt[id] || 0)) { s.picks[id] = { v: botPick(s, p), at: now }; hit = true; } }
    if (now > s.openAt && (!waiting(s, now).length || (s.deadline && now >= s.deadline))) { if (active(s).length || now - s.stageAt > AWAY_MS) { reveal(s, now); return true; } }
    return hit;
  }
  if (s.stage === 'reveal' && (now >= s.deadline || (now >= s.revealMin && people(s).every((p) => s.ready[p.id]) && people(s).length))) { next(s, now); return true; }
  return false;
}
export const hurry = (s, now) => (s.stage === 'reveal' ? 'not-now' : hurryUp(s, now));

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  const surv = s.settings.mode === 'survivor';
  v.players.forEach((p) => { const q = P(s, p.id); if (q.team != null) p.team = q.team; if (surv) { p.lives = q.lives; p.ghost = q.ghost || undefined; } if (q.back) p.back = q.back; if (q.run >= 3) p.run = q.run; });
  if (s.phase === 'over') return { ...v, result: s.result };
  const c = cur(s);
  const q = c.q;
  const L = (l) => (q.type === 'c' ? { q: q[l].q, o: c.ord.map((i) => q[l].o[i]) } : { q: q[l].q, u: q[l].u });
  const show = s.stage !== 'cat';
  return {
    ...v, i: s.i, total: s.settings.mode === 'survivor' ? null : s.qs.length, r: c.r, first: s.i === 0 || s.qs[s.i - 1].r !== c.r, cat: q.cat, d: q.d, type: c.type, wager: isWager(s),
    q: show ? { en: L('en'), zh: L('zh'), min: q.min, max: q.max, step: q.step } : undefined,
    open: s.stage === 'ask' ? Math.max(0, s.openAt - now) : undefined,
    wait: waiting(s), done: s.stage === 'ask' ? Object.keys(s.picks) : s.stage === 'cat' ? Object.keys(s.stake) : Object.keys(s.ready),
    show: s.stage === 'reveal' ? s.show : undefined, late: s.stage === 'reveal' ? Math.max(0, s.revealMin - now) : undefined,
    teamScore: s.settings.mode === 'teams' ? s.teamScore : undefined,
  };
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  const p = P(s, pid);
  if (!p || p.spectator) return {};
  const out = {};
  if (s.picks[pid]) out.v = s.picks[pid].v;
  if (s.stake?.[pid] != null) out.stake = s.stake[pid];
  if (s.settings.mode === 'teams' && s.stage === 'ask') out.mates = seated(s).filter((x) => x.team === p.team && x.id !== pid && s.picks[x.id]).map((x) => [x.id, s.picks[x.id].v]);
  return out;
}
