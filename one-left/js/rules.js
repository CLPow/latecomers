import { parse, ED, OPT_DEFAULTS, OPT_CHOICES, presetRules, RULE_KEYS, RULE_CHOICES, LIGHT, DARK, shuffle, decksFor, itemOf } from './deck.js';

export const MAX_PLAYERS = 40;
export const MERCY_AT = 25;
export const outAt = (R) => Math.min(R.mercy ? MERCY_AT : Infinity, R.limit ? R.limit + 1 : Infinity);
const full = (s, pid) => s.hands[pid].length >= outAt(s.R);
export const UNO_MS = 3000;
export const LIAR_MS = 4500;
export const BOT_MS = 650;
const LOG_KEEP = 80;
const OFF_MS = 15000;
const HURRY_MS = 20000;
const GROUP_MS = { race: 8000, vote: 15000, point: 9000, duel: 9000, pass: 25000, lchal: 20000 };
const TEMPER = { tame: { base: 0.12, inc: 0.1, mult: 0.7 }, classic: { base: 0.15, inc: 0.12, mult: 1 }, savage: { base: 0.18, inc: 0.14, mult: 1.4 } };
export const WHEEL_2024 = ['r', 'b', 'g', 'y', 'wildColor', 'discColor', 'swap', 'x2'];
export const WHEEL_2005 = ['almost', 'discNum', 'discColor', 'drawStar', 'show', 'tour', 'draw2', 'unoSpin'];
export const ROBO = ['rev', 'pass', 'all1', 'shed', 'color', 'skip'];
export const HOUSE_RULE_IDS = 12;
export const DARES = 24;

const memo = new Map();
const P_ = (k) => { let v = memo.get(k); if (!v) { v = parse(k); memo.set(k, v); } return v; };

export function newGame(hostId) {
  return {
    phase: 'lobby', hostId, players: [], order: [], turn: null, dir: 1, round: 0, turnId: 0, n: 0, log: [],
    settings: { ed: 'classic', preset: 'house', rules: presetRules('classic', 'house'), opt: { ...OPT_DEFAULTS }, timer: false, turnSecs: 30, scoring: false, target: 500 },
    cards: [], deck: [], disc: [], hands: {}, scores: {}, stage: null, pend: null, deadline: 0, dur: 0, botAt: 0, result: null,
  };
}

export const P = (s, id) => s.players.find((p) => p.id === id);
export const seated = (s) => s.players.filter((p) => !p.spectator);
export const edOf = (s) => ED[s.ed || s.settings.ed];

export function addPlayer(s, { id, name, emoji, color, bot }) {
  let p = P(s, id);
  if (p) { p.on = true; p.name = name || p.name; return p; }
  const spectator = s.phase !== 'lobby' || seated(s).length >= MAX_PLAYERS;
  p = { id, name, emoji: emoji || '🃏', color: color || '#8a5f16', bot: !!bot, on: true, spectator, wins: 0 };
  s.players.push(p);
  if (s.phase === 'play' && !p.bot) enter(s, id);
  return p;
}
function enter(s, id, rng = Math.random) {
  const left = liveIds(s);
  if (edOf(s).teams || left.length < 2 || s.order.length >= MAX_PLAYERS || s.closing) return;
  const avg = Math.round(left.reduce((n, x) => n + s.hands[x].length, 0) / left.length);
  const n = Math.max(3, Math.min(10, avg, outAt(s.R) - 4));
  if (s.deck.length + s.disc.length + s.aside.length < n + 8) return;
  if (s.order.includes(id)) {
    if (!s.gone?.includes(id)) return;
    s.gone = s.gone.filter((x) => x !== id);
    s.dead = s.dead.filter((x) => x !== id);
  } else s.order.push(id);
  P(s, id).spectator = false;
  s.hands[id] = [];
  s.power[id] = true;
  s.coins[id] = { used: false };
  give(s, id, n, rng, 'deal');
  ev(s, 'enter', { pid: id, n });
}

export function setConnected(s, id, on) {
  const p = P(s, id);
  if (p) { p.on = on; if (!on) p.offAt = Date.now(); }
}

function ev(s, k, data = {}) {
  const { k: card, n: num, ...rest } = data;
  s.log.push({ n: ++s.n, k, ...(card !== undefined ? { card } : {}), ...(num !== undefined ? { num } : {}), ...rest });
  if (s.log.length > LOG_KEEP) s.log.splice(0, s.log.length - LOG_KEEP);
}

export const face = (s, id) => {
  const k = s.cards[id];
  if (k == null) return null;
  const i = k.indexOf('|');
  if (i < 0) return k;
  return s.side ? k.slice(i + 1) : k.slice(0, i);
};
const backOf = (s, id) => {
  const k = s.cards[id];
  const i = k.indexOf('|');
  if (i < 0) return null;
  return s.side ? k.slice(0, i) : k.slice(i + 1);
};
export const fOf = (s, id) => P_(face(s, id));
const shownKey = (s, id) => (s.claimOf && s.claimOf[id]) || face(s, id);
const topId = (s) => s.disc[s.disc.length - 1];
const topF = (s) => (s.disc.length ? P_(shownKey(s, topId(s))) : null);
export const colorsOf = (s) => (edOf(s)?.flip && s.side ? DARK : LIGHT);

export const live = (s, id) => !!s.hands[id] && !s.dead.includes(id) && !s.fin.includes(id) && s.hands[id].length > 0;
export const liveIds = (s) => s.order.filter((id) => live(s, id));
const lastUp = (s) => (s.liar?.out && !s.dead.includes(s.liar.by) ? s.liar.by : liveIds(s)[0] || null);

export function nextOf(s, from, k = 1) {
  const o = s.order;
  const n = o.length;
  let i = o.indexOf(from);
  if (i < 0) i = 0;
  let left = k;
  let guard = 0;
  while (left > 0 && guard++ < n * (k + 2)) {
    i = (i + s.dir + n) % n;
    if (live(s, o[i])) left--;
  }
  return o[i];
}

export function mate(s, pid) {
  const n = s.order.length;
  const i = s.order.indexOf(pid);
  return s.order[(i + n / 2) % n];
}
export const teamOf = (s, pid) => s.order.indexOf(pid) % (s.order.length / 2);

function removePlayerFromPlay(s, id, now) {
  const hand = s.hands[id] || [];
  s.aside.push(...hand);
  s.hands[id] = [];
  if (!s.dead.includes(id)) { s.dead.push(id); if (!s.fin.includes(id)) (s.gone ||= []).push(id); }
  if (s.liar?.by === id) s.liar = null;
  if (s.link && s.link.includes(id)) s.link = null;
  if (s.uno && s.uno.pid === id) s.uno = null;
  if (liveIds(s).length <= 1 || (edOf(s).teams && !teamsAlive(s))) { finish(s, lastUp(s), now); return; }
  if (s.turn === id) { s.stack = null; goTo(s, nextOf(s, id), now); return; }
  if (s.stage && s.stage !== 'act' && s.pend) groupDrop(s, id, now);
}

export function removePlayer(s, id) {
  const i = s.players.findIndex((p) => p.id === id);
  if (i < 0) return;
  const was = s.players[i];
  s.players.splice(i, 1);
  if (s.phase !== 'play' || was.spectator || !s.order.includes(id)) return;
  removePlayerFromPlay(s, id, Date.now());
}

function teamsAlive(s) {
  const teams = new Set(s.order.filter((id) => !s.dead.includes(id)).map((id) => teamOf(s, id)));
  return teams.size > 1;
}

function reshuffle(s, rng) {
  const keep = s.disc.length ? [s.disc.pop()] : [];
  const pool = [...s.disc, ...s.aside];
  if (s.piles) for (const p of s.piles) { const top = p.pop(); pool.push(...p); p.length = 0; p.push(top); }
  if (!pool.length) { s.disc.push(...keep); return; }
  s.disc = keep;
  s.aside = [];
  for (const id of pool) if (s.claimOf) delete s.claimOf[id];
  s.deck = shuffle(pool, rng);
  ev(s, 'reshuffle', { size: s.deck.length });
}

function drawOne(s, rng) {
  if (!s.deck.length) reshuffle(s, rng);
  return s.deck.length ? s.deck.pop() : null;
}

function give(s, pid, n, rng, src = '') {
  const got = [];
  if (!s.hands[pid] || s.dead.includes(pid) || n <= 0) return got;
  for (let i = 0; i < n; i++) {
    const c = drawOne(s, rng);
    if (c == null) break;
    s.hands[pid].push(c);
    got.push(c);
    if (full(s, pid)) break;
  }
  afterGain(s, pid, got.length, rng, src);
  return got;
}

function afterGain(s, pid, n, rng, src) {
  if (!n || src === 'deal') return;
  if (s.uno && s.uno.pid === pid) s.uno = null;
  if (full(s, pid) && !s.dead.includes(pid)) {
    ev(s, 'mercy', { pid, n: s.hands[pid].length, cap: outAt(s.R) < MERCY_AT ? s.R.limit : 0 });
    s.knocked = (s.knocked || 0) + 1;
    s.aside.push(...s.hands[pid]);
    s.hands[pid] = [];
    s.dead.push(pid);
    if (s.link && s.link.includes(pid)) s.link = null;
    if (!s.closing && (liveIds(s).length <= 1 || (edOf(s).teams && !teamsAlive(s)))) finish(s, lastUp(s), Date.now());
    return;
  }
  if (s.link && src !== 'link' && s.link.includes(pid)) {
    const o = s.link[0] === pid ? s.link[1] : s.link[0];
    if (s.hands[o] && !s.dead.includes(o)) {
      const g = give(s, o, n, rng, 'link');
      if (g.length) ev(s, 'linked', { pid: o, n: g.length });
    }
  }
  if (edOf(s).teams && src !== 'pass') {
    const m = mate(s, pid);
    if (s.hands[m] && !s.hands[m].length && !s.dead.includes(m) && s.hands[pid].length >= 2) s.passQ.push({ from: pid, to: m, n: Math.floor(s.hands[pid].length / 2) });
  }
}

function drawUntil(s, pid, color, rng, extra = 0) {
  let n = 0;
  for (let i = 0; i < 200; i++) {
    const c = drawOne(s, rng);
    if (c == null) break;
    s.hands[pid].push(c);
    n++;
    const f = fOf(s, c);
    if (full(s, pid)) break;
    if (!f.wild && f.c === color) break;
  }
  afterGain(s, pid, n, rng, 'until');
  let more = 0;
  if (extra && !s.dead.includes(pid)) more = give(s, pid, extra, rng).length;
  ev(s, 'until', { pid, n: n + more, c: color });
  return n + more;
}

function takeFromHand(s, pid, id) {
  const h = s.hands[pid];
  const i = h.indexOf(id);
  if (i >= 0) h.splice(i, 1);
}

function underTop(s, ids) {
  if (!ids.length) return;
  const top = s.disc.pop();
  s.disc.push(...ids);
  if (top != null) s.disc.push(top);
}

function stage(s, name, pend, ms, now) {
  s.stage = name;
  s.pend = pend;
  s.turnId++;
  s.dur = ms;
  s.at = now;
  s.deadline = ms ? now + ms : 0;
}

const turnMs = (s) => (s.settings.timer ? s.settings.turnSecs * 1000 : 0);

