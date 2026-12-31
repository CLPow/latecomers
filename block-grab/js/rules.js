import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, rnd, pickOf } from '../../shared/round.js';
import { split, say, stage, houseBot, resumeTables, tableClock, gone, tableOf } from '../../shared/tables.js';
import { FORMATS, formatOf, cupStart, cupClose, cupOpen, cupLeave, cupBack, cupFans, cupHurry, cupView, cupScores } from '../../shared/cup.js';
import { PIECES, STANDARD, ORI, sizeOf, cellsAt, maskOf, fits, movesOf } from './pieces.js';

export { P };
export const MAX_PLAYERS = MAX;
export const SEATING = FORMATS;
export const TURNS = ['together', 'one'];
export const TIMERS = [0, 30, 60];
export const TAKES_BOTS = true;
const AWAY = 7000;

export const newGame = (hostId) => newState(hostId, { seating: 'boards', turns: 'together', timer: 0 }, { tables: [] });
export function sanitizeSettings(st, p) {
  if ('seating' in p) st.seating = oneOf(p.seating, SEATING, st.seating);
  if ('turns' in p) st.turns = oneOf(p.turns, TURNS, st.turns);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;
export const alive = (t) => (t.stage === 'final' || t.stage === 'done' ? [] : t.seats);

const cache = new WeakMap();
function memo(t) {
  let c = cache.get(t);
  if (!c || c.v !== t.put.length) { c = { v: t.put.length, mask: [], mv: {} }; cache.set(t, c); }
  return c;
}
const maskFor = (t, k) => (memo(t).mask[k] ||= maskOf(t.cells, t.w, k, t.flags[k]));
const moves = (t, k, id) => (memo(t).mv[k + id] ||= movesOf(maskFor(t, k), id));
export const teamOf = (t, pid) => t.teams.findIndex((x) => x.includes(pid));
const able = (t, pid) => !t.quit[pid] && !!t.rack[pid]?.some((id) => moves(t, teamOf(t, pid), id).length);
const need = (t) => (t.stage === 'pick' ? t.act.filter((id) => !(id in t.picks)) : []);
const solo = (s) => s.format !== 'all' && (s.settings.turns === 'one' || !!s.pass);

const CORNER = [[0, 0], [1, 1], [1, 0], [0, 1]];
const SPOT = [[0, 0], [1, 1], [0, 2], [2, 0], [2, 2], [0, 1], [1, 0], [1, 2], [2, 1]];
function flagsOf(w, teams) {
  const gap = Math.max(3, Math.floor(w / 6));
  return teams.map((ids, k) => SPOT.slice(0, ids.length).map(([a, b]) => { const x = a * gap; const y = b * gap; return (CORNER[k][1] ? w - 1 - y : y) * w + (CORNER[k][0] ? w - 1 - x : x); }));
}
const teamCount = (n) => (n < 6 ? 2 : n === 6 ? 3 : 4);
const boardFor = (n) => Math.max(14, Math.min(24, Math.round(Math.sqrt(n * 19)) + 3));
const rackFor = (n) => (n <= 8 ? 8 : n <= 16 ? 7 : n <= 28 ? 6 : 5);
const drawRack = (n) => { const l = shuffle(PIECES.slice()); const small = l.filter((x) => sizeOf(x) < 4); const mid = l.filter((x) => sizeOf(x) === 4); const big = l.filter((x) => sizeOf(x) === 5); const out = []; for (let i = 0; out.length < n; i++) out.push((i % 4 === 0 ? small : i % 4 === 2 ? mid : big).pop() || l.pop()); return tidy(out); };
const tidy = (l) => l.sort((a, b) => sizeOf(b) - sizeOf(a) || PIECES.indexOf(a) - PIECES.indexOf(b));
const seat = (t, id, rack) => { t.rack[id] = rack; t.got[id] = 0; t.st[id] = [0, 0, 0]; };

function table(id, teams, w, racks) {
  const seats = teams.flat();
  const t = { id, w, teams, seats, flags: flagsOf(w, teams), cells: Array(w * w).fill(0), put: [], rack: {}, got: {}, st: {}, ts: teams.map(() => 0), quit: {}, picks: {}, act: [], turn: -1, idle: 0, no: 0, last: { from: 0, bump: [] }, botAt: {}, until: 0 };
  seats.forEach((p) => seat(t, p, racks(p)));
  return t;
}
function deal(s, groups, now) {
  s.tables = groups.map((ids, i) => table(i + 1, ids.map((id) => [id]), { 1: 11, 2: 11, 3: 13, 4: 14 }[ids.length], () => tidy(STANDARD.slice())));
  setStage(s, 'tables', now);
  log(s, 'start');
  s.tables.forEach((t) => turn(s, t, now, 1200));
}
function dealAll(s, ids, now) {
  const k = teamCount(ids.length);
  const teams = Array.from({ length: k }, (_, i) => ids.filter((_, j) => j % k === i));
  const total = rackFor(ids.length) * teams[0].length;
  s.tables = [table(1, teams, boardFor(ids.length), (id) => { const g = teams.find((x) => x.includes(id)); return drawRack(Math.floor(total / g.length) + (g.indexOf(id) < total % g.length ? 1 : 0)); })];
  setStage(s, 'tables', now);
  log(s, 'start');
  turn(s, s.tables[0], now, 1200);
}
export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.format = formatOf(s);
  s.cup = null;
  s.sum = {};
  s.endAt = 0;
  const people = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id));
  const ids = people.concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  if (s.format === 'all') { dealAll(s, ids, now); return null; }
  if (s.format === 'cup') cupStart(s);
  deal(s, split(ids).map((g) => shuffle(g)), now);
  return null;
}
export function backToLobby(s) { lobby(s); s.tables = []; s.cup = null; s.endAt = 0; }

