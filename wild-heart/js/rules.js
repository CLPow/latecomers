import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, tableOf, waitingRoom, say, stage, swapSeat, houseBot, resumeTables, tableClock, gone } from '../../shared/tables.js';
import { options, legal, think, val, wild, rk, joker, sortCards, TIER } from './combos.js';

export { P, tableOf };
export const MAX_PLAYERS = MAX;
export const MODES = ['quick', 'club', 'climb', 'easy'];
export const TIMERS = [0, 20, 30, 60];
const AWAY = 8000;
const TOP = 12;
const CAP = 30;
const KEYS = ['hands', 'did', 'order', 'prevOrder', 'ready', 'turn'];

export const newGame = (hostId) => newState(hostId, { mode: 'club', timer: 0, counts: true, autopass: true }, { tables: [] });
export function sanitizeSettings(s, p) {
  if ('mode' in p) s.mode = oneOf(p.mode, MODES, s.mode);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  for (const k of ['counts', 'autopass']) if (k in p) s[k] = !!p[k];
}
export const minPlayers = () => 1;
export const cantStart = (st, n) => (n < 1 ? { n: 1 } : null);
export const setConnected = conn;
export const addPlayer = add;
export const dealsOf = (st) => ({ quick: 1, club: 3 }[st.mode] || 0);
const team = (t, id) => t.seats.indexOf(id) % 2;
const mateOf = (t, id) => t.seats[(t.seats.indexOf(id) + 2) % 4];

function swap(s, t, from, to) {
  swapSeat(s, t, from, to, KEYS);
  if (t.last?.pid === from) t.last.pid = to;
  for (const x of t.trib?.pays || []) for (const k of ['from', 'to']) if (x[k] === from) x[k] = to;
  if (t.trib?.lead === from) t.trib.lead = to;
  for (const x of t.res?.order ? [t.res] : []) x.order = x.order.map((y) => (y === from ? to : y));
}
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && tableOf(s, id);
  const p = P(s, id);
  if (t && p) {
    if (t.seats.some((x) => x !== id && P(s, x) && !P(s, x).bot)) { const b = bot(s, p); swap(s, t, id, b.id); say(t, 'sub', { pid: b.id }); } else {
      s.tables = s.tables.filter((x) => x !== t);
      s.players = s.players.filter((x) => !t.seats.includes(x.id) || !x.house);
    }
  }
  if (s.asks) delete s.asks[id];
  drop(s, id);
  if (s.phase === 'play' && s.stage === 'tables' && s.tables.every((x) => x.stage === 'done')) finish(s, now);
}
const bot = (s, like) => { const b = houseBot(s, like); b.house = true; return b; };

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  s.players = s.players.filter((p) => !p.house && (p.bot || p.on));
  s.players.forEach((p) => { p.spectator = false; p.score = 0; });
  seated(s).slice(MAX_PLAYERS).forEach((p) => { p.spectator = true; });
  s.phase = 'play';
  s.round++;
  s.log = [];
  s.result = null;
  s.asks = {};
  seatAll(s);
  setStage(s, 'seats', now);
  return null;
}
function seatAll(s) {
  s.players = s.players.filter((p) => !p.house);
  const ids = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id)).concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  s.tables = split(ids).map((a, i) => {
    const seats = [null, null, null, null];
    a.forEach((id, j) => { seats[[0, 2, 1, 3][j]] = id; });
    seats.forEach((x, j) => { if (!x) seats[j] = bot(s, P(s, a[0])).id; });
    return { id: i + 1, seats, deal: 0, lv: [0, 0], dec: 0, tries: [0, 0], stage: 'wait', tid: 0, hands: {}, bombs: {}, firsts: {} };
  });
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.tables = [];
  s.players = s.players.filter((p) => !p.house);
  s.players.forEach((p) => { p.spectator = false; });
}
export const resumed = resumeTables;

function begin(s, now) { s.asks = {}; setStage(s, 'tables', now); log(s, 'start', { n: s.tables.length }); s.tables.forEach((t) => deal(s, t, now)); }
function sit(s, pid, m) {
  const t = s.tables.find((x) => x.id === Number(m.tb));
  const i = Number(m.i);
  const other = t?.seats[i];
  if (!other || other === pid) return 'bad';
  if (!P(s, other)?.bot && s.asks[other] !== pid) { s.asks[pid] = other; return null; }
  const mine = tableOf(s, pid);
  if (mine) mine.seats[mine.seats.indexOf(pid)] = other; else { s.players = s.players.filter((x) => x.id !== other || !x.house); }
  t.seats[i] = pid;
  delete s.asks[pid];
  delete s.asks[other];
  s.turnId++;
  return null;
}

