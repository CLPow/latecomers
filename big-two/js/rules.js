import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, tableOf, waitingRoom, say, stage, swapSeat, houseBot, resumeTables, tableClock, gone } from '../../shared/tables.js';
import { PRESETS, rulesOf, read, legal, why, think, key, rk } from './combos.js';

export { P, tableOf };
export const MAX_PLAYERS = MAX;
export const PRESET_IDS = Object.keys(PRESETS);
export const DEALS = [1, 3, 5, 8];
export const TIMERS = [0, 20, 30, 60];
export const MODS = ['noflush', 'deuces', 'flip', 'double', 'sprint'];
const AWAY = 8000;
const SEAT_KEYS = ['hands', 'pass', 'did', 'caller', 'ready', 'delta', 'startScore'];

export const newGame = (hostId) => newState(hostId, { preset: 'mainland', deals: 5, timer: 0, twist: true, autopass: true, quick: false }, { tables: [] });
export function sanitizeSettings(s, p) {
  if ('preset' in p) s.preset = oneOf(p.preset, PRESET_IDS, s.preset);
  if ('deals' in p) s.deals = oneOf(p.deals, DEALS, s.deals);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  for (const k of ['twist', 'autopass']) if (k in p) s[k] = !!p[k];
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;
export const addPlayer = add;
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && tableOf(s, id);
  const p = P(s, id);
  if (t && p) {
    if (t.seats.some((x) => x !== id && !P(s, x)?.bot)) {
      const b = houseBot(s, p);
      swapSeat(s, t, id, b.id, SEAT_KEYS);
      if (t.last?.pid === id) t.last.pid = b.id;
      if (t.res?.pid === id) t.res.pid = b.id;
      say(t, 'sub', { pid: b.id });
    } else {
      s.tables = s.tables.filter((x) => x !== t);
      s.players = s.players.filter((x) => !t.seats.includes(x.id) || !x.bot);
    }
  }
  drop(s, id);
  if (s.phase === 'play' && s.tables.every((x) => x.stage === 'done')) finish(s, now);
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  s.players = s.players.filter((p) => p.bot || p.on);
  s.players.forEach((p) => { p.spectator = false; p.score = 0; });
  seated(s).slice(MAX_PLAYERS).forEach((p) => { p.spectator = true; });
  s.phase = 'play';
  s.round++;
  s.log = [];
  s.result = null;
  const ids = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id)).concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  s.tables = split(ids).map((seats, i) => ({ id: i + 1, seats: shuffle(seats), deal: 0, mod: null, wins: {}, stats: {} }));
  setStage(s, 'tables', now);
  log(s, 'start', { n: s.tables.length });
  s.tables.forEach((t) => deal(s, t, now));
  return null;
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.tables = [];
  s.players.forEach((p) => { p.spectator = false; });
}
export const resumed = resumeTables;

function fillSeats(s, t) {
  for (const p of waitingRoom(s)) {
    const b = t.seats.find((id) => P(s, id)?.bot);
    if (b) { p.score = P(s, b).score; swapSeat(s, t, b, p.id, SEAT_KEYS); s.players = s.players.filter((x) => x.id !== b); } else if (t.seats.length < 4) { p.score = Math.min(...t.seats.map((id) => P(s, id).score)); t.seats.push(p.id); } else break;
    say(t, 'sit', { pid: p.id });
  }
}
function deal(s, t, now) {
  if (t.deal) fillSeats(s, t);
  t.deal++;
  const R = rulesOf(s.settings, t.mod);
  const n = t.seats.length;
  const size = t.mod === 'sprint' ? 10 : n === 3 ? 17 : 13;
  const deck = shuffle(Array.from({ length: 52 }, (_, i) => i));
  t.hands = Object.fromEntries(t.seats.map((id, i) => [id, deck.slice(i * size, (i + 1) * size)]));
  const inPlay = Object.values(t.hands).flat();
  const low = inPlay.reduce((a, b) => (key(R, a) < key(R, b) ? a : b));
  if (n === 3 && size === 17) {
    const extra = deck[51];
    const k = key(R, extra) < key(R, low) ? t.seats[0] : t.seats.find((id) => t.hands[id].includes(low));
    t.hands[k].push(extra);
  }
  const lowest = Object.values(t.hands).flat().reduce((a, b) => (key(R, a) < key(R, b) ? a : b));
  const byWinner = R.lead === 'winner' && t.deal > 1 && t.seats.includes(t.winner);
  t.must = byWinner ? null : lowest;
  t.turn = byWinner ? t.seats.indexOf(t.winner) : t.seats.findIndex((id) => t.hands[id].includes(lowest));
  Object.assign(t, { last: null, prev: null, pass: [], did: {}, ready: {}, res: null, delta: {} });
  t.startScore = Object.fromEntries(t.seats.map((id) => [id, P(s, id).score]));
  say(t, 'deal', { d: t.deal, mod: t.mod });
  const dragon = R.dragon && t.seats.find((id) => t.hands[id].length === 13 && new Set(t.hands[id].map(rk)).size === 13);
  if (dragon) { t.last = { pid: dragon, cards: t.hands[dragon].slice().sort((a, b) => key(R, a) - key(R, b)), k: 'dragon' }; t.hands[dragon] = []; say(t, 'dragon', { pid: dragon }); log(s, 'dragon', { pid: dragon }); endDeal(s, t, now); return; }
  turnTo(s, t, now, 2600);
}
function turnTo(s, t, now, lead = 0) {
  stage(t, 'play', now, s.settings.timer ? s.settings.timer * 1000 + lead : 0);
  const pid = t.seats[t.turn];
  t.botAt = now + lead + 750 + Math.random() * 1150;
  const R = rulesOf(s.settings, t.mod);
  t.stuck = !!t.last && !legal(R, t.hands[pid], t.last, null).length;
}
const cur = (t) => t.seats[t.turn];

