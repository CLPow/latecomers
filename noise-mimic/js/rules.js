import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, showDone, best, pickOf } from '../../shared/round.js';
import { SOUNDS } from './sounds.js';
import { valid, MAX_MS } from './codec.js';

export { P, SOUNDS };
export const MAX_PLAYERS = MAX;
export const ROUNDS = [3, 5, 7];
export const TIMERS = [0, 30, 60];
export const PAY = { best: 2, worst: 1, final: 5, finalWorst: 3 };
export const GAP = 650;
export const LEAD = 1500;
export const GROUP = 7;
const DATA = new Map();

export const newGame = (hostId) => newState(hostId, { rounds: 3, timer: 0, sound: 'all' }, { seen: [], takes: {}, sat: {}, groups: [] });
export function sanitizeSettings(st, p) {
  if ('rounds' in p) st.rounds = oneOf(p.rounds, ROUNDS, st.rounds);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  if ('sound' in p) st.sound = oneOf(p.sound, ['all', 'one'], st.sound);
}
export const minPlayers = () => 3;
export const cantStart = (st, n) => (n < 3 ? { n: 3 - n } : null);
export const addPlayer = (s, p) => add(s, p);
export const setConnected = conn;
export function removePlayer(s, id, now = Date.now()) {
  drop(s, id);
  if (s.phase !== 'play') return;
  if (seated(s).length < 2) { finish(s, now); return; }
  delete s.votes[id];
  if (s.stage === 'record') wipe(s, id);
  check(s, now);
}

const wipe = (s, id) => { const k = s.takes[id]; if (k) DATA.delete(k.id); delete s.takes[id]; };
export function startGame(s, now = Date.now()) {
  if (s.phase === 'play') return 'not-now';
  const no = cantStart(s.settings, active(s).length);
  if (no) return { need: no.n };
  open(s);
  Object.assign(s, { no: 0, stats: {}, votes: {}, takes: {}, sat: {}, top: null });
  log(s, 'start');
  nextRound(s, now);
  return null;
}
export function backToLobby(s) { lobby(s); clear(s); }
function clear(s) { for (const k of Object.values(s.takes || {})) DATA.delete(k.id); s.takes = {}; s.groups = []; }
function nextRound(s, now) {
  clear(s);
  if (s.no >= s.settings.rounds || active(s).length < 2) { finish(s, now); return; }
  s.no++;
  let left = SOUNDS.filter((x) => !s.seen.includes(x.id));
  if (!left.length) { s.seen = []; left = SOUNDS; }
  s.sound = pickOf(left).id;
  s.seen.push(s.sound);
  record(s, now);
}
function record(s, now) {
  clear(s);
  Object.assign(s, { votes: {}, sat: {}, out: null, last: null });
  setStage(s, 'record', now, s.settings.timer * 1000);
  planBots(s, now, active(s).map((p) => p.id), 4000, 11000);
}

export const mate = (s, id) => s.groups.find((g) => g.ids.includes(id));
const choices = (s, id) => { const g = s.stage === 'final' ? s.last : mate(s, id); return g ? g.takes.filter((x) => x.by !== id) : []; };
const voted = (s, id) => { const n = choices(s, id).length; const v = s.votes[id] || {}; return !n || (!!v.b && (n < 2 || !!v.w)); };
export const waiting = (s) => {
  if (s.phase !== 'play') return [];
  if (s.stage === 'record') return active(s).filter((p) => !s.takes[p.id] && !s.sat[p.id]).map((p) => p.id);
  if (s.stage === 'vote' || s.stage === 'final') return active(s).filter((p) => !voted(s, p.id)).map((p) => p.id);
  return [];
};
export const runMs = (takes) => LEAD + takes.reduce((n, x) => n + x.ms + GAP, 0);
function check(s, now) {
  if (s.phase !== 'play' || s.stage === 'reveal' || waiting(s).length) return;
  if (s.stage === 'record') deal(s, now);
  else if (now >= s.showMin) (s.stage === 'vote' ? tally : crown)(s, now);
}