export function addPlayer(s, p, opt) {
  const known = !!P(s, p.id);
  const q = add(s, p, opt);
  const t = s.tables?.[0];
  if (known || q.spectator || s.phase !== 'play' || s.format !== 'all' || !['pick', 'land'].includes(t?.stage)) return q;
  const g = t.teams.slice().sort((a, b) => a.length - b.length)[0];
  g.push(q.id);
  t.seats.push(q.id);
  seat(t, q.id, drawRack(rackFor(t.seats.length)));
  if (t.stage === 'pick' && able(t, q.id)) { t.act.push(q.id); t.botAt[q.id] = Date.now() + 1500; }
  say(t, 'sit', { pid: q.id });
  return q;
}
export function removePlayer(s, id, now) {
  const p = P(s, id);
  if (s.phase === 'play' && p && s.stage === 'bracket') cupLeave(s, id);
  const t = s.phase === 'play' && s.stage === 'tables' && tableOf(s, id);
  if (t && s.format === 'all') {
    t.teams = t.teams.map((g) => g.filter((x) => x !== id));
    t.seats = t.seats.filter((x) => x !== id);
    t.act = t.act.filter((x) => x !== id);
    t.last.bump = t.last.bump.filter((b) => b[0] !== id && b[1] !== id);
    for (const k of ['rack', 'got', 'st', 'quit', 'picks', 'botAt']) delete t[k][id];
  } else if (t && p && !s.cup && s.tables.length > 1 && !t.seats.some((x) => x !== id && !P(s, x)?.bot)) {
    s.tables = s.tables.filter((x) => x !== t);
    s.players = s.players.filter((x) => !(x.bot && t.seats.includes(x.id)));
  } else if (t && p) {
    const b = houseBot(s, p);
    Object.assign(t, JSON.parse(JSON.stringify(t).replaceAll(`"${id}"`, `"${b.id}"`)));
    t.botAt[b.id] = now + 1500;
    say(t, 'sub', { pid: b.id });
  }
  drop(s, id);
  if (t && !t.seats.length) finish(s, now);
}

