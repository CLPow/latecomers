import { tileSet, shuffle, counts, complete, shantenStd, shantenSeven, waits, decomps, isSeven, suitOf, isHonor, sortTiles } from './hand.js';

export const RUSH = { first: 5, other: 3, ready: 1, feed: 1, maxBeats: 24, revealMs: 6000, betweenMs: 2500 };

const sh = (c34, m = 0) => (m ? shantenStd(c34, 4 - m) : Math.min(shantenStd(c34, 4), shantenSeven(c34)));
const mc = (R, p) => (R.melds[p] || []).length;

export function rushBonus(hand, melds = []) {
  const c34 = counts(hand);
  const all = [...hand, ...melds.flat()];
  const items = [];
  const suits = new Set(all.filter((c) => c < 27).map(suitOf));
  const hon = all.some(isHonor);
  if (!melds.length) items.push(['menQing', 1]);
  if (suits.size === 1 && !hon) items.push(['qingYiSe', 3]);
  else if (suits.size <= 1 && hon) items.push(['hunYiSe', 1]);
  if (!melds.length && isSeven(c34)) items.push(['sevenPairs', 2]);
  else if (melds.every((m) => m[0] === m[1]) && decomps(c34, 4 - melds.length).some((d) => d.sets.every(([k]) => k === 'p'))) items.push(['pengPeng', 2]);
  return items;
}

function deal(rng, n) {
  const tries = n >= 16 ? 1 : n >= 8 ? 2 : 6;
  const set = shuffle(tileSet('hk').filter((c) => c < 34), rng);
  let best = null;
  for (let k = 0; k < tries; k++) {
    const h = set.slice(k * 13, k * 13 + 13);
    const s = sh(counts(h));
    if (!best || s < best.s) best = { h, s };
    if (s <= 2) break;
  }
  return sortTiles(best.h);
}

export const rushGoal = (n) => Math.max(1, Math.ceil(n / 4));

export function newRush(pids, o, rng, now) {
  const R = { pids: pids.slice(), round: 0, rounds: o.rounds, beatMs: o.beatMs, pts: {}, wins: {}, hands: {}, took: {}, acted: {}, melds: {}, due: {}, river: {}, thrown: {}, beat: 0, flip: null, stage: 'between', deadline: now + 1500, wall: [], winners: [], last: null, ln: 0 };
  for (const p of pids) { R.pts[p] = 0; R.wins[p] = 0; }
  return R;
}

const stageMs = (R) => (R.stage === 'beat' ? R.beatMs : R.stage === 'reveal' ? RUSH.revealMs : RUSH.betweenMs);
export const rushCtx = (R) => `${R.round}:${R.beat}`;
export function rushResume(R, now) {
  R.deadline = now + stageMs(R);
  R.beatAt = now;
}

export function addRushPlayer(R, pid) {
  if (R.pids.includes(pid)) return;
  R.pids.push(pid);
  R.pts[pid] = 0;
  R.wins[pid] = 0;
}

function startRound(R, rng, now) {
  R.round++;
  R.beat = 0;
  R.wall = shuffle(tileSet('hk').filter((c) => c < 34), rng);
  for (const p of R.pids) { R.hands[p] = deal(rng, R.pids.length); R.melds[p] = []; }
  R.thrown = {};
  R.winners = [];
  R.goal = rushGoal(R.pids.length);
  R.last = null;
  flip(R, now);
}

function flip(R, now) {
  R.beat++;
  R.flip = R.wall.pop();
  R.took = {};
  R.acted = Object.fromEntries(R.winners.map((w) => [w.pid, 'win']));
  R.due = {};
  R.river = R.thrown;
  R.thrown = {};
  R.stage = 'beat';
  R.deadline = now + R.beatMs;
  R.beatAt = now;
}

