import { ic as icon } from '../../shared/icons.js';

const r1 = (n) => Math.round(n * 10) / 10;
const pts = (a) => a.trim().split(/\s+/).map((p) => p.split(',').map(Number));
const mirror = (half, cx) => [...half, ...half.slice().reverse().map(([x, y]) => [2 * cx - x, y])];
const at = (p, x, y, s = 1, sx = s) => p.map(([a, b]) => [x + a * sx, y + b * s]);
const circle = (cx, cy, r, ry = r, n = 28) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * Math.PI) * r, cy + Math.sin(i / n * 2 * Math.PI) * ry]);
function smooth(p, closed = true, n = 5) {
  const out = [], L = p.length, g = (i) => (closed ? p[(i + L) % L] : p[Math.max(0, Math.min(L - 1, i))]);
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, q = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([q(0), q(1)]);
    }
  }
  if (!closed) out.push(p[L - 1]);
  return out;
}
const dOf = (p, close = true) => `M${p.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}${close ? 'z' : ''}`;
const shape = (p, a = '') => `<path d="${dOf(p)}" ${a}/>`;
const line = (p, a = '') => `<path d="${dOf(p, false)}" fill="none" ${a}/>`;
function hatch(poly, deg, gap, a = '') {
  const an = deg * Math.PI / 180, c = Math.cos(an), s = Math.sin(an);
  const q = poly.map(([x, y]) => [x * c + y * s, -x * s + y * c]);
  const ys = q.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  let d = '';
  for (let y = lo + gap / 2; y < hi; y += gap) {
    const xs = [];
    q.forEach(([x1, y1], i) => { const [x2, y2] = q[(i + 1) % q.length]; if ((y1 > y) !== (y2 > y)) xs.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1)); });
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) d += `M${r1(xs[i] * c - y * s)} ${r1(xs[i] * s + y * c)}L${r1(xs[i + 1] * c - y * s)} ${r1(xs[i + 1] * s + y * c)}`;
  }
  return `<path d="${d}" fill="none" stroke-width=".7" ${a}/>`;
}
const DARK = 'fill="var(--eg,#0b0605)"', INK = 'fill="currentColor" stroke="none"', RED = 'fill="var(--ea,#c8362f)" stroke="none"';
const half = (p, side, cx) => p.map(([x, y]) => [side < 0 ? Math.min(x, cx) : Math.max(x, cx), y]);

