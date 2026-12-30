import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, shuffle, log, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { split, tableOf, waitingRoom, say, stage, houseBot, resumeTables, tableClock, away } from '../../shared/tables.js';
import { ROLES, TOWN, LOST, TELLS, NEEDS, PRESETS, isBad, seemsBad, cast, fakeFor, setOf, presetFor, helpersFor, drownFor, turnsFor, ferryFor } from './roles.js';
import * as B from './bots.js';

export { P, tableOf };
export const MAX_PLAYERS = MAX;
export const SIZE = 12;
export const MIN = 5;
export const TIMERS = [0, 90, 180, 300];
const AWAY = 9000;
const TEXT = 140;

export const newGame = (hostId) => newState(hostId, { preset: 'auto', council: true, covers: true, seating: 'boards', timer: 0, sound: 'apart' }, { tables: [] });
export function sanitizeSettings(s, p) {
  if ('preset' in p) s.preset = oneOf(p.preset, PRESETS, s.preset);
  if ('seating' in p) s.seating = oneOf(p.seating, ['boards', 'all'], s.seating);
  if ('timer' in p) s.timer = oneOf(p.timer, TIMERS, s.timer);
  if ('sound' in p) s.sound = oneOf(p.sound, ['apart', 'together'], s.sound);
  if ('council' in p) s.council = !!p.council;
  if ('covers' in p) s.covers = !!p.covers;
}
export const minPlayers = () => MIN;
export const cantStart = (st, n) => (n < MIN ? { n: MIN - n } : null);
export const setConnected = conn;
export const TAKES_BOTS = true;
export const addPlayer = add;
export const alive = (t) => t.seats.filter((id) => !t.dead[id]);
export const seems = (t, id) => (t.role[id] === 'fogbound' ? t.fake[id] : t.role[id]);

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
  s.tables = (s.format === 'all' ? [ids] : split(ids, SIZE)).map((seats, i) => ({ id: i + 1, seats: shuffle(seats.slice()) }));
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
export const resumed = (s, now) => { resumeTables(s, now); for (const t of s.tables || []) { if (t.until) t.until = now + 1500; if (t.plan) t.plan = t.plan.map(([, ...x], i) => [now + 3000 + i * 1200, ...x]); } };

function fillSeats(s, t) {
  for (const p of waitingRoom(s)) {
    const b = t.seats.find((id) => P(s, id)?.bot && !t.dead[id]) || t.seats.find((id) => P(s, id)?.bot);
    if (!b) break;
    p.score = P(s, b).score;
    rename(t, b, p.id);
    s.players = s.players.filter((x) => x.id !== b);
    say(t, 'sit', { pid: p.id });
  }
}
function deal(s, t, now) {
  const n = t.seats.length;
  const { preset } = s.settings;
  const roles = shuffle(cast(n, preset));
  const role = Object.fromEntries(t.seats.map((id, i) => [id, roles[i]]));
  const free = TELLS.filter((r) => setOf(n, preset).includes(r) && !roles.includes(r) && r !== 'clerk');
  const safe = shuffle(free.length >= 1 ? free.slice() : ['netmender', 'cook', 'ferryman']);
  Object.assign(t, {
    role, set: setOf(n, preset), day: 0, dead: {}, notes: Object.fromEntries(t.seats.map((id) => [id, []])), fake: {}, cover: {}, claims: {}, board: [], answers: [], posted: {}, helpers: helpersFor(n), preset: presetFor(n, preset), used: {},
    acts: {}, ballot: {}, asks: null, accs: 0, accused: [], accusers: [], block: [], pass: [], vote: null, votes: {}, hoarse: [], seen: {}, ready: {}, talk: {}, marks: {}, whis: {}, mail: [], story: [], res: null, plan: [], last: null, turns: turnsFor(n), turned: [], was: {},
  });
  t.seats.forEach((id) => { if (role[id] === 'fogbound') t.fake[id] = fakeFor(roles); });
  t.seats.filter((id) => isBad(role[id])).forEach((id, i) => { t.cover[id] = safe[i % safe.length]; });
  say(t, 'deal', { q: n });
  stage(t, 'deal', now, s.settings.timer ? 45000 : 0);
}
const slow = (now, a = 1600, b = 2400) => now + a + Math.random() * b;
export const needOf = (t, id) => { const r = seems(t, id); if (r === 'tide') return t.day < 2 ? 1 : Math.min(drownFor(alive(t).length), alive(t).filter((x) => !isBad(t.role[x])).length); return NEEDS[r] || 1; };
export const canPick = (t, id, to) => { if (t.dead[to] || !t.seats.includes(to)) return false; if (to !== id) return true; return !NEEDS[seems(t, id)]; };

