export const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
export const rk = (c) => c >> 2;
export const st = (c) => c & 3;
export const PRESETS = {
  mainland: { suits: [0, 1, 2, 3], straight: 'natural', flush: 'suit', triple: true, same: false, cut: false, dragon: false, last2: true, lead: 'low', reenter: true, mult: [[10, 2], [13, 3]], twos: false },
  hk: { suits: [0, 1, 2, 3], straight: 'low', flush: 'rank', triple: true, same: false, cut: false, dragon: true, last2: false, lead: 'winner', reenter: true, mult: [[8, 2], [10, 3], [13, 4]], twos: false },
  taiwan: { suits: [1, 0, 2, 3], straight: 'two', flush: null, triple: false, same: true, cut: true, dragon: true, last2: true, lead: 'low', reenter: false, mult: [[10, 2], [13, 3]], twos: true },
};
export const rulesOf = (settings, mod) => {
  const r = { ...PRESETS[settings.preset] };
  if (mod === 'noflush') r.flush = null;
  if (mod === 'flip') r.suits = r.suits.map((x) => 3 - x);
  if (mod === 'deuces') r.twos = true;
  return r;
};
export const KINDS = { straight: 1, flush: 2, full: 3, quad: 4, sflush: 5 };
export const key = (R, c) => rk(c) * 4 + R.suits[st(c)];

function straightVal(R, ranks) {
  const a = ranks.slice().sort((x, y) => x - y);
  const s = a.join();
  if (s === '0,1,2,11,12') return R.straight === 'low' ? [20, 12] : [5, 2];
  if (s === '0,1,2,3,12') return R.straight === 'natural' ? [6, 3] : [R.straight === 'low' ? 19 : 20, 12];
  for (let i = 1; i < 5; i++) if (a[i] !== a[i - 1] + 1) return null;
  return a[4] > 11 ? null : [a[4] + 3, a[4]];
}

export function read(R, cards) {
  const n = cards.length;
  if (!n) return null;
  const ks = cards.map((c) => key(R, c)).sort((a, b) => b - a);
  const ranks = cards.map(rk);
  if (n <= 3) {
    if (ranks.some((r) => r !== ranks[0]) || (n === 3 && !R.triple)) return null;
    return { n, k: ['single', 'pair', 'triple'][n - 1], v: [ks[0]] };
  }
  if (n !== 5) return null;
  const count = new Map();
  ranks.forEach((r) => count.set(r, (count.get(r) || 0) + 1));
  const by = [...count.entries()].sort((a, b) => b[1] - a[1]);
  if (by[0][1] === 4) return { n, k: 'quad', v: [KINDS.quad, by[0][0]] };
  if (by[0][1] === 3 && by[1][1] === 2) return { n, k: 'full', v: [KINDS.full, by[0][0]] };
  const flush = cards.every((c) => st(c) === st(cards[0]));
  const sv = by.length === 5 ? straightVal(R, ranks) : null;
  if (sv) {
    const suit = R.suits[st(cards.find((c) => rk(c) === sv[1]))];
    return flush ? { n, k: 'sflush', v: [KINDS.sflush, sv[0], suit] } : { n, k: 'straight', v: [KINDS.straight, sv[0], suit] };
  }
  if (flush && R.flush) {
    const suit = R.suits[st(cards[0])];
    const rs = ranks.slice().sort((a, b) => b - a);
    return { n, k: 'flush', v: R.flush === 'suit' ? [KINDS.flush, suit, ...rs] : [KINDS.flush, ...rs, suit] };
  }
  return null;
}
const above = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? -1) !== (b[i] ?? -1)) return (a[i] ?? -1) > (b[i] ?? -1); return false; };
const bomb = (x) => x.k === 'quad' || x.k === 'sflush';
export function beats(R, x, last) {
  if (!last) return true;
  if (R.cut && bomb(x) && !bomb(last)) return true;
  if (x.n !== last.n) return false;
  if (R.same && x.n === 5 && x.k !== last.k && !bomb(x)) return false;
  if (R.same && x.n === 5 && bomb(last) && !bomb(x)) return false;
  return above(x.v, last.v);
}

