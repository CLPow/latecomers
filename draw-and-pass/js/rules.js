import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, log, shuffle, setStage, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, best, pickOf, rnd } from '../../shared/round.js';
import { goodInk, unpack, MAX_INK } from '../../shared/ink.js';
import { PHRASES, GUESSES } from './phrases.js';
import { doodle, doodleFor } from './doodles.js';

export { P, PHRASES, GUESSES };
export const MAX_PLAYERS = MAX;
export const PAGES = [4, 6, 8];
export const TIMERS = [0, 60, 120];
export const TEXT = 60;
export const FACES = ['laugh', 'heart', 'wow'];
export const ALBUM = 8;
const HURRY = 25000;

export const newGame = (hostId) => newState(hostId, { pages: 6, timer: 0 }, { books: [], seen: [] });
export function sanitizeSettings(st, p) {
  if ('pages' in p) st.pages = oneOf(p.pages, PAGES, st.pages);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 3;
export const cantStart = (st, n) => (n < 3 ? { n: 3 - n } : null);
export const addPlayer = (s, p) => { const known = !!P(s, p.id); const q = add(s, p); if (!known && s.phase === 'play' && s.stage === 'make') feed(s, Date.now()); return q; };
export const setConnected = conn;
export function removePlayer(s, id, now = Date.now()) {
  drop(s, id);
  delete s.open?.[id];
  if (s.phase !== 'play') return;
  if (seated(s).length < 2) { finish(s, now); return; }
  if (s.stage === 'make') { for (const b of s.books) if (b.holder === id) release(s, b, now); feed(s, now); }
}

export const text = (v, L) => (typeof v === 'string' ? v : v.p != null ? PHRASES[v.p][L] : GUESSES[v.g][L]);
export const kindOf = (p) => (p % 2 ? 'd' : 't');
export const bookOf = (s, pid) => s.books.find((b) => b.holder === pid) || null;
const touched = (b, id) => b.by.includes(id) || b.skip.includes(id);
export const inkCap = (s) => Math.min(MAX_INK, Math.floor(560000 / Math.max(1, s.books.length * Math.floor(s.len / 2))));
const clean = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TEXT);

function fresh(s, n) {
  const all = PHRASES.map((_, i) => i);
  let left = all.filter((i) => !s.seen.includes(i));
  if (left.length < n) { s.seen = []; left = all; }
  const out = shuffle(left.slice()).slice(0, n);
  while (out.length < n) out.push(pickOf(all));
  s.seen.push(...out);
  return out;
}
export function startGame(s, now = Date.now()) {
  if (s.phase === 'play') return 'not-now';
  const no = cantStart(s.settings, active(s).length);
  if (no) return { need: no.n };
  open(s);
  const ids = active(s).map((p) => p.id);
  s.len = Math.min(s.settings.pages, ids.length);
  s.stats = {};
  s.open = {};
  s.view = null;
  s.books = ids.map((id, i) => ({ id: i, own: id, by: [], skip: [], pages: [], holder: id, at: now, until: 0, dur: 0, sug: fresh(s, 3), done: false }));
  setStage(s, 'make', now);
  s.books.forEach((b) => hold(s, b, b.own, now));
  log(s, 'start');
  return null;
}
export function backToLobby(s) { lobby(s); s.books = []; s.open = {}; s.view = null; }

