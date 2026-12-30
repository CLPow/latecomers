import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, int, oneOf, MAX } from '../../shared/kit-state.js';
import { WORDS, THEMES } from './words.js';

export { P };
export const MAX_PLAYERS = MAX;
export const MODES = ['teams', 'coop'];
export const GRIDS = [16, 20, 25];
export const TIMERS = [0, 60, 90, 120];
export const LANGS = ['en', 'zh', 'both'];
export const COUNTS = { teams: { 16: [6, 5, 4, 1], 20: [7, 6, 6, 1], 25: [9, 8, 7, 1] }, coop: { 16: [7, 0, 8, 1], 20: [9, 0, 9, 2], 25: [12, 0, 10, 3] } };
export const TURNS = { 16: 5, 20: 7, 25: 9 };
const SHOW = { 0: 1500, 1: 2000, 2: 2000, 3: 3600 };

export const newGame = (hostId) => newState(hostId, { mode: 'teams', grid: 20, lang: 'en', games: 1, timer: 0, decant: true });
export function sanitizeSettings(st, p) {
  if ('mode' in p) st.mode = oneOf(p.mode, MODES, st.mode);
  if ('grid' in p) st.grid = oneOf(p.grid, GRIDS, st.grid);
  if ('lang' in p) st.lang = oneOf(p.lang, LANGS, st.lang);
  if ('games' in p) st.games = oneOf(p.games, [1, 2, 3], st.games);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  if ('decant' in p) st.decant = !!p.decant;
}
export const minPlayers = (st) => (st?.mode === 'coop' ? 2 : 4);
export const cantStart = (st, n) => (n < minPlayers(st) ? { n: minPlayers(st) - n } : null);

const DROP_MS = 8000;
const near = (p, now) => here(p) || (!!p && !p.bot && !p.spectator && now - p.offAt < DROP_MS);
const coop = (s) => s.settings.mode === 'coop';
export const side = (s, t) => seated(s).filter((p) => p.team === t);
export const writers = (s, t) => side(s, t).filter((p) => p.wr);
export const guessers = (s, t, now = Infinity) => { const all = side(s, t).filter((p) => !p.wr && near(p, now)); const people = all.filter((p) => !p.bot); return people.length ? people : all; };

export function addPlayer(s, p, opt) {
  const known = !!P(s, p.id);
  const q = add(s, p, opt);
  if (!known && s.phase === 'play' && !q.spectator) { q.team = coop(s) ? 0 : side(s, 0).length - 1 <= side(s, 1).length ? 0 : 1; q.wr = false; q.score = 0; if (!coop(s) && side(s, 1).length < side(s, 0).length - 1) q.team = 1; }
  return q;
}
export function removePlayer(s, id, now) {
  const t = P(s, id)?.team;
  drop(s, id);
  if (s.phase !== 'play') return;
  if (s.g) { delete s.g.votes[id]; delete s.g.drafts[id]; }
  if (active(s).length < 2 || (!coop(s) && s.stage !== 'seat' && [0, 1].some((k) => side(s, k).length < 2) && !rebalance(s))) { if (s.stage === 'seat') backToLobby(s); else finish(s, now); return; }
  if (t != null) staff(s, t, now);
}
function rebalance(s) {
  for (const t of [0, 1]) while (side(s, t).length < 2 && side(s, 1 - t).length > 2) { const p = side(s, 1 - t).filter((x) => !x.wr).sort((a, b) => b.bot - a.bot)[0]; if (!p) break; p.team = t; p.wr = false; }
  return [0, 1].every((t) => side(s, t).length >= 2);
}
export const setConnected = conn;
function staff(s, t, now) {
  if (s.stage === 'seat') return;
  if (writers(s, t).some((p) => near(p, now))) return;
  const pool = side(s, t).filter((p) => !p.wr && here(p));
  if (pool.length < 2 && writers(s, t).length) return;
  const p = pool.sort((a, b) => a.bot - b.bot)[0];
  if (p) { p.wr = true; delete s.g?.votes[p.id]; }
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  s.players = s.players.filter((p) => p.bot || p.on);
  s.players.forEach((p) => { p.spectator = false; p.score = 0; delete p.team; p.wr = false; });
  seated(s).slice(MAX_PLAYERS).forEach((p) => { p.spectator = true; });
  s.phase = 'play';
  s.round++;
  s.log = [];
  s.result = null;
  s.wins = [0, 0];
  s.cellar = 0;
  s.stats = {};
  s.used = [];
  s.g = null;
  const people = shuffle(seated(s).filter((p) => !p.bot));
  const bots = shuffle(seated(s).filter((p) => p.bot));
  if (coop(s)) seated(s).forEach((p) => { p.team = 0; });
  else [...people, ...bots].forEach((p, i) => { p.team = i % 2; });
  [0, 1].forEach((t) => { const all = side(s, t); if (all.length) (all.filter((p) => !p.bot).length > 1 ? all.filter((p) => !p.bot) : [...all].sort((a, b) => b.bot - a.bot))[0].wr = true; });
  setStage(s, 'seat', now);
  return null;
}
export function backToLobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.g = null;
  s.deadline = 0;
  s.players.forEach((p) => { p.spectator = false; delete p.team; p.wr = false; });
}
export const seatIssue = (s) => (coop(s) ? [0] : [0, 1]).map((t) => { const a = side(s, t); return !a.some((p) => p.wr) ? 'writer' : a.every((p) => p.wr) ? 'guesser' : null; }).find(Boolean) || null;

