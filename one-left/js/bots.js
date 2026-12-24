import * as R from './rules.js';

const { P, fOf, face, liveIds, nextOf, mate, edOf } = R;

function threat(s, pid) {
  const n = nextOf(s, pid);
  if (n === pid) return 0;
  const k = s.hands[n].length;
  const ally = edOf(s).teams && mate(s, pid) === n;
  if (ally) return -1;
  return k <= 1 ? 3 : k <= 2 ? 2 : k <= 4 ? 1 : 0;
}

function scoreCard(s, pid, id, o) {
  const f = o.claim ? R.fOf(s, id) && parseClaim(o.claim) : fOf(s, id);
  const th = threat(s, pid);
  const h = s.hands[pid];
  let sc = 10;
  if (f.num) sc += 4 + f.n * 0.3;
  if (f.d) sc += th * 6 - (h.length > 3 ? 3 : 0);
  if (['skip', 'rev', 'wskip', 'wskip2', 'skipall', 'fskip', 'frev'].includes(f.s)) sc += th * 4 + 2;
  if (f.wild) sc -= h.length > 2 ? 9 : 0;
  if (f.chal) sc -= 3;
  if (['discall', 'wdiscall'].includes(f.s)) sc += 3 + h.filter((x) => !fOf(s, x).wild && fOf(s, x).c === f.c).length * 3;
  if (['trade', 'wswap', 'wfswap'].includes(f.s) || (s.R.sevenO && f.num && f.n === 7)) {
    const t = o.target && s.hands[o.target];
    sc += t ? (h.length - 1 - t.length) * 2 : -5;
  }
  if (s.R.sevenO && f.num && f.n === 0) sc += 1;
  if (!f.wild && f.c) sc += h.filter((x) => !fOf(s, x).wild && fOf(s, x).c === f.c).length * 0.8;
  if (o.side === 'flex') sc += 2;
  return sc;
}

const claimMemo = new Map();
function parseClaim(k) {
  let v = claimMemo.get(k);
  if (!v) { const [c, sy] = k.split(':'); v = /^\d+$/.test(sy) ? { c, s: sy, num: true, n: Number(sy), wild: c === 'w' } : { c, s: sy, num: false, wild: c === 'w', d: sy === 'd2' ? 2 : sy === 'wd4' ? 4 : 0 }; claimMemo.set(k, v); }
  return v;
}

function liarClaim(s, pid, id, rng) {
  const real = face(s, id);
  const opts = R.legalOpts(s, pid, id);
  if (R.legal(s, pid, id, { claim: real.split(':').slice(0, 2).join(':') })) return real.split(':').slice(0, 2).join(':');
  if (rng() < 0.45) {
    const cs = R.colorsOf(s);
    const tries = [`${s.color}:${Math.floor(rng() * 10)}`, `${cs[Math.floor(rng() * 4)]}:${parseClaim(face(s, s.disc[s.disc.length - 1]) || 'r:0').n ?? 1}`];
    for (const c of tries) if (R.legal(s, pid, id, { ...opts, claim: c })) return c;
  }
  return null;
}

function comboFor(s, pid, id, o) {
  if (o.side === 'flex') return null;
  const mates = R.comboMates(s, pid, id);
  if (!mates.length) return null;
  const f = fOf(s, id);
  const h = s.hands[pid];
  const left = h.length - 1 - mates.length;
  const th = threat(s, pid);
  const worth = f.num || left <= 1 || (f.d ? th >= 1 || !!s.stack : ['skip', 'fskip', 'discall'].includes(f.s) && th >= 1);
  if (!worth) return null;
  const rest = h.filter((x) => x !== id && !mates.includes(x));
  const weight = (x) => rest.filter((y) => !fOf(s, y).wild && fOf(s, y).c === fOf(s, x).c).length;
  return [id, ...mates.sort((a, b) => weight(a) - weight(b))];
}