function play(s, t, pid, cards, now) {
  const R = rulesOf(s.settings, t.mod);
  const hand = t.hands[pid];
  if (!Array.isArray(cards) || new Set(cards).size !== cards.length || !cards.every((c) => hand.includes(c))) return 'bad';
  const no = why(R, hand, cards, t.last, t.must);
  if (no) return no;
  const x = read(R, cards);
  const cut = !!t.last && t.last.n !== x.n;
  t.prev = t.last ? { pid: t.last.pid, cards: t.last.cards } : null;
  t.last = { pid, n: x.n, k: x.k, v: x.v, cards: cards.slice().sort((a, b) => key(R, a) - key(R, b)) };
  t.hands[pid] = hand.filter((c) => !cards.includes(c));
  t.must = null;
  t.did = { ...(t.pass.length || !t.prev ? {} : t.did), [pid]: 'play' };
  if (R.reenter) t.pass = []; else t.pass.forEach((id) => { t.did[id] = 'pass'; });
  const left = t.hands[pid].length;
  const sst = (t.stats[pid] ||= { five: 0, best: 0 });
  if (x.n === 5) { sst.five++; sst.best = Math.max(sst.best, x.v[0]); }
  say(t, 'play', { pid, kd: x.k, c: t.last.cards, left, cut: cut || undefined });
  if (!left) { endDeal(s, t, now); return null; }
  step(s, t, now);
  return null;
}
function pass(s, t, pid, now) {
  if (!t.last) return 'lead';
  if (!t.pass.includes(pid)) t.pass.push(pid);
  t.did[pid] = 'pass';
  say(t, 'pass', { pid });
  step(s, t, now);
  return null;
}
function step(s, t, now) {
  const n = t.seats.length;
  if (t.last && t.seats.every((id) => id === t.last.pid || t.pass.includes(id))) {
    t.turn = t.seats.indexOf(t.last.pid);
    t.prev = null;
    t.last = null;
    t.pass = [];
    t.did = {};
    say(t, 'clear', { pid: cur(t) });
    turnTo(s, t, now, 700);
    return;
  }
  do { t.turn = (t.turn + 1) % n; } while (t.pass.includes(cur(t)));
  turnTo(s, t, now);
}

export function penalty(s, t, hand) {
  const R = rulesOf(s.settings, t.mod);
  const n = hand.length;
  let m = 1;
  for (const [at, x] of R.mult) if (n >= at) m = x;
  const twos = R.twos ? hand.filter((c) => rk(c) === 12).length : 0;
  m *= 2 ** twos * (t.mod === 'double' ? 2 : 1);
  return { n, m: Math.min(m, 16), pts: n * Math.min(m, 16) };
}
function endDeal(s, t, now) {
  const w = t.last.pid;
  t.winner = w;
  const rows = {};
  let pot = 0;
  for (const id of t.seats) {
    if (id === w) continue;
    const x = penalty(s, t, t.hands[id]);
    rows[id] = x;
    pot += x.pts;
    P(s, id).score -= x.pts;
    t.delta[id] = -x.pts;
  }
  P(s, w).score += pot;
  t.delta[w] = pot;
  t.wins[w] = (t.wins[w] || 0) + 1;
  t.res = { pid: w, rows, pot, hands: Object.fromEntries(t.seats.filter((id) => id !== w).map((id) => [id, t.hands[id].slice().sort((a, b) => a - b)])) };
  t.pass = [];
  say(t, 'out', { pid: w, pot });
  stage(t, 'end', now, 26000);
}
function after(s, t, now) {
  if (t.deal >= s.settings.deals) {
    stage(t, 'done', now);
    log(s, 'table', { t: t.id, pid: t.seats.slice().sort((a, b) => P(s, b).score - P(s, a).score)[0] });
    if (s.tables.every((x) => x.stage === 'done')) finish(s, now);
    return;
  }
  t.mod = null;
  if (!s.settings.twist) { deal(s, t, now); return; }
  t.caller = t.seats.slice().sort((a, b) => P(s, a).score - P(s, b).score)[0];
  const R = rulesOf(s.settings);
  t.offers = shuffle(MODS.filter((m) => (m !== 'noflush' || R.flush) && (m !== 'deuces' || !R.twos))).slice(0, 3);
  stage(t, 'call', now, 20000);
  t.botAt = now + 1800;
}
function finish(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const list = seated(s);
  const top = Math.max(...list.map((p) => p.score));
  list.filter((p) => p.score === top).forEach((p) => { p.wins++; });
  const all = s.tables.flatMap((t) => t.seats.map((id) => ({ id, wins: t.wins[id] || 0, five: t.stats[id]?.five || 0 }))).filter((x) => P(s, x.id));
  const best = (k, min) => { const x = all.slice().sort((a, b) => b[k] - a[k])[0]; return x && x[k] >= min ? { id: x.id, n: x[k] } : null; };
  s.result = { awards: { out: best('wins', 1), five: best('five', 2) } };
  log(s, 'over');
}