const okWord = (st, w) => (st.lang === 'zh' || Math.max(...w.en.split(' ').map((x) => x.length)) <= (st.grid === 25 ? 8 : 10)) && (st.lang === 'en' || w.zh.length <= 4);
function deal(s, now) {
  const st = s.settings;
  const n = st.grid;
  let pool = WORDS.map((w, i) => i).filter((i) => okWord(st, WORDS[i]) && !s.used.includes(i));
  if (pool.length < n) { s.used = []; pool = WORDS.map((w, i) => i).filter((i) => okWord(st, WORDS[i])); }
  const ids = shuffle(pool).slice(0, n);
  s.used.push(...ids);
  const c = COUNTS[st.mode][n];
  const first = coop(s) ? 0 : s.cellar ? 1 - s.first : Math.floor(Math.random() * 2);
  s.first = first;
  const key = shuffle([...Array(c[0]).fill(first), ...Array(c[1]).fill(1 - first), ...Array(c[2]).fill(2), ...Array(c[3]).fill(3)]);
  s.cellar++;
  s.g = { ids, key, open: Array(n).fill(false), turn: first, turns: coop(s) ? TURNS[n] : 0, next: [null, null], drafts: {}, hist: [], votes: {}, made: 0, extra: [0, 0], decant: [st.decant, st.decant], peek: [[], []], lock: null, last: null, win: null, how: '' };
  log(s, 'cellar', { q: s.cellar, t: first });
  toClue(s, now);
}
export const left = (g, t) => g.key.reduce((n, k, i) => n + (k === t && !g.open[i] ? 1 : 0), 0);
const tm = (s, k = 1) => (s.settings.timer ? s.settings.timer * 1000 * k : 0);

