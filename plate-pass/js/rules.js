import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, showDone, best } from '../../shared/round.js';
import { away, houseBot, swapSeat } from '../../shared/tables.js';

export { P };
export const MAX_PLAYERS = MAX;
export const TAKES_BOTS = true;
export const ROUNDS = [1, 2, 3];
export const TIMERS = [0, 15, 30];
export const DECK = { prawn: 14, trio: 14, dumpling: 14, r1: 6, r2: 12, r3: 8, egg: 5, salmon: 10, tuna: 5, sauce: 6, tongs: 4, cake: 10 };
export const KINDS = Object.keys(DECK);
export const DUMP = [0, 1, 3, 6, 10, 15];
export const TOP = { egg: 1, salmon: 2, tuna: 3 };
export const PARTS = ['prawn', 'trio', 'dumpling', 'nigiri', 'roll', 'cake'];
const AWAY = 7000;
const REVEAL = 2700;

export const newGame = (hostId) => newState(hostId, { rounds: 3, timer: 0 });
export function sanitizeSettings(st, p) {
  if ('rounds' in p) st.rounds = oneOf(p.rounds, ROUNDS, st.rounds);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const addPlayer = (s, p) => add(s, p);
export const setConnected = conn;
const ring = (s) => s.tables?.[0]?.seats || [];
export const kind = (c) => c.split('.')[0];

export function removePlayer(s, id, now) {
  const p = P(s, id);
  const in_ = s.phase === 'play' && ring(s).includes(id);
  if (in_ && p && !p.bot && s.players.some((x) => x !== p && !x.bot)) {
    const b = houseBot(s, p);
    swapSeat(s, s.tables[0], id, b.id, []);
    for (const k of ['hands', 'tab', 'cakes', 'pick', 'stats', 'botAt', 'rows']) if (s[k] && id in s[k]) { s[k][b.id] = s[k][id]; delete s[k][id]; }
    drop(s, id);
    s.botAt[b.id] = now + 1200;
    return;
  }
  drop(s, id);
  if (!in_) return;
  s.tables[0].seats = ring(s).filter((x) => x !== id);
  s.total -= (s.hands[id]?.length || 0) + (s.tab[id]?.length || 0);
  if (s.stage === 'reveal') s.total += usedTongs(s, id) ? 1 : (s.pick[id] || []).length;
  for (const k of ['hands', 'tab', 'cakes', 'pick']) delete s[k][id];
  if (ring(s).length < 2) { finish(s, now); return; }
  check(s, now);
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.stats = {};
  s.cakes = {};
  s.no = 0;
  s.tables = [{ id: 1, seats: shuffle(seated(s).map((p) => p.id)) }];
  log(s, 'start');
  nextRound(s, now);
  return null;
}
export const backToLobby = (s) => { lobby(s); s.tables = []; };

function nextRound(s, now) {
  const low = Math.min(...ring(s).map((id) => P(s, id).score));
  seated(s).forEach((p) => { if (!ring(s).includes(p.id) && (p.on || p.bot)) { ring(s).push(p.id); p.score = Math.max(0, low); } });
  const ids = ring(s);
  s.no++;
  s.size = ids.length <= 5 ? 8 : 7;
  s.turn = 0;
  s.dir = s.no % 2 ? 1 : -1;
  s.rows = null;
  const need = ids.length * s.size;
  const sum = Object.values(DECK).reduce((a, b) => a + b, 0);
  let i = 0;
  const deck = shuffle(Array.from({ length: Math.ceil(need / sum) }, () => KINDS.flatMap((k) => Array.from({ length: DECK[k] }, () => `${k}.${i++}`))).flat());
  s.hands = {};
  s.tab = {};
  ids.forEach((id) => { s.hands[id] = deck.splice(0, s.size); s.tab[id] = []; });
  s.total = need;
  log(s, 'round', { r: s.no });
  toPick(s, now);
}
function toPick(s, now) {
  s.pick = {};
  s.autoAt = 0;
  setStage(s, 'pick', now, s.settings.timer * 1000);
  planBots(s, now, ring(s), 700, 3000);
  if (s.size - s.turn === 1) { ring(s).forEach((id) => { s.pick[id] = s.hands[id].slice(); }); s.autoAt = now + 1500; }
}
export const waiting = (s) => (s.phase === 'play' && s.stage === 'pick' ? ring(s).filter((id) => !s.pick[id]) : []);
function check(s, now) {
  if (s.stage !== 'pick' || waiting(s).length || now < s.autoAt) return false;
  reveal(s, now);
  return true;
}
const usedTongs = (s, id) => s.pick[id]?.length === 2;
function reveal(s, now) {
  const told = [];
  for (const id of ring(s)) {
    const t = s.tab[id];
    const was = tally(s.tab, ring(s), id);
    if (usedTongs(s, id)) t.splice(t.findIndex((c) => kind(c) === 'tongs'), 1);
    t.push(...s.pick[id]);
    const is = tally(s.tab, ring(s), id);
    for (const k of ['prawn', 'trio']) if (is[k] > was[k]) told.push({ pid: id, kd: k, q: is[k] - was[k] });
  }
  told.slice(0, 5).forEach((x) => log(s, 'set', x));
  setStage(s, 'reveal', now);
  s.until = now + REVEAL;
}
export function leftOf(s, id) {
  const p = s.pick[id] || [];
  const rest = s.hands[id].filter((c) => !p.includes(c));
  if (p.length === 2) rest.push(`tongs.b${s.no}${s.turn}${id.slice(-4)}`);
  return rest;
}
function pass(s, now) {
  const ids = ring(s);
  const rest = ids.map((id) => leftOf(s, id));
  ids.forEach((_, i) => { s.hands[ids[(i + s.dir + ids.length) % ids.length]] = rest[i]; });
  s.turn++;
  if (s.turn >= s.size) { scoreRound(s, now); return; }
  toPick(s, now);
}

const duel = (ids, id, val, win, tie, win2, tie2) => {
  const i = ids.indexOf(id);
  const mine = val(id);
  const near = ids.length === 2 ? [ids[1 - i]] : [ids[(i + 1) % ids.length], ids[(i - 1 + ids.length) % ids.length]];
  const [w, e] = ids.length === 2 ? [win2, tie2] : [win, tie];
  return near.reduce((a, o) => a + (mine > val(o) ? w : mine && mine === val(o) ? e : 0), 0);
};
export const rollsOf = (list) => (list || []).reduce((a, c) => a + (/^r[123]/.test(c) ? Number(c[1]) : 0), 0);
export const count = (list, k) => (list || []).filter((c) => kind(c) === k).length;
export function nigiri(list) {
  let sauce = 0;
  let sum = 0;
  for (const c of list || []) {
    const k = kind(c);
    if (k === 'sauce') sauce++;
    else if (TOP[k]) { sum += TOP[k] * (sauce ? 2 : 1); if (sauce) sauce--; }
  }
  return sum;
}
export const cakePts = (cakes, ids, id) => duel(ids, id, (x) => cakes[x] || 0, 3, 1, 6, 3);
export function tally(tab, ids, id) {
  const l = tab[id] || [];
  return {
    prawn: Math.floor(count(l, 'prawn') / 2) * 5, trio: Math.floor(count(l, 'trio') / 3) * 10, dumpling: DUMP[Math.min(5, count(l, 'dumpling'))],
    nigiri: nigiri(l), roll: duel(ids, id, (x) => rollsOf(tab[x]), 3, 1, 5, 2),
  };
}
function scoreRound(s, now) {
  const ids = ring(s);
  const last = s.no >= s.settings.rounds;
  s.rows = {};
  ids.forEach((id) => { s.cakes[id] = (s.cakes[id] || 0) + count(s.tab[id], 'cake'); });
  for (const id of ids) {
    const r = tally(s.tab, ids, id);
    if (last) r.cake = cakePts(s.cakes, ids, id);
    r.sum = Object.values(r).reduce((a, b) => a + b, 0);
    s.rows[id] = r;
    P(s, id).score += r.sum;
    const st = (s.stats[id] ||= { roll: 0, nigiri: 0, top: 0 });
    st.roll += rollsOf(s.tab[id]);
    st.nigiri += r.nigiri;
    st.top = Math.max(st.top, r.sum);
  }
  const top = ids.slice().sort((a, b) => s.rows[b].sum - s.rows[a].sum)[0];
  log(s, 'score', { pid: top, q: s.rows[top].sum, r: s.no });
  show(s, 'score', now, 1800, 25000);
}
function finish(s, now) {
  const st = s.stats || {};
  close(s, now, {
    awards: { roller: best(s, st, (x) => x.roll, 3), chef: best(s, st, (x) => x.nigiri, 4), feast: best(s, st, (x) => x.top, 1) },
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))), cakes: s.cakes,
  });
}

