import { MAX, P, seated, here, newState, addPlayer as join, removePlayer as drop, setConnected, shuffle, oneOf, hurryUp, publicBase, log } from '../../shared/kit-state.js';
import { houseBot, waitingRoom } from '../../shared/tables.js';
import { LIBRARY } from './library.js';
import { mark } from './mark.js';

export { P, setConnected };
export const MAX_PLAYERS = MAX;
export const TIMERS = ['off', 'on'];
export const SOUND = ['apart', 'together'];
export const MODES = ['parts', 'detective'];
export const TRIES = 3;
export const PRESSES = 4;
const MIN = { read: 4, search: 3, talk: 8, prove: 6, vote: 3, cast: 1.5 };
const TOLD = ['found', 'shown', 'claim', 'note', 'told', 'whisper', 'asked', 'surfaced', 'line', 'counted', 'proved', 'failed', 'wrong', 'opened', 'broke', 'pressed'];

export const byId = (id) => LIBRARY.find((c) => c.id === id) || LIBRARY[0];
export const minPlayers = () => 1;
export const cantStart = (settings, n) => (n < minPlayers() ? { n: minPlayers() - n } : null);
export const newGame = (hostId) => newState(hostId, { case: 'us-lastpour', timer: 'off', sound: 'apart', mode: 'parts' });
export function addPlayer(s, p) {
  const known = !!P(s, p.id);
  const q = join(s, p, { late: true });
  if (!known && !q.spectator && s.phase === 'play' && s.stage === 'cast') [...s.tables].sort((a, b) => a.room.length - b.room.length)[0].room.push(q.id);
  return q;
}
export function sanitizeSettings(st, patch) {
  if ('case' in patch && LIBRARY.some((c) => c.id === patch.case)) st.case = patch.case;
  st.timer = oneOf(patch.timer ?? st.timer, TIMERS, 'off');
  st.mode = oneOf(patch.mode ?? st.mode, MODES, 'parts');
  st.sound = oneOf(patch.sound ?? st.sound, SOUND, 'apart');
}

const caseOf = (s) => byId(s.settings.case);
export const tableOf = (s, pid) => s.tables?.find((t) => (t.det ? t.room : Object.values(t.seats)).includes(pid)) || null;
export const roleOf = (t, pid) => Object.keys(t.seats).find((r) => t.seats[r] === pid) || null;
const pids = (t) => (t.det ? t.room : Object.values(t.seats).filter(Boolean));
const last = (C) => C.acts || 2;
const loose = (C, a) => C.cards.filter(([, , x, from]) => x <= a && !from);
const DROP_MS = 8000;
const human = (s, id, now = Infinity) => { const p = P(s, id); return !!p && !p.bot && !p.spectator && (p.on || now - p.offAt < DROP_MS); };
const say = (t, s, k, d = {}) => { t.n++; t.log.push({ st: s.step, ...d, n: t.n, k }); if (t.log.length > 900) t.log.splice(0, 200); };

export function steps(C, det) {
  const N = last(C);
  const act = (a) => C.scenes.filter((x) => x.act === a).map((x) => ({ k: 'scene', id: x.id, act: a }));
  const out = [{ k: 'cast', act: 0 }, ...act(0), { k: 'read', act: 1 }];
  for (let a = 1; a <= N; a++) {
    out.push(...act(a));
    if (a > 1) out.push({ k: 'read', act: a });
    out.push({ k: 'search', act: a }, { k: 'talk', act: a });
    if (C.proofs?.some((p) => p[1] === a)) out.push({ k: 'prove', act: a });
  }
  out.push(...act(N + 1), { k: 'vote', act: N + 1 }, { k: 'count', act: N + 1 }, { k: 'end', act: N + 2 }, { k: 'replay', act: N + 2 });
  return det ? out.filter((x) => x.k !== 'cast' && x.k !== 'read') : out;
}