function toNight(s, t, now) {
  fillSeats(s, t);
  t.day++;
  Object.assign(t, { acts: {}, ballot: {}, vote: null, votes: {}, whis: {}, talk: {}, dawn: null, dusk: null, plan: [] });
  const live = alive(t);
  t.asks = s.settings.council && live.length < t.seats.length ? questions(t, live) : null;
  say(t, 'night', { d: t.day });
  stage(t, 'night', now, s.settings.timer ? 60000 : 0);
  t.botAts = Object.fromEntries(t.seats.map((id) => [id, slow(now, 2200, 4200)]));
}
function questions(t, live) {
  const l = shuffle(live.slice());
  const all = [{ k: 'count' }, { k: 'pair', a: [l[0], l[1]] }, { k: 'lies' }, { k: 'lost' }];
  if (live.length >= 6) all.push({ k: 'three', a: l.slice(-3) });
  return shuffle(all).slice(0, 3);
}
function answer(t, q, live, lies) {
  if (q.k === 'count') return live.filter((id) => isBad(t.role[id])).length;
  if (q.k === 'pair') return q.a.some((id) => isBad(t.role[id]));
  if (q.k === 'three') return q.a.some((id) => t.role[id] === 'tide');
  if (q.k === 'lies') return lies;
  return live.some((id) => LOST.includes(t.role[id]));
}
const other = (list, not) => { const l = list.filter((x) => x !== not); return l[Math.floor(Math.random() * l.length)]; };
const outs = (t, id) => { const r = t.role[id]; return r === 'tide' ? t.day > 1 : !!NEEDS[r]; };
export function neighbours(t, id) {
  const n = t.seats.length;
  const at = t.seats.indexOf(id);
  const go = (d) => { for (let i = 1; i < n; i++) { const x = t.seats[(at + d * i + n * 2) % n]; if (!t.dead[x]) return x; } return id; };
  return [go(-1), go(1)];
}
function tell(t, id, r, to, lie) {
  const n = { d: t.day, k: r };
  const roles = t.seats.map((x) => t.role[x]);
  if (r === 'netmender') { n.a = to.slice(0, 2); const v = seemsBad(t.role[to[0]]) === seemsBad(t.role[to[1]]); n.v = lie ? !v : v; } else if (r === 'cook') {
    n.a = neighbours(t, id);
    const v = new Set(n.a.filter((x) => seemsBad(t.role[x]))).size;
    n.v = lie ? other([0, 1, ...(t.helpers > 1 ? [2] : [])], v) : v;
  } else if (r === 'ferryman') { n.a = to.slice(0, 1); const v = outs(t, to[0]); n.v = lie ? !v : v; } else if (r === 'harbourmaster') {
    if (!t.last) return null;
    n.a = [t.last];
    n.v = lie ? other(ROLES.filter((x) => t.set.includes(x) && x !== 'tide'), t.role[t.last]) : t.role[t.last];
  } else if (r === 'postmaster') {
    const no = [...TOWN, ...LOST].filter((x) => !roles.includes(x) && !t.notes[id].some((y) => y.v === x));
    const yes = [...TOWN].filter((x) => roles.includes(x) && x !== 'postmaster');
    const from = lie ? yes : no;
    if (!from.length) return null;
    n.v = from[Math.floor(Math.random() * from.length)];
  } else if (r === 'lampkeeper') { n.a = to.slice(0, 1); n.v = lie ? other(t.set.filter((x) => isBad(x) !== isBad(t.role[to[0]])), null) : t.role[to[0]]; } else return null;
  return n;
}
function dawn(s, t, now) {
  const live = alive(t);
  const row = { d: t.day, acts: [], drown: [], safe: [], lies: 0 };
  const forged = new Set();
  const picks = (id) => t.acts[id] || [];
  for (const id of live) if (t.role[id] === 'forger') forged.add(picks(id)[0]);
  const shield = new Set();
  t.hoarse = [];
  for (const id of live) {
    const r = t.role[id];
    if (r === 'bellringer') { if (!forged.has(id)) shield.add(picks(id)[0]); }
    if (r === 'siren') t.hoarse.push(picks(id)[0]);
  }
  const drown = [];
  if (t.day > 1) for (const id of live) if (t.role[id] === 'tide') for (const x of picks(id)) (shield.has(x) ? row.safe : drown).push(x);
  for (const id of live) {
    const r = seems(t, id);
    const lie = forged.has(id) || t.role[id] === 'fogbound';
    const to = picks(id);
    let note = null;
    if (!isBad(t.role[id]) && TELLS.includes(r) && r !== 'clerk') { if (r !== 'lampkeeper' || drown.includes(id)) note = tell(t, id, r, to, lie); }
    if (note) { if (lie) { note.f = 1; row.lies++; } t.notes[id].push(note); }
    if (NEEDS[t.role[id]] || note || forged.has(id)) row.acts.push({ by: id, r: t.role[id], as: r === t.role[id] ? undefined : r, to: NEEDS[r] && !(r === 'tide' && t.day < 2) ? to : undefined, n: note ? { k: note.k, a: note.a, v: note.v } : undefined, lie: lie && (note || r === 'bellringer') ? 1 : undefined });
    if (isBad(t.role[id]) && s.settings.covers) { const c = cover(t, id, live, drown); if (c) t.notes[id].push(c); }
  }
  const votes = [0, 0, 0];
  Object.values(t.ballot).forEach((i) => { votes[i]++; });
  if (t.asks && Object.keys(t.ballot).length) {
    const top = Math.max(...votes);
    const i = shuffle([0, 1, 2].filter((x) => votes[x] === top))[0];
    const q = { d: t.day, ...t.asks[i], v: null, live };
    q.v = answer(t, q, live, row.lies);
    t.answers.push(q);
    row.ask = { k: q.k, a: q.a, v: q.v };
  }
  drown.forEach((id) => { t.dead[id] = { d: t.day, how: 'drown', token: true }; });
  row.drown = drown;
  t.hoarse = [...new Set(t.hoarse)].filter((id) => !t.dead[id]);
  row.hoarse = t.hoarse.slice();
  t.story.push(row);
  const sums = {};
  for (const id of live) if (!NEEDS[seems(t, id)] || (seems(t, id) === 'tide' && t.day < 2)) { const x = picks(id)[0]; if (x) sums[x] = (sums[x] || 0) + 1; }
  const best = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  const dream = best.length && best[0][1] >= 2 && (!best[1] || best[1][1] < best[0][1]) ? best[0][0] : null;
  t.dawn = { drown, hoarse: t.hoarse, ask: t.answers.at(-1)?.d === t.day ? t.answers.length - 1 : null, dream };
  say(t, 'dawn', { ids: drown });
  stage(t, 'dawn', now);
  t.until = now + 7000 + (t.dawn.ask == null ? 0 : 5200);
}
function cover(t, id, live, drown) {
  const r = t.cover[id];
  const good = shuffle(live.filter((x) => x !== id && !isBad(t.role[x])));
  const pals = live.filter((x) => x !== id && isBad(t.role[x]));
  let to = good.slice(0, 2);
  let v;
  if (r === 'netmender') { if (pals.length && Math.random() < 0.4) to = [pals[0], good[0]]; v = Math.random() < 0.55; } else if (r === 'cook') { to = neighbours(t, id); v = Math.random() < 0.55 ? 0 : 1; } else if (r === 'ferryman') { to = [good[0]]; v = Math.random() < 0.6; } else if (r === 'harbourmaster') { if (!t.last) return null; to = [t.last]; v = other(t.set.filter((x) => !isBad(x)), null); } else if (r === 'postmaster') { to = undefined; v = other([...TOWN, ...LOST].filter((x) => !t.notes[id].some((y) => y.v === x)), 'postmaster'); } else if (r === 'lampkeeper') { if (!drown.includes(id)) return null; to = [good[0]]; v = 'forger'; } else return null;
  return { d: t.day, k: r, a: to, v, c: 1 };
}
export const accCap = (t) => Math.min(5, Math.max(2, Math.ceil(alive(t).length / 3)));
function toDay(s, t, now, back) {
  t.vote = null;
  t.votes = {};
  if (!back) {
    Object.assign(t, { accs: 0, accused: [], accusers: [], block: [], pass: [], ready: {} });
    const w = winner(t);
    if (w) { finish(s, t, w, 'last', now); return; }
    say(t, 'day', { d: t.day });
    t.plan = B.plan(s, t, now);
    t.noon = now + (s.settings.timer ? s.settings.timer * 1000 : 0);
  }
  const left = s.settings.timer ? Math.max(15000, t.noon - now) : 0;
  stage(t, 'day', now, left);
  if (back) t.plan = t.plan.map(([at, ...x]) => [Math.max(at, now + 2500), ...x]);
  if (back && (t.accs >= accCap(t) || !alive(t).some((id) => canAccuse(t, id) && alive(t).some((x) => x !== id && !t.accused.includes(x))))) toDusk(s, t, now);
}
const canAccuse = (t, id) => !t.dead[id] && !t.accusers.includes(id);
export const voters = (t) => t.seats.filter((id) => (t.dead[id] ? t.dead[id].token : !t.hoarse.includes(id)));
function accuse(s, t, by, of, now) {
  if (t.accs >= accCap(t)) return 'no-more';
  if (!canAccuse(t, by)) return 'accused-once';
  if (of === by || !t.seats.includes(of) || t.dead[of] || t.accused.includes(of)) return 'bad';
  t.accs++;
  t.accused.push(of);
  t.accusers.push(by);
  t.vote = { by, of, need: Math.ceil(alive(t).length / 2) };
  t.votes = {};
  say(t, 'accuse', { pid: by, of });
  stage(t, 'vote', now, s.settings.timer ? 40000 : 0);
  t.botAts = Object.fromEntries(t.seats.map((id) => [id, slow(now, 2200, 3200)]));
  return null;
}
export const sweepMs = (n) => Math.min(170, Math.round(2600 / n));
function countVotes(s, t, now) {
  const yes = t.seats.filter((id) => t.votes[id]);
  yes.forEach((id) => { if (t.dead[id]) t.dead[id].token = false; });
  const { of, by, need } = t.vote;
  const n = yes.length;
  let how = 'low';
  if (n >= need) {
    t.pass.push({ id: of, n });
    const k = ferryFor(alive(t).length);
    const l = t.pass.slice().sort((a, b) => b.n - a.n);
    t.block = l.length > k && l[k].n === l[k - 1].n ? l.filter((x) => x.n > l[k].n) : l.slice(0, k);
    how = t.block.some((x) => x.id === of) ? 'block' : l.some((x) => x.id !== of && x.n === n) ? 'tie' : 'low2';
  }
  t.vote.yes = yes;
  t.vote.how = how;
  (t.days ||= []).push({ d: t.day, by, of, yes, how });
  const evil = isBad(t.role[of]);
  t.seats.filter((id) => !isBad(t.role[id])).forEach((id) => { const q = (s.sum[id] ||= [0, 0, 0]); if (yes.includes(id) && evil) q[0]++; });
  t.seats.filter((id) => isBad(t.role[id]) && yes.includes(id) && !evil).forEach((id) => { (s.sum[id] ||= [0, 0, 0])[1]++; });
  say(t, 'voted', { pid: of, y: n, need, how });
  stage(t, 'voted', now);
  t.until = now + 700 + sweepMs(t.seats.length) * t.seats.length + 2600;
}
function toDusk(s, t, now) {
  const ids = t.block.map((x) => x.id);
  t.dusk = { ids, n: t.block.map((x) => x.n), tide: ids.some((id) => t.role[id] === 'tide') };
  t.last = ids[0] || null;
  ids.forEach((id) => { t.dead[id] = { d: t.day, how: 'ferry', token: true }; });
  const row = t.story.at(-1) || {};
  if (t.dusk.tide) {
    const from = ids.find((id) => t.role[id] === 'tide');
    const heir = t.turns > 0 && alive(t).length > 3 ? shuffle(alive(t).filter((x) => isBad(t.role[x])))[0] : null;
    if (heir) { t.turns--; t.was[heir] = t.role[heir]; t.role[heir] = 'tide'; t.turned.push({ from, d: t.day }); t.dusk.turned = true; row.heir = heir; }
  }
  row.ferry = ids;
  say(t, 'dusk', { ids });
  stage(t, 'dusk', now);
  t.until = now + (ids.length ? (t.dusk.turned ? 11000 : 8800) : 5000);
}
export function winner(t) {
  if (!t.seats.some((id) => t.role[id] === 'tide' && !t.dead[id])) return 'town';
  return alive(t).length <= 2 || alive(t).every((id) => isBad(t.role[id])) ? 'tide' : null;
}
function finish(s, t, side, why, now) {
  const win = t.seats.filter((id) => isBad(t.role[id]) === (side === 'tide'));
  win.forEach((id) => { if (P(s, id)) P(s, id).score += 2; });
  t.seats.forEach((id) => { (s.sum[id] ||= [0, 0, 0])[2] = t.board.filter((x) => x.by === id).length; });
  t.res = { side, why, win };
  t.ready = {};
  say(t, 'win', { side });
  stage(t, 'end', now, 90000);
}
function settle(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const top = Math.max(...seated(s).map((p) => p.score));
  seated(s).filter((p) => p.score === top).forEach((p) => { p.wins++; });
  const all = Object.entries(s.sum).filter(([id]) => P(s, id));
  const best = (i, min) => { const x = all.slice().sort((a, b) => b[1][i] - a[1][i])[0]; return x && x[1][i] >= min ? { id: x[0], n: x[1][i] } : null; };
  s.result = { awards: { eye: best(0, 1), snake: best(1, 1), voice: best(2, 2) }, last: s.tables.map((t) => ({ id: t.id, side: t.res?.side })) };
  log(s, 'over');
}

