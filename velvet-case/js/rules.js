import { MAX, P, seated, here, newState, addPlayer as join, removePlayer as drop, setConnected, shuffle, oneOf, hurryUp, publicBase, log } from '../../shared/kit-state.js';
import { houseBot, waitingRoom } from '../../shared/tables.js';
import { LIBRARY } from './library.js';
import { mark } from './mark.js';

export { P, setConnected };
export const MAX_PLAYERS = MAX;
export const TIMERS = ['off', 'on'];
export const SOUND = ['apart', 'together'];
const MIN = { read: 4, search: 3, talk: 8, vote: 2, cast: 1.5 };
const TOLD = ['found', 'shown', 'claim', 'note', 'told', 'whisper', 'asked', 'surfaced', 'line', 'counted'];

export const byId = (id) => LIBRARY.find((c) => c.id === id) || LIBRARY[0];
export const minPlayers = () => 2;
export const cantStart = (settings, n) => (n < minPlayers() ? { n: minPlayers() - n } : null);
export const newGame = (hostId) => newState(hostId, { case: 'us-lastpour', timer: 'off', sound: 'apart' });
export function addPlayer(s, p) { return join(s, p, { late: true }); }
export function sanitizeSettings(st, patch) {
  if ('case' in patch && LIBRARY.some((c) => c.id === patch.case)) st.case = patch.case;
  st.timer = oneOf(patch.timer ?? st.timer, TIMERS, 'off');
  st.sound = oneOf(patch.sound ?? st.sound, SOUND, 'apart');
}

const caseOf = (s) => byId(s.settings.case);
export const tableOf = (s, pid) => s.tables?.find((t) => Object.values(t.seats).includes(pid)) || null;
export const roleOf = (t, pid) => Object.keys(t.seats).find((r) => t.seats[r] === pid) || null;
const pids = (t) => Object.values(t.seats).filter(Boolean);
const human = (s, id) => { const p = P(s, id); return !!p && !p.bot && here(p); };
const say = (t, s, k, d = {}) => { t.n++; t.log.push({ n: t.n, st: s.step, k, ...d }); if (t.log.length > 400) t.log.splice(0, 100); };

export function steps(C) {
  const sc = (id) => ({ k: 'scene', id, act: C.scenes.find((x) => x.id === id).act });
  const act = (a) => C.scenes.filter((x) => x.act === a).map((x) => sc(x.id));
  return [{ k: 'cast', act: 0 }, ...act(0), { k: 'read', act: 1 }, ...act(1), { k: 'search', act: 1 }, { k: 'talk', act: 1 }, ...act(2), { k: 'read', act: 2 }, { k: 'search', act: 2 }, { k: 'talk', act: 2 }, ...act(3), { k: 'vote', act: 3 }, { k: 'count', act: 3 }, { k: 'end', act: 4 }, { k: 'replay', act: 4 }];
}

