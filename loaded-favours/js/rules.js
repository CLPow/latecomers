import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, tableOf, waitingRoom, say, stage, houseBot, resumeTables, tableClock, gone } from '../../shared/tables.js';
import { FORMATS, formatOf, cupStart, cupClose, cupOpen, cupLeave, cupBack, cupFans, cupHurry, cupView, cupScores } from '../../shared/cup.js';
import { ROLES, ACTS, live, holds, canAct } from './roles.js';
import { pickAct, answer, worst, keep, owesNow, crowdAnswer } from './bots.js';

export { P, tableOf };
export const MAX_PLAYERS = MAX;
export const SIZE = 6;
export const PRESETS = ['house', 'quick'];
export const ROUNDS = [1, 3, 5];
export const TIMERS = [0, 15, 30, 60];
const AWAY = 8000;
const FLIP = 3400;
const REST = 1250;

export const newGame = (hostId) => newState(hostId, { preset: 'house', rounds: 3, marker: true, seating: 'boards', timer: 0 }, { tables: [], hush: {} });
export function sanitizeSettings(s, p) {
  if ('preset' in p) s.preset = oneOf(p.preset, PRESETS, s.preset);
  if ('rounds' in p) s.rounds = oneOf(p.rounds, ROUNDS, s.rounds);
  if ('seating' in p) s.seating = oneOf(p.seating, FORMATS, s.seating);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  if ('marker' in p) s.marker = !!p.marker;
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;
export const TAKES_BOTS = true;
export const addPlayer = add;
export const alive = (t) => t.seats.filter((id) => t.cards[id] && live(t.cards[id]).length);
const cur = (t) => t.seats[t.turn];

function rename(t, a, b) { const v = JSON.parse(JSON.stringify(t).replaceAll(`"${a}"`, `"${b}"`)); for (const k of Object.keys(t)) delete t[k]; Object.assign(t, v); }
export function removePlayer(s, id, now) {
  delete s.hush[id];
  if (s.phase === 'play' && s.stage === 'bracket') { cupLeave(s, id); drop(s, id); return; }
  const t = s.phase === 'play' && tableOf(s, id);
  const p = P(s, id);
  if (t && p) {
    if (s.cup || t.seats.some((x) => x !== id && !P(s, x)?.bot)) {
      const b = houseBot(s, p);
      rename(t, id, b.id);
      if (s.sum[id]) { s.sum[b.id] = s.sum[id]; delete s.sum[id]; }
      say(t, 'sub', { pid: b.id });
    } else {
      s.tables = s.tables.filter((x) => x !== t);
      s.players = s.players.filter((x) => !t.seats.includes(x.id) || !x.bot);
    }
  }
  drop(s, id);
  if (s.phase === 'play' && s.tables.every((x) => x.stage === 'done')) settle(s, now);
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
  s.sum = {};
  s.cup = null;
  s.format = formatOf(s, undefined, SIZE);
  const ids = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id)).concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  if (s.format === 'cup') cupStart(s);
  open(s, s.format === 'all' ? [ids] : split(ids, SIZE), now);
  return null;
}
function open(s, groups, now) {
  s.tables = groups.map((seats, i) => ({ id: i + 1, seats: shuffle(seats.slice()), crowd: s.format === 'all' || undefined, round: 0, said: {} }));
  setStage(s, 'tables', now);
  log(s, 'start', { n: s.tables.length });
  s.tables.forEach((t) => deal(s, t, now));
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.tables = [];
  s.cup = null;
  s.players.forEach((p) => { p.spectator = false; });
}
export const resumed = (s, now) => { resumeTables(s, now); for (const t of s.tables || []) if (t.until) t.until = now + 1500; if (s.stage === 'bracket') s.cup.at = now + 9000; };