const WOLF = pts('0,-20 -9,-24 -15,-28 -26,-52 -33,-24 -36,-6 -43,4 -35,7 -40,18 -30,18 -31,29 -21,28 -14,39 -9,50 0,54');
const FIG = {
  wolf(x, y, s, lite) {
    const head = mirror(at(WOLF, x, y, s), x), m = (p) => [at(pts(p), x, y, s), at(pts(p), x, y, s, -s)];
    const [e1, e2] = m('-27,-40 -20,-26 -29,-14'), [b1, b2] = m('-34,-2 -10,2 -8,24 -20,20 -30,14'), [i1, i2] = m('-26,-7 -17,-4 -8,5 -17,4');
    const muzzle = at(pts('-9,8 0,2 9,8 13,26 7,30 0,33 -7,30 -13,26'), x, y, s), jaw = at(pts('-13,28 -6,33 0,36 6,33 13,28 9,45 0,50 -9,45'), x, y, s);
    return shape(head, DARK) + (lite ? '' : hatch(e1, 60, 2.2) + hatch(e2, 120, 2.2) + hatch(b1, 28, 2.2) + hatch(b2, 152, 2.2) + hatch(at(pts('-15,-27 0,-19 15,-27 9,-4 0,1 -9,-4'), x, y, s), 90, 2.4) + hatch(muzzle, 90, 2, 'opacity=".7"'))
      + shape(jaw, RED) + shape(at(pts('-11,29 -8,31.500 -8,40'), x, y, s), INK) + shape(at(pts('11,29 8,31.500 8,40'), x, y, s), INK) + shape(at(pts('-5,33 -2,34.500 -3,39'), x, y, s), INK) + shape(at(pts('5,33 2,34.500 3,39'), x, y, s), INK) + shape(at(pts('-7,46 -5,38 -3,48'), x, y, s), INK) + shape(at(pts('7,46 5,38 3,48'), x, y, s), INK)
      + shape(i1, RED) + shape(i2, RED) + shape(at(pts('-7,18 0,15 7,18 4,24 0,27 -4,24'), x, y, s), INK) + line(at(pts('0,26 0,34'), x, y, s))
      + (lite ? '' : line(at(pts('-30,-12 -18,-9 -7,1'), x, y, s), 'stroke-width="1.600"') + line(at(pts('30,-12 18,-9 7,1'), x, y, s), 'stroke-width="1.600"'));
  },
  vill(x, y, s, lite) {
    const roof = at(pts('-20,-24 0,-40 20,-24'), x, y, s), glass = at(pts('-16,-22 16,-22 20,26 -20,26'), x, y, s), base = at(pts('-24,26 24,26 22,36 -22,36'), x, y, s);
    const fl = smooth(at(pts('0,-12 6,2 9,12 6,20 0,23 -6,20 -9,12 -5,4'), x, y, s)), core = smooth(at(pts('0,4 4,13 0,20 -4,13'), x, y, s));
    return line(smooth(at(pts('-16,-28 -14,-50 0,-57 14,-50 16,-28'), x, y, s), false), 'stroke-width="1.600"') + shape(roof, DARK) + shape(glass, DARK) + shape(base, DARK)
      + (lite ? '' : hatch(roof, 35, 2.2) + hatch(base, 90, 2.4) + hatch(half(glass, -1, x - 11 * s), 90, 1.8) + hatch(half(glass, 1, x + 11 * s), 90, 1.8))
      + shape(fl, INK) + shape(core, DARK) + line(at(pts('-7,-22 -9,26'), x, y, s)) + line(at(pts('7,-22 9,26'), x, y, s));
  },
  seer(x, y, s, lite) {
    const eye = [...smooth(at(pts('-46,0 -22,-20 0,-26 22,-20 46,0'), x, y, s), false), ...smooth(at(pts('46,0 22,17 0,22 -22,17 -46,0'), x, y, s), false)];
    const lash = [-60, -36, -12, 12, 36, 60].map((d) => { const a = (d - 90) * Math.PI / 180; return line([[x + Math.cos(a) * 34 * s, y + Math.sin(a) * 34 * s], [x + Math.cos(a) * 48 * s, y + Math.sin(a) * 48 * s]]); }).join('');
    const tear = smooth(at(pts('0,30 5,44 0,51 -5,44'), x, y, s));
    return shape(eye, DARK) + (lite ? '' : hatch(half(eye, -1, x - 20 * s), 20, 2) + hatch(half(eye, 1, x + 20 * s), 160, 2)) + shape(circle(x, y - 2 * s, 19 * s), DARK)
      + (lite ? '' : Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return line([[x + Math.cos(a) * 9 * s, y - 2 * s + Math.sin(a) * 9 * s], [x + Math.cos(a) * 18 * s, y - 2 * s + Math.sin(a) * 18 * s]], 'stroke-width=".8"'); }).join(''))
      + shape(smooth(at(pts('0,-17 5,-2 0,13 -5,-2'), x, y, s)), INK) + lash + shape(tear, INK);
  },
  witch(x, y, s, lite) {
    const flask = (dx, rot, col) => {
      const c = Math.cos(rot), n = Math.sin(rot), T = (p) => p.map(([a, b]) => [x + (dx + a * c - b * n) * s, y + (a * n + b * c) * s]);
      const body = T([...pts('-6,-26 -6,-6'), ...smooth(pts('-6,-6 -18,8 -20,24 -10,36 10,36 20,24 18,8 6,-6'), false), ...pts('6,-26')]), liq = T([...smooth(pts('-19,14 -20,24 -10,35 10,35 20,24 19,14'), false)]);
      return shape(body, DARK) + shape(liq, `fill="${col}" stroke="none"`) + (lite ? '' : hatch(liq, 90 + rot * 57, 2.2, 'stroke="#0b0605" opacity=".55"')) + shape(T(pts('-8,-26 8,-26 8,-31 -8,-31')), DARK) + shape(T(pts('-5,-31 5,-31 4,-40 -4,-40')), INK) + line(T(pts('-12,10 -14,22')), 'stroke-width="1.600"');
    };
    return flask(-21, -.16, 'var(--e1,#6f9a3a)') + flask(21, .16, 'var(--e2,#a8202c)');
  },
  hunter(x, y, s, lite) {
    const gun = (k) => { const T = (p) => p.map(([a, b]) => [x + a * k * s, y + b * s]); const stock = T(pts('40,50 47,43 22,14 17,20')); return line(T(pts('20,17 -44,-46')), 'stroke-width="3"') + line(T(pts('20,17 -44,-46')), 'stroke="#0b0605" stroke-width="1"') + shape(stock, DARK) + (lite ? '' : hatch(stock, k > 0 ? 45 : 135, 1.8)); };
    const ant = (k) => ['-7,-12 -16,-26 -30,-32 -38,-46 -36,-58', '-20,-28 -20,-44 -14,-54', '-33,-38 -46,-40 -50,-50', '-12,-20 -6,-34 -6,-42'].map((p) => line(smooth(at(pts(p), x, y, s, s * k), false), 'stroke-width="2.600"')).join('');
    const skull = smooth(mirror(at(pts('0,-18 -10,-15 -15,-5 -13,6 -8,16 -7,34 -4,40 0,41'), x, y, s), x), true, 3);
    const eye = (k) => shape(smooth(at(pts('-12,-3 -5,-2 -5,5 -10,6'), x, y, s, s * k)), INK);
    return gun(1) + gun(-1) + ant(1) + ant(-1) + shape(skull, DARK) + (lite ? '' : hatch(half(skull, -1, x - 7 * s), 0, 1.8) + hatch(half(skull, 1, x + 7 * s), 0, 1.8)) + eye(1) + eye(-1) + shape(at(pts('0,24 -4,35 0,32 4,35'), x, y, s), INK);
  },
  guard(x, y, s, lite) {
    const sh = [...smooth(at(pts('0,-32 14,-27 32,-28'), x, y, s), false), ...smooth(at(pts('32,-28 32,0 22,26 0,44'), x, y, s), false), ...smooth(at(pts('0,44 -22,26 -32,0 -32,-28'), x, y, s), false), ...smooth(at(pts('-32,-28 -14,-27 0,-32'), x, y, s), false)];
    const inn = sh.map(([a, b]) => [x + (a - x) * .82, y + 3 * s + (b - y - 3 * s) * .82]);
    return shape(at(pts('-3,-34 -3,-58 3,-58 3,-34'), x, y, s), DARK) + shape(circle(x, y - 60 * s, 4.5 * s), DARK) + line(at(pts('-18,-39 18,-39'), x, y, s), 'stroke-width="3.500"') + shape(at(pts('-4,42 4,42 0,62'), x, y, s), DARK)
      + shape(sh, DARK) + (lite ? '' : hatch(half(inn, 1, x), 45, 2.2) + hatch(half(inn, -1, x), 0, 3, 'opacity=".55"')) + shape(inn, 'fill="none"') + shape(circle(x, y - 6 * s, 9 * s), DARK) + shape(circle(x, y - 6 * s, 4.5 * s), INK) + shape(at(pts('-3,-5 3,-5 6,14 -6,14'), x, y, s), INK);
  },
  sheep(x, y, s) {
    const horn = (k) => line(smooth(at(pts('-12,-22 -30,-34 -46,-20 -44,2 -30,8 -24,-4 -32,-10'), x, y, s, s * k), false), 'stroke-width="6"');
    return horn(1) + horn(-1) + shape(smooth(mirror(at(pts('0,-26 -14,-22 -18,-4 -12,24 -7,40 0,44'), x, y, s), x), true, 4), INK) + shape(at(pts('-12,0 -5,3 -6,8 -11,6'), x, y, s), DARK) + shape(at(pts('12,0 5,3 6,8 11,6'), x, y, s), DARK);
  },
  idiot(x, y, s, lite) {
    const L = smooth(at(pts('-22,0 -24,-22 -44,-26 -48,-6 -46,6 -40,-6 -34,-8 -26,8'), x, y, s)), R = L.map(([a, b]) => [2 * x - a, b]);
    const M = [...smooth(at(pts('-24,4 -18,-24 0,-52 18,-24 24,4'), x, y, s), false)], face = smooth(at(pts('-22,2 0,-3 22,2 22,20 13,38 0,46 -13,38 -22,20'), x, y, s));
    const bell = (a, b) => shape(circle(x + a * s, y + b * s, 4.5 * s), INK);
    return shape(L, DARK) + shape(R, DARK) + shape(M, DARK) + (lite ? '' : hatch(L, 60, 2.2) + hatch(R, 120, 2.2) + hatch(half(M, -1, x), 90, 2.4)) + bell(-46, 9) + bell(46, 9) + bell(0, -55) + shape(face, DARK) + (lite ? '' : hatch(half(face, 1, x + 9 * s), 0, 1.9))
      + shape(at(pts('-15,12 -9,8 -4,13 -9,15'), x, y, s), INK) + shape(at(pts('15,12 9,8 4,13 9,15'), x, y, s), INK) + line(smooth(at(pts('-14,25 -7,33 0,35 7,33 14,25'), x, y, s), false), 'stroke-width="2.200"') + line(at(pts('-9,17 -9,24'), x, y, s), 'stroke="var(--ea,#c8362f)" stroke-width="2"');
  },
};

