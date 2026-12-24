export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const id = (c) => c % 54;
export const joker = (c) => (id(c) > 51 ? id(c) - 51 : 0);
export const rk = (c) => (joker(c) ? 12 + joker(c) : id(c) >> 2);
export const st = (c) => id(c) & 3;
export const wild = (L, c) => !joker(c) && rk(c) === L && st(c) === 2;
const rv = (L, r) => (r > 12 ? r + 1 : r === L ? 13 : r);
export const val = (L, c) => rv(L, rk(c));
export const TIER = (x) => (x.k === 'jokers' ? 11 : x.k === 'sflush' ? 5.5 : x.k === 'bomb' ? x.n : 0);
export const sortCards = (L, cs) => cs.slice().sort((a, b) => val(L, b) - val(L, a) || st(b) - st(a) || a - b);
const at = (i) => (i + 13) % 13;

export function read(L, cards) {
  const n = cards.length;
  const nat = cards.filter((c) => !wild(L, c));
  const w = n - nat.length;
  const cnt = {};
  for (const c of nat) cnt[rk(c)] = (cnt[rk(c)] || 0) + 1;
  const rs = Object.keys(cnt).map(Number);
  const jk = nat.some((c) => joker(c));
  const out = [];
  const same = rs.length <= 1;
  const put = (k, v, as) => out.push({ k, n, v, as });
  const fill = (r, m = w, s = 2) => Array(m).fill({ r, s });
  if (!n) return out;
  if (n === 1) put('single', val(L, cards[0]), []);
  else if (n === 4 && jk) { if (nat.length === 4 && nat.every((c) => joker(c))) put('jokers', 99, []); } else if (same && (!jk || (n === 2 && !w))) {
    const r = rs[0] ?? L;
    if (n < 4) put(n === 2 ? 'pair' : 'triple', rv(L, r), r === L ? [] : fill(r)); else if (n <= 10) put('bomb', rv(L, r), r === L ? [] : fill(r));
  }
  if (n === 5 && !out.length) {
    let best = null;
    if (rs.length === 2) for (const [a, b] of [rs, [rs[1], rs[0]]]) {
      if (a > 12 || cnt[a] > 3 || cnt[b] > 2 || (b > 12 && cnt[b] !== 2)) continue;
      const v = rv(L, a);
      if (!best || v > best.v) best = { v, as: [...fill(a, 3 - cnt[a]), ...fill(b, 2 - cnt[b])] };
    }
    if (best) put('full', best.v, best.as);
    if (!jk && rs.length === nat.length) for (let s = 8; s >= -1; s--) {
      const need = [0, 1, 2, 3, 4].map((i) => at(s + i));
      if (!rs.every((r) => need.includes(r))) continue;
      const fl = new Set(nat.map(st)).size === 1;
      put(fl ? 'sflush' : 'straight', s + 4, need.filter((r) => !cnt[r]).map((r) => ({ r, s: fl ? st(nat[0]) : 2 })));
      break;
    }
  }
  if (n === 6 && !out.length && !jk) for (const [k, len, m] of [['tube', 3, 2], ['plate', 2, 3]]) for (let s = 13 - len; s >= -1; s--) {
    const need = Array.from({ length: len }, (_, i) => at(s + i));
    if (!rs.every((r) => need.includes(r) && cnt[r] <= m)) continue;
    put(k, s + len - 1, need.flatMap((r) => fill(r, m - (cnt[r] || 0))));
    break;
  }
  return out;
}
export function beats(x, last) {
  if (!last) return true;
  const a = TIER(x);
  const b = TIER(last);
  if (a || b) return a === b ? x.v > last.v : a > b;
  return x.k === last.k && x.v > last.v;
}
export const options = (L, cards, last) => read(L, cards).filter((x) => beats(x, last));
export const why = (L, cards, last) => (!cards.length ? 'pick' : !read(L, cards).length ? 'none' : options(L, cards, last).length ? null : 'low');

