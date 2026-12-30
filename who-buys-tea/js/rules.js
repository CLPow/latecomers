import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, showDone, rnd, pickOf } from '../../shared/round.js';

export { P };
export const MAX_PLAYERS = MAX;
export const MODES = ['cups', 'straw', 'race', 'pour'];
export const PAYS = [1, 2, 3];
export const RACE_MS = 11000;
const LAPS = 9;

export const newGame = (hostId) => newState(hostId, { mode: 'cups', pay: 1, rest: true, skip: [] }, { tab: {}, last: [] });
export function sanitizeSettings(st, p) {
  if ('mode' in p) st.mode = oneOf(p.mode, MODES, st.mode);
  if ('pay' in p) st.pay = oneOf(p.pay, PAYS, st.pay);
  if ('rest' in p) st.rest = !!p.rest;
  if (Array.isArray(p.skip)) st.skip = [...new Set(p.skip.map(String))].slice(0, MAX);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export const addPlayer = (s, p) => add(s, p);
export const setConnected = conn;
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play' || !s.in.includes(id)) return;
  s.in = s.in.filter((x) => x !== id);
  if (s.in.length < 2) { finish(s, now, s.pay.filter((x) => x !== id)); return; }
  if (s.stage === 'reveal') { s.pay = s.pay.filter((x) => x !== id); return; }
  if (s.stage === 'race') { s.order = s.order.filter((x) => x !== id); return; }
  if (s.stage === 'cups') {
    const at = s.own[id] ?? s.cups.map((c, i) => i).filter((i) => !s.cups[i].gone && !Object.values(s.own).includes(i))[0];
    delete s.own[id];
    if (s.cups[at]) { s.cups[at].gone = true; if (s.cups[at].cold) { s.cups[at].cold = false; const hot = s.cups.filter((c) => !c.gone && !c.cold); if (hot.length) pickOf(hot).cold = true; } }
    const cold = shuffle(s.cups.filter((c) => !c.gone && c.cold));
    cold.slice(count(s)).forEach((c) => { c.cold = false; });
  }
  if (s.stage === 'straw') for (const q of Object.keys(s.pick)) if (s.pick[q] === id) s.pick[q] = 'keep';
  check(s, now);
}
export const count = (s) => Math.min(s.settings.pay, s.in.length - 1);

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  let pool = active(s).map((p) => p.id);
  const cut = (f) => { const q = pool.filter(f); if (q.length >= 2) pool = q; };
  cut((id) => !s.settings.skip.includes(id));
  if (s.settings.rest) cut((id) => !s.last.includes(id));
  s.in = pool;
  s.pay = [];
  s.mode = s.settings.mode;
  s.pick = {};
  seated(s).forEach((p) => { p.score = s.tab[p.id] || 0; });
  log(s, 'start', { mode: s.mode });
  const k = count(s);
  if (s.mode === 'cups') {
    s.cups = shuffle(s.in.map((_, i) => ({ cold: i < k })));
    s.own = {};
  } else if (s.mode === 'straw') {
    const len = shuffle(Array.from({ length: Math.max(12, s.in.length) }, (_, i) => i + 1)).slice(0, s.in.length);
    s.len = Object.fromEntries(s.in.map((id, i) => [id, len[i]]));
    s.was = { ...s.len };
  } else if (s.mode === 'race') {
    s.order = shuffle(s.in.slice());
    s.runs = Object.fromEntries(s.order.map((id, i) => [id, track(i, s.order.length)]));
    setStage(s, 'race', now, RACE_MS);
    s.cheer = {};
    return null;
  } else {
    s.line = Math.round(rnd(55, 92));
    s.seed = Math.round(rnd(1, 999));
    s.pour = {};
  }
  setStage(s, s.mode, now);
  planBots(s, now, s.in, 1200, 5200);
  return null;
}
export const backToLobby = lobby;

function track(place, n) {
  const end = 100 - (n > 1 ? (place / (n - 1)) * 16 : 0);
  const out = [0];
  for (let i = 1; i < LAPS; i++) out.push(Math.max(out[i - 1] + 2, Math.min(94, (i / LAPS) * end + rnd(-11, 11) * Math.sin((Math.PI * i) / LAPS))));
  out.push(end);
  return out.map((x) => Math.round(x * 10) / 10);
}

const todo = (s, id) => (s.mode === 'cups' ? s.own[id] === undefined : s.mode === 'straw' ? !s.pick[id] : s.mode === 'pour' ? s.pour[id] === undefined : false);
export const waiting = (s) => (s.phase === 'play' && ['cups', 'straw', 'pour'].includes(s.stage) ? s.in.filter((id) => here(P(s, id)) && todo(s, id)) : []);
function check(s, now) { if (['cups', 'straw', 'pour'].includes(s.stage) && !waiting(s).length) settle(s, now); }

