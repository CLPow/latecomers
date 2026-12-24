import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, say, stage, houseBot, resumeTables, tableClock, gone } from '../../shared/tables.js';
import { PRESETS, WEATHER, HOME, TURN_IN, idx, rulesOf, route, travel, isSafe } from './board.js';

export { P };
export const MAX_PLAYERS = MAX;
export const PRESET_IDS = Object.keys(PRESETS);
export const TIMERS = [0, 10, 20, 30];
const AWAY = 7000;

export const newGame = (hostId) => newState(hostId, { preset: 'redeye', seating: 'boards', timer: 0, weather: true, help: true }, { tables: [] });
export function sanitizeSettings(s, p) {
  if ('preset' in p) { s.preset = oneOf(p.preset, PRESET_IDS, s.preset); s.weather = PRESETS[s.preset].weather; }
  if ('seating' in p) s.seating = oneOf(p.seating, ['boards', 'crews'], s.seating);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  for (const k of ['weather', 'help']) if (k in p) s[k] = !!p[k];
  if (s.preset === 'ludo') s.weather = false;
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const setConnected = conn;
export const resumed = resumeTables;
export const tableOf = (s, pid) => s.tables?.find((t) => t.crews.some((c) => c.includes(pid))) || null;
export const captain = (s, t) => { const c = t.crews[t.turn]; const k = t.cap[t.turn] % c.length; for (let i = 0; i < c.length; i++) { const id = c[(k + i) % c.length]; if (!gone(s, id)) return id; } return c[k]; };

export function addPlayer(s, p, opt) {
  const known = !!P(s, p.id);
  const q = add(s, p, opt);
  if (known || q.spectator || s.phase !== 'play') return q;
  const open = s.tables.filter((t) => t.stage !== 'done');
  if (s.settings.seating === 'crews' && open[0]) {
    const t = open[0];
    const i = t.crews.map((c, k) => [c.length, k]).sort((a, b) => a[0] - b[0])[0][1];
    t.crews[i].push(q.id);
    say(t, 'sit', { pid: q.id });
  } else for (const t of open) {
    const i = t.crews.findIndex((c) => c.length === 1 && P(s, c[0])?.bot);
    if (i < 0) continue;
    const b = t.crews[i][0];
    t.crews[i] = [q.id];
    if (t.pid === b) { t.pid = q.id; t.tid++; }
    s.players = s.players.filter((x) => x.id !== b);
    say(t, 'sit', { pid: q.id });
    break;
  }
  return q;
}
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && tableOf(s, id);
  const p = P(s, id);
  if (t && p) {
    const i = t.crews.findIndex((c) => c.includes(id));
    if (t.crews[i].length > 1) t.crews[i] = t.crews[i].filter((x) => x !== id);
    else if (t.crews.flat().some((x) => x !== id && !P(s, x)?.bot)) { const b = houseBot(s, p); t.crews[i] = [b.id]; say(t, 'sub', { pid: b.id }); } else { s.tables = s.tables.filter((x) => x !== t); s.players = s.players.filter((x) => !(x.bot && t.crews.flat().includes(x.id))); }
    if (t.pid === id && s.tables.includes(t)) { t.pid = captain(s, t); t.tid++; t.botAt = now + 900; }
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
  let groups;
  if (s.settings.seating === 'crews' && ids.length > 4) { const g = [[], [], [], []]; ids.forEach((id, i) => g[i % 4].push(id)); groups = [g]; } else groups = split(ids).map((t) => shuffle(t).map((id) => [id]));
  const n = PRESETS[s.settings.preset].planes;
  s.tables = groups.map((crews, i) => ({
    id: i + 1, crews, colors: { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] }[crews.length], planes: crews.map(() => Array(n).fill(-1)), cap: crews.map(() => 0), miss: crews.map(() => 0),
    dice: crews.map(() => [0, 0, 0, 0, 0, 0]), hits: crews.map(() => 0), far: crews.map(() => 0), turn: Math.floor(Math.random() * crews.length), turns: 0, sixes: 0, weather: null, recent: [],
  }));
  setStage(s, 'tables', now);
  log(s, 'start', { n: s.tables.length });
  s.tables.forEach((t) => { say(t, 'board'); toRoll(s, t, now, 1800); });
  return null;
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.tables = [];
  s.players.forEach((p) => { p.spectator = false; });
}