export function act(s, pid, m, now) {
  const t = tableOf(s, pid);
  if (!t || s.phase !== 'play') return 'not-now';
  if (m.tid != null && m.tid !== t.tid && m.a !== 'ready') return 'stale';
  if (m.a === 'play') return t.stage !== 'play' || cur(t) !== pid ? 'not-turn' : play(s, t, pid, m.cards, now);
  if (m.a === 'pass') return t.stage !== 'play' || cur(t) !== pid ? 'not-turn' : pass(s, t, pid, now);
  if (m.a === 'mod') { if (t.stage !== 'call' || t.caller !== pid || !t.offers.includes(m.mod)) return 'not-now'; pickMod(s, t, m.mod, now); return null; }
  if (m.a === 'ready') { if (t.stage !== 'end') return 'not-now'; t.ready[pid] = true; return null; }
  return 'unknown';
}
function pickMod(s, t, mod, now) { t.mod = mod; say(t, 'mod', { pid: t.caller, mod }); deal(s, t, now); }
function auto(s, t, pid, now) {
  const R = rulesOf(s.settings, t.mod);
  const others = t.seats.filter((id) => id !== pid).map((id) => t.hands[id].length);
  const nxt = t.hands[t.seats[(t.turn + 1) % t.seats.length]].length;
  const cards = t.stuck ? null : think(R, t.hands[pid], t.last, t.must, { minOther: Math.min(...others), nextOne: nxt === 1 });
  if (cards) play(s, t, pid, cards, now); else pass(s, t, pid, now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  let hit = false;
  for (const t of s.tables.slice()) {
    if (s.phase !== 'play') break;
    const late = t.deadline && now >= t.deadline;
    if (t.stage === 'play') {
      const pid = cur(t);
      const p = P(s, pid);
      if ((p.bot && now >= t.botAt) || late || (gone(s, pid) && now - t.at > AWAY) || (s.settings.autopass && t.stuck && now >= t.botAt)) { auto(s, t, pid, now); hit = true; }
    } else if (t.stage === 'call') {
      if (late || (P(s, t.caller).bot && now >= t.botAt) || (gone(s, t.caller) && now - t.at > AWAY / 2)) { pickMod(s, t, t.offers[Math.floor(Math.random() * t.offers.length)], now); hit = true; }
    } else if (t.stage === 'end') {
      const ppl = t.seats.filter((id) => !gone(s, id) && !P(s, id).bot);
      if (late || (now - t.at > 4200 && ppl.every((id) => t.ready[id]))) { after(s, t, now); hit = true; }
    }
  }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  for (const t of s.tables) if (['play', 'call'].includes(t.stage) && (!t.deadline || t.deadline - now > 15000)) { t.dur = 15000; t.deadline = now + 15000; }
  return null;
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  v.tables = s.tables.map((t) => ({
    id: t.id, seats: t.seats, deal: t.deal, stage: t.stage, tid: t.tid, mod: t.mod, turn: t.stage === 'play' ? cur(t) : null, must: t.must != null || undefined,
    counts: Object.fromEntries(t.seats.map((id) => [id, t.hands[id].length])), last: t.last && { pid: t.last.pid, cards: t.last.cards, k: t.last.k, n: t.last.n, v: t.last.v }, prev: t.prev?.cards,
    pass: t.pass, did: t.did, log: (t.log || []).slice(-7), caller: t.stage === 'call' ? t.caller : undefined, offers: t.stage === 'call' ? t.offers : undefined,
    res: t.stage === 'end' || t.stage === 'done' ? t.res : undefined, ready: t.stage === 'end' ? Object.keys(t.ready) : undefined, delta: t.delta, ...tableClock(t, now),
  }));
  v.wait = s.tables.map((t) => (t.stage === 'play' ? cur(t) : t.stage === 'call' ? t.caller : null)).filter(Boolean);
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  const t = tableOf(s, pid);
  if (!t) return {};
  return { hand: t.hands[pid] || [], must: cur(t) === pid && t.must != null ? t.must : undefined, stuck: t.stage === 'play' && cur(t) === pid && t.stuck ? true : undefined };
}
