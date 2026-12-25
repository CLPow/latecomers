export const MIN_A = 5;
export const MAX_A = 8;
const cache = {};
const pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
export function geo(A) {
  if (cache[A]) return cache[A];
  const N = 13 * A;
  const end = N - 2;
  const home = N + 4;
  const step = (Math.PI * 2) / A;
  const apo = 1.5 / Math.tan(step / 2);
  const own = (p) => p >= 2 && p <= end && p % A === 2;
  const near = (x) => 2 + A * Math.round((x - 2) / A);
  const f0 = near(N / 3);
  const f1 = f0 + A * Math.round(20 / A);
  const base = (c) => (8 + 13 * c) % N;
  const idx = (c, p) => (base(c) + p) % N;
  const tint = (i) => { for (let c = 0; c < A; c++) if ((((i - base(c)) % A) + A) % A === 2) return c; return 0; };
  const axis = (c, view = 0) => Math.PI / 2 + (c - view) * step;
  const local = (c, u, v, view) => { const a = axis(c, view); const [x, y] = pol(apo + v + 0.5, a); return [x - Math.sin(a) * u, y + Math.cos(a) * u]; };
  const cell = (i, view = 0) => { const c = Math.floor(i / 13); const k = i % 13; return k < 6 ? local(c, -1, k, view) : k === 6 ? local(c, 0, 5, view) : local(c, 1, 12 - k, view); };
  const R = apo + 6;
  const hr = Math.min(1.85, (R - 0.8) * Math.sin(step / 2) - 1.62);
  const half = Math.max(R + 0.3, R - 0.8 + hr + 0.25);
  const hangar = (c, view = 0) => pol(R - 0.8, axis(c, view) + step / 2);
  const at = (c, p, view = 0) => { if (p < 0) return hangar(c, view); if (p <= end) return cell(idx(c, p), view); if (p < home) return local(c, 0, end + 5 - p, view); return pol(apo * 0.55, axis(c, view)); };
  return (cache[A] = { A, N, end, home, step, apo, R, hr, half, f0, f1, own, base, idx, tint, axis, cell, hangar, at });
}
export const armsFor = (n) => Math.max(MIN_A, Math.min(MAX_A, n));
export const airport = (p) => Math.floor(p / 13) * 13;
export function safeAt(G, c, p) { return p > G.end || G.idx(c, p) % 13 === 8; }

export function hitsAt(G, R, colors, planes, me, p) {
  if (!R.hits || p < 0 || safeAt(G, colors[me], p)) return [];
  const i = G.idx(colors[me], p);
  const by = {};
  planes.forEach((row, k) => { if (colors[k] !== colors[me]) row.forEach((q, j) => { if (q >= 0 && q <= G.end && G.idx(colors[k], q) === i) (by[colors[k]] ||= []).push([k, j]); }); });
  return Object.values(by).filter((x) => x.length === 1).flat().map(([k, j]) => [k, j, airport(planes[k][j])]);
}
export function route(G, R, colors, planes, me, j, roll) {
  const from = planes[me][j];
  if (from >= G.home) return null;
  const legs = [];
  const gone = new Set();
  const land = (k, to) => { const hits = hitsAt(G, R, colors, planes, me, to).filter(([a, b]) => !gone.has(a + ':' + b)); hits.forEach(([a, b]) => gone.add(a + ':' + b)); legs.push({ k, to, hits }); };
  if (from < 0) { if (!R.launch.includes(roll)) return null; land('launch', 0); return legs; }
  let p = from + roll;
  if (p > G.home) { p = 2 * G.home - p; legs.push({ k: 'hop', to: G.home, hits: [] }); land('bounce', p); return legs; }
  land('hop', p);
  if (!R.jump || !G.own(p)) return legs;
  const fly = () => { p = G.f1; land('fly', p); };
  const jump = () => { const to = Math.min(G.end, p + G.A * R.leaps); if (to !== p) { p = to; land('jump', p); return true; } return false; };
  if (R.fly && p === G.f0) { fly(); jump(); } else if (jump() && R.fly && p === G.f0) fly();
  return legs;
}
const DUR = { launch: 620, fly: 1500, jump: 380, bounce: 420 };
export const legTime = (legs, from) => legs.map((l, i) => (l.k === 'hop' && from >= 0 && !i ? Math.abs(l.to - from) * 95 : l.k === 'bounce' ? 420 : DUR[l.k]) + 60);