export function startGame(s, now) {
  const ids = seated(s).filter((p) => p.bot || p.on).map((p) => p.id);
  if (ids.length < minPlayers()) return 'need-more';
  const C = caseOf(s);
  s.phase = 'play';
  s.round++;
  s.log = [];
  s.players.forEach((p) => { p.score = 0; });
  const people = shuffle(ids.filter((id) => !P(s, id).bot));
  const bots = ids.filter((id) => P(s, id).bot);
  const det = s.settings.mode === 'detective' || ids.length <= 1;
  s.det = det;
  s.steps = steps(C, det);
  const k = Math.max(1, Math.ceil(people.length / C.max));
  s.tables = Array.from({ length: k }, (_, i) => ({ id: i + 1, det, seats: Object.fromEntries(C.cast.map((c) => [c.id, null])), room: [], cards: {}, picks: {}, votes: {}, asked: {}, honest: {}, proofs: {}, prop: null, hints: {}, locks: {}, broke: {}, press: {}, log: [], n: 0, end: null }));
  people.forEach((id, i) => s.tables[i % k].room.push(id));
  if (!det) for (const t of s.tables) while (bots.length && t.room.length < C.max) t.room.push(bots.pop());
  for (const id of bots) drop(s, id);
  s.paused = false;
  enter(s, 0, now);
  return null;
}

const lineOf = (s, t) => { const st = s.steps[s.step]; const C = caseOf(s); return st.k === 'end' ? C.ends[t.end]?.lines : st.k === 'scene' ? C.scenes.find((x) => x.id === st.id).lines : null; };
const playable = (t, l) => l && (!l.flex || true);
function lineMs(s) {
  if (s.stage === 'replay') return caseOf(s).replay[s.line] || 0;
  return Math.max(...s.tables.map((t) => lineOf(s, t)?.[s.line]?.ms || 0));
}
function lineCount(s) { return s.stage === 'replay' ? caseOf(s).replay.length : Math.max(...s.tables.map((t) => lineOf(s, t)?.length || 0)); }

function enter(s, i, now) {
  s.step = i;
  const st = s.steps[i];
  s.stage = st.k;
  s.act = st.act;
  s.ref = st.id || '';
  s.stageAt = now;
  s.turnId++;
  s.ready = {};
  s.skip = {};
  s.line = -1;
  s.dur = 0;
  s.deadline = 0;
  const C = caseOf(s);
  if (s.steps[i - 1]?.k === 'cast') for (const t of s.tables) fillSeats(s, t);
  if (st.k === 'search') for (const t of s.tables) { const left = loose(C, st.act).filter(([id]) => !t.cards[id]).length; const n = pids(t).filter((id) => P(s, id)?.bot || human(s, id)).length; pids(t).forEach((id) => { t.picks[id] = Math.max(2, Math.ceil(left / Math.max(1, n))); }); }
  if (st.k === 'talk') for (const t of s.tables) for (const r of Object.keys(t.seats)) if (t.det || P(s, t.seats[r])?.bot) t.tellAt = { ...(t.tellAt || {}), [`${r}${st.act}`]: now + 3000 + Math.random() * 14000 };
  if (st.k === 'prove') for (const t of s.tables) openProofs(s, t, C, st.act);
  if (st.k === 'scene' && C.surface[st.act] && C.scenes.find((x) => x.act === st.act).id === st.id) for (const t of s.tables) surface(s, t, C.surface[st.act]);
  if (st.k === 'count') { s.dur = 9000; s.deadline = now + 9000; s.tables.forEach((t) => count(s, t)); }
  if (['scene', 'end', 'replay'].includes(st.k)) { s.line = 0; s.lineAt = now + (st.k === 'scene' ? 900 : 1600); s.dur = 0; logLine(s); }
  if (s.settings.timer === 'on' && MIN[st.k]) { s.dur = MIN[st.k] * 60000; s.deadline = now + s.dur; }
  log(s, 'step', { k2: st.k, act: st.act });
}
function logLine(s) {
  if (s.stage === 'replay') return;
  for (const t of s.tables) { const l = lineOf(s, t)?.[s.line]; if (playable(t, l)) say(t, s, 'line', { id: l.id, by: l.by }); }
}
function next(s, now) {
  if (s.step + 1 < s.steps.length) { enter(s, s.step + 1, now); return; }
  s.phase = 'over';
  s.deadline = 0;
  s.players.filter((p) => p.score >= 3).forEach((p) => { p.wins++; });
}

