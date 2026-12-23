import { CARDS, placed, key } from './rules.js';
import { ic } from '../../shared/icons.js';
import * as J from '../../shared/juice.js';

export const CELL = 72;
const MIN_TILE = 35;
const svgCache = new Map();
const SEG = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };

(function defs() {
  if (document.getElementById('ttDefs')) return;
  const d = document.createElement('div');
  d.innerHTML = `<svg id="ttDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="ttRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3b2f7"/><stop offset="1" stop-color="#a28be6"/></linearGradient>
    <linearGradient id="ttDead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b5cb"/><stop offset="1" stop-color="#938da9"/></linearGradient>
    <linearGradient id="ttHide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f61e0"/><stop offset="1" stop-color="#5a3dbb"/></linearGradient>
    <linearGradient id="ttGoldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe98f"/><stop offset=".55" stop-color="#ffc22e"/><stop offset="1" stop-color="#ef9410"/></linearGradient>
    <linearGradient id="ttGemP" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8fff8"/><stop offset=".5" stop-color="#4fe3d4"/><stop offset="1" stop-color="#129e9b"/></linearGradient>
  </defs></svg>`;
  document.body.prepend(d.firstChild);
})();

function rng(seed) {
  let h = seed;
  return () => { h = (h * 9301 + 49297) % 233280; return h / 233280; };
}

const ROCKS = { rock: ['ttRock', '#7b62c9', '#dccfff', '#8d74d8'], dead: ['ttDead', '#6f698a', '#dedbe9', '#7f7999'], hide: ['ttHide', '#3c2590', '#a48bf5', '#4a30a6'] };

function rock(seed, kind = 'rock') {
  const [fill, edge, top, pit] = ROCKS[kind];
  const r = rng(seed);
  let o = `<rect width="100" height="100" rx="13" fill="${edge}"/><rect width="100" height="93" rx="13" fill="url(#${fill})"/><path d="M12 4.5H88" stroke="${top}" stroke-width="5" stroke-linecap="round"/>`;
  for (const [cx, cy] of [[16, 19], [84, 19], [16, 79], [84, 79]]) {
    const x = cx + r() * 8 - 4;
    const y = cy + r() * 8 - 4;
    const w = 5 + r() * 4;
    o += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${w.toFixed(1)}" ry="${(w * 0.72).toFixed(1)}" fill="${pit}" opacity=".55"/><ellipse cx="${x.toFixed(1)}" cy="${(y - 1.6).toFixed(1)}" rx="${(w * 0.72).toFixed(1)}" ry="${(w * 0.4).toFixed(1)}" fill="${top}" opacity=".6"/>`;
  }
  return o;
}

const FULL = { 5: 'M50 0V100', 10: 'M0 50H100', 3: 'M50 0Q50 50 100 50', 6: 'M100 50Q50 50 50 100', 9: 'M50 0Q50 50 0 50', 12: 'M0 50Q50 50 50 100' };
const armsOf = (m) => [1, 2, 4, 8].filter((x) => m & x);
const arm = (x, len) => { const [ex, ey] = SEG[x]; return `M${ex} ${ey}L${ex + (50 - ex) * (len / 50)} ${ey + (50 - ey) * (len / 50)}`; };

function tunnel(ds, { hub = false, cap = 'butt' } = {}) {
  const pass = (cls, w, extra = '') => ds.map((d) => `<path class="${cls}" d="${d}" stroke-width="${w}"${extra}/>`).join('');
  const dash = ' stroke-dasharray="4 8.5" stroke-dashoffset="-4.25"';
  return `<g fill="none" stroke-linecap="${cap}">${pass('tw', 46)}${hub ? '<circle class="tw hb" cx="50" cy="50" r="23"/>' : ''}${pass('tf', 36)}${hub ? '<circle class="tf hb" cx="50" cy="50" r="18"/>' : ''}</g><g fill="none">${pass('ts', 24, dash)}${pass('tr', 14)}${pass('tf', 8.5)}${pass('ts', 8.5, dash)}${hub ? '<circle class="tr hb" cx="50" cy="50" r="13"/><circle class="tf hb" cx="50" cy="50" r="8.5"/><circle class="ts hb" cx="50" cy="50" r="4"/>' : ''}</g>`;
}

const through = (m) => (FULL[m] ? tunnel([FULL[m]]) : tunnel(armsOf(m).map((x) => arm(x, 50)), { hub: true }));

