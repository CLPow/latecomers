import { shuffle } from '../../shared/kit-state.js';

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const some = (a, n) => shuffle(a.slice()).slice(0, n);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const sum = (a) => a.reduce((x, y) => x + y, 0);

export const LETTERS = ['A', 'C', 'E', 'F', 'H', 'K', 'M', 'P', 'R', 'T', 'W', 'X'];
export const DIGITS = ['2', '3', '4', '5', '6', '7', '8', '9'];
export const COLORS = 6;
export const EMBLEMS = 6;
export const ANIMALS = 8;
export const PLACES = 6;
export const DIAL = 12;
export const WIND = 24;
export const GRID = 4;

const G = {
  wires() {
    const list = shuffle(seq(5));
    const b = { one: pick(['it', 'left', 'right']), many: pick(['first', 'last']) };
    const w = Array.from({ length: 5 }, () => pick(Math.random() < 0.6 ? list.slice(1, 4) : list));
    const c = list.find((x) => w.includes(x));
    const at = seq(5).filter((i) => w[i] === c);
    const ans = at.length > 1 ? (b.many === 'first' ? at[0] : at[at.length - 1]) : b.one === 'it' ? at[0] : (at[0] + (b.one === 'left' ? 4 : 1)) % 5;
    return { v: { w }, a: { list }, b, ans };
  },
  dial() {
    const nums = some(seq(7).map((i) => i + 3), 5);
    const a = { t: some(seq(EMBLEMS), 5).map((e, i) => [e, nums[i]]) };
    const add = some([-2, -1, 1, 2, 3], 4);
    const b = { t: some(seq(COLORS), 4).map((c, i) => [c, add[i]]) };
    const x = pick(a.t);
    const y = pick(b.t);
    return { v: { e: x[0], l: y[0] }, a, b, ans: x[1] + y[1] };
  },
  toggles() {
    const sets = shuffle(seq(31).map((i) => seq(5).filter((k) => (i + 1) >> k & 1)).filter((q) => q.length === 2 || q.length === 3));
    const a = { t: some(LETTERS, 4).map((l, i) => [l, sets[i]]) };
    const [odd, even] = some(seq(5), 2);
    const x = pick(a.t);
    const n = Number(pick(DIGITS));
    const flip = n % 2 ? odd : even;
    return { v: { c: x[0], n }, a, b: { odd, even }, ans: seq(5).map((i) => (x[1].includes(i) !== (i === flip) ? 1 : 0)) };
  },
  weights() {
    const kg = some(seq(9).map((i) => i + 1), 6);
    const a = { t: some(seq(ANIMALS), 6).map((e, i) => [e, kg[i]]) };
    const c = some(seq(COLORS), 4);
    const b = { up: c.slice(0, 2), down: c.slice(2) };
    const p = some(a.t, 4);
    const l = pick(c);
    const s = b.up.includes(l) ? 1 : -1;
    return { v: { p: p.map((x) => x[0]), l }, a, b, ans: seq(4).sort((i, j) => s * (p[i][1] - p[j][1])) };
  },
  mouse() {
    const steps = shuffle([[1, 0], [2, 0], [-1, 0], [0, 1], [0, 2], [0, -1]]);
    const a = { t: some(seq(EMBLEMS), 4).map((e, i) => [e, ...steps[i]]) };
    const more = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const b = { t: some(seq(COLORS), 4).map((c, i) => [c, ...more[i]]) };
    const at = R(0, 15);
    const move = (q, x, y) => ((Math.floor(q / 4) + y + 8) % 4) * 4 + (q % 4 + x + 8) % 4;
    let x;
    let y;
    do { x = pick(a.t); y = pick(b.t); } while ((x[1] + y[1]) % 4 === 0 && (x[2] + y[2]) % 4 === 0);
    return { v: { at, e: x[0], l: y[0] }, a, b, ans: move(move(at, x[1], x[2]), y[1], y[2]) };
  },
  codes() {
    const L = some(LETTERS, 7);
    const D = some(DIGITS, 7);
    const a = { l: L.slice(0, 3).sort() };
    const b = { n: D.slice(0, 3).sort() };
    const good = pick(a.l) + pick(b.n);
    const set = new Set([good]);
    while (set.size < 3) set.add(pick(a.l) + pick(D.slice(3)));
    while (set.size < 5) set.add(pick(L.slice(3)) + pick(b.n));
    while (set.size < 6) set.add(pick(L.slice(3)) + pick(D.slice(3)));
    const c = shuffle([...set]);
    return { v: { c }, a, b, ans: c.indexOf(good) };
  },
  tape() {
    const pats = some(seq(16).map((i) => [i >> 3 & 1, i >> 2 & 1, i >> 1 & 1, i & 1]), 5);
    const places = some(seq(PLACES), 5);
    const cols = some(seq(COLORS), 4);
    const a = { t: pats.map((p, i) => [p, places[i]]) };
    const b = { t: shuffle(places.slice()).map((q, i) => [q, cols[i % 4]]) };
    const x = pick(a.t);
    return { v: { p: x[0], b: shuffle(cols.slice()) }, a, b, ans: b.t.find((q) => q[0] === x[1])[1] };
  },
  gauges() {
    const lamps = some(seq(COLORS), 3);
    const a = { t: shuffle(lamps.map((c, i) => [c, i])) };
    const v4 = some(seq(COLORS), 4);
    const b = { r: [[1, 3, v4[0]], [4, 6, v4[1]], [7, 9, v4[2]]] };
    const g = shuffle([R(1, 3), R(4, 6), R(7, 9)]);
    const l = pick(a.t);
    return { v: { l: l[0], g, b: shuffle(v4.slice()) }, a, b, ans: b.r.find((q) => g[l[1]] >= q[0] && g[l[1]] <= q[1])[2] };
  },
  faces() {
    const all = shuffle(seq(16).map((i) => [i >> 3 & 1, i >> 2 & 1, i >> 1 & 1, i & 1]));
    const T = all[0];
    const same = (f, i, j) => f[i] === T[i] && f[j] === T[j];
    const A = all.slice(1).filter((f) => same(f, 0, 1));
    const B = all.slice(1).filter((f) => same(f, 2, 3));
    const rest = all.slice(1).filter((f) => !same(f, 0, 1) && !same(f, 2, 3));
    const f = shuffle([T, ...A.slice(0, 2), ...B.slice(0, 2), rest[0]]);
    return { v: { f }, a: { hat: T[0], gl: T[1] }, b: { mo: T[2], bow: T[3] }, ans: f.indexOf(T) };
  },
  wind() {
    const each = some([1, 2, 3], 3);
    const g = [R(1, 4), R(1, 4), R(1, 3)];
    const a = { t: [[0, each[0]], [1, each[1]]] };
    const b = { t: [[2, each[2]]], more: pick([0, 1]), by: pick([1, 2]) };
    const extra = g[b.more] > g[1 - b.more] ? b.by : 0;
    return { v: { i: shuffle(g.flatMap((n, k) => Array(n).fill(k))) }, a, b, ans: g[0] * each[0] + g[1] * each[1] + g[2] * each[2] + extra };
  },
};
export const KINDS = Object.keys(G);