function goTo(s, pid, now, rng = Math.random) {
  if (s.phase !== 'play') return;
  for (const x of liveIds(s)) if (s.phase === 'play' && full(s, x)) afterGain(s, x, 1, rng, 'link');
  if (s.phase !== 'play') return;
  if (s.passQ && s.passQ.length) {
    const need = {};
    for (const q of s.passQ.splice(0)) if (s.hands[q.from] && s.hands[q.from].length >= 2 && !need[q.from] && !s.dead.includes(q.to)) need[q.from] = { to: q.to, n: q.n };
    if (Object.keys(need).length) { stage(s, 'pass', { need, picks: {}, next: pid }, GROUP_MS.pass, now); return; }
  }
  if (!live(s, pid)) pid = nextOf(s, pid);
  if (!live(s, pid)) { finish(s, lastUp(s), now); return; }
  if (s.R.robo && !s.stack && s.prevTurn !== undefined) {
    s.robo.c++;
    if (s.robo.c >= s.robo.at) { s.robo.c = 0; s.robo.at = 6 + Math.floor(rng() * 5); const skip = roboEvent(s, rng); if (s.phase !== 'play') return; if (skip || !live(s, pid)) pid = nextOf(s, pid); }
  }
  s.prevTurn = s.turn;
  s.turn = pid;
  s.drawn = null;
  s.plays = 0;
  stage(s, 'act', null, turnMs(s), now);
  if (s.stack && !victimHasOptions(s, pid)) { take(s, pid, now, rng); return; }
  if (s.pile && !s.hands[pid].some((id) => pileOk(s, fOf(s, id)))) takePile(s, pid, now);
}

function roboEvent(s, rng) {
  const k = ROBO[Math.floor(rng() * ROBO.length)];
  const ids = liveIds(s);
  ev(s, 'robo', { e: k });
  if (k === 'rev') s.dir *= -1;
  if (k === 'pass') {
    const to = ids.map((id) => nextOf(s, id));
    const moved = ids.map((id) => { const h = s.hands[id]; return h.splice(Math.floor(rng() * h.length), 1)[0]; });
    ids.forEach((id, i) => s.hands[to[i]].push(moved[i]));
  }
  if (k === 'all1') for (const id of ids) give(s, id, 1, rng);
  if (k === 'shed') {
    const max = Math.max(...ids.map((id) => s.hands[id].length));
    for (const id of ids) if (s.hands[id].length === max && max > 1) { const h = s.hands[id]; underTop(s, h.splice(Math.floor(rng() * h.length), 1)); }
  }
  if (k === 'color') { const cs = colorsOf(s); s.color = cs[Math.floor(rng() * cs.length)]; }
  return k === 'skip';
}

export function startGame(s, rng = Math.random, now = Date.now(), fresh = true) {
  if (s.phase !== 'lobby') {
    for (const p of s.players) if ((p.on || p.bot) && p.spectator && seated(s).length < MAX_PLAYERS) p.spectator = false;
    if (ED[s.settings.ed].teams && seated(s).length % 2) seated(s).pop().spectator = true;
  }
  const ids = seated(s).map((p) => p.id);
  const ed = ED[s.settings.ed];
  if (ids.length < 2) return 'need-2';
  if (ed.teams && (ids.length < 4 || ids.length % 2)) return 'need-even';
  s.phase = 'play';
  s.round++;
  if (fresh) { s.scores = {}; s.match = 1; } else s.match = (s.match || 1) + 1;
  s.ed = ed.id;
  s.R = { ...s.settings.rules };
  if (ed.launcher) s.R.draw = 'one';
  s.opt = { ...OPT_DEFAULTS, ...s.settings.opt };
  s.order = shuffle(ids.slice(), rng);
  s.cards = [];
  const nd = decksFor(ed.id, ids.length, s.opt);
  for (let d = 0; d < nd; d++) s.cards.push(...ed.deck(s.opt, rng));
  s.decks = nd;
  s.deck = shuffle(s.cards.map((_, i) => i), rng);
  s.disc = []; s.aside = []; s.hands = {}; s.claimOf = {};
  s.side = 0; s.dir = 1; s.color = null; s.stack = null; s.pile = null; s.link = null; s.uno = null; s.liar = null; s.peek = null;
  s.fin = []; s.dead = []; s.gone = []; s.passQ = []; s.knocked = 0; s.x2 = false; s.need2 = null; s.drawn = null; s.plays = 0;
  s.power = {}; s.coins = {}; s.hrules = {}; s.launch = { k: 0 }; s.robo = { c: 0, at: 6 + Math.floor(rng() * 5) };
  s.piles = null; s.pc = null; s.row = null; s.rowBonus = 0; s.shown = null; s.result = null; s.prevTurn = undefined;
  s.log = [];
  for (const id of s.order) { s.hands[id] = []; s.power[id] = true; s.coins[id] = { used: false }; }
  for (const id of s.order) give(s, id, ed.hand, rng, 'deal');
  const numberTop = () => {
    for (let i = 0; i < 400; i++) {
      const c = drawOne(s, rng);
      const f = fOf(s, c);
      if (f.num && f.s !== 'wnum') return c;
      s.deck.unshift(c);
    }
    return drawOne(s, rng);
  };
  if (ed.dos && s.opt.mode === 'row') {
    s.row = [drawOne(s, rng), drawOne(s, rng)];
  } else if (ed.dos) {
    s.piles = [[numberTop()], [numberTop()]];
    s.pc = s.piles.map((p) => fOf(s, p[0]).c);
  } else {
    const c = numberTop();
    s.disc.push(c);
    s.color = ed.allWild ? LIGHT[Math.floor(rng() * 4)] : fOf(s, c).c;
  }
  ev(s, 'start', { players: s.order.length, decks: nd, ed: ed.id });
  s.turn = s.order[0];
  if (ed.teams) {
    const need = {};
    for (const id of s.order) need[id] = { to: mate(s, id), n: 1 };
    stage(s, 'pass', { need, picks: {}, next: s.order[0], start: true }, GROUP_MS.pass, now);
    return null;
  }
  goTo(s, s.order[0], now, rng);
  return null;
}

export function backToLobby(s) {
  s.phase = 'lobby';
  s.stage = null;
  s.pend = null;
  s.deadline = 0;
  s.result = null;
  for (const p of s.players) p.spectator = false;
  for (const p of s.players.slice(MAX_PLAYERS)) p.spectator = true;
}

function points(s, pid) {
  const ed = edOf(s);
  return (s.hands[pid] || []).reduce((a, id) => {
    const f = fOf(s, id);
    if (ed.allWild) return a + (f.s === 'wild' ? 20 : 50);
    return a + (f.pts || 0);
  }, 0);
}

function finish(s, winner, now) {
  if (s.phase !== 'play') return;
  const ed = edOf(s);
  let rank;
  if (s.R.untilEnd || s.R.lastStanding) {
    const rest = s.order.filter((id) => !s.fin.includes(id) && !s.dead.includes(id)).sort((a, b) => s.hands[a].length - s.hands[b].length);
    rank = [...s.fin, ...rest, ...s.dead.slice().reverse()];
    winner = s.R.lastStanding ? rank.filter((id) => !s.dead.includes(id)).slice(-1)[0] || rank[0] : rank[0];
  } else {
    rank = [winner, ...s.order.filter((id) => id !== winner && !s.dead.includes(id)).sort((a, b) => points(s, a) - points(s, b)), ...s.dead.slice().reverse()].filter(Boolean);
  }
  let team = null;
  let pts = 0;
  if (ed.teams && winner) {
    team = [winner, mate(s, winner)];
    pts = s.order.filter((id) => !team.includes(id)).reduce((a, id) => a + points(s, id), 0);
  } else if (winner) {
    pts = s.order.filter((id) => id !== winner).reduce((a, id) => a + points(s, id), 0) + (s.ed === 'merciless' ? (s.knocked || 0) * 250 : 0);
  }
  let champion = winner;
  if (s.settings.scoring && winner && !s.R.untilEnd && !s.R.lastStanding) {
    for (const id of team || [winner]) s.scores[id] = (s.scores[id] || 0) + pts;
    champion = (team || [winner]).some((id) => s.scores[id] >= s.settings.target) ? winner : null;
  }
  if (champion) for (const id of team || [champion]) { const p = P(s, id); if (p) p.wins++; }
  s.result = {
    winner, team, pts, champion, rank,
    hands: Object.fromEntries(s.order.map((id) => [id, (s.hands[id] || []).map((x) => face(s, x))])),
    pointsLeft: Object.fromEntries(s.order.map((id) => [id, points(s, id)])),
  };
  s.phase = 'over';
  s.stage = null;
  s.pend = null;
  s.deadline = 0;
  s.stack = null;
  s.uno = null;
  s.liar = null;
  ev(s, 'win', { pid: winner, pts, champion });
}

function out(s, pid, now) {
  const ed = edOf(s);
  ev(s, 'out', { pid });
  if (ed.teams) {
    const m = mate(s, pid);
    if (!s.hands[m].length || s.dead.includes(m)) { finish(s, pid, now); return true; }
    if (s.hands[m].length >= 2) s.passQ.push({ from: m, to: pid, n: Math.floor(s.hands[m].length / 2) });
    return false;
  }
  if (s.R.untilEnd || s.R.lastStanding) {
    s.fin.push(pid);
    if (liveIds(s).length <= 1) { finish(s, null, now); return true; }
    return false;
  }
  finish(s, pid, now);
  return true;
}

const continuing = (s) => edOf(s).teams || s.R.untilEnd || s.R.lastStanding;

function pileOk(s, f) {
  return f.wild || f.c === s.pile.color;
}

function stackOk(s, f, pid) {
  const st = s.stack;
  if (!st) return false;
  if (st.kind === 'h') return !!f.hit && s.R.stack !== 'off';
  if (st.kind !== 'd') return false;
  if (f.s === 'way') return true;
  if (s.R.deflect && !f.wild && (f.s === 'skip' || f.s === 'rev') && f.c === s.color) return true;
  if (!f.d || f.hit) return false;
  if (s.R.stack === 'off') return false;
  if (s.R.stack === 'any') return true;
  if (s.R.stack === 'same') return f.d === st.lvl;
  return f.d >= st.lvl;
}

function chalOk(s, pid) {
  const st = s.stack;
  return !!(st && st.chal && st.n === 1 && s.turn === pid);
}

function victimHasOptions(s, pid) {
  if (chalOk(s, pid)) return true;
  return s.hands[pid].some((id) => stackOk(s, fOf(s, id), pid));
}

function matches(s, f, flexSide) {
  if (edOf(s).allWild || f.wild) return true;
  if (s.color == null) return true;
  if (f.c === s.color) return true;
  if (flexSide && f.x && f.x === s.color) return true;
  const top = topF(s);
  if (!top || top.wild) return false;
  if (f.num && top.num) return f.n === top.n;
  if (!f.num && !top.num) return f.s === top.s;
  return false;
}

function holdsColor(s, pid, color, except) {
  return s.hands[pid].some((id) => id !== except && !fOf(s, id).wild && fOf(s, id).c === color);
}

export function legal(s, pid, id, o = {}) {
  if (s.phase !== 'play' || s.stage !== 'act' || s.turn !== pid) return false;
  const h = s.hands[pid];
  if (!h.includes(id)) return false;
  if (s.drawn != null && !s.R.drawPlay && id !== s.drawn) return false;
  const real = fOf(s, id);
  const liarCard = edOf(s).liars && real.x === 'l';
  const f = liarCard && o.claim ? P_(o.claim) : real;
  if (o.side === 'flex' && (!f.flex || !s.power[pid])) return false;
  if (s.stack) return stackOk(s, f, pid);
  if (s.pile) return pileOk(s, f);
  if (s.R.noFinishAction && h.length === 1 && !f.num) return false;
  if (f.s === 'way') return false;
  if (f.s === 'trade' && h.length === 1) return false;
  if (f.chal && !s.R.challenge && !s.R.wd4Any && holdsColor(s, pid, s.color, id)) return false;
  return matches(s, f, o.side === 'flex');
}

