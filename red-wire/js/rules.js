import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, log, shuffle, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, show, showDone, best, rnd } from '../../shared/round.js';
import { houseBot } from '../../shared/tables.js';
import { KINDS, makeBomb, valid, right, validWire, wrong, excerpt } from './puzzles.js';

export { P };
export const MAX_PLAYERS = MAX;
export const LEVELS = ['easy', 'normal', 'hard'];
export const CLOCKS = ['slow', 'normal', 'fast', 'off'];
export const PANELS = { easy: 3, normal: 4, hard: 5 };
export const TIME = { slow: 270, normal: 180, fast: 135, off: 0 };
export const BOMBS = 3;
export const PENALTY = 20;
export const STRIKES = 3;
export const RUSH = 60;
const AWAY = 7000;
const SILENCE = 2600;

export const newGame = (hostId) => newState(hostId, { level: 'normal', clock: 'normal' });
export function sanitizeSettings(st, p) {
  if ('level' in p) st.level = oneOf(p.level, LEVELS, st.level);
  if ('clock' in p) st.clock = oneOf(p.clock, CLOCKS, st.clock);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const teamCount = (n) => (n <= 6 ? 1 : Math.max(2, Math.round(n / 5)));
export const teamOf = (s, id) => s.teams?.find((t) => t.ids.includes(id)) || null;

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  const folk = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id));
  const ids = folk.concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  const n = teamCount(ids.length);
  s.teams = Array.from({ length: n }, (_, k) => ({ k, ids: ids.filter((_, i) => i % n === k), held: [], safe: 0, pts: 0, secs: 0, hist: [] }));
  s.no = -1;
  s.stats = {};
  s.kinds = [];
  s.bomb = null;
  log(s, 'start');
  next(s, now);
  return null;
}
export function backToLobby(s) { lobby(s); s.teams = []; s.bomb = null; }

function kindsFor(s) {
  const want = PANELS[s.settings.level];
  const out = [];
  while (out.length < want) {
    if (!s.kinds.length) s.kinds = shuffle(KINDS.filter((k) => !out.includes(k)));
    const k = s.kinds.pop();
    if (!out.includes(k)) out.push(k);
  }
  return out;
}
function next(s, now) {
  if (s.no + 1 >= BOMBS || !s.teams.length) { finish(s, now); return; }
  s.no++;
  s.bomb = makeBomb(kindsFor(s));
  for (const t of s.teams) {
    Object.assign(t, { state: 'wait', done: s.bomb.panels.map(() => 0), miss: 0, cur: 0, own: {}, said: {}, queue: [], told: {}, plan: null, end: 0, left: 0, at: now, why: '', lookAt: now, here: '', cutBy: '', hit: 0, goAt: 0 });
    t.holder = '';
    roster(s, t, now);
  }
  show(s, 'brief', now, 3200, 9000);
  log(s, 'brief', { no: s.no + 1 });
}

const present = (s, t, now) => t.ids.filter((id) => { const p = P(s, id); return p && !p.spectator && (p.bot || p.on || now - (p.offAt || 0) < AWAY); });
const human = (s, id) => !!P(s, id) && !P(s, id).bot;
const readersOf = (s, t, now) => present(s, t, now).filter((id) => id !== t.holder);
const partsOf = (s) => s.bomb.panels.flatMap((_, i) => [`${i}a`, `${i}b`]);

