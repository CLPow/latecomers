import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, rnd } from '../../shared/round.js';
import { split, say, stage, houseBot, resumeTables, tableClock, away, tableOf } from '../../shared/tables.js';
import { formatOf, cupStart, cupClose, cupOpen, cupLeave, cupBack, cupFans, cupHurry, cupView, cupScores } from '../../shared/cup.js';
import { deckFor, check, shifted, sumOf } from './sets.js';
import { findPlay } from './bots.js';

export { P };
export const MAX_PLAYERS = MAX;
export const SEATING = ['boards', 'cup'];
export const LENGTHS = ['quick', 'full'];
export const TIMERS = [0, 60, 90];
export const OPENS = [true, false];
export const TAKES_BOTS = true;
export const KIND = { quick: { max: 10, deal: 10, need: 20 }, full: { max: 13, deal: 14, need: 30 } };
const AWAY = 7000;

export const newGame = (hostId) => newState(hostId, { seating: 'boards', length: 'quick', opening: true, timer: 0 }, { tables: [] });
export function sanitizeSettings(st, p) {
  if ('seating' in p) st.seating = oneOf(p.seating, SEATING, st.seating);
  if ('length' in p) st.length = oneOf(p.length, LENGTHS, st.length);
  if ('opening' in p) st.opening = oneOf(p.opening, OPENS, st.opening);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;
export const alive = (t) => (t.stage === 'final' || t.stage === 'done' ? [] : t.seats);
export const needOf = (st) => (st.opening ? KIND[st.length].need : 0);
const maxOf = (s) => KIND[s.settings.length].max;
const upNow = (t) => (t.stage === 'pick' ? t.seats[t.turn] : null);

function table(s, id, seats) {
  const k = KIND[s.settings.length];
  const pool = shuffle(deckFor(k.max));
  const t = { id, seats, sets: [], rack: {}, pool, open: {}, pass: {}, st: {}, turn: -1, no: 0, last: null, drew: {}, botAt: 0, until: 0 };
  seats.forEach((p) => { t.rack[p] = pool.splice(0, k.deal); t.st[p] = [0, 0, k.deal]; if (!s.settings.opening) t.open[p] = 1; });
  return t;
}
function deal(s, groups, now) {
  s.tables = groups.map((ids, i) => table(s, i + 1, ids));
  setStage(s, 'tables', now);
  log(s, 'start');
  s.tables.forEach((t) => turn(s, t, now, 1300));
}
export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.format = formatOf(s);
  s.cup = null;
  s.sum = {};
  s.endAt = 0;
  const ids = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id)).concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  if (s.format === 'cup') cupStart(s);
  deal(s, split(ids).map((g) => shuffle(g)), now);
  return null;
}
export function backToLobby(s) { lobby(s); s.tables = []; s.cup = null; s.endAt = 0; }
export const addPlayer = add;
export function removePlayer(s, id, now) {
  const p = P(s, id);
  if (s.phase === 'play' && p && s.stage === 'bracket') cupLeave(s, id);
  const t = s.phase === 'play' && s.stage === 'tables' && tableOf(s, id);
  if (t && p && !s.cup && s.tables.length > 1 && !t.seats.some((x) => x !== id && !P(s, x)?.bot)) {
    s.tables = s.tables.filter((x) => x !== t);
    s.players = s.players.filter((x) => !(x.bot && t.seats.includes(x.id)));
  } else if (t && p) {
    const b = houseBot(s, p);
    Object.assign(t, JSON.parse(JSON.stringify(t).replaceAll(`"${id}"`, `"${b.id}"`)));
    if (upNow(t) === b.id) t.botAt = now + 1500;
    say(t, 'sub', { pid: b.id });
  }
  drop(s, id);
}