const sameValue = (a, b) => !!a.wild === !!b.wild && (a.num ? !!b.num && a.n === b.n : !b.num && a.s === b.s);

export function comboMates(s, pid, id) {
  const ed = edOf(s);
  if (!s.R.multi || ed.dos || ed.liars || s.pile || s.turn !== pid || !s.hands[pid]) return [];
  const f = fOf(s, id);
  return s.hands[pid].filter((x) => x !== id && sameValue(f, fOf(s, x)));
}

function comboList(s, pid, id, o) {
  if (!Array.isArray(o.ids) || o.ids.length < 2) return [id];
  const ids = [...new Set(o.ids.map(Number))];
  if (ids.length !== o.ids.length || ids[0] !== id || o.side === 'flex') return null;
  const mates = new Set(comboMates(s, pid, id));
  if (!ids.slice(1).every((x) => mates.has(x))) return null;
  const f = fOf(s, id);
  if (ids.length === s.hands[pid].length && ((s.R.noFinishAction && !f.num) || f.s === 'trade')) return null;
  return ids;
}

export function anyLegal(s, pid) {
  return s.hands[pid].some((id) => legal(s, pid, id, legalOpts(s, pid, id)));
}

export function legalOpts(s, pid, id) {
  const f = fOf(s, id);
  if (edOf(s).liars && f.x === 'l') return { claim: face(s, id) };
  if (f.flex && s.power[pid] && !matches(s, f, false) && matches(s, f, true)) return { side: 'flex' };
  return {};
}

const CLAIM_SYMS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', 'd2', 'wild', 'wd4']);
function validClaim(s, k) {
  if (typeof k !== 'string') return false;
  const [c, sym] = k.split(':');
  if (!CLAIM_SYMS.has(sym)) return false;
  return sym === 'wild' || sym === 'wd4' ? c === 'w' : colorsOf(s).includes(c);
}

function validTarget(s, pid, t) {
  return typeof t === 'string' && t !== pid && s.order.includes(t) && !s.dead.includes(t) && !s.fin.includes(t);
}

function bestColor(s, pid) {
  const cs = colorsOf(s);
  const cnt = Object.fromEntries(cs.map((c) => [c, 0]));
  for (const id of s.hands[pid] || []) { const f = fOf(s, id); if (cnt[f.c] != null) cnt[f.c] += 1 + (f.num ? 0 : 0.5); }
  return cs.slice().sort((a, b) => cnt[b] - cnt[a])[0];
}

function fewestCards(s, pid) {
  return liveIds(s).filter((x) => x !== pid).sort((a, b) => s.hands[a].length - s.hands[b].length)[0] || null;
}

export function autoOpts(s, pid, id, o = {}) {
  const f = fOf(s, id);
  const out = { ...legalOpts(s, pid, id), ...o };
  const eff = out.claim ? P_(out.claim) : f;
  if ((eff.wild || out.side === 'flex') && !out.color) out.color = bestColor(s, pid);
  if ((eff.target || (s.R.sevenO && eff.num && eff.n === 7) || (eff.flex && out.side === 'flex' && ['fwtd2', 'fwd4'].includes(eff.s))) && !out.target) {
    if (eff.s === 'trade' || eff.s === 'wswap' || eff.s === 'wfswap' || eff.n === 7) out.target = liveIds(s).filter((x) => x !== pid).sort((a, b) => s.hands[a].length - s.hands[b].length)[0];
    else out.target = fewestCards(s, pid);
  }
  if (eff.s === 'wlink' && !out.targets) {
    const others = liveIds(s).filter((x) => x !== pid).sort((a, b) => s.hands[a].length - s.hands[b].length);
    out.targets = [...others, pid].slice(0, 2);
  }
  return out;
}

export function play(s, pid, o, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'act') return 'not-now';
  if (edOf(s).dos) return 'not-now';
  const id = Number(o.id);
  if (!s.hands[pid] || !s.hands[pid].includes(id)) return 'no-card';
  if (s.turn !== pid) return 'not-your-turn';
  if (!legal(s, pid, id, o)) return s.drawn != null && id !== s.drawn ? 'only-drawn' : 'illegal';
  const ids = comboList(s, pid, id, o);
  if (!ids) return 'bad-combo';
  const real = fOf(s, id);
  const liarCard = edOf(s).liars && real.x === 'l';
  if (liarCard && !validClaim(s, o.claim)) return 'need-claim';
  if (o.claim && !liarCard) o.claim = null;
  const f = o.claim ? P_(o.claim) : real;
  const cs = colorsOf(s);
  if ((f.wild || o.side === 'flex') && !f.nocolor && !edOf(s).allWild && !cs.includes(o.color)) return 'need-color';
  if (edOf(s).allWild && o.color && !cs.includes(o.color)) o.color = null;
  const needTarget = f.target || (s.R.sevenO && f.num && f.n === 7) || (o.side === 'flex' && ['fwtd2', 'fwd4'].includes(f.s));
  if (f.s === 'way') { if (!validTarget(s, pid, o.target)) return 'need-target'; }
  else if (needTarget && f.s !== 'wlink' && s.hands[pid].length > ids.length && !validTarget(s, pid, o.target)) return 'need-target';
  if (f.s === 'wlink') {
    const t = Array.isArray(o.targets) ? [...new Set(o.targets)] : [];
    if (t.length !== 2 || !t.every((x) => typeof x === 'string' && s.order.includes(x) && !s.dead.includes(x))) return 'need-targets';
    o.targets = t;
  }
  if (o.coin && (s.ed !== 'merciless' || !s.opt.exp || s.coins[pid]?.used || o.coin !== 'nomercy' || !f.d)) o.coin = null;
  apply(s, pid, ids, f, o, now, rng);
  return null;
}

function apply(s, pid, ids, f0, o, now, rng) {
  const h = s.hands[pid];
  const id = ids[ids.length - 1];
  const f = ids.length > 1 ? fOf(s, id) : f0;
  for (const x of ids) {
    takeFromHand(s, pid, x);
    s.disc.push(x);
    if (o.claim) s.claimOf[x] = o.claim; else if (s.claimOf[x]) delete s.claimOf[x];
  }
  const prevColor = s.color;
  s.plays++;
  s.drawn = null;
  if (o.coin) { s.coins[pid] = { used: true, side: 'nomercy' }; ev(s, 'coin', { pid, side: 'nomercy' }); }
  const ed = edOf(s);
  if (s.pile) {
    s.disc.pop();
    s.pile.ids.push(id);
    ev(s, 'play', { pid, k: face(s, id), pile: true });
    if (h.length === 1) s.uno = { pid, at: now, called: !!o.uno };
    if (!h.length && (continuing(s) ? out(s, pid, now) : (finish(s, pid, now), true))) return;
    goTo(s, nextOf(s, pid), now, rng);
    return;
  }
  if (f.wild && !f.nocolor) s.color = o.color || (ed.allWild ? s.color : bestColor(s, pid));
  else if (!f.wild) s.color = f.c;
  if (o.side === 'flex') {
    s.power[pid] = false;
    if (liveIds(s).every((x) => !s.power[x])) for (const x of s.order) s.power[x] = true;
  }
  ev(s, 'play', { pid, k: shownKey(s, id), ...(ids.length > 1 ? { n: ids.length, ks: ids.map((x) => shownKey(s, x)) } : {}), side: o.side || undefined, c: s.color });
  if (h.length === 1) s.uno = { pid, at: now, called: !!o.uno };
  else if (s.uno && s.uno.pid === pid) s.uno = null;
  const liarCard = !!o.claim;
  if (s.liar && s.liar.out && s.liar.by !== pid && s.hands[s.liar.by] && !s.hands[s.liar.by].length) { const L = s.liar; s.liar = null; if (out(s, L.by, now)) return; }
  if (liarCard) s.liar = { by: pid, id, claim: o.claim, at: now, out: !h.length, prevColor };
  if (!h.length && !liarCard && !continuing(s)) {
    s.closing = true;
    finalPenalty(s, pid, f, o, rng, ids.length);
    s.closing = false;
    finish(s, pid, now);
    return;
  }
  if (!h.length && !liarCard && out(s, pid, now)) return;
  const special = f.num ? ids.find((x) => fOf(s, x).x) ?? id : id;
  effect(s, pid, special, special === id ? f : fOf(s, special), o, now, rng, prevColor, ids);
}

function finalPenalty(s, pid, f, o, rng, count = 1) {
  const victim = nextOf(s, pid);
  if (victim === pid) return;
  const amt = (s.stack && s.stack.kind === 'd' ? s.stack.amt : 0) + (f.d && !f.hit ? f.d * count * (o.coin ? 2 : 1) : 0);
  if (f.hit || (s.stack && s.stack.kind === 'h')) { const n = (s.stack?.amt || 0) + (f.d || 0) * count; for (let i = 0; i < n; i++) if (press(s, victim, rng).length) break; }
  else if (amt) { give(s, victim, amt, rng); ev(s, 'take', { pid: victim, n: amt }); }
  if (f.until) drawUntil(s, victim, s.color, rng);
  s.stack = null;
}

function swapHands(s, a, b) {
  const t = s.hands[a];
  s.hands[a] = s.hands[b];
  s.hands[b] = t;
  if (s.uno && (s.uno.pid === a || s.uno.pid === b)) s.uno = null;
  for (const x of [a, b]) if (s.hands[x].length === 1) s.uno = { pid: x, at: Date.now(), called: false, grace: true };
  ev(s, 'swap', { pid: a, with: b });
}

function rotate(s) {
  const ids = liveIds(s);
  if (ids.length < 2) return;
  const hands = ids.map((id) => s.hands[id]);
  const to = ids.map((id) => nextOf(s, id));
  ids.forEach((id, i) => { s.hands[to[i]] = hands[i]; });
  if (s.uno) s.uno = null;
  ev(s, 'rotate', { dir: s.dir });
}

function doFlip(s) {
  s.side = 1 - s.side;
  s.disc.reverse();
  s.deck.reverse();
  const top = topF(s);
  s.color = top && !top.wild ? top.c : null;
  ev(s, 'flip', { side: s.side, c: s.color });
}

function discardColor(s, pid, color) {
  const ids = s.hands[pid].filter((x) => { const g = fOf(s, x); return !g.wild && g.c === color; });
  for (const x of ids) takeFromHand(s, pid, x);
  underTop(s, ids);
  if (ids.length) ev(s, 'discall', { pid, n: ids.length, c: color });
  return ids.length;
}

function checkOut(s, pid, now) {
  if (s.hands[pid] && !s.hands[pid].length && !s.dead.includes(pid) && !s.fin.includes(pid)) return out(s, pid, now);
  return false;
}