function bestPlay(s, pid, rng) {
  const out = [];
  for (const id of s.hands[pid]) {
    let o = {};
    if (edOf(s).liars && fOf(s, id).x === 'l') { const c = liarClaim(s, pid, id, rng); if (!c) continue; o.claim = c; }
    o = R.autoOpts(s, pid, id, o);
    if (o.claim && parseClaim(o.claim).wild && !o.color) o.color = R.colorsOf(s)[0];
    if (!R.legal(s, pid, id, o)) continue;
    const ids = comboFor(s, pid, id, o);
    if (ids) o.ids = ids;
    out.push({ id, o, sc: scoreCard(s, pid, id, o) + (ids ? (ids.length - 1) * 4 : 0) + rng() * 2 });
  }
  out.sort((a, b) => b.sc - a.sc);
  return out[0] || null;
}

function playBest(s, pid, b, now, rng) {
  const go = (o) => R.play(s, pid, { id: b.id, ...o, uno: s.hands[pid].length - (o.ids?.length || 1) === 1 && rng() < 0.85 }, now, rng);
  const err = go(b.o);
  return err && b.o.ids ? go({ ...b.o, ids: undefined }) : err;
}

function botTurn(s, pid, now, rng) {
  const h = s.hands[pid];
  if (edOf(s).dos) return botDos(s, pid, now, rng);
  if (s.ed === 'merciless' && s.opt.exp && s.coins[pid] && !s.coins[pid].used && h.length >= 18 && !s.stack) return !R.useCoin(s, pid, now, rng);
  if (s.stack) {
    const st = s.stack;
    const b = bestPlay(s, pid, rng);
    if (b && !playBest(s, pid, b, now, rng)) return true;
    if (st.chal && st.n === 1 && rng() < 0.3) { R.challenge(s, pid, now, rng); return true; }
    R.draw(s, pid, now, rng);
    return true;
  }
  const b = bestPlay(s, pid, rng);
  if (b && !playBest(s, pid, b, now, rng)) return true;
  if (s.drawn != null || s.plays) { R.pass(s, pid, now, rng); return true; }
  R.draw(s, pid, now, rng);
  return true;
}

function botDos(s, pid, now, rng) {
  const h = s.hands[pid];
  const plays = s.row ? dosRowPlays(s, pid) : dosPilePlays(s, pid);
  if (plays.length) {
    const err = R.dosPlay(s, pid, plays, { uno: h.length - plays.reduce((a, p) => a + p.ids.length, 0) <= 2 && rng() < 0.85 }, now, rng);
    if (!err) return true;
  }
  if (s.drawn == null) { R.draw(s, pid, now, rng); return true; }
  R.pass(s, pid, now, rng);
  return true;
}

function val(s, id) {
  const f = fOf(s, id);
  if (f.s === 'wdos') return { n: 2, c: null, w: 'dos' };
  if (f.s === 'wnum') return { n: null, c: f.c, w: 'num' };
  if (f.num) return { n: f.n, c: f.c };
  return null;
}

