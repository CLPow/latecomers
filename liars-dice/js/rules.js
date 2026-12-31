import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, say, stage, houseBot, tableOf, resumeTables, tableClock, away } from '../../shared/tables.js';
import { FORMATS, formatOf, cupStart, cupClose, cupOpen, cupLeave, cupBack, cupFans, cupHurry, cupView, cupScores } from '../../shared/cup.js';
import { open, close, lobby, rnd, best } from '../../shared/round.js';

export { P };
export const MAX_PLAYERS = MAX;
export const TAKES_BOTS = true;
export const SIZE = 6;
export const ROUNDS = 10;
export const SEATING = FORMATS;
export const ONES = ['wild', 'zhai', 'off'];
export const DICE = [3, 5];
export const TIMERS = [0, 20, 40];
export const LIFT = 900;
export const beat = (n) => Math.min(300, 3000 / Math.max(1, n));
const AWAY = 7000;

export const newGame = (hostId) => newState(hostId, { seating: 'boards', ones: 'wild', dice: 5, timer: 0 }, { tables: [], stats: {}, botAt: {} });
export function sanitizeSettings(st, p) {
  if ('seating' in p) st.seating = oneOf(p.seating, SEATING, st.seating);
  if ('ones' in p) st.ones = oneOf(p.ones, ONES, st.ones);
  if ('dice' in p) st.dice = oneOf(p.dice, DICE, st.dice);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;
export const alive = (t) => t.seats.filter((id) => t.left[id] > 0);
export const totalOf = (t) => t.seats.reduce((n, id) => n + (t.left[id] || 0), 0);
const stat = (s, id) => (s.stats[id] ||= { right: 0, wrong: 0, bluff: 0 });
const humans = (s, ids) => ids.filter((id) => P(s, id) && !P(s, id).bot);

export const hits = (dice, f, z, ones) => dice.filter((d) => d === f || (d === 1 && !z && ones !== 'off')).length;
const rank = (f, z) => (f === 1 && z ? 7 : f);
export const opening = (total) => Math.max(1, Math.round(total / 5));
export function room(total, z, ones) {
  const p = z || ones === 'off' ? 1 / 6 : 1 / 3;
  const lo = Math.max(1, Math.ceil(total * p));
  return [lo, Math.min(total, Math.max(lo + 1, Math.ceil(total * p + 2.2 * Math.sqrt(total * p * (1 - p)))))];
}
export const strict = (f, z, ones) => ones === 'zhai' && (z || f === 1);
export function range({ total, bid, all, ones }, f, wantZ) {
  if (!Number.isInteger(f) || f < 1 || f > 6 || (f === 1 && ones === 'wild')) return null;
  const z = strict(f, wantZ, ones);
  if (all) return room(total, z, ones);
  const lo = !bid ? opening(total) : !!bid.z === z ? bid.q + (rank(f, z) > rank(bid.f, z) ? 0 : 1) : z ? bid.q : bid.q + 2;
  return lo > total ? null : [lo, total];
}
const ctx = (s, t) => ({ total: totalOf(t), bid: t.bid, all: t.all, ones: s.settings.ones });

export const addPlayer = (s, p, opt) => add(s, p, opt);
export function removePlayer(s, id, now) {
  const p = P(s, id);
  if (s.phase !== 'play' || !p) { drop(s, id); return; }
  if (s.stage === 'bracket') { cupLeave(s, id); drop(s, id); return; }
  const t = tableOf(s, id);
  if (t && !s.cup && s.tables.length > 1 && !humans(s, t.seats).some((x) => x !== id)) {
    s.tables = s.tables.filter((x) => x !== t);
    s.players = s.players.filter((x) => !(x.bot && t.seats.includes(x.id)));
  } else if (t) {
    const b = houseBot(s, p);
    Object.assign(t, JSON.parse(JSON.stringify(t).replaceAll(`"${id}"`, `"${b.id}"`)));
    s.botAt[b.id] = now + 1500;
    say(t, 'sub', { pid: b.id });
  }
  drop(s, id);
  if (s.tables.length && s.tables.every((x) => x.stage === 'done')) s.endAt ||= now + 1500;
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.stats = {};
  s.endAt = 0;
  s.cup = null;
  s.format = formatOf(s, seated(s).length, SIZE);
  if (s.format === 'cup') cupStart(s);
  const by = (bot) => shuffle(seated(s).filter((p) => !!p.bot === bot).map((p) => p.id));
  const ids = [...by(false), ...by(true)];
  deal(s, s.format === 'all' ? [shuffle(ids)] : split(ids, SIZE).map((g) => shuffle(g)), now);
  return null;
}
function deal(s, groups, now) {
  s.tables = groups.map((seats, i) => ({ id: i + 1, all: s.format === 'all' || undefined, seats, left: Object.fromEntries(seats.map((id) => [id, s.settings.dice])), dice: {}, bid: null, bids: [], out: [], no: 0, pid: seats[Math.floor(Math.random() * seats.length)], picks: {}, show: null }));
  setStage(s, 'tables', now);
  log(s, 'start');
  s.tables.forEach((t) => { if (t.seats.length < 2) endTable(s, t, now); else round(s, t, now); });
}
export function backToLobby(s) { lobby(s); s.tables = []; s.cup = null; s.endAt = 0; }

const box = new Uint8Array(1);
function d6() { do crypto.getRandomValues(box); while (box[0] >= 252); return (box[0] % 6) + 1; }
const limit = (s) => (s.settings.timer ? s.settings.timer * 1000 : 0);
function round(s, t, now) {
  t.no++;
  t.bid = null;
  t.bids = [];
  t.picks = {};
  t.show = null;
  t.dice = Object.fromEntries(alive(t).map((id) => [id, Array.from({ length: t.left[id] }, d6)]));
  t.seats.forEach((id) => { const p = P(s, id); if (p) p.score = t.left[id]; });
  say(t, 'roll', { q: t.no });
  turn(s, t, t.pid, now, t.no === 1 ? 2400 : 1200);
}
function turn(s, t, pid, now, lead = 0) {
  t.pid = pid;
  stage(t, 'claim', now, limit(s) ? limit(s) + lead : 0);
  s.botAt[pid] = now + lead + rnd(900, 2100);
}
const after = (t, pid) => { const i = t.seats.indexOf(pid); for (let k = 1; k <= t.seats.length; k++) { const id = t.seats[(i + k) % t.seats.length]; if (t.left[id] > 0) return id; } return pid; };

function claim(s, t, pid, q, f, wantZ, now) {
  const r = range(ctx(s, t), f, wantZ);
  if (!r || !Number.isInteger(q) || q < r[0] || q > r[1]) return 'low';
  const z = strict(f, wantZ, s.settings.ones);
  const was = t.bids[t.bids.length - 1];
  if (was && !was.ok) stat(s, was.pid).bluff++;
  const n = Object.values(t.dice).reduce((a, d) => a + hits(d, f, z, s.settings.ones), 0);
  t.bid = { q, f, z: z || undefined, pid };
  t.bids.push({ ...t.bid, ok: n >= q });
  say(t, 'claim', { pid, q, f, z: z || undefined });
  if (!t.all) { turn(s, t, after(t, pid), now); return null; }
  stage(t, 'pick', now, limit(s));
  for (const id of alive(t)) if (id !== pid) s.botAt[id] = now + rnd(1500, 5200);
  return null;
}
function lift(s, t, by, now) {
  const { q, f, z, pid } = t.bid;
  const at = Object.fromEntries(Object.entries(t.dice).map(([id, d]) => [id, hits(d, f, z, s.settings.ones)]));
  const count = Object.values(at).reduce((a, b) => a + b, 0);
  const ok = count >= q;
  const lose = [];
  let back = null;
  if (t.all) {
    const votes = Object.entries(t.picks);
    votes.forEach(([id, v]) => { if ((v === 1) !== ok) { lose.push(id); stat(s, id).wrong++; } else stat(s, id).right++; });
    if (!ok) { if (votes.filter(([, v]) => v === 1).length * 2 >= votes.length) { back = pid; stat(s, pid).bluff++; } else lose.push(pid); }
  } else {
    lose.push(ok ? by : pid);
    stat(s, by)[ok ? 'wrong' : 'right']++;
  }
  t.show = { by, count, ok, lose, back, at };
  say(t, 'lift', { by, pid, q, f, z, c: count, ok });
  stage(t, 'lift', now, 0);
  t.until = now + LIFT + count * beat(count) + (t.all ? 4200 : 2700);
}
function next(s, t, now) {
  const { lose, back } = t.show;
  lose.forEach((id) => { t.left[id]--; if (!t.left[id]) { t.out.push(id); say(t, 'out', { pid: id }); } });
  if (back) t.left[back] = Math.min(s.settings.dice, t.left[back] + 1);
  log(s, 'round', { t: t.id });
  if (alive(t).length < 2 || (t.all && t.no >= ROUNDS)) { endTable(s, t, now); return; }
  t.pid = t.all ? after(t, t.pid) : t.left[lose[0]] > 0 ? lose[0] : after(t, lose[0]);
  round(s, t, now);
}
function endTable(s, t, now) {
  const top = Math.max(...t.seats.map((id) => t.left[id]));
  t.win = t.seats.filter((id) => t.left[id] === top);
  t.seats.forEach((id) => { const p = P(s, id); if (p) p.score = t.all ? t.left[id] : t.win.includes(id) ? 100 : t.out.indexOf(id) * 15; });
  t.show = null;
  t.bid = null;
  t.dice = {};
  say(t, 'win', { pid: t.win[0], q: t.win.length });
  stage(t, 'done', now);
  if (s.tables.every((x) => x.stage === 'done')) s.endAt = now + (t.all ? 1500 : 4200);
}
function settle(s, now) {
  s.endAt = 0;
  if (s.cup) {
    const more = cupClose(s, now, s.tables.map((t) => ({ ids: t.seats, win: t.win, pts: Object.fromEntries(t.seats.map((id) => [id, t.out.indexOf(id) * 15])) })), SIZE);
    cupScores(s);
    if (more) { log(s, 'cup', { r: s.cup.round }); return; }
  }
  const st = s.stats;
  close(s, now, {
    awards: { liar: best(s, st, (x) => x.bluff, 1), hawk: best(s, st, (x) => x.right, 1), jinx: best(s, st, (x) => x.wrong, 1) },
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))), fans: s.cup ? cupFans(s) : undefined,
  }, (s.cup ? s.cup.champ : s.tables.flatMap((t) => t.win)).map((id) => P(s, id)).filter(Boolean));
}