function fillSeats(s, t) {
  if (s.cup && s.cup.round > 1) return;
  for (const p of waitingRoom(s)) {
    const b = t.seats.find((id) => P(s, id)?.bot);
    if (b) { p.score = P(s, b).score; rename(t, b, p.id); s.players = s.players.filter((x) => x.id !== b); } else if (t.crowd || t.seats.length < SIZE) { p.score = Math.min(...t.seats.map((id) => P(s, id).score)); t.seats.push(p.id); } else break;
    say(t, 'sit', { pid: p.id });
  }
}
function deal(s, t, now) {
  if (t.round) fillSeats(s, t);
  t.round++;
  const n = t.seats.length;
  const each = s.settings.preset === 'quick' ? 1 : 2;
  t.copies = Math.max(3, Math.ceil((n * each) / 5) + 1);
  t.deck = shuffle(ROLES.flatMap((r) => Array(t.copies).fill(r)));
  t.cards = Object.fromEntries(t.seats.map((id) => [id, Array.from({ length: each }, () => ({ r: t.deck.pop(), up: false }))]));
  t.coins = Object.fromEntries(t.seats.map((id) => [id, 2]));
  t.marker = Object.fromEntries(t.seats.map((id) => [id, s.settings.marker]));
  Object.assign(t, { iou: {}, said: {}, bets: {}, out: [], act: null, block: null, flip: null, lose: null, ready: {}, res: null, last: null, lap: 0, turn: Math.floor(Math.random() * n), open: t.crowd && n > SIZE ? true : undefined });
  if (n === 2) t.coins[cur(t)] = 1;
  say(t, 'deal', { d: t.round });
  if (t.open) toPick(s, t, now, 3000); else toTurn(s, t, now, 3000);
}
const clock = (s, extra = 0) => (s.settings.timer ? s.settings.timer * 1000 + extra : 0);
const think = (now, lead = 0) => now + lead + 750 + Math.random() * 1350;
function toTurn(s, t, now, lead = 0) {
  Object.assign(t, { act: null, block: null, flip: null, lose: null, swap: null, noCall: false });
  stage(t, 'turn', now, clock(s, lead));
  t.botAt = think(now, lead);
}
function nextTurn(s, t, now) {
  if (ended(s, t, now)) return;
  do { t.turn = (t.turn + 1) % t.seats.length; } while (!live(t.cards[cur(t)]).length);
  toTurn(s, t, now);
}
function rest(t, now, next, ms = REST) { t.next = next; stage(t, 'rest', now); t.until = now + ms; }