function pushDraw(s, pid, f, o, now, rng, victim, count = 1) {
  const v = f.d * count * (o.coin ? 2 : 1);
  const kind = f.hit ? 'h' : f.until ? 'u' : 'd';
  if (s.stack && s.stack.kind === kind && kind !== 'u') {
    s.stack.amt += v;
    s.stack.lvl = f.d;
    s.stack.n++;
    s.stack.by = pid;
    s.stack.chal = null;
    s.stack.src = face(s, topId(s));
  } else {
    const chal = f.chal && s.R.challenge && !s.R.wd4Any && !edOf(s).allWild && !f.flexSide
      ? { guilty: holdsColor(s, pid, s.lastPrev, null), prev: s.lastPrev, hand: s.hands[pid].map((x) => face(s, x)) } : null;
    s.stack = { kind, amt: v, lvl: f.d || 0, n: 1, by: pid, chal, src: face(s, topId(s)) };
  }
  s.stack.to = victim;
  ev(s, 'stack', { pid, to: victim, amt: s.stack.amt, kind });
  goTo(s, victim, now, rng);
}

function effect(s, pid, id, f, o, now, rng, prevColor, ids = [id]) {
  const ed = edOf(s);
  const R = s.R;
  const two = () => liveIds(s).filter((x) => x !== pid).length <= 1;
  const next = (k = 1) => nextOf(s, pid, k);
  const go = (x) => goTo(s, x, now, rng);
  const many = ids.length;
  const hop = (k) => (many > 1 && s.hands[pid].length && k >= liveIds(s).filter((x) => x !== pid).length ? pid : next(k + 1));
  const turnRound = () => { if (many % 2) s.dir *= -1; };
  s.lastPrev = prevColor;
  if (s.stack && s.stack.kind === 'd' && (f.s === 'skip' || f.s === 'rev') && R.deflect && !f.d) {
    if (f.s === 'rev') s.dir *= -1;
    const to = f.s === 'rev' ? next() : next(1);
    s.stack.to = to;
    ev(s, 'deflect', { pid, to, amt: s.stack.amt });
    go(to);
    return;
  }
  if (f.s === 'way' && s.stack) {
    const st = s.stack;
    s.stack = null;
    ev(s, 'way', { pid, to: o.target, amt: st.amt });
    if (st.kind === 'h') { for (let i = 0; i < st.amt; i++) if (press(s, o.target, rng).length) break; }
    else give(s, o.target, st.amt, rng);
    if (s.phase === 'play') go(next());
    return;
  }
  if (f.num) {
    if (f.x === 'f' && ed.flex) { s.power[pid] = !s.power[pid]; ev(s, 'power', { pid, on: s.power[pid] }); }
    if (R.sevenO && f.n === 7 && validTarget(s, pid, o.target) && s.hands[pid].length) swapHands(s, pid, o.target);
    if (R.sevenO && f.n === 0 && s.hands[pid].length) rotate(s);
    if (f.x === 's' && s.ed === 'spin') { openSpin(s, pid, now, next); return; }
    if (f.x === 'p' && ed.teams) {
      const m = mate(s, pid);
      const need = {};
      if (s.hands[pid].length) need[pid] = { to: m, n: 1 };
      if (s.hands[m].length) need[m] = { to: pid, n: 1 };
      if (Object.keys(need).length) { stage(s, 'pass', { need, picks: {}, next: next() }, GROUP_MS.pass, now); return; }
    }
    if (s.ed === 'rulemaker') {
      if (s.hrules[f.n] != null) { stage(s, 'race', { n: f.n, rule: s.hrules[f.n], taps: [], by: pid, next: next() }, GROUP_MS.race, now); return; }
      if (f.x === 'h' && Object.keys(s.hrules).length < 5 && s.hands[pid].length) { openChoose(s, pid, 'rule', 'new', { n: f.n, next: next() }, now); return; }
    }
    if (s.ed === 'merciless' && f.n === 10) { ev(s, 'again', { pid }); go(s.hands[pid].length ? pid : next()); return; }
    if (s.x2 && s.plays < 2 && s.hands[pid].length && !s.stack) {
      s.drawn = null;
      if (anyLegal(s, pid)) { s.turnId++; ev(s, 'x2', { pid }); return; }
    }
    go(next());
    return;
  }
  const flexSide = o.side === 'flex';
  switch (f.s) {
    case 'skip': go(hop(many)); return;
    case 'rev': turnRound(); go(two() ? next(2) : next()); return;
    case 'skipall': go(s.hands[pid].length ? pid : next()); return;
    case 'wskip': go(hop(many)); return;
    case 'wskip2': go(hop(many * 2)); return;
    case 'wrev': turnRound(); go(two() ? next(2) : next()); return;
    case 'flip': if (many % 2) doFlip(s); go(next()); return;
    case 'discall': if (ids.map((x) => discardColor(s, pid, fOf(s, x).c)).some(Boolean) && checkOut(s, pid, now)) return; go(next()); return;
    case 'wdiscall': if (discardColor(s, pid, s.color) && checkOut(s, pid, now)) return; go(next()); return;
    case 'trade':
    case 'wswap':
    case 'wfswap':
      if (validTarget(s, pid, o.target) && s.hands[pid].length) swapHands(s, pid, o.target);
      go(next());
      return;
    case 'wtd2': if (validTarget(s, pid, o.target)) { give(s, o.target, 2 * many, rng); ev(s, 'take', { pid: o.target, n: 2 * many }); } go(next()); return;
    case 'd1': case 'd2': case 'd4': case 'd5': case 'wd2': case 'wd4': case 'wd2a': case 'wd4a': case 'wd6': case 'wd10': case 'hit1': case 'hit2':
      pushDraw(s, pid, f, o, now, rng, next(), many);
      return;
    case 'wrd4': case 'wrd8':
      turnRound();
      pushDraw(s, pid, f, o, now, rng, next(), many);
      return;
    case 'wdc': pushDraw(s, pid, f, o, now, rng, next(), many); return;
    case 'fd2':
      if (flexSide) { for (const x of liveIds(s)) if (x !== pid) give(s, x, 1, rng); ev(s, 'allDraw', { pid, n: 1 }); go(next()); return; }
      pushDraw(s, pid, f, o, now, rng, next(), many);
      return;
    case 'frev': turnRound(); go(flexSide ? next(2) : two() ? next(2) : next()); return;
    case 'fskip': go(flexSide ? (s.hands[pid].length ? pid : next()) : hop(many)); return;
    case 'fwalld': if (flexSide) { for (const x of liveIds(s)) if (x !== pid) give(s, x, 2, rng); ev(s, 'allDraw', { pid, n: 2 }); } go(next()); return;
    case 'fwtd2': if (flexSide && validTarget(s, pid, o.target)) { give(s, o.target, 2, rng); ev(s, 'take', { pid: o.target, n: 2 }); } go(next()); return;
    case 'fwd4':
      if (flexSide) { if (validTarget(s, pid, o.target)) { give(s, o.target, 4, rng); ev(s, 'take', { pid: o.target, n: 4 }); } go(next()); return; }
      pushDraw(s, pid, f, o, now, rng, next(), many);
      return;
    case 'wallflip': for (const x of s.order) s.power[x] = !s.power[x]; ev(s, 'allflip', { pid }); go(next()); return;
    case 'wroul': { const v = next(); openChoose(s, v, 'color', 'roul', { by: pid, next: null }, now); return; }
    case 'wfinal': {
      const k = s.hands[pid].filter((x) => !fOf(s, x).num).length;
      const v = next();
      ev(s, 'final', { pid, n: k, hand: s.hands[pid].map((x) => face(s, x)) });
      if (k >= 7) { give(s, v, 25, rng); for (const x of liveIds(s)) if (x !== pid && x !== v) give(s, x, 5, rng); }
      else give(s, v, k, rng);
      if (s.phase === 'play') go(nextOf(s, v));
      return;
    }
    case 'wsudden': for (const x of liveIds(s)) { const need = Math.min(24, outAt(s.R) - 1) - s.hands[x].length; if (need > 0) give(s, x, need, rng); } ev(s, 'sudden', { pid }); if (s.phase === 'play') go(next()); return;
    case 'wallhit': for (const x of liveIds(s)) if (x !== pid) press(s, x, rng); go(next()); return;
    case 'whitfire': { const v = next(); stage(s, 'press', { pid: v, left: 99, mode: 'fire', next: nextOf(s, v) }, turnMs(s), now); s.turn = v; return; }
    case 'watk':
      if (s.opt.gen === 'g2') { for (let i = 0; i < 2 * many; i++) { const got = press(s, o.target, rng); if (got.length) break; } go(next()); return; }
      pushDraw(s, pid, f, o, now, rng, o.target, many);
      return;
    case 'point': stage(s, 'point', { by: pid, picks: {}, next: next() }, GROUP_MS.point, now); return;
    case 'dare': case 'wdare': { const v = next(); openChoose(s, v, 'dare', 'dare', { by: pid, dare: id % DARES, next: nextOf(s, v) }, now); return; }
    case 'show': {
      const v = next();
      if (v === pid) { go(next()); return; }
      stage(s, 'duel', { a: pid, b: v, n: 1 + Math.floor(rng() * 4), goAt: now + 1500 + Math.floor(rng() * 2500), taps: {}, next: next() }, GROUP_MS.duel, now);
      return;
    }
    case 'wteam': {
      const m = mate(s, pid);
      ev(s, 'team', { pid, to: m });
      if (live(s, m) && m !== pid) {
        s.turn = m;
        if (anyLegal(s, m)) { s.teamPlay = pid; go(m); return; }
        give(s, pid, 2, rng);
        ev(s, 'take', { pid, n: 2 });
        go(nextOf(s, m));
        return;
      }
      go(next());
      return;
    }
    case 'wtd4': { const v = next(); give(s, v, 2 * many, rng); give(s, mate(s, v), 2 * many, rng); ev(s, 'teamDraw', { pid: v, also: mate(s, v), n: 2 * many }); if (s.phase === 'play') go(nextOf(s, v)); return; }
    case 'wpile': {
      const ids = [];
      for (let i = 0; i < 20; i++) { const c = drawOne(s, rng); if (c == null) break; ids.push(c); if (!fOf(s, c).wild) break; }
      const last = ids.length ? fOf(s, ids[ids.length - 1]) : null;
      const color = last && !last.wild ? last.c : s.color;
      s.pile = { color, ids };
      s.color = color;
      ev(s, 'pile', { pid, c: color, n: ids.length });
      go(next());
      return;
    }
    case 'wlink': s.link = o.targets.slice(0, 2); ev(s, 'link', { pid, a: s.link[0], b: s.link[1] }); go(next()); return;
    case 'down1': case 'down2': { const n = (f.s === 'down1' ? 1 : 2) * many; for (const x of liveIds(s)) if (x !== pid) give(s, x, n, rng); ev(s, 'allDraw', { pid, n }); if (s.phase === 'play') go(next()); return; }
    case 'item': kartItem(s, pid, now, rng); return;
    case 'wrule':
      if (Object.keys(s.hrules).length) { openChoose(s, pid, 'rule', 'change', { next: next() }, now); return; }
      go(next());
      return;
    case 'wlchal': {
      const others = liveIds(s).filter((x) => x !== pid);
      if (!others.length) { go(next()); return; }
      stage(s, 'lchal', { by: pid, color: s.color, step: 'put', puts: {}, need: others, next: next() }, GROUP_MS.lchal, now);
      return;
    }
    case 'ohana': {
      for (const x of liveIds(s)) {
        const h = s.hands[x];
        if (h.length > 4) { const drop = shuffle(h.slice(), rng).slice(0, h.length - 4); for (const d of drop) takeFromHand(s, x, d); underTop(s, drop); }
        else if (h.length < 4) give(s, x, 4 - h.length, rng);
      }
      ev(s, 'ohana', { pid });
      if (s.phase === 'play') go(next());
      return;
    }
    default:
      if (f.wild && f.x === 's' && s.ed === 'spin') { openSpin(s, pid, now, next); return; }
      go(next());
  }
}