function turn(s, t, now, lead = 0) {
  t.no++;
  t.picks = {};
  const can = t.seats.filter((id) => able(t, id));
  if (!can.length || t.idle >= (solo(s) ? can.length * 2 : 3)) { finale(s, t, now); return; }
  if (solo(s)) {
    for (let i = 1; i <= t.seats.length; i++) { const j = (t.turn + i) % t.seats.length; if (can.includes(t.seats[j])) { t.turn = j; break; } }
    t.act = [t.seats[t.turn]];
  } else t.act = can;
  stage(t, 'pick', now, s.settings.timer ? s.settings.timer * 1000 + lead : 0);
  t.botAt = {};
  for (const id of t.act) if (P(s, id)?.bot) t.botAt[id] = now + lead + (solo(s) ? rnd(700, 1500) : rnd(900, 3600));
}
const clash = (t, k, a, b) => { const other = new Set(b.cells); if (a.cells.some((c) => other.has(c))) return true; return b.k === k && a.cells.some((c) => [c % t.w ? c - 1 : -1, (c + 1) % t.w ? c + 1 : -1, c - t.w, c + t.w].some((x) => other.has(x))); };
function land(s, t, now) {
  const from = t.put.length;
  const all = Object.entries(t.picks).filter(([, m]) => m !== 'pass').map(([id, [p, o, at]]) => ({ id, k: teamOf(t, id), p, o, at, cells: cellsAt(p, o, at, t.w), size: sizeOf(p), have: s.format === 'all' ? t.got[id] : t.ts[teamOf(t, id)], r: Math.random() }));
  all.sort((a, b) => a.size - b.size || a.have - b.have || a.r - b.r);
  const down = [];
  const bump = [];
  for (const x of all) {
    const by = down.find((y) => clash(t, x.k, x, y));
    if (by) { bump.push([x.id, by.id, x.p, x.o, x.at]); t.st[x.id][2]++; t.st[by.id][1]++; continue; }
    down.push(x);
    x.cells.forEach((c) => { t.cells[c] = x.k + 1; });
    t.put.push([x.k, x.p, x.o, x.at]);
    t.rack[x.id].splice(t.rack[x.id].indexOf(x.p), 1);
    t.got[x.id] += x.size;
    t.ts[x.k] += x.size;
    if (x.size === 5) t.st[x.id][0]++;
  }
  t.last = { from, bump, who: down.map((x) => x.id) };
  t.idle = down.length ? 0 : t.idle + 1;
  if (t.seats.length <= 4) down.forEach((x) => say(t, 'land', { pid: x.id, q: x.size })); else if (down.length) say(t, 'lands', { q: down.length });
  bump.slice(0, 3).forEach((b) => say(t, 'bump', { pid: b[0], by: b[1] }));
  keep(s, t);
  stage(t, 'land', now);
  t.until = now + (!all.length ? 250 : solo(s) ? 750 : 1300 + (bump.length ? 1300 : 0));
}
function keep(s, t) { if (!s.cup) t.seats.forEach((id) => { const p = P(s, id); if (p) p.score = t.got[id]; }); }
function finale(s, t, now) {
  t.act = [];
  stage(t, 'final', now);
  t.until = now + 2200 + t.teams.length * 1000;
  say(t, 'full');
}
function rankTable(s, t) {
  const top = Math.max(...t.ts.filter((_, k) => t.teams[k].length));
  const best = t.teams.filter((g, k) => g.length && t.ts[k] === top);
  if (s.cup && best.length > 1) return [best.sort((a, b) => t.rack[a[0]].length - t.rack[b[0]].length)[0][0]];
  return best.flat();
}
function settle(s, now) {
  s.endAt = 0;
  for (const t of s.tables) for (const id of t.seats) { const a = (s.sum[id] ||= [0, 0, 0, 0]); a[0] += t.got[id]; t.st[id].forEach((n, i) => { a[i + 1] += n; }); }
  if (s.cup && cupClose(s, now, s.tables.map((t) => ({ ids: t.seats, win: rankTable(s, t), pts: t.got })))) { cupScores(s); log(s, 'cup', { r: s.cup.round }); return; }
  finish(s, now);
}
function finish(s, now) {
  const wins = s.cup ? s.cup.champ || [] : s.tables.flatMap((t) => rankTable(s, t));
  if (s.cup) cupScores(s);
  const top = (i, min) => { const l = Object.entries(s.sum).filter(([id, a]) => P(s, id) && a[i] >= min).sort((a, b) => b[1][i] - a[1][i])[0]; return l ? { id: l[0], q: l[1][i] } : null; };
  const aw = { giant: top(1, 1), elbows: top(2, 1), bruised: top(3, 1), ground: top(0, 1) };
  const keys = Object.keys(aw).filter((k) => aw[k]).slice(0, 3);
  close(s, now, { win: wins, awards: Object.fromEntries(keys.map((k) => [k, aw[k].id])), num: Object.fromEntries(keys.map((k) => [k, aw[k].q])), fans: s.cup ? cupFans(s) : undefined, all: s.format === 'all' ? s.tables[0].teams.map((ids, k) => ({ k, ids, q: s.tables[0].ts[k] })) : undefined, many: s.tables.length }, seated(s).filter((p) => wins.includes(p.id)));
  s.endAt = 0;
}

