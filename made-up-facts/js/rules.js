import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, best, pickOf } from '../../shared/round.js';
import { FACTS, TOPICS } from './bank/index.js';

export { P, FACTS, TOPICS };
export const MAX_PLAYERS = MAX;
export const ROUNDS = [3, 5, 8];
export const TIMERS = [0, 45, 90];
export const LANGS = ['zh', 'en'];
export const LIE = 44;
export const PAY = { truth: 2, fool: 1 };
export const REVEAL = { lead: 1400, each: 1250 };
const GROUP = 8;

const lang = () => (globalThis.document?.documentElement.lang || 'en').startsWith('zh') ? 'zh' : 'en';
export const newGame = (hostId) => newState(hostId, { rounds: 5, timer: 0, lang: lang(), topic: 'all' }, { seen: [] });
export function sanitizeSettings(st, p) {
  if ('rounds' in p) st.rounds = oneOf(p.rounds, ROUNDS, st.rounds);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
  if ('lang' in p) st.lang = oneOf(p.lang, LANGS, st.lang);
  if ('topic' in p) st.topic = oneOf(p.topic, ['all', ...Object.keys(TOPICS)], st.topic);
}
export const minPlayers = () => 3;
export const cantStart = (st, n) => (n < 3 ? { n: 3 - n } : null);
export function addPlayer(s, p) {
  const known = !!P(s, p.id);
  const q = add(s, p);
  if (!known && s.phase === 'play' && !q.spectator) {
    q.score = Math.min(...seated(s).filter((x) => x !== q).map((x) => x.score), 0);
    if (s.stage === 'write') seatIn(s, q.id);
  }
  return q;
}
export const setConnected = conn;
export function removePlayer(s, id, now) {
  drop(s, id);
  if (s.phase !== 'play') return;
  if (seated(s).length < 2) { finish(s, now); return; }
  for (const g of s.groups) g.ids = g.ids.filter((x) => x !== id);
  if (s.stage === 'write') delete s.lies[id];
  if (s.stage === 'pick') delete s.picks[id];
  check(s, now);
}

export const plain = (v) => String(v || '').normalize('NFKC').toLowerCase().replace(/^(a|an|the|his|her|their|its)\s+/, '').replace(/[\s\p{P}\p{S}]+/gu, '');
const clean = (v) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, LIE).replace(/[.。]+$/, '');
export function near(a, b) {
  a = plain(a); b = plain(b);
  if (!a || !b) return false;
  if (a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)) && Math.abs(a.length - b.length) <= 3)) return true;
  if (/[\u4e00-\u9fff]/.test(a) || Math.abs(a.length - b.length) > 1 || a.length < 6) return false;
  let i = 0;
  while (a[i] === b[i] && i < a.length) i++;
  const x = a.slice(i); const y = b.slice(i);
  return x.slice(1) === y || y.slice(1) === x || x.slice(1) === y.slice(1);
}

const factOf = (s) => FACTS.find((f) => f.id === s.fact);
function nextFact(s) {
  const st = s.settings;
  const list = FACTS.filter((f) => st.topic === 'all' || TOPICS[st.topic].includes(f.t));
  let free = list.filter((f) => !s.seen.includes(f.id));
  if (!free.length) { const ids = list.map((f) => f.id); s.seen = s.seen.filter((x) => !ids.includes(x) || s.used.includes(x)); free = list.filter((f) => !s.seen.includes(f.id)); if (!free.length) free = list.filter((f) => f.id !== s.fact); }
  const other = free.filter((f) => f.t !== s.lastTopic);
  const f = pickOf(other.length ? other : free);
  s.lastTopic = f.t;
  s.used.push(f.id);
  s.seen.push(f.id);
  return f.id;
}

export function startGame(s, now) {
  if (cantStart(s.settings, active(s).length)) return 'need-more';
  open(s);
  s.no = 0;
  s.used = [];
  s.stats = {};
  s.best = null;
  log(s, 'start');
  nextRound(s, now);
  return null;
}
export const backToLobby = lobby;