const BOMBP = (x, y, s, lite) => {
  const b = circle(x, y, 30 * s, 30 * s, 40), lo = b.map(([a, c]) => [a, Math.max(c, y + 4 * s + (a - x) * -.45)]);
  return shape(b, DARK) + (lite ? '' : hatch(lo, 28, 2.6) + hatch(circle(x + 8 * s, y + 10 * s, 19 * s), 118, 3, 'opacity=".5"')) + shape(at(pts('-9,-28 9,-28 8,-37 -8,-37'), x, y, s), DARK) + line(smooth(at(pts('0,-37 2,-46 14,-50 22,-42'), x, y, s), false), 'stroke-width="2.400"')
    + [0, 60, 120, 180, 240, 300].map((d) => { const a = d * Math.PI / 180; return line([[x + 24 * s + Math.cos(a) * 3 * s, y - 40 * s + Math.sin(a) * 3 * s], [x + 24 * s + Math.cos(a) * 8 * s, y - 40 * s + Math.sin(a) * 8 * s]], 'stroke="var(--ea,#c8362f)" stroke-width="2"'); }).join('') + line(smooth(at(pts('-19,-8 -14,-17 -6,-21'), x, y, s), false), 'stroke-width="2.200"');
};
const svg = (s, cls = 'g-img', box = '0 0 100 100') => `<svg class="${cls}" viewBox="${box}" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${s}</svg>`;

