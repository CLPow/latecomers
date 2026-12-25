import { TRACK, HOME, TURN_IN, base, idx, tint, xy } from './board.js';

export const COLORS = ['#d8493c', '#e5a93a', '#2fa57c', '#4f8fe0', '#a46be0', '#ef86b6', '#9bc93d', '#e9ddc4'];
export const DARK = ['#6b1a17', '#6d4a10', '#0f4a38', '#1b3a70', '#47226f', '#7a2650', '#3f5a0e', '#5c5240'];
export const MARK = [
  '<circle r=".2"/><path d="M0-.38V-.28M0 .28V.38M-.38 0H-.28M.28 0H.38M-.27-.27L-.2-.2M.2 .2L.27 .27M.27-.27L.2-.2M-.2 .2L-.27 .27" stroke-width=".07"/>',
  '<path d="M.12-.34A.34 .34 0 1 0 .3 .2A.28 .28 0 1 1 .12-.34Z"/>',
  '<path d="M0-.37L.1-.12L.37-.1L.16 .07L.23 .34L0 .19L-.23 .34L-.16 .07L-.37-.1L-.1-.12Z"/>',
  '<path d="M0-.38L.28 0L0 .38L-.28 0Z"/>',
  '<path d="M0-.36L.35 .28H-.35Z"/>',
  '<path d="M0 .36C-.5 0-.3-.34 0-.12C.3-.34 .5 0 0 .36Z"/>',
  '<path d="M-.12-.36H.12V-.12H.36V.12H.12V.36H-.12V.12H-.36V-.12H-.12Z"/>',
  '<path d="M-.3-.3H.3V.3H-.3Z"/>',
];
export const mark = (c, cls = '') => `<svg class="mk ${cls}" viewBox="-.45 -.45 .9 .9" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="0">${MARK[c]}</svg>`;
export const spin = ([r, c], k) => { for (let i = 0; i < k; i++) [r, c] = [c, 14 - r]; return [r, c]; };