function nextRound(s, now) {
  if (s.stage === 'reveal') tally(s);
  if (s.no >= s.settings.rounds) { finish(s, now); return; }
  s.no++;
  s.fact = nextFact(s);
  s.lies = {};
  s.picks = {};
  s.likes = {};
  s.out = null;
  const ids = shuffle(active(s).map((p) => p.id));
  const n = Math.max(1, Math.ceil(ids.length / GROUP));
  s.groups = Array.from({ length: n }, (_, k) => ({ id: k, ids: ids.filter((_, i) => i % n === k), opts: [] }));
  setStage(s, 'write', now, s.settings.timer * 1000);
  planBots(s, now, ids, 2500, 9000);
}
function seatIn(s, id) {
  if (s.groups.some((g) => g.ids.includes(id))) return;
  s.groups.slice().sort((a, b) => a.ids.length - b.ids.length)[0].ids.push(id);
  if (P(s, id)?.bot) s.botAt[id] = 0;
}
export const groupOf = (s, id) => s.groups.find((g) => g.ids.includes(id));
const playing = (s, id) => here(P(s, id)) && !!groupOf(s, id);
export const waiting = (s) => {
  if (s.phase !== 'play') return [];
  if (s.stage === 'write') return active(s).filter((p) => playing(s, p.id) && !s.lies[p.id]).map((p) => p.id);
  if (s.stage === 'pick') return active(s).filter((p) => playing(s, p.id) && s.picks[p.id] == null).map((p) => p.id);
  return [];
};
function check(s, now) {
  if (s.phase !== 'play' || !['write', 'pick'].includes(s.stage)) return;
  if (waiting(s).length) return;
  if (s.stage === 'write') deal(s, now); else reveal(s, now);
}

function deal(s, now) {
  const f = factOf(s);
  const L = s.settings.lang;
  for (const g of s.groups) {
    const opts = [];
    for (const id of g.ids) {
      if (!s.lies[id]) continue;
      const same = opts.find((o) => plain(o.x) === plain(s.lies[id]));
      if (same) same.by.push(id); else opts.push({ x: s.lies[id], by: [id] });
    }
    const spare = shuffle(f[L].d.slice()).filter((d) => !opts.some((o) => near(o.x, d)));
    while (opts.length < 4 && spare.length) opts.push({ x: spare.pop(), by: [] });
    opts.push({ x: f[L].a, by: [], real: 1 });
    g.opts = shuffle(opts).map((o, i) => ({ ...o, i }));
  }
  setStage(s, 'pick', now, s.settings.timer ? 45000 : 0);
  planBots(s, now, active(s).map((p) => p.id), 1800, 6500);
}

const stat = (s, id) => (s.stats[id] ||= { found: 0, fooled: 0, fell: 0, likes: 0 });
function reveal(s, now) {
  const gain = {};
  for (const g of s.groups) {
    for (const o of g.opts) {
      o.who = g.ids.filter((id) => s.picks[id] === o.i);
      if (o.real) { for (const id of o.who) { gain[id] = (gain[id] || 0) + PAY.truth; stat(s, id).found++; } continue; }
      for (const id of o.who) stat(s, id).fell++;
      for (const a of o.by) {
        const got = o.who.filter((id) => id !== a).length * PAY.fool;
        if (got) gain[a] = (gain[a] || 0) + got;
        stat(s, a).fooled += got;
      }
    }
    const lies = g.opts.filter((o) => !o.real).sort((a, b) => a.who.length - b.who.length || b.by.length - a.by.length);
    g.order = [...lies.map((o) => o.i), g.opts.find((o) => o.real).i];
  }
  for (const [id, n] of Object.entries(gain)) if (P(s, id)) P(s, id).score += n;
  s.out = { gain };
  const f = factOf(s);
  log(s, 'truth', { q: s.no, found: Object.keys(s.picks).filter((id) => { const g = groupOf(s, id); return g?.opts[s.picks[id]]?.real; }).length, a: f[s.settings.lang].a });
  const most = Math.max(...s.groups.map((g) => g.opts.length));
  show(s, 'reveal', now, REVEAL.lead + most * REVEAL.each, REVEAL.lead + most * REVEAL.each + 16000);
  s.botAt = {};
  for (const p of active(s)) if (p.bot && Math.random() < 0.5) s.botAt[p.id] = s.showMin + Math.random() * 3000;
}
const likesOf = (s, g, o) => g.ids.filter((id) => s.likes[id] === o.i).length;
function tally(s) {
  for (const g of s.groups) for (const o of g.opts) {
    if (o.real || !o.by.length) continue;
    const likes = likesOf(s, g, o);
    for (const a of o.by) if (P(s, a)) stat(s, a).likes += likes;
    const heat = o.who.length * 2 + likes;
    if (heat && (!s.best || heat > s.best.heat)) s.best = { heat, x: o.x, by: o.by, q: o.who.length, fact: s.fact };
  }
}

function finish(s, now) {
  const st = s.stats || {};
  close(s, now, {
    awards: { nose: best(s, st, (x) => x.found, 2), liar: best(s, st, (x) => x.fooled, 2), gullible: best(s, st, (x) => x.fell, 2), clown: best(s, st, (x) => x.likes, 2) },
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))), best: s.best,
  });
}

