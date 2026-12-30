import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, showDone, best } from '../../shared/round.js';

export { P };
export const MAX_PLAYERS = MAX;
export const RIDES = [2, 3, 5];
export const RISKS = ['calm', 'normal', 'wild'];
export const TIMERS = [0, 8, 15, 30];
export const WARN = ['cable', 'smoke', 'flicker', 'rattle'];
const LOOT = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20];
const SET = { calm: [4, 2], normal: [3, 3], wild: [3, 4] };

export const newGame = (hostId) => newState(hostId, { rides: 3, risk: 'normal', timer: 0 });
export function sanitizeSettings(st, p) {
  if ('rides' in p) st.rides = oneOf(p.rides, RIDES, st.rides);
  if ('risk' in p) st.risk = oneOf(p.risk, RISKS, st.risk);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 3;
export const cantStart = (st, n) => (n < 3 ? { n: 3 - n } : null);
export const addPlayer = (s, p) => add(s, p);
export const setConnected = conn;
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  s.inside = s.inside.filter((x) => x !== id);
  if (seated(s).length < 2) { finish(s, now); return; }
  if (s.stage === 'choose') { delete s.pick[id]; check(s, now); }
}
const stat = (s, id) => (s.stats[id] ||= { floors: 0, fell: 0, top: 0, early: 0, best: 0 });

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.ride = -1;
  s.stats = {};
  s.poke = {};
  log(s, 'start', { rides: s.settings.rides });
  nextRide(s, now);
  return null;
}
export const backToLobby = lobby;

function nextRide(s, now) {
  if (s.ride + 1 >= s.settings.rides) { finish(s, now); return; }
  s.ride++;
  const [kinds, each] = SET[s.settings.risk];
  s.deck = shuffle([...LOOT.map((v) => ({ v })), ...WARN.slice(0, kinds).flatMap((w) => Array.from({ length: each }, () => ({ w })))]);
  s.floor = 0;
  s.seen = {};
  s.held = 0;
  s.rest = 0;
  s.cards = [];
  s.inside = active(s).map((p) => p.id);
  s.size = s.inside.length;
  s.gone = {};
  s.left = [];
  log(s, 'ride', { q: s.ride + 1 });
  climb(s, now);
}
function climb(s, now) {
  s.floor++;
  const c = s.deck.pop() || { v: 5 };
  s.cards.push(c.w || c.v);
  if (c.w) {
    s.seen[c.w] = (s.seen[c.w] || 0) + 1;
    s.card = { w: c.w, n: s.seen[c.w] };
    if (s.seen[c.w] >= 2) {
      s.lost = { ids: s.inside.slice(), held: s.held };
      s.inside.forEach((id) => { stat(s, id).fell++; });
      log(s, 'drop', { q: s.inside.length, floor: s.floor, w: c.w });
      s.inside = [];
      show(s, 'drop', now, s.left.length ? 8600 : 7600, 14000);
      return;
    }
    log(s, 'warn', { w: c.w, floor: s.floor });
  } else {
    const total = c.v * Math.max(1, Math.round(s.size / 4));
    const each = Math.floor(total / s.inside.length);
    s.held += each;
    s.rest += total - each * s.inside.length;
    s.card = { v: total, each, look: 1 + (c.v % 4) };
    log(s, 'loot', { each, floor: s.floor });
  }
  s.inside.forEach((id) => { const st = stat(s, id); st.floors++; st.top = Math.max(st.top, s.floor); });
  setStage(s, 'floor', now, 0);
  s.until = now + (s.left.length ? 3300 : 2300);
}
function choose(s, now) {
  s.pick = {};
  s.left = [];
  setStage(s, 'choose', now, s.settings.timer * 1000);
  planBots(s, now, s.inside, 700, 3200);
}
export const waiting = (s) => (s.phase === 'play' && s.stage === 'choose' ? s.inside.filter((id) => here(P(s, id)) && !s.pick[id]) : []);
function check(s, now) { if (s.stage === 'choose' && !waiting(s).length) move(s, now); }
function move(s, now) {
  const out = s.inside.filter((id) => (s.pick[id] ? s.pick[id] === 'off' : !here(P(s, id))));
  s.left = [];
  if (out.length) {
    const tip = Math.floor(s.rest / out.length);
    s.rest -= tip * out.length;
    for (const id of out) {
      const n = s.held + tip;
      P(s, id).score += n;
      s.gone[id] = n;
      const st = stat(s, id);
      st.best = Math.max(st.best, n);
      if (s.floor <= 2) st.early++;
      s.left.push({ id, n });
    }
    s.inside = s.inside.filter((id) => !out.includes(id));
    log(s, 'off', { q: out.length, who: out[0], floor: s.floor, got: s.held + tip });
  }
  if (!s.inside.length) { show(s, 'home', now, 2600, 8000); return; }
  climb(s, now);
}
function finish(s, now) {
  const st = s.stats || {};
  close(s, now, {
    awards: { brave: best(s, st, (x) => x.top, 4), faller: best(s, st, (x) => x.fell, 2), haul: best(s, st, (x) => x.best), stairs: best(s, st, (x) => x.early) },
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))),
  });
}

