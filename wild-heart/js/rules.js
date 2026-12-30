import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, tableOf, waitingRoom, say, stage, swapSeat, houseBot, resumeTables, tableClock, gone, away } from '../../shared/tables.js';
import { FORMATS, formatOf, cupStart, cupClose, cupOpen, cupLeave, cupBack, cupFans, cupHurry, cupView, cupScores } from '../../shared/cup.js';
import { options, legal, think, beats, val, wild, rk, joker, sortCards, TIER } from './combos.js';

export { P, tableOf };
export const MAX_PLAYERS = MAX;
export const MODES = ['quick', 'club', 'climb', 'easy'];
export const TIMERS = [0, 20, 30, 60];
const AWAY = 8000;
const TOP = 12;
const CAP = 30;
const KEYS = ['hands', 'did', 'order', 'prevOrder', 'ready', 'turn', 'picks', 'pickAt', 'dead', 'bombs', 'firsts'];
const SHARE = 18;

export const newGame = (hostId) => newState(hostId, { mode: 'club', seating: 'boards', timer: 0, counts: true, autopass: true }, { tables: [] });
export function sanitizeSettings(s, p) {
  if ('mode' in p) s.mode = oneOf(p.mode, MODES, s.mode);
  if ('seating' in p) s.seating = oneOf(p.seating, FORMATS, s.seating);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  for (const k of ['counts', 'autopass']) if (k in p) s[k] = !!p[k];
}
export const minPlayers = () => 1;
export const cantStart = (st, n) => (n < 1 ? { n: 1 } : null);
export const setConnected = conn;
export const TAKES_BOTS = true;
export const addPlayer = add;
export const dealsOf = (st, cup) => ({ quick: 1, club: 3 }[st.mode] || (cup ? 3 : 0));
const team = (t, id) => t.seats.indexOf(id) % 2;
const mateOf = (t, id) => t.seats[(t.seats.indexOf(id) + 2) % 4];

function swap(s, t, from, to) {
  swapSeat(s, t, from, to, KEYS);
  if (t.last?.pid === from) t.last.pid = to;
  for (const x of t.shows || []) if (x.pid === from) x.pid = to;
  for (const x of t.trib?.pays || []) for (const k of ['from', 'to']) if (x[k] === from) x[k] = to;
  if (t.trib?.lead === from) t.trib.lead = to;
  for (const x of t.res?.order ? [t.res] : []) x.order = x.order.map((y) => (y === from ? to : y));
  if (t.res?.left[from]) { t.res.left[to] = t.res.left[from]; delete t.res.left[from]; }
}
export function removePlayer(s, id, now) {
  if (s.phase === 'play' && s.stage === 'bracket') { const b = cupLeave(s, id); if (b) b.house = true; drop(s, id); return; }
  const t = s.phase === 'play' && tableOf(s, id);
  const p = P(s, id);
  if (t && p) {
    if (s.cup || t.seats.some((x) => x !== id && P(s, x) && !P(s, x).bot)) { const b = bot(s, p); swap(s, t, id, b.id); say(t, 'sub', { pid: b.id }); } else {
      s.tables = s.tables.filter((x) => x !== t);
      s.players = s.players.filter((x) => !t.seats.includes(x.id) || !x.house);
    }
  }
  if (s.asks) delete s.asks[id];
  drop(s, id);
  if (s.phase === 'play' && s.stage === 'tables' && s.tables.every((x) => x.stage === 'done')) settle(s, now);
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
  s.sum = { bombs: {}, firsts: {} };
  s.format = formatOf(s);
  s.cup = null;
  if (s.format === 'cup') cupStart(s);
  seatAll(s);
  setStage(s, 'seats', now);
  return null;
}
function seatAll(s) {
  s.players = s.players.filter((p) => !p.house);
  const ids = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id)).concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  if (s.format === 'all') {
    if (ids.length % 2) ids.push(bot(s, P(s, ids[0])).id);
    s.tables = [fresh(ids, 1)];
    s.tables[0].open = true;
    return;
  }
  s.tables = split(ids).map((a, i) => {
    const seats = [null, null, null, null];
    a.forEach((id, j) => { seats[[0, 2, 1, 3][j]] = id; });
    seats.forEach((x, j) => { if (!x) seats[j] = bot(s, P(s, a[0])).id; });
    return fresh(seats, i + 1);
  });
}
const fresh = (seats, id) => ({ id, seats, deal: 0, lv: [0, 0], dec: 0, tries: [0, 0], stage: 'wait', tid: 0, hands: {}, bombs: {}, firsts: {} });
export function backToLobby(s) {
  s.phase = 'lobby';
  s.cup = null;
  s.log = [];
  s.tables = [];
  s.players = s.players.filter((p) => !p.house);
  s.players.forEach((p) => { p.spectator = false; });
}
export const resumed = (s, now) => { resumeTables(s, now); if (s.stage === 'bracket') s.cup.at = now + 9000; };

