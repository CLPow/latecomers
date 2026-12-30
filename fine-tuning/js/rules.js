import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, int, oneOf, MAX } from '../../shared/kit-state.js';
import { SCALES, HOTS } from './scales.js';

export { P };
export const MAX_PLAYERS = MAX;
export const MODES = ['all', 'static', 'teams', 'coop', 'hot'];
export const ROUNDS = [4, 6, 8, 10, 12];
export const TIMERS = [0, 30, 45, 60, 90];
const MIN = { all: 2, static: 4, teams: 4, coop: 2, hot: 2 };
const REVEAL_MS = 14000;
const AWAY_MS = 9000;
const DROP_MS = 8000;
const near = (p, now) => here(p) || (!!p && !p.bot && !p.spectator && now - p.offAt < DROP_MS);
const BOT_WAIT = [2200, 6500];
export const points = (d) => (d <= 4 ? 4 : d <= 10 ? 3 : d <= 18 ? 2 : 0);

export const newGame = (hostId) => newState(hostId, { mode: 'all', rounds: 8, timer: 0, spicy: false, abstract: true });
export function sanitizeSettings(st, p) {
  if ('mode' in p) st.mode = oneOf(p.mode, MODES, st.mode);
  if ('rounds' in p) st.rounds = oneOf(p.rounds, ROUNDS, st.rounds);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  for (const k of ['spicy', 'abstract']) if (k in p) st[k] = !!p[k];
}
export const minPlayers = (st) => MIN[st?.mode] || 2;
export const cantStart = (st, n) => (n < minPlayers(st) ? { n: minPlayers(st) - n } : null);
export const addPlayer = (s, p) => {
  const known = !!P(s, p.id);
  const q = add(s, p);
  if (!known && s.phase === 'play' && !q.spectator) {
    if (s.settings.mode === 'teams') q.team = teamSize(s, 0) <= teamSize(s, 1) ? 0 : 1;
    q.score = 0;
  }
  return q;
};
const teamSize = (s, t) => seated(s).filter((p) => p.team === t).length;
export function setConnected(s, id, on) { conn(s, id, on); }
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  if (seated(s).length < 2 || (s.settings.mode === 'teams' && [0, 1].some((t) => !teamSize(s, t)))) { finish(s, now); return; }
  delete s.dials[id];
}

const rnd = (a, b) => a + Math.random() * (b - a);
function deck(s) {
  const st = s.settings;
  if (st.mode === 'hot') return shuffle(HOTS.map((h) => h.id));
  return shuffle(SCALES.filter((c) => (c.tag === 's' ? st.spicy : c.tag === 'o' ? st.abstract : true)).map((c) => c.id));
}
function drawCard(s) {
  if (!s.deck.length) s.deck = deck(s);
  return s.deck.pop();
}
function newTarget(card, bot) {
  if (bot) { const e = card.ex[Math.floor(Math.random() * card.ex.length)]; return { target: Math.max(3, Math.min(97, Math.round(e.at + rnd(-3, 3)))), sample: e }; }
  return { target: Math.round(rnd(4, 96)) };
}

function opOrder(s) {
  const all = active(s);
  const people = all.filter((p) => !p.bot);
  const pool = s.settings.mode === 'hot' || people.length >= 2 ? people : all;
  if (s.settings.mode === 'teams') {
    const sides = [0, 1].map((t) => { const side = all.filter((p) => p.team === t); const hum = side.filter((p) => !p.bot); return shuffle((hum.length ? hum : side).map((p) => p.id)); });
    const first = Math.random() < 0.5 ? 0 : 1;
    return Array.from({ length: s.settings.rounds + 6 }, (_, i) => { const side = sides[(first + i) % 2]; return side[Math.floor(i / 2) % side.length]; });
  }
  const ids = shuffle((pool.length ? pool : all).map((p) => p.id));
  return Array.from({ length: s.settings.rounds }, (_, i) => ids[i % ids.length]);
}

function makeJob(s, op) {
  const p = P(s, op);
  const bot = !!p?.bot;
  const card = drawCard(s);
  const team = p?.team;
  if (s.settings.mode === 'hot') return { op, card, clue: '', target: bot ? Math.round(rnd(5, 95)) : null, done: bot };
  const { target, sample } = newTarget(SCALES[card], bot);
  return { op, team, card, target, clue: bot ? { en: sample.en, zh: sample.zh } : '', done: bot, swaps: 2 };
}