function chooseHolder(s, t, ids) {
  const times = (id) => t.held.filter((x) => x === id).length;
  const last = t.held[t.held.length - 1];
  const cost = (id) => times(id) * 10 + (id === last ? 15 : 0) + (human(s, id) ? 0 : 12) + ids.indexOf(id) / 100;
  t.holder = ids.slice().sort((a, b) => cost(a) - cost(b))[0];
  t.held.push(t.holder);
}
function roster(s, t, now) {
  let ids = present(s, t, now);
  if (!ids.length) return;
  if (ids.length < 2) { const b = houseBot(s, P(s, ids[0])); t.ids.push(b.id); ids = present(s, t, now); }
  const key = `${ids.join()}|${t.holder}`;
  if (key === t.here) return;
  if (!ids.includes(t.holder)) {
    const swap = !!t.holder;
    chooseHolder(s, t, ids);
    t.told = {};
    t.plan = null;
    t.lookAt = now;
    if (swap) log(s, 'swap', { pid: t.holder });
  }
  t.here = `${ids.join()}|${t.holder}`;
  balance(s, t, now);
}
function balance(s, t, now) {
  const readers = readersOf(s, t, now);
  const live = (x) => !t.done[parseInt(x, 10)];
  const count = (id) => Object.entries(t.own).filter(([x, o]) => o === id && live(x)).length;
  const mate = (x) => t.own[x.slice(0, -1) + (x.endsWith('a') ? 'b' : 'a')];
  for (const x of partsOf(s)) {
    if (readers.includes(t.own[x])) continue;
    delete t.own[x];
    t.own[x] = readers.slice().sort((a, b) => (count(a) + (mate(x) === a ? 100 : 0)) - (count(b) + (mate(x) === b ? 100 : 0)))[0];
  }
  for (let i = 0; i < 12; i++) {
    const by = readers.slice().sort((a, b) => count(a) - count(b));
    const lo = by[0];
    const hi = by[by.length - 1];
    if (count(hi) - count(lo) < 2) break;
    const list = Object.keys(t.own).filter((x) => t.own[x] === hi && live(x) && parseInt(x, 10) !== t.cur);
    const x = list.reverse().find((q) => mate(q) !== lo) || list[0];
    if (!x) break;
    t.own[x] = lo;
  }
}
const finPart = (s, t, now, id) => { const r = readersOf(s, t, now); const k = r.indexOf(id); const st = s.bomb.fin.st.slice(0, Math.max(3, Math.min(5, r.length))); return k < 0 ? [] : k >= st.length ? [st[k % st.length]] : st.filter((_, i) => i % r.length === k); };
const ready = (t) => t.done.every(Boolean);

export function addPlayer(s, p, opt) {
  const known = !!P(s, p.id);
  const q = add(s, p, opt);
  if (known || s.phase !== 'play' || q.spectator) return q;
  const t = s.teams.slice().sort((a, b) => a.ids.length - b.ids.length)[0];
  if (!t) { q.spectator = true; return q; }
  t.ids.push(q.id);
  q.score = t.pts;
  if (s.stage === 'brief' || s.stage === 'bomb') roster(s, t, Date.now());
  return q;
}
export function setConnected(s, id, on) { conn(s, id, on); }
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && teamOf(s, id);
  drop(s, id);
  if (!t) return;
  t.ids = t.ids.filter((x) => x !== id);
  if (!t.ids.length) s.teams = s.teams.filter((x) => x !== t);
  if (!s.teams.length || !seated(s).some((p) => !p.bot)) { finish(s, now); return; }
  if (t.ids.length && (s.stage === 'brief' || s.stage === 'bomb')) roster(s, t, now);
}