function begin(s, now) { s.asks = {}; setStage(s, 'tables', now); log(s, 'start'); s.tables.forEach((t) => deal(s, t, now)); }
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
  if (!(s.cup?.round > 1)) for (const p of waitingRoom(s)) { const b = t.seats.find((x) => P(s, x)?.bot); if (!b) break; swap(s, t, b, p.id); s.players = s.players.filter((x) => x.id !== b || !x.house); say(t, 'sit', { pid: p.id }); }
  t.deal++;
  t.L = t.lv[t.dec];
  if (t.open) {
    t.hands = {};
    for (let i = 0; i < t.seats.length; i += 6) { const d = shuffle(Array.from({ length: 108 }, (_, c) => c)); t.seats.slice(i, i + 6).forEach((id, j) => { t.hands[id] = d.slice(j * SHARE, (j + 1) * SHARE); }); }
    const from = t.seats.filter((id) => !t.prevOrder || team(t, id) !== t.dec);
    Object.assign(t, { last: null, did: {}, order: [], ready: {}, res: null, trib: null, passes: 0, picks: {}, shows: null, lap: 0, turn: shuffle(from)[0] });
    say(t, 'deal', { d: t.deal, L: t.L });
    turnTo(s, t, now, 3000);
    return;
  }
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
  say(t, 'play', { pid, kd: x.k, c: t.last.cards, as: x.as, left: s.settings.counts || left <= 10 ? left : undefined });
  if (t.open) { toFloor(s, t, now); return null; }
  if (!left) {
    t.order.push(pid);
    say(t, 'out', { pid, p: t.order.length });
    if (t.order.length === 3 || (t.order.length === 2 && team(t, t.order[0]) === team(t, pid))) { endDeal(s, t, now); return null; }
  }
  next(t);
  turnTo(s, t, now, left ? 0 : 900);
  return null;
}
export const need = (t) => Math.ceil(t.seats.length / 4);
const outs = (t) => [0, 1].map((k) => t.order.filter((id) => team(t, id) === k).length);
function toFloor(s, t, now) {
  t.lap++;
  t.picks = {};
  t.shows = null;
  t.pickAt = Object.fromEntries(live(t).map((id) => [id, now + 1200 + Math.random() * 2200]));
  t.dead = live(t).filter((id) => id !== t.last.pid && !legal(t.L, t.hands[id], t.last).length);
  stage(t, 'open', now, s.settings.timer ? s.settings.timer * 1000 + 600 : 0);
}
const waits = (t) => t.seats.filter((id) => id !== t.last.pid && t.hands[id].length && !t.picks[id]);
function pick(t, pid, m) {
  if (!waits(t).includes(pid)) return 'not-now';
  const { cards } = m;
  if (!cards) { t.picks[pid] = { cards: [] }; return null; }
  if (!Array.isArray(cards) || !cards.length || cards.length > 10 || new Set(cards).size !== cards.length || !cards.every((c) => t.hands[pid].includes(c))) return 'bad';
  const opts = options(t.L, cards, t.last);
  if (!opts.length) return 'low';
  t.picks[pid] = { ...(opts.find((o) => o.k === m.k) || opts[0]), cards: sortCards(t.L, cards) };
  return null;
}
function toShow(s, t, now) {
  t.shows = Object.entries(t.picks).filter(([id, x]) => x.cards.length && t.hands[id]).map(([pid, x]) => ({ pid, ...x }));
  t.shows.sort((a, b) => (beats(a, b) ? -1 : beats(b, a) ? 1 : t.hands[b.pid].length - t.hands[a.pid].length));
  for (const x of t.shows) { t.hands[x.pid] = t.hands[x.pid].filter((c) => !x.cards.includes(c)); if (TIER(x)) t.bombs[x.pid] = (t.bombs[x.pid] || 0) + 1; }
  const top = t.shows[0] || t.last;
  say(t, 'show', { pid: top.pid, q: t.shows.length, kd: top.k, c: top.cards });
  const gone1 = [...t.shows, t.last].filter((x) => !t.hands[x.pid]?.length && !t.order.includes(x.pid));
  for (const x of gone1) t.order.push(x.pid);
  if (gone1.length) say(t, 'outs', { ids: gone1.map((x) => x.pid) });
  stage(t, 'show', now, 0);
  t.until = now + 2500 + Math.min(1500, t.shows.length * 90) + (gone1.length ? 900 : 0);
}
function afterShow(s, t, now) {
  const [a, b] = outs(t);
  const top = t.shows[0] || t.last;
  if (Math.max(a, b) >= need(t)) { endOpen(s, t, a === b ? team(t, top.pid) : a > b ? 0 : 1, now); return; }
  const k = team(t, top.pid);
  const pool = live(t).filter((id) => team(t, id) === k);
  t.turn = t.hands[top.pid].length ? top.pid : pool.sort((x, y) => t.hands[y].length - t.hands[x].length)[0];
  if (t.turn !== top.pid) say(t, 'wind', { pid: t.turn });
  Object.assign(t, { last: null, shows: null, picks: {}, did: {} });
  turnTo(s, t, now, 400);
}
function endOpen(s, t, w, now) {
  const o = outs(t);
  const gap = (o[w] - o[1 - w]) / need(t);
  close(s, t, w, gap >= 0.67 ? 3 : gap >= 0.34 ? 2 : 1, now, { order: t.order.slice(), outs: o, need: need(t), left: {} });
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
  close(s, t, w, [0, 3, 2, 1][place], now, { order: o, left: Object.fromEntries(live(t).map((id) => [id, sortCards(t.L, t.hands[id])])) });
}
function close(s, t, w, up, now, more) {
  const o = more.order;
  const from = t.lv.slice();
  const long = !dealsOf(s.settings, s.cup);
  let won = false;
  let fall = null;
  if (long && t.lv[t.dec] === TOP) {
    if (w === t.dec && up > 1) won = true;
    else if (++t.tries[t.dec] >= 3) { t.tries[t.dec] = 0; fall = t.dec; t.lv[fall] = s.settings.mode === 'easy' ? TOP - 1 : 0; }
  }
  if (fall !== w) t.lv[w] = Math.min(TOP, t.lv[w] + up);
  t.firsts[o[0]] = (t.firsts[o[0]] || 0) + 1;
  t.dec = w;
  t.prevOrder = o;
  t.won = won ? w : null;
  t.res = { ...more, w, up, from, to: t.lv.slice(), fall, won, tries: t.tries.slice() };
  t.seats.forEach((id, i) => { if (P(s, id)) P(s, id).score = t.lv[i % 2] + (won && i % 2 === w ? 1 : 0); });
  say(t, 'end', { w, up });
  stage(t, 'end', now, 26000);
}
function after(s, t, now) {
  const n = dealsOf(s.settings, s.cup);
  if (t.won == null && t.deal < (n || CAP)) { deal(s, t, now); return; }
  t.win = t.won ?? (t.lv[0] === t.lv[1] ? t.dec : t.lv[0] > t.lv[1] ? 0 : 1);
  stage(t, 'done', now);
  log(s, 'table', { t: t.id, ids: t.seats.filter((id) => team(t, id) === t.win).slice(0, 2) });
  if (s.tables.every((x) => x.stage === 'done')) settle(s, now);
}
const winners = (t) => t.seats.filter((id) => team(t, id) === t.win);
function settle(s, now) {
  for (const t of s.tables) for (const k of ['bombs', 'firsts']) for (const id of t.seats) if (t[k][id]) s.sum[k][id] = (s.sum[k][id] || 0) + t[k][id];
  if (s.cup) {
    const more = cupClose(s, now, s.tables.map((t) => ({ ids: t.seats, win: winners(t), pts: Object.fromEntries(t.seats.map((id, i) => [id, t.lv[i % 2] * 7])) })));
    if (more) { log(s, 'cup', { r: s.cup.round }); return; }
    cupScores(s);
  }
  finish(s, now);
}
function finish(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const best = (key) => { const a = Object.entries(s.sum[key]).map(([id, n]) => ({ id, n })).filter((x) => P(s, x.id)).sort((x, y) => y.n - x.n)[0]; return a?.n ? a : null; };
  s.tables.forEach((t) => winners(t).forEach((id) => { if (P(s, id)) P(s, id).wins++; }));
  s.result = { tables: s.tables.map((t) => ({ id: t.id, win: t.win, lv: t.lv, seats: t.seats, deals: t.deal, open: t.open })), fans: s.cup ? cupFans(s) : undefined, awards: { bomb: best('bombs'), first: best('firsts') } };
  log(s, 'over');
}