export function act(s, pid, m, now) {
  if (!P(s, pid)) return 'not-now';
  const g = groupOf(s, pid);
  if (m.a === 'lie') {
    if (s.stage !== 'write' || !g) return 'not-now';
    const x = clean(m.x);
    if (!plain(x)) return 'empty';
    const f = factOf(s);
    if (near(x, f.en.a) || near(x, f.zh.a)) return 'true';
    s.lies[pid] = x;
    check(s, now);
    return null;
  }
  if (m.a === 'undo') {
    if (s.stage !== 'write' || !s.lies[pid]) return 'not-now';
    delete s.lies[pid];
    return null;
  }
  if (m.a === 'pick') {
    if (s.stage !== 'pick' || !g) return 'not-now';
    const o = g.opts[m.i];
    if (!o) return 'bad';
    if (o.by.includes(pid)) return 'own';
    s.picks[pid] = o.i;
    check(s, now);
    return null;
  }
  if (m.a === 'like') {
    if (s.stage !== 'reveal' || !g) return 'not-now';
    const o = g.opts[m.i];
    if (!o || o.real || o.by.includes(pid)) return 'own';
    if (s.likes[pid] === o.i) delete s.likes[pid]; else s.likes[pid] = o.i;
    return null;
  }
  if (m.a === 'ready') { if (s.stage !== 'reveal') return 'not-now'; s.ready[pid] = true; return null; }
  return 'unknown';
}

function botGo(s, id, now) {
  const g = groupOf(s, id);
  const f = factOf(s);
  if (s.stage === 'write') {
    const L = s.settings.lang;
    const taken = Object.values(s.lies);
    const free = f[L].d.filter((x) => !taken.some((y) => near(x, y)));
    return act(s, id, { a: 'lie', x: pickOf(free.length ? free : f[L].d) }, now);
  }
  const can = g.opts.filter((o) => !o.by.includes(id));
  const real = can.find((o) => o.real);
  return act(s, id, { a: 'pick', i: Math.random() < 0.34 ? real.i : pickOf(can).i }, now);
}

export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'reveal') {
    const fans = Object.keys(s.botAt).filter((id) => now >= s.botAt[id]);
    for (const id of fans) {
      delete s.botAt[id];
      const fun = groupOf(s, id)?.opts.filter((o) => !o.real && o.by.length && !o.by.includes(id)) || [];
      if (fun.length) act(s, id, { a: 'like', i: pickOf(fun).i }, now);
    }
    const folk = active(s).filter((p) => !p.bot);
    const all = folk.length && folk.every((p) => s.ready[p.id]);
    if (!(now >= s.showMin && all) && now < s.deadline) return !!fans.length;
    nextRound(s, now);
    return true;
  }
  if (s.deadline && now >= s.deadline) {
    if (s.stage === 'write') deal(s, now); else reveal(s, now);
    return true;
  }
  const due = botsDue(s, now, waiting(s));
  const at = s.stage;
  for (const id of due) { if (s.stage !== at) break; botGo(s, id, now); }
  if (due.length) return true;
  if (!waiting(s).length) { check(s, now); return true; }
  return false;
}
export function hurry(s, now) {
  if (s.stage === 'reveal') { if (now < s.showMin) return 'not-now'; return hurryUp(s, now, 1500); }
  return hurryUp(s, now, s.stage === 'write' ? 20000 : 12000);
}

export function publicView(s, now) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  const L = s.settings.lang;
  const f = factOf(s);
  if (s.phase === 'over') { const b = s.result.best; const bf = b && FACTS.find((x) => x.id === b.fact); return { ...v, result: { ...s.result, best: b && { ...b, text: bf[L].q, a: bf[L].a } } }; }
  const done = s.stage === 'reveal';
  return {
    ...v, no: s.no, total: s.settings.rounds, q: f[L].q, topic: f.t, wait: waiting(s),
    tables: s.groups.map((g) => ({
      id: g.id, ids: g.ids, order: done ? g.order : undefined,
      opts: s.stage === 'write' ? [] : g.opts.map((o) => (done ? { i: o.i, x: o.x, by: o.by, real: o.real, who: o.who, likes: likesOf(s, g, o) } : { i: o.i, x: o.x })),
    })),
    done: s.stage === 'write' ? Object.keys(s.lies) : s.stage === 'pick' ? Object.keys(s.picks) : undefined,
    out: done ? { ...s.out, note: f[L].n } : undefined, ready: done ? Object.keys(s.ready) : undefined, late: done ? Math.max(0, s.showMin - now) : undefined,
  };
}
export function privateView(s, pid) {
  if (s.phase !== 'play' || !P(s, pid) || P(s, pid).spectator) return {};
  const g = groupOf(s, pid);
  return { lie: s.lies[pid], pick: s.picks[pid], like: s.likes[pid], own: s.stage === 'pick' && g ? g.opts.filter((o) => o.by.includes(pid)).map((o) => o.i) : undefined };
}