function fillSeats(s, t) {
  const C = caseOf(s);
  const free = t.room.filter((id) => P(s, id) && !roleOf(t, id));
  const open = C.cast.filter((c) => !t.seats[c.id]);
  const need = shuffle(open.filter((c) => !c.flex)).concat(open.filter((c) => c.flex));
  for (const id of [...free.filter((x) => !P(s, x).bot), ...free.filter((x) => P(s, x).bot)]) { const c = need.shift(); if (!c) break; t.seats[c.id] = id; }
  for (const c of need) if (!c.flex) { const b = houseBot(s, { emoji: 'a' + (1 + Math.floor(Math.random() * 9)), score: 0 }); b.house = true; t.seats[c.id] = b.id; }
  for (const id of free) if (!roleOf(t, id) && P(s, id)?.bot) drop(s, id);
}
function surface(s, t, ids) {
  const fresh = ids.filter((c) => !t.cards[c]?.shown);
  for (const c of fresh) t.cards[c] = { by: t.cards[c]?.by || null, shown: true };
  if (fresh.length) say(t, s, 'surfaced', { c: fresh });
}
function openProofs(s, t, C, a) {
  for (const k of C.locks) if (k[2] === a && !t.locks[k[0]]) { t.locks[k[0]] = 'late'; give(t, k[6]); say(t, s, 'opened', { lk: k[0], late: 1 }); }
  surface(s, t, loose(C, a).map(([id]) => id));
  t.prop = null;
}
const give = (t, ids) => { for (const c of ids || []) t.cards[c] = { by: t.cards[c]?.by || null, shown: true }; };
export const theory = (a, cards) => `${a}:${[...cards].sort().join()}`;
const proofsOf = (C, a) => (C.proofs || []).filter((p) => p[1] === a);
const openProof = (C, t, a) => proofsOf(C, a).filter((p) => !t.proofs[p[0]]?.end);
const crew = (s, t, now) => pids(t).filter((id) => human(s, id, now));
function endProof(s, t, p, end, now) {
  const x = (t.proofs[p[0]] ||= { n: 0 });
  x.end = end;
  if (end === 'ok') give(t, p[6]);
  say(t, s, end === 'ok' ? 'proved' : 'failed', { p: p[0], ...(t.prop?.p === p[0] ? { by: t.prop.by } : {}) });
  t.prop = null;
  t.provedAt = now;
}
function settle(s, t, C, now) {
  const q = t.prop;
  if (!q) return;
  const need = Math.floor(crew(s, t, now).length / 2) + 1;
  if (q.no.length >= Math.max(1, crew(s, t, now).length - need + 1)) { t.prop = null; return; }
  if (q.yes.length < need) return;
  const p = C.proofs.find((x) => x[0] === q.p);
  if (!q.x) { endProof(s, t, p, 'out', now); return; }
  if (p[5].includes(mark(C.id, p[0], theory(q.x, q.cards)))) { endProof(s, t, p, 'ok', now); return; }
  const v = (t.proofs[p[0]] ||= { n: 0 });
  v.n++;
  say(t, s, 'wrong', { p: p[0], half: mark(C.id, p[0], q.x) === p[4] ? 1 : 0, left: TRIES - v.n, by: q.by });
  if (v.n >= TRIES) endProof(s, t, p, 'out', now); else t.prop = null;
}
const right = (C, q, a) => { const x = C.ask.find((y) => y[0] === q); return !!x && mark(C.id, q, a) === x[2]; };
const guilty = (C) => C.ask[0][1].find((a) => right(C, 'who', a));
function electorate(s, t, bad) {
  const good = (id) => t.votes[id] && t.seats[bad] !== id;
  const real = pids(t).filter((id) => good(id) && !P(s, id)?.bot);
  return real.length ? real : pids(t).filter(good);
}
function count(s, t) {
  const C = caseOf(s);
  const bad = guilty(C);
  const tally = {};
  const who = electorate(s, t, bad);
  for (const id of who) { const v = t.votes[id].who; tally[v] = (tally[v] || 0) + 1; }
  const top = Math.max(0, ...Object.values(tally));
  const first = Object.keys(tally).filter((x) => tally[x] === top);
  t.tally = tally;
  t.end = top && first.length === 1 && first[0] === bad ? 'caught' : 'missed';
  say(t, s, 'counted', { tally });
  for (const id of pids(t)) {
    const p = P(s, id); if (!p) continue;
    const v = t.votes[id] || {};
    p.score = t.seats[bad] === id ? (t.end === 'missed' ? C.ask.length + 2 : 0) : C.ask.reduce((n, [q]) => n + (right(C, q, v[q]) ? (q === 'who' ? 3 : 1) : 0), 0);
  }
  if (C.proofs) t.grade = grade(t, C, who);
}
function grade(t, C, who) {
  const got = [0, 0];
  const add = (n, of) => { got[0] += n; got[1] += of; };
  for (const p of C.proofs) { const x = t.proofs[p[0]]; add(x?.end === 'ok' ? Math.max(1, 3 - x.n - (t.hints[p[0]] ? 1 : 0)) : 0, 3); }
  for (const k of C.locks) add(t.locks[k[0]] === 'open' ? (t.hints[k[0]] ? 1 : 2) : 0, 2);
  add(Object.keys(t.broke).length, Object.keys(C.breaks).length ? new Set(Object.values(C.breaks).map((b) => b[0])).size : 0);
  for (const [q] of C.ask) add(who.length ? (who.filter((id) => right(C, q, t.votes[id][q])).length / who.length) * 3 : 0, 3);
  const pc = Math.round((100 * got[0]) / got[1]);
  return { pc, g: t.end !== 'caught' ? (pc >= 60 ? 'C' : 'D') : pc >= 92 ? 'S' : pc >= 78 ? 'A' : pc >= 58 ? 'B' : 'C', proofs: C.proofs.filter((p) => t.proofs[p[0]]?.end === 'ok').length, broke: Object.keys(t.broke).length, locks: C.locks.filter((k) => t.locks[k[0]] === 'open').length };
}