export function act(s, pid, m, now) {
  if (s.phase !== 'play') return 'not-now';
  if (m.a === 'back' && m.id && s.cup) return cupBack(s, pid, m.id);
  if (s.stage === 'bracket') return 'not-now';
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
  if (t.stage === 'open' && m.a === 'play') return Array.isArray(m.cards) ? pick(t, pid, m) : 'bad';
  if (t.stage === 'open' && m.a === 'pass') return pick(t, pid, {});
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
const sides = (t, pid) => { const f = live(t).filter((id) => team(t, id) !== team(t, pid)).map((id) => t.hands[id].length); return { mate: 27, foes: f.length ? f : [27] }; };
function auto(s, t, now) {
  const pid = t.turn;
  if (t.open) { if (play(s, t, pid, { cards: think(t.L, t.hands[pid], null, sides(t, pid)) }, now) !== null) play(s, t, pid, { cards: sortCards(t.L, t.hands[pid]).slice(-1) }, now); return; }
  const mt = mateOf(t, pid);
  const foes = t.seats.filter((id) => id !== pid && id !== mt).map((id) => t.hands[id].length).filter(Boolean);
  const cards = t.stuck ? null : think(t.L, t.hands[pid], t.last, { mate: t.hands[mt].length, mateOut: !t.hands[mt].length, foes: foes.length ? foes : [27], byMate: t.last?.pid === mt });
  if (cards && play(s, t, pid, { cards }, now) === null) return;
  if (t.last) pass(s, t, pid, now); else play(s, t, pid, { cards: sortCards(t.L, t.hands[pid]).slice(-1) }, now);
}
export function tick(s, now) {
  if (s.phase === 'play' && s.stage === 'bracket') {
    if (now < s.cup.at) return false;
    s.tables = cupOpen(s).map(([a, a2, b, b2], i) => fresh([a, b, a2, b2].map((id) => id || bot(s, P(s, a)).id), i + 1));
    s.tables.forEach((t) => t.seats.forEach((id) => { P(s, id).score = 0; }));
    begin(s, now);
    return true;
  }
  if (s.phase !== 'play' || s.stage !== 'tables') return false;
  let hit = false;
  for (const t of s.tables.slice()) {
    if (s.phase !== 'play') break;
    const late = t.deadline && now >= t.deadline;
    if (t.stage === 'play') {
      if ((P(s, t.turn).bot && now >= t.botAt) || late || away(s, t.turn, t.at, now, AWAY) || (s.settings.autopass && t.stuck && now >= t.botAt + 500)) { auto(s, t, now); hit = true; }
    } else if (t.stage === 'open') {
      for (const id of waits(t)) {
        const p = P(s, id);
        const dead = t.dead.includes(id);
        const due = now >= (t.pickAt[id] || 0);
        if (!(late || (due && (p.bot || (dead && s.settings.autopass))) || away(s, id, t.at, now, AWAY))) continue;
        const cards = dead ? null : think(t.L, t.hands[id], t.last, sides(t, id));
        if (!cards || pick(t, id, { cards }) !== null) pick(t, id, {});
        hit = true;
      }
      if (!waits(t).length) { toShow(s, t, now); hit = true; }
    } else if (t.stage === 'show') {
      if (now >= t.until) { afterShow(s, t, now); hit = true; }
    } else if (t.stage === 'pay') { if (late) { if (t.trib.anti) { t.turn = t.trib.lead; turnTo(s, t, now); } else stage(t, 'back', now, 25000); hit = true; } } else if (t.stage === 'back') {
      for (const x of t.trib.pays) if (x.back == null && (late || (P(s, x.to).bot && now - t.at > 1300) || away(s, x.to, t.at, now, AWAY / 2))) { giveBack(s, t, x, autoReturn(t, x), now); hit = true; }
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
  if (s.stage === 'bracket') { cupHurry(s, now); return null; }
  for (const t of s.tables) if (['play', 'back', 'open'].includes(t.stage) && (!t.deadline || t.deadline - now > 20000)) { t.dur = 20000; t.deadline = now + 20000; }
  return null;
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  v.cup = cupView(s, now);
  if (s.stage === 'bracket') { v.wait = []; return v; }
  if (s.phase === 'over') return { ...v, result: s.result, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  if (s.stage === 'seats') return { ...v, asks: s.asks, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats, open: t.open })) };
  v.tables = s.tables.map((t) => ({
    id: t.id, seats: t.seats, open: t.open, need: t.open && need(t), in: t.stage === 'open' ? Object.keys(t.picks) : undefined, shows: t.stage === 'show' ? t.shows : undefined, deal: t.deal, stage: t.stage, tid: t.tid, L: t.L, lv: t.stage === 'end' ? t.res.from : t.lv, dec: t.dec, tries: t.tries, turn: t.stage === 'play' ? t.turn : null,
    counts: Object.fromEntries(t.seats.map((id) => { const n = t.hands[id].length; return [id, s.settings.counts || n <= 10 ? n : null]; })),
    last: t.last, did: t.did, order: t.order, trib: ['pay', 'back', 'swap'].includes(t.stage) ? t.trib : undefined, log: (t.log || []).slice(-8),
    res: t.stage === 'end' || t.stage === 'done' ? t.res : undefined, ready: t.stage === 'end' ? Object.keys(t.ready) : undefined, win: t.stage === 'done' ? t.win : undefined, ...tableClock(t, now),
  }));
  v.wait = s.tables.flatMap((t) => (t.stage === 'play' ? [t.turn] : t.stage === 'open' ? waits(t) : t.stage === 'back' ? t.trib.pays.filter((x) => x.back == null).map((x) => x.to) : []));
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || s.stage !== 'tables') return {};
  const t = tableOf(s, pid);
  if (!t) return {};
  const x = t.stage === 'back' && t.trib.pays.find((y) => y.to === pid && y.back == null);
  if (t.stage === 'open') return { hand: t.hands[pid] || [], stuck: t.dead.includes(pid) || undefined, picked: t.picks[pid]?.cards };
  return { hand: t.hands[pid] || [], stuck: t.stage === 'play' && t.turn === pid && t.stuck ? true : undefined, give: x ? canReturn(t.L, t.hands[pid], x.c) : undefined };
}