export function startGame(s, now) {
  const why = cantStart(s.settings, active(s).length);
  if (why) return 'need-more';
  s.players = s.players.filter((p) => p.bot || p.on);
  s.players.forEach((p) => { p.spectator = false; });
  seated(s).slice(MAX_PLAYERS).forEach((p) => { p.spectator = true; });
  s.phase = 'play';
  s.round = (s.round || 0) + 1;
  s.log = [];
  s.turn = -1;
  s.extra = 0;
  s.deck = deck(s);
  s.team = [0, 0];
  s.pool = 0;
  s.result = null;
  s.stats = {};
  if (s.settings.mode === 'teams') shuffle(seated(s).slice()).forEach((p, i) => { p.team = i % 2; });
  else s.players.forEach((p) => { delete p.team; });
  s.players.forEach((p) => { p.score = 0; });
  s.jobs = opOrder(s).map((op) => makeJob(s, op));
  log(s, 'start', { rounds: s.settings.rounds });
  nextTurn(s, now);
  return null;
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.jobs = [];
  s.deadline = 0;
  s.players.forEach((p) => { p.spectator = false; });
}

const job = (s) => s.jobs[s.turn];
const total = (s) => s.jobs.length - (s.settings.mode === 'teams' ? 6 - 2 * (s.extra || 0) : 0);
export function guessers(s, now = Infinity) {
  const j = job(s);
  return s.players.filter((p) => near(p, now) && p.id !== j.op && (s.settings.mode !== 'teams' || p.team === j.team));
}
const callers = (s, now = Infinity) => { const j = job(s); return s.players.filter((p) => near(p, now) && p.team !== j.team); };

function nextTurn(s, now) {
  if (s.turn + 1 >= total(s)) {
    if (s.settings.mode === 'teams' && s.team[0] === s.team[1] && (s.extra || 0) < 3) s.extra = (s.extra || 0) + 1;
    else { finish(s, now); return; }
  }
  s.turn++;
  const j = job(s);
  if (!near(P(s, j.op), now)) reassign(s, j);
  if (s.phase !== 'play') return;
  s.dials = {};
  s.calls = {};
  s.accuse = {};
  s.ready = {};
  s.show = null;
  s.static = null;
  setStage(s, 'clue', now, s.settings.timer ? Math.max(45, s.settings.timer) * 1000 : 0);
  if (j.done) openGuess(s, now);
}

function reassign(s, j) {
  const t = s.settings.mode === 'teams' ? j.team : null;
  const side = active(s).filter((p) => t == null || p.team === t);
  const busy = new Map(side.map((p) => [p.id, s.jobs.slice(s.turn).filter((x) => x.op === p.id).length]));
  const pick = side.sort((a, b) => a.bot - b.bot || busy.get(a.id) - busy.get(b.id))[0];
  if (!pick) return false;
  Object.assign(j, makeJob(s, pick.id));
  return true;
}

function openGuess(s, now) {
  const j = job(s);
  const gs = guessers(s, now);
  if (!gs.length) { j.void = true; reveal(s, now); return; }
  if (s.settings.mode === 'static' && gs.length >= 3 && Math.abs(j.target - 50) >= 12) s.static = gs[Math.floor(Math.random() * gs.length)].id;
  setStage(s, 'guess', now, s.settings.timer * 1000);
  log(s, 'clue', { pid: j.op, clue: j.clue, card: j.card });
  botPlan(s, now);
}

function botPlan(s, now) {
  s.botAt = {};
  for (const p of active(s)) if (p.bot) s.botAt[p.id] = now + rnd(...BOT_WAIT);
}