function deal(s, t, now) {
  for (const p of waitingRoom(s)) { const b = t.seats.find((x) => P(s, x)?.bot); if (!b) break; swap(s, t, b, p.id); s.players = s.players.filter((x) => x.id !== b || !x.house); say(t, 'sit', { pid: p.id }); }
  t.deal++;
  t.L = t.lv[t.dec];
  const deck = shuffle(Array.from({ length: 108 }, (_, i) => i));
  t.hands = Object.fromEntries(t.seats.map((id, i) => [id, deck.slice(i * 27, i * 27 + 27)]));
  Object.assign(t, { last: null, did: {}, order: [], ready: {}, res: null, trib: null, passes: 0 });
  say(t, 'deal', { d: t.deal, L: t.L });
  if (t.deal > 1 && t.prevOrder) tribute(s, t, now); else { t.turn = t.seats[Math.floor(Math.random() * 4)]; turnTo(s, t, now, 3000); }
}
function tribute(s, t, now) {
  const o = t.prevOrder;
  const both = team(t, o[0]) === team(t, o[1]);
  const payers = both ? [o[2], o[3]] : [o[3]];
  const big = payers.map((id) => t.hands[id].filter((c) => joker(c) === 2).length).reduce((a, b) => a + b, 0);
  if (big === 2) { t.trib = { anti: true, by: payers.filter((id) => t.hands[id].some((c) => joker(c) === 2)), pays: [] }; t.trib.lead = o[0]; say(t, 'anti', { ids: t.trib.by }); stage(t, 'pay', now, 3800); return; }
  const pays = payers.map((from) => ({ from, c: sortCards(t.L, t.hands[from]).find((c) => !wild(t.L, c)) }));
  if (both) {
    const [a, b] = pays;
    const d = val(t.L, a.c) - val(t.L, b.c);
    const nxt = t.seats[(t.seats.indexOf(o[0]) + 1) % 4];
    const first = d ? (d > 0 ? a : b) : a.from === nxt ? a : b;
    pays.forEach((x) => { x.to = x === first ? o[0] : o[1]; });
    t.trib = { pays, lead: first.from };
  } else { pays[0].to = o[0]; t.trib = { pays, lead: pays[0].from }; }
  for (const x of pays) { t.hands[x.from] = t.hands[x.from].filter((c) => c !== x.c); t.hands[x.to].push(x.c); say(t, 'pay', { pid: x.from, to: x.to, c: x.c }); }
  stage(t, 'pay', now, 5200);
}
export const canReturn = (L, hand, got) => { const ok = hand.filter((c) => c !== got && !joker(c) && rk(c) !== L && rk(c) <= 8); return ok.length ? ok : sortCards(L, hand.filter((c) => c !== got)).slice(-1); };
function giveBack(s, t, x, c, now) {
  x.back = c;
  t.hands[x.to] = t.hands[x.to].filter((y) => y !== c);
  t.hands[x.from].push(c);
  say(t, 'back', { pid: x.to, to: x.from, c });
  if (t.trib.pays.every((y) => y.back != null)) stage(t, 'swap', now, 2600);
}
const autoReturn = (t, x) => { const ok = canReturn(t.L, t.hands[x.to], x.c); const cnt = (c) => t.hands[x.to].filter((y) => rk(y) === rk(c)).length; return ok.slice().sort((a, b) => cnt(a) - cnt(b) || rk(a) - rk(b))[0]; };

function turnTo(s, t, now, lead = 0) {
  stage(t, 'play', now, s.settings.timer ? s.settings.timer * 1000 + lead : 0);
  t.stuck = !!t.last && !legal(t.L, t.hands[t.turn], t.last).length;
  t.botAt = now + lead + (t.stuck ? 500 + Math.random() * 500 : 750 + Math.random() * 1000);
}
const live = (t) => t.seats.filter((id) => t.hands[id].length);
function next(t) { let i = t.seats.indexOf(t.turn); do { i = (i + 1) % 4; } while (!t.hands[t.seats[i]].length); t.turn = t.seats[i]; }