const others = (R, pid, c) => (R.river[c] || []).filter((p) => p !== pid);
export function rushCalls(R, pid) {
  if (R.stage !== 'beat' || !R.hands[pid] || R.acted[pid] || R.took[pid] != null) return [];
  const h = counts(R.hands[pid]);
  const out = [];
  for (const k of Object.keys(R.river)) {
    const c = Number(k);
    if (!others(R, pid, c).length) continue;
    if (h[c] >= 2) out.push({ c, tiles: [c, c, c] });
    if (c < 27) for (const st of [c - 2, c - 1, c]) {
      if (st < 0 || Math.floor(st / 9) !== Math.floor(c / 9) || st % 9 > 6) continue;
      const run = [st, st + 1, st + 2];
      if (run.every((x) => x === c || h[x])) out.push({ c, tiles: run });
    }
  }
  return out;
}
export function rushCall(R, pid, c, st) {
  const o = rushCalls(R, pid).find((x) => x.c === c && x.tiles[0] === st && (x.tiles[0] !== x.tiles[1] || st === c)) || null;
  if (!o) return 'not-now';
  take(R, pid, o);
  return null;
}
function take(R, pid, o) {
  const h = R.hands[pid].slice();
  const need = o.tiles.slice();
  need.splice(need.indexOf(o.c), 1);
  for (const x of need) h.splice(h.indexOf(x), 1);
  R.hands[pid] = h;
  R.melds[pid].push(o.tiles);
  R.due[pid] = true;
  R.acted[pid] = 'take';
}
function best(R, pid, tiles) {
  const c34 = counts(tiles);
  let out = null;
  for (const c of new Set(tiles)) {
    c34[c]--;
    const s = sh(c34, mc(R, pid));
    c34[c]++;
    if (!out || s < out.s || (s === out.s && isHonor(c) && !isHonor(out.c))) out = { c, s };
  }
  return out;
}

export function rushTake(R, pid) {
  if (R.stage !== 'beat' || !R.hands[pid] || R.acted[pid]) return 'not-now';
  R.took[pid] = R.flip;
  R.acted[pid] = 'take';
  return null;
}

export function rushPass(R, pid) {
  if (R.stage !== 'beat' || !R.hands[pid] || R.due[pid] || (R.acted[pid] && R.acted[pid] !== 'take')) return 'not-now';
  delete R.took[pid];
  R.acted[pid] = 'pass';
  return null;
}

export function rushDiscard(R, pid, c) {
  if (R.stage !== 'beat' || (R.took[pid] == null && !R.due[pid])) return 'not-now';
  const h = R.due[pid] ? R.hands[pid].slice() : [...R.hands[pid], R.took[pid]];
  const i = h.indexOf(c);
  if (i < 0) return 'bad-tile';
  h.splice(i, 1);
  R.hands[pid] = sortTiles(h);
  delete R.took[pid];
  delete R.due[pid];
  (R.thrown[c] ||= []).push(pid);
  R.acted[pid] = 'swap';
  return null;
}

const fits = (R, pid, c) => complete(counts([...R.hands[pid], c]), 'hk', mc(R, pid));
export function rushWinTile(R, pid) {
  if (R.stage !== 'beat' || !R.hands[pid] || R.due[pid] || ['win', 'swap', 'pass'].includes(R.acted[pid])) return null;
  if (fits(R, pid, R.flip)) return R.flip;
  const k = Object.keys(R.river).map(Number).find((c) => others(R, pid, c).length && fits(R, pid, c));
  return k ?? null;
}
export const rushCanWin = (R, pid) => rushWinTile(R, pid) != null;

export function rushWin(R, pid, now) {
  const c = rushWinTile(R, pid);
  if (c == null) return 'no-win';
  const melds = R.melds[pid] || [];
  const from = c === R.flip ? [] : [...new Set(others(R, pid, c))];
  const hand = sortTiles([...R.hands[pid], c]);
  const rank = R.winners.length;
  const items = [[rank === 0 ? 'rushFirst' : 'rushOther', rank === 0 ? RUSH.first : RUSH.other], ...rushBonus(hand, melds)];
  const pts = items.reduce((a, x) => a + x[1], 0);
  R.winners.push({ pid, rank, items, pts, hand, melds, tile: c, from, ms: now - R.beatAt });
  for (const p of from) R.pts[p] -= RUSH.feed;
  R.pts[pid] += pts;
  R.wins[pid]++;
  R.acted[pid] = 'win';
  delete R.took[pid];
  return null;
}

