import { newState, P, addPlayer as add, removePlayer as drop, setConnected as conn, seated, active, here, log, shuffle, setStage, hurryUp, publicBase, oneOf, MAX } from '../../shared/kit-state.js';
import { open, close, lobby, planBots, botsDue, show, showDone, best, pickOf, rnd } from '../../shared/round.js';
import { CASES, ITEMS, LINES, CLOSERS } from './cases.js';

export { P, CASES, ITEMS, LINES, CLOSERS };
export const MAX_PLAYERS = MAX;
export const ROUNDS = [2, 3, 5, 8];
export const TIMERS = [0, 30, 60];
export const TEXT = 90;
export const NOISE = ['laugh', 'gasp', 'boo'];
export const PAY = { win: 3, close: 1, tie: 2, juror: 1 };
export const DROP = 2600;

export const newGame = (hostId) => newState(hostId, { rounds: 3, timer: 0 }, { seen: [], items: [], law: [], served: {} });
export function sanitizeSettings(st, p) {
  if ('rounds' in p) st.rounds = oneOf(p.rounds, ROUNDS, st.rounds);
  if ('timer' in p) st.timer = oneOf(p.timer, TIMERS, st.timer);
}
export const minPlayers = () => 3;
export const cantStart = (st, n) => (n < 3 ? { n: 3 - n } : null);
export const addPlayer = (s, p) => add(s, p);
export const setConnected = conn;
export function removePlayer(s, id, now = Date.now()) {
  drop(s, id);
  if (s.phase !== 'play') return;
  if (seated(s).length < 3) { finish(s, now); return; }
  delete s.votes[id];
  if (s.law.includes(id) && s.stage !== 'reveal') gone(s, id, now); else check(s, now);
}

function draw(s, key, all, n) {
  let left = all.map((_, i) => i).filter((i) => !s[key].includes(i));
  if (left.length < n) { s[key] = []; left = all.map((_, i) => i); }
  const out = shuffle(left).slice(0, n);
  s[key].push(...out);
  return out;
}
function chooseLaw(s, not = []) {
  const all = active(s).filter((p) => !not.includes(p.id));
  const rank = (p) => (s.served[p.id] || 0) + (s.shy[p.id] ? 100 : 0) + (p.bot ? 0.5 : 0);
  return shuffle(all).sort((a, b) => rank(a) - rank(b))[0]?.id || null;
}
export const jurors = (s) => active(s).filter((p) => !s.law.includes(p.id)).map((p) => p.id);
export function startGame(s, now = Date.now()) {
  if (s.phase === 'play') return 'not-now';
  const no = cantStart(s.settings, active(s).length);
  if (no) return { need: no.n };
  open(s);
  Object.assign(s, { no: 0, served: {}, shy: {}, stats: {}, book: [], law: [], votes: {} });
  log(s, 'start');
  nextCase(s, now);
  return null;
}
export function backToLobby(s) { lobby(s); s.law = []; }