const flat = (w, i) => [w.s, w.k, w.t][i];
function final() {
  const T = { s: R(0, 1), k: R(0, 1), t: R(0, 1), g: R(0, 3) };
  const w = [T];
  for (const key of ['s', 'k', 't']) w.push({ ...T, [key]: 1 - T[key], g: R(0, 3) });
  while (w.length < 6) { const x = { s: R(0, 1), k: R(0, 1), t: R(0, 1), g: R(0, 3) }; if ([0, 1, 2].some((i) => flat(x, i) !== flat(T, i))) w.push(x); }
  shuffle(w);
  const ans = w.indexOf(T);
  const not = pick([0, 1, 2, 3].filter((g) => g !== T.g));
  const side = ans < 3 ? 'l' : 'r';
  return { w, st: [...shuffle([['s', T.s], ['k', T.k], ['t', T.t]]), ['g', not], ['side', side]], ans };
}

export function makeBomb(kinds) {
  return { panels: kinds.map((k) => ({ k, ...G[k]() })), fin: final() };
}
export const make = (k) => ({ k, ...G[k]() });

const isInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const SHAPE = {
  wires: (v) => isInt(v, 0, 4), dial: (v) => isInt(v, 1, DIAL), wind: (v) => isInt(v, 1, WIND), mouse: (v) => isInt(v, 0, 15), codes: (v) => isInt(v, 0, 5), faces: (v) => isInt(v, 0, 5),
  tape: (v, q) => q.v.b.includes(v), gauges: (v, q) => q.v.b.includes(v),
  toggles: (v) => Array.isArray(v) && v.length === 5 && v.every((x) => x === 0 || x === 1),
  weights: (v) => Array.isArray(v) && v.length === 4 && new Set(v).size === 4 && v.every((x) => isInt(x, 0, 3)),
};
export const valid = (q, v) => SHAPE[q.k](v, q);
export const right = (q, v) => JSON.stringify(v) === JSON.stringify(q.ans);
export const validWire = (v) => isInt(v, 0, 5);

export function wrong(q) {
  const v = q.v;
  const other = (l) => pick(l.filter((x) => x !== q.ans));
  if (q.k === 'toggles') { const a = q.ans.slice(); a[R(0, 4)] ^= 1; return a; }
  if (q.k === 'weights') return q.ans.slice().reverse();
  return other(q.k === 'wires' ? seq(5) : q.k === 'mouse' ? seq(16) : q.k === 'codes' || q.k === 'faces' ? seq(6) : q.k === 'dial' ? seq(12).map((i) => i + 1) : q.k === 'wind' ? [q.ans - 1 || 2, q.ans + 1] : v.b);
}

export function excerpt(q, part) {
  const { k, v } = q;
  const d = q[part];
  const row = (i, x) => ({ t: d.t.filter((r) => JSON.stringify(r[i]) === JSON.stringify(x)) });
  if (k === 'dial' || k === 'mouse') return row(0, part === 'a' ? v.e : v.l);
  if (k === 'toggles') return part === 'a' ? row(0, v.c) : v.n % 2 ? { odd: d.odd } : { even: d.even };
  if (k === 'weights') return part === 'a' ? { t: d.t.filter((r) => v.p.includes(r[0])) } : d.up.includes(v.l) ? { up: [v.l] } : { down: [v.l] };
  if (k === 'tape') return part === 'a' ? row(0, v.p) : row(0, q.a.t.find((r) => JSON.stringify(r[0]) === JSON.stringify(v.p))[1]);
  if (k === 'gauges') { if (part === 'a') return row(0, v.l); const n = v.g[q.a.t.find((r) => r[0] === v.l)[1]]; return { r: d.r.filter((r) => n >= r[0] && n <= r[1]) }; }
  return d;
}
export { sum };
