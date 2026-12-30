import { takeBot } from '../../shared/tables.js';
import { RS } from './hand.js';
import * as R from './rules.js';
import { botDiscardTurn, botClaim } from './bots.js';
import { newRush, addRushPlayer, rushTick, rushBot, rushPublic, rushPrivate, rushTake, rushPass, rushDiscard, rushWin, rushCall, rushCtx, rushResume } from './rush.js';
import { FORMATS, formatOf, cupStart, cupClose, cupOpen, cupBack, cupFans, cupHurry, cupLeave, cupView } from '../../shared/cup.js';
import { HURRY_MS } from '../../shared/hurry.js';

export const MAX_PLAYERS = 40;
export const DEFAULTS = { mode: 'classic', seating: 'boards', rs: 'my4', minFan: 3, cap: 10, claimSecs: 4, turnSecs: 0, length: 'rounds', rounds: 1, minutes: 30, fill3: 'three', play: 'online', beatSecs: 8, rushRounds: 5 };
const OFF_MS = 15000;
const CUP_HANDS = 4;
export const CAPS = [0, 5, 8, 10, 13];

export function newRoom(hostId) {
  return { phase: 'lobby', hostId, players: [], settings: { ...DEFAULTS }, tables: [], rush: null, endsAt: 0, startedAt: 0, game: 0, prefs: {}, botAt: {}, winners: [] };
}

export const seated = (S) => S.players.filter((p) => !p.spectator && !p.fill);

export function addPlayer(S, p) {
  let ex = S.players.find((x) => x.id === p.id);
  if (ex) { Object.assign(ex, { name: p.name, emoji: p.emoji, color: p.color, on: true }); if (p.where) ex.where = p.where; return ex; }
  const spectator = S.phase !== 'lobby' || seated(S).length >= MAX_PLAYERS;
  ex = { id: p.id, name: p.name, emoji: p.emoji, color: p.color, bot: !!p.bot, fill: !!p.fill, on: true, spectator, where: p.where || 'here' };
  S.players.push(ex);
  if (spectator && S.phase !== 'lobby' && S.mode === 'rush' && S.rush && !p.fill && seated(S).length < MAX_PLAYERS) {
    ex.spectator = false;
    addRushPlayer(S.rush, p.id);
  }
  return ex;
}
export function sitForBot(S, id) {
  const p = S.players.find((x) => x.id === id);
  if (S.phase !== 'play' || S.mode === 'rush' || S.stage === 'bracket' || !p?.spectator) return p;
  p.spectator = false;
  const q = takeBot(S, id);
  if (!q) p.spectator = true;
  else {
    const [T, s] = tableOf(S, id);
    if (T) T.auto[s] = S.prefs[id] || null;
  }
  return q || p;
}

export function removePlayer(S, id) {
  const i = S.players.findIndex((x) => x.id === id);
  if (i < 0) return;
  if (S.phase === 'lobby') S.players.splice(i, 1);
  else {
    const b = S.cup && cupLeave(S, id);
    if (b) b.fill = true;
    Object.assign(S.players[i], { on: false, offAt: 0 });
  }
}

export function setConnected(S, id, on) {
  const p = S.players.find((x) => x.id === id);
  if (!p) return;
  p.on = on;
  if (!on) p.offAt = Date.now();
}

export function planTables(n, fill3) {
  if (n <= 0) return [];
  if (n <= 4) return [n];
  if (fill3 === 'bot') {
    const out = [];
    let left = n;
    while (left > 0) { out.push(Math.min(4, left)); left -= 4; }
    return out;
  }
  if (n === 5) return [3, 2];
  const k3 = (4 - (n % 4)) % 4;
  const k4 = (n - 3 * k3) / 4;
  return [...Array(k4).fill(4), ...Array(k3).fill(3)];
}

export function tableSizes(n, fill3) {
  return planTables(n, fill3).map((k) => (k < 3 || (fill3 === 'bot' && k < 4) ? 4 : k));
}

const BOT_EMOJI = ['🐉', '🎩', '🐍', '🥃', '🦉', '🗡'];
const BOT_COLORS = ['#8e1f23', '#8a5f16', '#17694c', '#1b4a82', '#5b2a6e', '#96400d'];
export function makeBot(S, fill, rng = Math.random) {
  const n = S.players.filter((p) => p.bot).length + 1;
  return addPlayer(S, { id: 'bot' + Math.floor(rng() * 1e9).toString(36), name: 'Bot ' + n, emoji: BOT_EMOJI[n % BOT_EMOJI.length], color: BOT_COLORS[n % BOT_COLORS.length], bot: true, fill });
}