const stat = (s, id) => (s.stats[id] ||= { fix: 0, read: 0, miss: 0, boom: 0, safe: 0, last: 9999 });
function light(s, now) {
  setStage(s, 'bomb', now);
  const ms = TIME[s.settings.clock] * 1000;
  for (const t of s.teams) { t.state = 'live'; t.end = ms ? now + ms : 0; t.lookAt = now; t.goAt = now; t.at = now; }
  log(s, 'light', { no: s.no + 1 });
}
function solve(s, t, p, now) {
  t.done[p] = 1;
  t.lookAt = now;
  t.plan = null;
  stat(s, t.holder).fix++;
  for (const id of new Set([t.own[`${p}a`], t.own[`${p}b`]])) if (P(s, id)) stat(s, id).read++;
  log(s, 'fix', { pid: t.holder, team: t.k });
  const rest = t.done.findIndex((x) => !x);
  if (rest >= 0 && t.done[t.cur]) t.cur = rest;
}
function blow(s, t, why, now) {
  t.state = 'boom';
  t.why = why;
  t.at = now;
  t.left = 0;
  if (P(s, t.holder)) stat(s, t.holder).boom++;
  score(s, t, t.done.filter(Boolean).length * 5, 0);
  log(s, 'boom', { pid: t.holder, team: t.k });
  rush(s, now);
}
function safe(s, t, now) {
  t.state = 'safe';
  t.at = now;
  t.safe++;
  const full = TIME[s.settings.clock] || TIME.slow;
  score(s, t, 100 + Math.round(Math.min(1, t.left / 1000 / full) * 30), t.left / 1000);
  if (P(s, t.holder)) { const x = stat(s, t.holder); x.safe++; if (TIME[s.settings.clock]) x.last = Math.min(x.last, Math.max(1, Math.round(t.left / 1000))); }
  log(s, 'safe', { pid: t.holder, team: t.k });
  rush(s, now);
}
function score(s, t, pts, secs) {
  t.pts += pts;
  t.secs += secs;
  t.hist.push(t.state === 'safe' ? 1 : 0);
  t.ids.forEach((id) => { const p = P(s, id); if (p) p.score = t.pts; });
}
function rush(s, now) {
  for (const t of s.teams) if (t.state === 'live' && (!t.end || t.end - now > RUSH * 1000)) { t.end = now + RUSH * 1000; t.rush = s.no + 1; }
}
function slip(s, t, now) {
  t.miss++;
  t.hit = now;
  t.plan = null;
  t.lookAt = now;
  stat(s, t.holder).miss++;
  log(s, 'slip', { pid: t.holder, team: t.k });
  if (TIME[s.settings.clock]) t.end -= PENALTY * 1000;
  else if (t.miss >= STRIKES) { blow(s, t, 'miss', now); return; }
  if (t.end && t.end <= now) blow(s, t, 'miss', now);
}
function attempt(s, t, p, v, now) {
  if (p === 'f') {
    t.left = t.end ? Math.max(0, t.end - now) : Math.max(0, TIME.slow * 1000 - (now - t.goAt));
    t.state = 'cut';
    t.at = now;
    t.wire = v;
    log(s, 'cut', { pid: t.holder, team: t.k });
    return;
  }
  if (right(s.bomb.panels[p], v)) solve(s, t, p, now); else slip(s, t, now);
}
function finish(s, now) {
  const st = s.stats || {};
  const val = {};
  const top = (k, f, min) => { const id = best(s, st, f, min); if (id) val[k] = Math.round(k === 'close' ? st[id].last : f(st[id])); return id; };
  const list = { hands: top('hands', (x) => x.fix, 2), close: top('close', (x) => (x.last < 9999 ? 1000 - x.last : 0), 1), voice: top('voice', (x) => x.read, 2), soot: top('soot', (x) => x.boom, 1), slips: top('slips', (x) => x.miss, 2) };
  const rank = (s.teams || []).slice().sort((a, b) => b.safe - a.safe || b.secs - a.secs || b.pts - a.pts);
  const keys = Object.keys(list).filter((k) => list[k]).slice(0, 3);
  const lead = rank.filter((t) => t.ids.length && t.safe > 0 && t.safe === rank[0].safe && t.secs === rank[0].secs);
  const win = rank.length > 1 ? lead.flatMap((t) => t.ids) : rank[0]?.safe >= 2 ? rank[0].ids : [];
  const result = { awards: Object.fromEntries(keys.map((k) => [k, list[k]])), val, teams: rank.map((t) => ({ k: t.k, ids: t.ids, safe: t.safe, pts: t.pts, secs: Math.round(t.secs), hist: t.hist })), win };
  s.bomb = null;
  close(s, now, result, seated(s).filter((p) => win.includes(p.id)));
}