function deal(s, now) {
  const folk = shuffle(seated(s).map((p) => p.id));
  const act = folk.filter((id) => s.takes[id]);
  if (act.length < 2) { s.groups = act.length ? [{ id: 0, ids: folk, takes: act.map((id) => ({ ...s.takes[id], by: id })) }] : []; tally(s, now); return; }
  const n = Math.ceil(act.length / GROUP);
  const g = Array.from({ length: n }, (_, k) => ({ id: k, ids: act.filter((_, i) => i % n === k) }));
  folk.filter((id) => !s.takes[id]).forEach((id, i) => g[i % n].ids.push(id));
  s.groups = g.map((x) => ({ ...x, takes: shuffle(x.ids.filter((id) => s.takes[id]).map((id) => ({ ...s.takes[id], by: id }))) }));
  s.votes = {};
  play(s, 'vote', now, Math.max(...s.groups.map((x) => runMs(x.takes))));
}
function play(s, stage, now, ms) {
  setStage(s, stage, now, s.settings.timer ? ms + 25000 : 0);
  s.showMin = now + ms;
  planBots(s, now + ms, active(s).map((p) => p.id), 300, 3000);
}
const stat = (s, id) => (s.stats[id] ||= { best: 0, worst: 0, wins: 0, takes: 0, sim: 0 });
function score(s, takes, voters) {
  for (const x of takes) { x.b = voters.filter((id) => s.votes[id]?.b === x.id).length; x.w = voters.filter((id) => s.votes[id]?.w === x.id).length; }
}
const topOf = (takes, k, not) => takes.filter((x) => x !== not && x[k]).sort((a, b) => b[k] - a[k] || (b.sim || 0) - (a.sim || 0))[0] || null;
function tally(s, now) {
  s.gain = {};
  for (const g of s.groups) {
    score(s, g.takes, g.ids);
    for (const x of g.takes) {
      s.gain[x.by] = (s.gain[x.by] || 0) + x.b * PAY.best + x.w * PAY.worst;
      if (P(s, x.by)) { const st = stat(s, x.by); st.best += x.b; st.worst += x.w; st.takes++; st.sim = Math.max(st.sim, x.sim || 0); }
    }
    g.win = (topOf(g.takes, 'b') || g.takes.slice().sort((a, b) => (b.sim || 0) - (a.sim || 0))[0])?.id || null;
    g.low = topOf(g.takes, 'w', g.takes.find((x) => x.id === g.win))?.id || null;
  }
  if (s.groups.length > 1) {
    s.last = { takes: shuffle(s.groups.map((g) => ({ ...g.takes.find((x) => x.id === g.win) }))) };
    s.votes = {};
    play(s, 'final', now, runMs(s.last.takes));
    return;
  }
  reveal(s, now, s.groups[0] || { takes: [] });
}
function crown(s, now) {
  const g = s.last;
  score(s, g.takes, active(s).map((p) => p.id));
  g.win = (topOf(g.takes, 'b') || g.takes[0]).id;
  g.low = topOf(g.takes, 'w', g.takes.find((x) => x.id === g.win))?.id || null;
  for (const [k, n] of [['win', PAY.final], ['low', PAY.finalWorst]]) { const x = g.takes.find((y) => y.id === g[k]); if (x) s.gain[x.by] = (s.gain[x.by] || 0) + n; }
  reveal(s, now, g);
}
function reveal(s, now, g) {
  for (const [id, n] of Object.entries(s.gain)) if (P(s, id)) P(s, id).score += n;
  const w = g.takes.find((x) => x.id === g.win);
  if (w && P(s, w.by)) stat(s, w.by).wins++;
  s.out = { takes: g.takes.slice().sort((a, b) => b.b - a.b || b.w - a.w), win: g.win || null, low: g.low || null, gain: s.gain };
  if (w && (!s.top || w.b > s.top.q)) s.top = { by: w.by, sound: s.sound, q: w.b, sim: w.sim };
  log(s, 'won', { q: s.no, who: w?.by || null, sound: s.sound });
  const ms = w ? 1200 + MAX_MS + w.ms + Math.max(w.ms, MAX_MS) + 800 : 1500;
  show(s, 'reveal', now, 2200, ms + 16000);
}

function finish(s, now) {
  const st = s.stats || {};
  clear(s);
  close(s, now, {
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))), top: s.top,
    awards: { mimic: best(s, st, (x) => x.best, 2), worst: best(s, st, (x) => x.worst, 2), champ: best(s, st, (x) => x.wins), ear: best(s, st, (x) => x.sim, 40) },
  });
}

