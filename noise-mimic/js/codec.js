const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
export const RATE = 16000;
export const MAX_MS = 3000;
export const MAX_LEN = 33000;

function machine() {
  let p = 0;
  let i = 0;
  return (code) => {
    const st = STEP[i];
    let d = st >> 3;
    if (code & 4) d += st;
    if (code & 2) d += st >> 1;
    if (code & 1) d += st >> 2;
    p = Math.max(-32768, Math.min(32767, p + (code & 8 ? -d : d)));
    i = Math.max(0, Math.min(88, i + MOVE[code & 7]));
    return p;
  };
}
export function encode(f) {
  const n = Math.min(f.length, (RATE * MAX_MS) / 1000) & ~1;
  const out = new Uint8Array(n / 2);
  let p = 0;
  let i = 0;
  const run = machine();
  for (let k = 0; k < n; k++) {
    const x = Math.max(-32768, Math.min(32767, Math.round(f[k] * 32767)));
    let d = x - p;
    let st = STEP[i];
    let c = d < 0 ? 8 : 0;
    d = Math.abs(d);
    if (d >= st) { c |= 4; d -= st; }
    st >>= 1;
    if (d >= st) { c |= 2; d -= st; }
    st >>= 1;
    if (d >= st) c |= 1;
    p = run(c);
    i = Math.max(0, Math.min(88, i + MOVE[c & 7]));
    out[k >> 1] |= k & 1 ? c << 4 : c;
  }
  let s = '';
  for (let k = 0; k < out.length; k += 8192) s += String.fromCharCode(...out.subarray(k, k + 8192));
  return btoa(s);
}
export function decode(b64) {
  const s = atob(b64);
  const f = new Float32Array(s.length * 2);
  const run = machine();
  for (let k = 0; k < s.length; k++) { const b = s.charCodeAt(k); f[k * 2] = run(b & 15) / 32768; f[k * 2 + 1] = run(b >> 4) / 32768; }
  return f;
}
export const valid = (d) => typeof d === 'string' && d.length >= 400 && d.length <= MAX_LEN && d.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(d);

export function resample(f, from, to = RATE) {
  if (from === to) return f;
  const k = from / to;
  const out = new Float32Array(Math.floor(f.length / k));
  for (let i = 0; i < out.length; i++) {
    const a = i * k;
    if (k <= 1) { const j = Math.floor(a); out[i] = f[j] + ((f[j + 1] ?? f[j]) - f[j]) * (a - j); continue; }
    const b = Math.min(f.length, a + k);
    let sum = 0;
    let w = 0;
    for (let j = Math.floor(a); j < b; j++) { const q = Math.min(j + 1, b) - Math.max(j, a); sum += f[j] * q; w += q; }
    out[i] = w ? sum / w : 0;
  }
  return out;
}
export function tidy(f, rate = RATE) {
  const w = Math.round(rate * 0.02);
  const e = [];
  let mean = 0;
  for (const x of f) mean += x;
  mean /= f.length || 1;
  let peak = 0;
  for (let i = 0; i + w <= f.length; i += w) { let s = 0; for (let j = i; j < i + w; j++) { const x = f[j] - mean; s += x * x; peak = Math.max(peak, Math.abs(x)); } e.push(Math.sqrt(s / w)); }
  const top = Math.max(0, ...e);
  if (top < 0.006) return null;
  const gate = Math.max(0.003, top * 0.06);
  let a = e.findIndex((x) => x > gate);
  let b = e.length - 1;
  while (b > a && e[b] <= gate) b--;
  a = Math.max(0, a - 3) * w;
  b = Math.min(f.length, (b + 6) * w);
  if (b - a < rate * 0.25) b = Math.min(f.length, a + Math.round(rate * 0.25));
  const loud = e.filter((x) => x > gate);
  const rms = Math.sqrt(loud.reduce((s, x) => s + x * x, 0) / loud.length);
  const g = Math.min(12, 0.2 / rms, 0.97 / peak);
  const out = new Float32Array(b - a);
  const fade = Math.round(rate * 0.008);
  for (let i = 0; i < out.length; i++) out[i] = (f[a + i] - mean) * g * Math.min(1, i / fade, (out.length - i) / fade);
  return out;
}
export function peaks(f, n = 40) {
  const out = [];
  const w = f.length / n;
  for (let i = 0; i < n; i++) { let s = 0; const a = Math.floor(i * w); const b = Math.max(a + 1, Math.floor((i + 1) * w)); for (let j = a; j < b; j++) s += f[j] * f[j]; out.push(Math.sqrt(s / (b - a))); }
  const top = Math.max(1e-6, ...out);
  return out.map((x) => Math.max(0.06, Math.min(1, x / top)));
}
function shape(f) {
  const n = 32;
  const w = Math.floor(f.length / n);
  const e = [];
  const z = [];
  for (let i = 0; i < n; i++) { let s = 0; let c = 0; for (let j = i * w + 1; j < (i + 1) * w; j++) { s += f[j] * f[j]; if (f[j] > 0 !== f[j - 1] > 0) c++; } e.push(Math.log(1e-5 + s / w)); z.push(Math.log(1 + c / w * 200)); }
  return [e, z];
}
const corr = (a, b) => { const m = (x) => x.reduce((p, q) => p + q, 0) / x.length; const ma = m(a); const mb = m(b); let s = 0; let p = 0; let q = 0; a.forEach((x, i) => { s += (x - ma) * (b[i] - mb); p += (x - ma) ** 2; q += (b[i] - mb) ** 2; }); return p && q ? s / Math.sqrt(p * q) : 0; };
export function alike(a, b) {
  const [e1, z1] = shape(a);
  const [e2, z2] = shape(b);
  const tone = 1 - Math.min(1, z1.reduce((s, x, i) => s + Math.abs(x - z2[i]), 0) / z1.length / 1.6);
  const len = Math.min(a.length, b.length) / Math.max(a.length, b.length);
  return Math.round(Math.max(1, Math.min(99, 12 + 38 * Math.max(0, corr(e1, e2)) + 34 * tone + 16 * len)));
}
export function silly(f, seed) {
  const r = (k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const rate = 0.62 + r(1) * 0.95;
  const n = Math.min(RATE * 3, Math.floor(f.length / rate));
  const out = new Float32Array(n);
  const wob = 3 + r(2) * 9;
  const deep = r(3) * 0.5;
  const drive = 1.5 + r(4) * 4;
  let lp = 0;
  const k = 0.22 + r(5) * 0.35;
  for (let i = 0; i < n; i++) {
    const a = (i + Math.sin((i / RATE) * wob * 6.28) * 26) * rate;
    const j = Math.max(0, Math.min(f.length - 2, Math.floor(a)));
    const x = f[j] + (f[j + 1] - f[j]) * (a - Math.floor(a));
    lp += (Math.tanh(x * drive) - lp) * k;
    out[i] = lp * (1 - deep + deep * Math.sin((i / RATE) * wob * 6.28));
  }
  return tidy(out) || out;
}