export function startGame(S, rng, now) {
  const people = seated(S);
  if (S.settings.mode === 'rush' ? people.length < 2 : people.length < 1) return 'need-more';
  const st = S.settings;
  S.mode = st.mode;
  S.game++;
  S.phase = 'play';
  S.startedAt = now;
  S.winners = [];
  S.tables = [];
  S.rush = null;
  S.cup = null;
  S.stage = 'tables';
  if (st.mode === 'classic' && formatOf({ settings: st }, people.length) === 'cup') cupStart(S);
  S.endsAt = st.mode === 'classic' && st.length === 'timer' && !S.cup ? now + st.minutes * 60000 : 0;
  if (st.mode === 'rush') {
    S.rush = newRush(people.map((p) => p.id), { rounds: st.rushRounds, beatMs: st.beatSecs * 1000 }, rng, now);
    return null;
  }
  const order = people.map((p) => p.id);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const sizes = planTables(order.length, st.fill3);
  let at = 0;
  open(S, sizes.map((k) => order.slice(at, (at += k))), rng, now);
  return null;
}
function open(S, groups, rng, now) {
  const st = S.settings;
  S.tables = [];
  groups.forEach((seats, ti) => {
    const k = seats.length;
    const want = k < 3 || (st.fill3 === 'bot' && k < 4) ? 4 : k;
    while (seats.length < want) seats.push(makeBot(S, true, rng).id);
    const T = R.newTable(ti, st.rs, seats, { minFan: st.minFan, cap: st.cap, claimMs: st.claimSecs * 1000, turnMs: st.turnSecs * 1000, rounds: S.cup ? 1 : st.length === 'rounds' ? st.rounds : 99, maxHands: S.cup ? CUP_HANDS : st.length === 'rounds' ? st.rounds * want * 3 : 400 });
    T.endAt = S.endsAt;
    seats.forEach((pid, s) => { T.auto[s] = S.prefs[pid] || null; });
    R.startHand(T, rng, now);
    S.tables.push(T);
  });
}

export function backToLobby(S) {
  S.phase = 'lobby';
  S.tables = [];
  S.rush = null;
  S.cup = null;
  S.players = S.players.filter((p) => !p.fill && (p.on || p.bot));
  for (const p of S.players) p.spectator = false;
  const people = S.players;
  if (people.length > MAX_PLAYERS) people.slice(MAX_PLAYERS).forEach((p) => { p.spectator = true; });
}

export function resumeClock(S, now) {
  if (S.phase !== 'play') return;
  if (S.mode === 'rush') rushResume(S.rush, now);
  else if (S.stage === 'bracket') S.cup.at = now + 11000;
  else S.tables.forEach((T) => R.resumeClock(T, now));
}

export { cupHurry, FORMATS };
export const hurry = (T, now) => R.hurry(T, now, HURRY_MS);

export function tableOf(S, pid) {
  for (const T of S.tables) { const s = T.seats.indexOf(pid); if (s >= 0) return [T, s]; }
  return [null, -1];
}

const P = (S, id) => S.players.find((p) => p.id === id);
const isAuto = (S, id, now) => { const p = P(S, id); return !p || p.bot || (!p.on && now - (p.offAt || 0) >= OFF_MS); };

function autoTurn(S, rng, now) {
  return (T, s, forced) => {
    if (!forced) return botDiscardTurn(T, s, now, rng);
    const b = botDiscardTurn(T, s, now, rng);
    if (!b && T.stage === 'discard' && T.turn === s) R.discard(T, s, T.hands[s][T.hands[s].length - 1], now);
    return true;
  };
}

export function step(S, now, rng, fast = false) {
  if (S.phase !== 'play') return false;
  let changed = false;
  if (S.mode === 'rush') {
    const Rr = S.rush;
    if (rushTick(Rr, rng, now, () => finish(S))) changed = true;
    for (const pid of Rr.pids) if (isAuto(S, pid, now) && rushBot(Rr, pid, rng, fast ? now + 1e5 : now)) changed = true;
    return changed;
  }
  if (S.stage === 'bracket') {
    if (now < S.cup.at) return false;
    const g = cupOpen(S);
    S.stage = 'tables';
    S.botAt = {};
    open(S, g, rng, now);
    return true;
  }
  const auto = autoTurn(S, rng, now);
  for (const T of S.tables) {
    if (T.stage === 'done') continue;
    const key = 't' + T.id;
    if (T.stage === 'discard' && T.auto[T.turn]?.win && T.drawn != null && !isAuto(S, T.seats[T.turn], now) && !R.selfWin(T, T.turn, now)) { changed = true; continue; }
    if (T.stage === 'discard' && isAuto(S, T.seats[T.turn], now)) {
      if (fast || now >= (S.botAt[key] || 0)) {
        if (!fast && !S.botAt[key]) S.botAt[key] = now + 500 + Math.floor(rng() * 600);
        if (fast || now >= S.botAt[key]) { S.botAt[key] = 0; auto(T, T.turn, true); changed = true; }
      }
    } else if (T.stage === 'claim' && T.claim) {
      const wait = fast ? 0 : 450;
      if (now - (T.claim.deadline - (T.claim.any ? T.claimMs : 700)) >= wait) {
        for (const s in T.claim.opts) {
          if (T.stage !== 'claim' || !T.claim) break;
          if (T.claim.resp[s]) continue;
          const pid = T.seats[s];
          if (isAuto(S, pid, now) || (!P(S, pid).on && T.claim.opts[s].some((o) => o.a === 'win'))) { botClaim(T, Number(s), now); changed = true; }
        }
      }
    } else S.botAt[key] = 0;
    if (R.tick(T, now, rng, auto)) changed = true;
  }
  if (S.tables.length && S.tables.every((T) => T.stage === 'done')) {
    changed = true;
    if (!S.cup || !cupClose(S, now, S.tables.map((T) => { const l = T.seats.map((id, s) => [id, T.pts[s]]).sort((a, b) => b[1] - a[1]); return { ids: T.seats, win: [l[0][0]], pts: Object.fromEntries(l.map(([id, v]) => [id, 50 + v])) }; }))) finish(S);
  }
  return changed;
}