export function waiting(s, now) {
  if (!['cast', 'read', 'search', 'talk', 'prove', 'vote'].includes(s.stage)) return [];
  const done = (t, id) => (s.stage === 'prove' ? !openProof(caseOf(s), t, s.act).length || t.prop?.yes.includes(id) : s.stage === 'vote' ? !!t.votes[id] : s.ready[id]);
  return s.tables.flatMap((t) => (s.stage === 'cast' ? t.room : pids(t)).filter((id) => human(s, id, now) && !done(t, id)));
}
const people = (s, now) => s.tables.flatMap((t) => (s.stage === 'cast' ? t.room : pids(t)).filter((id) => human(s, id, now)));

export function act(s, pid, m, now) {
  const C = caseOf(s);
  if (m.a === 'take') return take(s, pid, m, now);
  if (m.a === 'pause') { if (!lineCount0(s)) return 'not-now'; s.paused = !s.paused; if (!s.paused) s.lineAt = Math.max(s.lineAt, now + 300); else s.lineAt = s.lineAt; s.turnId++; return null; }
  const t = s.stage === 'cast' ? s.tables.find((x) => x.room.includes(pid)) : tableOf(s, pid);
  if (!t) return 'not-now';
  const role = roleOf(t, pid);
  switch (m.a) {
    case 'role': {
      if (s.stage !== 'cast') return 'not-now';
      if (!(m.r in t.seats)) return 'not-now';
      if (t.seats[m.r] === pid) { t.seats[m.r] = null; delete s.ready[pid]; return null; }
      if (t.seats[m.r]) return 'taken';
      if (role) t.seats[role] = null;
      t.seats[m.r] = pid;
      s.ready[pid] = 1;
      return null;
    }
    case 'ready': {
      if (!['cast', 'read', 'search', 'talk'].includes(s.stage)) return 'not-now';
      if (s.ready[pid]) delete s.ready[pid]; else s.ready[pid] = 1;
      return null;
    }
    case 'skip': {
      if (!lineCount0(s)) return 'not-now';
      s.skip[pid] = 1;
      if (pid === s.hostId || Object.keys(s.skip).filter((x) => human(s, x)).length * 2 > people(s).length) { rest(s); next(s, now); }
      return null;
    }
    case 'search': {
      if (s.stage !== 'search') return 'not-now';
      if (!(t.picks[pid] > 0)) return 'no-picks';
      const c = find(s, t, C, m.at);
      if (!c) return 'empty';
      t.picks[pid]--;
      t.cards[c] = { by: pid, shown: !!t.det };
      say(t, s, t.det ? 'shown' : 'found', { c, by: pid, at: m.at });
      if (!t.picks[pid] || !left(s, t, C)) s.ready[pid] = 1;
      return null;
    }
    case 'show': {
      const c = t.cards[m.c];
      if (!c || c.shown || c.by !== pid) return 'not-now';
      c.shown = true;
      say(t, s, 'shown', { c: m.c, by: pid });
      return null;
    }
    case 'claim': {
      if (!['search', 'talk', 'read'].includes(s.stage)) return 'not-now';
      const at = String(m.at || '').slice(0, 5);
      if (!C.cast.some((c) => c.id === m.who) || !C.places.some(([p]) => p === m.pl) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) return 'incomplete';
      say(t, s, 'claim', { by: pid, who: m.who, pl: m.pl, at });
      return null;
    }
    case 'note': {
      const x = String(m.text || '').trim().slice(0, 140);
      if (!x) return 'empty-text';
      if (!['search', 'talk', 'read'].includes(s.stage)) return 'not-now';
      if (m.to) { if (m.to === pid || !pids(t).includes(m.to)) return 'not-now'; say(t, s, 'whisper', { by: pid, to: m.to, x }); } else say(t, s, 'note', { by: pid, x });
      return null;
    }
    case 'question': {
      const list = C.asks[m.r];
      if (!list || (t.seats[m.r] && !P(s, t.seats[m.r])?.bot) || !['search', 'talk'].includes(s.stage)) return 'not-now';
      if (!(list[m.i] <= s.act)) return 'not-now';
      const k = `${m.r}-${m.i + 1}`;
      if (t.asked[k]) return null;
      t.asked[k] = 1;
      say(t, s, 'asked', { by: pid, r: m.r, q: m.i + 1 });
      return null;
    }
    case 'press': {
      if (!C.breaks || !['search', 'talk', 'prove'].includes(s.stage)) return 'not-now';
      if (!t.cards[m.c]?.shown || !t.log.some((e) => e.k === 'line' && e.id === m.l)) return 'not-now';
      const b = C.breaks[mark(C.id, m.l, m.c)];
      if (b && t.broke[b[0]]) return null;
      if (b && b[1] <= s.act) { t.broke[b[0]] = 1; give(t, b[2]); say(t, s, 'broke', { b: b[0], l: m.l, c: m.c, by: pid }); return null; }
      if ((t.press[s.act] || 0) >= PRESSES) return 'no-press';
      if (!b) t.press[s.act] = (t.press[s.act] || 0) + 1;
      say(t, s, 'pressed', { l: m.l, c: m.c, by: pid });
      return null;
    }
    case 'unlock': {
      const k = C.locks?.find((x) => x[0] === m.k);
      if (!k || k[2] > s.act || t.locks[m.k] || !['search', 'talk'].includes(s.stage)) return 'not-now';
      if (now < (t.lockAt || 0)) return 'slow';
      if (mark(C.id, k[0], String(m.v || '').slice(0, 60)) !== k[5]) { t.lockAt = now + 1500; return 'wrong-code'; }
      t.locks[k[0]] = 'open';
      give(t, k[6]);
      say(t, s, 'opened', { lk: k[0], by: pid });
      return null;
    }
    case 'hint': {
      const p = C.proofs?.find((x) => x[0] === m.id && x[1] === s.act && s.stage === 'prove') || C.locks?.find((x) => x[0] === m.id && x[2] <= s.act);
      if (!p || t.hints[m.id]) return 'not-now';
      t.hints[m.id] = 1;
      return null;
    }
    case 'propose': {
      if (s.stage !== 'prove') return 'not-now';
      const p = openProof(C, t, s.act).find((x) => x[0] === m.p);
      if (!p) return 'not-now';
      if (t.prop && t.prop.by !== pid && human(s, t.prop.by, now)) return 'busy';
      const cards = [...new Set([].concat(m.cards || []))];
      if (m.x && (!p[2].includes(m.x) || cards.length !== p[3] || !cards.every((c) => t.cards[c]?.shown))) return 'incomplete';
      t.prop = { p: p[0], x: m.x || null, cards: m.x ? cards : [], by: pid, yes: [pid], no: [] };
      settle(s, t, C, now);
      return null;
    }
    case 'second': {
      if (s.stage !== 'prove' || !t.prop) return 'not-now';
      if (t.prop.by === pid) { if (!m.v) t.prop = null; return null; }
      for (const k of ['yes', 'no']) t.prop[k] = t.prop[k].filter((x) => x !== pid);
      t.prop[m.v ? 'yes' : 'no'].push(pid);
      settle(s, t, C, now);
      return null;
    }
    case 'vote': {
      if (s.stage !== 'vote') return 'not-now';
      const v = {};
      for (const [q, opts] of C.ask) { if (!opts.includes(m[q])) return 'incomplete'; v[q] = m[q]; }
      t.votes[pid] = v;
      return null;
    }
    case 'honest': {
      if (!['replay', 'end'].includes(s.stage)) return 'not-now';
      t.honest[pid] = !t.honest[pid];
      P(s, pid).score += t.honest[pid] ? 1 : -1;
      return null;
    }
    default: return 'not-now';
  }
}
const lineCount0 = (s) => ['scene', 'end', 'replay'].includes(s.stage);
function rest(s) { if (s.stage === 'replay') return; const n = lineCount(s); while (s.line + 1 < n) { s.line++; logLine(s); } }
const left = (s, t, C) => loose(C, s.act).filter(([id]) => !t.cards[id]).length;
function find(s, t, C, at) { const a = loose(C, s.act).filter(([id, p]) => p === at && !t.cards[id]); return a.length ? a[Math.floor(Math.random() * a.length)][0] : null; }
function take(s, pid, m, now) {
  if (tableOf(s, pid) || s.stage === 'cast') return 'not-now';
  const t = s.tables.find((x) => x.id === m.tb);
  if (!t || t.det || !(m.r in t.seats)) return 'not-now';
  const old = t.seats[m.r];
  if (old && !P(s, old)?.bot) return 'taken';
  if (!old && !['read', 'search', 'talk', 'prove'].includes(s.stage)) return 'not-now';
  move(t, old, pid, m.r);
  if (old) drop(s, old);
  t.picks[pid] ??= s.stage === 'search' ? 2 : 0;
  s.turnId++;
  return null;
}
function move(t, from, to, r) {
  t.seats[r] = to;
  t.room = t.room.map((id) => (id === from ? to : id));
  for (const k of ['picks', 'votes', 'honest']) if (from && from in t[k]) { t[k][to] = t[k][from]; delete t[k][from]; }
  for (const c of Object.values(t.cards)) if (from && c.by === from) c.by = to;
  for (const e of t.log) for (const k of ['by', 'to']) if (from && e[k] === from) e[k] = to;
}
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && tableOf(s, id);
  const r = t && roleOf(t, id);
  const wasOut = !t && s.tables?.find((x) => x.room.includes(id));
  if (wasOut) wasOut.room = wasOut.room.filter((x) => x !== id);
  if (t?.prop) { t.prop = t.prop.by === id ? null : { ...t.prop, yes: t.prop.yes.filter((x) => x !== id), no: t.prop.no.filter((x) => x !== id) }; }
  if (t?.det) t.room = t.room.filter((x) => x !== id);
  if (r && s.stage === 'cast') { t.seats[r] = null; t.room = t.room.filter((x) => x !== id); drop(s, id); return; }
  if (r) { const b = houseBot(s, P(s, id)); b.house = true; move(t, id, b.id, r); if (s.stage === 'talk') t.tellAt = { ...(t.tellAt || {}), [`${r}${s.act}`]: now + 4000 }; }
  drop(s, id);
}