const R = (s, t) => rulesOf(s.settings, t.weather);
const at = (s, now) => (s.settings.timer ? s.settings.timer * 1000 : 0);
function toRoll(s, t, now, lead = 0) {
  t.pid = captain(s, t);
  t.roll = 0;
  t.opts = [];
  t.move = null;
  stage(t, 'roll', now, at(s) ? at(s) + lead : 0);
  t.botAt = now + lead + 500 + Math.random() * 500;
}
export const progress = (t, k) => t.planes[k].reduce((a, p) => a + Math.max(0, p + 1), 0) / ((HOME + 1) * t.planes[k].length);

function roll(s, t, now) {
  const r = R(s, t);
  const me = t.turn;
  const free = s.settings.help && t.planes[me].every((p) => p < 0 || p >= HOME) && t.miss[me] >= 3;
  const box = new Uint32Array(1);
  do { crypto.getRandomValues(box); } while (box[0] >= 4294967292);
  const v = free ? r.launch[Math.floor(Math.random() * r.launch.length)] : (box[0] % 6) + 1;
  t.roll = v;
  if (!free) { t.dice[me][v - 1]++; t.recent = [...t.recent, v].slice(-12); }
  t.sixes = v === 6 && !free ? t.sixes + 1 : 0;
  say(t, 'roll', { pid: t.pid, v, free: free || undefined });
  if (t.sixes === 3) {
    if (r.sixes === 'home') { const back = t.planes[me].map((p, j) => [p, j]).filter(([p]) => p >= 0 && p < HOME).map(([, j]) => j); back.forEach((j) => { t.planes[me][j] = -1; }); say(t, 'three', { pid: t.pid, me, back }); } else say(t, 'three', { pid: t.pid, me, back: [] });
    t.again = false;
    stage(t, 'anim', now, 0);
    t.until = now + 2100;
    return;
  }
  const seen = new Set();
  t.opts = t.planes[me].map((p, j) => ({ j, legs: route(r, t.colors, t.planes, me, j, v), p })).filter((o) => o.legs && !seen.has(o.p) && seen.add(o.p)).map(({ j, legs }) => ({ j, legs }));
  const inHangar = t.planes[me].every((p) => p < 0 || p >= HOME);
  t.miss[me] = inHangar && !t.opts.length ? t.miss[me] + 1 : 0;
  if (!t.opts.length) {
    say(t, 'stay', { pid: t.pid });
    t.again = false;
    stage(t, 'anim', now, 0);
    t.until = now + 1500;
    return;
  }
  stage(t, 'move', now, at(s) ? at(s) + 900 : 0);
  t.botAt = now + 1050 + Math.random() * 500;
}
function fly(s, t, j, now) {
  const o = t.opts.find((x) => x.j === j);
  if (!o) return 'bad';
  const me = t.turn;
  const from = t.planes[me][j];
  const hits = o.legs.flatMap((l) => l.hits);
  t.planes[me][j] = o.legs[o.legs.length - 1].to;
  hits.forEach(([k, i]) => { t.planes[k][i] = -1; });
  t.hits[me] += hits.length;
  if (o.legs.some((l) => l.k === 'fly')) t.far[me]++;
  const r = R(s, t);
  const home = t.planes[me][j] === HOME;
  const won = t.planes[me].every((p) => p === HOME);
  t.again = !won && (t.roll === 6 || (r.hitRoll && hits.length > 0));
  t.won = won;
  say(t, 'move', { pid: t.pid, me, j, from, legs: o.legs, home: home || undefined, again: t.again || undefined });
  const steps = o.legs[0].k === 'hop' && from >= 0 ? Math.abs(o.legs[0].to - from) + (o.legs[1]?.k === 'bounce' ? HOME - o.legs[1].to : 0) : 0;
  stage(t, 'anim', now, 0);
  t.until = now + 350 + steps * 150 + travel(o.legs) + (home ? 900 : 0);
  return null;
}
function next(s, t, now) {
  if (t.won) { endBoard(s, t, now); return; }
  if (t.again) { t.again = false; toRoll(s, t, now); return; }
  t.sixes = 0;
  t.cap[t.turn]++;
  t.turn = (t.turn + 1) % t.crews.length;
  t.turns++;
  let lead = 0;
  if (s.settings.weather && t.turns % (t.crews.length * 3) === 0) {
    t.weather = shuffle(WEATHER.filter((w) => w !== t.weather))[0];
    say(t, 'weather', { w: t.weather });
    lead = 2300;
  }
  toRoll(s, t, now, lead);
}
function endBoard(s, t, now) {
  const order = t.crews.map((_, k) => k).sort((a, b) => progress(t, b) - progress(t, a));
  t.res = { win: t.turn, order, pct: t.crews.map((_, k) => Math.round(progress(t, k) * 100)) };
  t.crews.forEach((c, k) => c.forEach((id) => { const p = P(s, id); if (p) p.score = k === t.turn ? 100 : Math.min(99, t.res.pct[k]); }));
  say(t, 'win', { pid: t.pid, me: t.turn });
  log(s, 'board', { t: t.id, pid: t.crews[t.turn][0] });
  stage(t, 'done', now);
  if (s.tables.every((x) => x.stage === 'done')) { s.endAt = now + 4600; }
}
function finish(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const all = s.tables.flatMap((t) => t.crews.map((c, k) => ({ id: c[0], hits: t.hits[k], far: t.far[k], six: t.dice[k][5], sent: 0 }))).filter((x) => P(s, x.id));
  seated(s).filter((p) => p.score === 100).forEach((p) => { p.wins++; });
  const best = (k, min) => { const x = all.slice().sort((a, b) => b[k] - a[k])[0]; return x && x[k] >= min ? { id: x.id, n: x[k] } : null; };
  s.result = { awards: { ace: best('hits', 1), far: best('far', 1), six: best('six', 2) }, tables: s.tables.map((t) => ({ id: t.id, crews: t.crews, colors: t.colors, res: t.res })) };
  s.endAt = 0;
}