export function rushTick(R, rng, now, done) {
  if (R.stage === 'beat' && R.deadline - now > 900 && R.pids.every((p) => !R.hands[p] || (R.acted[p] && R.acted[p] !== 'take'))) { R.deadline = now + 900; return true; }
  if (R.stage === 'over' || now < R.deadline) return false;
  if (R.stage === 'between') {
    if (R.round >= R.rounds) { R.stage = 'over'; done(); return true; }
    startRound(R, rng, now);
    return true;
  }
  if (R.stage === 'beat') {
    for (const p of Object.keys(R.due)) rushDiscard(R, p, best(R, p, R.hands[p]).c);
    for (const p of Object.keys(R.took)) { delete R.took[p]; R.acted[p] = 'pass'; }
    if (R.winners.length >= R.goal || R.beat >= RUSH.maxBeats || !R.wall.length) {
      const ready = [];
      if (R.winners.length < R.goal) for (const p of R.pids) if (R.hands[p] && R.acted[p] !== 'win' && waits(counts(R.hands[p]), 'hk', mc(R, p)).length) { R.pts[p] += RUSH.ready; ready.push(p); }
      R.last = { round: R.round, winners: R.winners, ready, tile: R.flip };
      R.stage = 'reveal';
      R.deadline = now + RUSH.revealMs;
      return true;
    }
    flip(R, now);
    return true;
  }
  if (R.stage === 'reveal') {
    R.stage = 'between';
    R.deadline = now + RUSH.betweenMs;
    if (R.round >= R.rounds) R.deadline = now;
    return true;
  }
  return false;
}

export function rushBot(R, pid, rng, now) {
  if (R.stage !== 'beat' || !R.hands[pid]) return false;
  const a = R.acted[pid];
  if (a && a !== 'take') return false;
  const since = now - R.beatAt;
  const pace = 700 + (pid.charCodeAt(pid.length - 1) % 7) * 260;
  if (since < pace) return false;
  if (rushCanWin(R, pid)) return !rushWin(R, pid, now);
  if (R.due[pid]) return !rushDiscard(R, pid, best(R, pid, R.hands[pid]).c);
  const h = R.hands[pid];
  const cur = sh(counts(h), mc(R, pid));
  const b = best(R, pid, [...h, R.flip]);
  if (b.s < cur && b.c !== R.flip) {
    rushTake(R, pid);
    return !rushDiscard(R, pid, b.c);
  }
  let call = null;
  for (const o of rushCalls(R, pid)) {
    const left = counts(h);
    o.tiles.forEach((x) => { left[x]--; });
    left[o.c]++;
    const s = shantenStd(left, 3 - mc(R, pid));
    if (s < cur && (!call || s < call.s)) call = { o, s };
  }
  if (call && (cur > 1 || rng() < 0.8)) { take(R, pid, call.o); return !rushDiscard(R, pid, best(R, pid, R.hands[pid]).c); }
  return !rushPass(R, pid);
}

export function rushPublic(R, now) {
  return {
    round: R.round, rounds: R.rounds, goal: R.goal, beat: R.beat, maxBeats: RUSH.maxBeats, flip: R.stage === 'beat' || R.stage === 'reveal' ? R.flip : null,
    stage: R.stage, dl: Math.max(0, R.deadline - now), dur: stageMs(R),
    pts: R.pts, wins: R.wins, acted: R.acted, winners: R.winners.map((w) => ({ pid: w.pid, rank: w.rank, pts: w.pts, items: w.items, hand: w.hand, melds: w.melds, tile: w.tile, from: w.from, ms: w.ms })),
    river: Object.entries(R.river).map(([c, ids]) => [Number(c), ids.length]), open: Object.fromEntries(R.pids.map((p) => [p, mc(R, p)]).filter((x) => x[1])),
    last: R.stage === 'reveal' || R.stage === 'between' || R.stage === 'over' ? R.last : null,
  };
}

export function rushPrivate(R, pid) {
  if (!R.hands[pid]) return null;
  return { hand: R.hands[pid].slice(), took: R.took[pid] ?? null, melds: R.melds[pid] || [], due: !!R.due[pid], calls: rushCalls(R, pid), canWin: rushCanWin(R, pid), winTile: rushWinTile(R, pid), acted: R.acted[pid] || null };
}

export function rushCount(R) {
  return R.wall.length + (R.stage === 'beat' && R.flip != null ? 1 : 0);
}