function chance(need, n, p) {
  if (need <= 0) return 1;
  if (need > n) return 0;
  let term = (1 - p) ** n;
  let below = term;
  for (let k = 1; k < need; k++) { term *= ((n - k + 1) / k) * (p / (1 - p)); below += term; }
  return Math.max(0, 1 - below);
}
export const odds = (own, total, { q, f, z }, ones) => chance(q - hits(own, f, z, ones), total - own.length, z || ones === 'off' ? 1 / 6 : 1 / 3);
export function think(c, own) {
  const list = [];
  for (let f = 1; f <= 6; f++) for (const z of c.ones === 'zhai' ? [false, true] : [false]) {
    const r = range(c, f, z);
    if (!r || (f === 1 && !z && c.ones === 'zhai')) continue;
    const top = c.all ? r[1] : Math.min(r[1], r[0] + 2);
    for (let q = r[0]; q <= top; q++) { const o = odds(own, c.total, { q, f, z }, c.ones); list.push({ q, f, z, o, v: o + rnd(0, c.all ? 0.5 : 0.22) - (q - r[0]) * 0.03 }); }
  }
  list.sort((a, b) => b.v - a.v);
  const top = list[0];
  if (c.all || !c.bid) return top;
  const now = Math.min(1, odds(own, c.total, c.bid, c.ones) + 0.08 + rnd(-0.1, 0.1));
  return !top || 1 - now > 0.45 + 0.55 * top.o ? null : top;
}
function auto(s, t, id, now) {
  const own = t.dice[id];
  if (t.stage === 'pick') { t.picks[id] = odds(own, totalOf(t), t.bid, s.settings.ones) + rnd(-0.22, 0.22) > 0.5 ? 1 : 0; return; }
  const m = think(ctx(s, t), own);
  if (m) claim(s, t, id, m.q, m.f, m.z, now); else lift(s, t, id, now);
}
const undecided = (t) => alive(t).filter((id) => id !== t.pid && t.picks[id] == null);

