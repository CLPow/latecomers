import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, showDone, best, pickOf } from '../../shared/round.js';

export { P };
export const MAX_PLAYERS = MAX;
export const HOURS = [5, 8, 10];
export const BOSSES = ['calm', 'normal', 'strict'];
export const TIMERS = [0, 10, 20, 30];
const SHARE = { calm: 0.27, normal: 0.36, strict: 0.46 };
export const PAY = { work: 2, seen: 3, slack: 6, caught: -4, blamed: -3 };
export const MOVES = ['work', 'slack', 'meeting', 'blame'];

export const newGame = (hostId) => newState(hostId, { hours: 8, boss: 'normal', cards: true, timer: 0 });
export function sanitizeSettings(st, p) {
  if ('hours' in p) st.hours = oneOf(p.hours, HOURS, st.hours);
  if ('boss' in p) st.boss = oneOf(p.boss, BOSSES, st.boss);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  if ('cards' in p) st.cards = !!p.cards;
}
export const minPlayers = () => 3;
export const cantStart = (st, n) => (n < 3 ? { n: 3 - n } : null);
export function addPlayer(s, p) {
  const known = !!P(s, p.id);
  const q = add(s, p);
  if (!known && s.phase === 'play' && !q.spectator) q.score = Math.min(...seated(s).filter((x) => x !== q).map((x) => x.score), 0);
  return q;
}
export const setConnected = conn;
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  if (seated(s).length < 2) { finish(s, now); return; }
  if (s.stage === 'pick') { delete s.pick[id]; check(s, now); }
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  const n = s.settings.hours + 3;
  const boss = Math.round(n * SHARE[s.settings.boss]);
  s.deck = shuffle([...Array(boss).fill(1), ...Array(n - boss).fill(0)]);
  s.hour = -1;
  s.used = {};
  s.stats = {};
  s.hist = [];
  log(s, 'start', { hours: s.settings.hours });
  nextHour(s, now);
  return null;
}
export const backToLobby = lobby;

function nextHour(s, now) {
  if (s.hour + 1 >= s.settings.hours) { finish(s, now); return; }
  s.hour++;
  s.pick = {};
  s.out = null;
  setStage(s, 'pick', now, s.settings.timer * 1000);
  planBots(s, now, active(s).map((p) => p.id), 900, 4200);
}
export const waiting = (s) => (s.phase === 'play' && s.stage === 'pick' ? active(s).filter((p) => !s.pick[p.id]).map((p) => p.id) : []);
function check(s, now) { if (s.stage === 'pick' && !waiting(s).length) openDoor(s, now); }

const stat = (s, id) => (s.stats[id] ||= { work: 0, slack: 0, caught: 0, blamed: 0, blame: 0, lost: 0 });
function openDoor(s, now) {
  const boss = s.deck.pop();
  const twice = s.hour === s.settings.hours - 1 ? 2 : 1;
  const rows = {};
  for (const p of seated(s)) {
    const k = s.pick[p.id] || (here(p) ? { c: 'work', auto: 1 } : null);
    if (!k) continue;
    const r = { c: k.c, d: 0 };
    if (k.auto) r.auto = 1;
    if (k.c === 'work') r.d = boss ? PAY.seen : PAY.work;
    else if (k.c === 'meeting') r.d = PAY.slack;
    else if (!boss) r.d = PAY.slack;
    else if (k.c === 'slack') { r.d = PAY.caught; r.caught = 1; } else r.to = k.to;
    if (k.c === 'meeting' || k.c === 'blame') (s.used[p.id] ||= {})[k.c] = 1;
    rows[p.id] = r;
  }
  for (const [id, r] of Object.entries(rows)) {
    if (!r.to) continue;
    const v = rows[r.to];
    if (!v) { r.to = null; r.d = PAY.caught; r.caught = 1; continue; }
    (v.by ||= []).push(id);
  }
  for (const [id, r] of Object.entries(rows)) {
    if (r.by) r.d += PAY.blamed * Math.min(2, r.by.length);
    r.d *= twice;
    const p = P(s, id);
    p.score += r.d;
    const st = stat(s, id);
    if (r.c === 'work') st.work++;
    if (r.c !== 'work' && r.d > 0) st.slack++;
    if (r.caught) st.caught++;
    if (r.by) st.blamed += r.by.length;
    if (r.c === 'blame' && r.to) st.blame++;
  }
  s.out = { boss, rows, who: boss ? 1 + Math.floor(Math.random() * 2) : Math.floor(Math.random() * 4) };
  s.hist.push(boss);
  const vals = Object.values(rows);
  log(s, 'door', { boss, caught: vals.filter((r) => r.caught).length, slack: vals.filter((r) => r.c !== 'work').length, hour: s.hour });
  show(s, 'door', now, 5600, 11500);
}