const median = (a) => { const b = a.slice().sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

function afterGuess(s, now) {
  const mode = s.settings.mode;
  const vals = guessers(s, now).map((p) => s.dials[p.id]?.v).filter((v) => v != null);
  if (!vals.length) { job(s).void = true; reveal(s, now); return; }
  if (mode === 'static' && s.static && s.stage === 'guess') {
    setStage(s, 'talk', now, Math.max(s.settings.timer, 0) * 1000);
    botPlan(s, now);
    log(s, 'talk');
    return;
  }
  if (mode === 'teams') {
    s.dial = Math.round(median(vals));
    if (callers(s, now).length) { setStage(s, 'call', now, s.settings.timer ? 30000 : 0); botPlan(s, now); return; }
  }
  reveal(s, now);
}

function reveal(s, now) {
  const j = job(s);
  const mode = s.settings.mode;
  const T = j.target;
  const out = { op: j.op, target: T, void: !!j.void, pts: {} };
  const give = (id, n) => { const p = P(s, id); if (!p) return; p.score += n; out.pts[id] = (out.pts[id] || 0) + n; };
  if (!j.void) {
    const list = guessers(s, now).filter((p) => s.dials[p.id]?.v != null).map((p) => ({ id: p.id, v: s.dials[p.id].v }));
    out.dials = list;
    for (const g of list) {
      const st = (s.stats[g.id] ||= { n: 0, err: 0, best: 100, worst: 0, give: 0, gn: 0 });
      const d = Math.abs(g.v - T);
      st.n++; st.err += d; st.best = Math.min(st.best, d); st.worst = Math.max(st.worst, d);
    }
    const honest = list.filter((g) => g.id !== s.static);
    const avg = honest.length ? mean(honest.map((g) => points(Math.abs(g.v - T)))) : 0;
    if (mode === 'teams') {
      const n = points(Math.abs(s.dial - T));
      s.team[j.team] += n;
      out.dial = s.dial; out.team = j.team; out.teamPts = n;
      const votes = Object.values(s.calls);
      const left = votes.filter((v) => v < 0).length;
      const right = votes.length - left;
      out.call = votes.length ? (left === right ? 0 : left > right ? -1 : 1) : 0;
      out.callOk = n < 4 && out.call !== 0 && Math.sign(T - s.dial) === out.call;
      if (out.callOk) s.team[1 - j.team]++;
      seated(s).forEach((p) => { p.score = s.team[p.team] || 0; });
    } else if (mode === 'coop') {
      out.dial = Math.round(median(list.map((g) => g.v)));
      out.teamPts = points(Math.abs(out.dial - T));
      s.pool += out.teamPts;
      seated(s).forEach((p) => { p.score = s.pool; });
    } else {
      for (const g of honest) give(g.id, points(Math.abs(g.v - T)));
      give(j.op, Math.round(avg));
      if (s.static) {
        const votes = Object.values(s.accuse);
        const hits = Object.entries(s.accuse).filter(([, x]) => x === s.static).map(([id]) => id);
        const err = honest.length ? mean(honest.map((g) => Math.abs(g.v - T))) : 0;
        out.static = s.static;
        out.caught = votes.length > 0 && hits.length * 2 >= honest.length;
        const n = out.caught ? 0 : err > 18 ? 4 : err > 10 ? 2 : 0;
        give(s.static, n);
        out.staticPts = n;
        hits.forEach((id) => give(id, 1));
        out.hits = hits;
      }
    }
    const os = (s.stats[j.op] ||= { n: 0, err: 0, best: 100, worst: 0, give: 0, gn: 0 });
    os.give += avg; os.gn++;
  }
  s.show = out;
  s.ready = {};
  setStage(s, 'reveal', now, REVEAL_MS);
  s.revealMin = now + (j.void ? 1200 : 5200);
  log(s, 'reveal', { pid: j.op, target: T, void: out.void, best: Math.min(100, ...(out.dials || []).map((g) => Math.abs(g.v - T))) });
}

function finish(s, now) {
  const rounds = Math.max(1, s.turn + (s.stage === 'reveal' ? 1 : 0));
  s.phase = 'over';
  s.deadline = 0;
  s.stage = 'over';
  s.turnId++;
  const st = Object.entries(s.stats || {}).filter(([id]) => P(s, id));
  const best = (f, ok = () => true) => st.filter(([, x]) => ok(x)).sort((a, b) => f(a[1]) - f(b[1]))[0]?.[0] || null;
  const guessN = (x) => x.n >= 2;
  s.result = {
    awards: s.settings.mode === 'coop' ? {} : { ear: best((x) => x.err / x.n, guessN), voice: best((x) => -x.give / x.gn, (x) => x.gn > 0 && x.give > 0), wild: best((x) => -x.worst, (x) => x.worst > 45) },
    avgErr: Object.fromEntries(st.filter(([, x]) => x.n).map(([id, x]) => [id, Math.round(x.err / x.n)])),
    team: s.team, pool: s.pool, rounds,
  };
  const top = Math.max(...seated(s).map((p) => p.score));
  if (s.settings.mode !== 'coop' && top > 0) seated(s).filter((p) => p.score === top).forEach((p) => { p.wins++; });
  log(s, 'over', { at: now });
}

export function badClue(text, card, target) {
  const x = text.toLowerCase();
  if (/[0-9０-９%％]/.test(x) || /(百分|percent|左边|右边|中间|\bmiddle\b|\bhalfway\b)/.test(x)) return 'clue-number';
  if (/^[\s]*[零一二三四五六七八九十百]+[\s]*$/.test(x)) return 'clue-number';
  const c = SCALES[card];
  for (const w of [c.l.en, c.r.en]) if (w.length > 3 && new RegExp(`\\b${w.toLowerCase().replace(/[^a-z ]/g, '.')}\\b`).test(x)) return 'clue-word';
  for (const w of [c.l.zh, c.r.zh]) if ((w.length > 1 && x.includes(w)) || (w.length === 1 && x.trim() === w)) return 'clue-word';
  return target == null ? 'bad' : null;
}

const myJobs = (s, pid) => s.jobs.map((j, i) => ({ j, i })).filter(({ j, i }) => i >= s.turn && j.op === pid && !j.done && i < total(s));

export function act(s, pid, m, now) {
  const p = P(s, pid);
  const j = job(s);
  if (!p) return 'not-now';
  switch (m.a) {
    case 'clue': {
      const x = s.jobs[Number(m.job)];
      if (!x || x.op !== pid || x.done || Number(m.job) < s.turn) return 'not-now';
      if (s.settings.mode === 'hot') {
        const v = Number(m.v);
        if (!Number.isFinite(v)) return 'bad';
        x.target = int(v, 0, 100, 50);
      } else {
        const text = String(m.text || '').replace(/\s+/g, ' ').trim().slice(0, 48);
        if (!text) return 'clue-empty';
        const bad = badClue(text, x.card, x.target);
        if (bad) return bad;
        x.clue = text;
      }
      x.done = true;
      if (x === j && s.stage === 'clue') openGuess(s, now);
      return null;
    }
    case 'swap': {
      const x = s.jobs[Number(m.job)];
      if (!x || x.op !== pid || x.done || Number(m.job) < s.turn) return 'not-now';
      if (s.settings.mode !== 'hot' && !x.swaps) return 'no-swaps';
      if (s.settings.mode === 'hot' && (x.swaps ?? 2) <= 0) return 'no-swaps';
      x.swaps = (x.swaps ?? 2) - 1;
      x.card = drawCard(s);
      if (s.settings.mode !== 'hot') x.target = newTarget(SCALES[x.card]).target;
      return null;
    }
    case 'lock': {
      if (!['guess', 'talk'].includes(s.stage)) return 'not-now';
      if (!guessers(s).some((g) => g.id === pid)) return 'not-now';
      const v = Number(m.v);
      if (!Number.isFinite(v)) return 'bad';
      s.dials[pid] = { v: Math.round(Math.max(0, Math.min(100, v)) * 10) / 10, talk: s.stage === 'talk' };
      if (s.stage === 'talk' && m.who && m.who !== pid && guessers(s).some((g) => g.id === m.who)) s.accuse[pid] = String(m.who);
      check(s, now);
      return null;
    }
    case 'unlock': {
      if (s.stage !== 'guess' || !s.dials[pid]) return 'not-now';
      delete s.dials[pid];
      return null;
    }
    case 'call': {
      if (s.stage !== 'call' || !callers(s).some((g) => g.id === pid)) return 'not-now';
      s.calls[pid] = Number(m.v) < 0 ? -1 : 1;
      check(s, now);
      return null;
    }
    case 'ready': {
      if (s.stage !== 'reveal') return 'not-now';
      s.ready[pid] = true;
      return null;
    }
    default: return 'unknown';
  }
}

const lockedIn = (s, p) => (s.stage === 'talk' ? s.dials[p.id]?.talk : s.dials[p.id]);
export function waiting(s, now = Infinity) {
  if (s.phase !== 'play') return [];
  if (s.stage === 'clue') return [job(s).op];
  if (s.stage === 'guess' || s.stage === 'talk') return guessers(s, now).filter((p) => !lockedIn(s, p)).map((p) => p.id);
  if (s.stage === 'call') return callers(s, now).filter((p) => !s.calls[p.id]).map((p) => p.id);
  return [];
}
function check(s, now) { if (!waiting(s, now).length) { if (s.stage === 'call') reveal(s, now); else if (s.stage !== 'clue') afterGuess(s, now); } }

function botAct(s, p, now) {
  const j = job(s);
  if (s.stage === 'call') { act(s, p.id, { a: 'call', v: Math.random() < 0.62 ? j.target - s.dial : s.dial - j.target }, now); return; }
  const bad = p.id === s.static;
  const base = bad ? 100 - j.target : j.target;
  const g = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  const old = s.dials[p.id]?.v;
  const v = s.stage === 'talk' && old != null ? old + (mean(guessers(s).map((x) => s.dials[x.id]?.v ?? 50)) - old) * 0.25 : base + g * 34;
  const others = guessers(s).filter((x) => x.id !== p.id);
  act(s, p.id, { a: 'lock', v: Math.max(1, Math.min(99, v)), who: others[Math.floor(Math.random() * others.length)]?.id }, now);
}

export function tick(s, now) {
  if (s.phase !== 'play') return false;
  let changed = false;
  const j = job(s);
  if (s.stage === 'clue') {
    const op = P(s, j.op);
    if (!op || (!op.bot && !op.on && now - (op.offAt || 0) > AWAY_MS) || (s.deadline && now >= s.deadline)) {
      if (op && op.on && s.deadline) log(s, 'late', { pid: op.id });
      const others = active(s).filter((p) => p.id !== j.op);
      if (!op || !op.on || !others.length) { if (!reassign(s, j)) { if (!others.length) return false; j.void = true; reveal(s, now); return true; } } else { j.void = true; reveal(s, now); return true; }
      setStage(s, 'clue', now, s.settings.timer ? Math.max(45, s.settings.timer) * 1000 : 0);
      if (j.done) openGuess(s, now);
      return true;
    }
    return false;
  }
  if (s.stage === 'reveal') {
    const folk = s.players.filter((p) => !p.bot && near(p, now));
    if (now >= s.deadline || (now >= s.revealMin && folk.every((p) => s.ready[p.id]))) { nextTurn(s, now); return true; }
    return false;
  }
  for (const id of waiting(s)) {
    const p = P(s, id);
    if (p?.bot && now >= (s.botAt[id] || 0)) { botAct(s, p, now); changed = true; if (s.stage === 'reveal') return true; break; }
  }
  if (!changed && s.stage !== 'reveal' && !waiting(s, now).length) { check(s, now); return true; }
  if (s.deadline && now >= s.deadline && s.stage !== 'reveal') { if (s.stage === 'call') reveal(s, now); else afterGuess(s, now); return true; }
  return changed;
}

export const hurry = (s, now) => (s.stage === 'reveal' ? 'not-now' : hurryUp(s, now));

export function publicView(s, now) {
  const v = publicBase(s, now);
  v.players.forEach((p) => { const t = P(s, p.id).team; if (t != null) p.team = t; });
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result, team: s.team, pool: s.pool };
  const j = job(s);
  const guess = s.stage === 'guess';
  return {
    ...v, turn: s.turn, total: total(s), op: j.op, card: j.card, clue: s.stage === 'clue' ? null : j.clue, wait: waiting(s), team: s.team, pool: s.pool,
    locked: guess || s.stage === 'talk' ? guessers(s).filter((p) => lockedIn(s, p)).map((p) => p.id) : [],
    guessers: guessers(s).map((p) => p.id),
    dials: s.stage === 'talk' ? guessers(s).map((p) => ({ id: p.id, v: s.dials[p.id]?.v ?? null })) : undefined,
    dial: s.stage === 'call' ? s.dial : undefined,
    show: s.stage === 'reveal' ? s.show : undefined,
    ready: s.stage === 'reveal' ? Object.keys(s.ready) : undefined,
    late: s.stage === 'reveal' ? Math.max(0, s.revealMin - now) : undefined,
  };
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  const p = P(s, pid);
  if (!p || p.spectator) return {};
  const j = job(s);
  const next = myJobs(s, pid)[0];
  const out = {};
  if (next) out.job = { i: next.i, card: next.j.card, target: s.settings.mode === 'hot' ? null : next.j.target, swaps: next.j.swaps ?? 2 };
  if (j.op === pid) out.target = j.target;
  if (s.dials[pid]) out.v = s.dials[pid].v;
  if (s.accuse[pid]) out.who = s.accuse[pid];
  if (s.calls[pid]) out.call = s.calls[pid];
  if (s.static === pid && ['guess', 'talk'].includes(s.stage)) out.static = 100 - j.target;
  return out;
}