function doAct(s, t, pid, k, to, now) {
  const no = canAct(t, pid, k, to);
  if (no) return no;
  const A = ACTS[k];
  if (A.cost) t.coins[pid] -= A.cost;
  t.act = { pid, k, to: A.aim ? to : undefined };
  t.last = t.act;
  if (A.role) (t.said[pid] ||= []).push(A.role);
  say(t, 'act', { pid, a: k, to: t.act.to });
  if (!A.role && !A.stop) { rest(t, now, 'resolve', k === 'wages' ? 1100 : 1900); return null; }
  ask(s, t, 'react', alive(t).filter((id) => id !== pid && (A.role || A.stop)), now);
  return null;
}
function ask(s, t, name, ids, now) {
  t.ask = ids;
  t.ans = {};
  stage(t, name, now, clock(s));
  t.botAts = Object.fromEntries(ids.map((id) => [id, think(now, 350)]));
  const owner = name === 'block' ? t.act.pid : t.act.to;
  for (const id of ids) if (s.hush[id] && id !== owner && !P(s, id).bot) t.ans[id] = 'pass';
  if (ids.every((id) => t.ans[id])) t.until = now + 900; else t.until = 0;
}
export function options(t, pid) {
  if ((t.stage !== 'react' && t.stage !== 'block') || !t.ask?.includes(pid) || t.ans[pid]) return null;
  const A = ACTS[t.act.k];
  if (t.stage === 'block') return { call: true };
  return { call: !!A.role && !t.noCall, block: A.stop && (!A.aim || t.act.to === pid) ? A.stop : null, iou: (t.iou[pid] || []).includes(t.act.pid) };
}
function react(s, t, pid, a, now) {
  const o = options(t, pid);
  if (!o) return 'not-now';
  if (a === 'pass') { t.ans[pid] = 'pass'; if (t.ask.every((id) => t.ans[id])) settleAsk(s, t, now); return null; }
  if (!o[a]) return 'bad';
  if (a === 'iou') {
    t.iou[pid].splice(t.iou[pid].indexOf(t.act.pid), 1);
    say(t, 'iou', { pid, of: t.act.pid });
    t.said[t.act.pid]?.pop();
    rest(t, now, 'turn', 2400);
  } else if (a === 'block') {
    t.block = { pid, role: o.block };
    (t.said[pid] ||= []).push(o.block);
    say(t, 'block', { pid, r: o.block });
    ask(s, t, 'block', alive(t).filter((id) => id !== pid), now);
  } else call(t, pid, now);
  return null;
}
function settleAsk(s, t, now) {
  t.ask = null;
  if (t.stage === 'block') { say(t, 'stopped', { pid: t.block.pid }); rest(t, now, 'turn'); } else resolve(s, t, now);
}
function call(t, by, now) {
  const b = t.stage === 'block' ? t.block : { pid: t.act.pid, role: ACTS[t.act.k].role };
  const cs = t.cards[b.pid];
  const ok = holds(cs, b.role);
  t.ask = null;
  t.flip = { by, of: b.pid, role: b.role, ok, on: t.stage, i: ok ? cs.findIndex((c) => !c.up && c.r === b.role) : -1 };
  const st = (t.stats ||= {});
  (st[by] ||= [0, 0, 0])[0] += ok ? 0 : 1;
  (st[b.pid] ||= [0, 0, 0])[2] += ok ? 1 : 0;
  say(t, 'call', { pid: by, of: b.pid, r: b.role, ok });
  stage(t, 'flip', now);
  t.until = now + FLIP;
}
function reshuffle(t, pid, i) {
  t.deck.push(t.cards[pid][i].r);
  shuffle(t.deck);
  t.cards[pid][i].r = t.deck.pop();
}
function afterFlip(s, t, now) {
  const f = t.flip;
  if (f.ok) reshuffle(t, f.of, f.i);
  else if (f.on === 'react' && ACTS[t.act.k].cost) t.coins[f.of] += ACTS[t.act.k].cost;
  const next = f.on === 'react' ? (f.ok ? 'late' : 'turn') : f.ok ? 'turn' : 'resolve';
  toLose(s, t, f.ok ? f.by : f.of, f.ok ? f.of : f.by, next, now);
}
function toLose(s, t, pid, by, next, now) {
  const n = live(t.cards[pid]).length;
  const owe = !!by && t.marker[pid];
  t.lose = { pid, by, owe };
  t.next = next;
  if (n === 1 && !owe) { lose(s, t, t.cards[pid].findIndex((c) => !c.up), now); return; }
  stage(t, 'lose', now, clock(s));
  t.botAt = think(now, 200);
}
function flipUp(t, pid, i) {
  t.cards[pid][i].up = true;
  const dead = !live(t.cards[pid]).length;
  say(t, 'lose', { pid, r: t.cards[pid][i].r, dead: dead || undefined });
  if (dead) { t.out.push(pid); t.coins[pid] = 0; for (const h of Object.keys(t.iou)) t.iou[h] = h === pid ? [] : t.iou[h].filter((x) => x !== pid); }
}
function lose(s, t, i, now) {
  const { pid } = t.lose;
  const c = t.cards[pid][i];
  if (!c || c.up) return 'bad';
  flipUp(t, pid, i);
  const next = t.next;
  t.lose = null;
  rest(t, now, next, live(t.cards[pid]).length ? 1700 : 2500);
  return null;
}
function owe(t, now) {
  const { pid, by } = t.lose;
  t.marker[pid] = false;
  (t.iou[by] ||= []).push(pid);
  say(t, 'owe', { pid, to: by });
  const next = t.next;
  t.lose = null;
  rest(t, now, next, 2000);
}
function late(s, t, now) {
  const a = t.act;
  const A = ACTS[a.k];
  const by = t.flip.by;
  t.flip = null;
  if (A.aim && A.stop && by !== a.to && live(t.cards[a.to]).length && t.ans[a.to] !== 'pass') { t.noCall = true; ask(s, t, 'react', [a.to], now); return; }
  resolve(s, t, now);
}
const richest = (t, pid) => alive(t).filter((id) => id !== pid && t.coins[id] > 0).sort((a, b) => t.coins[b] - t.coins[a]).slice(0, 2);
function pay(t, pid, k, to) {
  if (ACTS[k].gain) { t.coins[pid] += ACTS[k].gain; return { pid, c: ACTS[k].gain }; }
  const from = k === 'singer' ? [to] : richest(t, pid);
  let n = 0;
  for (const id of from) { const x = Math.min(k === 'singer' ? 2 : 1, t.coins[id]); t.coins[id] -= x; n += x; }
  t.coins[pid] += n;
  return { pid, c: n, from };
}
function resolve(s, t, now) {
  const { pid, k, to } = t.act;
  t.block = null;
  t.flip = null;
  if (ACTS[k].gain || k === 'singer' || k === 'doorman') { say(t, 'pay', pay(t, pid, k, to)); rest(t, now, 'turn'); return; }
  if (k === 'dealer') { toSwap(s, t, pid, now); return; }
  if (!live(t.cards[to]).length) { rest(t, now, 'turn', 400); return; }
  say(t, 'hit', { pid, to, a: k });
  toLose(s, t, to, null, 'turn', now);
}
function toSwap(s, t, pid, now) {
  t.swap = [...live(t.cards[pid]).map((c) => c.r), t.deck.pop(), t.deck.pop()].filter(Boolean);
  stage(t, 'swap', now, clock(s));
  t.botAt = think(now, 300);
}
function keepCards(t, pid, list, idx) {
  const mine = t.cards[pid];
  const n = live(mine).length;
  if (!Array.isArray(idx) || idx.length !== n || new Set(idx).size !== n || !idx.every((i) => Number.isInteger(i) && i >= 0 && i < list.length)) return 'bad';
  const kept = idx.map((i) => list[i]);
  list.forEach((r, i) => { if (!idx.includes(i)) t.deck.push(r); });
  shuffle(t.deck);
  mine.forEach((c) => { if (!c.up) c.r = kept.shift(); });
  return null;
}
function doSwap(t, pid, idx, now) {
  const no = keepCards(t, pid, t.swap, idx);
  if (no) return no;
  t.swap = null;
  say(t, 'swap', { pid });
  rest(t, now, 'turn', 1100);
  return null;
}