function play(s, t, pid, m, now) {
  const { cards } = m;
  const hand = t.hands[pid];
  if (!Array.isArray(cards) || !cards.length || cards.length > 10 || new Set(cards).size !== cards.length || !cards.every((c) => hand.includes(c))) return 'bad';
  const opts = options(t.L, cards, t.last);
  if (!opts.length) return 'low';
  const x = opts.find((o) => o.k === m.k) || opts[0];
  const lead = !t.last;
  t.last = { pid, k: x.k, n: x.n, v: x.v, as: x.as, cards: sortCards(t.L, cards) };
  t.hands[pid] = hand.filter((c) => !cards.includes(c));
  t.did = { ...(lead ? {} : t.did), [pid]: { k: x.k, cards: t.last.cards, as: x.as } };
  t.passes = 0;
  const left = t.hands[pid].length;
  if (TIER(x)) t.bombs[pid] = (t.bombs[pid] || 0) + 1;
  say(t, 'play', { pid, kd: x.k, c: t.last.cards, as: x.as, left });
  if (!left) {
    t.order.push(pid);
    say(t, 'out', { pid, p: t.order.length });
    if (t.order.length === 3 || (t.order.length === 2 && team(t, t.order[0]) === team(t, pid))) { endDeal(s, t, now); return null; }
  }
  next(t);
  turnTo(s, t, now, left ? 0 : 900);
  return null;
}
function pass(s, t, pid, now) {
  if (!t.last) return 'lead';
  t.did = { ...t.did, [pid]: 'pass' };
  t.passes++;
  say(t, 'pass', { pid });
  const others = live(t).filter((id) => id !== t.last.pid).length;
  if (t.passes >= others) {
    const w = t.last.pid;
    const wind = !t.hands[w].length;
    t.turn = wind ? mateOf(t, w) : w;
    t.last = null;
    t.passes = 0;
    t.did = {};
    say(t, wind ? 'wind' : 'clear', { pid: t.turn });
    turnTo(s, t, now, wind ? 1100 : 500);
    return null;
  }
  next(t);
  turnTo(s, t, now);
  return null;
}
function endDeal(s, t, now) {
  const o = [...t.order, ...live(t).sort((a, b) => t.hands[a].length - t.hands[b].length)];
  const w = team(t, o[0]);
  const place = o.findIndex((id, i) => i && team(t, id) === w);
  const up = [0, 3, 2, 1][place];
  const from = t.lv.slice();
  const long = !dealsOf(s.settings);
  let won = false;
  let fall = null;
  if (long && t.lv[t.dec] === TOP) {
    if (w === t.dec && place < 3) won = true;
    else if (++t.tries[t.dec] >= 3) { t.tries[t.dec] = 0; fall = t.dec; t.lv[fall] = s.settings.mode === 'easy' ? TOP - 1 : 0; }
  }
  if (fall !== w) t.lv[w] = Math.min(TOP, t.lv[w] + up);
  t.firsts[o[0]] = (t.firsts[o[0]] || 0) + 1;
  t.dec = w;
  t.prevOrder = o;
  t.won = won ? w : null;
  t.res = { order: o, w, up, from, to: t.lv.slice(), fall, won, tries: t.tries.slice(), left: Object.fromEntries(live(t).map((id) => [id, sortCards(t.L, t.hands[id])])) };
  t.seats.forEach((id, i) => { if (P(s, id)) P(s, id).score = t.lv[i % 2] + (won && i % 2 === w ? 1 : 0); });
  say(t, 'end', { w, up });
  stage(t, 'end', now, 26000);
}
function after(s, t, now) {
  const n = dealsOf(s.settings);
  if (t.won == null && t.deal < (n || CAP)) { deal(s, t, now); return; }
  t.win = t.won ?? (t.lv[0] === t.lv[1] ? t.dec : t.lv[0] > t.lv[1] ? 0 : 1);
  stage(t, 'done', now);
  log(s, 'table', { t: t.id, ids: [t.seats[t.win], t.seats[t.win + 2]] });
  if (s.tables.every((x) => x.stage === 'done')) finish(s, now);
}
function finish(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const best = (key) => { const a = s.tables.flatMap((t) => t.seats.map((id) => ({ id, n: t[key][id] || 0 }))).filter((x) => P(s, x.id)).sort((x, y) => y.n - x.n)[0]; return a?.n ? a : null; };
  s.tables.forEach((t) => [t.seats[t.win], t.seats[t.win + 2]].forEach((id) => { if (P(s, id)) P(s, id).wins++; }));
  s.result = { tables: s.tables.map((t) => ({ id: t.id, win: t.win, lv: t.lv, seats: t.seats, deals: t.deal })), awards: { bomb: best('bombs'), first: best('firsts') } };
  log(s, 'over');
}