export function legal(L, hand, last = null) {
  const by = Array.from({ length: 15 }, () => []);
  const W = [];
  for (const c of hand) if (wild(L, c)) W.push(c); else by[rk(c)].push(c);
  const out = [];
  const add = (cards, k, v) => { const x = { cards, k, v, n: cards.length }; if (beats(x, last)) out.push(x); };
  const take = (r, m) => (by[r].length + W.length < m || (r > 12 && by[r].length < m) || (!by[r].length && r !== L) ? null : [...by[r].slice(0, m), ...W.slice(0, Math.max(0, m - by[r].length))]);
  const want = (k) => !last || last.k === k;
  for (let r = 0; r < 15; r++) {
    if (want('single') && by[r].length) add([by[r][0]], 'single', rv(L, r));
    if (want('pair')) { const x = take(r, 2); if (x) add(x, 'pair', rv(L, r)); }
    if (r > 12) continue;
    if (want('triple')) { const x = take(r, 3); if (x) add(x, 'triple', rv(L, r)); }
    for (let m = 4; m <= 10; m++) { const x = take(r, m); if (!x) break; add(x, 'bomb', rv(L, r)); }
    if (want('full')) {
      const a = take(r, 3);
      if (a) for (let q = 0; q < 15; q++) {
        if (q === r) continue;
        const used = a.filter((c) => W.includes(c)).length;
        const free = W.slice(used);
        const own = by[q].slice(0, 2);
        if (own.length === 2) { const p = [...a, ...own]; if (!used || read(L, p)[0]?.v === rv(L, r)) add(p, 'full', rv(L, r)); }
        else if (own.length === 1 && free.length && q < 13) { const p = [...a, own[0], free[0]]; if (read(L, p)[0]?.v === rv(L, r)) add(p, 'full', rv(L, r)); }
      }
    }
  }
  if (want('single') && W.length) add([W[0]], 'single', 13);
  if (by[13].length + by[14].length === 4) add([...by[13], ...by[14]], 'jokers', 99);
  for (let s = -1; s <= 8; s++) {
    const need = [0, 1, 2, 3, 4].map((i) => at(s + i));
    if (want('straight')) { const h = need.filter((r) => by[r].length); if (5 - h.length <= W.length) { const cs = [...h.map((r) => by[r][0]), ...W.slice(0, 5 - h.length)]; if (new Set(cs.filter((c) => !W.includes(c)).map(st)).size === 1) { const i = h.findIndex((r) => by[r].some((c) => st(c) !== st(cs[0]))); if (i >= 0) cs[i] = by[h[i]].find((c) => st(c) !== st(cs[0])); } const x = read(L, cs).find((q) => q.k === 'straight'); if (x) add(cs, 'straight', x.v); } }
    for (let u = 0; u < 4; u++) { const h = need.map((r) => by[r].find((c) => st(c) === u)).filter((c) => c != null); if (h.length && 5 - h.length <= W.length) { const cs = [...h, ...W.slice(0, 5 - h.length)]; const x = read(L, cs).find((q) => q.k === 'sflush'); if (x) add(cs, 'sflush', x.v); } }
  }
  for (const [k, len, m] of [['tube', 3, 2], ['plate', 2, 3]]) if (want(k)) for (let s = -1; s <= 13 - len; s++) {
    const need = Array.from({ length: len }, (_, i) => at(s + i));
    const cs = need.flatMap((r) => by[r].slice(0, m));
    if (len * m - cs.length <= W.length) { const p = [...cs, ...W.slice(0, len * m - cs.length)]; const x = read(L, p).find((q) => q.k === k); if (x) add(p, k, x.v); }
  }
  return out;
}