function toPick(s, t, now, lead = 0) {
  const on = alive(t);
  t.lap++;
  Object.assign(t, { picks: {}, ans: {}, blocks: {}, counter: {}, need: {}, show: null, act: null });
  if (on.length <= SIZE) {
    t.open = undefined;
    t.turn = t.seats.indexOf(on[Math.floor(Math.random() * on.length)]);
    say(t, 'final', { q: on.length });
    toTurn(s, t, now, 3200);
    return;
  }
  stage(t, 'pick', now, clock(s, lead));
  t.botAts = Object.fromEntries(on.map((id) => [id, think(now, lead)]));
}
function pickOne(t, pid, k, to) {
  if (!alive(t).includes(pid) || t.picks[pid]) return 'not-now';
  const no = canAct(t, pid, k, to);
  if (no) return no;
  t.picks[pid] = { k, to: ACTS[k].aim ? to : undefined };
  return null;
}
function toCalls(s, t, now) {
  for (const [id, a] of Object.entries(t.picks)) { if (ACTS[a.k].cost) t.coins[id] -= ACTS[a.k].cost; if (ACTS[a.k].role) (t.said[id] ||= []).push(ACTS[a.k].role); }
  say(t, 'shown', { q: Object.keys(t.picks).length });
  stage(t, 'calls', now, clock(s, 2000));
  t.botAts = Object.fromEntries(alive(t).map((id) => [id, think(now, 2200)]));
}
export function crowdBlocks(t, pid) { return [...new Set(Object.entries(t.picks || {}).filter(([id, a]) => a.to === pid && id !== pid).map(([, a]) => ACTS[a.k].stop).filter(Boolean))]; }
function answerOne(t, pid, m) {
  if (!alive(t).includes(pid) || t.ans[pid]) return 'not-now';
  if (m.a === 'call') { const a = Object.hasOwn(t.picks, m.of) && t.picks[m.of]; if (!a || m.of === pid || !ACTS[a.k].role) return 'bad'; t.ans[pid] = { call: m.of }; } else if (m.a === 'block') { if (!crowdBlocks(t, pid).includes(m.role)) return 'bad'; t.ans[pid] = { block: m.role }; t.blocks[pid] = m.role; } else t.ans[pid] = {};
  return null;
}
const stoppedBy = (t, a) => (a.to && ACTS[a.k].stop && t.blocks[a.to] === ACTS[a.k].stop ? a.to : null);
function toCounter(s, t, now) {
  const who = Object.entries(t.picks).filter(([, a]) => stoppedBy(t, a)).map(([id]) => id);
  if (!who.length) { showdown(s, t, now); return; }
  t.counters = who;
  stage(t, 'counter', now, clock(s, 500));
  t.botAts = Object.fromEntries(who.map((id) => [id, think(now, 500)]));
}
function showdown(s, t, now) {
  const rows = [];
  const hurt = {};
  const swap = new Set();
  const dead = new Set();
  const wound = (id, why) => { if (live(t.cards[id]).length && !hurt[id]) hurt[id] = why; };
  const calls = {};
  for (const [by, a] of Object.entries(t.ans)) if (a.call) (calls[a.call] ||= []).push(by);
  for (const [of, by] of Object.entries(calls)) {
    const role = ACTS[t.picks[of].k].role;
    const ok = holds(t.cards[of], role);
    rows.push({ of, by, role, ok });
    if (ok) { by.forEach((id) => wound(id, 'call')); swap.add([of, role]); } else { wound(of, 'lie'); dead.add(of); if (ACTS[t.picks[of].k].cost) t.coins[of] += ACTS[t.picks[of].k].cost; }
    const st = (t.stats ||= {});
    by.forEach((id) => { (st[id] ||= [0, 0, 0])[0] += ok ? 0 : 1; });
    (st[of] ||= [0, 0, 0])[2] += ok ? 1 : 0;
  }
  const broken = new Set();
  const tested = new Set();
  for (const id of t.counters || []) {
    const b = stoppedBy(t, t.picks[id]);
    if (!t.counter[id] || !b || dead.has(id)) continue;
    const role = t.blocks[b];
    const ok = holds(t.cards[b], role);
    if (ok) wound(id, 'call'); else { wound(b, 'lie'); broken.add(b); }
    if (tested.has(b)) rows.find((x) => x.of === b && x.block).by.push(id); else rows.push({ of: b, by: [id], role, ok, block: true });
    tested.add(b);
    if (ok) swap.add([b, role]);
  }
  for (const [id, role] of swap) { const i = t.cards[id].findIndex((c) => !c.up && c.r === role); if (i >= 0) reshuffle(t, id, i); }
  const gains = {};
  const deals = [];
  for (const [id, a] of Object.entries(t.picks)) {
    if (dead.has(id)) continue;
    const b = stoppedBy(t, a);
    if (b && !broken.has(b)) { rows.push({ of: b, stop: id, role: t.blocks[b] }); continue; }
    if (a.k === 'dealer') deals.push(id); else if (a.k === 'fixer' || a.k === 'favour') { wound(a.to, 'hit'); rows.push({ hit: a.to, from: id, k: a.k }); } else gains[id] = pay(t, id, a.k, a.to).c;
  }
  t.counters = null;
  t.show = { rows: rows.slice(0, 40), gains, hurt };
  t.need = {};
  for (const id of Object.keys(hurt)) if (live(t.cards[id]).length === 1) flipUp(t, id, t.cards[id].findIndex((c) => !c.up)); else t.need[id] = { lose: true };
  for (const id of deals) if (live(t.cards[id]).length && !t.need[id]) t.need[id] = { swap: [...live(t.cards[id]).map((c) => c.r), t.deck.pop(), t.deck.pop()].filter(Boolean) };
  say(t, 'showdown', { q: Object.keys(hurt).length, dead: Object.keys(hurt).filter((id) => !live(t.cards[id]).length).length });
  stage(t, 'show', now, 0);
  t.until = now + 3600 + Math.min(3400, rows.length * 420);
  t.botAts = Object.fromEntries(Object.keys(t.need).map((id) => [id, think(now, 600)]));
}
function settleNeed(t, pid, m) {
  const q = t.need[pid];
  if (!q) return 'not-now';
  if (q.lose) { const c = t.cards[pid][m.i]; if (m.a !== 'lose' || !c || c.up) return 'bad'; flipUp(t, pid, m.i); } else { if (m.a !== 'keep') return 'bad'; const no = keepCards(t, pid, q.swap, m.idx); if (no) return no; }
  delete t.need[pid];
  return null;
}