const crown = [...pts('24,42 27,20'), ...smooth(pts('27,20 38,13 50,19 62,13 73,20'), false), ...pts('76,42')];
const brim = smooth(pts('4,46 26,40 50,44 74,40 96,46 74,56 50,58 26,56'));
const face = pts('27,55 73,55 67,80 50,92 33,80');
const nib = pts('50,92 34,56 38,36 62,36 66,56');
const candle = pts('37,46 63,46 63,86 37,86');
const flame = smooth(pts('50,8 58,24 59,33 50,40 41,33 43,24'));
const prof = [...smooth(pts('42,12 24,10 9,24 9,42 16,56 14,72'), false), ...pts('34,82 36,70'), ...smooth(pts('36,70 45,68 44,60'), false), ...pts('46,56 43,53 46,49 44,46'), ...smooth(pts('44,46 48,43 45,34 45,22 42,12'), false)];
const profR = prof.map(([x, y]) => [100 - x, y + 6]);

export const GART = {
  undercover: svg(shape(face, DARK) + hatch(face, 0, 2.2) + shape(pts('33,62 46,65 44,68 34,66'), RED) + shape(pts('67,62 54,65 56,68 66,66'), RED) + shape(pts('30,82 50,95 70,82 88,92 88,100 12,100 12,92'), DARK) + shape(crown, DARK) + hatch(half(crown, 1, 50), 60, 2.4) + shape(pts('24,42 25.500,33 74.500,33 76,42'), INK) + shape(brim, DARK) + hatch(brim.map(([x, y]) => [x, Math.max(y, 50)]), 0, 1.8)),
  draw: svg(shape(nib, DARK) + hatch(half(nib, 1, 51), 60, 2.4) + shape(pts('36,36 64,36 62,8 38,8'), DARK) + hatch(pts('52,34 63,34 61,9 52,9'), 90, 2) + line(pts('50,88 50,62')) + shape(circle(50, 58, 4), INK) + line(smooth(pts('10,94 26,88 38,95 50,92 64,97 90,90'), false), 'stroke-width="2.200"')),
  bomb: svg(BOMBP(48, 61, 1.12)),
  truth: svg(shape(candle, DARK) + hatch(half(candle, 1, 52), 90, 2.2) + line(smooth(pts('37,46 40,56 43,50 46,64 49,50 63,46'), false)) + shape(pts('22,86 78,86 72,94 28,94'), DARK) + hatch(pts('24,87 76,87 72,93 28,93'), 90, 2.6) + shape(flame, INK) + shape(smooth(pts('50,24 53,32 50,37 47,32')), DARK) + line(pts('50,38 50,46')) + [-62, -31, 31, 62].map((d) => { const a = (d - 90) * Math.PI / 180; return line([[50 + Math.cos(a) * 24, 28 + Math.sin(a) * 24], [50 + Math.cos(a) * 34, 28 + Math.sin(a) * 34]]); }).join('')),
  meld: svg(shape(prof, DARK) + hatch(prof.map(([x, y]) => [Math.min(x, 26), y]), 90, 2.2) + shape(profR, INK) + line(smooth(pts('30,26 22,30 24,38 32,38 34,32'), false), 'stroke-width="1.600"') + line(smooth(pts('70,32 78,36 76,44 68,44 66,38'), false), 'stroke="#0b0605" stroke-width="1.600"')),
  wolf: svg(line(smooth(pts('80,12 95,34 92,62 74,84'), false), 'stroke-width="2"') + FIG.wolf(48, 50, .92)),
};