const fiveCache = new Map();
function choose5(n) {
  if (!fiveCache.has(n)) {
    const out = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) out.push([a, b, c, d, e]);
    fiveCache.set(n, out);
  }
  return fiveCache.get(n);
}
export function combos(R, hand) {
  const h = hand.slice().sort((a, b) => key(R, a) - key(R, b));
  const out = h.map((c) => [c]);
  const groups = new Map();
  h.forEach((c) => groups.set(rk(c), [...(groups.get(rk(c)) || []), c]));
  for (const g of groups.values()) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { out.push([g[i], g[j]]); for (let k = j + 1; k < g.length; k++) out.push([g[i], g[j], g[k]]); }
  if (h.length >= 5) for (const ix of choose5(h.length)) out.push(ix.map((i) => h[i]));
  return out.map((cards) => { const x = read(R, cards); return x && { ...x, cards }; }).filter(Boolean);
}
export function legal(R, hand, last, must) {
  return combos(R, hand).filter((x) => beats(R, x, last) && (must == null || x.cards.includes(must)) && !(last && !R.last2 && hand.length === 1 && rk(hand[0]) === 12));
}
export const why = (R, hand, cards, last, must) => {
  if (!cards.length) return 'pick';
  const x = read(R, cards);
  if (!x) return 'shape';
  if (must != null && !cards.includes(must)) return 'must';
  if (last && !beats(R, x, last)) return x.n !== last.n && !(R.cut && bomb(x)) ? 'count' : 'low';
  if (last && !R.last2 && hand.length === 1 && rk(hand[0]) === 12) return 'last2';
  return null;
};

export function think(R, hand, last, must, { minOther = 13, nextOne = false } = {}) {
  const plays = legal(R, hand, last, must);
  if (!plays.length) return null;
  const out = plays.find((x) => x.cards.length === hand.length);
  if (out) return out.cards;
  const pos = new Map(hand.map((c, i) => [c, i]));
  const mask = (cs) => cs.reduce((m, c) => m | (1 << pos.get(c)), 0);
  const fives = combos(R, hand).filter((x) => x.n === 5).sort((a, b) => b.v[0] - a.v[0]).slice(0, 160).map((x) => mask(x.cards));
  const rank = hand.map(rk);
  const loose = (m) => {
    const n = new Array(13).fill(0);
    for (let i = 0; i < hand.length; i++) if (m & (1 << i)) n[rank[i]]++;
    let c = 0;
    let odd = 0;
    let trips = 0;
    for (let r = 0; r < 13; r++) if (n[r]) { if (n[r] === 3) trips++; if (n[r] === 1) odd += r >= 11 ? 0.25 : 1 - r * 0.02; else c += r === 12 ? 0.4 : 1; }
    return c + odd - Math.min(trips, c - trips) * 0.8;
  };
  const turns = (m) => {
    let best = loose(m);
    for (const f of fives) if ((f & m) === f) { const l = 1 + loose(m & ~f); if (l < best) best = l; }
    return best;
  };
  const full = (1 << hand.length) - 1;
  const danger = minOther <= 2;
  let best = null;
  let score = last ? turns(full) + (danger ? 1.6 : 0.15) : Infinity;
  for (const x of plays) {
    const top = Math.max(...x.cards.map(rk));
    let c = turns(full & ~mask(x.cards)) + (x.n < 5 ? x.cards.filter((q) => rk(q) === 12).length * 0.75 + (top === 11 ? 0.25 : 0) : bomb(x) ? 0.7 : x.cards.filter((q) => rk(q) === 12).length * 0.6) + (last ? 0 : top * 0.03 - x.n * 0.08);
    if (danger && x.n === 1) c += !last ? 2.2 - top * 0.12 : -top * 0.2;
    if (nextOne && x.n === 1) c += (51 - key(R, x.cards[0])) * 0.05;
    if (c < score) { score = c; best = x; }
  }
  return best && best.cards;
}