function toClue(s, now) {
  const g = s.g;
  staff(s, g.turn, now);
  g.votes = {};
  g.lock = null;
  g.made = 0;
  g.last = null;
  const c = g.next[g.turn];
  if (c?.targets.length) { c.targets = c.targets.filter((i) => !g.open[i]); c.n = c.targets.length; if (!c.n) g.next[g.turn] = null; }
  setStage(s, 'clue', now, tm(s, 1.5));
  g.autoAt = g.next[g.turn] ? now + 3200 : 0;
  g.botAt = now + 2200 + Math.random() * 1800;
}
function openClue(s, now) {
  const g = s.g;
  const c = g.next[g.turn];
  g.next[g.turn] = null;
  g.hist.push({ t: g.turn, w: c.w, n: c.n, by: c.by, targets: c.targets, theme: c.theme, picks: [] });
  delete g.drafts[c.by];
  log(s, 'clue', { pid: c.by, t: g.turn, w: c.w, q: c.n });
  setStage(s, 'guess', now, tm(s));
  g.botAt = now + 2600 + Math.random() * 1500;
}
const norm = (w) => String(w ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').slice(0, 24);
const stem = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/(ies)$/, 'y').replace(/(es|s)$/, '');
export function clueIssue(s, w, n) {
  const g = s.g;
  if (!w) return 'empty';
  const han = /\p{Script=Han}/u.test(w);
  if (/\s/.test(w)) return 'one-word';
  if (han && [...w].length > 6) return 'long';
  if (!/[\p{L}\p{N}]/u.test(w)) return 'empty';
  if (!Number.isInteger(n) || n < 1 || n > 9) return 'number';
  const lang = s.settings.lang;
  for (let i = 0; i < g.ids.length; i++) {
    if (g.open[i]) continue;
    const it = WORDS[g.ids[i]];
    if (han && lang !== 'en' && [...w].some((ch) => /\p{Script=Han}/u.test(ch) && it.zh.includes(ch))) return 'same-char';
    if (!han && lang !== 'zh') { const a = stem(w); for (const part of it.en.split(' ')) { const b = stem(part); if (a === b || (b.length > 3 && a.includes(b)) || (a.length > 3 && b.includes(a))) return 'on-board'; } }
  }
  return null;
}

function finishCellar(s, win, how, now) {
  const g = s.g;
  g.win = win;
  g.how = how;
  if (win != null && win >= 0) s.wins[win]++;
  log(s, 'end', { t: win, how });
  s.ready = {};
  setStage(s, 'end', now);
}
function flip(s, i, now) {
  const g = s.g;
  const t = g.turn;
  const k = g.key[i];
  const h = g.hist[g.hist.length - 1];
  const backers = Object.entries(g.votes).filter(([, v]) => v.i === i && !v.d).map(([id]) => id);
  g.open[i] = true;
  g.made++;
  h.picks.push({ i, k });
  g.last = { i, k, n: (g.flips = (g.flips || 0) + 1) };
  g.votes = {};
  g.lock = null;
  if (k === t) { backers.forEach((id) => { const p = P(s, id); if (p) p.score++; }); const w = P(s, h.by); if (w) w.score++; stat(s, 'taste', backers); } else if (k === 3) stat(s, 'cork', backers);
  log(s, 'flip', { t, i, w: g.ids[i], c: k });
  setStage(s, 'reveal', now);
  g.until = now + SHOW[k === t ? 0 : k === 3 ? 3 : 2];
  g.after = k === 3 ? ['win', coop(s) ? -1 : 1 - t, 'trap'] : left(g, t) === 0 && k === t ? ['win', t, 'all'] : k < 2 && k !== t && left(g, k) === 0 ? ['win', k, 'gift'] : k === t && g.made < h.n + 1 + g.extra[t] ? ['more'] : ['turn'];
}
const stat = (s, k, ids) => ids.forEach((id) => { const m = (s.stats[k] ||= {}); m[id] = (m[id] || 0) + 1; });
function endTurn(s, now) {
  const g = s.g;
  const h = g.hist[g.hist.length - 1];
  if (h && h.t === g.turn) g.extra[g.turn] = 0;
  if (coop(s)) { g.turns--; if (g.turns <= 0) { finishCellar(s, -1, 'time', now); return; } } else g.turn = 1 - g.turn;
  toClue(s, now);
}
export function need(s, now, t = s.g.turn) { const n = guessers(s, t, now).length; return n <= 6 ? Math.floor(n / 2) + 1 : Math.ceil(n * 0.4); }
function tally(s, now) {
  const g = s.g;
  const ok = new Set(guessers(s, g.turn, now).map((p) => p.id));
  const m = new Map();
  for (const [id, v] of Object.entries(g.votes)) if (ok.has(id)) { const k = `${v.i}:${v.d ? 1 : 0}`; m.set(k, (m.get(k) || 0) + 1); }
  return [...m].map(([k, n]) => ({ i: Number(k.split(':')[0]), d: k.endsWith(':1'), n })).sort((a, b) => b.n - a.n);
}
function weigh(s, now) {
  const g = s.g;
  const r = tally(s, now);
  const top = r[0];
  const gn = guessers(s, g.turn, now).length;
  const big = gn > 6;
  const hit = top && top.n >= need(s, now) && (!r[1] || top.n - r[1].n >= (big ? 2 : 1)) ? top : null;
  if (!hit) { g.lock = null; return; }
  if (!g.lock || g.lock.i !== hit.i || g.lock.d !== hit.d) g.lock = { i: hit.i, d: hit.d, at: now + (gn === 1 ? 1500 : 1200) };
}
function settle(s, now) {
  const g = s.g;
  const { i, d } = g.lock;
  g.lock = null;
  if (i < 0) { log(s, 'stop', { t: g.turn }); endTurn(s, now); return; }
  if (d) {
    const ok = g.key[i] === g.turn;
    g.decant[g.turn] = false;
    g.peek[g.turn].push({ i, ok });
    if (!coop(s)) g.extra[1 - g.turn]++;
    g.votes = {};
    log(s, 'decant', { t: g.turn, i, w: g.ids[i] });
    g.pour = { i, n: (g.pour?.n || 0) + 1 };
    setStage(s, 'guess', now, tm(s));
    g.botAt = now + 2600;
    return;
  }
  flip(s, i, now);
}

