import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, show, showDone, best, rnd } from '../../shared/round.js';

export { P };
export const MAX_PLAYERS = MAX;
export const HILLS = ['hill', 'peak'];
export const GOALS = [2, 3, 4];
export const TIMERS = [0, 30, 60];
const LEN = { hill: [0, 0, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2], peak: [0, 0, 3, 5, 7, 9, 11, 13, 11, 9, 7, 5, 3] };
export const COLS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const lenOf = (st, c) => LEN[st.hill][c];

export const newGame = (hostId) => newState(hostId, { hill: 'hill', goal: 3, timer: 0 });
export function sanitizeSettings(st, p) {
  if ('hill' in p) st.hill = oneOf(p.hill, HILLS, st.hill);
  if ('goal' in p) st.goal = oneOf(p.goal, GOALS, st.goal);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 2;
export const cantStart = (st, n) => (n < 2 ? { n: 2 - n } : null);
export function addPlayer(s, p) {
  const q = add(s, p);
  if (s.phase === 'play' && !q.spectator && !s.c[q.id]) { s.c[q.id] = fresh(); if (s.stage === 'climb') s.c[q.id].st = 'camp'; }
  return q;
}
export const setConnected = conn;
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  delete s.c[id];
  if (seated(s).length < 2) { finish(s, now); return; }
  check(s, now);
}
const fresh = () => ({ camp: {}, up: {}, st: 'roll', dice: null, opts: null, rolls: 0, falls: 0, tops: 0, best: 0, run: 0, at: 0 });
export const flags = (s) => Math.max(1, Math.ceil(s.size / 6));

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.size = active(s).length;
  s.c = Object.fromEntries(seated(s).map((p) => [p.id, fresh()]));
  s.top = {};
  s.day = 0;
  log(s, 'start');
  nextDay(s, now);
  return null;
}
export const backToLobby = lobby;
export const closed = (s, c) => (s.top[c]?.length || 0) >= flags(s);

function nextDay(s, now) {
  s.day++;
  for (const p of seated(s)) { const x = s.c[p.id]; Object.assign(x, { up: {}, st: 'roll', dice: null, opts: null, run: 0, at: now + rnd(600, 2200) }); }
  s.news = null;
  setStage(s, 'climb', now, s.settings.timer * 1000);
}
export const waiting = (s) => (s.phase === 'play' && s.stage === 'climb' ? active(s).filter((p) => ['roll', 'pick'].includes(s.c[p.id].st)).map((p) => p.id) : []);
function check(s, now) { if (s.stage === 'climb' && !waiting(s).length) dusk(s, now); }

const height = (x, c) => x.up[c] ?? x.camp[c] ?? 0;
export function canStep(s, x, c, extra = []) {
  if (closed(s, c) || height(x, c) >= lenOf(s.settings, c)) return false;
  return c in x.up || extra.includes(c) || Object.keys(x.up).length + extra.length < 3;
}
export function options(s, x, d) {
  const out = [];
  for (const [i, j, k, l] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]]) {
    const a = d[i] + d[j];
    const b = d[k] + d[l];
    const A = canStep(s, x, a);
    const B = canStep(s, x, b);
    const both = A && B && (a === b || canStep(s, x, b, a in x.up ? [] : [a]));
    const pair = { d: [i, j, k, l], s: [a, b] };
    if (both) {
      const two = a === b ? height(x, a) + 2 <= lenOf(s.settings, a) : true;
      out.push({ ...pair, go: a === b ? (two ? [a, a] : [a]) : [a, b] });
    } else { if (A) out.push({ ...pair, go: [a] }); if (B && a !== b) out.push({ ...pair, go: [b] }); if (!A && !B) out.push({ ...pair, go: [] }); }
  }
  return out;
}
export function bustChance(s, x) {
  let bad = 0;
  for (let n = 0; n < 1296; n++) { const d = [n % 6, Math.floor(n / 6) % 6, Math.floor(n / 36) % 6, Math.floor(n / 216)].map((v) => v + 1); let ok = false; for (const [i, j, k, l] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]]) if (canStep(s, x, d[i] + d[j]) || canStep(s, x, d[k] + d[l])) { ok = true; break; } if (!ok) bad++; }
  return bad / 1296;
}