export function startGame(s, now) {
  const ids = seated(s).filter((p) => p.bot || p.on).map((p) => p.id);
  if (ids.length < minPlayers()) return 'need-more';
  const C = caseOf(s);
  s.phase = 'play';
  s.round++;
  s.log = [];
  s.players.forEach((p) => { p.score = 0; });
  s.steps = steps(C);
  const people = shuffle(ids.filter((id) => !P(s, id).bot));
  const bots = ids.filter((id) => P(s, id).bot);
  const k = Math.max(1, Math.ceil(people.length / C.max));
  s.tables = Array.from({ length: k }, (_, i) => ({ id: i + 1, seats: Object.fromEntries(C.cast.map((c) => [c.id, null])), room: [], cards: {}, picks: {}, votes: {}, asked: {}, honest: {}, log: [], n: 0, end: null }));
  people.forEach((id, i) => s.tables[i % k].room.push(id));
  for (const t of s.tables) while (bots.length && t.room.length < C.max) t.room.push(bots.pop());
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
  if (i === 1) for (const t of s.tables) fillSeats(s, t);
  if (st.k === 'search') for (const t of s.tables) { const left = C.cards.filter(([id, , a]) => a <= st.act && !t.cards[id]).length; const n = pids(t).length; pids(t).forEach((id) => { t.picks[id] = Math.max(2, Math.ceil(left / Math.max(1, n))); }); }
  if (st.k === 'talk') for (const t of s.tables) for (const r of Object.keys(t.seats)) if (P(s, t.seats[r])?.bot) t.tellAt = { ...(t.tellAt || {}), [`${r}${st.act}`]: now + 3000 + Math.random() * 14000 };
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
const right = (C, q, a) => { const x = C.ask.find((y) => y[0] === q); return !!x && mark(C.id, q, a) === x[2]; };
const guilty = (C) => C.ask[0][1].find((a) => right(C, 'who', a));
function count(s, t) {
  const C = caseOf(s);
  const bad = guilty(C);
  const tally = {};
  for (const v of Object.values(t.votes)) if (v.who) tally[v.who] = (tally[v.who] || 0) + 1;
  const top = Math.max(0, ...Object.values(tally));
  const first = Object.keys(tally).filter((x) => tally[x] === top);
  t.tally = tally;
  t.end = top && first.length === 1 && first[0] === bad ? 'caught' : 'missed';
  say(t, s, 'counted', { tally });
  for (const [r, id] of Object.entries(t.seats)) {
    const p = P(s, id); if (!p) continue;
    const v = t.votes[id] || {};
    p.score = r === bad ? (t.end === 'missed' ? 5 : 0) : (right(C, 'who', v.who) ? 3 : 0) + (right(C, 'how', v.how) ? 1 : 0) + (right(C, 'why', v.why) ? 1 : 0);
  }
}

export function waiting(s) {
  if (!['cast', 'read', 'search', 'talk', 'vote'].includes(s.stage)) return [];
  const done = (t, id) => (s.stage === 'vote' ? !!t.votes[id] : s.ready[id]);
  return s.tables.flatMap((t) => (s.stage === 'cast' ? t.room : pids(t)).filter((id) => human(s, id) && !done(t, id)));
}
const people = (s) => s.tables.flatMap((t) => (s.stage === 'cast' ? t.room : pids(t)).filter((id) => human(s, id)));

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
      t.cards[c] = { by: pid, shown: false };
      say(t, s, 'found', { c, by: pid, at: m.at });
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
      if (!list || t.seats[m.r] || !['search', 'talk'].includes(s.stage)) return 'not-now';
      if (!(list[m.i] <= s.act)) return 'not-now';
      const k = `${m.r}-${m.i + 1}`;
      if (t.asked[k]) return null;
      t.asked[k] = 1;
      say(t, s, 'asked', { by: pid, r: m.r, q: m.i + 1 });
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
const left = (s, t, C) => C.cards.filter(([id, , a]) => a <= s.act && !t.cards[id]).length;
function find(s, t, C, at) { const a = C.cards.filter(([id, p, x]) => p === at && x <= s.act && !t.cards[id]); return a.length ? a[Math.floor(Math.random() * a.length)][0] : null; }
function take(s, pid, m, now) {
  if (tableOf(s, pid) || s.stage === 'cast') return 'not-now';
  const t = s.tables.find((x) => x.id === m.tb);
  if (!t || !(m.r in t.seats)) return 'not-now';
  const old = t.seats[m.r];
  if (old && !P(s, old)?.bot) return 'taken';
  if (!old && !['read', 'search', 'talk'].includes(s.stage)) return 'not-now';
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
  if (r && s.stage === 'cast') { t.seats[r] = null; t.room = t.room.filter((x) => x !== id); drop(s, id); return; }
  if (r) { const b = houseBot(s, P(s, id)); b.house = true; move(t, id, b.id, r); if (s.stage === 'talk') t.tellAt = { ...(t.tellAt || {}), [`${r}${s.act}`]: now + 4000 }; }
  drop(s, id);
}

export function hurry(s, now) { if (lineCount0(s)) return 'not-now'; return hurryUp(s, now, s.stage === 'talk' || s.stage === 'read' ? 60000 : 30000); }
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
  if (s.deadline && now >= s.deadline) { next(s, now); return true; }
  if (s.stage !== 'count') {
    if (s.stage === 'search') for (const t of s.tables) if (!left(s, t, caseOf(s))) pids(t).forEach((id) => { if (t.picks[id] || !s.ready[id]) { t.picks[id] = 0; s.ready[id] = 1; changed = true; } });
    const who = people(s);
    const open = waiting(s);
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
    for (const [r, id] of Object.entries(t.seats)) {
      const p = P(s, id);
      if (!p?.bot) continue;
      if (s.stage === 'search' && t.picks[id] > 0 && now >= (p.at || 0)) {
        if (!p.at || p.at < s.stageAt) { p.at = now + 1500 + Math.random() * 4000; continue; }
        const open = C.places.map(([x]) => x).filter((x) => C.cards.some(([c, a, n]) => a === x && n <= s.act && !t.cards[c]));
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
        t.votes[id] = Object.fromEntries(C.ask.map(([q, o]) => { const good = o.find((a) => right(C, q, a)); const pool = o.filter((a) => a !== r && a !== g); return [q, r === g ? (q === 'who' ? pool[Math.floor(Math.random() * pool.length)] : o[0]) : Math.random() < 0.5 ? good : (q === 'who' ? pool : o)[Math.floor(Math.random() * (q === 'who' ? pool : o).length)]]; }));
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
  return { ...b, step: s.step, steps: s.steps.length, act: s.act, ref: s.ref, line: s.line, paused: s.paused || undefined, ready: s.ready, skips: Object.keys(s.skip).length,
    tables: s.tables.map((t) => ({ id: t.id, seats: t.seats, room: s.stage === 'cast' ? t.room : undefined, n: t.n, end: ['end', 'replay'].includes(s.stage) || over ? t.end : undefined, tally: ['count', 'end', 'replay'].includes(s.stage) || over ? t.tally : undefined, votes: ['count', 'end', 'replay'].includes(s.stage) || over ? t.votes : undefined, voted: s.stage === 'vote' ? Object.keys(t.votes) : undefined,
      honest: t.honest, asked: Object.keys(t.asked), shown: Object.keys(t.cards).filter((c) => t.cards[c].shown), open: s.stage === 'search' ? Object.fromEntries(caseOf(s).places.map(([p]) => [p, caseOf(s).cards.filter(([c, at, a]) => at === p && a <= s.act && !t.cards[c]).length])) : undefined,
      hold: Object.fromEntries(pids(t).map((id) => [id, Object.values(t.cards).filter((c) => c.by === id && !c.shown).length])) })) };
}
export function privateView(s, pid) {
  if (!s.tables) return {};
  const t = tableOf(s, pid) || s.tables.find((x) => x.room.includes(pid)) || s.tables[0];
  const mine = tableOf(s, pid) === t;
  const role = mine && s.stage !== 'cast' ? roleOf(t, pid) : null;
  const list = t.log.filter((e) => seen(e, mine ? pid : null)).map(({ n, ...e }, i) => ({ i, ...e }));
  return { tb: t.id, role, picks: mine ? t.picks[pid] || 0 : 0, cards: mine ? Object.keys(t.cards).filter((c) => t.cards[c].by === pid) : [], log: list, vote: mine ? t.votes[pid] : undefined, free: !mine && s.stage !== 'cast' ? s.tables.flatMap((x) => Object.entries(x.seats).filter(([, id]) => !id || P(s, id)?.bot).map(([r]) => [x.id, r])) : undefined };
}
export { waitingRoom, TOLD };
