export const INKS = ['#1b1b1f', '#ffffff', '#e5383b', '#ff8c1a', '#ffd60a', '#38b000', '#00a5cf', '#3a0ca3', '#9d4edd', '#8d5524', '#ff8fab', '#7b848d'];
export const PENS = [5, 12, 30];
export const PAPER = '#fbf3df';
export const W = 1000;
export const H = 750;
export const MAX_INK = 14000;
const AB = '!#$%&()*+,-./0123456789:<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuvwxyz{|}';
const HALF = 43;
const VALID = new RegExp(`^[${AB.replace(/[\\\]^-]/g, '\\$&')}~;]*$`);

const put = (v) => (Math.abs(v) <= HALF ? AB[v + HALF] : `~${AB[Math.floor((v + 1100) / 87)]}${AB[(v + 1100) % 87]}`);
function thin(p, tol = 1.6) {
  const n = p.length / 2;
  if (n < 3) return p;
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = p[a * 2]; const ay = p[a * 2 + 1];
    const dx = p[b * 2] - ax; const dy = p[b * 2 + 1] - ay;
    const len = Math.hypot(dx, dy) || 1;
    let far = 0; let at = 0;
    for (let i = a + 1; i < b; i++) {
      const px = p[i * 2] - ax; const py = p[i * 2 + 1] - ay;
      const d = dx || dy ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py);
      if (d > far) { far = d; at = i; }
    }
    if (far > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(p[i * 2], p[i * 2 + 1]);
  return out;
}
export function pack(segs, tol) {
  return segs.map((s) => {
    const p = s.f || !tol ? s.p : thin(s.p, tol);
    let x = 0; let y = 0;
    let out = AB[s.c] + AB[s.f ? 9 : s.w];
    for (let i = 0; i < p.length; i += 2) { out += put(p[i] - x) + put(p[i + 1] - y); x = p[i]; y = p[i + 1]; }
    return out;
  }).join(';');
}
export function packed(segs, cap = MAX_INK) {
  for (const tol of [1.6, 3, 5, 9, 16]) { const s = pack(segs, tol); if (s.length <= cap) return s; }
  return pack(segs.slice(0, 60), 20).slice(0, cap).replace(/;[^;]*$/, '');
}
export const goodInk = (v) => typeof v === 'string' && v.length <= MAX_INK && VALID.test(v);
export function unpack(str) {
  return String(str || '').split(';').filter((x) => x.length >= 4).map((x) => {
    const c = Math.max(0, Math.min(INKS.length - 1, AB.indexOf(x[0])));
    const w = AB.indexOf(x[1]);
    const p = [];
    let i = 2;
    let last = [0, 0];
    const get = () => { if (x[i] === '~') { const v = AB.indexOf(x[i + 1]) * 87 + AB.indexOf(x[i + 2]) - 1100; i += 3; return v; } return AB.indexOf(x[i++]) - HALF; };
    while (i < x.length) { const dx = get(); if (i >= x.length) break; const dy = get(); last = [last[0] + dx, last[1] + dy]; p.push(...last); }
    return w === 9 ? { f: 1, c, p: p.slice(0, 2) } : { c, w: Math.max(0, Math.min(2, w)), p };
  }).filter((s) => s.p.length >= 2 && s.p.every(Number.isFinite));
}
