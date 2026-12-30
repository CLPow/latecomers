import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, tableOf, waitingRoom, say, stage, houseBot, resumeTables, tableClock, away } from '../../shared/tables.js';
import { cast, isBad, crewSize, needOf, knows, jobsIn, jobOf, toWin, TRIES } from './roles.js';
import * as B from './bots.js';

export { P, tableOf };
export const MAX_PLAYERS = MAX;
export const SIZE = 10;
export const MIN = 5;
export const PRESETS = ['first', 'full', 'short', 'plain'];
export const NIGHTS = [1, 2, 3];
export const TIMERS = [0, 60, 120, 180];
const AWAY = 9000;

export const newGame = (hostId) => newState(hostId, { preset: 'first', nights: 1, audit: true, seating: 'boards', timer: 0 }, { tables: [] });
export function sanitizeSettings(s, p) {
  if ('preset' in p) s.preset = oneOf(p.preset, PRESETS, s.preset);
  if ('nights' in p) s.nights = oneOf(p.nights, NIGHTS, s.nights);
  if ('seating' in p) s.seating = oneOf(p.seating, ['boards', 'all'], s.seating);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  if ('audit' in p) s.audit = !!p.audit;
}
export const minPlayers = () => MIN;
export const cantStart = (st, n) => (n < MIN ? { n: MIN - n } : null);
export const setConnected = conn;
export const TAKES_BOTS = true;
export const addPlayer = add;

function rename(t, a, b) { const v = JSON.parse(JSON.stringify(t).replaceAll(`"${a}"`, `"${b}"`)); for (const k of Object.keys(t)) delete t[k]; Object.assign(t, v); }
export function removePlayer(s, id, now) {
  const t = s.phase === 'play' && tableOf(s, id);
  const p = P(s, id);
  if (t && p) {
    if (t.seats.some((x) => x !== id && !P(s, x)?.bot)) {
      const b = houseBot(s, p);
      rename(t, id, b.id);
      if (s.sum[id]) { s.sum[b.id] = s.sum[id]; delete s.sum[id]; }
      say(t, 'sub', { pid: b.id });
    } else {
      s.tables = s.tables.filter((x) => x !== t);
      s.players = s.players.filter((x) => !t.seats.includes(x.id) || !x.bot);
    }
  }
  drop(s, id);
  if (s.phase === 'play' && s.tables.every((x) => x.stage === 'done')) settle(s, now);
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
  s.sum = {};
  const ids = shuffle(seated(s).filter((p) => !p.bot).map((p) => p.id)).concat(shuffle(seated(s).filter((p) => p.bot).map((p) => p.id)));
  s.format = ids.length > SIZE ? s.settings.seating : 'boards';
  s.tables = (s.format === 'all' ? [ids] : split(ids, SIZE)).map((seats, i) => ({ id: i + 1, seats: shuffle(seats.slice()), night: 0 }));
  setStage(s, 'tables', now);
  log(s, 'start', { q: s.tables.length });
  s.tables.forEach((t) => deal(s, t, now));
  return null;
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.tables = [];
  s.players.forEach((p) => { p.spectator = false; });
}
export const resumed = (s, now) => { resumeTables(s, now); for (const t of s.tables || []) if (t.until) t.until = now + 1500; };