function kartItem(s, pid, now, rng) {
  const c = drawOne(s, rng);
  const nxt = nextOf(s, pid);
  if (c == null) { goTo(s, nxt, now, rng); return; }
  s.disc.push(c);
  const f = fOf(s, c);
  const item = itemOf(c);
  s.color = f.wild ? bestColor(s, pid) : f.c;
  ev(s, 'item', { pid, k: face(s, c), item });
  switch (item) {
    case 'mushroom': goTo(s, pid, now, rng); return;
    case 'banana': { const prev = s.prevTurn; if (prev && prev !== pid && s.hands[prev] && !s.dead.includes(prev)) give(s, prev, 2, rng); if (s.phase === 'play') goTo(s, nxt, now, rng); return; }
    case 'shell': openChoose(s, pid, 'target', 'shell', { next: nxt }, now); return;
    case 'lightning': for (const x of liveIds(s)) if (x !== pid) give(s, x, 1, rng); if (s.phase === 'play') goTo(s, live(s, pid) ? pid : nxt, now, rng); return;
    case 'bomb': give(s, pid, 2, rng); if (s.phase !== 'play') return; if (!live(s, pid)) { goTo(s, nxt, now, rng); return; } openChoose(s, pid, 'color', 'bomb', { next: nxt }, now); return;
    default: goTo(s, nxt, now, rng);
  }
}

function openSpin(s, pid, now, next) {
  if (s.opt.wheel === '2005') {
    const v = next();
    if (v === pid) { goTo(s, next(2), now); return; }
    s.turn = v;
    stage(s, 'spin', { pid: v, by: pid, wheel: '2005', next: nextOf(s, v) }, turnMs(s), now);
    return;
  }
  stage(s, 'spin', { pid, wheel: '2024', next: next() }, turnMs(s), now);
}

export function spin(s, pid, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'spin' || s.pend.pid !== pid) return 'not-now';
  const pd = s.pend;
  const list = pd.wheel === '2005' ? WHEEL_2005 : WHEEL_2024;
  const res = list[Math.floor(rng() * list.length)];
  ev(s, 'spin', { pid, res, wheel: pd.wheel });
  s.x2 = false;
  const next = pd.next;
  const go = (x) => goTo(s, x, now, rng);
  switch (res) {
    case 'r': case 'b': case 'g': case 'y': drawUntil(s, pid, res, rng); go(next); return null;
    case 'wildColor': openChoose(s, pid, 'color', 'spinDraw', { next }, now); return null;
    case 'discColor': openChoose(s, pid, 'color', 'spinDisc', { next, bottom: pd.wheel === '2024' }, now); return null;
    case 'swap': openChoose(s, pid, 'target', 'spinSwap', { next }, now); return null;
    case 'x2': s.x2 = true; go(next); return null;
    case 'almost': if (s.hands[pid].length > 2) { openChoose(s, pid, 'cards', 'almost', { n: s.hands[pid].length - 2, next }, now); return null; } go(next); return null;
    case 'discNum': openChoose(s, pid, 'number', 'spinNum', { next }, now); return null;
    case 'drawStar': {
      let n = 0;
      for (let i = 0; i < 100; i++) { const c = drawOne(s, rng); if (c == null) break; s.hands[pid].push(c); n++; const f = fOf(s, c); if (f.wild || (f.num && f.n >= 6)) break; }
      afterGain(s, pid, n, rng, 'star');
      ev(s, 'take', { pid, n });
      go(next);
      return null;
    }
    case 'show': s.shown = { pid, keys: s.hands[pid].map((x) => face(s, x)), until: now + 9000 }; go(next); return null;
    case 'tour': {
      const ids = liveIds(s);
      const hands = shuffle(ids.map((x) => s.hands[x]), rng);
      ids.forEach((x, i) => { s.hands[x] = hands[i]; });
      s.uno = null;
      go(next);
      return null;
    }
    case 'draw2': for (const x of liveIds(s)) if (x !== pid) give(s, x, 2, rng); if (s.phase === 'play') go(next); return null;
    case 'unoSpin': stage(s, 'race', { n: null, spin: true, taps: [], by: pid, next }, GROUP_MS.race, now); return null;
    default: go(next); return null;
  }
}

function openChoose(s, pid, kind, why, extra, now) {
  stage(s, 'choose', { pid, kind, why, ...extra }, turnMs(s), now);
}

export function choose(s, pid, val, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'choose' || s.pend.pid !== pid) return 'not-now';
  const pd = s.pend;
  const go = (x) => goTo(s, x, now, rng);
  const cs = colorsOf(s);
  switch (pd.kind) {
    case 'color': if (!cs.includes(val)) return 'need-color'; break;
    case 'target': if (!validTarget(s, pid, val)) return 'need-target'; break;
    case 'number': if (!Number.isInteger(val) || val < 0 || val > 10) return 'bad'; break;
    case 'cards': {
      if (!Array.isArray(val)) return 'bad';
      const ids = [...new Set(val.map(Number))].filter((x) => s.hands[pid].includes(x));
      const need = Math.min(pd.n, s.hands[pid].length);
      if (ids.length !== need) return 'pick-' + need;
      val = ids;
      break;
    }
    case 'dare': if (!['draw', 'dare'].includes(val)) return 'bad'; break;
    case 'rule': if (typeof val !== 'object' || !val) return 'bad'; break;
    default: return 'bad';
  }
  switch (pd.why) {
    case 'roul': s.color = val; ev(s, 'roul', { pid, c: val }); drawUntil(s, pid, val, rng); if (s.phase === 'play') go(nextOf(s, pid)); return null;
    case 'bomb': s.color = val; ev(s, 'color', { pid, c: val }); go(pd.next); return null;
    case 'spinDraw': drawUntil(s, pid, val, rng); if (s.phase === 'play') go(pd.next); return null;
    case 'spinDisc': {
      const ids = s.hands[pid].filter((x) => { const g = fOf(s, x); return !g.wild && g.c === val; });
      for (const x of ids) takeFromHand(s, pid, x);
      if (pd.bottom) s.disc.unshift(...ids); else underTop(s, ids);
      ev(s, 'discall', { pid, n: ids.length, c: val });
      if (checkOut(s, pid, now)) return null;
      go(pd.next);
      return null;
    }
    case 'spinNum': {
      const ids = s.hands[pid].filter((x) => fOf(s, x).num && fOf(s, x).n === val);
      for (const x of ids) takeFromHand(s, pid, x);
      underTop(s, ids);
      ev(s, 'discnum', { pid, n: ids.length, v: val });
      if (checkOut(s, pid, now)) return null;
      go(pd.next);
      return null;
    }
    case 'spinSwap': swapHands(s, pid, val); go(pd.next); return null;
    case 'rowAdd': {
      for (const x of val) { takeFromHand(s, pid, x); s.row.push(x); }
      ev(s, 'rowAdd', { pid, ks: val.map((x) => face(s, x)) });
      if (!s.hands[pid].length) { finish(s, pid, now); return null; }
      if (s.hands[pid].length <= 2) s.uno = { pid, at: now, called: false, grace: true };
      go(pd.next);
      return null;
    }
    case 'shell': give(s, val, 1, rng); ev(s, 'take', { pid: val, n: 1, why: 'shell' }); if (s.phase === 'play') go(pd.next); return null;
    case 'almost':
    case 'unoSpin':
      for (const x of val) takeFromHand(s, pid, x);
      underTop(s, val);
      ev(s, 'shed', { pid, n: val.length });
      if (checkOut(s, pid, now)) return null;
      go(pd.next);
      return null;
    case 'dare':
      if (val === 'draw') { give(s, pid, 2, rng); ev(s, 'take', { pid, n: 2, why: 'dare' }); if (s.phase === 'play') go(pd.next); return null; }
      ev(s, 'dareGo', { pid, dare: pd.dare });
      stage(s, 'vote', { pid, dare: pd.dare, votes: {}, next: pd.next }, GROUP_MS.vote, now);
      return null;
    case 'new': {
      const text = cleanRule(val);
      if (!text) return 'bad';
      s.hrules[pd.n] = text;
      ev(s, 'rule', { pid, v: pd.n, rule: text });
      go(pd.next);
      return null;
    }
    case 'change': {
      const n = Number(val.n);
      const text = cleanRule(val);
      if (s.hrules[n] == null || !text) return 'bad';
      s.hrules[n] = text;
      ev(s, 'rule', { pid, v: n, rule: text, change: true });
      go(pd.next);
      return null;
    }
    default: return 'bad';
  }
}

function cleanRule(v) {
  if (Number.isInteger(v.id) && v.id >= 0 && v.id < HOUSE_RULE_IDS) return { id: v.id };
  if (typeof v.text === 'string' && v.text.trim()) return { text: v.text.trim().slice(0, 80) };
  return null;
}

function press(s, pid, rng) {
  if (!s.hands[pid] || s.dead.includes(pid)) return [];
  const tp = TEMPER[s.opt.temper] || TEMPER.classic;
  const p = Math.min(0.9, tp.base + tp.inc * s.launch.k);
  if (rng() < p) {
    s.launch.k = 0;
    const r = rng();
    let n = r < 0.55 ? 1 + (rng() < 0.5 ? 1 : 0) : r < 0.85 ? 3 + Math.floor(rng() * 3) : 6 + Math.floor(rng() * 7);
    n = Math.max(1, Math.round(n * tp.mult));
    const got = give(s, pid, n, rng, 'press');
    ev(s, 'press', { pid, n: got.length });
    return got;
  }
  s.launch.k++;
  ev(s, 'press', { pid, n: 0 });
  return [];
}

export function pressAct(s, pid, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'press' || s.pend.pid !== pid) return 'not-now';
  const pd = s.pend;
  const got = press(s, pid, rng);
  if (s.phase !== 'play') return null;
  pd.left--;
  s.turnId++;
  if (got.length || pd.left <= 0 || s.dead.includes(pid)) goTo(s, pd.next, now, rng);
  return null;
}

function take(s, pid, now, rng) {
  const st = s.stack;
  s.stack = null;
  if (!st) return;
  if (st.kind === 'h') {
    s.turn = pid;
    stage(s, 'press', { pid, left: st.amt, mode: 'count', next: nextOf(s, pid) }, turnMs(s), now);
    return;
  }
  if (st.kind === 'u') drawUntil(s, pid, s.color, rng);
  else { const got = give(s, pid, st.amt, rng); ev(s, 'take', { pid, n: got.length }); }
  if (s.phase === 'play') goTo(s, nextOf(s, pid), now, rng);
}