const cost = (v) => (v >= 15 ? -0.1 : v === 14 ? 0.15 : v === 13 ? 0.4 : v === 12 ? 0.65 : v > 9 ? 0.9 : 1.05);
function rate(L, n) {
  let t = 0;
  let tri = 0;
  let pr = 0;
  for (let r = 0; r < 15; r++) {
    const c = n[r];
    if (!c) continue;
    const v = rv(L, r);
    if (c >= 4 && r < 13) t -= 0.35 + c * 0.05; else if (c === 3) { t += cost(v); tri++; } else if (c === 2) { t += cost(v) * 0.95; if (v < 13) pr++; } else t += cost(v);
  }
  return t - Math.min(tri, pr) * 0.9;
}
export function weigh(L, hand) {
  const n = Array(15).fill(0);
  let w = 0;
  const suits = [new Set(), new Set(), new Set(), new Set()];
  for (const c of hand) if (wild(L, c)) w++; else { n[rk(c)]++; if (!joker(c)) suits[st(c)].add(rk(c)); }
  if (n[13] + n[14] === 4) { n[13] = n[14] = 0; w += 0.6; }
  const runs = [];
  for (let s = -1; s <= 8; s++) { const need = [0, 1, 2, 3, 4].map((i) => at(s + i)); if (need.every((r) => n[r])) runs.push({ need, c: suits.some((u) => need.every((r) => u.has(r))) ? -0.6 : cost(s + 4) }); }
  for (let s = -1; s <= 10; s++) { const need = [0, 1, 2].map((i) => at(s + i)); if (need.every((r) => n[r] === 2 || n[r] === 3)) runs.push({ need: [...need, ...need], c: cost(s + 2) }); }
  for (let s = -1; s <= 11; s++) { const need = [at(s), at(s + 1)]; if (need.every((r) => n[r] === 3)) runs.push({ need: [...need, ...need, ...need], c: cost(s + 1) * 0.8 }); }
  let best = rate(L, n);
  const use = (x, d) => { for (const r of x.need) n[r] -= d; };
  runs.forEach((a, i) => {
    use(a, 1);
    best = Math.min(best, a.c + rate(L, n));
    for (let j = i; j < runs.length; j++) { use(runs[j], 1); if (runs[j].need.every((r) => n[r] >= 0)) best = Math.min(best, a.c + runs[j].c + rate(L, n)); use(runs[j], -1); }
    use(a, -1);
  });
  return best - w * 0.75;
}

export function think(L, hand, last, { mate = 27, foes = [27, 27], byMate = false, mateOut = false } = {}) {
  const all = legal(L, hand, last);
  if (!all.length) return null;
  const done = all.find((x) => x.n === hand.length);
  if (done) return done.cards;
  const foe = Math.min(...foes);
  const danger = foe <= 5 ? 1.1 : foe <= 10 ? 0.5 : 0;
  const now = weigh(L, hand);
  const seen = new Set();
  let best = null;
  for (const x of all) {
    const kk = `${x.k}${x.v}${x.n}${x.k === 'full' ? rk(x.cards[4]) : ''}`;
    if (seen.has(kk)) continue;
    seen.add(kk);
    const b = TIER(x);
    const left = new Set(x.cards);
    const rest = hand.filter((c) => !left.has(c));
    let s = weigh(L, rest) + (b ? 0.25 + b * 0.05 : x.v * 0.035);
    s += x.cards.filter((c) => wild(L, c)).length * (b > 4 ? 0.1 : 0.35);
    if (!last) {
      if (b) s += 1.2;
      if (x.n === foe && !b) s += x.v > 12 ? 0 : 1.1;
      if (mate <= 2 && !mateOut && x.n === mate && foe > mate) s -= 1.6 - x.v * 0.05;
      s -= x.n * 0.05;
    } else if (b) s += rest.length <= 6 ? -0.6 : 0.8 - danger;
    if (last && !b && x.n === foe && danger) s -= 0.5;
    if (!best || s < best.s) best = { s, x, b };
  }
  if (!last) return best.x.cards;
  let skip = now + 1.2 + danger;
  if (byMate) skip = now - (best.b ? 9 : mate <= 8 || last.v > 8 ? 1.4 : 0.35);
  return best.s < skip ? best.x.cards : null;
}