function turn(s, t, now, lead = 0) {
  if (t.seats.every((id) => t.pass[id])) { finale(t, now, 'stuck'); return; }
  t.no++;
  t.turn = (t.turn + 1) % t.seats.length;
  stage(t, 'pick', now, s.settings.timer ? s.settings.timer * 1000 + lead : 0);
  t.botAt = now + lead + rnd(1100, 2900);
}
function finale(t, now, how) {
  t.how = how;
  stage(t, 'final', now);
  t.until = now + 3600;
  say(t, how);
}
function lay(s, t, pid, r, now) {
  const moved = shifted(t.sets, r.sets);
  t.sets = r.sets;
  t.rack[pid] = t.rack[pid].filter((x) => !r.used.includes(x));
  const first = !t.open[pid];
  t.open[pid] = 1;
  t.pass = {};
  delete t.drew[pid];
  t.last = { who: pid, fresh: r.used, moved };
  t.st[pid][0] = Math.max(t.st[pid][0], moved.length);
  t.st[pid][1] = Math.max(t.st[pid][1], r.used.length);
  say(t, first && s.settings.opening ? 'open' : 'play', { pid, q: r.used.length });
  if (!t.rack[pid].length) { finale(t, now, 'out'); return; }
  stage(t, 'show', now);
  t.until = now + 1300 + Math.min(900, moved.length * 90);
}
function take(t, pid, now) {
  const x = t.pool.pop();
  t.last = { who: pid, fresh: [], moved: [], drew: x != null };
  t.drew = {};
  if (x == null) { t.pass[pid] = 1; say(t, 'pass', { pid }); } else {
    t.rack[pid].push(x);
    t.drew[pid] = x;
    t.st[pid][2] = Math.max(t.st[pid][2], t.rack[pid].length);
    say(t, 'draw', { pid });
    if (!t.pool.length) say(t, 'empty');
  }
  stage(t, 'show', now);
  t.until = now + 850;
}
function rankTable(s, t) {
  const v = (id) => sumOf(t.rack[id]);
  const low = Math.min(...t.seats.map(v));
  const best = t.seats.filter((id) => v(id) === low);
  return s.cup && best.length > 1 ? [best.sort((a, b) => t.rack[a].length - t.rack[b].length)[0]] : best;
}
function settle(s, now) {
  s.endAt = 0;
  for (const t of s.tables) for (const id of t.seats) { const a = (s.sum[id] ||= [0, 0, 0]); t.st[id].forEach((n, i) => { a[i] = Math.max(a[i], n); }); }
  const res = s.tables.map((t) => ({ ids: t.seats, win: rankTable(s, t), pts: Object.fromEntries(t.seats.map((id) => [id, 99 - Math.min(99, sumOf(t.rack[id]))])) }));
  if (s.cup && cupClose(s, now, res)) { cupScores(s); log(s, 'cup', { r: s.cup.round }); return; }
  const wins = s.cup ? s.cup.champ || [] : res.flatMap((r) => r.win);
  if (s.cup) cupScores(s);
  else s.tables.forEach((t, i) => { const w = res[i].win; const lost = t.seats.map((id) => (w.includes(id) ? 0 : sumOf(t.rack[id]) - sumOf(t.rack[w[0]]))); const pot = lost.reduce((a, b) => a + b, 0); t.seats.forEach((id, j) => { const p = P(s, id); if (p) p.score = w.includes(id) ? Math.floor(pot / w.length) : -lost[j]; }); });
  const top = (i, min) => { const l = Object.entries(s.sum).filter(([id, a]) => P(s, id) && a[i] >= min).sort((a, b) => b[1][i] - a[1][i])[0]; return l ? { id: l[0], q: l[1][i] } : null; };
  const aw = { juggler: top(0, 2), haul: top(1, 3), hoard: top(2, KIND[s.settings.length].deal + 1) };
  const keys = Object.keys(aw).filter((k) => aw[k]);
  close(s, now, { win: wins, how: s.tables[0].how, awards: Object.fromEntries(keys.map((k) => [k, aw[k].id])), num: Object.fromEntries(keys.map((k) => [k, aw[k].q])), fans: s.cup ? cupFans(s) : undefined, many: s.tables.length }, seated(s).filter((p) => wins.includes(p.id)));
}