export function draw(s, pid, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'act' || s.turn !== pid) return 'not-now';
  const ed = edOf(s);
  if (ed.dos) return dosDraw(s, pid, now, rng);
  if (s.stack) { take(s, pid, now, rng); return null; }
  if (s.pile) { takePile(s, pid, now); return null; }
  if (s.drawn != null || s.plays) return 'already';
  if (ed.launcher) {
    press(s, pid, rng);
    if (s.phase === 'play') goTo(s, nextOf(s, pid), now, rng);
    return null;
  }
  let got = null;
  if (s.R.draw === 'match') {
    let n = 0;
    for (let i = 0; i < 200; i++) {
      const c = drawOne(s, rng);
      if (c == null) break;
      s.hands[pid].push(c);
      n++;
      if (full(s, pid)) break;
      if (legal(s, pid, c, autoOpts(s, pid, c))) { got = c; break; }
    }
    afterGain(s, pid, n, rng, 'draw');
    ev(s, 'draw', { pid, n });
    if (s.phase !== 'play') return null;
    if (!live(s, pid)) { goTo(s, nextOf(s, pid), now, rng); return null; }
    if (got == null) { goTo(s, nextOf(s, pid), now, rng); return null; }
  } else {
    const g = give(s, pid, 1, rng, 'draw');
    ev(s, 'draw', { pid, n: g.length });
    if (s.phase !== 'play') return null;
    if (!live(s, pid)) { goTo(s, nextOf(s, pid), now, rng); return null; }
    got = g[0];
    const ok = got != null && legal(s, pid, got, autoOpts(s, pid, got));
    if (!ok && (!s.R.drawPlay || got == null)) { goTo(s, nextOf(s, pid), now, rng); return null; }
  }
  if (s.R.force && got != null && legal(s, pid, got, autoOpts(s, pid, got))) { play(s, pid, { id: got, ...autoOpts(s, pid, got) }, now, rng); return null; }
  s.drawn = got;
  s.turnId++;
  return null;
}

function takePile(s, pid, now) {
  const p = s.pile;
  s.pile = null;
  s.hands[pid].push(...p.ids);
  afterGain(s, pid, p.ids.length, Math.random, 'pile');
  ev(s, 'pileTake', { pid, n: p.ids.length });
  s.color = p.color;
  s.turnId++;
  if (s.phase === 'play' && !live(s, pid)) goTo(s, nextOf(s, pid), now);
}

export function pass(s, pid, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'act' || s.turn !== pid) return 'not-now';
  if (edOf(s).dos) return dosPass(s, pid, now, rng);
  if (s.drawn == null && !s.plays) return 'draw-first';
  goTo(s, nextOf(s, pid), now, rng);
  return null;
}

export function challenge(s, pid, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'act' || !chalOk(s, pid)) return 'not-now';
  const st = s.stack;
  s.stack = null;
  const by = st.by;
  s.peek = { to: pid, of: by, keys: st.chal.hand, until: now + 8000 };
  ev(s, 'challenge', { pid, by, guilty: st.chal.guilty });
  if (st.chal.guilty) {
    if (st.kind === 'u') drawUntil(s, by, s.color, rng);
    else give(s, by, st.amt, rng);
    if (s.phase === 'play') goTo(s, live(s, pid) ? pid : nextOf(s, pid), now, rng);
    return null;
  }
  if (st.kind === 'u') drawUntil(s, pid, s.color, rng, 2);
  else give(s, pid, st.amt + 2, rng);
  if (s.phase === 'play') goTo(s, nextOf(s, pid), now, rng);
  return null;
}

export function callUno(s, pid, now = Date.now()) {
  if (s.phase !== 'play' || !s.uno) return 'not-now';
  if (s.uno.pid !== pid && !(edOf(s).teams && mate(s, s.uno.pid) === pid)) return 'not-now';
  if (s.uno.called) return null;
  s.uno.called = true;
  ev(s, 'call', { pid: s.uno.pid, by: pid });
  return null;
}

export function catchUno(s, pid, target, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || !s.uno || s.uno.pid !== target || s.uno.called || pid === target || !s.hands[pid] || s.dead.includes(pid)) return 'not-now';
  if (now - s.uno.at > UNO_MS + (s.uno.grace ? 2000 : 0)) return 'too-late';
  s.uno = null;
  ev(s, 'caught', { pid: target, by: pid });
  if (edOf(s).launcher) { for (let i = 0; i < 2; i++) if (press(s, target, rng).length) break; }
  else give(s, target, s.R.penalty || 2, rng);
  if (s.phase === 'play' && s.turn === target && !live(s, target) && s.stage === 'act') goTo(s, nextOf(s, target), now, rng);
  return null;
}

export function useCoin(s, pid, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.ed !== 'merciless' || !s.opt.exp || s.coins[pid]?.used) return 'not-now';
  if (s.stage !== 'act' || s.turn !== pid) return 'not-your-turn';
  s.coins[pid] = { used: true, side: 'mercy' };
  const h = s.hands[pid].splice(0);
  s.disc.unshift(...h);
  ev(s, 'coin', { pid, side: 'mercy', n: h.length });
  give(s, pid, 7, rng);
  if (s.stack) s.stack = null;
  if (s.phase === 'play') goTo(s, nextOf(s, pid), now, rng);
  return null;
}

export function liarCall(s, pid, now = Date.now(), rng = Math.random) {
  const L = s.liar;
  if (s.phase !== 'play' || !L || L.by === pid || !s.hands[pid] || s.dead.includes(pid)) return 'not-now';
  if (now - L.at > LIAR_MS) return 'too-late';
  const real = face(s, L.id);
  const honest = real.split(':').slice(0, 2).join(':') === L.claim.split(':').slice(0, 2).join(':');
  ev(s, 'liar', { pid, by: L.by, honest, real });
  if (honest) {
    give(s, pid, 1, rng);
    s.liar = null;
    if (L.out && s.phase === 'play') out(s, L.by, now);
    return null;
  }
  s.liar = null;
  const wasTop = topId(s) === L.id;
  const i = s.disc.indexOf(L.id);
  if (i >= 0) s.disc.splice(i, 1);
  delete s.claimOf[L.id];
  s.hands[L.by].push(L.id);
  if (wasTop && L.prevColor != null) s.color = L.prevColor;
  if (s.stack && s.stack.by === L.by && s.stack.n === 1 && s.stage === 'act') { s.stack = null; s.turnId++; }
  give(s, L.by, 1, rng);
  if (s.uno && s.uno.pid === L.by) s.uno = null;
  return null;
}

export function tap(s, pid, val, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || !s.pend || !s.hands[pid] || s.dead.includes(pid)) return 'not-now';
  const pd = s.pend;
  if (s.stage === 'race') {
    if (pd.taps.includes(pid)) return null;
    pd.taps.push(pid);
    s.turnId++;
    if (pd.spin) { endRace(s, now, rng, pid); return null; }
    if (liveIds(s).every((x) => pd.taps.includes(x))) endRace(s, now, rng);
    return null;
  }
  if (s.stage === 'vote') {
    if (pid === pd.pid || !['ok', 'no'].includes(val)) return 'bad';
    pd.votes[pid] = val;
    s.turnId++;
    if (liveIds(s).filter((x) => x !== pd.pid).every((x) => pd.votes[x])) endVote(s, now, rng);
    return null;
  }
  if (s.stage === 'point') {
    if (!live(s, pid) || !validTarget(s, pid, val)) return 'need-target';
    pd.picks[pid] = val;
    s.turnId++;
    if (liveIds(s).every((x) => pd.picks[x])) endPoint(s, now, rng);
    return null;
  }
  if (s.stage === 'duel') {
    if (pid !== pd.a && pid !== pd.b) return 'not-now';
    if (pd.taps[pid]) return null;
    pd.taps[pid] = now;
    if (now < pd.goAt) { endDuel(s, now, rng, pid === pd.a ? pd.a : pd.b, true); return null; }
    endDuel(s, now, rng, pid === pd.a ? pd.b : pd.a, false);
    return null;
  }
  return 'not-now';
}

function endRace(s, now, rng, winner = null) {
  const pd = s.pend;
  if (pd.spin) {
    const w = winner || pd.taps[0];
    if (w && s.hands[w].length) { openChoose(s, w, 'cards', 'unoSpin', { n: 1, next: nextOf(s, w) }, now); return; }
    goTo(s, pd.next, now, rng);
    return;
  }
  const ids = liveIds(s);
  const missed = ids.filter((x) => !pd.taps.includes(x));
  const losers = missed.length ? missed : pd.taps.length ? [pd.taps[pd.taps.length - 1]] : [];
  ev(s, 'raceEnd', { losers, v: pd.n });
  for (const x of losers) give(s, x, 1, rng);
  if (s.phase === 'play') goTo(s, pd.next, now, rng);
}

function endVote(s, now, rng) {
  const pd = s.pend;
  const v = Object.values(pd.votes);
  const fail = v.filter((x) => x === 'no').length > v.filter((x) => x === 'ok').length;
  ev(s, 'dareEnd', { pid: pd.pid, ok: !fail });
  if (fail) give(s, pd.pid, 2, rng);
  if (s.phase === 'play') goTo(s, pd.next, now, rng);
}

function endPoint(s, now, rng) {
  const pd = s.pend;
  const ids = liveIds(s);
  for (const x of ids) if (!pd.picks[x]) { const o = ids.filter((y) => y !== x); pd.picks[x] = o[Math.floor(rng() * o.length)]; }
  const cnt = {};
  for (const x of ids) cnt[pd.picks[x]] = (cnt[pd.picks[x]] || 0) + 1;
  s.link = null;
  ev(s, 'pointEnd', { picks: { ...pd.picks }, cnt });
  for (const x of s.order) if (cnt[x]) give(s, x, Math.min(5, cnt[x]), rng);
  if (s.phase === 'play') goTo(s, pd.next, now, rng);
}

function endDuel(s, now, rng, loser, early) {
  const pd = s.pend;
  ev(s, 'duelEnd', { loser, early, n: pd.n, a: pd.a, b: pd.b });
  if (loser) give(s, loser, pd.n, rng);
  if (s.phase === 'play') goTo(s, pd.next, now, rng);
}

export function passCards(s, pid, ids, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'pass' || !s.pend.need[pid] || s.pend.picks[pid]) return 'not-now';
  const need = s.pend.need[pid];
  const pick = [...new Set((ids || []).map(Number))].filter((x) => s.hands[pid].includes(x));
  const n = Math.min(need.n, s.hands[pid].length);
  if (pick.length !== n) return 'pick-' + n;
  s.pend.picks[pid] = pick;
  s.turnId++;
  if (Object.keys(s.pend.need).every((x) => s.pend.picks[x])) endPass(s, now, rng);
  return null;
}

function endPass(s, now, rng) {
  const pd = s.pend;
  for (const [from, ids] of Object.entries(pd.picks)) for (const x of ids) takeFromHand(s, from, x);
  for (const [from, ids] of Object.entries(pd.picks)) { s.hands[pd.need[from].to].push(...ids); ev(s, 'passed', { pid: from, to: pd.need[from].to, n: ids.length }); }
  for (const id of s.order) if (s.uno && s.uno.pid === id && s.hands[id].length !== 1) s.uno = null;
  goTo(s, pd.next, now, rng);
}

export function lchalPut(s, pid, id, claim, now = Date.now(), rng = Math.random) {
  const pd = s.pend;
  if (s.phase !== 'play' || s.stage !== 'lchal' || pd.step !== 'put' || !pd.need.includes(pid) || pd.puts[pid]) return 'not-now';
  id = Number(id);
  if (!s.hands[pid].includes(id)) return 'no-card';
  const n = Number(claim);
  if (!Number.isInteger(n) || n < 0 || n > 9) return 'bad';
  pd.puts[pid] = { id, claim: `${pd.color}:${n}` };
  s.turnId++;
  if (allPut(s)) toPick(s, now);
  return null;
}
const allPut = (s) => s.pend.need.every((x) => s.pend.puts[x] || !s.hands[x].length);
function toPick(s, now) {
  s.pend.step = 'pick';
  s.deadline = s.settings.timer ? now + turnMs(s) : 0;
  s.turnId++;
}