export function act(s, pid, m, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'seats') {
    if (m.a === 'sit') return sit(s, pid, m);
    if (pid !== s.hostId) return 'host-only';
    if (m.a === 'mix') { seatAll(s); s.asks = {}; s.turnId++; return null; }
    if (m.a === 'begin') { begin(s, now); return null; }
    return 'not-now';
  }
  const t = tableOf(s, pid);
  if (!t) return 'not-now';
  if (m.tid != null && m.tid !== t.tid && m.a !== 'ready') return 'stale';
  if (m.a === 'play') return t.stage !== 'play' || t.turn !== pid ? 'not-turn' : play(s, t, pid, m, now);
  if (m.a === 'pass') return t.stage !== 'play' || t.turn !== pid ? 'not-turn' : pass(s, t, pid, now);
  if (m.a === 'back') {
    const x = t.stage === 'back' && t.trib.pays.find((y) => y.to === pid && y.back == null);
    if (!x) return 'not-now';
    if (!canReturn(t.L, t.hands[pid], x.c).includes(m.c)) return 'too-high';
    giveBack(s, t, x, m.c, now);
    return null;
  }
  if (m.a === 'ready') { if (t.stage !== 'end') return 'not-now'; t.ready[pid] = true; return null; }
  return 'unknown';
}
function auto(s, t, now) {
  const pid = t.turn;
  const mt = mateOf(t, pid);
  const foes = t.seats.filter((id) => id !== pid && id !== mt).map((id) => t.hands[id].length).filter(Boolean);
  const cards = t.stuck ? null : think(t.L, t.hands[pid], t.last, { mate: t.hands[mt].length, mateOut: !t.hands[mt].length, foes: foes.length ? foes : [27], byMate: t.last?.pid === mt });
  if (cards && play(s, t, pid, { cards }, now) === null) return;
  if (t.last) pass(s, t, pid, now); else play(s, t, pid, { cards: sortCards(t.L, t.hands[pid]).slice(-1) }, now);
}
export function tick(s, now) {
  if (s.phase !== 'play' || s.stage !== 'tables') return false;
  let hit = false;
  for (const t of s.tables.slice()) {
    if (s.phase !== 'play') break;
    const late = t.deadline && now >= t.deadline;
    if (t.stage === 'play') {
      if ((P(s, t.turn).bot && now >= t.botAt) || late || (gone(s, t.turn) && now - t.at > AWAY) || (s.settings.autopass && t.stuck && now >= t.botAt + 500)) { auto(s, t, now); hit = true; }
    } else if (t.stage === 'pay') { if (late) { if (t.trib.anti) { t.turn = t.trib.lead; turnTo(s, t, now); } else stage(t, 'back', now, 25000); hit = true; } } else if (t.stage === 'back') {
      for (const x of t.trib.pays) if (x.back == null && (late || (P(s, x.to).bot && now - t.at > 1300) || (gone(s, x.to) && now - t.at > AWAY / 2))) { giveBack(s, t, x, autoReturn(t, x), now); hit = true; }
    } else if (t.stage === 'swap') { if (late) { t.turn = t.trib.lead; turnTo(s, t, now); hit = true; } } else if (t.stage === 'end') {
      const ppl = t.seats.filter((id) => !gone(s, id) && !P(s, id).bot);
      if (late || (now - t.at > 6000 && ppl.every((id) => t.ready[id]))) { after(s, t, now); hit = true; }
    }
  }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'seats') { begin(s, now); return null; }
  for (const t of s.tables) if (['play', 'back'].includes(t.stage) && (!t.deadline || t.deadline - now > 15000)) { t.dur = 15000; t.deadline = now + 15000; }
  return null;
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  if (s.stage === 'seats') return { ...v, asks: s.asks, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  v.tables = s.tables.map((t) => ({
    id: t.id, seats: t.seats, deal: t.deal, stage: t.stage, tid: t.tid, L: t.L, lv: t.stage === 'end' ? t.res.from : t.lv, dec: t.dec, tries: t.tries, turn: t.stage === 'play' ? t.turn : null,
    counts: Object.fromEntries(t.seats.map((id) => { const n = t.hands[id].length; return [id, s.settings.counts || n <= 10 ? n : null]; })),
    last: t.last, did: t.did, order: t.order, trib: ['pay', 'back', 'swap'].includes(t.stage) ? t.trib : undefined, log: (t.log || []).slice(-8),
    res: t.stage === 'end' || t.stage === 'done' ? t.res : undefined, ready: t.stage === 'end' ? Object.keys(t.ready) : undefined, win: t.stage === 'done' ? t.win : undefined, ...tableClock(t, now),
  }));
  v.wait = s.tables.flatMap((t) => (t.stage === 'play' ? [t.turn] : t.stage === 'back' ? t.trib.pays.filter((x) => x.back == null).map((x) => x.to) : []));
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || s.stage !== 'tables') return {};
  const t = tableOf(s, pid);
  if (!t) return {};
  const x = t.stage === 'back' && t.trib.pays.find((y) => y.to === pid && y.back == null);
  return { hand: t.hands[pid] || [], stuck: t.stage === 'play' && t.turn === pid && t.stuck ? true : undefined, give: x ? canReturn(t.L, t.hands[pid], x.c) : undefined };
}