export function act(s, pid, m, now) {
  if (s.phase !== 'play') return 'not-now';
  const p = P(s, pid);
  if (!p || p.spectator) return 'not-now';
  const g = s.g;
  if (s.stage === 'seat') {
    if (m.a === 'team' && !coop(s)) { const t = m.tm === 1 ? 1 : 0; if (t !== p.team) { p.team = t; p.wr = false; } return null; }
    if (m.a === 'write') { if (!p.wr && writers(s, p.team).filter((x) => !x.bot).length >= 2) return 'two-writers'; p.wr = !p.wr; if (p.wr) writers(s, p.team).filter((x) => x.bot).forEach((x) => { x.wr = false; }); return null; }
    if (m.a === 'begin') {
      if (pid !== s.hostId) return 'host-only';
      if (!coop(s)) { const d = () => side(s, 0).length - side(s, 1).length; while (Math.abs(d()) > 1) { const t = d() > 0 ? 0 : 1; const b = side(s, t).filter((x) => x.bot && !x.wr)[0]; if (!b) break; b.team = 1 - t; } }
      const issue = seatIssue(s);
      if (issue) { [0, 1].slice(0, coop(s) ? 1 : 2).forEach((t) => { const a = side(s, t); if (a.length > 1 && !a.some((x) => x.wr)) a.sort((x, y) => x.bot - y.bot)[0].wr = true; else if (a.length > 1 && a.every((x) => x.wr)) a[a.length - 1].wr = false; }); }
      if (seatIssue(s)) return 'seats';
      deal(s, now);
      return null;
    }
    return 'unknown';
  }
  if (m.a === 'ready') { if (s.stage !== 'end') return 'not-now'; s.ready[pid] = true; return null; }
  if (['clue', 'draft', 'unclue'].includes(m.a)) {
    if (!p.wr) return 'not-writer';
    if (!['clue', 'guess', 'reveal'].includes(s.stage)) return 'not-now';
    if (m.a === 'unclue') { g.next[p.team] = null; if (g.turn === p.team) g.autoAt = 0; return null; }
    let c = m;
    if (m.a === 'clue' && m.from && g.drafts[m.from] && P(s, m.from)?.team === p.team) c = g.drafts[m.from];
    const targets = [...new Set(Array.isArray(c.targets) ? c.targets.map(Number) : [])].filter((i) => Number.isInteger(i) && g.key[i] === p.team && !g.open[i]).slice(0, 9);
    const w = norm(c.w);
    const n = targets.length || int(c.n, 1, 9, 1);
    if (m.a === 'draft') { g.drafts[pid] = { w, n, targets }; return null; }
    const no = clueIssue(s, w, n);
    if (no) return no;
    if (g.next[p.team] && s.stage === 'clue' && g.turn === p.team && g.autoAt) g.autoAt = 0;
    g.next[p.team] = { w, n, targets, by: m.from && c !== m ? m.from : pid };
    if (s.stage === 'clue' && g.turn === p.team) openClue(s, now);
    return null;
  }
  if (m.a === 'mark') {
    if (s.stage !== 'guess') return 'not-now';
    if (p.team !== g.turn) return 'not-turn';
    if (p.wr) return 'writer-quiet';
    const i = Number(m.i);
    if (i === -1) { if (!g.made) return 'one-first'; } else if (!Number.isInteger(i) || i < 0 || i >= g.ids.length || g.open[i]) return 'bad';
    const d = !!m.d;
    if (d && (!g.decant[g.turn] || i < 0)) return 'no-decant';
    const v = g.votes[pid];
    if (v && v.i === i && v.d === d) delete g.votes[pid]; else g.votes[pid] = { i, d };
    weigh(s, now);
    return null;
  }
  return 'unknown';
}