export function roleArt(r) {
  const cx = 60, cy = 74, rays = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), m = Math.min(Math.abs(50 / (c || 1e-6)), Math.abs((s < 0 ? 62 : 66) / (s || 1e-6))); return `M${r1(cx + c * 56)} ${r1(cy + s * 56)}L${r1(cx + c * m)} ${r1(cy + s * m)}`; }).filter((d) => { const [a, b] = d.slice(1).split('L').map((q) => q.split(' ').map(Number)); return Math.hypot(b[0] - cx, b[1] - cy) > Math.hypot(a[0] - cx, a[1] - cy) + 2; }).join('');
  const halo = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * 2 * Math.PI, o = i % 5 ? 51 : 47; return `M${r1(cx + Math.cos(a) * o)} ${r1(cy + Math.sin(a) * o)}L${r1(cx + Math.cos(a) * 53)} ${r1(cy + Math.sin(a) * 53)}`; }).join('');
  const corner = [[8, 8, 1, 1], [112, 8, -1, 1], [8, 144, 1, -1], [112, 144, -1, -1]].map(([x, y, a, b]) => `M${x + 14 * a} ${y}Q${x + 13 * a} ${y + 13 * b} ${x} ${y + 14 * b}`).join('');
  return svg(`<path d="M4 4h112v144H4z"/><path d="M8 8h104v136H8z" stroke-width=".7"/><path d="${rays}" stroke-width=".7" opacity=".55"/><path d="${halo}" stroke-width=".8" opacity=".8"/><path d="${corner}" stroke-width=".8"/>${(FIG[r] || FIG.vill)(cx, cy + (r === 'wolf' ? 0 : 1), .86)}`, 'role-art', '0 0 120 152');
}
export const roleFig = (r) => svg((FIG[r] || FIG.vill)(50, 50, .92), 'rf', '0 0 100 100');
export const roleGlyph = (r) => svg((FIG[r] || FIG.vill)(50, 50, .8, true), 'rg', '0 0 100 100');
export const claws = (cls = 'claws') => `<svg class="${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M20 2C27 28 28 55 12 97 34 62 36 30 20 2z"/><path d="M47 0C56 30 57 60 40 100 64 66 65 28 47 0z"/><path d="M76 3C84 32 84 60 69 96 91 64 92 30 76 3z"/></svg>`;

const RPS = {
  r: () => { const o = pts('14,64 22,36 44,20 70,26 88,50 84,74 58,86 28,82'); return shape(o, DARK) + hatch(pts('44,20 70,26 88,50 62,54'), 60, 2.6) + hatch(pts('62,54 88,50 84,74 58,86'), 20, 2) + line(pts('14,64 40,58 62,54 88,50')) + line(pts('44,20 40,58 28,82')) + line(pts('62,54 58,86')); },
  p: () => { const o = pts('22,12 64,12 80,28 80,90 22,90'); return shape(o, DARK) + shape(pts('64,12 64,28 80,28'), DARK) + hatch(pts('64,12 64,28 80,28'), 45, 2) + [40, 50, 60, 70, 80].map((y, i) => line([[31, y], [i === 4 ? 54 : 71, y]])).join('') + line(pts('31,28 54,28'), 'stroke-width="2.200"'); },
  s: () => shape(pts('47,54 24,8 30,8 56,50'), DARK) + shape(pts('53,54 76,8 70,8 44,50'), DARK) + hatch(pts('53,54 76,8 70,8 48,48'), 60, 2) + shape(smooth(pts('46,54 38,60 24,62 18,76 26,90 40,86 46,72 53,58')), DARK) + shape(smooth(pts('54,54 62,60 76,62 82,76 74,90 60,86 54,72 47,58')), DARK) + shape(circle(31, 76, 8, 9), DARK) + shape(circle(69, 76, 8, 9), DARK) + shape(circle(50, 52, 2.4), INK),
};
export const RPS_ART = Object.fromEntries(Object.entries(RPS).map(([k, f]) => [k, svg(f())]));

const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const die = (n, cls = '') => `<span class="die ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n]?.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
export const ic = icon;