function dosPilePlays(s, pid) {
  const h = s.hands[pid].filter((x) => s.drawn == null || s.R.drawPlay || x === s.drawn);
  const plays = [];
  const used = new Set();
  const cs = R.colorsOf(s);
  for (const p of [0, 1]) {
    const top = fOf(s, s.piles[p][s.piles[p].length - 1]);
    let pick = null;
    if (top.num) {
      for (let i = 0; i < h.length && !pick; i++) for (let j = i + 1; j < h.length && !pick; j++) {
        const a = h[i]; const b = h[j];
        if (used.has(a) || used.has(b)) continue;
        const va = val(s, a); const vb = val(s, b);
        if (!va || !vb || va.w === 'num' || vb.w === 'num') continue;
        const c = va.c || vb.c || s.pc[p];
        if ((va.c && vb.c && va.c !== vb.c) || va.n + vb.n !== top.n) continue;
        pick = { p, ids: [a, b], as: [{ c }, { c }] };
      }
    }
    if (!pick) {
      for (const x of h) {
        if (used.has(x)) continue;
        const f = fOf(s, x);
        const ok = f.wild || f.c === s.pc[p] || (f.num && top.num && f.n === top.n) || (!f.num && !top.num && f.s === top.s);
        if (ok && f.s !== 'wnum') { pick = { p, ids: [x], as: [{ c: f.wild ? bestDosColor(s, pid, cs) : f.c }] }; break; }
      }
    }
    if (pick) { plays.push(pick); pick.ids.forEach((x) => used.add(x)); }
  }
  if (s.need2 === pid && plays.reduce((a, p) => a + p.ids.length, 0) < 2) return [];
  if (s.drawn != null && !s.R.drawPlay && !plays.some((p) => p.ids.includes(s.drawn))) return [];
  return plays;
}

function bestDosColor(s, pid, cs) {
  const cnt = Object.fromEntries(cs.map((c) => [c, 0]));
  for (const x of s.hands[pid]) { const f = fOf(s, x); if (cnt[f.c] != null) cnt[f.c]++; }
  return cs.slice().sort((a, b) => cnt[b] - cnt[a])[0];
}

function dosRowPlays(s, pid) {
  const h = s.hands[pid];
  const plays = [];
  const used = new Set();
  s.row.forEach((rid, r) => {
    const rf = fOf(s, rid);
    const rn = rf.s === 'wdos' ? 2 : rf.s === 'wnum' ? null : rf.n;
    const rc = rf.s === 'wdos' ? null : rf.c;
    let pick = null;
    const asOf = (id, n) => { const v = val(s, id); return v.w === 'dos' ? { c: rc || bestDosColor(s, pid, R.colorsOf(s)) } : v.w === 'num' ? { n } : {}; };
    for (const x of h) {
      if (used.has(x) || pick) continue;
      const v = val(s, x);
      if (!v) continue;
      if (rn == null) { const n = v.n ?? 5; pick = { p: r, ids: [x], as: [asOf(x, n)], rn: n }; break; }
      if (v.w === 'num' || v.n === rn) pick = { p: r, ids: [x], as: [asOf(x, rn)] };
    }
    if (!pick && rn != null) {
      for (let i = 0; i < h.length && !pick; i++) for (let j = i + 1; j < h.length && !pick; j++) {
        const a = h[i]; const b = h[j];
        if (used.has(a) || used.has(b)) continue;
        const va = val(s, a); const vb = val(s, b);
        if (!va || !vb || va.w === 'num' || vb.w === 'num') continue;
        if (va.n + vb.n === rn) pick = { p: r, ids: [a, b], as: [asOf(a), asOf(b)] };
      }
    }
    if (pick) { plays.push(pick); pick.ids.forEach((x) => used.add(x)); }
  });
  if (s.drawn != null && !s.R.drawPlay && !plays.some((p) => p.ids.includes(s.drawn))) return [];
  return plays;
}