function finish(s, now) {
  const st = s.stats || {};
  close(s, now, {
    awards: {
      month: best(s, st, (x) => x.work, 2), slacker: best(s, st, (x) => x.slack, 2), caught: best(s, st, (x) => x.caught, 2),
      goat: best(s, st, (x) => x.blamed), snitch: best(s, st, (x) => x.blame),
    },
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))),
  });
}

export function act(s, pid, m, now) {
  if (!P(s, pid)) return 'not-now';
  if (m.a === 'pick') {
    if (s.stage !== 'pick') return 'not-now';
    const c = oneOf(m.c, MOVES, null);
    if (!c) return 'bad';
    if (c === 'meeting' || c === 'blame') {
      if (!s.settings.cards || s.used[pid]?.[c]) return 'used';
      if (c === 'blame' && (m.to === pid || !here(P(s, m.to)))) return 'who';
    }
    s.pick[pid] = c === 'blame' ? { c, to: m.to } : { c };
    check(s, now);
    return null;
  }
  if (m.a === 'undo') {
    if (s.stage !== 'pick' || !s.pick[pid]) return 'not-now';
    delete s.pick[pid];
    return null;
  }
  if (m.a === 'ready') { if (s.stage !== 'door') return 'not-now'; s.ready[pid] = true; return null; }
  return 'unknown';
}

function botPick(s, id, now) {
  const left = s.deck.length;
  const p = s.deck.reduce((a, b) => a + b, 0) / left;
  const edge = (1 - p) * PAY.slack + p * PAY.caught - ((1 - p) * PAY.work + p * PAY.seen);
  const used = s.used[id] || {};
  const last = s.hour >= s.settings.hours - 2;
  if (s.settings.cards && p > 0.3 && Math.random() < (last ? 0.7 : 0.12)) {
    if (!used.meeting) return act(s, id, { a: 'pick', c: 'meeting' }, now);
    if (!used.blame) { const o = active(s).filter((x) => x.id !== id); return act(s, id, { a: 'pick', c: 'blame', to: pickOf(o).id }, now); }
  }
  return act(s, id, { a: 'pick', c: Math.random() < 1 / (1 + Math.exp(-edge * 0.9)) ? 'slack' : 'work' }, now);
}

export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'door') { if (!showDone(s, now)) return false; nextHour(s, now); return true; }
  if (s.deadline && now >= s.deadline) { openDoor(s, now); return true; }
  const due = botsDue(s, now, waiting(s));
  for (const id of due) { if (s.stage !== 'pick') break; botPick(s, id, now); }
  if (due.length) return true;
  if (!waiting(s).length) { check(s, now); return true; }
  return false;
}
export const hurry = (s, now) => (s.stage === 'pick' ? hurryUp(s, now, 10000) : 'not-now');

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  const boss = s.deck.reduce((a, b) => a + b, 0) + (s.stage === 'door' ? s.out.boss : 0);
  const all = s.deck.length + (s.stage === 'door' ? 1 : 0);
  return {
    ...v, hour: s.hour, total: s.settings.hours, boss, calm: all - boss, hist: s.stage === 'door' ? s.hist.slice(0, -1) : s.hist, wait: waiting(s),
    locked: s.stage === 'pick' ? Object.keys(s.pick) : undefined, out: s.stage === 'door' ? s.out : undefined,
    ready: s.stage === 'door' ? Object.keys(s.ready) : undefined, late: s.stage === 'door' ? Math.max(0, s.showMin - now) : undefined,
  };
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || !P(s, pid) || P(s, pid).spectator) return {};
  return { pick: s.stage === 'pick' ? s.pick[pid] : undefined, used: s.used[pid] || {} };
}