export function hurry(s, now) { if (lineCount0(s)) return 'not-now'; return hurryUp(s, now, ['talk', 'read', 'prove'].includes(s.stage) ? 60000 : 30000); }
export function backToLobby(s) { s.phase = 'lobby'; s.tables = null; s.stage = ''; s.deadline = 0; s.log = []; s.players.filter((p) => p.house).forEach((p) => drop(s, p.id)); s.players.forEach((p) => { p.score = 0; }); }
export function resumed(s, now) { if (s.phase !== 'play') return; if (s.lineAt) s.lineAt = now + 600; }

export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (lineCount0(s)) {
    if (s.paused) { s.lineAt += Math.min(1000, now - (s.tickAt || now)); s.tickAt = now; return false; }
    s.tickAt = now;
    if (now < s.lineAt + lineMs(s)) return false;
    if (s.line + 1 < lineCount(s)) { s.line++; s.lineAt = now; logLine(s); return true; }
    next(s, now);
    return true;
  }
  let changed = bots(s, now);
  if (s.det) for (const p of s.players) if (!p.bot && here(p) && !tableOf(s, p.id)) { const t = [...s.tables].sort((a, b) => a.room.length - b.room.length)[0]; t.room.push(p.id); t.picks[p.id] = 0; s.turnId++; changed = true; }
  if (s.stage === 'prove') {
    const C = caseOf(s);
    for (const t of s.tables) {
      if (t.prop) { const was = t.prop; settle(s, t, C, now); if (t.prop !== was) changed = true; }
      if ((s.deadline && now >= s.deadline) || (!crew(s, t, now).length && now - s.stageAt > 6000)) for (const p of openProof(C, t, s.act)) { endProof(s, t, p, 'out', now); changed = true; }
    }
    if (s.tables.every((t) => !openProof(C, t, s.act).length)) { if (now - Math.max(...s.tables.map((t) => t.provedAt || 0)) < 7500) return changed; next(s, now); return true; }
    return changed;
  }
  if (s.deadline && now >= s.deadline) { next(s, now); return true; }
  if (s.stage !== 'count') {
    if (s.stage === 'search') for (const t of s.tables) if (!left(s, t, caseOf(s))) pids(t).forEach((id) => { if (t.picks[id] || !s.ready[id]) { t.picks[id] = 0; s.ready[id] = 1; changed = true; } });
    const who = people(s, now);
    const open = waiting(s, now);
    const busy = (s.stage === 'vote' && s.tables.some((t) => pids(t).some((id) => P(s, id)?.bot && !t.votes[id]))) || s.stage === 'search' && s.tables.some((t) => pids(t).some((id) => P(s, id)?.bot && t.picks[id] > 0) && left(s, t, caseOf(s)));
    if (who.length ? !open.length && !busy && now - s.stageAt > 1500 : now - s.stageAt > 4000 && !busy) { next(s, now); return true; }
  }
  return changed;
}
function bots(s, now) {
  const C = caseOf(s);
  let done = false;
  for (const t of s.tables) {
    if (s.stage === 'cast') continue;
    if (t.det) {
      if (s.stage === 'talk') for (const r of Object.keys(t.seats)) { const k = `${r}${s.act}`; if (t.tellAt?.[k] && now >= t.tellAt[k]) { delete t.tellAt[k]; say(t, s, 'told', { by: null, r, act: s.act }); done = true; } }
      continue;
    }
    for (const [r, id] of Object.entries(t.seats)) {
      const p = P(s, id);
      if (!p?.bot) continue;
      if (s.stage === 'search' && t.picks[id] > 0 && now >= (p.at || 0)) {
        if (!p.at || p.at < s.stageAt) { p.at = now + 1500 + Math.random() * 4000; continue; }
        const open = C.places.map(([x]) => x).filter((x) => loose(C, s.act).some(([c, a]) => a === x && !t.cards[c]));
        p.at = now + 3000 + Math.random() * 5000;
        if (!open.length) { t.picks[id] = 0; continue; }
        act(s, id, { a: 'search', at: open[Math.floor(Math.random() * open.length)] }, now);
        done = true;
      }
      if (s.stage === 'talk') {
        const mine = Object.keys(t.cards).find((c) => t.cards[c].by === id && !t.cards[c].shown);
        if (mine && now >= (p.at || 0)) { p.at = now + 2500 + Math.random() * 4000; act(s, id, { a: 'show', c: mine }, now); done = true; }
        const k = `${r}${s.act}`;
        if (t.tellAt?.[k] && now >= t.tellAt[k]) { delete t.tellAt[k]; say(t, s, 'told', { by: id, r, act: s.act }); done = true; }
      }
      if (s.stage === 'vote' && !t.votes[id] && now - s.stageAt > 2500) {
        const g = guilty(C);
        const sharp = 0.2 + 0.5 * (C.proofs ? C.proofs.filter((p) => t.proofs[p[0]]?.end === 'ok').length / C.proofs.length : Object.values(t.cards).filter((c) => c.shown).length / C.cards.length);
        t.votes[id] = Object.fromEntries(C.ask.map(([q, o]) => { const good = o.find((a) => right(C, q, a)); const pool = o.filter((a) => a !== r && a !== g); return [q, r === g ? (q === 'who' ? pool[Math.floor(Math.random() * pool.length)] : o[0]) : Math.random() < sharp ? good : (q === 'who' ? pool : o)[Math.floor(Math.random() * (q === 'who' ? pool : o).length)]]; }));
        done = true;
      }
    }
  }
  return done;
}