export function act(s, pid, m, now) {
  if (!P(s, pid)) return 'not-now';
  if (m.a === 'go') {
    if (s.stage !== 'choose' || !s.inside.includes(pid)) return 'not-now';
    s.pick[pid] = m.off ? 'off' : 'stay';
    check(s, now);
    return null;
  }
  if (m.a === 'undo') { if (s.stage !== 'choose' || !s.pick[pid]) return 'not-now'; delete s.pick[pid]; return null; }
  if (m.a === 'shake') {
    if (s.inside.includes(pid) || !['choose', 'floor'].includes(s.stage) || now - (s.poke[pid] || 0) < 3500 || now - (s.poke.at || 0) < 500) return null;
    s.poke[pid] = s.poke.at = now;
    log(s, 'shake', { pid });
    return null;
  }
  if (m.a === 'ready') { if (!['drop', 'home'].includes(s.stage)) return 'not-now'; s.ready[pid] = true; return null; }
  return 'unknown';
}
function botGo(s, id, now) {
  const bad = s.deck.filter((c) => c.w && s.seen[c.w]).length / Math.max(1, s.deck.length);
  const gain = LOOT.reduce((a, b) => a + b, 0) / LOOT.length / 4 / Math.max(0.12, s.inside.length / s.size);
  const nerve = 0.75 + (id.charCodeAt(4) % 9) / 14;
  const want = (1 - bad) * gain * nerve - bad * s.held;
  act(s, id, { a: 'go', off: s.floor > 1 && Math.random() < 1 / (1 + Math.exp(want * 1.3 + 0.6)) }, now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'floor') { if (now < s.until) return false; choose(s, now); return true; }
  if (s.stage !== 'choose') { if (!showDone(s, now)) return false; nextRide(s, now); return true; }
  if (s.deadline && now >= s.deadline) { s.inside.forEach((id) => { s.pick[id] ||= 'off'; }); move(s, now); return true; }
  const due = botsDue(s, now, waiting(s));
  for (const id of due) { if (s.stage !== 'choose') break; botGo(s, id, now); }
  if (due.length) return true;
  if (!waiting(s).length) { check(s, now); return true; }
  return false;
}
export const hurry = (s, now) => (s.stage === 'choose' ? hurryUp(s, now, 8000) : 'not-now');
export function resumed(s, now) { if (s.stage === 'floor') s.until = now + 2300; }

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  const [kinds] = SET[s.settings.risk];
  return {
    ...v, ride: s.ride, rides: s.settings.rides, floor: s.floor, card: s.card, cards: s.cards.slice(-7), seen: s.seen, kinds: WARN.slice(0, kinds), held: s.stage === 'drop' ? s.lost.held : s.held, rest: s.rest,
    inside: s.stage === 'drop' ? s.lost.ids : s.inside, left: s.deadline ? v.left : 0, off: s.left, gone: s.gone, wait: waiting(s),
    risk: s.stage === 'choose' ? Math.round((100 * s.deck.filter((c) => c.w && s.seen[c.w]).length) / Math.max(1, s.deck.length)) : undefined,
    locked: s.stage === 'choose' ? Object.keys(s.pick) : undefined, ready: ['drop', 'home'].includes(s.stage) ? Object.keys(s.ready) : undefined, age: now - s.stageAt,
  };
}
export function privateView(s, pid) { return s.phase === 'play' && s.stage === 'choose' && s.pick[pid] ? { pick: s.pick[pid] } : {}; }
