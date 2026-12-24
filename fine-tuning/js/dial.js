import { sfx } from './fx.js';

const CX = 500;
const CY = 500;
export const clampV = (v) => Math.max(0, Math.min(100, v));
export const at = (v, r) => { const a = Math.PI * (1 - v / 100); return [CX + Math.cos(a) * r, CY - Math.sin(a) * r]; };
const f = (n) => n.toFixed(1);
function wedge(a, b, r0, r1) {
  const [x1, y1] = at(clampV(a), r1);
  const [x2, y2] = at(clampV(b), r1);
  const [x3, y3] = at(clampV(b), r0);
  const [x4, y4] = at(clampV(a), r0);
  return `M${f(x1)} ${f(y1)}A${r1} ${r1} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${r0} ${r0} 0 0 0 ${f(x4)} ${f(y4)}Z`;
}
const R1 = 396;
const R0 = 118;
const BANDS = [[-18, -10, 2], [-10, -4, 3], [-4, 4, 4], [4, 10, 3], [10, 18, 2]];
const targetSvg = (T) => (T == null ? '' : BANDS.map(([a, b, n]) => {
  const lo = clampV(T + a);
  const hi = clampV(T + b);
  if (hi - lo < 0.2) return '';
  const [x, y] = at((lo + hi) / 2, 352);
  const rot = ((lo + hi) / 2 - 50) * 1.8;
  return `<path class="bd b${n}" d="${wedge(lo, hi, R0, R1)}"/>${hi - lo > 3 ? `<text class="bn b${n}" x="${f(x)}" y="${f(y)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})">${n}</text>` : ''}`;
}).join(''));

const ticks = Array.from({ length: 51 }, (_, i) => {
  const v = i * 2;
  const big = i % 5 === 0;
  const [x1, y1] = at(v, 408);
  const [x2, y2] = at(v, big ? 438 : 424);
  return `<path class="${big ? 'tk big' : 'tk'}" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`;
}).join('');

const SVG = `<svg class="dl" viewBox="0 0 1000 540" aria-hidden="true">
<defs>
<linearGradient id="ftBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d9a0"/><stop offset=".35" stop-color="#b98a45"/><stop offset=".7" stop-color="#6e4a20"/><stop offset="1" stop-color="#c79a55"/></linearGradient>
<radialGradient id="ftFace" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff0c4"/><stop offset=".55" stop-color="#eacb8a"/><stop offset="1" stop-color="#a97737"/></radialGradient>
<radialGradient id="ftCover" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#3a1d12"/><stop offset=".6" stop-color="#241009"/><stop offset="1" stop-color="#120704"/></radialGradient>
<radialGradient id="ftEye" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0c1a10"/><stop offset=".3" stop-color="#1b5c33"/><stop offset=".72" stop-color="#5dff94"/><stop offset="1" stop-color="#0e4a26"/></radialGradient>
<clipPath id="ftHalf"><path d="M100 500A400 400 0 0 1 900 500Z"/></clipPath>
</defs>
<path d="M22 500A478 478 0 0 1 978 500L978 526Q978 536 968 536L32 536Q22 536 22 526Z" fill="url(#ftBrass)"/>
<path d="M44 500A456 456 0 0 1 956 500Z" fill="#170b06"/>
<path class="glass" d="M54 500A446 446 0 0 1 946 500Z" fill="url(#ftFace)"/>
${ticks}
<g class="tg"></g>
<g clip-path="url(#ftHalf)"><g class="cv"><path d="M96 500A404 404 0 0 1 904 500Z" fill="url(#ftCover)"/>${[140, 190, 240, 290, 340].map((r) => `<path class="gr" d="M${500 - r} 500A${r} ${r} 0 0 1 ${500 + r} 500"/>`).join('')}<path class="cve" d="M100 500H900"/></g></g>
<g class="ht"></g><g class="nds"></g>
<g class="nd main"><path class="nsh" d="M494 500L499 74L505 500Z"/><path class="ndl" d="M493 500L498.5 66L501.5 66L507 500Z"/></g>
<circle cx="500" cy="500" r="96" fill="url(#ftBrass)"/><circle cx="500" cy="500" r="80" fill="#0a0604"/>
<g class="eye"><circle cx="500" cy="500" r="66" fill="url(#ftEye)"/><path class="lid" d="M500 500L456 440A74 74 0 0 1 544 440Z"/><circle cx="500" cy="500" r="17" fill="#060a07"/></g>
<rect x="22" y="516" width="956" height="20" rx="8" fill="url(#ftBrass)"/>
</svg>`;