export function act(s, pid, m, now = Date.now()) {
  if (s.phase !== 'play' || !P(s, pid)) return 'not-now';
  if (m.a === 'take') {
    if (s.stage !== 'record' || s.takes[pid]) return 'not-now';
    if (!valid(m.d)) return 'bad';
    const id = Math.random().toString(36).slice(2, 10);
    DATA.set(id, m.d);
    delete s.sat[pid];
    s.takes[pid] = { id, ms: Math.max(200, Math.min(MAX_MS, Math.round((m.d.length * 0.75 * 2) / 16))), sim: Math.max(0, Math.min(99, Math.round(Number(m.sim) || 0))) };
    check(s, now);
    return null;
  }
  if (m.a === 'sit') {
    if (s.stage !== 'record' || s.takes[pid]) return 'not-now';
    if (s.sat[pid]) delete s.sat[pid]; else s.sat[pid] = 1;
    check(s, now);
    return null;
  }
  if (m.a === 'vote') {
    if (!['vote', 'final'].includes(s.stage)) return 'not-now';
    const x = choices(s, pid).find((y) => y.id === m.id);
    if (!x) return 'own';
    const v = (s.votes[pid] ||= {});
    const k = m.k === 'w' ? 'w' : 'b';
    const other = k === 'w' ? 'b' : 'w';
    if (v[k] === x.id) delete v[k];
    else { v[k] = x.id; if (v[other] === x.id) delete v[other]; }
    check(s, now);
    return null;
  }
  if (m.a === 'ready') { if (s.stage !== 'reveal') return 'not-now'; s.ready[pid] = true; return null; }
  return 'not-now';
}

export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'reveal') { if (showDone(s, now)) { nextRound(s, now); return true; } return false; }
  let hit = false;
  for (const id of botsDue(s, now, waiting(s))) {
    hit = true;
    if (s.stage === 'record') s.takes[id] = { id: Math.random().toString(36).slice(2, 10), bot: 1 + Math.floor(Math.random() * 9999), ms: 1200 + Math.floor(Math.random() * 1500), sim: 20 + Math.floor(Math.random() * 60) };
    else { const c = shuffle(choices(s, id)); s.votes[id] = { b: c[0]?.id, w: c[1]?.id }; }
  }
  const before = s.turnId;
  if (s.deadline && now >= s.deadline) { if (s.stage === 'record') deal(s, now); else (s.stage === 'vote' ? tally : crown)(s, now); } else check(s, now);
  return hit || s.turnId !== before;
}
export function hurry(s, now) {
  if (s.stage === 'reveal') return null;
  if (s.stage !== 'record' && now < s.showMin) { s.dur = s.showMin - now + 20000; s.deadline = now + s.dur; return null; }
  return hurryUp(s, now);
}
export function resumed(s, now) {
  if (s.phase !== 'play' || s.stage === 'reveal') return;
  const lost = [...Object.values(s.takes)].some((x) => !x.bot && !DATA.has(x.id));
  if (lost) record(s, now); else planBots(s, now, active(s).map((p) => p.id), 2000, 6000);
}
export const media = (s) => (s.phase === 'play' ? Object.fromEntries(Object.values(s.takes).filter((x) => !x.bot && DATA.has(x.id)).map((x) => [x.id, DATA.get(x.id)])) : {});

const anon = (x) => ({ id: x.id, ms: x.ms, bot: x.bot });
export function publicView(s, now = Date.now()) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  Object.assign(v, { no: s.no, total: s.settings.rounds, sound: s.sound, wait: waiting(s), late: now - s.stageAt });
  if (s.stage === 'record') { v.done = Object.keys(s.takes); v.sat = Object.keys(s.sat); }
  if (s.stage === 'vote') { v.tables = s.groups.map((g) => ({ id: g.id, ids: g.ids, takes: g.takes.map(anon) })); }
  if (s.stage === 'final') v.tables = [{ id: 0, ids: seated(s).map((p) => p.id), takes: s.last.takes.map(anon) }];
  if (s.stage === 'vote' || s.stage === 'final') v.done = active(s).filter((p) => voted(s, p.id)).map((p) => p.id);
  if (s.stage === 'reveal') Object.assign(v, { out: s.out, ready: Object.keys(s.ready) });
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  if (s.stage === 'record') return { sent: s.takes[pid] ? { id: s.takes[pid].id, sim: s.takes[pid].sim } : undefined, sat: !!s.sat[pid] };
  if (s.stage === 'vote' || s.stage === 'final') return { own: s.takes[pid]?.id, vote: s.votes[pid] };
  return {};
}