function nextCase(s, now) {
  if (s.no >= s.settings.rounds || active(s).length < 3) { finish(s, now); return; }
  s.no++;
  const a = chooseLaw(s);
  const b = chooseLaw(s, [a]);
  s.law = Math.random() < 0.5 ? [a, b] : [b, a];
  s.case = draw(s, 'seen', CASES, 1)[0];
  s.hands = [draw(s, 'items', ITEMS, 3), draw(s, 'items', ITEMS, 3)];
  Object.assign(s, { table: [[], []], said: null, sayN: 0, noise: { laugh: 0, gasp: 0, boo: 0 }, noiseAt: {}, objected: [], votes: {}, twist: [], pick: null, out: null, side: 0 });
  setStage(s, 'case', now);
  s.botAt = {};
  if (P(s, s.law[0]).bot) s.botAt[s.law[0]] = now + 5000;
}
function speak(s, now, side, final) {
  s.side = side;
  s.running = false;
  s.said = null;
  setStage(s, final ? 'final' : 'speech', now);
  if (P(s, s.law[side])?.bot) go(s, now);
}
function go(s, now) {
  s.running = true;
  const secs = s.settings.timer;
  s.dur = secs ? (s.stage === 'final' ? 20 : secs) * 1000 : 0;
  s.deadline = s.dur ? now + s.dur : 0;
  s.botAt = { [s.law[s.side]]: now + 1500 };
}
function after(s, now) {
  if (s.stage === 'speech' && s.side === 0) speak(s, now, 1, false);
  else if (s.stage === 'speech') {
    s.twist = draw(s, 'items', ITEMS, 3);
    s.votes = {};
    setStage(s, 'twist', now);
    planBots(s, now, jurors(s), 1200, 4500);
    check(s, now);
  } else if (s.side === 0) speak(s, now, 1, true);
  else {
    s.votes = {};
    setStage(s, 'vote', now);
    planBots(s, now, jurors(s), 1500, 5500);
    check(s, now);
  }
}
export const waiting = (s) => {
  if (s.phase !== 'play') return [];
  if (s.stage === 'case') return here(P(s, s.law[0])) ? [s.law[0]] : [];
  if (s.stage === 'speech' || s.stage === 'final') return here(P(s, s.law[s.side])) ? [s.law[s.side]] : [];
  if (s.stage === 'twist' || s.stage === 'vote') return jurors(s).filter((id) => s.votes[id] == null);
  return [];
};
function check(s, now) {
  if (s.phase !== 'play' || !['twist', 'vote'].includes(s.stage) || waiting(s).length) return;
  count(s, now);
}
function count(s, now) {
  const tally = [0, 0, 0];
  for (const v of Object.values(s.votes)) tally[v]++;
  if (s.stage === 'twist') {
    const top = Math.max(...tally);
    s.pick = s.twist[pickOf([0, 1, 2].filter((i) => tally[i] === top))];
    speak(s, now, 0, true);
    return;
  }
  const [a, b] = tally;
  const win = a === b ? -1 : a > b ? 0 : 1;
  const gain = {};
  const give = (id, n) => { if (id && P(s, id)) { gain[id] = (gain[id] || 0) + n; P(s, id).score += n; } };
  if (win < 0) s.law.forEach((id) => give(id, PAY.tie));
  else {
    give(s.law[win], PAY.win);
    stat(s, s.law[win]).wins++;
    if (tally[1 - win] * 3 >= a + b) give(s.law[1 - win], PAY.close);
    for (const [id, v] of Object.entries(s.votes)) if (v === win) { give(id, PAY.juror); stat(s, id).right++; }
  }
  s.law.forEach((id) => { if (id) { s.served[id] = (s.served[id] || 0) + 1; stat(s, id).cases++; } });
  s.out = { win, tally: [a, b], votes: { ...s.votes }, gain };
  s.book.push({ c: s.case, win, law: s.law.slice(), tally: [a, b] });
  log(s, 'verdict', { q: s.no, win, who: win < 0 ? null : s.law[win] });
  show(s, 'reveal', now, DROP + 1500, DROP + 18000);
}
const stat = (s, id) => (s.stats[id] ||= { wins: 0, right: 0, laugh: 0, objects: 0, cases: 0 });
function gone(s, id, now) {
  const k = s.law.indexOf(id);
  if (k < 0) return;
  const sub = chooseLaw(s, s.law);
  if (s.stage === 'case' && sub) { swap(s, k, sub, now); return; }
  if ((s.stage === 'speech' || s.stage === 'final') && s.side === k) after(s, now);
  else check(s, now);
}
function swap(s, k, sub, now) {
  s.law[k] = sub;
  setStage(s, 'case', now);
  s.botAt = {};
  if (P(s, s.law[0])?.bot) s.botAt[s.law[0]] = now + 4000;
}

function finish(s, now) {
  const st = s.stats || {};
  close(s, now, {
    stats: Object.fromEntries(Object.entries(st).filter(([id]) => P(s, id))), book: s.book || [],
    awards: { silver: best(s, st, (x) => x.wins), nose: best(s, st, (x) => x.right, 2), clown: best(s, st, (x) => x.laugh, 2), loud: best(s, st, (x) => x.objects) },
  });
}
const clean = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TEXT);
const utter = (s, side, v) => { s.sayN++; s.said = { side, i: s.sayN, ...v }; };
function lay(s, side, i) {
  s.hands[side] = s.hands[side].filter((x) => x !== i);
  s.table[side].push(i);
}

export function act(s, pid, m, now = Date.now()) {
  if (s.phase !== 'play' || !P(s, pid)) return 'not-now';
  const k = s.law.indexOf(pid);
  const mine = (s.stage === 'speech' || s.stage === 'final') && s.side === k;
  if (m.a === 'begin') {
    if (s.stage !== 'case' || k !== 0) return 'not-now';
    speak(s, now, 0, false);
    go(s, now);
    return null;
  }
  if (m.a === 'skip') {
    if (s.stage !== 'case' || k < 0) return 'not-now';
    const sub = chooseLaw(s, s.law);
    if (!sub || (s.shy[sub] && !P(s, sub).bot)) return 'nobody';
    s.shy[pid] = 1;
    swap(s, k, sub, now);
    return null;
  }
  if (m.a === 'go') { if (!mine || s.running) return 'not-now'; go(s, now); return null; }
  if (m.a === 'show') {
    if (!mine || !s.running) return 'not-now';
    if (s.stage === 'final') { if (s.table[k].includes(s.pick)) return 'not-now'; s.table[k].push(s.pick); return null; }
    if (!s.hands[k].includes(m.i)) return 'not-now';
    lay(s, k, m.i);
    return null;
  }
  if (m.a === 'say') {
    if (!mine) return 'not-now';
    const x = clean(m.x);
    if (!x) return 'empty';
    if (!s.running) go(s, now);
    utter(s, k, { x });
    return null;
  }
  if (m.a === 'rest') { if (!mine || !s.running) return 'not-now'; after(s, now); return null; }
  if (m.a === 'object') {
    if (k < 0 || s.side === k || s.stage !== 'speech' || !s.running || s.objected.includes(k)) return 'not-now';
    s.objected.push(k);
    stat(s, pid).objects++;
    log(s, 'object', { who: pid });
    return null;
  }
  if (m.a === 'noise') {
    if (k >= 0 || !['speech', 'final'].includes(s.stage) || !NOISE.includes(m.k)) return 'not-now';
    if (now - (s.noiseAt[pid] || 0) < 600) return 'slow';
    s.noiseAt[pid] = now;
    s.noise[m.k]++;
    if (m.k === 'laugh' && s.law[s.side]) stat(s, s.law[s.side]).laugh++;
    return null;
  }
  if (m.a === 'vote') {
    if (!['twist', 'vote'].includes(s.stage) || k >= 0) return 'not-now';
    if (![0, 1, 2].slice(0, s.stage === 'twist' ? 3 : 2).includes(m.v)) return 'bad';
    s.votes[pid] = m.v;
    check(s, now);
    return null;
  }
  if (m.a === 'ready') { if (s.stage !== 'reveal') return 'not-now'; s.ready[pid] = true; return null; }
  return 'not-now';
}