function finish(S) {
  S.phase = 'over';
  if (S.cup) { S.winners = S.cup.champ.slice(); S.fans = cupFans(S); return; }
  const tot = totals(S);
  const top = Math.max(...Object.values(tot));
  S.winners = Object.keys(tot).filter((id) => tot[id] === top);
}

export function totals(S) {
  const t = {};
  if (S.cup && S.phase === 'over') return { ...S.cup.pts };
  if (S.mode === 'rush' && S.rush) { for (const [p, v] of Object.entries(S.rush.pts)) t[p] = v; return t; }
  for (const T of S.tables) T.seats.forEach((pid, s) => { t[pid] = (t[pid] || 0) + T.pts[s]; });
  return t;
}

export function act(S, pid, m, now) {
  if (m.a === 'prefs') {
    const pr = { win: !!m.win, pass: !!m.pass };
    S.prefs[pid] = pr;
    const [T, s] = tableOf(S, pid);
    if (T) T.auto[s] = pr;
    return null;
  }
  if (S.phase !== 'play') return 'not-now';
  if (m.a === 'back') return S.cup ? cupBack(S, pid, m.id) : 'not-now';
  if (S.stage === 'bracket') return 'not-now';
  if (S.mode === 'rush') {
    const Rr = S.rush;
    if (m.ctx != null && m.ctx !== rushCtx(Rr)) return 'stale';
    switch (m.a) {
      case 'take': return rushTake(Rr, pid);
      case 'call': return rushCall(Rr, pid, Number(m.c), Number(m.st));
      case 'pass': return rushPass(Rr, pid);
      case 'swap': return rushDiscard(Rr, pid, Number(m.c));
      case 'win': return rushWin(Rr, pid, now);
      default: return 'unknown';
    }
  }
  const [T, s] = tableOf(S, pid);
  if (!T) return 'no-table';
  if (T.idle) T.idle[s] = 0;
  if (m.ctx != null ? m.ctx !== R.ctxOf(T) : m.hn != null && m.hn !== T.handNo) return 'stale';
  switch (m.a) {
    case 'discard': return R.discard(T, s, Number(m.c), now);
    case 'win': return T.stage === 'claim' ? R.respond(T, s, { a: 'win' }, now) : R.selfWin(T, s, now);
    case 'kong': return T.stage === 'claim' ? R.respond(T, s, { a: 'kong' }, now) : R.kong(T, s, Number(m.c), now);
    case 'pung': return R.respond(T, s, { a: 'pung' }, now);
    case 'chow': return R.respond(T, s, { a: 'chow', st: Number(m.st) }, now);
    case 'pass': return R.respond(T, s, { a: 'pass' }, now);
    default: return 'unknown';
  }
}

export function publicView(S, now) {
  const tot = totals(S);
  return {
    phase: S.phase, mode: S.phase === 'lobby' ? S.settings.mode : S.mode, hostId: S.hostId, settings: S.settings, game: S.game,
    players: S.players.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, bot: p.bot, fill: p.fill, on: p.on, spectator: p.spectator, where: p.where })),
    tables: S.tables.map((T) => ({ id: T.id, rs: T.rs, n: T.n, seats: T.seats, pts: T.pts, handNo: T.handNo, wind: T.wind, dealer: T.dealer, done: T.stage === 'done' })),
    totals: tot, endsIn: S.endsAt ? Math.max(0, S.endsAt - now) : 0, winners: S.winners, stage: S.phase === 'play' ? S.stage : undefined, cup: S.phase === 'lobby' ? undefined : cupView(S, now), fans: S.phase === 'over' ? S.fans : undefined,
    rush: S.rush ? rushPublic(S.rush, now) : null,
  };
}

export function tableView(S, tid, now) {
  const T = S.tables[tid];
  return T ? R.publicTable(T, now) : null;
}

export function privateView(S, pid, now) {
  if (S.phase === 'lobby') return { prefs: S.prefs[pid] || null };
  if (S.mode === 'rush') return { rush: S.rush ? rushPrivate(S.rush, pid) : null, prefs: S.prefs[pid] || null };
  const [T, s] = tableOf(S, pid);
  if (!T) return { prefs: S.prefs[pid] || null };
  return { ...R.privateTable(T, s, now), prefs: S.prefs[pid] || null };
}

export { RS };