export function act(s, pid, m, now) {
  const t = tableOf(s, pid);
  if (!t || s.phase !== 'play') return 'not-now';
  if (m.tid != null && m.tid !== t.tid) return 'stale';
  if (t.pid !== pid) return 'not-turn';
  if (m.a === 'roll') { if (t.stage !== 'roll') return 'not-now'; roll(s, t, now); return null; }
  if (m.a === 'move') return t.stage !== 'move' ? 'not-now' : fly(s, t, Number(m.j), now);
  return 'unknown';
}
export function pickMove(s, t) {
  const r = R(s, t);
  const me = t.turn;
  const danger = (p) => (p < 0 || p > TURN_IN || !r.hits || (r.safe && isSafe(t.colors[me], p)) ? 0 : t.planes.reduce((n, row, k) => n + (k === me ? 0 : row.filter((q) => q >= 0 && q <= TURN_IN && [1, 2, 3, 4, 5, 6].includes((idx(t.colors[me], p) - idx(t.colors[k], q) + 52) % 52)).length), 0));
  const val = (o) => {
    const from = t.planes[me][o.j];
    const to = o.legs[o.legs.length - 1].to;
    const hit = o.legs.flatMap((l) => l.hits).reduce((a, [k, i]) => a + 26 + Math.max(0, t.planes[k][i]) * 0.9, 0);
    return (to === HOME ? 60 : 0) + hit + (from < 0 ? 34 : to - from) + (from >= 0 ? danger(from) * 9 : 0) - danger(to) * (7 + to * 0.16) + (to > TURN_IN && from <= TURN_IN ? 14 : 0);
  };
  return t.opts.slice().sort((a, b) => val(b) - val(a))[0].j;
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.endAt && now >= s.endAt) { finish(s, now); return true; }
  let hit = false;
  for (const t of s.tables) {
    const late = (t.deadline && now >= t.deadline) || (gone(s, t.pid) && now - t.at > AWAY);
    if (t.stage === 'roll' && gone(s, t.pid) && captain(s, t) !== t.pid) { t.pid = captain(s, t); t.tid++; hit = true; } else if (t.stage === 'roll' && ((P(s, t.pid)?.bot && now >= t.botAt) || late)) { roll(s, t, now); hit = true; } else if (t.stage === 'move' && ((P(s, t.pid)?.bot && now >= t.botAt) || late || (t.opts.length === 1 && now - t.at > 1150))) { fly(s, t, pickMove(s, t), now); hit = true; } else if (t.stage === 'anim' && now >= t.until) { next(s, t, now); hit = true; }
  }
  return hit;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  for (const t of s.tables) if (['roll', 'move'].includes(t.stage) && (!t.deadline || t.deadline - now > 10000)) { t.dur = 10000; t.deadline = now + 10000; }
  return null;
}
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  v.tables = s.tables.map((t) => ({
    id: t.id, crews: t.crews, colors: t.colors, planes: t.planes, turn: t.turn, pid: t.pid, stage: t.stage, tid: t.tid, roll: t.roll, opts: t.stage === 'move' ? t.opts : [], weather: t.weather, dice: t.dice, recent: t.recent, hits: t.hits,
    pct: t.crews.map((_, k) => Math.round(progress(t, k) * 100)), res: t.res, log: (t.log || []).slice(-6), ...tableClock(t, now),
  }));
  v.wait = s.tables.filter((t) => ['roll', 'move'].includes(t.stage)).map((t) => t.pid);
  return v;
}
export const privateView = () => ({});