export function botStep(s, now = Date.now(), rng = Math.random, fast = false) {
  if (s.phase !== 'play' || (!fast && now < s.botAt)) return false;
  const bot = (id) => P(s, id)?.bot;
  const done = () => { s.botAt = now + R.BOT_MS * (0.6 + rng() * 0.8); return true; };
  if (s.uno && !s.uno.called && bot(s.uno.pid) && (fast || now - s.uno.at > 300) && rng() < (fast ? 0.85 : 0.5)) { R.callUno(s, s.uno.pid, now); return done(); }
  if (s.uno && !s.uno.called && (fast || now - s.uno.at > 1400)) {
    const catcher = liveIds(s).find((x) => bot(x) && x !== s.uno.pid);
    if (catcher && rng() < (fast ? 0.5 : 0.12)) { R.catchUno(s, catcher, s.uno.pid, now, rng); return done(); }
  }
  if (s.liar && (fast || now - s.liar.at > 1200)) {
    const c = liveIds(s).find((x) => bot(x) && x !== s.liar.by);
    if (c && rng() < (fast ? 0.2 : 0.06)) { R.liarCall(s, c, now, rng); return done(); }
  }
  if (s.stage === 'act' && s.R.jumpIn !== 'off' && rng() < (fast ? 0.3 : 0.08)) {
    for (const x of liveIds(s)) {
      if (!bot(x) || x === s.turn) continue;
      const id = s.hands[x].find((c) => R.jumpOk(s, x, c));
      if (id != null && !R.play(s, x, { id, ...R.autoOpts(s, x, id), uno: s.hands[x].length === 2 }, now, rng)) return done();
    }
  }
  const pd = s.pend;
  switch (s.stage) {
    case 'race': {
      const todo = liveIds(s).filter((x) => bot(x) && !pd.taps.includes(x));
      if (todo.length && (fast || now - s.at > 700 + rng() * 2500)) { R.tap(s, todo[0], null, now, rng); return done(); }
      break;
    }
    case 'vote': {
      const todo = liveIds(s).filter((x) => bot(x) && x !== pd.pid && !pd.votes[x]);
      if (todo.length) { R.tap(s, todo[0], rng() < 0.75 ? 'ok' : 'no', now, rng); return done(); }
      break;
    }
    case 'point': {
      const todo = liveIds(s).filter((x) => bot(x) && !pd.picks[x]);
      if (todo.length) {
        const x = todo[0];
        const tgt = liveIds(s).filter((y) => y !== x && !(edOf(s).teams && mate(s, x) === y)).sort((a, b) => s.hands[a].length - s.hands[b].length)[0] || liveIds(s).find((y) => y !== x);
        R.tap(s, x, tgt, now, rng);
        return done();
      }
      break;
    }
    case 'duel': {
      for (const x of [pd.a, pd.b]) if (bot(x) && !pd.taps[x] && (fast || now >= pd.goAt + 250 + rng() * 700)) { R.tap(s, x, null, Math.max(now, pd.goAt), rng); return done(); }
      break;
    }
    case 'pass': {
      for (const [x, need] of Object.entries(pd.need)) {
        if (!bot(x) || pd.picks[x]) continue;
        const h = s.hands[x].slice().sort((a, b) => (fOf(s, a).pts || 0) - (fOf(s, b).pts || 0));
        R.passCards(s, x, h.slice(0, Math.min(need.n, h.length)), now, rng);
        return done();
      }
      break;
    }
    case 'lchal': {
      if (pd.step === 'put') {
        for (const x of pd.need) {
          if (!bot(x) || pd.puts[x] || !s.hands[x].length) continue;
          const honest = s.hands[x].find((c) => { const f = fOf(s, c); return f.num && f.c === pd.color && f.n <= 9; });
          const id = honest ?? s.hands[x][Math.floor(rng() * s.hands[x].length)];
          const n = honest != null ? fOf(s, honest).n : Math.floor(rng() * 10);
          R.lchalPut(s, x, id, n, now, rng);
          return done();
        }
        break;
      }
      if (bot(pd.by)) { R.lchalPick(s, pd.by, pd.need.filter(() => rng() < 0.3), now, rng); return done(); }
      break;
    }
    default: break;
  }
  const a = R.actorOf(s);
  if (!a || !bot(a)) return false;
  if (s.stage === 'act') { botTurn(s, a, now, rng); return done(); }
  if (s.stage === 'press') { R.pressAct(s, a, now, rng); return done(); }
  if (s.stage === 'spin') { R.spin(s, a, now, rng); return done(); }
  if (s.stage === 'choose') {
    const err = R.choose(s, a, R.autoChoice(s, a, rng), now, rng);
    if (err) R.autoAct(s, now, rng);
    return done();
  }
  return false;
}