function fillSeats(s, t) {
  for (const p of waitingRoom(s)) {
    const b = t.seats.find((id) => P(s, id)?.bot);
    if (b) { p.score = P(s, b).score; rename(t, b, p.id); s.players = s.players.filter((x) => x.id !== b); } else if (s.format === 'all' || t.seats.length < SIZE + 2) { p.score = Math.min(...t.seats.map((id) => P(s, id).score)); t.seats.push(p.id); } else break;
    say(t, 'sit', { pid: p.id });
  }
}
function deal(s, t, now) {
  if (t.night) fillSeats(s, t);
  t.night++;
  const n = t.seats.length;
  const { preset } = s.settings;
  const roles = shuffle(cast(n, preset));
  Object.assign(t, {
    role: Object.fromEntries(t.seats.map((id, i) => [id, roles[i]])), jobs: Array.from({ length: jobsIn(preset) }, (_, j) => ({ q: crewSize(n, jobOf(preset, j)), need: needOf(n, jobOf(preset, j)) })), goal: toWin(preset), moles: roles.filter(isBad).length,
    job: 0, won: 0, lost: 0, tries: 0, lead: Math.floor(Math.random() * n), crew: [], votes: {}, plays: {}, hist: [], audits: [], marks: {}, talk: {}, seen: {}, ready: {}, point: {}, show: null, res: null, asker: null, duty: Object.fromEntries(t.seats.map((id) => [id, 0])),
  });
  say(t, 'deal', { d: t.night });
  stage(t, 'deal', now, s.settings.timer ? 30000 : 0);
}
const clock = (s, k = 1) => (s.settings.timer ? Math.max(20, s.settings.timer * k) * 1000 : 0);
const slow = (now, a = 1600, b = 2400) => now + a + Math.random() * b;
function toPick(s, t, now) {
  Object.assign(t, { crew: [], votes: {}, plays: {}, show: null, asker: null, plan: null });
  stage(t, 'pick', now, clock(s));
  t.botAt = slow(now, 3600, 2600);
  const bots = shuffle(t.seats.filter((id) => P(s, id)?.bot && id !== t.seats[t.lead]));
  t.chat = t.hist.length || t.audits.length ? bots.slice(0, Math.min(3, Math.ceil(bots.length / 3))).map((id, i) => [id, now + 900 + i * 1300 + Math.random() * 500]) : [];
}
const pass = (t) => { t.lead = (t.lead + 1) % t.seats.length; };
const row = (t, x) => ({ job: t.job, lead: t.seats[t.lead], crew: t.crew.slice(), need: t.jobs[t.job].need, yes: Object.keys(t.votes).filter((id) => t.votes[id]), ...x });