function hold(s, b, id, now) {
  b.holder = id;
  b.at = now;
  b.dur = s.settings.timer * 1000;
  b.until = b.dur ? now + b.dur : 0;
  if (P(s, id).bot) b.botAt = now + (kindOf(b.pages.length) === 'd' ? rnd(5000, 11000) : rnd(2500, 6000));
}
function release(s, b, now) {
  const id = b.holder;
  b.holder = null;
  if (!b.pages.length) { b.by.push(id); b.pages.push({ k: 't', v: { p: b.sug[0] }, by: id, r: {} }); trim(s, b); return; }
  b.skip.push(id);
  trim(s, b);
}
function trim(s, b) { if (b.pages.length >= s.len) b.done = true; }
function feed(s, now) {
  for (let more = true; more;) {
    more = false;
    for (const b of s.books.filter((x) => !x.done && !x.holder).sort((a, c) => a.pages.length - c.pages.length)) {
      const can = active(s).filter((p) => !touched(b, p.id));
      if (!can.length) { b.done = true; more = true; continue; }
      const free = shuffle(can.filter((p) => !bookOf(s, p.id)));
      if (!free.length) continue;
      free.sort((x, y) => work(s, x.id) - work(s, y.id));
      hold(s, b, free[0].id, now);
      more = true;
    }
  }
  if (s.books.every((b) => b.done)) album(s, now);
}
const work = (s, id) => s.books.reduce((n, b) => n + b.by.filter((x) => x === id).length, 0);

function put(s, b, v, now) {
  b.by.push(b.holder);
  b.pages.push({ k: kindOf(b.pages.length), v, by: b.holder, r: {} });
  b.holder = null;
  trim(s, b);
  feed(s, now);
}

function album(s, now) {
  let list = s.books.filter((b) => b.pages.length > 1);
  if (!list.length) { finish(s, now); return; }
  list = shuffle(list).sort((a, b) => b.pages.length - a.pages.length).slice(0, ALBUM);
  s.view = { list: list.map((b) => b.id), i: -1, p: 0, next: 0, min: 0 };
  nextBook(s, now);
}
function nextBook(s, now) {
  s.view.i++;
  if (s.view.i >= s.view.list.length) { s.ready = {}; setStage(s, 'shelf', now); return; }
  setStage(s, 'album', now);
  s.view.p = 0;
  turn(s, now);
}
const cur = (s) => s.books[s.view.list[s.view.i]];
function turn(s, now) {
  const b = cur(s);
  const pg = b.pages[s.view.p];
  const last = s.view.p === b.pages.length - 1;
  s.ready = {};
  s.view.at = now;
  s.view.min = now + 700;
  s.view.next = now + (pg.k === 'd' ? 6500 : 2600 + Math.min(TEXT, text(pg.v, 'en').length) * 55) + (last ? 3500 : 0) + (s.view.p ? 0 : 900);
  s.botAt = {};
  for (const p of active(s)) if (p.bot && p.id !== pg.by && Math.random() < 0.35) s.botAt[p.id] = now + rnd(1500, 4500);
}
const stat = (s, id) => (s.stats[id] ||= { laugh: 0, heart: 0, wow: 0, draw: 0, write: 0, given: 0 });
function react(s, pid, b, i, k) {
  const pg = b.pages[i];
  const old = pg.r[pid];
  const st = P(s, pg.by) && stat(s, pg.by);
  const part = pg.k === 'd' ? 'draw' : 'write';
  if (old) { if (st) { st[old]--; st[part]--; P(s, pg.by).score--; } stat(s, pid).given--; delete pg.r[pid]; if (old === k) return; }
  pg.r[pid] = k;
  stat(s, pid).given++;
  if (st) { st[k]++; st[part]++; P(s, pg.by).score++; }
}

function finish(s, now) {
  const st = s.stats || {};
  let top = null;
  s.books.forEach((b) => b.pages.forEach((pg, i) => { const q = Object.keys(pg.r).length; if (i && q && (!top || q > top.q)) top = { q, b: b.id, i, k: pg.k, by: pg.by, v: pg.v, from: b.pages[i - 1].k === 't' ? b.pages[i - 1].v : '' }; }));
  const most = Math.max(0, ...seated(s).map((p) => p.score));
  s.open = {};
  close(s, now, { stats: st, best: top, awards: { artist: best(s, st, (x) => x.draw), writer: best(s, st, (x) => x.write), clown: best(s, st, (x) => x.laugh), loved: best(s, st, (x) => x.heart), crowd: best(s, st, (x) => x.given) } }, most ? undefined : []);
}