const labels = (th) => [th.en, ...th.zh];
export function themesFor(clue) {
  const w = stem(clue.w || '');
  if (!w) return [];
  const out = [];
  THEMES.forEach((th, k) => { if (labels(th).some((l) => stem(l) === w || (/\p{Script=Han}/u.test(w) && l.includes(w)))) out.push([k, 1]); });
  if (out.length) return out;
  WORDS.forEach((x) => { if (stem(x.en) === w || x.zh === clue.w) x.th.forEach((k) => out.push([k, 0.6])); });
  return out;
}
export function botClue(s, t) {
  const g = s.g;
  const lang = s.settings.lang;
  let best = null;
  THEMES.forEach((th, k) => {
    if (th.quiet) return;
    const on = th.words.map((w) => g.ids.indexOf(w)).filter((i) => i >= 0 && !g.open[i]);
    if (on.some((i) => g.key[i] === 3)) return;
    const mine = on.filter((i) => g.key[i] === t);
    if (!mine.length) return;
    const bad = on.filter((i) => g.key[i] === 1 - t).length;
    const meh = on.length - mine.length - bad;
    const names = lang === 'zh' || (lang === 'both' && k % 2) ? th.zh : [th.en];
    const w = names.find((x) => !clueIssue(s, x, 1) && !g.hist.some((h) => h.w === x));
    if (!w) return;
    const v = mine.length * 3 - bad * 4 - meh * 1.4 + Math.random();
    if (!best || v > best.v) best = { v, w, n: Math.min(4, mine.length), targets: mine.slice(0, 4), theme: k };
  });
  if (best) return best;
  const i = shuffle(g.key.map((_, x) => x).filter((x) => g.key[x] === t && !g.open[x]))[0];
  if (i == null) return null;
  const th = WORDS[g.ids[i]].th.map((k) => THEMES[k]);
  const w = th.flatMap((x) => (lang === 'zh' ? x.zh : [x.en])).find((x) => !clueIssue(s, x, 1)) || (lang === 'zh' ? '缘分' : 'instinct');
  return { w, n: 1, targets: [i], theme: null };
}
function botGuess(s) {
  const g = s.g;
  const h = g.hist[g.hist.length - 1];
  const ths = h.theme != null ? [[h.theme, 1]] : themesFor(h);
  const known = new Map(g.peek[g.turn].map((x) => [x.i, x.ok]));
  const val = g.ids.map((w, i) => (g.open[i] || known.get(i) === false ? -1 : (known.get(i) ? 2 : 0) + ths.reduce((a, [k, v]) => a + (THEMES[k].words.includes(w) ? v : 0), 0)));
  const top = val.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || Math.random() - 0.5)[0];
  if (top[0] > 0 && g.made < h.n) return top[1];
  if (g.made) return -1;
  return top[1];
}