function propose(s, t, now) {
  if (t.crew.length !== t.jobs[t.job].q) return 'crew-size';
  t.crew = t.seats.filter((id) => t.crew.includes(id));
  t.votes = {};
  if (t.tries >= TRIES - 1) {
    t.hist.push(row(t, { ok: true, forced: true }));
    say(t, 'forced', { pid: t.seats[t.lead] });
    toRun(s, t, now);
    return null;
  }
  say(t, 'prop', { pid: t.seats[t.lead], q: t.crew.length });
  stage(t, 'vote', now, clock(s, 0.5));
  t.botAts = Object.fromEntries(t.seats.map((id) => [id, slow(now, 900, 2600)]));
  return null;
}
function countVotes(s, t, now) {
  const yes = t.seats.filter((id) => t.votes[id]);
  const ok = yes.length * 2 > t.seats.length;
  t.hist.push(row(t, { ok }));
  say(t, 'voted', { y: yes.length, q: t.seats.length, ok });
  stage(t, 'voted', now);
  t.until = now + 3900;
  t.passed = ok;
}
function toRun(s, t, now) {
  t.plays = {};
  t.crew.forEach((id) => { t.duty[id]++; });
  say(t, 'go', { q: t.crew.length });
  stage(t, 'run', now, clock(s, 0.4));
  t.botAts = Object.fromEntries(t.crew.map((id) => [id, slow(now, 1200, 2600)]));
}
export const flipMs = (q) => Math.min(720, Math.round(5600 / q));
function count(t, now) {
  const { need } = t.jobs[t.job];
  const fails = t.crew.filter((id) => t.plays[id]).length;
  const ok = fails < need;
  const h = t.hist.at(-1);
  h.fails = fails;
  h.cut = t.crew.filter((id) => t.plays[id]);
  Object.assign(t.jobs[t.job], { ok, fails, crew: t.crew.slice() });
  if (ok) t.won++; else t.lost++;
  t.show = { q: t.crew.length, fails, need, ok };
  say(t, 'count', { j: t.job + 1, f: fails, ok });
  stage(t, 'count', now);
  t.until = now + 900 + flipMs(t.crew.length) * t.crew.length + 1500 + 3000;
}
function afterCount(s, t, now) {
  const { ok } = t.show;
  if (t.won >= t.goal) { if (s.settings.preset === 'plain') finish(s, t, 'good', 'jobs', now); else toGuess(s, t, now); return; }
  if (t.lost >= t.goal) { finish(s, t, 'bad', 'jobs', now); return; }
  if (!ok && s.settings.audit) {
    const n = t.seats.length;
    const order = Array.from({ length: n }, (_, i) => t.seats[(t.lead + 1 + i) % n]).filter((id) => !t.crew.includes(id) && !t.audits.some((a) => a.by === id));
    if (order.length) {
      t.asker = order.sort((a, b) => t.duty[a] - t.duty[b])[0];
      t.pair = [];
      say(t, 'asks', { pid: t.asker });
      stage(t, 'audit', now, clock(s, 0.5));
      t.botAt = slow(now, 2600, 2000);
      return;
    }
  }
  nextJob(s, t, now);
}
function nextJob(s, t, now) { t.job++; t.tries = 0; pass(t); toPick(s, t, now); }
function doAudit(t, a, b, now) {
  if (a === b || ![a, b].every((id) => t.seats.includes(id) && id !== t.asker)) return 'bad';
  const same = isBad(t.role[a]) === isBad(t.role[b]);
  t.audits.push({ by: t.asker, a, b, same, job: t.job });
  say(t, 'audit', { pid: t.asker, a, b, same });
  stage(t, 'audited', now);
  t.until = now + 5200;
  return null;
}
function toGuess(s, t, now) {
  say(t, 'hunts', { pid: t.seats.find((id) => t.role[id] === 'cleaner') });
  stage(t, 'guess', now, clock(s));
  t.botAt = slow(now, 5200, 2600);
}
function accuse(s, t, id, now) {
  if (!t.seats.includes(id) || isBad(t.role[id])) return 'bad';
  const hit = t.role[id] === 'bookkeeper';
  t.hunt = { by: t.seats.find((x) => t.role[x] === 'cleaner'), of: id, hit };
  say(t, 'hunt', { pid: t.hunt.by, of: id, ok: hit });
  stage(t, 'hunt', now);
  t.until = now + 4600;
  return null;
}
function finish(s, t, side, why, now) {
  const win = t.seats.filter((id) => isBad(t.role[id]) === (side === 'bad'));
  win.forEach((id) => { if (P(s, id)) P(s, id).score += 2; });
  t.res = { side, why, win, book: t.seats.find((id) => t.role[id] === 'bookkeeper') };
  for (const h of t.hist) {
    const bad = h.crew.some((id) => isBad(t.role[id]));
    if (!h.forced) t.seats.filter((id) => !isBad(t.role[id])).forEach((id) => { const q = (s.sum[id] ||= [0, 0, 0]); if (h.yes.includes(id) !== bad) q[0]++; });
    (h.cut || []).forEach((id) => { (s.sum[id] ||= [0, 0, 0])[1]++; });
  }
  t.seats.forEach((id) => { (s.sum[id] ||= [0, 0, 0])[2] += t.duty[id]; });
  say(t, 'win', { side, why });
  stage(t, 'end', now, 45000);
}
function after(s, t, now) {
  if (t.night < s.settings.nights) { deal(s, t, now); return; }
  stage(t, 'done', now);
  if (s.tables.every((x) => x.stage === 'done')) settle(s, now);
}
function settle(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const top = Math.max(...seated(s).map((p) => p.score));
  seated(s).filter((p) => p.score === top).forEach((p) => { p.wins++; });
  const all = Object.entries(s.sum).filter(([id]) => P(s, id));
  const best = (i, min) => { const x = all.slice().sort((a, b) => b[1][i] - a[1][i])[0]; return x && x[1][i] >= min ? { id: x[0], n: x[1][i] } : null; };
  s.result = { awards: { eye: best(0, 2), snake: best(1, 1), mule: best(2, 2) }, last: s.tables.map((t) => ({ id: t.id, side: t.res?.side, why: t.res?.why, role: t.role })) };
  log(s, 'over');
}