const idx = (s, p) => (Number.isInteger(p) && p >= 0 && p < s.bomb.panels.length ? p : -1);
export function act(s, pid, m, now) {
  const t = teamOf(s, pid);
  if (!t) return 'not-now';
  if (m.a === 'ready') { if (s.stage !== 'brief' && s.stage !== 'after') return 'not-now'; s.ready[pid] = true; return null; }
  if (s.stage !== 'bomb' || t.state !== 'live') return 'not-now';
  if (m.no != null && m.no !== s.no) return 'stale';
  const mine = t.holder === pid;
  const botHolds = P(s, t.holder)?.bot;
  if (m.a === 'look') {
    if (!mine || ready(t)) return 'not-now';
    const p = idx(s, m.p);
    if (p < 0) return 'bad';
    if (t.cur !== p) { t.cur = p; t.lookAt = now; }
    return null;
  }
  if (m.a === 'ask') { if (!mine) return 'not-now'; ask(s, t, now, 900, 2600); return null; }
  if (m.a === 'try' || m.a === 'tell') {
    if (m.a === 'try' ? !mine : mine || !botHolds) return 'not-now';
    const fin = m.p === 'f';
    if (fin !== ready(t)) return 'not-now';
    const p = fin ? 'f' : idx(s, m.p);
    if (!fin && (p < 0 || t.done[p])) return 'bad';
    if (!(fin ? validWire(m.v) : valid(s.bomb.panels[p], m.v))) return 'bad';
    if (m.a === 'tell') {
      if (!t.told[p]) return 'not-now';
      if (t.plan) return 'busy';
      t.plan = { p, v: m.v, at: now + 1100, by: pid };
      return null;
    }
    if (now - t.hit < 900) return 'busy';
    attempt(s, t, p, m.v, now);
    return null;
  }
  return 'unknown';
}

