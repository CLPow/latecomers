import { isJ, numOf, colOf, classify, without, withTiles, worth } from './sets.js';

const NODES = 500;
export function fromRack(rack, max, byPts) {
  const have = new Map();
  const js = rack.filter(isJ);
  rack.forEach((x) => { if (!isJ(x)) { const k = colOf(x) * 20 + numOf(x); have.set(k, (have.get(k) || []).concat(x)); } });
  const cand = [];
  const add = (keys, j, pts) => cand.push({ keys, j, v: byPts ? pts - j * 4 : keys.length * 10 + pts * 0.1 - j * 13, pts });
  for (let c = 0; c < 4; c++) for (let a = 1; a <= max - 2; a++) {
    const keys = [];
    let j = 0;
    let pts = 0;
    for (let n = a; n <= max; n++) { pts += n; if (have.has(c * 20 + n)) keys.push(c * 20 + n); else if (++j > js.length) break; if (n - a >= 2 && keys.length >= 2) add(keys.slice(), j, pts); }
  }
  for (let n = 1; n <= max; n++) {
    const cs = [0, 1, 2, 3].filter((c) => have.has(c * 20 + n));
    if (cs.length === 4) add(cs.map((c) => c * 20 + n), 0, n * 4);
    for (let m = 1; m < 16; m++) { const l = cs.filter((c) => m >> c & 1); if (l.length !== [0, 1, 2, 3].filter((c) => m >> c & 1).length) continue; if (l.length === 3) add(l.map((c) => c * 20 + n), 0, n * 3); if (l.length === 2 && js.length) add(l.map((c) => c * 20 + n), 1, n * 3); }
  }
  cand.sort((a, b) => b.v - a.v);
  const cnt = new Map([...have].map(([k, l]) => [k, l.length]));
  let best = { v: 0, l: [] };
  let nodes = 0;
  const go = (i, v, l, j) => {
    if (v > best.v) best = { v, l: l.slice() };
    for (let q = i; q < cand.length && nodes < NODES; q++) {
      const x = cand[q];
      if (x.j > j || x.v <= 0 || x.keys.some((k) => !cnt.get(k))) continue;
      nodes++;
      x.keys.forEach((k) => cnt.set(k, cnt.get(k) - 1));
      l.push(x);
      go(q, v + x.v, l, j - x.j);
      l.pop();
      x.keys.forEach((k) => cnt.set(k, cnt.get(k) + 1));
    }
  };
  go(0, 0, [], js.length);
  const left = new Map([...have].map(([k, l]) => [k, l.slice()]));
  const jl = js.slice();
  return best.l.map((x) => x.keys.map((k) => left.get(k).pop()).concat(jl.splice(0, x.j)));
}
const TRIO = (c, n) => [[[c, n - 2], [c, n - 1]], [[c, n - 1], [c, n + 1]], [[c, n + 1], [c, n + 2]], ...[0, 1, 2, 3].filter((q) => q !== c).flatMap((q, i, a) => a.slice(i + 1).map((w) => [[q, n], [w, n]]))];
export function findPlay({ sets, rack, open, need, max, sharp = true, late = false }) {
  const first = fromRack(rack, max, !open);
  if (!open) return first.reduce((a, l) => a + classify(l, max).pts, 0) >= need ? sets.concat(first) : null;
  let S = sets.map((l) => l.slice()).concat(first);
  let left = rack.filter((x) => !first.some((l) => l.includes(x)));
  const good = (l) => l.every((x) => classify(x, max));
  const pull = (T, c, n, skip) => {
    for (let i = 0; i < T.length; i++) {
      const x = T[i].find((y) => !isJ(y) && colOf(y) === c && numOf(y) === n && !skip.includes(y));
      if (x == null) continue;
      const p = without(T[i], [x], max);
      if (p.length && good(p)) return [x, [...T.slice(0, i), ...p, ...T.slice(i + 1)]];
    }
    return null;
  };
  const place = (x) => {
    for (let i = 0; i < S.length; i++) { const p = withTiles(S[i], [x], max); if (good(p)) { S.splice(i, 1, ...p); return [x]; } }
    if (!sharp || isJ(x)) return null;
    for (const pair of TRIO(colOf(x), numOf(x))) {
      let T = S;
      const got = [x];
      const mine = [x];
      let ok = true;
      for (const [c, n] of pair) {
        if (n < 1 || n > max) { ok = false; break; }
        const own = left.find((y) => !isJ(y) && !got.includes(y) && colOf(y) === c && numOf(y) === n);
        if (own != null) { got.push(own); mine.push(own); continue; }
        const r = pull(T, c, n, got);
        if (!r) { ok = false; break; }
        got.push(r[0]);
        T = r[1];
      }
      if (ok && classify(got, max)) { S = T.concat([got]); return mine; }
    }
    return null;
  };
  for (let again = true, turns = 0; again && turns < 40; turns++) {
    again = false;
    for (const x of left.filter((y) => !isJ(y)).sort((a, b) => worth(b) - worth(a))) { const m = place(x); if (m) { left = left.filter((y) => !m.includes(y)); again = true; break; } }
    if (!again && left.some(isJ) && (late || left.length <= 2)) { const x = left.find(isJ); if (place(x)) { left = left.filter((y) => y !== x); again = true; } }
  }
  return left.length < rack.length ? S.map((l) => classify(l, max).order) : null;
}
