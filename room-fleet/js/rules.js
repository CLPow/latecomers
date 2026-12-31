import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, best, rnd, pickOf, planBots, botsDue } from '../../shared/round.js';
import { become } from '../../shared/tables.js';

export { P };
export const MAX_PLAYERS = MAX;
export const TIMERS = [0, 20, 40];
export const PTS = { hit: 1, sink: 2, float: 3, mine: 2 };
const AWAY = 7000;
const GHOST_MS = 10000;

export const newGame = (hostId) => newState(hostId, { timer: 0, mines: true });
export function sanitizeSettings(st, p) {
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  if ('mines' in p) st.mines = !!p.mines;
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;

export const planFor = (n) => ({ size: n <= 3 ? 6 : n <= 5 ? 7 : n <= 8 ? 8 : n <= 12 ? 10 : 12, fleet: [3, 2, 2], limit: 12 });
export const cellsOf = (size, { x, y, d, n }) => Array.from({ length: n }, (_, i) => (d ? (y + i) * size + x : y * size + x + i));
export const fits = (size, ship) => ship.x >= 0 && ship.y >= 0 && ship.x + (ship.d ? 1 : ship.n) <= size && ship.y + (ship.d ? ship.n : 1) <= size;
const afloat = (ship) => ship.h.includes(0);
const shipsUp = (s, id) => (s.fleets[id] || []).filter(afloat);
const crewIds = (s) => Object.keys(s.fleets).filter((id) => P(s, id) && !P(s, id).spectator);
export const floating = (s) => crewIds(s).filter((id) => shipsUp(s, id).length);
export const ghosts = (s) => (s.settings.mines ? crewIds(s).filter((id) => !shipsUp(s, id).length) : []);
const stat = (s, id) => (s.stats[id] ||= { hits: 0, sunk: 0, mines: 0, took: 0 });

function deploy(s, ok = () => true) {
  for (let g = 0; g < 60; g++) {
    const used = new Set();
    const out = [];
    for (const n of s.fleet) {
      const all = [];
      for (const d of [0, 1]) for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) {
        const ship = { x, y, d, n };
        if (fits(s.size, ship) && cellsOf(s.size, ship).every((c) => !used.has(c) && ok(c))) all.push(ship);
      }
      if (!all.length) break;
      const ship = pickOf(all);
      cellsOf(s.size, ship).forEach((c) => used.add(c));
      out.push({ ...ship, h: Array(n).fill(0) });
    }
    if (out.length === s.fleet.length) return out;
  }
  return null;
}

export function addPlayer(s, p) {
  const known = !!P(s, p.id);
  const q = add(s, p);
  if (known || q.spectator || s.phase !== 'play') return q;
  if (!q.bot) {
    const bot = shuffle(floating(s).filter((id) => P(s, id).bot)).sort((a, b) => shipsUp(s, b).length - shipsUp(s, a).length)[0];
    if (bot) return become(s, s.players, bot, q.id);
  }
  const early = s.stage === 'place' || s.no * 2 <= s.limit;
  const ships = early && deploy(s, (c) => s.sea[c] == null);
  if (!ships) { q.spectator = true; return q; }
  s.fleets[q.id] = ships;
  if (s.stage === 'salvo') return q;
  if (q.bot) s.botAt[q.id] = s.stageAt + 4000;
  return q;
}
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  delete s.fleets[id];
  delete s.aims[id];
  delete s.lock[id];
  delete s.ready[id];
  if (seated(s).length < 2 || floating(s).length < 1) finish(s, now);
}

const clock = (s, extra = 0) => (s.settings.timer ? s.settings.timer * 1000 + extra : 0);
export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  const ids = seated(s).map((p) => p.id);
  Object.assign(s, planFor(ids.length));
  s.no = 0;
  s.sea = Array(s.size * s.size).fill(null);
  s.fleets = {};
  s.stats = {};
  s.aims = {};
  s.lock = {};
  s.salvo = null;
  for (const id of ids) s.fleets[id] = deploy(s);
  setStage(s, 'place', now, clock(s, 10000));
  planBots(s, now, ids, 600, 2200);
  log(s, 'start');
  return null;
}
export const backToLobby = lobby;

export function targets(s, id) {
  const own = new Set(shipsUp(s, id).flatMap((ship) => cellsOf(s.size, ship).filter((_, i) => !ship.h[i])));
  const out = [];
  s.sea.forEach((v, c) => { if (v == null && !own.has(c)) out.push(c); });
  return out;
}
function toAim(s, now) {
  s.no++;
  s.aims = {};
  s.lock = {};
  s.salvo = null;
  s.ghostAt = 0;
  setStage(s, 'aim', now, clock(s));
  planBots(s, now, crewIds(s), 1400, 5200);
}
export const crew = (s) => [...floating(s), ...ghosts(s)];
export function waiting(s) {
  if (s.phase !== 'play') return [];
  if (s.stage === 'place') return crewIds(s).filter((id) => !s.ready[id]);
  if (s.stage === 'aim') return crew(s).filter((id) => !s.lock[id]);
  return [];
}