export function lchalPick(s, pid, list, now = Date.now(), rng = Math.random) {
  const pd = s.pend;
  if (s.phase !== 'play' || s.stage !== 'lchal' || pd.step !== 'pick' || pd.by !== pid) return 'not-now';
  const order = pd.need.filter((x) => pd.puts[x] && !s.dead.includes(x));
  const sus = new Set((list || []).filter((x) => order.includes(x)));
  const results = {};
  let stopped = false;
  const under = [];
  for (const x of order) {
    const put = pd.puts[x];
    if (!stopped && sus.has(x)) {
      const real = face(s, put.id);
      const honest = real.split(':').slice(0, 2).join(':') === put.claim;
      results[x] = honest ? 'true' : 'lie';
      if (honest) { stopped = true; under.push(x); }
      else give(s, x, 1, rng);
    } else { results[x] = 'safe'; under.push(x); }
  }
  for (const x of under) { takeFromHand(s, x, pd.puts[x].id); underTop(s, [pd.puts[x].id]); }
  ev(s, 'lchalEnd', { by: pid, results });
  const outs = under.filter((x) => !s.hands[x].length);
  if (outs.length && s.phase === 'play') { for (const x of outs) if (out(s, x, now)) return null; }
  if (s.phase === 'play') goTo(s, pd.next, now, rng);
  return null;
}

function dosTop(s, p) {
  return fOf(s, s.piles[p][s.piles[p].length - 1]);
}

function cardVal(f, as) {
  if (f.s === 'wdos') return { n: 2, c: as?.c };
  if (f.s === 'wnum') return { n: as?.n, c: f.c };
  if (f.num) return { n: f.n, c: f.c };
  return null;
}

export function dosCheck(s, pid, plays) {
  if (!Array.isArray(plays) || !plays.length || plays.length > (s.row ? s.row.length : 2)) return 'bad';
  const used = new Set();
  const seen = new Set();
  const cs = colorsOf(s);
  let total = 0;
  for (const pl of plays) {
    const at = Number(pl.p);
    const ids = (pl.ids || []).map(Number);
    if (used.has(at) || !ids.length || ids.length > 2) return 'bad';
    used.add(at);
    for (const x of ids) { if (seen.has(x) || !s.hands[pid].includes(x)) return 'no-card'; seen.add(x); }
    total += ids.length;
    const fs = ids.map((x) => fOf(s, x));
    const as = pl.as || [];
    for (let i = 0; i < fs.length; i++) {
      if (fs[i].s === 'wdos' && !cs.includes(as[i]?.c)) return 'need-color';
      if (fs[i].s === 'wnum' && !(as[i]?.n >= 1 && as[i]?.n <= 10)) return 'need-number';
      if (fs[i].s === 'wplay2' && !cs.includes(as[i]?.c)) return 'need-color';
    }
    if (s.row) {
      if (at < 0 || at >= s.row.length) return 'bad';
      const rf = fOf(s, s.row[at]);
      const rv = rf.s === 'wdos' ? { n: 2, c: null } : rf.s === 'wnum' ? { n: Number(pl.rn), c: rf.c } : { n: rf.n, c: rf.c };
      if (rf.s === 'wnum' && !(rv.n >= 1 && rv.n <= 10)) return 'need-number';
      const vals = fs.map((f, i) => cardVal(f, as[i]));
      if (vals.some((v) => !v)) return 'illegal';
      const sum = vals.reduce((a, v) => a + v.n, 0);
      if (sum !== rv.n) return 'illegal';
    } else {
      if (at !== 0 && at !== 1) return 'bad';
      const top = dosTop(s, at);
      if (fs.length === 1) {
        const f = fs[0];
        if (f.wild) continue;
        const ok = f.c === s.pc[at] || (f.num && top.num && f.n === top.n) || (!f.num && !top.num && f.s === top.s);
        if (!ok) return 'illegal';
      } else {
        const vals = fs.map((f, i) => cardVal(f, as[i]));
        if (vals.some((v) => !v) || !top.num) return 'illegal';
        if (vals[0].c !== vals[1].c) return 'illegal';
        if (vals[0].n + vals[1].n !== top.n) return 'illegal';
      }
    }
  }
  if (s.drawn != null && !s.R.drawPlay && !plays.some((pl) => (pl.ids || []).map(Number).includes(s.drawn))) return 'only-drawn';
  if (s.need2 === pid && total < 2) return 'need-two';
  if (s.R.noFinishAction && total === s.hands[pid].length && plays.some((pl) => pl.ids.some((x) => !fOf(s, Number(x)).num && fOf(s, Number(x)).s !== 'wdos'))) return 'illegal';
  return null;
}

export function dosPlay(s, pid, plays, o = {}, now = Date.now(), rng = Math.random) {
  if (s.phase !== 'play' || s.stage !== 'act' || s.turn !== pid || !edOf(s).dos) return 'not-now';
  const err = dosCheck(s, pid, plays);
  if (err) return err;
  const others = () => liveIds(s).filter((x) => x !== pid);
  let draws = 0;
  let skip = false;
  let rev = 0;
  let need2 = false;
  let bonus = 0;
  const row = s.row ? s.row.slice() : null;
  const usedRow = [];
  for (const pl of plays) {
    const ids = pl.ids.map(Number);
    const fs = ids.map((x) => fOf(s, x));
    const as = pl.as || [];
    for (const x of ids) takeFromHand(s, pid, x);
    if (row) {
      const rid = row[pl.p];
      usedRow.push(pl.p);
      const rf = fOf(s, rid);
      const vals = fs.map((f, i) => cardVal(f, as[i]));
      const rc = rf.s === 'wdos' ? vals[0].c : rf.c;
      const colorMatch = vals.every((v) => v.c === rc);
      if (colorMatch && ids.length === 1) bonus++;
      if (colorMatch && ids.length === 2) { bonus++; for (const x of others()) give(s, x, 1, rng); ev(s, 'allDraw', { pid, n: 1 }); }
      s.disc.push(rid, ...ids);
      ev(s, 'dosMatch', { pid, ks: ids.map((x) => face(s, x)), on: face(s, rid), color: colorMatch });
    } else {
      s.piles[pl.p].push(...ids);
      const last = fs[fs.length - 1];
      if (fs.length === 2) s.pc[pl.p] = cardVal(fs[0], as[0]).c;
      else if (last.wild) s.pc[pl.p] = as[0]?.c || bestColor(s, pid);
      else s.pc[pl.p] = last.c;
      for (const f of fs) {
        if (f.s === 'd2') { draws += 2; skip = true; }
        if (f.s === 'skip') skip = true;
        if (f.s === 'rev') rev++;
        if (f.s === 'wplay2') need2 = true;
      }
      ev(s, 'dosPlay', { pid, p: pl.p, ks: ids.map((x) => face(s, x)), c: s.pc[pl.p] });
    }
  }
  s.need2 = null;
  s.drawn = null;
  if (row) {
    s.row = row.filter((_, i) => !usedRow.includes(i));
    while (s.row.length < 2) { const c = drawOne(s, rng); if (c == null) break; s.row.push(c); }
  }
  const h = s.hands[pid];
  if (h.length > 0 && h.length <= 2) s.uno = { pid, at: now, called: !!o.uno };
  if (!h.length) { finish(s, pid, now); return null; }
  if (s.phase !== 'play') return null;
  if (row) {
    if (bonus) { openChoose(s, pid, 'cards', 'rowAdd', { n: Math.min(bonus, h.length), next: nextOf(s, pid) }, now); return null; }
    goTo(s, nextOf(s, pid), now, rng);
    return null;
  }
  if (rev % 2) s.dir *= -1;
  const two = liveIds(s).length === 2;
  let v = nextOf(s, pid);
  if (draws) { give(s, v, draws, rng); ev(s, 'take', { pid: v, n: draws }); }
  if (s.phase !== 'play') return null;
  if (skip || (rev % 2 && two)) v = nextOf(s, v);
  if (need2) s.need2 = v;
  goTo(s, v, now, rng);
  return null;
}

function dosDraw(s, pid, now, rng) {
  if (s.need2 === pid) {
    s.need2 = null;
    give(s, pid, 2, rng);
    ev(s, 'take', { pid, n: 2, why: 'play2' });
    if (s.phase === 'play') goTo(s, nextOf(s, pid), now, rng);
    return null;
  }
  if (s.drawn != null) return 'already';
  const g = give(s, pid, 1, rng, 'draw');
  ev(s, 'draw', { pid, n: g.length });
  if (s.phase !== 'play') return null;
  s.drawn = g[0] ?? null;
  s.turnId++;
  if (s.drawn == null) return dosPass(s, pid, now, rng);
  return null;
}

function dosPass(s, pid, now, rng) {
  if (s.drawn == null && s.need2 !== pid) return 'draw-first';
  if (s.need2 === pid) return dosDraw(s, pid, now, rng);
  s.drawn = null;
  if (s.row && s.hands[pid].length) { openChoose(s, pid, 'cards', 'rowAdd', { n: 1, next: nextOf(s, pid) }, now); return null; }
  goTo(s, nextOf(s, pid), now, rng);
  return null;
}

function groupDrop(s, id, now) {
  const pd = s.pend;
  if (s.stage === 'pass') { for (const [k, v] of Object.entries(pd.need)) if (k === id || v.to === id) { delete pd.need[k]; delete pd.picks[k]; } if (Object.keys(pd.need).every((x) => pd.picks[x])) endPass(s, now, Math.random); return; }
  if ((s.stage === 'choose' || s.stage === 'press' || s.stage === 'spin') && pd.pid === id) { goTo(s, pd.next || nextOf(s, id), now); return; }
  if (s.stage === 'duel' && (pd.a === id || pd.b === id)) { goTo(s, pd.next, now); return; }
  if (s.stage === 'vote' && pd.pid === id) { goTo(s, pd.next, now); return; }
  if (s.stage === 'lchal') { pd.need = pd.need.filter((x) => x !== id); if (pd.by === id) goTo(s, pd.next, now); }
}

function unstick(s, now, rng) {
  const a = actorOf(s);
  const pd = s.pend;
  if (a && s.dead.includes(a)) {
    if (s.stage === 'act') s.stack = null;
    goTo(s, pd?.next || nextOf(s, a), now, rng);
    return true;
  }
  const up = liveIds(s);
  if (s.stage === 'point' && up.every((x) => pd.picks[x])) { endPoint(s, now, rng); return true; }
  if (s.stage === 'vote' && up.every((x) => x === pd.pid || pd.votes[x])) { endVote(s, now, rng); return true; }
  if (s.stage === 'lchal' && pd.step === 'put' && allPut(s)) { toPick(s, now); return true; }
  return false;
}

export function hurry(s, t = Date.now()) {
  if (s.phase !== 'play' || !actorOf(s) || s.deadline) return 'not-now';
  s.dur = HURRY_MS;
  s.deadline = t + HURRY_MS;
  s.turnId++;
  ev(s, 'hurry', { pid: actorOf(s) });
  return null;
}

export function actorOf(s) {
  if (s.stage === 'act') return s.turn;
  if (['choose', 'press', 'spin'].includes(s.stage)) return s.pend.pid;
  if (s.stage === 'lchal' && s.pend.step === 'pick') return s.pend.by;
  return null;
}

function offDue(s) {
  const a = actorOf(s);
  const p = a && P(s, a);
  return p && !p.bot && !p.on ? Math.max(p.offAt || 0, s.at || 0) + ((s.at || 0) - (p.offAt || 0) > 40000 ? 3000 : OFF_MS) : 0;
}