function ask(s, t, now, lo, hi) {
  const p = ready(t) ? 'f' : t.cur;
  let at = now;
  const add1 = (by, part) => {
    if (!P(s, by)?.bot || t.queue.some((q) => q.p === p && q.part === part) || t.said[p]?.some((q) => q.part === part)) return;
    at += rnd(lo, hi);
    t.queue.push({ at, p, part, by });
  };
  if (p === 'f') readersOf(s, t, now).forEach((id) => finPart(s, t, now, id).forEach((x) => add1(id, x[0])));
  else for (const part of ['a', 'b']) add1(t.own[p + part], part);
}
function bots(s, t, now) {
  let hit = false;
  const p = ready(t) ? 'f' : t.cur;
  const crew = present(s, t, now);
  const folk = crew.filter((id) => human(s, id));
  const lead = human(s, t.holder);
  if (folk.length && now - t.lookAt > (lead ? 9000 : 5000)) ask(s, t, now, 1200, 3200);
  for (const q of t.queue.filter((x) => now >= x.at)) {
    t.queue = t.queue.filter((x) => x !== q);
    hit = true;
    if ((q.p === 'f' ? 'f' : q.p) !== p || !P(s, q.by)) continue;
    const d = q.p === 'f' ? { st: [s.bomb.fin.st.find((x) => x[0] === q.part)] } : excerpt(s.bomb.panels[q.p], q.part);
    (t.said[q.p] ||= []).push({ part: q.part, by: q.by, d });
  }
  if (lead) return hit;
  if (!t.told[p] && now - t.lookAt > 1800) { t.told[p] = 1; hit = true; }
  if (t.plan && now >= t.plan.at) { const { v, p: at } = t.plan; t.plan = null; if (at === p) attempt(s, t, p, v, now); return true; }
  if (!folk.some((id) => P(s, id).on) && !t.plan && t.told[p]) {
    if (!t.solo || t.solo.p !== p || t.solo.no !== s.no) t.solo = { p, no: s.no, at: now + rnd(12000, 34000) };
    if (now >= t.solo.at) {
      const good = Math.random() < (p === 'f' ? 0.82 : 0.88);
      const q = s.bomb.panels[p];
      t.solo = null;
      attempt(s, t, p, p === 'f' ? (good ? s.bomb.fin.ans : (s.bomb.fin.ans + 1) % 6) : good ? q.ans : wrong(q), now);
      return true;
    }
  }
  return hit;
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  s.seen = now;
  if (s.stage === 'brief') { let hit = false; for (const t of s.teams) { const h = t.here; roster(s, t, now); hit ||= h !== t.here; } if (!showDone(s, now)) return hit; light(s, now); return true; }
  if (s.stage === 'after') { if (!showDone(s, now)) return false; next(s, now); return true; }
  let hit = false;
  for (const t of s.teams) {
    if (t.state === 'live') {
      const h = t.here;
      roster(s, t, now);
      if (h !== t.here) hit = true;
      if (t.end && now >= t.end) { blow(s, t, 'time', now); hit = true; continue; }
      if (bots(s, t, now)) hit = true;
    } else if (t.state === 'cut' && now - t.at >= SILENCE) { if (t.wire === s.bomb.fin.ans) safe(s, t, now); else blow(s, t, 'wire', now); hit = true; }
  }
  if (s.teams.every((t) => (t.state === 'safe' || t.state === 'boom') && now - t.at > 3000)) { show(s, 'after', now, 2200, 8500); hit = true; }
  return hit;
}
export function hurry(s, now) {
  if (s.stage === 'brief' || s.stage === 'after') { s.deadline = now; return null; }
  if (s.stage !== 'bomb') return 'not-now';
  for (const t of s.teams) if (t.state === 'live' && (!t.end || t.end - now > RUSH * 1000)) t.end = now + RUSH * 1000;
  return null;
}
export function resumed(s, now) {
  if (s.phase !== 'play') return;
  for (const t of s.teams) {
    if (t.end) t.end = now + Math.max(15000, t.end - (s.seen || now));
    Object.assign(t, { lookAt: now, queue: [], plan: null, solo: null });
    if (t.state === 'cut' || t.state === 'safe' || t.state === 'boom') t.at = now;
  }
  if (s.showMin) { s.showMin = now + 1500; }
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  return {
    ...v, no: s.no, bombs: BOMBS, ready: s.stage === 'bomb' ? undefined : Object.keys(s.ready), wait: s.stage === 'bomb' ? s.teams.filter((t) => t.state === 'live').map((t) => t.holder) : [],
    teams: s.teams.map((t) => ({ k: t.k, ids: t.ids, holder: t.holder, state: t.state, of: t.done.length, solved: t.done.filter(Boolean).length, miss: t.miss, why: t.why || undefined, clock: t.state === 'live' ? (t.end ? Math.max(0, t.end - now) : -1) : t.left, rush: t.state === 'live' && t.rush === s.no + 1 ? 1 : undefined, safe: t.safe, pts: t.pts, secs: Math.round(t.secs), hist: t.hist })),
  };
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || !s.bomb || !P(s, pid) || P(s, pid).spectator) return {};
  const t = teamOf(s, pid);
  if (!t) return {};
  const hold = t.holder === pid;
  const base = { k: t.k, role: hold ? 'hold' : 'read' };
  if (s.stage === 'after' || t.state === 'safe' || t.state === 'boom') return base;
  const fin = ready(t);
  const bot = P(s, t.holder)?.bot;
  if (s.stage === 'brief') return base;
  const face = (i) => ({ k: s.bomb.panels[i].k, v: s.bomb.panels[i].v });
  if (hold) return { ...base, cur: t.cur, done: t.done, panels: s.bomb.panels.map((_, i) => face(i)), fin: fin ? s.bomb.fin.w : undefined, said: t.said[fin ? 'f' : t.cur] || [], asked: t.queue.length || undefined };
  const p = fin ? 'f' : t.cur;
  const told = bot && t.told[p];
  return {
    ...base, pages: pages(s, t, pid), clue: fin ? finPart(s, t, Date.now(), pid) : undefined,
    bot: bot ? { cur: t.cur, done: t.done, p, face: told && !fin ? face(t.cur) : undefined, fin: told && fin ? s.bomb.fin.w : undefined, plan: t.plan ? { by: t.plan.by, v: t.plan.v } : undefined, said: t.said[p] || [] } : undefined,
  };
}
const pages = (s, t, pid) => s.bomb.panels.map((q, i) => ({ p: i, k: q.k, done: t.done[i], a: t.own[`${i}a`] === pid ? q.a : undefined, b: t.own[`${i}b`] === pid ? q.b : undefined })).filter((x) => x.a || x.b);