const free = (s) => s.cups.map((c, i) => i).filter((i) => !s.cups[i].gone && !Object.values(s.own).includes(i));
function settle(s, now) {
  const k = count(s);
  if (s.mode === 'cups') {
    const left = shuffle(free(s));
    for (const id of s.in) if (s.own[id] === undefined) s.own[id] = left.pop();
    s.pay = s.in.filter((id) => s.cups[s.own[id]]?.cold);
  } else if (s.mode === 'straw') {
    s.moves = [];
    for (const id of shuffle(s.in.slice())) {
      const to = s.pick[id];
      if (!to || to === 'keep' || !s.in.includes(to)) continue;
      [s.len[id], s.len[to]] = [s.len[to], s.len[id]];
      s.moves.push([id, to]);
    }
    s.pay = s.in.slice().sort((a, b) => s.len[a] - s.len[b]).slice(0, k);
  } else if (s.mode === 'race') {
    s.pay = s.order.slice(-k);
  } else {
    for (const id of s.in) s.pour[id] ??= Math.max(5, Math.min(100, s.line + Math.round(rnd(-22, 22))));
    const off = Object.fromEntries(s.in.map((id) => [id, miss(s, s.pour[id]) + Math.random() * 0.01]));
    s.pay = s.in.slice().sort((a, b) => off[b] - off[a]).slice(0, k);
  }
  log(s, 'pay', { ids: s.pay });
  show(s, 'reveal', now, { cups: 4200, straw: 5200, race: 2600, pour: 4200 }[s.mode], 16000);
}
export const miss = (s, v) => (v > 100 ? 100 + v : Math.abs(v - s.line));

function finish(s, now, ids) {
  ids.forEach((id) => { s.tab[id] = (s.tab[id] || 0) + 1; });
  s.last = ids.slice();
  seated(s).forEach((p) => { p.score = s.tab[p.id] || 0; });
  close(s, now, { pay: ids, mode: s.mode, close: s.mode === 'pour' && s.in.length ? s.in.slice().sort((a, b) => miss(s, s.pour[a] ?? 0) - miss(s, s.pour[b] ?? 0))[0] : null }, []);
}

export function act(s, pid, m, now) {
  if (!P(s, pid)) return 'not-now';
  if (m.a === 'ready') { if (s.stage !== 'reveal') return 'not-now'; s.ready[pid] = true; return null; }
  if (m.a === 'cheer') {
    if (s.stage !== 'race' || now - (s.cheer[pid] || 0) < 900) return null;
    s.cheer[pid] = now;
    log(s, 'cheer', { pid });
    return null;
  }
  if (!s.in.includes(pid)) return 'not-now';
  if (m.a === 'cup') {
    if (s.stage !== 'cups') return 'not-now';
    if (!free(s).includes(m.i)) return s.own[pid] === m.i ? null : 'taken';
    s.own[pid] = m.i;
    check(s, now);
    return null;
  }
  if (m.a === 'straw') {
    if (s.stage !== 'straw') return 'not-now';
    if (m.to !== 'keep' && (m.to === pid || !s.in.includes(m.to))) return 'who';
    s.pick[pid] = m.to;
    check(s, now);
    return null;
  }
  if (m.a === 'pour') {
    if (s.stage !== 'pour' || s.pour[pid] !== undefined || !Number.isFinite(m.v)) return 'not-now';
    s.pour[pid] = Math.max(0, Math.min(110, Math.round(m.v * 10) / 10));
    check(s, now);
    return null;
  }
  return 'unknown';
}
function bot(s, id, now) {
  if (s.mode === 'cups') act(s, id, { a: 'cup', i: pickOf(free(s)) }, now);
  else if (s.mode === 'straw') act(s, id, { a: 'straw', to: s.len[id] > 5 && Math.random() < 0.85 ? 'keep' : pickOf(s.in.filter((x) => x !== id)) }, now);
  else act(s, id, { a: 'pour', v: s.line + rnd(-9, 9) + rnd(-7, 7) }, now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'race') { if (now < s.deadline) return false; settle(s, now); return true; }
  if (s.stage === 'reveal') { if (!showDone(s, now)) return false; finish(s, now, s.pay); return true; }
  if (s.deadline && now >= s.deadline) { settle(s, now); return true; }
  const due = botsDue(s, now, waiting(s));
  for (const id of due) { if (s.stage === 'reveal') break; bot(s, id, now); }
  if (due.length) return true;
  if (!waiting(s).length) { check(s, now); return true; }
  return false;
}
export const hurry = (s, now) => (['cups', 'straw', 'pour'].includes(s.stage) ? hurryUp(s, now, 10000) : 'not-now');
export function resumed(s, now) { if (s.stage === 'race') { s.stageAt = now - RACE_MS + 2500; s.deadline = now + 2500; } }

export function publicView(s, now) {
  const v = { ...publicBase(s, now), tab: s.tab };
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  const end = s.stage === 'reveal';
  const o = { ...v, mode: s.mode, in: s.in, k: count(s), wait: waiting(s), age: now - s.stageAt, pay: end ? s.pay : undefined, ready: end ? Object.keys(s.ready) : undefined };
  if (s.mode === 'cups') return { ...o, cups: s.cups.map((c) => (c.gone ? -1 : end ? Number(c.cold) : 0)), own: s.own };
  if (s.mode === 'straw') return { ...o, locked: Object.keys(s.pick), len: end ? s.len : undefined, was: end ? s.was : undefined, moves: end ? s.moves : undefined };
  if (s.mode === 'race') return { ...o, runs: s.runs, order: end ? s.order : undefined };
  return { ...o, line: s.line, seed: s.seed, done: Object.keys(s.pour), pour: end ? s.pour : undefined };
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || !s.in.includes(pid)) return {};
  if (s.mode === 'straw') return { len: s.was[pid], pick: s.pick[pid] };
  if (s.mode === 'pour') return { pour: s.pour[pid] };
  return {};
}