export function botPick(s, id) {
  const free = targets(s, id);
  if (!free.length) return null;
  const mine = new Set((s.fleets[id] || []).flatMap((ship) => cellsOf(s.size, ship)));
  const z = s.size;
  const seen = (x, y) => { if (x < 0 || y < 0 || x >= z || y >= z) return 0; const c = y * z + x; const v = s.sea[c]; return v == null ? 0 : v > 0 ? Math.max(0, v - (mine.has(c) ? 1 : 0)) : -0.25; };
  const rate = free.map((c) => {
    const x = c % z;
    const y = Math.floor(c / z);
    let v = 1 + Math.random() * 1.6;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = seen(x + dx, y + dy); v += a * 1.1; if (a > 0 && seen(x + 2 * dx, y + 2 * dy) > 0) v += 0.9; }
    return [c, v];
  }).sort((a, b) => b[1] - a[1]);
  return pickOf(rate.slice(0, 3))[0];
}

export const FLIGHT = 850;
export const spanOf = (n) => (n < 2 ? 0 : Math.min(1500, n * 130));
export const salvoMs = (v) => FLIGHT + spanOf(v.shots.length) + 500 + (v.sunk.length ? 1500 : 0) + 1900;

function resolve(s, now) {
  const by = new Map();
  const traps = new Map();
  const ghost = new Set(ghosts(s));
  for (const id of crew(s)) { const c = s.aims[id]; if (c == null) continue; const m = ghost.has(id) ? traps : by; if (!m.has(c)) m.set(c, []); m.get(c).push(id); }
  const v = { shots: [], sunk: [], gain: {}, hits: {} };
  const give = (id, n) => { if (P(s, id)) { P(s, id).score += n; v.gain[id] = (v.gain[id] || 0) + n; } };
  const up = new Map(floating(s).map((id) => [id, shipsUp(s, id)]));
  const inOn = new Map();
  for (const [c, ids] of by) {
    if (traps.has(c)) continue;
    let q = 0;
    for (const [, list] of up) for (const ship of list) {
      const i = cellsOf(s.size, ship).indexOf(c);
      if (i < 0 || ship.h[i]) continue;
      ship.h[i] = 1;
      q++;
      if (!inOn.has(ship)) inOn.set(ship, new Set());
      ids.forEach((id) => inOn.get(ship).add(id));
    }
    s.sea[c] = q;
    v.shots.push({ c, q, ids });
    if (q) ids.forEach((id) => { give(id, q * PTS.hit); stat(s, id).hits += q; v.hits[id] = q; });
  }
  for (const [c, ids] of by) {
    if (!traps.has(c)) continue;
    v.shots.push({ c, q: 0, ids, mine: traps.get(c) });
    for (const id of ids) {
      const parts = up.get(id)?.flatMap((ship) => ship.h.map((h, i) => (h ? null : [ship, i])).filter(Boolean)) || [];
      if (parts.length) { const [ship, i] = pickOf(parts); ship.h[i] = 1; stat(s, id).took++; }
      traps.get(c).forEach((g) => { give(g, PTS.mine); stat(s, g).mines++; });
      log(s, 'mine', { pid: id, r: s.no });
    }
  }
  for (const [id, list] of up) for (const ship of list) {
    if (afloat(ship)) continue;
    const who = [...(inOn.get(ship) || [])];
    who.forEach((x) => { give(x, PTS.sink); stat(s, x).sunk++; });
    v.sunk.push({ id, len: ship.n, by: who, out: !shipsUp(s, id).length || undefined });
    log(s, 'sunk', { pid: id, len: ship.n, r: s.no });
  }
  const z = s.size;
  v.shots.sort((a, b) => (a.c % z) + Math.floor(a.c / z) - (b.c % z) - Math.floor(b.c / z));
  s.salvo = v;
  setStage(s, 'salvo', now);
  s.next = now + salvoMs(v);
}
function after(s, now) {
  if (floating(s).length <= 1 || s.no >= s.limit || !floating(s).some((id) => targets(s, id).length)) finish(s, now); else toAim(s, now);
}
function finish(s, now) {
  const float = {};
  for (const id of crewIds(s)) { const q = shipsUp(s, id).length; if (q) { float[id] = q; P(s, id).score += q * PTS.float; } }
  const st = s.stats;
  const left = Object.fromEntries(crewIds(s).map((id) => [id, { x: s.fleets[id].reduce((a, ship) => a + ship.h.filter((h) => !h).length, 0) }]));
  const awards = { sharp: best(s, st, (x) => x.hits), sinker: best(s, st, (x) => x.sunk), ...(s.settings.mines && best(s, st, (x) => x.mines) ? { ghost: best(s, st, (x) => x.mines) } : { hider: best(s, left, (x) => x.x) }) };
  close(s, now, {
    size: s.size, sea: s.sea, rounds: s.no, float, awards,
    val: Object.fromEntries(Object.entries({ sharp: 'hits', sinker: 'sunk', ghost: 'mines' }).filter(([k]) => awards[k]).map(([k, f]) => [k, st[awards[k]][f]]).concat(awards.hider ? [['hider', left[awards.hider].x]] : [])),
    fleets: Object.fromEntries(crewIds(s).map((id) => [id, s.fleets[id].map((q) => [q.x, q.y, q.d, q.n, q.h.join('')])])),
  });
  s.salvo = null;
}