export function spot(view, c, p, j = 0, n = 2) {
  if (p < 0) {
    const [r, q] = spin([2, 12], (c + view) % 4);
    return [r + (n > 2 ? (j > 1 ? 1.5 : 0.1) : 0.8), q + (j % 2 ? 0.95 : -0.95)];
  }
  return spin(xy(c, p, j), view);
}
export function boardSvg(view, colors, R) {
  const at = (rc) => { const [r, c] = spin(rc, view); return [c + 0.5, r + 0.5]; };
  let h = '';
  for (let c = 0; c < 4; c++) {
    const on = colors.includes(c);
    const [r0, c0] = spin([2, 12], (c + view) % 4);
    h += `<g class="hg ${on ? '' : 'no'}"><rect x="${c0 - 1.88}" y="${r0 - 1.88}" width="4.76" height="4.76" rx=".5" fill="${DARK[c]}" stroke="${COLORS[c]}" stroke-width=".07"/><rect x="${c0 - 1.6}" y="${r0 - 0.42}" width="4.2" height="3.05" rx=".34" fill="#0a0f1d" opacity=".62"/></g>`;
  }
  TRACK.forEach((rc, i) => {
    const [x, y] = at(rc);
    const c = tint(i);
    const start = [0, 1, 2, 3].find((k) => i === base(k));
    const star = R.safe && [0, 1, 2, 3].some((k) => i === idx(k, 8));
    const plain = !R.jump && start == null;
    const fill = start != null ? COLORS[start] : plain ? '#efe3ca' : COLORS[c];
    h += `<rect x="${x - 0.46}" y="${y - 0.46}" width=".92" height=".92" rx=".2" fill="${fill}" stroke="#080c17" stroke-width=".05"/>`;
    if (!plain || star) h += `<circle cx="${x}" cy="${y}" r=".34" fill="${start != null ? '#0a0f1d' : '#f6ecd6'}"/>`;
    const m = start ?? (star ? 2 : plain ? null : c);
    if (m != null) h += `<g transform="translate(${x} ${y}) scale(.72)" fill="${start != null ? COLORS[start] : star ? '#8a5a12' : DARK[c]}" stroke="${start != null ? COLORS[start] : DARK[c]}" stroke-width="0">${MARK[m]}</g>`;
  });
  for (let c = 0; c < 4; c++) {
    for (let p = TURN_IN + 1; p < HOME; p++) { const [x, y] = at(xy(c, p)); h += `<rect x="${x - 0.46}" y="${y - 0.46}" width=".92" height=".92" rx=".2" fill="${COLORS[c]}" stroke="#080c17" stroke-width=".05"/><circle cx="${x}" cy="${y}" r=".12" fill="#fff6df"/>`; }
    if (R.fly && colors.includes(c)) { const [x1, y1] = at(xy(c, 18)); const [x2, y2] = at(xy(c, 30)); h += `<g class="ln" data-l="${c}"><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#070b15" stroke-width=".3" stroke-linecap="round" opacity=".7"/><path class="lt" d="M${x1} ${y1}L${x2} ${y2}" stroke="${COLORS[c]}" stroke-width=".17" stroke-dasharray=".02 .36" stroke-linecap="round"/></g>`; }
  }
  const [cx, cy] = [7.5, 7.5];
  for (let c = 0; c < 4; c++) { const a = at(spin([6, 6], c)); const b = at(spin([6, 8], c)); h += `<path d="M${cx} ${cy}L${a[0] + Math.sign(a[0] - cx) * 0.5} ${a[1] + Math.sign(a[1] - cy) * 0.5}L${b[0] + Math.sign(b[0] - cx) * 0.5} ${b[1] + Math.sign(b[1] - cy) * 0.5}Z" fill="${COLORS[c]}" stroke="#080c17" stroke-width=".06"/>`; }
  h += '<circle cx="7.5" cy="7.5" r=".52" fill="#0a0f1d" stroke="#e8c27c" stroke-width=".08"/><path d="M7.5 7.12L7.62 7.4L7.92 7.5L7.62 7.6L7.5 7.88L7.38 7.6L7.08 7.5L7.38 7.4Z" fill="#f4d694"/>';
  return `<svg class="bd" viewBox="0 0 15 15" aria-hidden="true" fill="none">${h}<g class="path"></g></svg>`;
}
export const planeSvg = (c, n) => `<svg class="pl" viewBox="-12 -12 24 24" aria-hidden="true"><path class="wing" d="M0-10.6C1.7-10.6 2.3-8.6 2.3-6.4V-3.2L10.6 .8V3.4L2.3 1.7L1.7 6.6L4.7 8.7V10.5L0 9.4L-4.7 10.5V8.7L-1.7 6.6L-2.3 1.7L-10.6 3.4V.8L-2.3-3.2V-6.4C-2.3-8.6-1.7-10.6 0-10.6Z" fill="${COLORS[c]}" stroke="#fff3d6" stroke-width="1.1" stroke-linejoin="round"/><path d="M-1.2-7.6Q0-9 1.2-7.6L1-6.1H-1Z" fill="#0a0f1d"/></svg>${n ? `<b>${n}</b>` : ''}`;
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
export const pip = (v) => `<svg class="pip" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5" fill="#f6ecd6"/>${PIPS[v].map(([x, y]) => `<circle cx="${12 + x * 6}" cy="${12 + y * 6}" r="${v === 1 ? 3.4 : 2.4}" fill="${v === 1 ? '#b3161e' : '#17120e'}"/>`).join('')}</svg>`;
export const FACE = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
export const dieHtml = () => `<span class="die3"><span class="cube">${[1, 2, 3, 4, 5, 6].map((v) => `<i class="f${v}">${pip(v)}</i>`).join('')}</span></span>`;