const TALK = ['trust', 'doubt'];
const NOTALK = ['deal', 'night', 'dawn', 'end', 'done'];
function speak(t, pid, k, of, now) {
  if (!TALK.includes(k) || !t.seats.includes(of) || of === pid || NOTALK.includes(t.stage)) return 'not-now';
  if (now - (t.talk[pid]?.at || 0) < 1500) return 'slow-down';
  t.talk[pid] = { k, of, at: now };
  (t.marks[pid] ||= {})[of] = k === 'trust' ? 1 : -1;
  say(t, 'talk', { pid, w: k, of });
  return null;
}
export function share(t, pid, i, now) {
  const n = t.notes[pid]?.[i];
  if (!n || NOTALK.includes(t.stage)) return 'not-now';
  if (n.s) return 'told';
  n.s = 1;
  const k = n.k === 'clerk' ? 'clerk' : n.k;
  t.claims[pid] = k;
  t.board.push({ by: pid, d: n.d, k: n.k, a: n.a, v: n.v });
  t.talk[pid] = { k: 'note', at: now };
  say(t, 'note', { pid, r: k });
  return null;
}
function claim(t, pid, r, now) {
  if (NOTALK.includes(t.stage)) return 'not-now';
  if (r && (!t.set.includes(r) || r === 'fogbound')) return 'bad';
  if (!r) { delete t.claims[pid]; return null; }
  if (t.claims[pid] === r) return null;
  t.claims[pid] = r;
  t.talk[pid] = { k: 'claim', at: now };
  say(t, 'claim', { pid, r });
  return null;
}
export const rooms = (t, pid) => [...(isBad(t.role[pid]) && t.helpers ? ['tide'] : []), ...(t.dead[pid] ? ['dead'] : [])];
function whisper(t, pid, to, x, now) {
  const text = String(x || '').replace(/\s+/g, ' ').trim().slice(0, TEXT);
  if (!text) return 'bad';
  const room = to === 'tide' || to === 'dead';
  if (room ? !rooms(t, pid).includes(to) : !t.seats.includes(to) || to === pid || !!t.dead[to] !== !!t.dead[pid]) return 'bad';
  if (!room && NOTALK.includes(t.stage)) return 'not-now';
  if (['deal', 'end', 'done'].includes(t.stage)) return 'not-now';
  if (now - (t.whis[pid]?.at || 0) < 900) return 'slow-down';
  t.mail.push({ n: (t.mn = (t.mn || 0) + 1), from: pid, to, x: text, d: t.day });
  if (t.mail.length > 200) t.mail.splice(0, t.mail.length - 200);
  t.whis[pid] = { to: room ? null : to, at: now };
  if (!room) say(t, 'whisper', { pid, of: to });
  return null;
}
function inspect(t, pid, of, now) {
  if (seems(t, pid) !== 'clerk' || t.dead[pid] || t.used[pid] || of === pid || !t.seats.includes(of) || t.dead[of]) return 'bad';
  t.used[pid] = true;
  const forged = t.story.at(-1)?.acts.some((a) => a.r === 'forger' && a.to?.[0] === pid);
  const v = t.role[of] === 'tide';
  const n = { d: t.day, k: 'clerk', a: [of], v: forged ? !v : v, s: 1, ...(forged ? { f: 1 } : {}) };
  t.notes[pid].push(n);
  t.claims[pid] = 'clerk';
  t.board.push({ by: pid, d: n.d, k: n.k, a: n.a, v: n.v });
  t.story.at(-1).clerk = [...(t.story.at(-1).clerk || []), { by: pid, of, v: n.v, lie: forged ? 1 : undefined }];
  say(t, 'clerk', { pid, of, v: n.v });
  t.talk[pid] = { k: 'note', at: now };
  return null;
}
export function act(s, pid, m, now) {
  const t = s.phase === 'play' && tableOf(s, pid);
  if (!t) return 'not-now';
  if (m.a === 'ready') { if (t.stage !== 'end' && t.stage !== 'day') return 'not-now'; if (t.stage === 'day' && t.dead[pid]) return 'dead'; if (t.ready[pid]) { if (t.stage === 'end') return null; delete t.ready[pid]; } else t.ready[pid] = true; return null; }
  if (m.a === 'seen') { if (t.stage !== 'deal') return 'not-now'; t.seen[pid] = true; return null; }
  if (m.a === 'say') return speak(t, pid, m.k, m.of, now);
  if (m.a === 'share') return share(t, pid, Number(m.i), now);
  if (m.a === 'claim') return claim(t, pid, m.r, now);
  if (m.a === 'whisper') return whisper(t, pid, m.to, m.x, now);
  if (m.tid !== t.tid) return 'stale';
  if (t.stage === 'night') {
    if (t.dead[pid]) { if (m.a !== 'ballot' || !t.asks || ![0, 1, 2].includes(m.i)) return 'bad'; t.ballot[pid] = m.i; return null; }
    if (m.a !== 'pick' || t.acts[pid]) return 'not-now';
    const l = Array.isArray(m.to) ? [...new Set(m.to)] : [];
    if (l.length !== needOf(t, pid) || !l.every((x) => canPick(t, pid, x))) return 'bad';
    t.acts[pid] = l;
    return null;
  }
  if (t.stage === 'day') {
    if (t.dead[pid]) return 'dead';
    if (m.a === 'accuse') return accuse(s, t, pid, m.of, now);
    return m.a === 'inspect' ? inspect(t, pid, m.of, now) : 'bad';
  }
  if (t.stage === 'vote') { if (m.a !== 'vote' || pid in t.votes) return 'not-now'; if (!voters(t).includes(pid)) return t.dead[pid] ? 'spent' : 'hoarse'; t.votes[pid] = !!m.yes; return null; }
  return 'not-now';
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  let hit = false;
  for (const t of s.tables.slice()) { if (s.phase !== 'play') break; if (step(s, t, now)) hit = true; }
  return hit;
}
const people = (s, t, now, live) => t.seats.filter((id) => !away(s, id, 0, now, AWAY) && !P(s, id).bot && (!live || !t.dead[id]));
function step(s, t, now) {
  const late = t.deadline && now >= t.deadline;
  const due = (id, at) => (P(s, id)?.bot && now >= at) || late || away(s, id, t.at, now, AWAY);
  switch (t.stage) {
    case 'deal':
      if (!late && !(now - t.at > 3500 && people(s, t, now).every((id) => t.seen[id]))) return false;
      toNight(s, t, now);
      return true;
    case 'night': {
      let hit = false;
      for (const id of t.seats) {
        if (t.dead[id]) { if (t.asks && !(id in t.ballot) && P(s, id)?.bot && now >= t.botAts[id]) { t.ballot[id] = B.ballot(t, id); hit = true; } } else if (!t.acts[id] && due(id, t.botAts[id])) { t.acts[id] = B.night(t, id); hit = true; }
      }
      const live = alive(t);
      if (live.every((id) => t.acts[id]) && now - t.at > 4500 && (late || !t.asks || now - t.at > 25000 || people(s, t, now).every((id) => !t.dead[id] || id in t.ballot))) { dawn(s, t, now); return true; }
      return hit;
    }
    case 'dawn': if (now < t.until) return false; toDay(s, t, now); return true;
    case 'day': {
      const p = t.plan.find(([at]) => now >= at);
      if (p) { t.plan = t.plan.filter((x) => x !== p); run(s, t, p, now); return true; }
      const live = people(s, t, now, true);
      const quiet = !t.plan.length && now - t.at > 3000;
      if (late || (quiet && live.length && live.every((id) => t.ready[id])) || (quiet && !live.length && now - t.at > 6000)) { toDusk(s, t, now); return true; }
      return false;
    }
    case 'vote': {
      let hit = false;
      const l = voters(t);
      for (const id of l) if (!(id in t.votes) && due(id, t.botAts[id])) { t.votes[id] = P(s, id)?.bot ? B.vote(t, id) : false; hit = true; }
      if (l.every((id) => id in t.votes)) { countVotes(s, t, now); hit = true; }
      return hit;
    }
    case 'voted': if (now < t.until) return false; toDay(s, t, now, true); return true;
    case 'dusk': {
      if (now < t.until) return false;
      const w = winner(t);
      if (w) finish(s, t, w, t.dusk.tide ? 'ferry' : 'last', now); else toNight(s, t, now);
      return true;
    }
    case 'end': {
      if (!late && !(now - t.at > 8000 && people(s, t, now).every((id) => t.ready[id]))) return false;
      stage(t, 'done', now);
      if (s.tables.every((x) => x.stage === 'done')) settle(s, now);
      return true;
    }
    default: return false;
  }
}
function run(s, t, [, k, id, x], now) {
  if (k === 'share') { if (!t.seats.includes(id)) return; t.notes[id].forEach((n, i) => { if (!n.s) share(t, id, i, now); }); return; }
  if (k === 'talk') { const w = t.seats.includes(id) && B.talk(t, id); if (w) speak(t, id, w.k, w.of, now); return; }
  if (k === 'clerk') { if (t.seats.includes(id) && P(s, id)?.bot && !t.dead[id]) inspect(t, id, x || B.suspect(t, id), now); return; }
  const live = people(s, t, now, true);
  if (k === 'accuse') { if (live.length && t.accs >= accCap(t) - 1) return; const w = B.accuse(s, t); if (w) accuse(s, t, w.by, w.of, now); }
}
const WAITS = ['deal', 'night', 'day', 'vote'];
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  for (const t of s.tables) if (WAITS.includes(t.stage) && (!t.deadline || t.deadline - now > 20000)) { t.dur = 20000; t.deadline = now + 20000; t.noon = now + 20000; }
  return null;
}
function waiting(s, t) {
  if (t.stage === 'deal') return t.seats.filter((id) => !t.seen[id] && !P(s, id)?.bot);
  if (t.stage === 'night') return t.seats.filter((id) => (t.dead[id] ? t.asks && !(id in t.ballot) && !P(s, id)?.bot : !t.acts[id]));
  if (t.stage === 'day') return people(s, t, Infinity, true).filter((id) => !t.ready[id]);
  if (t.stage === 'vote') return voters(t).filter((id) => !(id in t.votes));
  return [];
}
const open = (t) => ['end', 'done'].includes(t.stage);
export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result, tables: s.tables.map((t) => ({ id: t.id, seats: t.seats })) };
  v.tables = s.tables.map((t) => ({
    id: t.id, seats: t.seats, day: t.day, stage: t.stage, tid: t.tid, set: t.set, preset: t.preset, helpers: t.helpers, dead: t.dead, claims: t.claims, board: t.board.slice(-70),
    answers: t.answers.map(({ live, ...a }) => a), accs: t.accs, cap: accCap(t), accused: t.accused, accusers: t.accusers, block: t.block, hoarse: t.hoarse, days: (t.days || []).slice(-40), asks: t.stage === 'night' ? t.asks : undefined,
    vote: t.vote && { by: t.vote.by, of: t.vote.of, need: t.vote.need, ...(t.stage === 'voted' ? { yes: t.vote.yes, how: t.vote.how } : {}) }, dawn: t.stage === 'dawn' || t.stage === 'day' ? t.dawn : undefined, dusk: t.stage === 'dusk' || t.stage === 'end' ? t.dusk : undefined,
    talk: Object.fromEntries(Object.entries(t.talk).filter(([, x]) => now - x.at < 7000).map(([id, x]) => [id, { k: x.k, of: x.of }])), whis: Object.fromEntries(Object.entries(t.whis).filter(([, x]) => x.to && now - x.at < 7000).map(([id, x]) => [id, x.to])), marks: t.marks,
    ready: Object.keys(t.ready), res: open(t) ? t.res : undefined, role: open(t) ? t.role : undefined, fake: open(t) ? t.fake : undefined, was: open(t) ? t.was : undefined, turned: t.stage === 'dusk' ? t.turned.filter((x) => x.d < t.day) : t.turned, turns: t.turns, story: open(t) ? t.story : undefined, wait: waiting(s, t), log: (t.log || []).slice(-10), ...tableClock(t, now),
  }));
  v.wait = v.tables.flatMap((t) => t.wait);
  return v;
}
export function privateView(s, pid) {
  const t = s.phase === 'play' && tableOf(s, pid);
  if (!t) return {};
  const bad = isBad(t.role[pid]);
  const r = rooms(t, pid);
  return {
    role: seems(t, pid), bad, notes: t.notes[pid].map(({ f, ...n }) => n), need: t.stage === 'night' && !t.dead[pid] ? needOf(t, pid) : undefined, picks: t.stage === 'night' ? t.acts[pid] : undefined, ballot: t.stage === 'night' ? t.ballot[pid] : undefined, vote: t.stage === 'vote' ? t.votes[pid] : undefined,
    pals: bad ? Object.fromEntries(t.seats.filter((id) => id !== pid && isBad(t.role[id])).map((id) => [id, t.role[id]])) : undefined, twin: t.role[pid] === 'twin' ? t.seats.find((id) => id !== pid && t.role[id] === 'twin') : undefined, cover: bad && s.settings.covers ? t.cover[pid] : undefined, used: t.used[pid], rooms: r,
    mail: t.mail.filter((m) => m.from === pid || m.to === pid || r.includes(m.to)).slice(-50),
  };
}