const TALK = ['trust', 'doubt'];
function speak(t, pid, k, of, now) {
  if (!TALK.includes(k) || !t.seats.includes(of) || of === pid || ['deal', 'end', 'done', 'count', 'hunt'].includes(t.stage)) return 'not-now';
  if (now - (t.talk[pid]?.at || 0) < 1500) return 'slow-down';
  t.talk[pid] = { k, of, at: now };
  (t.marks[pid] ||= {})[of] = k === 'trust' ? 1 : -1;
  say(t, 'talk', { pid, w: k, of });
  return null;
}
export function act(s, pid, m, now) {
  const t = s.phase === 'play' && tableOf(s, pid);
  if (!t) return 'not-now';
  if (m.a === 'ready') { if (t.stage !== 'end') return 'not-now'; t.ready[pid] = true; return null; }
  if (m.a === 'seen') { if (t.stage !== 'deal') return 'not-now'; t.seen[pid] = true; return null; }
  if (m.a === 'say') return speak(t, pid, m.k, m.of, now);
  if (m.tid !== t.tid) return 'stale';
  const boss = t.seats[t.lead] === pid;
  if (t.stage === 'pick') {
    if (!boss) return 'not-turn';
    if (m.a === 'pick') {
      if (!t.seats.includes(m.id)) return 'bad';
      if (t.crew.includes(m.id)) t.crew = t.crew.filter((x) => x !== m.id); else if (t.crew.length >= t.jobs[t.job].q) return 'crew-full'; else t.crew.push(m.id);
      return null;
    }
    return m.a === 'propose' ? propose(s, t, now) : 'bad';
  }
  if (t.stage === 'vote') { if (m.a !== 'vote' || pid in t.votes) return 'not-now'; t.votes[pid] = !!m.yes; return null; }
  if (t.stage === 'run') {
    if (m.a !== 'run' || !t.crew.includes(pid) || pid in t.plays) return 'not-now';
    if (m.cut && !isBad(t.role[pid])) return 'runner-cut';
    t.plays[pid] = !!m.cut;
    return null;
  }
  if (t.stage === 'audit') return m.a === 'audit' && t.asker === pid ? doAudit(t, m.x, m.y, now) : 'not-turn';
  if (t.stage === 'guess') {
    if (!isBad(t.role[pid])) return 'not-turn';
    if (m.a === 'point') { if (!t.seats.includes(m.id) || isBad(t.role[m.id])) return 'bad'; t.point[pid] = m.id; return null; }
    return m.a === 'accuse' && t.role[pid] === 'cleaner' ? accuse(s, t, m.id, now) : 'bad';
  }
  return 'not-now';
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  let hit = false;
  for (const t of s.tables.slice()) { if (s.phase !== 'play') break; if (step(s, t, now)) hit = true; }
  return hit;
}
function step(s, t, now) {
  const late = t.deadline && now >= t.deadline;
  const due = (id, at) => (P(s, id)?.bot && now >= at) || late || away(s, id, t.at, now, AWAY);
  const boss = t.seats[t.lead];
  switch (t.stage) {
    case 'deal': {
      const ppl = t.seats.filter((id) => !away(s, id, 0, now, AWAY) && !P(s, id).bot);
      if (!late && !(now - t.at > 3500 && ppl.every((id) => t.seen[id]))) return false;
      toPick(s, t, now);
      return true;
    }
    case 'pick': {
      const c = t.chat.find(([, at]) => now >= at);
      if (c) { t.chat = t.chat.filter((x) => x !== c); const w = P(s, c[0]) && B.talk(t, c[0]); if (w) speak(t, c[0], w.k, w.of, now); return true; }
      if (!due(boss, t.botAt)) return false;
      const q = t.jobs[t.job].q;
      if (!P(s, boss)?.bot) t.crew = [...t.crew, ...B.pickCrew(t, boss).filter((id) => !t.crew.includes(id))].slice(0, q);
      else if (t.crew.length < q) { const want = B.pickCrew(t, boss); if (!t.plan) t.plan = want; t.crew.push(t.plan.find((id) => !t.crew.includes(id))); t.botAt = now + Math.min(520, 3200 / q); return true; }
      t.plan = null;
      propose(s, t, now);
      return true;
    }
    case 'vote': {
      let hit = false;
      for (const id of t.seats) if (!(id in t.votes) && due(id, t.botAts[id])) { t.votes[id] = P(s, id)?.bot ? B.vote(t, id) : true; hit = true; }
      if (t.seats.every((id) => id in t.votes)) { countVotes(s, t, now); hit = true; }
      return hit;
    }
    case 'voted': {
      if (now < t.until) return false;
      if (t.passed) toRun(s, t, now); else { t.tries++; pass(t); toPick(s, t, now); }
      return true;
    }
    case 'run': {
      let hit = false;
      for (const id of t.crew) if (!(id in t.plays) && due(id, t.botAts[id])) { t.plays[id] = P(s, id)?.bot && isBad(t.role[id]) ? B.sabotage(t, id) : false; hit = true; }
      if (t.crew.every((id) => id in t.plays)) { count(t, now); hit = true; }
      return hit;
    }
    case 'count': if (now < t.until) return false; afterCount(s, t, now); return true;
    case 'audit': if (!due(t.asker, t.botAt)) return false; doAudit(t, ...B.audit(t, t.asker), now); return true;
    case 'audited': if (now < t.until) return false; nextJob(s, t, now); return true;
    case 'guess': { const c = t.seats.find((id) => t.role[id] === 'cleaner'); if (!due(c, t.botAt)) return false; accuse(s, t, t.point[c] || B.hunt(t), now); return true; }
    case 'hunt': if (now < t.until) return false; finish(s, t, t.hunt.hit ? 'bad' : 'good', t.hunt.hit ? 'hunt' : 'safe', now); return true;
    case 'end': {
      const ppl = t.seats.filter((id) => !away(s, id, 0, now, AWAY) && !P(s, id).bot);
      if (!late && !(now - t.at > 6000 && ppl.every((id) => t.ready[id]))) return false;
      after(s, t, now);
      return true;
    }
    default: return false;
  }
}
const WAITS = ['deal', 'pick', 'vote', 'run', 'audit', 'guess'];
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  for (const t of s.tables) if (WAITS.includes(t.stage) && (!t.deadline || t.deadline - now > 20000)) { t.dur = 20000; t.deadline = now + 20000; }
  return null;
}
function waiting(s, t) {
  if (t.stage === 'deal') return t.seats.filter((id) => !t.seen[id] && !P(s, id)?.bot);
  if (t.stage === 'pick') return [t.seats[t.lead]];
  if (t.stage === 'vote') return t.seats.filter((id) => !(id in t.votes));
  if (t.stage === 'run') return t.crew.filter((id) => !(id in t.plays));
  if (t.stage === 'audit') return [t.asker];
  if (t.stage === 'guess') return t.seats.filter((id) => t.role[id] === 'cleaner');
  return [];
}
const open = (t) => ['end', 'done'].includes(t.stage);
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  v.tables = s.tables.map((t) => ({
    id: t.id, seats: t.seats, night: t.night, stage: t.stage, tid: t.tid, jobs: t.jobs, goal: t.goal, moles: t.moles, job: t.job, won: t.won, lost: t.lost, tries: t.tries, lead: t.seats[t.lead], crew: t.crew,
    votes: t.stage === 'voted' ? t.votes : undefined, hist: t.hist.map(({ cut, ...h }) => (open(t) ? { ...h, cut } : h)), audits: t.audits, asker: t.asker || undefined, talk: Object.fromEntries(Object.entries(t.talk).filter(([, x]) => now - x.at < 9000).map(([id, x]) => [id, { k: x.k, of: x.of }])), marks: t.marks,
    show: t.stage === 'count' ? t.show : undefined, hunt: ['hunt', 'end'].includes(t.stage) ? t.hunt : undefined, hunter: t.stage === 'guess' ? t.seats.find((id) => t.role[id] === 'cleaner') : undefined, res: open(t) ? t.res : undefined, role: open(t) ? t.role : undefined, wait: waiting(s, t),
    log: (t.log || []).slice(-10), ready: t.stage === 'end' ? Object.keys(t.ready) : undefined, ...tableClock(t, now),
  }));
  v.wait = v.tables.flatMap((t) => t.wait);
  return v;
}
export function privateView(s, pid) {
  const t = s.phase === 'play' && tableOf(s, pid);
  if (!t) return {};
  const bad = isBad(t.role[pid]);
  return { role: t.role[pid], bad, knows: knows(t, pid), vote: t.stage === 'vote' ? t.votes[pid] : undefined, play: t.stage === 'run' && pid in t.plays ? (t.plays[pid] ? 'cut' : 'ok') : undefined, point: bad && t.stage === 'guess' ? t.point : undefined };
}
