export const JOKER = 104;
export const isJ = (id) => id >= JOKER;
export const numOf = (id) => ((id % 26) >> 1) + 1;
export const colOf = (id) => Math.floor(id / 26);
export const idOf = (c, n, k = 0) => c * 26 + (n - 1) * 2 + k;
export const deckFor = (max) => { const l = []; for (let c = 0; c < 4; c++) for (let n = 1; n <= max; n++) l.push(idOf(c, n), idOf(c, n, 1)); return l.concat(JOKER, JOKER + 1); };
export const worth = (id) => (isJ(id) ? 30 : numOf(id));
export const sumOf = (l) => l.reduce((a, id) => a + worth(id), 0);

export function classify(l, max) {
  if (l.length < 3 || l.length > max) return null;
  const js = l.filter(isJ);
  const r = l.filter((x) => !isJ(x)).sort((a, b) => numOf(a) - numOf(b));
  if (!r.length) return null;
  const c = colOf(r[0]);
  const n = numOf(r[0]);
  let best = null;
  if (l.length <= 4 && r.every((x) => numOf(x) === n) && new Set(r.map(colOf)).size === r.length) best = { kind: 'group', order: r.sort((a, b) => colOf(a) - colOf(b)).concat(js), pts: n * l.length };
  if (r.every((x) => colOf(x) === c) && new Set(r.map(numOf)).size === r.length) {
    const lo = numOf(r[0]);
    const hi = numOf(r.at(-1));
    const spare = js.length - (hi - lo + 1 - r.length);
    if (spare >= 0) {
      const up = Math.min(spare, max - hi);
      const a = lo - (spare - up);
      if (a >= 1) {
        const by = new Map(r.map((x) => [numOf(x), x]));
        const left = js.slice();
        const order = [];
        for (let q = a; q <= hi + up; q++) order.push(by.get(q) ?? left.shift());
        const pts = ((a + hi + up) * l.length) / 2;
        if (!best || pts > best.pts) best = { kind: 'run', order, pts };
      }
    }
  }
  return best;
}
const tidy = (l) => { const r = l.filter((x) => !isJ(x)); const run = r.every((x) => colOf(x) === colOf(r[0])); return r.sort((a, b) => (run ? numOf(a) - numOf(b) : 0)).concat(l.filter(isJ)); };
export function without(set, ids, max) {
  const c = classify(set, max);
  if (c?.kind !== 'run') { const l = set.filter((x) => !ids.includes(x)); return l.length ? [classify(l, max)?.order || l] : []; }
  const out = [];
  let cur = [];
  for (const x of c.order) { if (ids.includes(x)) { if (cur.length) out.push(cur); cur = []; } else cur.push(x); }
  if (cur.length) out.push(cur);
  return out.map((l) => classify(l, max)?.order || l);
}
export function withTiles(set, ids, max, at = -1) {
  const all = classify(set.concat(ids), max);
  if (all) return [all.order];
  const c = classify(set, max);
  if (c?.kind === 'run' && ids.length === 1) {
    const x = ids[0];
    const i = isJ(x) ? at : c.order.findIndex((y) => !isJ(y) && numOf(y) === numOf(x) && colOf(y) === colOf(x));
    if (i > 0 && i < c.order.length) {
      const a = c.order.slice(0, i).concat(x);
      const b = c.order.slice(i);
      return [classify(a, max)?.order || a, classify(b, max)?.order || b];
    }
    if (at > 0 && at < c.order.length) {
      const l = c.order.slice(0, at);
      const r = c.order.slice(at);
      const p = classify(l.concat(x), max);
      const q = classify([x].concat(r), max);
      if (p) return [p.order, classify(r, max)?.order || r];
      if (q) return [classify(l, max)?.order || l, q.order];
    }
  }
  return [tidy(set.concat(ids))];
}
const keyOf = (l) => l.slice().sort((a, b) => a - b).join();
export function check(next, { sets, rack, open, need, max }) {
  const was = new Set(sets.flat());
  const mine = new Set(rack);
  const seen = new Set();
  const used = [];
  for (const l of next) for (const x of l) { if (seen.has(x) || (!was.has(x) && !mine.has(x))) return { err: 'bad' }; seen.add(x); if (!was.has(x)) used.push(x); }
  for (const x of was) if (!seen.has(x)) return { err: 'bad' };
  const i = next.findIndex((l) => l.length < 3);
  const c = next.map((l) => classify(l, max));
  const j = c.findIndex((x) => !x);
  if (i >= 0) return { err: 'short', at: i, used };
  if (j >= 0) return { err: 'mixed', at: j, used };
  if (!used.length) return { err: 'none', used };
  if (!open) {
    const old = new Set(sets.map(keyOf));
    let pts = 0;
    let kept = 0;
    next.forEach((l, q) => { if (old.has(keyOf(l))) kept++; else if (l.every((x) => mine.has(x))) pts += c[q].pts; });
    if (kept !== sets.length) return { err: 'locked', used };
    if (pts < need) return { err: 'open', pts, used };
  }
  return { sets: c.map((x) => x.order), used };
}
export function shifted(prev, next) {
  const home = new Map(prev.flatMap((l, i) => l.map((x) => [x, i])));
  const out = [];
  const taken = new Set();
  next.map((l) => { const n = {}; l.forEach((x) => { const h = home.get(x); if (h != null) n[h] = (n[h] || 0) + 1; }); return { l, n: Object.entries(n).sort((a, b) => b[1] - a[1]) }; })
    .sort((a, b) => (b.n[0]?.[1] || 0) - (a.n[0]?.[1] || 0))
    .forEach(({ l, n }) => { const h = n.map(([k]) => Number(k)).find((k) => !taken.has(k)); if (h != null) taken.add(h); l.forEach((x) => { if (home.has(x) && home.get(x) !== h) out.push(x); }); });
  return out;
}