export function act(s, pid, m, now) {
  if (m.a === 'back' && s.cup) return cupBack(s, pid, m.id);
  if (s.stage !== 'tables') return 'not-now';
  const t = tableOf(s, pid);
  if (!t) return 'not-now';
  if (m.a === 'quit') {
    if (t.stage !== 'pick' && t.stage !== 'land') return 'not-now';
    t.quit[pid] = 1;
    t.idle = 0;
    t.act = t.act.filter((x) => x !== pid);
    delete t.picks[pid];
    say(t, 'quit', { pid });
    return null;
  }
  if (t.stage !== 'pick') return 'not-now';
  if (m.tid != null && m.tid !== t.tid) return 'stale';
  if (!t.act.includes(pid)) return 'not-turn';
  if (m.a === 'undo') { if (solo(s)) return 'not-now'; delete t.picks[pid]; return null; }
  if (m.a === 'pass') { t.picks[pid] = 'pass'; return null; }
  if (m.a !== 'place') return 'unknown';
  if (!t.rack[pid].includes(m.p) || !fits(maskFor(t, teamOf(t, pid)), m.p, m.o, m.at)) return 'nofit';
  t.picks[pid] = [m.p, m.o, m.at];
  return null;
}
function botMove(s, t, pid) {
  const k = teamOf(t, pid);
  const { w } = t;
  const mask = maskFor(t, k);
  const rivals = t.teams.map((_, i) => i).filter((i) => i !== k).map((i) => maskFor(t, i));
  const mates = s.format === 'all' ? t.teams[k].filter((x) => x !== pid && Array.isArray(t.picks[x])).map((x) => { const [p, o, at] = t.picks[x]; return { k, cells: cellsAt(p, o, at, w) }; }) : [];
  const ids = [...new Set(t.rack[pid])].filter((id) => moves(t, k, id).length).sort((a, b) => sizeOf(b) - sizeOf(a)).slice(0, 5);
  const mid = (w - 1) / 2;
  const early = t.put.length < t.seats.length * 3;
  let best = null;
  for (const id of ids) {
    const l = moves(t, k, id);
    for (let i = 0; i < Math.min(26, l.length); i++) {
      const [o, at] = l.length <= 26 ? l[i] : pickOf(l);
      const cells = cellsAt(id, o, at, w);
      if (mates.some((x) => clash(t, k, { cells }, x))) continue;
      const own = new Set(cells);
      let v = cells.length * 6 + rnd(0, 7);
      const fresh = new Set();
      for (const c of cells) {
        const x = c % w;
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const n = c + dy * w + dx; if (x + dx < 0 || x + dx >= w || n < 0 || n >= w * w || own.has(n) || mask.shut[n] || mask.hook[n]) continue; if (!((x + dx > 0 && own.has(n - 1)) || (x + dx < w - 1 && own.has(n + 1)) || own.has(n - w) || own.has(n + w))) fresh.add(n); }
        for (const r of rivals) if (r.hook[c]) v += 2.5;
      }
      v += Math.min(6, fresh.size) * 2.2;
      if (early) { const p = ORI[id][o]; v -= Math.hypot(at % w + p.w / 2 - mid, Math.floor(at / w) + p.h / 2 - mid) * 0.9; }
      if (!best || v > best.v) best = { v, m: [id, o, at] };
    }
  }
  return best ? best.m : 'pass';
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'bracket') { if (now < s.cup.at) return false; deal(s, cupOpen(s), now); return true; }
  if (s.endAt) { if (now < s.endAt) return false; settle(s, now); return true; }
  let hit = false;
  let budget = 8;
  for (const t of s.tables) {
    if (t.stage === 'pick') {
      const late = t.deadline && now >= t.deadline;
      for (const id of need(t)) {
        const p = P(s, id);
        if (!p?.bot && gone(s, id)) { if (now - t.at > 1500 && now - (p?.offAt || 0) > AWAY) { t.picks[id] = 'pass'; hit = true; } } else if (late || (p?.bot && budget > 0 && now >= (t.botAt[id] || 0))) { t.picks[id] = botMove(s, t, id); budget--; hit = true; }
      }
      if (!need(t).length) { land(s, t, now); hit = true; }
    } else if (t.stage === 'land' && now >= t.until) { turn(s, t, now); hit = true; } else if (t.stage === 'final' && now >= t.until) { stage(t, 'done', now); hit = true; }
  }
  if (s.tables.every((t) => t.stage === 'done')) { s.endAt = now + 900; hit = true; }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'bracket') { cupHurry(s, now); return null; }
  for (const t of s.tables) if (t.stage === 'pick' && (!t.deadline || t.deadline - now > 20000)) { t.dur = 20000; t.deadline = now + 20000; }
  return null;
}
export function resumed(s, now) {
  resumeTables(s, now);
  (s.tables || []).forEach((t) => { t.until = now + 1200; for (const id of Object.keys(t.botAt)) t.botAt[id] = now + rnd(800, 2500); });
  if (s.stage === 'bracket') s.cup.at = now + 9000;
  if (s.endAt) s.endAt = now + 900;
}
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  v.format = s.format;
  v.cup = cupView(s, now);
  if (s.phase === 'over') return { ...v, result: s.result };
  v.wait = s.stage === 'tables' ? s.tables.flatMap(need) : [];
  if (s.stage === 'bracket') return v;
  v.solo = solo(s);
  v.tables = s.tables.map((t) => ({ id: t.id, w: t.w, teams: t.teams, seats: t.seats, flags: t.flags, put: t.put, ts: t.ts, got: t.got, rest: Object.fromEntries(t.seats.map((id) => [id, t.rack[id].length])), act: t.act, picked: Object.keys(t.picks), quit: Object.keys(t.quit), last: t.last, stage: t.stage, tid: t.tid, no: t.no, log: (t.log || []).slice(-6), ...tableClock(t, now) }));
  return v;
}
export function privateView(s, pid) {
  const t = s.phase === 'play' && s.stage === 'tables' && tableOf(s, pid);
  if (!t) return {};
  const g = t.teams[teamOf(t, pid)] || [];
  return { rack: t.rack[pid], pick: t.picks[pid], mates: g.filter((x) => x !== pid && Array.isArray(t.picks[x])).map((x) => [x, ...t.picks[x]]) };
}