export function act(s, pid, m, now) {
  if (!P(s, pid)) return 'not-now';
  if (m.a === 'ready') { if (s.stage !== 'score') return 'not-now'; s.ready[pid] = true; return null; }
  if (m.a !== 'pick') return 'unknown';
  if (s.stage !== 'pick' || !ring(s).includes(pid) || s.autoAt) return 'not-now';
  const c = Array.isArray(m.c) ? m.c.map(String) : [];
  if (!c.length || c.length > 2 || new Set(c).size !== c.length || !c.every((x) => s.hands[pid].includes(x))) return 'bad';
  if (c.length === 2 && !count(s.tab[pid], 'tongs')) return 'tongs';
  s.pick[pid] = c;
  check(s, now);
  return null;
}
export function worth(s, id, c) {
  const k = kind(c);
  const t = s.tab[id];
  const left = s.size - s.turn;
  const n = count(t, k);
  if (k === 'prawn') return n % 2 ? 5 : left > 2 ? 2.4 : 0.2;
  if (k === 'trio') return n % 3 === 2 ? 10 : n % 3 === 1 ? (left > 2 ? 3.6 : 0.2) : left > 4 ? 2.5 : 0.1;
  if (k === 'dumpling') return n >= 5 ? 0 : n + 1 + (left > 3 ? 0.8 : 0);
  if (k[0] === 'r') return Number(k[1]) * 1.05;
  if (k === 'sauce') return left > 3 ? 2.6 : 0.2;
  if (k === 'tongs') return left > 4 ? 1.8 : 0;
  if (k === 'cake') return 2;
  const free = t.reduce((a, x) => (kind(x) === 'sauce' ? a + 1 : TOP[kind(x)] ? Math.max(0, a - 1) : a), 0);
  return TOP[k] * (free ? 2 : 1);
}
export function choose(s, id, luck = 1.4) {
  const l = s.hands[id].map((c) => [c, worth(s, id, c) + Math.random() * luck]).sort((a, b) => b[1] - a[1]);
  if (l.length > 1 && l[1][1] > 2.6 && count(s.tab[id], 'tongs')) return [l[0][0], l[1][0]].sort((a, b) => (kind(b) === 'sauce') - (kind(a) === 'sauce'));
  return [l[0][0]];
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'score') { if (!showDone(s, now)) return false; if (s.no >= s.settings.rounds) finish(s, now); else nextRound(s, now); return true; }
  if (s.stage === 'reveal') { if (now < s.until) return false; pass(s, now); return true; }
  const w = waiting(s);
  const late = s.deadline && now >= s.deadline;
  const due = late ? w : [...botsDue(s, now, w), ...w.filter((id) => away(s, id, s.stageAt, now, AWAY))];
  due.forEach((id) => { s.pick[id] = choose(s, id); });
  return check(s, now) || due.length > 0;
}
export const hurry = (s, now) => (s.stage === 'pick' ? hurryUp(s, now, 10000) : 'not-now');

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  return {
    ...v, no: s.no, of: s.settings.rounds, turn: s.turn, size: s.size, dir: s.dir, ring: ring(s), tab: Object.fromEntries(ring(s).map((id) => [id, s.tab[id].map(kind)])), cakes: s.cakes, wait: waiting(s),
    took: s.stage === 'reveal' ? Object.fromEntries(ring(s).map((id) => [id, s.pick[id].map(kind)])) : undefined,
    rows: s.stage === 'score' ? s.rows : undefined, ready: s.stage === 'score' ? Object.keys(s.ready) : undefined, auto: s.stage === 'pick' && s.autoAt ? 1 : undefined,
  };
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || !s.hands?.[pid] || s.stage === 'score') return {};
  return { hand: s.hands[pid], pick: s.pick[pid] };
}