export function tick(s, now) {
  if (s.phase !== 'play' || !s.g) return false;
  const g = s.g;
  let hit = false;
  if (['clue', 'guess', 'reveal'].includes(s.stage)) for (const t of coop(s) ? [0] : [0, 1]) {
    staff(s, t, now);
    const ws = writers(s, t);
    if (!g.next[t] && ws.length && ws.every((p) => p.bot || !near(p, now)) && now >= g.botAt && left(g, t) && (g.turn === t || s.stage === 'guess')) { const c = botClue(s, t); g.next[t] = { ...c, by: ws[0].id }; hit = true; if (s.stage === 'clue' && g.turn === t) { openClue(s, now); return true; } }
  }
  if (s.stage === 'clue') {
    if (g.autoAt && now >= g.autoAt && g.next[g.turn]) { openClue(s, now); return true; }
    if (s.deadline && now >= s.deadline) {
      const d = writers(s, g.turn).map((p) => [p.id, g.drafts[p.id]]).find(([, x]) => x && !clueIssue(s, x.w, x.n));
      if (d) { g.next[g.turn] = { ...d[1], by: d[0] }; openClue(s, now); } else { log(s, 'late', { t: g.turn }); endTurn(s, now); }
      return true;
    }
  } else if (s.stage === 'guess') {
    const gs = guessers(s, g.turn, now);
    if (!gs.length) { staffless(s, now); return true; }
    if (!g.lock) { weigh(s, now); if (g.lock) return true; }
    if (g.lock && now >= g.lock.at) { settle(s, now); return true; }
    if (now >= g.botAt && gs.some(here)) {
      const bots = side(s, g.turn).filter((p) => p.bot && !p.wr && !g.votes[p.id]);
      if (bots.length) { const i = botGuess(s); const lead = gs.some((p) => !p.bot); if (!lead || i >= 0) { bots.slice(0, lead ? 1 : bots.length).forEach((p) => { g.votes[p.id] = { i, d: false }; }); if (!lead) weigh(s, now); hit = true; } }
      g.botAt = now + 60000;
    }
    if (s.deadline && now >= s.deadline) {
      const top = tally(s, now);
      if (top[0]) { g.lock = { ...top[0], at: now }; settle(s, now); } else { log(s, 'late', { t: g.turn }); endTurn(s, now); }
      return true;
    }
  } else if (s.stage === 'reveal' && now >= g.until) {
    const [a, win, how] = g.after;
    if (a === 'win') finishCellar(s, win, how, now);
    else if (a === 'turn') endTurn(s, now);
    else { setStage(s, 'guess', now, tm(s)); g.botAt = now + 1500 + Math.random() * 900; }
    return true;
  } else if (s.stage === 'end') {
    const people = s.players.filter((p) => !p.bot && near(p, now));
    if (now >= s.deadline && s.deadline ? true : now - s.stageAt > 1500 && people.every((p) => s.ready[p.id])) { after(s, now); return true; }
  }
  return hit;
}
function staffless(s, now) {
  const t = s.g.turn;
  const w = writers(s, t).filter(here);
  if (w.length > 1) { w[1].wr = false; return; }
  if (active(s).length < 2) finish(s, now); else endTurn(s, now);
}
function after(s, now) {
  if (coop(s) ? s.cellar >= s.settings.games : Math.max(...s.wins) >= s.settings.games) { finish(s, now); return; }
  for (const t of [0, 1]) {
    const w = writers(s, t);
    if (!w.length) continue;
    const pool = side(s, t).filter((p) => !p.wr && here(p) && (!p.bot || side(s, t).filter((x) => !x.bot).length < 2));
    if (!pool.length) continue;
    w.forEach((p) => { p.wr = false; p.wrote = (p.wrote || 0) + 1; });
    pool.sort((a, b) => (a.wrote || 0) - (b.wrote || 0) || Math.random() - 0.5)[0].wr = true;
  }
  deal(s, now);
}
function finish(s, now) {
  s.phase = 'over';
  setStage(s, 'over', now);
  const w = coop(s) ? (s.wins[0] ? 0 : null) : s.wins[0] === s.wins[1] ? null : s.wins[0] > s.wins[1] ? 0 : 1;
  seated(s).forEach((p) => { if (p.team === w) p.wins++; });
  const best = (k) => { const x = Object.entries(s.stats[k] || {}).filter(([id]) => P(s, id)).sort((a, b) => b[1] - a[1])[0]; return x ? { id: x[0], n: x[1] } : null; };
  const pour = (s.g?.hist || []).map((h) => ({ id: h.by, w: h.w, n: h.picks.filter((x) => x.k === h.t).length })).filter((x) => P(s, x.id) && x.n > 1).sort((a, b) => b.n - a.n)[0] || null;
  s.result = { win: w, wins: s.wins, coop: coop(s), cellars: s.cellar, awards: { taste: best('taste'), pour, cork: best('cork') } };
}
export function hurry(s, now) { if (s.phase !== 'play' || s.stage === 'seat' || s.stage === 'reveal') return 'not-now'; return hurryUp(s, now); }

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  v.players = v.players.map((p) => { const q = P(s, p.id); return { ...p, team: q.team, wr: !!q.wr }; });
  if (s.phase === 'over') return { ...v, result: s.result };
  v.wins = s.wins;
  v.cellar = s.cellar;
  const g = s.g;
  if (s.stage === 'seat' || !g) return { ...v, issue: seatIssue(s) };
  const all = s.stage === 'end';
  v.ids = g.ids;
  v.open = g.key.map((k, i) => (g.open[i] ? k : null));
  if (all) v.key = g.key;
  v.turn = g.turn;
  v.turns = g.turns;
  v.rem = [left(g, 0), left(g, 1)];
  v.hist = g.hist.map((h) => ({ t: h.t, w: h.w, n: h.n, by: h.by, picks: h.picks, targets: all ? h.targets : undefined }));
  v.ready = g.next.map(Boolean);
  v.auto = s.stage === 'clue' && !!g.autoAt;
  v.votes = g.votes;
  v.lock = g.lock && { i: g.lock.i, d: g.lock.d, ms: Math.max(0, g.lock.at - now) };
  v.need = need(s, now);
  v.made = g.made;
  v.extra = g.extra;
  v.decant = g.decant;
  v.last = g.last;
  v.pour = g.pour || null;
  v.win = g.win;
  v.how = g.how;
  v.ok = s.stage === 'end' ? Object.keys(s.ready) : [];
  v.wait = s.stage === 'clue' ? writers(s, g.turn).map((p) => p.id) : s.stage === 'guess' ? guessers(s, g.turn).filter((p) => !g.votes[p.id]).map((p) => p.id) : [];
  return v;
}
export function privateView(s, pid) {
  const p = P(s, pid);
  const g = s.g;
  if (!p || p.spectator || !g || s.phase !== 'play' || s.stage === 'seat') return {};
  if (!p.wr) return { peek: g.peek[p.team] };
  const mate = writers(s, p.team).find((x) => x.id !== pid);
  return { key: g.key, next: g.next[p.team] && { w: g.next[p.team].w, n: g.next[p.team].n, targets: g.next[p.team].targets, by: g.next[p.team].by }, mate: mate && g.drafts[mate.id]?.w ? { id: mate.id, ...g.drafts[mate.id] } : null, peek: g.peek[p.team] };
}