function roll(s, id, now) {
  const x = s.c[id];
  x.dice = [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 6));
  x.rolls++;
  x.run++;
  x.opts = options(s, x, x.dice);
  x.at = now + rnd(900, 1900);
  if (x.opts.some((o) => o.go.length)) { x.st = 'pick'; return; }
  x.st = 'fell';
  x.lost = Object.entries(x.up).reduce((a, [c, h]) => a + h - (x.camp[c] || 0), 0);
  x.was = x.up;
  x.up = {};
  x.falls++;
  log(s, 'fall', { pid: id, lost: x.lost });
  check(s, now);
}
function camp(s, id, now) {
  const x = s.c[id];
  x.st = 'camp';
  x.best = Math.max(x.best, x.run);
  Object.assign(x.camp, x.up);
  x.up = {};
  log(s, 'camp', { pid: id });
  check(s, now);
}
function dusk(s, now) {
  const news = [];
  for (const c of COLS) {
    if (closed(s, c)) continue;
    const got = seated(s).filter((p) => (s.c[p.id].camp[c] || 0) >= lenOf(s.settings, c) && !s.top[c]?.includes(p.id)).map((p) => p.id);
    if (!got.length) continue;
    (s.top[c] ||= []).push(...got);
    got.forEach((id) => { s.c[id].tops++; });
    news.push({ c, ids: got, shut: closed(s, c) });
  }
  seated(s).forEach((p) => { p.score = s.c[p.id].tops; });
  s.news = news;
  news.forEach((n) => log(s, 'top', { c: n.c, pid: n.ids[0], n: n.ids.length }));
  show(s, 'dusk', now, news.length ? 3400 : 1900, news.length ? 6500 : 4200);
}
const steps = (s, id) => COLS.reduce((a, c) => a + Math.min(1, (s.c[id].camp[c] || 0) / lenOf(s.settings, c)), 0);
const done = (s) => seated(s).some((p) => s.c[p.id].tops >= s.settings.goal) || COLS.filter((c) => !closed(s, c)).length === 0 || s.day >= 40;
function finish(s, now) {
  const ids = seated(s).map((p) => p.id).filter((id) => s.c[id]);
  const top = Math.max(0, ...ids.map((id) => s.c[id].tops));
  const lead = ids.filter((id) => s.c[id].tops === top);
  const far = Math.max(0, ...lead.map((id) => steps(s, id)));
  const win = lead.filter((id) => steps(s, id) >= far - 1e-9);
  const c = Object.fromEntries(ids.map((id) => [id, s.c[id]]));
  close(s, now, {
    win, top: s.top, days: s.day, steps: Object.fromEntries(ids.map((id) => [id, Math.round(steps(s, id) * 100) / 100])),
    awards: { nerve: best(s, c, (x) => x.best, 4), faller: best(s, c, (x) => x.falls, 2), roller: best(s, c, (x) => x.rolls, 6) }, stats: Object.fromEntries(ids.map((id) => [id, { best: c[id].best, falls: c[id].falls, rolls: c[id].rolls }])),
  }, win.map((id) => P(s, id)));
}

export function act(s, pid, m, now) {
  const x = s.c[pid];
  if (!P(s, pid) || !x) return 'not-now';
  if (m.a === 'ready') { if (s.stage !== 'dusk') return 'not-now'; s.ready[pid] = true; return null; }
  if (s.stage !== 'climb') return 'not-now';
  if (m.a === 'roll') { if (x.st !== 'roll') return 'not-now'; roll(s, pid, now); return null; }
  if (m.a === 'camp') { if (x.st !== 'roll' || !Object.keys(x.up).length) return 'not-now'; camp(s, pid, now); return null; }
  if (m.a === 'step') {
    if (x.st !== 'pick') return 'not-now';
    const o = x.opts[Number(m.i)];
    if (!o?.go.length) return 'bad';
    for (const c of o.go) x.up[c] = height(x, c) + 1;
    x.last = o.go;
    x.st = 'roll';
    x.opts = null;
    x.at = now + rnd(700, 1600);
    return null;
  }
  return 'unknown';
}
export function botStep(s, id, now) {
  const x = s.c[id];
  if (x.st === 'pick') {
    const val = (o) => o.go.reduce((a, c) => a + (1 / lenOf(s.settings, c)) * (1 + height(x, c) / lenOf(s.settings, c)) - (c in x.up ? 0 : 0.1), 0);
    const i = x.opts.map((o, k) => [o.go.length ? val(o) : -9, k]).sort((a, b) => b[0] - a[0])[0][1];
    act(s, id, { a: 'step', i }, now);
    return;
  }
  const n = Object.keys(x.up).length;
  const topped = Object.entries(x.up).some(([c, h]) => h >= lenOf(s.settings, c));
  const gain = Object.entries(x.up).reduce((a, [c, h]) => a + (h - (x.camp[c] || 0)) / lenOf(s.settings, c), 0);
  const p = n ? bustChance(s, x) : 0;
  const stop = n && (topped ? p > 0.12 : n === 3 && p * gain > (1 - p) * 0.2);
  act(s, id, { a: stop ? 'camp' : 'roll' }, now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'dusk') { if (!showDone(s, now)) return false; if (done(s)) finish(s, now); else nextDay(s, now); return true; }
  if (s.deadline && now >= s.deadline) { waiting(s).forEach((id) => { if (s.stage === 'climb') camp(s, id, now); }); check(s, now); return true; }
  let hit = false;
  for (const id of waiting(s)) if (P(s, id).bot && now >= s.c[id].at) { botStep(s, id, now); hit = true; if (s.stage !== 'climb') break; }
  if (hit) return true;
  if (!waiting(s).length) { check(s, now); return true; }
  return false;
}
export const hurry = (s, now) => (s.stage === 'climb' ? hurryUp(s, now, 15000) : 'not-now');

const pack = (o) => Object.entries(o).map(([c, h]) => `${c}.${h}`).join(' ');
export const unpack = (t) => Object.fromEntries((t || '').split(' ').filter(Boolean).map((x) => x.split('.').map(Number)));
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  return { ...v, day: s.day, top: s.top, flags: flags(s), news: s.stage === 'dusk' ? s.news : undefined, wait: waiting(s), c: Object.fromEntries(seated(s).map((p) => { const x = s.c[p.id]; return [p.id, [pack(x.camp), pack(x.up), x.st, x.run]]; })), ready: s.stage === 'dusk' ? Object.keys(s.ready) : undefined };
}
export function privateView(s, pid) {
  const x = s.phase === 'play' && s.c?.[pid];
  if (!x || P(s, pid)?.spectator) return {};
  return { st: x.st, dice: x.dice, opts: x.st === 'pick' ? x.opts : undefined, run: x.run, last: x.last, lost: x.st === 'fell' ? x.lost : undefined, was: x.st === 'fell' ? pack(x.was || {}) : undefined, bust: x.st === 'roll' && s.stage === 'climb' && Object.keys(x.up).length ? Math.round(bustChance(s, x) * 100) : undefined };
}