export function act(s, pid, m, now) {
  const fleet = s.fleets?.[pid];
  if (!fleet || !P(s, pid)) return 'not-now';
  if (s.stage === 'place') {
    if (s.ready[pid]) return 'not-now';
    if (m.a === 'shuffle') { s.fleets[pid] = deploy(s); return null; }
    if (m.a === 'place') {
      if (!Array.isArray(m.ships) || m.ships.length !== s.fleet.length) return 'bad_place';
      const list = m.ships.map((q, i) => ({ x: Number(q?.[0]), y: Number(q?.[1]), d: q?.[2] ? 1 : 0, n: s.fleet[i] }));
      if (!list.every((q) => Number.isInteger(q.x) && Number.isInteger(q.y) && fits(s.size, q))) return 'bad_place';
      const cells = list.flatMap((q) => cellsOf(s.size, q));
      if (new Set(cells).size !== cells.length) return 'bad_place';
      s.fleets[pid] = list.map((q) => ({ ...q, h: Array(q.n).fill(0) }));
      return null;
    }
    if (m.a === 'ready') { s.ready[pid] = 1; return null; }
    return 'unknown';
  }
  if (s.stage !== 'aim') return 'not-now';
  if (m.a !== 'aim' && m.a !== 'fire') return 'unknown';
  if (!crew(s).includes(pid)) return 'not-now';
  const c = Number(m.c);
  if (!targets(s, pid).includes(c)) return s.sea[c] == null ? 'own_ship' : 'shelled';
  if (m.a === 'aim') { if (!s.lock[pid]) s.aims[pid] = c; return null; }
  s.aims[pid] = c;
  s.lock[pid] = 1;
  return null;
}
const auto = (s, id) => { if (s.stage === 'place') s.ready[id] = 1; else { if (s.aims[id] == null) s.aims[id] = botPick(s, id); s.lock[id] = 1; } };
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'salvo') { if (now < s.next) return false; after(s, now); return true; }
  let hit = false;
  const late = s.deadline && now >= s.deadline;
  const list = waiting(s);
  const dead = new Set(s.stage === 'aim' ? ghosts(s) : []);
  for (const id of botsDue(s, now, list)) { auto(s, id); hit = true; }
  for (const id of waiting(s)) {
    const p = P(s, id);
    const away = !here(p) && now - Math.max(s.stageAt, p.offAt || 0) > AWAY;
    if (late && dead.has(id)) { s.lock[id] = 1; hit = true; } else if (late || away || (s.stage === 'aim' && !targets(s, id).length)) { auto(s, id); hit = true; }
  }
  const rest = waiting(s);
  if (!rest.length) { if (s.stage === 'place') toAim(s, now); else resolve(s, now); return true; }
  if (!s.pass && !s.ghostAt && dead.size && rest.every((id) => dead.has(id))) {
    s.ghostAt = now;
    if (!s.deadline || s.deadline - now > GHOST_MS) { s.dur = GHOST_MS; s.deadline = now + GHOST_MS; }
    hit = true;
  }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play' || s.stage === 'salvo') return 'not-now';
  if (!s.deadline || s.deadline - now > 15000) { s.dur = 15000; s.deadline = now + 15000; }
  return null;
}
export function resumed(s, now) {
  if (s.phase !== 'play') return;
  s.stageAt = now;
  s.next = now + 2500;
  if (s.stage !== 'salvo') planBots(s, now, waiting(s), 1200, 4000);
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  return {
    ...v, size: s.size, fleet: s.fleet, limit: s.limit, no: s.no, sea: s.sea, salvo: s.stage === 'salvo' ? s.salvo : null, wait: waiting(s),
    ships: Object.fromEntries(crewIds(s).map((id) => [id, shipsUp(s, id).length])), mined: s.settings.mines,
  };
}
export function privateView(s, pid) {
  const f = s.phase === 'play' && s.fleets?.[pid];
  if (!f) return {};
  return { ships: f.map((q) => ({ x: q.x, y: q.y, d: q.d, n: q.n, h: q.h })), aim: s.aims[pid] ?? null, lock: !!s.lock[pid], ready: !!s.ready[pid], ghost: !shipsUp(s, pid).length };
}