export function autoAct(s, now, rng) {
  const a = actorOf(s);
  if (s.stage === 'act') {
    if (s.stack) { take(s, a, now, rng); return; }
    if (edOf(s).dos) { if (s.drawn == null && s.need2 !== a) dosDraw(s, a, now, rng); else dosPass(s, a, now, rng); return; }
    if (s.drawn != null || s.plays) { pass(s, a, now, rng); return; }
    draw(s, a, now, rng);
    if (s.phase === 'play' && s.stage === 'act' && s.turn === a && (s.drawn != null || s.plays)) pass(s, a, now, rng);
    return;
  }
  if (s.stage === 'press') { pressAct(s, a, now, rng); return; }
  if (s.stage === 'spin') { spin(s, a, now, rng); return; }
  if (s.stage === 'choose') { choose(s, a, autoChoice(s, a, rng), now, rng) && goTo(s, s.pend?.next || nextOf(s, a), now, rng); return; }
  if (s.stage === 'lchal') { lchalPick(s, a, [], now, rng); }
}

export function autoChoice(s, pid, rng = Math.random) {
  const pd = s.pend;
  const h = s.hands[pid];
  switch (pd.kind) {
    case 'color': return bestColor(s, pid);
    case 'target': return pd.why === 'spinSwap' ? liveIds(s).filter((x) => x !== pid).sort((a, b) => s.hands[a].length - s.hands[b].length)[0] : fewestCards(s, pid);
    case 'number': { const cnt = {}; for (const id of h) { const f = fOf(s, id); if (f.num) cnt[f.n] = (cnt[f.n] || 0) + 1; } return Number(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] ?? 0); }
    case 'cards': return h.slice().sort((a, b) => (fOf(s, b).pts || 0) - (fOf(s, a).pts || 0)).slice(0, Math.min(pd.n, h.length));
    case 'dare': return rng() < 0.5 ? 'dare' : 'draw';
    case 'rule': return pd.why === 'change' ? { n: Number(Object.keys(s.hrules)[0]), id: Math.floor(rng() * HOUSE_RULE_IDS) } : { id: Math.floor(rng() * HOUSE_RULE_IDS) };
    default: return null;
  }
}

export function tick(s, t = Date.now(), rng = Math.random) {
  if (s.phase !== 'play') return false;
  let changed = false;
  if (s.uno && !s.uno.called && t - s.uno.at > UNO_MS + (s.uno.grace ? 2000 : 0)) { s.uno = null; changed = true; }
  if (s.uno && s.uno.called && t - s.uno.at > UNO_MS + 1500) { s.uno = null; changed = true; }
  if (s.liar && t - s.liar.at > LIAR_MS) {
    const L = s.liar;
    s.liar = null;
    changed = true;
    if (L.out && s.hands[L.by] && !s.hands[L.by].length) { out(s, L.by, t); if (s.phase === 'play' && s.turn === L.by) goTo(s, nextOf(s, L.by), t, rng); }
  }
  if (s.peek && t > s.peek.until) { s.peek = null; changed = true; }
  if (s.shown && t > s.shown.until) { s.shown = null; changed = true; }
  if (s.phase !== 'play' || unstick(s, t, rng)) return true;
  if (GROUP_MS[s.stage] && s.stage !== 'pass' && s.stage !== 'lchal' && t - s.at > GROUP_MS[s.stage]) {
    if (s.stage === 'race') endRace(s, t, rng);
    else if (s.stage === 'vote') endVote(s, t, rng);
    else if (s.stage === 'point') endPoint(s, t, rng);
    else if (s.stage === 'duel') endDuel(s, t, rng, null, false);
    return true;
  }
  if (s.stage === 'pass' && t - s.at > GROUP_MS.pass) {
    for (const [pid, need] of Object.entries(s.pend.need)) if (!s.pend.picks[pid]) s.pend.picks[pid] = shuffle(s.hands[pid].slice(), rng).slice(0, Math.min(need.n, s.hands[pid].length));
    endPass(s, t, rng);
    return true;
  }
  if (s.stage === 'lchal' && s.pend.step === 'put' && t - s.at > GROUP_MS.lchal) {
    for (const x of s.pend.need) if (!s.pend.puts[x] && s.hands[x].length) s.pend.puts[x] = { id: s.hands[x][Math.floor(rng() * s.hands[x].length)], claim: `${s.pend.color}:${Math.floor(rng() * 10)}` };
    toPick(s, t);
    return true;
  }
  const off = offDue(s);
  const due = off && (!s.deadline || off < s.deadline) ? off : s.deadline;
  if (!due || t < due) return changed;
  ev(s, 'timeout', { pid: actorOf(s) });
  autoAct(s, t, rng);
  return true;
}

export function publicView(s, now = Date.now()) {
  const ed = edOf(s);
  const inPlay = s.phase !== 'lobby';
  const pd = s.pend;
  let pend = null;
  if (pd && s.phase === 'play') {
    pend = { ...pd };
    if (s.stage === 'pass') pend = { need: pd.need, done: Object.keys(pd.picks), start: pd.start };
    if (s.stage === 'point') pend = { by: pd.by, done: Object.keys(pd.picks) };
    if (s.stage === 'vote') pend = { pid: pd.pid, dare: pd.dare, done: Object.keys(pd.votes), ok: Object.values(pd.votes).filter((v) => v === 'ok').length, no: Object.values(pd.votes).filter((v) => v === 'no').length };
    if (s.stage === 'duel') pend = { a: pd.a, b: pd.b, n: pd.n, go: Math.max(0, pd.goAt - now), done: Object.keys(pd.taps) };
    if (s.stage === 'lchal') pend = { by: pd.by, color: pd.color, step: pd.step, need: pd.need, done: Object.keys(pd.puts), claims: pd.step === 'pick' ? Object.fromEntries(Object.entries(pd.puts).map(([k, v]) => [k, v.claim])) : null };
    if (s.stage === 'race') pend = { n: pd.n, rule: pd.rule, spin: pd.spin, by: pd.by, done: pd.taps.slice() };
  }
  return {
    outAt: inPlay && Number.isFinite(outAt(s.R)) ? outAt(s.R) : 0, phase: s.phase, hostId: s.hostId, round: s.round, match: s.match || 0, stage: s.stage, turnId: s.turnId, turn: s.turn, dir: s.dir,
    ed: inPlay ? s.ed : s.settings.ed, side: s.side || 0, color: s.color ?? null,
    top: inPlay && s.disc?.length ? shownKey(s, topId(s)) : null,
    under: inPlay && s.disc?.length > 1 ? s.disc.slice(-4, -1).map((x) => shownKey(s, x)) : [],
    deck: inPlay ? s.deck.length : 0,
    deckBack: inPlay && ed?.flip && s.deck.length ? backOf(s, s.deck[s.deck.length - 1]) : null,
    stack: s.stack ? { kind: s.stack.kind, amt: s.stack.amt, lvl: s.stack.lvl, n: s.stack.n, by: s.stack.by, to: s.stack.to, chal: !!s.stack.chal && s.stack.n === 1 } : null,
    pile: s.pile ? { color: s.pile.color, n: s.pile.ids.length, top: face(s, s.pile.ids[s.pile.ids.length - 1]) } : null,
    piles: s.piles ? s.piles.map((p, i) => ({ k: face(s, p[p.length - 1]), c: s.pc[i], n: p.length })) : null,
    row: s.row ? s.row.map((x) => face(s, x)) : null,
    need2: s.need2 || null, x2: !!s.x2, link: s.link || null, hrules: s.hrules || {},
    uno: s.uno ? { pid: s.uno.pid, called: s.uno.called, left: Math.max(0, UNO_MS + (s.uno.grace ? 2000 : 0) - (now - s.uno.at)) } : null,
    liar: s.liar ? { by: s.liar.by, claim: s.liar.claim, left: Math.max(0, LIAR_MS - (now - s.liar.at)) } : null,
    shown: s.shown ? { pid: s.shown.pid, keys: s.shown.keys } : null,
    drawnBy: s.drawn != null ? s.turn : null, plays: s.plays || 0,
    left: s.deadline ? Math.max(0, s.deadline - now) : 0, dur: s.dur,
    pend, order: s.order, log: s.log, settings: s.settings, decks: s.decks || 0,
    scores: s.scores || {}, result: s.result,
    players: s.players.map((p) => ({
      id: p.id, name: p.name, emoji: p.emoji, color: p.color, bot: p.bot, on: p.on, spectator: p.spectator, wins: p.wins,
      n: inPlay && s.hands?.[p.id] ? s.hands[p.id].length : 0,
      back: inPlay && ed?.flip && s.hands?.[p.id] ? s.hands[p.id].map((x) => backOf(s, x)) : null,
      dead: inPlay && s.dead?.includes(p.id), fin: inPlay && s.fin ? s.fin.indexOf(p.id) + 1 : 0,
      power: inPlay && ed?.flex ? !!s.power[p.id] : null,
      coin: inPlay && s.ed === 'merciless' && s.opt?.exp ? !s.coins[p.id]?.used : null,
      team: inPlay && ed?.teams && s.order.includes(p.id) ? teamOf(s, p.id) : null,
    })),
  };
}

export function privateView(s, pid) {
  const pd = s.pend;
  const v = { hand: (s.hands?.[pid] || []).map((id) => ({ id, k: face(s, id) })), drawn: s.turn === pid ? s.drawn ?? null : null };
  if (s.peek && s.peek.to === pid) v.peek = { of: s.peek.of, keys: s.peek.keys };
  if (s.stage === 'lchal' && pd?.puts?.[pid]) v.put = pd.puts[pid].id;
  if (s.stage === 'pass' && pd?.picks?.[pid]) v.passed = true;
  if (s.stage === 'point' && pd?.picks?.[pid]) v.pointed = pd.picks[pid];
  if (s.stage === 'vote' && pd?.votes?.[pid]) v.voted = pd.votes[pid];
  return v;
}

export function sanitizeSettings(st, p) {
  if (p.ed && ED[p.ed]) {
    st.ed = p.ed;
    st.target = ED[p.ed].target;
    if (st.preset !== 'custom') st.rules = presetRules(st.ed, st.preset);
  }
  if (p.preset === 'official' || p.preset === 'house') { st.preset = p.preset; st.rules = presetRules(st.ed, p.preset); }
  if (p.rules && typeof p.rules === 'object') {
    for (const k of RULE_KEYS) {
      if (!(k in p.rules)) continue;
      const v = p.rules[k];
      if (RULE_CHOICES[k]) { if (RULE_CHOICES[k].includes(v)) st.rules[k] = v; }
      else st.rules[k] = !!v;
    }
    if (st.rules.untilEnd && st.rules.lastStanding) st.rules[p.rules.lastStanding ? 'untilEnd' : 'lastStanding'] = false;
    st.preset = 'custom';
  }
  if (p.opt && typeof p.opt === 'object') {
    for (const [k, v] of Object.entries(p.opt)) {
      if (OPT_CHOICES[k]) { if (OPT_CHOICES[k].includes(v)) st.opt[k] = v; }
      else if (k in OPT_DEFAULTS) st.opt[k] = !!v;
    }
  }
  const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : d);
  if ('timer' in p) st.timer = !!p.timer;
  if ('turnSecs' in p) st.turnSecs = num(p.turnSecs, 10, 120, st.turnSecs);
  if ('scoring' in p) st.scoring = !!p.scoring;
  if ('target' in p) st.target = num(p.target, 100, 2000, st.target);
}