function botLawyer(s, now) {
  const k = s.side;
  const id = s.law[k];
  if (s.stage === 'final') {
    if (!s.table[k].includes(s.pick)) { s.table[k].push(s.pick); s.botAt[id] = now + 1800; return; }
    if (s.said?.side !== k) { utter(s, k, { c: Math.floor(Math.random() * CLOSERS.length) }); s.botAt[id] = now + 3600; return; }
    after(s, now);
    return;
  }
  if (!s.hands[k].length) { after(s, now); return; }
  lay(s, k, s.hands[k][0]);
  utter(s, k, { l: Math.floor(Math.random() * LINES.length) });
  s.botAt[id] = now + rnd(3600, 4400);
}
export function tick(s, now) {
  if (s.phase !== 'play') return false;
  if (s.stage === 'reveal') { if (showDone(s, now)) { nextCase(s, now); return true; } return false; }
  if (s.stage === 'case') {
    const off = s.law.find((id) => { const p = P(s, id); return !p || (!p.bot && !p.on && now - p.offAt > 15000); });
    if (off !== undefined) { const sub = chooseLaw(s, s.law); if (sub) { swap(s, s.law.indexOf(off), sub, now); return true; } }
    const a = P(s, s.law[0]);
    if ((a?.bot && now >= (s.botAt[a.id] || 0)) || (s.deadline && now >= s.deadline) || (!here(a) && now - s.stageAt > 25000)) { speak(s, now, 0, false); return true; }
    return false;
  }
  if (s.stage === 'speech' || s.stage === 'final') {
    const p = P(s, s.law[s.side]);
    if (!p || (!p.bot && !p.on && now - p.offAt > 15000) || (s.deadline && now >= s.deadline)) { after(s, now); return true; }
    if (p.bot && now >= (s.botAt[p.id] || 0)) { botLawyer(s, now); return true; }
    if (Math.random() < 0.012 && jurors(s).some((id) => P(s, id).bot)) { act(s, pickOf(jurors(s).filter((id) => P(s, id).bot)), { a: 'noise', k: pickOf(['laugh', 'laugh', 'gasp', 'boo']) }, now); return true; }
    return false;
  }
  let hit = false;
  for (const id of botsDue(s, now, waiting(s))) { act(s, id, { a: 'vote', v: Math.floor(Math.random() * (s.stage === 'twist' ? 3 : 2)) }, now); hit = true; if (!['twist', 'vote'].includes(s.stage)) return true; }
  if (s.deadline && now >= s.deadline) { count(s, now); return true; }
  if (!waiting(s).length) { count(s, now); return true; }
  return hit;
}
export const hurry = (s, now) => { if (s.stage === 'reveal') return null; return hurryUp(s, now); };

export function publicView(s, now = Date.now()) {
  const v = publicBase(s, now);
  if (s.phase === 'lobby') return v;
  if (s.phase === 'over') return { ...v, result: s.result };
  Object.assign(v, { no: s.no, total: s.settings.rounds, case: s.case, law: s.law, side: s.side, running: !!s.running, table: s.table, left3: s.hands.map((h) => h.length), said: s.said, noise: s.noise, objected: s.objected, wait: waiting(s) });
  if (s.stage === 'twist') v.twist = s.twist;
  if (s.pick != null) v.pick = s.pick;
  if (s.stage === 'twist' || s.stage === 'vote') { v.done = Object.keys(s.votes); v.of = jurors(s).length; }
  if (s.stage === 'reveal') Object.assign(v, { out: s.out, late: now - s.stageAt, ready: Object.keys(s.ready) });
  return v;
}
export function privateView(s, pid) {
  if (s.phase !== 'play') return {};
  const k = s.law.indexOf(pid);
  if (k >= 0) return { hand: s.hands[k] };
  return ['twist', 'vote'].includes(s.stage) ? { vote: s.votes[pid] } : {};
}