const boulder = (x, y, r, a = '#a79ec9', c = '#d9d3ec', e = '#6b6190') => `<ellipse cx="${x}" cy="${y + r * 0.22}" rx="${r}" ry="${r * 0.84}" fill="${e}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="${a}"/><ellipse cx="${x - r * 0.25}" cy="${y - r * 0.32}" rx="${r * 0.45}" ry="${r * 0.22}" fill="${c}"/>`;
const gem = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-15 11-4 7 12H-7L-11-4Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><path d="M0-15 11-4 7 12H-7L-11-4Z" fill="url(#ttGemP)"/><path d="M0-15 3-4 0 12-7 12-11-4Z" fill="#fff" opacity=".42"/></g>`;
const nugget = '<path d="M27 58q-6-15 7-22 4-14 19-12 15-5 20 9 13 7 6 21 0 15-17 15-9 7-19 1-13 1-16-12z" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M27 58q-6-15 7-22 4-14 19-12 15-5 20 9 13 7 6 21 0 15-17 15-9 7-19 1-13 1-16-12z" fill="url(#ttGoldG)"/><path d="M39 38q5-8 13-6M62 34q7 2 8 8" stroke="#fffbe0" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M36 58q8 6 14-3 8 8 18 0" stroke="#d07a08" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".7"/>';

function frame(inner) {
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

export function tileSvg(k, r = 0) {
  const id = k + ':' + r;
  if (svgCache.has(id)) return svgCache.get(id);
  const seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 233280;
  let out = '';
  if (k === 'start') {
    out = frame(rock(seed) + through(15)
      + '<circle cx="50" cy="53" r="31" fill="#c96a12"/><circle cx="50" cy="50" r="31" fill="#fff"/><circle cx="50" cy="50" r="25" fill="#ff9340"/>'
      + '<path d="M34 65V48Q34 31 50 31T66 48V65Z" fill="#fff"/><path d="M39 65V49Q39 37 50 37T61 49V65Z" fill="#3a2174"/><circle cx="50" cy="52" r="5.5" fill="#ffd84a"/><rect x="29" y="62" width="42" height="7" rx="3.5" fill="#fff"/>');
  } else if (k === 'back') {
    out = frame(rock(seed, 'hide') + '<circle cx="50" cy="51" r="30" fill="#3c2590"/><circle cx="50" cy="48" r="30" fill="#8e6ff0"/><circle cx="50" cy="48" r="23.5" fill="#5a3dbb"/><text x="50" y="61" text-anchor="middle" font-size="37" font-weight="700" fill="#fff" font-family="Fredoka, sans-serif">?</text>' + gem(18, 80, 0.62) + gem(83, 20, 0.5));
  } else if (k === 'gold' || k === 'rockL' || k === 'rockR') {
    const mask = k === 'gold' ? 15 : k === 'rockL' ? 9 : 12;
    const m = r ? ((mask << 2) | (mask >> 2)) & 15 : mask;
    out = k === 'gold'
      ? frame(rock(seed) + through(m) + '<circle cx="50" cy="50" r="37" fill="#fff3b8" opacity=".6"/>' + nugget)
      : frame(rock(seed, 'dead') + through(m) + boulder(45, 53, 17) + boulder(63, 44, 11) + boulder(59, 64, 8));
  } else {
    const c = CARDS[k];
    const { mask, groups } = placed(k, r);
    let inner = rock(seed, c.dead ? 'dead' : 'rock');
    if (c.bridge) {
      inner += tunnel([FULL[groups[0]] || FULL[5]]);
      inner += '<rect x="0" y="24" width="100" height="57" fill="#2a1657" opacity=".4"/><rect x="0" y="25" width="100" height="50" fill="#fff"/>' + tunnel([FULL[10]]) + '<path d="M0 27.5H100M0 72.5H100" stroke="#ffb03b" stroke-width="6"/><path d="M8 27.5v6M34 27.5v6M66 27.5v6M92 27.5v6M8 72.5v-6M34 72.5v-6M66 72.5v-6M92 72.5v-6" stroke="#c97a12" stroke-width="5" stroke-linecap="round"/>';
    } else if (c.dead) {
      inner += `<svg width="100" height="100" viewBox="0 0 100 100" overflow="hidden" style="overflow:hidden">${tunnel(armsOf(mask).map((x) => arm(x, 24)), { cap: 'round' })}</svg>`;
      inner += boulder(50, 50, 21, '#8f86ad', '#c9c3dd', '#5a5279') + '<path d="M41 41 59 59M59 41 41 59" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M41 41 59 59M59 41 41 59" stroke="#f4335f" stroke-width="7" stroke-linecap="round"/>';
    } else inner += through(mask);
    if (c.crystal) inner += gem(r ? 81 : 19, r ? 79 : 21, 0.95);
    if (c.door) {
      const amber = c.door === 'a';
      inner += `<rect x="30" y="22" width="40" height="60" rx="9" fill="${amber ? '#b8640a' : '#1c4fae'}"/><rect x="30" y="18" width="40" height="60" rx="9" fill="#fff"/><rect x="35" y="23" width="30" height="50" rx="6" fill="${amber ? '#ff9a1f' : '#3f8cff'}"/>${amber ? '<path d="M50 34 59 49H41Z" fill="#fff"/>' : '<rect x="42" y="34" width="16" height="16" rx="3" fill="#fff"/>'}<circle cx="59" cy="60" r="3.4" fill="#fff"/>`;
    }
    if (c.ladder) inner += `<g stroke-linecap="round"><g stroke="#8a4b0c" stroke-width="9" transform="translate(0 3)"><path d="M38 20V78M62 20V78"/></g><g stroke="#ffd27a" stroke-width="7"><path d="M38 20V78M62 20V78M38 31H62M38 44H62M38 57H62M38 70H62"/></g></g>`;
    out = frame(inner);
  }
  svgCache.set(id, out);
  return out;
}

const svg = (inner) => `<svg viewBox="0 0 64 64" aria-hidden="true">${inner}</svg>`;
const img = (n) => `<img src="art/${n}.webp" alt="" draggable="false">`;
export const ART = {
  d: img('prop4'), l: img('prop3'), gold: img('prop1'), rock: img('prop2'), gem: img('prop0'),
  c: svg('<path d="M8 20H56L50 46Q49 50 45 50H19Q15 50 14 46Z" fill="#8a4b0c"/><path d="M8 17H56L50 42Q49 46 45 46H19Q15 46 14 42Z" fill="#ff9340"/><path d="M12 24H52" stroke="#ffc27d" stroke-width="4" stroke-linecap="round"/><path d="M14 17q4-10 11-7 6-7 13-1 9-3 12 8z" fill="#ffd84a"/><rect x="5" y="14" width="54" height="7" rx="3.5" fill="#fff"/><circle cx="22" cy="52" r="8" fill="#3b2a78"/><circle cx="42" cy="52" r="8" fill="#3b2a78"/><circle cx="22" cy="51" r="3.6" fill="#fff"/><circle cx="42" cy="51" r="3.6" fill="#fff"/>'),
  knife: svg('<path d="M50 6 30 36 22 28Z" fill="#c9d1f3"/><path d="M50 6 26 32 22 28Z" fill="#fff"/><path d="M15 27 34 46" stroke="#ffcf3f" stroke-width="7" stroke-linecap="round"/><path d="M22 40 11 53" stroke="#f4335f" stroke-width="9" stroke-linecap="round"/><circle cx="10" cy="54" r="5" fill="#ffcf3f"/>'),
  mag: svg('<path d="M40 40 55 55" stroke="#ff9340" stroke-width="11" stroke-linecap="round"/><circle cx="26" cy="26" r="20" fill="#fff"/><circle cx="26" cy="26" r="14" fill="#8fd6ff"/><path d="M17 24q2-7 9-8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>'),
  bat: svg('<path d="M32 22q3-8 6-10l1 8q12-6 23 4-7 3-7 10-6-3-11 3-6 1-12 13-6-12-12-13-5-6-11-3 0-7-7-10 11-10 23-4l1-8q3 2 6 10z" fill="#4b2f9e"/><circle cx="28" cy="29" r="3.4" fill="#ffd84a"/><circle cx="36" cy="29" r="3.4" fill="#ffd84a"/>'),
  wave: svg('<path d="M4 34q8-22 28-20 16 2 15 14-1 8-9 6 4-7-3-8-8 0-9 9-1 11 12 13 12 1 22-7v14q0 5-5 5H9q-5 0-5-5z" fill="#1fa6ee"/><path d="M9 36q7-17 22-17" stroke="#bfeaff" stroke-width="5" stroke-linecap="round" fill="none"/>'),
  dyn: svg('<g transform="rotate(12 32 36)"><rect x="12" y="22" width="13" height="36" rx="5" fill="#d61f48"/><rect x="26" y="19" width="13" height="39" rx="5" fill="#f4335f"/><rect x="40" y="22" width="13" height="36" rx="5" fill="#d61f48"/><rect x="9" y="33" width="47" height="10" rx="4" fill="#fff"/><path d="M32 19q0-11 11-11" stroke="#8f7a5a" stroke-width="4" fill="none" stroke-linecap="round"/></g><path d="M46 2l3 6 7 1-5 5 2 7-7-4-6 4 2-7-5-5 6-1z" fill="#ffcf3f"/>'),
};
const two = (a, c) => `<span class="duo">${ART[a]}${ART[c]}</span>`;
const mark = (art, name, cls) => `${art}<i class="mk ${cls}">${ic(name)}</i>`;

const ACT_ART = {
  'brk-d': [mark(ART.d, 'x', 'bad'), 'break'], 'brk-l': [mark(ART.l, 'x', 'bad'), 'break'], 'brk-c': [mark(ART.c, 'x', 'bad'), 'break'],
  'fix-d': [mark(ART.d, 'check', 'ok'), 'fix'], 'fix-l': [mark(ART.l, 'check', 'ok'), 'fix'], 'fix-c': [mark(ART.c, 'check', 'ok'), 'fix'],
  'fix-dl': [mark(two('d', 'l'), 'check', 'ok'), 'fix'], 'fix-lc': [mark(two('l', 'c'), 'check', 'ok'), 'fix'], 'fix-dc': [mark(two('d', 'c'), 'check', 'ok'), 'fix'],
  cave: [ART.rock, 'cave'], survey: [ART.mag, 'peek'], pick: [ic('hand'), 'trick'], handsoff: [mark(ic('hand'), 'x', 'bad'), 'trick'], shack: [ic('lock'), 'trick'], free: [mark(ic('lock'), 'check', 'ok'), 'trick'],
  interro: [ic('eye'), 'trick'], badge: [ic('people'), 'trick'], hswap: [mark(ic('cards'), 'swap', 'ok'), 'trick'],
  flood: [ART.wave, 'hazard'], pump: [mark(ART.wave, 'x', 'ok'), 'hazard'], bats: [ART.bat, 'hazard'], dyn: [ART.dyn, 'hazard'],
};
export function actionArt(k) {
  const [icon, tone] = ACT_ART[k] || [ic('question'), 'trick'];
  return { icon, tone };
}
export const TOOL_ART = { d: ART.d, l: ART.l, c: ART.c };
export const ROLE_ART = { digger: ART.d, amber: ART.d, cobalt: ART.d, traitor: ART.knife, foreman: ic('crown'), fence: ic('eye'), geologist: ART.gem };

const mini = (k) => `<i class="tart">${ART[k]}</i>`;
const GFX = {
  '⛏️': mini('d'), '⛏': mini('d'), '🔦': mini('l'), '🛒': mini('c'), '💰': mini('gold'), '🪨': mini('rock'), '💎': mini('gem'), '🗡️': mini('knife'), '🗡': mini('knife'), '🔍': mini('mag'), '🦇': mini('bat'), '🌊': mini('wave'), '🚰': mini('wave'), '🧨': mini('dyn'),
  '💥': ic('bomb'), '⛓️': ic('lock'), '🫳': ic('hand'), '🙅': ic('hand'), '✂️': ic('lock'), '🕵️': ic('eye'), '🎭': ic('people'), '🔄': ic('swap'), '🟧': mini('d'), '🟦': mini('d'), '🎩': ic('crown'), '🕶️': ic('eye'), '🃏': ic('cards'),
  '🤥': ic('warn'), '✅': ic('check'), '👑': ic('crown'), '🤖': ic('robot'), '👀': ic('eye'), '👁️': ic('eye'), '👁': ic('eye'), '🎙️': ic('mic'), '🎤': ic('mic'), '📜': ic('book'), '💬': ic('chat'), '🏆': ic('trophy'), '🔗': ic('share'), '🚪': ic('door'), '⚙️': ic('gear'),
  '🔔': ic('spark'), '🂠': ic('cards'), '✕': ic('x'), '⚡': ic('bolt'), '👥': ic('people'), '🎉': ic('spark'), '▶️': ic('play'), '▶': ic('play'), '☰': ic('menu'), '＋': ic('plus'), '－': ic('minus'), '⤢': ic('expand'), '↻': ic('rotate'), '🔁': ic('rotate'), '📲': ic('phone'), '🤝': ic('swap'), '⏩': ic('skip'), '⏭️': ic('skip'), '❔': ic('question'), '❌': ic('x'), '📣': ic('chat'), '🗑': ic('x'), '🛑': ic('flag'), '🤐': ic('warn'), '⏭': ic('skip'), '🎲': ic('dice'), '⏱️': ic('clock'), '⏱': ic('clock'), '🌐': ic('globe'), '⏹': ic('minus'), '🧹': ic('x'), '💀': ic('skull'), '🔀': ic('swap'), '📋': ic('copy'), '🔇': ic('sound'), '🔊': ic('sound'),
};
const GFX_SRC = Object.keys(GFX).sort((a, c) => c.length - a.length).join('|');
const GFX_RE = new RegExp(GFX_SRC);
const RAW = '.pp-avatar, .sh-av, .tt-avgrid, .tt-react, .tt-chatb, .tx, .lt, .pp-chat-emo, .pl-stage > :not(.pl-preview), .pl-tabs, .pl-chatbox, input, svg';
const escT = (v) => v.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export function deco(root) {
  if (!root) return root;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hits = [];
  while (w.nextNode()) if (GFX_RE.test(w.currentNode.data) && !w.currentNode.parentElement?.closest(RAW)) hits.push(w.currentNode);
  hits.forEach((n) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = escT(n.data).replace(new RegExp(GFX_SRC, 'g'), (m) => GFX[m]);
    n.replaceWith(tpl.content);
  });
  return root;
}
export const strip = (x) => String(x).replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').trim();

const calm = () => document.body.classList.contains('q-low') || matchMedia('(prefers-reduced-motion: reduce)').matches;

function replay(el, cls, ms) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(el['_t' + cls]);
  el['_t' + cls] = setTimeout(() => el.classList.remove(cls), ms);
}

export class Board {
  constructor(el, { onCell, onGoal, onHover }) {
    this.el = el;
    this.plane = document.createElement('div');
    this.plane.className = 'plane';
    this.world = document.createElement('div');
    this.world.className = 'world';
    this.bg = document.createElement('div');
    this.bg.className = 'world-bg';
    this.world.append(this.bg);
    this.hlLayer = document.createElement('div');
    this.hlLayer.className = 'hl-layer';
    this.ghost = document.createElement('div');
    this.ghost.className = 'tile preview';
    this.ghost.hidden = true;
    this.probe = document.createElement('div');
    this.probe.className = 'probe';
    this.world.append(this.hlLayer, this.ghost, this.probe);
    this.plane.append(this.world);
    el.append(this.plane);
    this.tiles = new Map();
    this.goalEls = [];
    this.floods = new Map();
    this.view = { x: 0, y: 0, s: 1 };
    this.onCell = onCell;
    this.onGoal = onGoal;
    this.onHover = onHover;
    this.bounds = null;
    this.lastUser = 0;
    this.pointers = new Map();
    this.bind();
    if (window.ResizeObserver) {
      let last = '';
      new ResizeObserver(([e]) => {
        const k = Math.round(e.contentRect.width) + 'x' + Math.round(e.contentRect.height);
        if (k === last || !e.contentRect.width) return;
        last = k;
        if (this.bounds && Date.now() - this.lastUser > 3000) this.tiles.size > 1 ? this.fit(false, null, this.wide) : this.fit(false, [[0, 0], ...(this.goalPts || [])]);
      }).observe(el);
    }
  }

  px(x) { return (x - this.bounds.x0) * CELL; }
  py(y) { return (y - this.bounds.y0) * CELL; }

  apply(animate = false) {
    const { x, y, s } = this.view;
    const w = this.world;
    if (animate && !calm()) {
      w.classList.add('anim');
      clearTimeout(this._at);
      this._at = setTimeout(() => w.classList.remove('anim'), 520);
    } else w.classList.remove('anim');
    w.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
  }

  bind() {
    const el = this.el;
    let drag = null;
    let pinch = null;
    el.addEventListener('pointerdown', (e) => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) drag = { x: e.clientX, y: e.clientY, vx: this.view.x, vy: this.view.y, moved: 0, target: e.target, type: e.pointerType };
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: this.view.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, vx: this.view.x, vy: this.view.y };
        drag = null;
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) {
        if (e.pointerType === 'mouse' && this.onHover) {
          const hl = e.target.closest?.('.hl');
          this.onHover(hl && !hl.dataset.goal ? [Number(hl.dataset.x), Number(hl.dataset.y)] : null);
        }
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const r = this.plane.getBoundingClientRect();
        const ns = Math.max(0.25, Math.min(2.5, pinch.s * d / pinch.d));
        const cx = pinch.cx - r.left, cy = pinch.cy - r.top;
        this.view.s = ns;
        this.view.x = cx - (cx - pinch.vx) * (ns / pinch.s) + ((a.x + b.x) / 2 - pinch.cx);
        this.view.y = cy - (cy - pinch.vy) * (ns / pinch.s) + ((a.y + b.y) / 2 - pinch.cy);
        this.lastUser = Date.now();
        this.apply();
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      if (drag.moved > 8) {
        if (!el.classList.contains('dragging')) el.setPointerCapture?.(e.pointerId);
        this.view.x = drag.vx + dx;
        this.view.y = drag.vy + dy;
        this.lastUser = Date.now();
        this.apply();
        el.classList.add('dragging');
      }
    });
    const up = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) pinch = null;
      el.classList.remove('dragging');
      if (drag && drag.moved <= 8 && this.pointers.size === 0 && e.type === 'pointerup') {
        const hl = drag.target.closest?.('.hl');
        if (hl) {
          if (hl.dataset.goal) this.onGoal?.(Number(hl.dataset.goal));
          else this.onCell?.(Number(hl.dataset.x), Number(hl.dataset.y), drag.type);
        }
      }
      if (this.pointers.size === 0) drag = null;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.onHover?.(null); });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = this.plane.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      const ns = Math.max(0.25, Math.min(2.5, this.view.s * Math.exp(-e.deltaY * 0.0015)));
      this.view.x = cx - (cx - this.view.x) * (ns / this.view.s);
      this.view.y = cy - (cy - this.view.y) * (ns / this.view.s);
      this.view.s = ns;
      this.lastUser = Date.now();
      this.apply();
    }, { passive: false });
  }

  zoom(f) {
    const r = this.plane.getBoundingClientRect();
    const cx = r.width / 2, cy = r.height / 2;
    const ns = Math.max(0.25, Math.min(2.5, this.view.s * f));
    this.view.x = cx - (cx - this.view.x) * (ns / this.view.s);
    this.view.y = cy - (cy - this.view.y) * (ns / this.view.s);
    this.view.s = ns;
    this.lastUser = Date.now();
    this.apply(true);
  }

  toggleFit() {
    this.wide = !this.wide;
    this.lastUser = 0;
    this.fit(true, null, this.wide);
  }

  fit(animate = true, pts = null, whole = !!pts) {
    if (!this.bounds) return;
    const all = pts || [...this.tiles.keys()].map((k) => k.split(',').map(Number)).concat(this.goalPts || []);
    if (!all.length) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = window.matchMedia('(max-width: 820px), (orientation: landscape) and (max-height: 560px)').matches ? 0.45 : 0.7;
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const r = this.plane.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const w = (x1 - x0 + 1) * CELL, h = (y1 - y0 + 1) * CELL;
    const dz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
    const top = Math.min(44, r.height * 0.17);
    const room = r.height - top - 8;
    const fitS = Math.min(1.5 * dz, Math.min(r.width / w, room / h));
    if (pts && r.height < 260) whole = false;
    this.wide = whole;
    const s = Math.max((whole ? 16 : r.width > 600 ? 28 : MIN_TILE) / CELL, fitS);
    this.view.s = s;
    this.view.x = (r.width - w * s) / 2 - this.px(x0) * s;
    this.view.y = top + (room - h * s) / 2 - this.py(y0) * s;
    if (s > fitS + 1e-3) {
      let fx = 0, fy = 0;
      for (const k of this.tiles.keys()) {
        const [x, y] = k.split(',').map(Number);
        if (x > fx || (x === fx && Math.abs(y) < Math.abs(fy))) { fx = x; fy = y; }
      }
      const m = CELL * s * 0.6;
      const sx = this.view.x + this.px(fx) * s, sy = this.view.y + this.py(fy) * s, cs = CELL * s;
      if (sx < m) this.view.x += m - sx;
      else if (sx + cs > r.width - m) this.view.x -= sx + cs - (r.width - m);
      if (sy < m) this.view.y += m - sy;
      else if (sy + cs > r.height - m) this.view.y -= sy + cs - (r.height - m);
    }
    this.apply(animate);
  }

  ensureVisible(x, y) {
    if (Date.now() - this.lastUser < 8000) return;
    const c = this.screenOf(x, y);
    const r = this.el.getBoundingClientRect();
    const pad = c.size;
    if (c.x > r.left + pad && c.x < r.right - pad && c.y > r.top + pad && c.y < r.bottom - pad) return;
    this.fit(true, null, this.wide);
  }

  screenOf(x, y) {
    if (!this.bounds) return null;
    this.probe.style.left = this.px(x) + 'px';
    this.probe.style.top = this.py(y) + 'px';
    const r = this.probe.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
  }

  reset(bounds) {
    this.bounds = bounds;
    for (const el of this.tiles.values()) el.remove();
    for (const el of this.goalEls) el.remove();
    for (const el of this.floods.values()) el.remove();
    this.tiles.clear();
    this.floods.clear();
    this.goalEls = [];
    this.goalPts = [];
    this.world.style.width = (bounds.x1 - bounds.x0 + 1) * CELL + 'px';
    this.world.style.height = (bounds.y1 - bounds.y0 + 1) * CELL + 'px';
    this.world.style.setProperty('--sx', this.px(0) + CELL / 2 + 'px');
    this.world.style.setProperty('--sy', this.py(0) + CELL / 2 + 'px');
  }

  tileEl(k, r, x, y, cls = '') {
    const d = document.createElement('div');
    d.className = 'tile ' + cls;
    d.style.left = this.px(x) + 'px';
    d.style.top = this.py(y) + 'px';
    d.innerHTML = tileSvg(k, r);
    return d;
  }

  tear(el) {
    if (calm()) { el.remove(); return; }
    const a = el.cloneNode(true);
    const b = el.cloneNode(true);
    a.className = 'tile tear l';
    b.className = 'tile tear r';
    a.style.left = b.style.left = el.style.left;
    a.style.top = b.style.top = el.style.top;
    el.replaceWith(a);
    this.world.insertBefore(b, this.hlLayer);
    setTimeout(() => { a.remove(); b.remove(); }, 760);
  }

  crack(x, y, big = false) {
    if (calm() || !this.bounds) return;
    const r = rng((x * 37 + y * 91 + 4000) % 233280);
    let d = '';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + r() * 0.5;
      let px = 50 + Math.cos(a) * 34;
      let py = 50 + Math.sin(a) * 34;
      d += `M${px.toFixed(0)} ${py.toFixed(0)}`;
      for (let j = 0; j < 3; j++) {
        const t = a + r() * 0.9 - 0.45;
        px += Math.cos(t) * (9 + r() * 9);
        py += Math.sin(t) * (9 + r() * 9);
        d += `L${px.toFixed(0)} ${py.toFixed(0)}`;
      }
    }
    const e = document.createElement('div');
    e.className = 'crack';
    e.style.left = this.px(x) + 'px';
    e.style.top = this.py(y) + 'px';
    e.innerHTML = `<svg viewBox="0 0 100 100"><path d="${d}"/></svg>`;
    this.world.insertBefore(e, this.world.children[1]);
    const s = big ? 2.2 : 1.25;
    e.animate([{ opacity: 1, scale: 0.5 }, { opacity: 1, scale: s, offset: 0.14 }, { opacity: 0.9, scale: s, offset: 0.5 }, { opacity: 0, scale: s }], { duration: big ? 1500 : 1000, easing: 'ease-out' }).onfinish = () => e.remove();
  }

  scan(gi) {
    const el = this.goalEls[gi];
    if (!el || calm()) return;
    const s = document.createElement('i');
    s.className = 'scan';
    el.append(s);
    s.animate([{ transform: 'translateY(-60%)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translateY(60%)', offset: 0.5 }, { opacity: 1, offset: 0.85 }, { transform: 'translateY(-60%)', opacity: 0 }], { duration: 900, easing: 'ease-in-out' }).onfinish = () => s.remove();
  }

  render(pub, priv, { animate = true, lit = null, claims = [] } = {}) {
    if (!pub.bounds) return [];
    const b = pub.bounds;
    if (!this.bounds || this.roundId !== pub.roundId || this.bounds.y0 !== b.y0) {
      this.roundId = pub.roundId;
      this.reset(b);
      animate = false;
      this.needFit = true;
    }
    const seen = new Set();
    const added = [];
    for (const [kk, k, r] of pub.board) {
      seen.add(kk);
      const old = this.tiles.get(kk);
      if (old && old.dataset.k === k + r) continue;
      if (old) old.remove();
      const [x, y] = kk.split(',').map(Number);
      const el = this.tileEl(k, r, x, y, k === 'start' ? 'start lit' : '');
      el.dataset.k = k + r;
      this.world.insertBefore(el, this.hlLayer);
      this.tiles.set(kk, el);
      if (animate) added.push([el, x, y]);
    }
    for (const [kk, el] of this.tiles) {
      if (seen.has(kk)) continue;
      this.tiles.delete(kk);
      if (animate) this.tear(el);
      else el.remove();
    }
    if (lit) for (const [kk, el] of this.tiles) el.classList.toggle('lit', lit.has(kk) || kk === '0,0');
    this.goalPts = pub.goals.map((g) => [g.x, g.y]);
    pub.goals.forEach((g, i) => {
      let el = this.goalEls[i];
      const peek = priv?.peeks?.[i];
      if (!el) {
        el = document.createElement('div');
        el.className = 'tile goal';
        el.style.left = this.px(g.x) + 'px';
        el.style.top = this.py(g.y) + 'px';
        this.world.insertBefore(el, this.hlLayer);
        this.goalEls[i] = el;
      }
      const mine = claims.filter((c) => c.goal === i && c.says);
      const cg = mine.filter((c) => c.says === 'gold').length, cr = mine.length - cg, lies = mine.filter((c) => c.lie).length;
      const sig = (g.open ? `${g.kind}:${g.mask}` : 'back') + ':' + peek + ':' + cg + ':' + cr + ':' + lies;
      if (el.dataset.s === sig) return;
      const prev = el.dataset.s || '';
      const wasBack = prev.startsWith('back');
      const peekedNow = !g.open && peek !== undefined && prev && prev.split(':')[1] === 'undefined';
      el.dataset.s = sig;
      const base = g.kind === 'gold' ? 15 : g.kind === 'rockL' ? 9 : 12;
      const art = g.open ? tileSvg(g.kind, g.mask === base ? 0 : 1) : tileSvg('back');
      const tally = mine.length ? `<span class="claims">${cg ? `<b class="cg">${mini('gold')}${cg}</b>` : ''}${cr ? `<b class="cr">${mini('rock')}${cr}</b>` : ''}${lies ? `<b class="cl">${ic('warn')}${lies}</b>` : ''}</span>` : '';
      el.innerHTML = `<div class="gface">${art}</div>` + (!g.open && peek !== undefined ? `<span class="peek ${peek ? 'yes' : 'no'}">${ART[peek ? 'gold' : 'rock']}</span>` : '') + `<span class="gnum">${i + 1}</span>` + tally;
      el.classList.toggle('gold', g.open && g.kind === 'gold');
      el.classList.toggle('open', !!g.open);
      if (g.open && wasBack && animate) replay(el, 'flip', 700);
      if (peekedNow && animate) replay(el, 'lift', 1100);
    });
    const fl = new Set(pub.flood);
    for (const f of fl) {
      if (this.floods.has(f)) continue;
      const [x, y] = f.split(',').map(Number);
      const d = document.createElement('div');
      d.className = 'flood' + (animate ? ' in' : '');
      d.style.left = this.px(x) + 'px';
      d.style.top = this.py(y) + 'px';
      d.innerHTML = '<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="13" fill="#1877c9"/><rect width="100" height="93" rx="13" fill="#35b4f5"/><path d="M10 30q10-10 20 0t20 0 20 0 20 0M10 52q10-10 20 0t20 0 20 0 20 0M10 74q10-10 20 0t20 0 20 0 20 0" fill="none" stroke="#c4efff" stroke-width="6" stroke-linecap="round"/></svg>';
      this.world.insertBefore(d, this.hlLayer);
      this.floods.set(f, d);
    }
    for (const [f, d] of this.floods) {
      if (fl.has(f)) continue;
      this.floods.delete(f);
      d.remove();
    }
    if (this.needFit) {
      const r = this.el.getBoundingClientRect();
      if (r.width) { this.needFit = false; this.fit(false, [[0, 0], ...this.goalPts]); }
    }
    return added;
  }

  hold(el) { el.style.visibility = 'hidden'; }

  slam(x, y) {
    const el = this.tileAt(x, y);
    if (!el) return;
    el.style.visibility = '';
    const c = this.screenOf(x, y);
    if (calm()) return;
    replay(el, 'drop', 420);
    const k = c.size / 72;
    this.crack(x, y);
    J.smoke({ x: c.x, y: c.y + c.size * 0.3 }, { n: 12, color: '#cfc1ff', size: 30 * k, speed: 4.4 * k });
    J.burst(c, { n: 14, colors: ['#a28be6', '#7b62c9', '#ddd0ff', '#ffcf3f'], kinds: ['cube', 'shard'], speed: 8, size: 10 });
    J.wave(c, { color: '#ffffff', size: c.size * 1.3, width: 14, squash: 0.8, life: 24 });
  }

  preview(k, r, x, y, ok = true) {
    if (k == null) { this.ghost.hidden = true; this.ghost.dataset.at = ''; return; }
    const at = `${k}:${r}:${x},${y}`;
    if (this.ghost.dataset.at === at && !this.ghost.hidden) return;
    const fresh = this.ghost.hidden || this.ghost.dataset.k !== k + r;
    this.ghost.dataset.at = at;
    this.ghost.dataset.k = k + r;
    if (fresh) this.ghost.innerHTML = tileSvg(k, r);
    this.ghost.classList.toggle('bad', !ok);
    this.ghost.style.left = this.px(x) + 'px';
    this.ghost.style.top = this.py(y) + 'px';
    this.ghost.hidden = false;
  }

  highlight(cells, kind = 'place', goals = []) {
    this.hlLayer.innerHTML = '';
    if (!this.bounds) return;
    const frag = document.createDocumentFragment();
    for (const [x, y] of cells) {
      const d = document.createElement('div');
      d.className = 'hl ' + kind;
      d.dataset.x = x;
      d.dataset.y = y;
      d.style.left = this.px(x) + 'px';
      d.style.top = this.py(y) + 'px';
      frag.append(d);
    }
    for (const gi of goals) {
      const g = this.goalPts[gi];
      if (!g) continue;
      const d = document.createElement('div');
      d.className = 'hl peek';
      d.dataset.goal = gi;
      d.style.left = this.px(g[0]) + 'px';
      d.style.top = this.py(g[1]) + 'px';
      frag.append(d);
    }
    this.hlLayer.append(frag);
  }

  tileAt(x, y) { return this.tiles.get(key(x, y)); }
}