const ctx = (s, t, pid) => ({ sets: t.sets, rack: t.rack[pid], open: !!t.open[pid], need: needOf(s.settings), max: maxOf(s) });
const clean = (v) => Array.isArray(v) && v.length > 0 && v.length <= 60 && v.every((l) => Array.isArray(l) && l.length > 0 && l.length <= 13 && l.every((x) => Number.isInteger(x) && x >= 0 && x < 106));
export function act(s, pid, m, now) {
  if (m.a === 'back' && s.cup) return cupBack(s, pid, m.id);
  if (s.stage !== 'tables') return 'not-now';
  const t = tableOf(s, pid);
  if (!t || t.stage !== 'pick') return 'not-now';
  if (m.tid != null && m.tid !== t.tid) return 'stale';
  if (upNow(t) !== pid) return 'not-turn';
  if (m.a === 'draw') { take(t, pid, now); return null; }
  if (m.a !== 'play') return 'unknown';
  if (!clean(m.sets)) return 'nofit';
  const r = check(m.sets, ctx(s, t, pid));
  if (r.err) return 'nofit';
  lay(s, t, pid, r, now);
  return null;
}
function botTurn(s, t, pid, now) {
  const c = ctx(s, t, pid);
  const low = !t.pool.length || t.rack[pid].length < 5;
  const next = findPlay({ ...c, sharp: low || Math.random() < 0.7, late: low });
  const r = next && check(next, c);
  if (r && !r.err) lay(s, t, pid, r, now); else take(t, pid, now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'bracket') { if (now < s.cup.at) return false; deal(s, cupOpen(s), now); return true; }
  if (s.endAt) { if (now < s.endAt) return false; settle(s, now); return true; }
  let hit = false;
  let budget = 2;
  for (const t of s.tables) {
    if (t.stage === 'pick') {
      const id = t.seats[t.turn];
      const p = P(s, id);
      if (p?.bot) { if (budget > 0 && now >= t.botAt) { budget--; botTurn(s, t, id, now); hit = true; } } else if ((t.deadline && now >= t.deadline) || away(s, id, t.at, now, AWAY)) { take(t, id, now); hit = true; }
    } else if (t.stage === 'show' && now >= t.until) { turn(s, t, now); hit = true; } else if (t.stage === 'final' && now >= t.until) { stage(t, 'done', now); hit = true; }
  }
  if (s.tables.every((t) => t.stage === 'done')) { s.endAt = now + 900; hit = true; }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'bracket') { cupHurry(s, now); return null; }
  for (const t of s.tables) if (t.stage === 'pick' && (!t.deadline || t.deadline - now > 30000)) { t.dur = 30000; t.deadline = now + 30000; }
  return null;
}
export function resumed(s, now) {
  resumeTables(s, now);
  (s.tables || []).forEach((t) => { t.until = now + 1200; t.botAt = now + rnd(800, 2500); });
  if (s.stage === 'bracket') s.cup.at = now + 9000;
  if (s.endAt) s.endAt = now + 900;
}
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  v.format = s.format;
  v.cup = cupView(s, now);
  if (s.phase === 'over') return { ...v, result: s.result };
  v.wait = s.stage === 'tables' ? s.tables.map(upNow).filter(Boolean) : [];
  if (s.stage === 'bracket') return v;
  v.tables = s.tables.map((t) => ({ id: t.id, seats: t.seats, sets: t.sets, pool: t.pool.length, rest: Object.fromEntries(t.seats.map((id) => [id, t.rack[id].length])), open: Object.keys(t.open), turn: t.seats[t.turn], last: t.last, how: t.how, left2: t.stage === 'final' || t.stage === 'done' ? Object.fromEntries(t.seats.map((id) => [id, sumOf(t.rack[id])])) : undefined, stage: t.stage, tid: t.tid, no: t.no, log: (t.log || []).slice(-6), ...tableClock(t, now) }));
  return v;
}
export function privateView(s, pid) {
  const t = s.phase === 'play' && s.stage === 'tables' && tableOf(s, pid);
  return t ? { rack: t.rack[pid], drew: t.drew[pid] } : {};
}