function ended(s, t, now) {
  const on = alive(t);
  if (on.length > 1) return false;
  const w = on[0] || t.out.at(-1);
  const second = t.out.filter((id) => id !== w).at(-1);
  const pts = { [w]: 3 };
  if (second && t.seats.length > 2) pts[second] = 1;
  const fans = Object.entries(t.bets).filter(([, v]) => v === w).map(([id]) => id);
  fans.forEach((id) => { pts[id] = (pts[id] || 0) + 1; });
  for (const [id, n] of Object.entries(pts)) if (P(s, id)) P(s, id).score += n;
  t.res = { pid: w, second, pts, fans, cards: t.cards[w].map((c) => c.r) };
  t.act = null;
  say(t, 'win', { pid: w });
  const q = (s.sum[w] ||= [0, 0, 0]);
  q[1] += 1;
  stage(t, 'end', now, 26000);
  return true;
}
function after(s, t, now) {
  if (t.round < s.settings.rounds) { deal(s, t, now); return; }
  stage(t, 'done', now);
  log(s, 'table', { t: t.id });
  if (s.tables.every((x) => x.stage === 'done')) settle(s, now);
}
function settle(s, now) {
  for (const t of s.tables) for (const [id, a] of Object.entries(t.stats || {})) { const q = (s.sum[id] ||= [0, 0, 0]); q[0] += a[0]; q[2] += a[2]; }
  if (s.cup) {
    const more = cupClose(s, now, s.tables.map((t) => { const l = t.seats.slice().sort((a, b) => P(s, b).score - P(s, a).score || (b === t.res?.pid) - (a === t.res?.pid)); return { ids: t.seats, win: [l[0]], pts: Object.fromEntries(l.map((id) => [id, P(s, id).score * 5])) }; }), SIZE);
    if (more) { log(s, 'cup', { r: s.cup.round }); return; }
    cupScores(s);
  }
  s.phase = 'over';
  setStage(s, 'over', now);
  const list = seated(s);
  const top = Math.max(...list.map((p) => p.score));
  list.filter((p) => p.score === top).forEach((p) => { p.wins++; });
  const all = Object.entries(s.sum).filter(([id]) => P(s, id));
  const best = (i, min) => { const x = all.slice().sort((a, b) => b[1][i] - a[1][i])[0]; return x && x[1][i] >= min ? { id: x[0], n: x[1][i] } : null; };
  s.result = { awards: { nose: best(0, 1), true: best(2, 2) }, fans: s.cup ? cupFans(s) : undefined };
  log(s, 'over');
}