export function act(s, pid, m, now = Date.now()) {
  if (s.phase !== 'play' || !P(s, pid)) return 'not-now';
  if (m.a === 'page') {
    const b = bookOf(s, pid);
    if (s.stage !== 'make' || !b || b.id !== m.b || b.pages.length !== m.p) return 'not-now';
    if (kindOf(b.pages.length) === 'd') {
      if (!goodInk(m.v) || !unpack(m.v).length) return 'blank';
      if (m.v.length > inkCap(s) + 50) return 'big';
      put(s, b, m.v, now);
      return null;
    }
    if (!b.pages.length && b.sug.includes(m.i)) { put(s, b, { p: m.i }, now); return null; }
    const v = clean(m.v);
    if (!v) return 'empty';
    put(s, b, v, now);
    return null;
  }
  if (m.a === 'more') {
    const b = bookOf(s, pid);
    if (s.stage !== 'make' || !b || b.pages.length) return 'not-now';
    b.sug = fresh(s, 3);
    return null;
  }
  if (m.a === 'react') {
    if (!FACES.includes(m.k)) return 'not-now';
    const b = s.stage === 'album' ? cur(s) : s.stage === 'shelf' ? s.books[s.open[pid]] : null;
    if (!b || b.id !== m.b || !b.pages[m.p] || (s.stage === 'album' && m.p > s.view.p)) return 'not-now';
    if (b.pages[m.p].by === pid) return 'own';
    react(s, pid, b, m.p, m.k);
    return null;
  }
  if (m.a === 'open') {
    if (s.stage !== 'shelf') return 'not-now';
    if (m.b == null) delete s.open[pid]; else if (s.books[m.b]?.pages.length) s.open[pid] = m.b;
    return null;
  }
  if (m.a === 'ready') { if (!['album', 'shelf'].includes(s.stage)) return 'not-now'; s.ready[pid] = true; return null; }
  return 'not-now';
}

function bot(s, b, now) {
  const p = b.pages.length;
  if (!p) { put(s, b, { p: pickOf(b.sug) }, now); return; }
  const prev = b.pages[p - 1];
  if (kindOf(p) === 'd') put(s, b, doodle(doodleFor(text(prev.v, 'en') + text(prev.v, 'zh'))), now);
  else put(s, b, { g: Math.floor(Math.random() * GUESSES.length) }, now);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'make') {
    let hit = false;
    for (const b of s.books) {
      if (s.stage !== 'make') break;
      if (b.done || !b.holder) continue;
      const p = P(s, b.holder);
      if (p?.bot && now >= b.botAt) { bot(s, b, now); hit = true; continue; }
      const free = active(s).some((x) => !touched(b, x.id) && x.id !== b.holder && !bookOf(s, x.id));
      const away = p && !p.bot && !p.on ? now - p.offAt : 0;
      if (!p || (b.until && now > b.until + 1800) || away > (free ? 20000 : 45000)) { release(s, b, now); hit = true; }
    }
    if (hit && s.stage === 'make') feed(s, now);
    return hit;
  }
  if (s.stage === 'album') {
    let hit = false;
    for (const id of Object.keys(s.botAt).filter((x) => now >= s.botAt[x])) { delete s.botAt[id]; const b = cur(s); if (P(s, id) && !b.pages[s.view.p].r[id]) { react(s, id, b, s.view.p, pickOf(['laugh', 'laugh', 'heart', 'wow'])); hit = true; } }
    const folk = active(s).filter((p) => !p.bot);
    const all = folk.length && folk.every((p) => s.ready[p.id]);
    if (!(all && now >= s.view.min) && now < s.view.next) return hit;
    if (s.view.p < cur(s).pages.length - 1) { s.view.p++; turn(s, now); } else nextBook(s, now);
    return true;
  }
  const folk = active(s).filter((p) => !p.bot);
  if ((folk.length ? folk.every((p) => s.ready[p.id]) : now > s.stageAt + 4000) || (s.deadline && now >= s.deadline)) { finish(s, now); return true; }
  return false;
}
export function hurry(s, now) {
  if (s.phase !== 'play') return 'not-now';
  if (s.stage === 'make') { for (const b of s.books) if (b.holder && !b.done && (!b.until || b.until > now + HURRY)) { b.until = now + HURRY; b.dur = HURRY; } return null; }
  if (s.stage === 'shelf' && !s.deadline) { s.dur = 20000; s.deadline = now + 20000; }
  return null;
}
export function resumed(s, now) {
  for (const b of s.books) { if (b.until) b.until = Math.max(b.until, now + 20000); if (b.botAt) b.botAt = now + rnd(2000, 6000); }
  if (s.stage === 'album') { s.ready = {}; s.view.next = Math.max(s.view.next, now + 6000); }
}