const seen = (e, pid) => !((e.k === 'found' || e.k === 'whisper') && e.by !== pid && e.to !== pid);
export function publicView(s, now) {
  const b = publicBase(s, now);
  if (!s.tables) return b;
  const over = s.phase === 'over';
  return { ...b, step: s.step, steps: s.steps.length, act: s.act, ref: s.ref, line: s.line, paused: s.paused || undefined, ready: s.ready, skips: Object.keys(s.skip).length, det: s.det || undefined,
    tables: s.tables.map((t) => ({ id: t.id, seats: t.seats, room: s.stage === 'cast' || t.det ? t.room : undefined, proofs: t.proofs, prop: t.prop || undefined, hints: Object.keys(t.hints), locks: t.locks, broke: Object.keys(t.broke), press: PRESSES - (t.press[s.act] || 0), grade: ['end', 'replay'].includes(s.stage) || over ? t.grade : undefined, n: t.n, end: ['end', 'replay'].includes(s.stage) || over ? t.end : undefined, tally: ['count', 'end', 'replay'].includes(s.stage) || over ? t.tally : undefined, votes: ['count', 'end', 'replay'].includes(s.stage) || over ? t.votes : undefined, voted: s.stage === 'vote' ? Object.keys(t.votes) : undefined,
      honest: t.honest, asked: Object.keys(t.asked), shown: Object.keys(t.cards).filter((c) => t.cards[c].shown), open: s.stage === 'search' ? Object.fromEntries(caseOf(s).places.map(([p]) => [p, loose(caseOf(s), s.act).filter(([c, at]) => at === p && !t.cards[c]).length])) : undefined,
      hold: Object.fromEntries(pids(t).map((id) => [id, Object.values(t.cards).filter((c) => c.by === id && !c.shown).length])) })) };
}
export function privateView(s, pid) {
  if (!s.tables) return {};
  const t = tableOf(s, pid) || s.tables.find((x) => x.room.includes(pid)) || s.tables[0];
  const mine = tableOf(s, pid) === t;
  const role = mine && s.stage !== 'cast' ? roleOf(t, pid) : null;
  const list = t.log.filter((e) => seen(e, mine ? pid : null)).map(({ n, ...e }, i) => ({ i, ...e }));
  return { tb: t.id, role, picks: mine ? t.picks[pid] || 0 : 0, cards: mine ? Object.keys(t.cards).filter((c) => t.cards[c].by === pid) : [], log: list, vote: mine ? t.votes[pid] : undefined, free: !mine && !s.det && s.stage !== 'cast' ? s.tables.flatMap((x) => Object.entries(x.seats).filter(([, id]) => !id || P(s, id)?.bot).map(([r]) => [x.id, r])) : undefined };
}
export { waitingRoom, TOLD };