export function act(s, pid, m, now) {
  if (m.a === 'back' && s.cup) return cupBack(s, pid, m.id);
  if (m.a === 'hush') { s.hush[pid] = !!m.on; return null; }
  if (s.stage === 'bracket') return 'not-now';
  const t = tableOf(s, pid);
  if (!t) return 'not-now';
  if (m.a === 'ready') { if (t.stage !== 'end') return 'not-now'; t.ready[pid] = true; return null; }
  if (m.a === 'bet') { if (live(t.cards[pid]).length || t.bets[pid] || !alive(t).includes(m.id) || alive(t).length < 2 || ['end', 'done'].includes(t.stage)) return 'not-now'; t.bets[pid] = m.id; say(t, 'bet', { pid }); return null; }
  if (m.tid !== t.tid && !['pick', 'calls', 'counter', 'show'].includes(t.stage)) return 'stale';
  if (t.stage === 'turn') return m.a === 'do' ? (cur(t) === pid ? doAct(s, t, pid, m.k, m.to, now) : 'not-turn') : 'not-now';
  if (t.stage === 'react' || t.stage === 'block') return ['pass', 'call', 'block', 'iou'].includes(m.a) ? react(s, t, pid, m.a, now) : 'not-now';
  if (t.stage === 'lose') { if (t.lose.pid !== pid) return 'not-now'; if (m.a === 'owe') { if (!t.lose.owe) return 'bad'; owe(t, now); return null; } return m.a === 'lose' ? lose(s, t, m.i, now) : 'bad'; }
  if (t.stage === 'swap') return m.a === 'keep' && cur(t) === pid ? doSwap(t, pid, m.idx, now) : 'not-now';
  if (t.stage === 'pick') return m.a === 'do' ? pickOne(t, pid, m.k, m.to) : 'not-now';
  if (t.stage === 'calls') return ['pass', 'call', 'block'].includes(m.a) ? answerOne(t, pid, m) : 'not-now';
  if (t.stage === 'counter') { if (!t.counters.includes(pid) || pid in t.counter || !['call', 'pass'].includes(m.a)) return 'not-now'; t.counter[pid] = m.a === 'call'; return null; }
  if (t.stage === 'show') return settleNeed(t, pid, m);
  return 'not-now';
}
const loseAuto = (t, pid) => worst(t, pid);
function autoNeed(t, id) { const q = t.need[id]; return settleNeed(t, id, q.lose ? { a: 'lose', i: loseAuto(t, id) } : { a: 'keep', idx: keep(q.swap, live(t.cards[id]).length) }); }
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'bracket') {
    if (now < s.cup.at) return false;
    const g = cupOpen(s);
    g.flat().forEach((id) => { P(s, id).score = 0; });
    open(s, g, now);
    return true;
  }
  let hit = false;
  for (const t of s.tables.slice()) { if (s.phase !== 'play') break; if (step(s, t, now)) hit = true; }
  return hit;
}
function step(s, t, now) {
  const late0 = t.deadline && now >= t.deadline;
  const due = (id, at) => (P(s, id)?.bot && now >= at) || late0 || (gone(s, id) && now - t.at > AWAY);
  const bot = (id) => P(s, id)?.bot || gone(s, id);
  switch (t.stage) {
    case 'turn': {
      const id = cur(t);
      if (!due(id, t.botAt)) return false;
      const a = bot(id) ? pickAct(t, id) : t.coins[id] >= 10 ? pickAct(t, id) : { k: 'wages' };
      if (doAct(s, t, id, a.k, a.to, now)) doAct(s, t, id, 'wages', null, now);
      return true;
    }
    case 'react': case 'block': {
      if (t.until && now >= t.until) { settleAsk(s, t, now); return true; }
      for (const id of t.ask) {
        if (t.ans[id] || !due(id, t.botAts[id])) continue;
        react(s, t, id, P(s, id)?.bot ? answer(t, id) : 'pass', now);
        return true;
      }
      return false;
    }
    case 'flip': if (now < t.until) return false; afterFlip(s, t, now); return true;
    case 'lose': {
      const { pid } = t.lose;
      if (!due(pid, t.botAt)) return false;
      if (t.lose.owe && (!P(s, pid)?.bot || owesNow(t, pid))) owe(t, now); else lose(s, t, loseAuto(t, pid), now);
      return true;
    }
    case 'swap': if (!due(cur(t), t.botAt)) return false; doSwap(t, cur(t), keep(t.swap, live(t.cards[cur(t)]).length), now); return true;
    case 'rest': {
      if (now < t.until) return false;
      if (t.next === 'turn') nextTurn(s, t, now);
      else if (ended(s, t, now)) return true;
      else if (t.next === 'late') late(s, t, now); else resolve(s, t, now);
      return true;
    }
    case 'pick': {
      let hit = false;
      for (const id of alive(t)) if (!t.picks[id] && due(id, t.botAts[id])) { const a = bot(id) || t.coins[id] >= 10 ? pickAct(t, id) : { k: 'wages' }; if (pickOne(t, id, a.k, a.to)) pickOne(t, id, 'wages'); hit = true; }
      if (alive(t).every((id) => t.picks[id])) { toCalls(s, t, now); hit = true; }
      return hit;
    }
    case 'calls': {
      let hit = false;
      for (const id of alive(t)) if (!t.ans[id] && due(id, t.botAts[id])) { if (answerOne(t, id, P(s, id)?.bot ? crowdAnswer(t, id) : { a: 'pass' })) t.ans[id] = {}; hit = true; }
      if (alive(t).every((id) => t.ans[id])) { toCounter(s, t, now); hit = true; }
      return hit;
    }
    case 'counter': {
      let hit = false;
      for (const id of t.counters) if (!(id in t.counter) && due(id, t.botAts[id])) { t.counter[id] = !!P(s, id)?.bot && Math.random() < 0.25; hit = true; }
      if (t.counters.every((id) => id in t.counter)) { showdown(s, t, now); hit = true; }
      return hit;
    }
    case 'show': {
      let hit = false;
      for (const id of Object.keys(t.need)) if (due(id, t.botAts[id])) { autoNeed(t, id); hit = true; }
      if (now >= t.until && !Object.keys(t.need).length) { if (!ended(s, t, now)) toPick(s, t, now); hit = true; }
      return hit;
    }
    case 'end': {
      const ppl = t.seats.filter((id) => !gone(s, id) && !P(s, id).bot);
      if (!late0 && !(now - t.at > 4600 && ppl.every((id) => t.ready[id]))) return false;
      after(s, t, now);
      return true;
    }
    default: return false;
  }
}
const WAITS = ['turn', 'react', 'block', 'lose', 'swap', 'pick', 'calls', 'counter', 'show'];
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'bracket') { cupHurry(s, now); return null; }
  for (const t of s.tables) if (WAITS.includes(t.stage) && (!t.deadline || t.deadline - now > 15000)) { t.dur = 15000; t.deadline = now + 15000; }
  return null;
}
function waiting(t) {
  if (t.stage === 'turn' || t.stage === 'swap') return [cur(t)];
  if (t.stage === 'react' || t.stage === 'block') return t.ask.filter((id) => !t.ans[id]);
  if (t.stage === 'lose') return [t.lose.pid];
  if (t.stage === 'pick') return alive(t).filter((id) => !t.picks[id]);
  if (t.stage === 'calls') return alive(t).filter((id) => !t.ans[id]);
  if (t.stage === 'counter') return t.counters.filter((id) => !(id in t.counter));
  return t.stage === 'show' ? Object.keys(t.need) : [];
}
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  v.cup = cupView(s, now);
  if (s.phase === 'over') return { ...v, result: s.result, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  if (s.stage === 'bracket') { v.wait = []; return v; }
  v.tables = s.tables.map((t) => ({
    id: t.id, seats: t.seats, open: t.open, crowd: t.crowd, round: t.round, lap: t.lap, stage: t.stage, tid: t.tid, copies: t.copies, coins: t.coins,
    cards: Object.fromEntries(t.seats.map((id) => [id, t.cards[id].map((c) => (c.up ? c.r : 0))])), marker: s.settings.marker && !t.open ? t.marker : undefined, iou: t.iou,
    turn: ['pick', 'calls', 'counter', 'show', 'end', 'done'].includes(t.stage) ? null : cur(t), act: t.act, block: t.block, flip: t.flip && { by: t.flip.by, of: t.flip.of, role: t.flip.role, ok: t.flip.ok }, lose: t.lose, noCall: t.noCall || undefined,
    wait: waiting(t), picks: ['calls', 'counter', 'show'].includes(t.stage) ? t.picks : undefined, blocks: ['counter', 'show'].includes(t.stage) ? t.blocks : undefined, show: t.stage === 'show' ? t.show : undefined,
    bets: Object.keys(t.bets), out: t.out, log: (t.log || []).slice(-8), res: ['end', 'done'].includes(t.stage) ? t.res : undefined, ready: t.stage === 'end' ? Object.keys(t.ready) : undefined, ...tableClock(t, now),
  }));
  v.wait = v.tables.flatMap((t) => t.wait);
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  const t = tableOf(s, pid);
  if (!t) return { hush: !!s.hush[pid] };
  const swap = t.stage === 'swap' && cur(t) === pid ? t.swap : t.stage === 'show' ? t.need[pid]?.swap : undefined;
  return { cards: t.cards[pid].map((c) => ({ ...c })), hush: !!s.hush[pid], swap, opt: options(t, pid) || undefined, bet: t.bets[pid], picked: t.stage === 'pick' ? t.picks[pid] : undefined, blocks: t.stage === 'calls' ? crowdBlocks(t, pid) : undefined, mustLose: t.stage === 'show' && t.need[pid]?.lose ? true : undefined };
}