const inkId = (s, b, i) => `${s.round}.${b.id}.${i}`;
export function media(s) {
  if (s.phase === 'play' && s.stage === 'album') { const b = cur(s); return Object.fromEntries(b.pages.slice(0, s.view.p + 1).flatMap((pg, i) => (pg.k === 'd' ? [[inkId(s, b, i), pg.v]] : []))); }
  const x = s.phase === 'over' && s.result?.best;
  return x && x.k === 'd' ? { [inkId(s, { id: x.b }, x.i)]: x.v } : {};
}
const pages = (s, b, n) => b.pages.slice(0, n).map((pg, i) => { const r = {}; for (const k of Object.values(pg.r)) r[k] = (r[k] || 0) + 1; return { k: pg.k, by: pg.by, r, ...(pg.k === 'd' ? { ink: inkId(s, b, i) } : { v: pg.v }) }; });
export function publicView(s, now = Date.now()) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') { const b = s.result.best; return { ...v, result: { ...s.result, best: b && { ...b, v: b.k === 'd' ? undefined : b.v, ink: b.k === 'd' ? inkId(s, { id: b.b }, b.i) : undefined } } }; }
  v.now = now;
  v.len = s.len;
  if (s.stage === 'make') {
    v.jobs = {};
    for (const b of s.books) if (b.holder) v.jobs[b.holder] = [kindOf(b.pages.length), b.pages.length, b.until || 0, b.dur || 0];
    v.wait = Object.keys(v.jobs);
    v.got = s.books.reduce((n, b) => n + (b.done ? s.len : b.pages.length), 0);
    v.all = s.books.length * s.len;
    return v;
  }
  v.ready = Object.keys(s.ready);
  v.wait = active(s).filter((p) => !p.bot && !s.ready[p.id]).map((p) => p.id);
  if (s.stage === 'album') { const b = cur(s); v.book = { id: b.id, own: b.own, no: s.view.i + 1, of: s.view.list.length, total: b.pages.length, late: now - s.view.at, pages: pages(s, b, s.view.p + 1) }; }
  if (s.stage === 'shelf') v.shelf = s.books.filter((b) => b.pages.length).map((b) => ({ id: b.id, own: b.own, v: b.pages[0].v, q: b.pages.reduce((n, pg) => n + Object.keys(pg.r).length, 0), shown: s.view.list.includes(b.id) || undefined }));
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  if (s.stage === 'make') {
    const b = bookOf(s, pid);
    if (!b) return {};
    const p = b.pages.length;
    const last = b.pages[p - 1];
    return { job: { b: b.id, p, k: kindOf(p), until: b.until, dur: b.dur, cap: inkCap(s), sug: p ? undefined : b.sug, prev: last && { k: last.k, v: last.v } } };
  }
  const b = s.stage === 'album' ? cur(s) : s.books[s.open[pid]];
  if (!b) return {};
  const mine = {};
  b.pages.forEach((pg, i) => { if (pg.r[pid]) mine[i] = pg.r[pid]; });
  if (s.stage === 'album') return { b: b.id, mine };
  return { b: b.id, mine, book: { id: b.id, own: b.own, pages: pages(s, b, 99).map((pg, i) => ({ ...pg, r: undefined, raw: b.pages[i].k === 'd' ? b.pages[i].v : undefined })) } };
}
