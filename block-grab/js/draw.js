import { ORI, cellsAt } from './pieces.js';

export const TINT = ['#3f74f2', '#f3bd1c', '#e2432f', '#1f9e63'];
const LITE = ['#a9c4ff', '#ffe99a', '#ffab9d', '#93ecbd'];
const DARK = ['#0f2c7d', '#7c5600', '#7a1409', '#064a2a'];
const MARK = [(x, y, r) => `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`, (x, y, r) => `M${x - r},${y + r}L${x},${y - r}L${x + r},${y + r}Z`, (x, y, r) => `M${x - r},${y}H${x + r}M${x},${y - r}V${y + r}`, (x, y, r) => `M${x - r},${y - r}H${x + r}V${y + r}H${x - r}Z`];
const solidMark = (k) => k !== 2;
export const markSvg = (k) => `<svg class="mk" viewBox="0 0 20 20" aria-hidden="true"><rect width="20" height="20" rx="3" fill="${TINT[k]}"/><path d="${MARK[k](10, 10, 4.6)}" fill="${solidMark(k) ? DARK[k] : 'none'}" stroke="${DARK[k]}" stroke-width="${solidMark(k) ? 0 : 3.4}"/></svg>`;

export function pieceSvg(id, o, k, big = 5) {
  const { cells, w, h } = ORI[id][o];
  const has = new Set(cells.map((c) => c.join()));
  const ox = (big - w) / 2;
  const oy = (big - h) / 2;
  const body = cells.map(([x, y]) => {
    const X = (x + ox) * 10;
    const Y = (y + oy) * 10;
    const e = [!has.has(`${x},${y - 1}`) && `M${X},${Y}h10`, !has.has(`${x},${y + 1}`) && `M${X},${Y + 10}h10`, !has.has(`${x - 1},${y}`) && `M${X},${Y}v10`, !has.has(`${x + 1},${y}`) && `M${X + 10},${Y}v10`].filter(Boolean).join('');
    return `<rect x="${X}" y="${Y}" width="10.2" height="10.2" fill="${TINT[k]}"/><path d="${MARK[k](X + 5, Y + 5, 2.1)}" fill="${solidMark(k) ? DARK[k] : 'none'}" stroke="${DARK[k]}" stroke-width="${solidMark(k) ? 0 : 1.5}" opacity=".75"/><path d="${e}" stroke="${LITE[k]}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`;
  }).join('');
  return `<svg viewBox="-1 -1 ${big * 10 + 2} ${big * 10 + 2}" aria-hidden="true">${body}</svg>`;
}

export function paint(g, m, w, cs, { alpha = 1, lit = 0, bad = false, dx = 0, dy = 0, scale = 1, ghost = false } = {}) {
  const [k, id, o, at] = m;
  const p = ORI[id][o];
  const own = new Set(p.cells.map((c) => c.join()));
  g.save();
  g.globalAlpha = alpha;
  const px = (at % w) * cs + dx;
  const py = Math.floor(at / w) * cs + dy;
  if (scale !== 1) { const cx = px + p.w * cs / 2; const cy = py + p.h * cs / 2; g.translate(cx, cy); g.scale(scale, scale); g.translate(-cx, -cy); }
  g.fillStyle = bad ? '#5d2b2b' : TINT[k];
  if (lit) { g.shadowColor = LITE[k]; g.shadowBlur = cs * 0.7 * lit; }
  for (const [x, y] of p.cells) g.fillRect(px + x * cs, py + y * cs, cs + 0.4, cs + 0.4);
  g.shadowBlur = 0;
  if (lit) { g.globalAlpha = alpha * lit * 0.5; g.fillStyle = LITE[k]; for (const [x, y] of p.cells) g.fillRect(px + x * cs, py + y * cs, cs + 0.4, cs + 0.4); g.globalAlpha = alpha; }
  g.strokeStyle = g.fillStyle = bad ? '#ff9a8a' : DARK[k];
  g.lineWidth = Math.max(1, cs * 0.14);
  g.beginPath();
  const r = cs * 0.2;
  const path = new Path2D(p.cells.map(([x, y]) => (bad ? `M${px + (x + 0.3) * cs},${py + (y + 0.3) * cs}l${cs * 0.4},${cs * 0.4}m0,${-cs * 0.4}l${-cs * 0.4},${cs * 0.4}` : MARK[k](px + (x + 0.5) * cs, py + (y + 0.5) * cs, r))).join(''));
  const a0 = g.globalAlpha;
  g.globalAlpha = a0 * 0.62;
  if (bad || !solidMark(k)) g.stroke(path); else g.fill(path);
  g.globalAlpha = a0;
  const edge = (side, col, lw) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    const q = lw / 2;
    for (const [x, y] of p.cells) {
      const X = px + x * cs;
      const Y = py + y * cs;
      if (side === 0) { if (!own.has(`${x},${y - 1}`)) { g.moveTo(X, Y + q); g.lineTo(X + cs, Y + q); } if (!own.has(`${x - 1},${y}`)) { g.moveTo(X + q, Y); g.lineTo(X + q, Y + cs); } } else { if (!own.has(`${x},${y + 1}`)) { g.moveTo(X, Y + cs - q); g.lineTo(X + cs, Y + cs - q); } if (!own.has(`${x + 1},${y}`)) { g.moveTo(X + cs - q, Y); g.lineTo(X + cs - q, Y + cs); } }
    }
    g.stroke();
  };
  edge(1, bad ? '#ff7a66' : ghost ? '#fff' : DARK[k], Math.max(1, cs * 0.12));
  edge(0, bad ? '#ff7a66' : ghost ? '#fff' : LITE[k], Math.max(1, cs * 0.12));
  g.restore();
}
export function ground(g, T, cs, held) {
  const { w } = T;
  g.fillStyle = '#0b1838';
  g.fillRect(0, 0, w * cs, w * cs);
  const gap = Math.max(0.5, cs * 0.05);
  g.fillStyle = '#1b2d5c';
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) g.fillRect(x * cs + gap, y * cs + gap, cs - gap * 2, cs - gap * 2);
  const full = new Set(T.put.slice(0, held).flatMap(([, p, o, at]) => cellsAt(p, o, at, w)));
  T.flags.forEach((l, k) => l.forEach((c) => {
    if (full.has(c)) return;
    const x = (c % w + 0.5) * cs;
    const y = (Math.floor(c / w) + 0.5) * cs;
    g.fillStyle = TINT[k];
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const r = cs * (i % 2 ? 0.2 : 0.46); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.fill();
  }));
  T.put.slice(0, held).forEach((m) => paint(g, m, w, cs));
}