export function act(s, pid, m, now) {
  if (m.a === 'back' && s.cup) return cupBack(s, pid, m.id);
  if (s.stage === 'bracket') return 'not-now';
  const t = tableOf(s, pid);
  if (!t) return 'not-now';
  if (m.tid != null && m.tid !== t.tid) return 'stale';
  if (m.a === 'pick') {
    if (t.stage !== 'pick' || pid === t.pid || !(t.left[pid] > 0)) return 'not-now';
    t.picks[pid] = m.v ? 1 : 0;
    if (!undecided(t).length) lift(s, t, null, now);
    return null;
  }
  if (t.stage !== 'claim') return 'not-now';
  if (t.pid !== pid) return 'not-turn';
  if (m.a === 'claim') return claim(s, t, pid, Number(m.q), Number(m.f), !!m.z, now);
  if (m.a === 'call') { if (t.all || !t.bid) return 'not-now'; lift(s, t, pid, now); return null; }
  return 'unknown';
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'bracket') { if (now < s.cup.at) return false; deal(s, cupOpen(s), now); return true; }
  if (s.endAt && now >= s.endAt) { settle(s, now); return true; }
  let hit = false;
  for (const t of s.tables) {
    const due = (id) => (P(s, id)?.bot && now >= (s.botAt[id] || 0)) || (t.deadline && now >= t.deadline) || away(s, id, t.at, now, AWAY);
    if (t.stage === 'claim' && due(t.pid)) { auto(s, t, t.pid, now); hit = true; } else if (t.stage === 'pick') {
      const go = undecided(t).filter(due);
      if (go.length) { go.forEach((id) => auto(s, t, id, now)); hit = true; }
      if (!undecided(t).length) { lift(s, t, null, now); hit = true; }
    } else if (t.stage === 'lift' && now >= t.until) { next(s, t, now); hit = true; }
  }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'bracket') { cupHurry(s, now); return null; }
  for (const t of s.tables) if (['claim', 'pick'].includes(t.stage) && (!t.deadline || t.deadline - now > 20000)) { t.dur = 20000; t.deadline = now + 20000; }
  return null;
}
export function resumed(s, now) {
  resumeTables(s, now);
  s.tables?.forEach((t) => { if (t.stage === 'lift') t.until = now + 3000; });
  if (s.stage === 'bracket') s.cup.at = now + 9000;
  if (s.endAt) s.endAt = now + 2000;
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  v.format = s.format;
  v.cup = cupView(s, now);
  if (s.phase === 'over') return { ...v, result: s.result };
  if (s.stage === 'bracket') return { ...v, wait: [] };
  v.tables = s.tables.map((t) => ({
    id: t.id, all: t.all, seats: t.seats, left: t.left, total: totalOf(t), no: t.no, pid: t.pid, stage: t.stage, tid: t.tid, bid: t.bid, bids: t.bids.slice(-4).map(({ ok, ...b }) => b),
    done: t.stage === 'pick' ? Object.keys(t.picks) : undefined, win: t.win, log: (t.log || []).slice(-8), since: t.at, time: tableClock(t, now).left, dur: t.dur,
    show: t.stage === 'lift' ? { ...t.show, dice: t.all ? undefined : t.dice, picks: t.all ? t.picks : undefined } : undefined,
  }));
  v.wait = s.tables.flatMap((t) => (t.stage === 'claim' ? [t.pid] : t.stage === 'pick' ? undecided(t) : []));
  return v;
}
export function privateView(s, pid) {
  const t = s.phase === 'play' && s.stage !== 'bracket' && tableOf(s, pid);
  return t && t.dice[pid] ? { dice: t.dice[pid], pick: t.picks[pid], no: t.no } : {};
}