export class Dial {
  constructor(el, { onChange, onCommit }) {
    this.el = el;
    this.v = 50;
    this.can = false;
    el.innerHTML = `${SVG}<div class="pins"></div>`;
    this.q = (s) => el.querySelector(s);
    this.main = this.q('.nd.main');
    this.pins = this.q('.pins');
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');
    let drag = null;
    const val = (e) => {
      const r = this.q('svg').getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * 1000 - CX;
      const y = CY - (e.clientY - r.top) / r.height * 540;
      return clampV(100 * (1 - Math.atan2(Math.max(0, y), x) / Math.PI));
    };
    el.addEventListener('pointerdown', (e) => {
      if (!this.can || !e.isPrimary) return;
      drag = e.pointerId;
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('drag');
      this.set(val(e), true);
      onChange?.(this.v);
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => { if (drag === e.pointerId && this.can) { this.set(val(e), true); onChange?.(this.v); } });
    const end = (e) => { if (drag !== e.pointerId) return; drag = null; el.classList.remove('drag'); onCommit?.(this.v); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
      if (!d || !this.can) return;
      e.preventDefault();
      this.nudge(e.shiftKey ? d * 5 : d);
      onChange?.(this.v);
    });
    this.set(50);
  }
  enable(on, label) {
    this.can = on;
    this.el.classList.toggle('can', on);
    this.el.tabIndex = on ? 0 : -1;
    if (label) this.el.setAttribute('aria-label', label);
  }
  set(v, sound) {
    this.v = clampV(v);
    this.main.style.transform = `rotate(${((this.v - 50) * 1.8).toFixed(2)}deg)`;
    this.el.setAttribute('aria-valuenow', String(Math.round(this.v)));
    if (sound) sfx.dial(this.v);
  }
  nudge(d) { this.set(this.v + d, true); }
  show({ target = null, cover = true, needle = true, eye = 0, instant = false }) {
    const key = target == null ? '' : String(target);
    if (this.tk !== key && (target != null || cover)) { this.tk = key; this.q('.tg').innerHTML = targetSvg(target); }
    this.el.classList.toggle('instant', instant);
    this.el.classList.toggle('open', !cover);
    this.el.classList.toggle('noneedle', !needle);
    this.eye(eye);
  }
  eye(x) { this.q('.lid').style.transform = `scale(${(1 - x * 0.94).toFixed(2)},1)`; this.el.classList.toggle('tuned', x > 0.9); }
  others(list, { heat = false, html = () => '', best = null, bad = null } = {}) {
    const ht = this.q('.ht');
    const nds = this.q('.nds');
    if (heat) {
      const bins = new Array(25).fill(0);
      list.forEach((g) => { bins[Math.min(24, Math.floor(g.v / 4))]++; });
      const top = Math.max(1, ...bins);
      ht.innerHTML = bins.map((n, i) => (n ? `<path style="--i:${i}" d="${wedge(i * 4 + 0.3, i * 4 + 3.7, 128, 128 + 250 * (n / top))}"/>` : '')).join('');
      nds.innerHTML = '';
    } else {
      ht.innerHTML = '';
      nds.innerHTML = list.map((g, i) => `<g class="nd o ${g.id === best ? 'best' : ''} ${g.id === bad ? 'bad' : ''}" style="--i:${i};transform:rotate(${((g.v - 50) * 1.8).toFixed(2)}deg)"><path class="ndl" style="fill:${g.color}" d="M495 500L498.5 96L501.5 96L505 500Z"/></g>`).join('');
    }
    const pinned = (heat ? list.filter((g) => g.id === best || g.me || g.id === bad) : list).slice().sort((a, b) => a.v - b.v);
    const lanes = [];
    this.pins.innerHTML = pinned.map((g, i) => {
      let k = 0;
      while (lanes[k] != null && g.v - lanes[k] < 6.4 + k * 2.2) k++;
      if (k > 4) k = 4;
      lanes[k] = g.v;
      const [x, y] = at(g.v, 424 - k * 74);
      return `<span class="pin ${g.id === best ? 'best' : ''} ${g.id === bad ? 'bad' : ''} ${g.me ? 'me' : ''}" style="left:${(x / 10).toFixed(2)}%;top:${(y / 5.4).toFixed(2)}%;--i:${i}" data-pin="${g.id}">${html(g)}</span>`;
    }).join('');
  }
  clear() { this.q('.ht').innerHTML = ''; this.q('.nds').innerHTML = ''; this.pins.innerHTML = ''; }
  point(v, r = 396) {
    const b = this.q('svg').getBoundingClientRect();
    const [x, y] = at(v, r);
    return { x: b.left + x / 1000 * b.width, y: b.top + y / 540 * b.height };
  }
}
