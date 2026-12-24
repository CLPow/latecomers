import { face, SUIT_NAMES } from '../../shared/cards.js';
import { getLang } from '../../shared/i18n.js';
import { RANKS, rk, st, val, wild, joker } from './combos.js';

export const cardFace = (L, c) => (joker(c) ? face({ joker: joker(c) }) : face({ r: RANKS[rk(c)], s: st(c), mark: wild(L, c) ? 'wild' : rk(c) === L ? 'lvl' : '' }));
export const cardName = (c) => (joker(c) ? (getLang() === 'zh' ? ['小王', '大王'] : ['Black joker', 'Red joker'])[joker(c) - 1] : `${RANKS[rk(c)]} ${SUIT_NAMES[getLang()][st(c)]}`);

export function createFan(el, { onChange, want, onPeek }) {
  const cards = new Map();
  const sel = new Set();
  let L = 0;
  let list = [];
  let pins = [];
  let cols = [];
  let dim = null;
  el.classList.add('hand', 'fan');
  const badges = document.createElement('div');
  badges.className = 'bdg';
  el.append(badges);

  function sort() {
    pins = pins.map((g) => g.filter((c) => list.includes(c))).filter((g) => g.length > 1);
    const used = new Set(pins.flat());
    const by = new Map();
    for (const c of list.filter((x) => !used.has(x)).sort((a, b) => val(L, b) - val(L, a) || st(b) - st(a) || a - b)) { const k = val(L, c); if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
    cols = [...pins.map((cs) => ({ cs, pin: true })), ...[...by.values()].map((cs) => ({ cs }))];
  }
  function box() {
    const W = el.clientWidth;
    const H = el.clientHeight;
    const n = cols.length;
    if (!W || !H || !n) return;
    const rows = W / n >= 38 || H < 150 ? 1 : 2;
    const per = Math.ceil(n / rows);
    const lift = Math.min(12, H * 0.07);
    const RH = (H - lift) / rows;
    const w = Math.max(28, Math.min((W - 2) / per - 3, RH * 0.72 / 1.42, 92));
    const h = w * 1.42;
    el.style.setProperty('--cw', `${w.toFixed(1)}px`);
    el.style.setProperty('--lift', `${lift.toFixed(1)}px`);
    let b = '';
    cols.forEach((col, i) => {
      const row = Math.floor(i / per);
      const inRow = row === rows - 1 ? n - per * (rows - 1) : per;
      const step = Math.min((W - w) / Math.max(1, per - 1), w * 1.12);
      const x = (W - w - step * (inRow - 1)) / 2 + step * (i - row * per);
      const base = lift + RH * (row + 1) - h;
      const own = Math.min(w * 0.44, col.cs.length > 1 ? (RH - h - 2) / (col.cs.length - 1) : 99);
      col.cs.forEach((c, j) => { const e = cards.get(c); e.style.translate = `${x.toFixed(1)}px ${(base - own * (col.cs.length - 1 - j)).toFixed(1)}px`; e.style.zIndex = row * 100 + j + 1; e.dataset.col = i; });
      if (col.pin || col.cs.length > 3) b += `<i class="${col.pin ? 'pin' : ''}" style="translate:${(x + w / 2).toFixed(1)}px ${(base + h - 11).toFixed(1)}px">${col.pin ? '◆' : ''}${col.cs.length}</i>`;
    });
    badges.innerHTML = b;
  }
  const paint = () => { for (const [c, e] of cards) { e.classList.toggle('on', sel.has(c)); e.classList.toggle('dim', !!dim && !dim(c) && !sel.has(c)); e.setAttribute('aria-pressed', sel.has(c)); } };
  const emit = () => { paint(); onChange?.([...sel]); };
  const colOf = (c) => cols.find((x) => x.cs.includes(c));
  function pick(c) {
    const col = colOf(c);
    const m = col.pin ? col.cs.length : Math.max(1, Math.min(col.cs.length, want?.(sel.size, col.cs) || 1));
    const free = col.cs.filter((x) => !sel.has(x) && x !== c);
    [c, ...free.reverse()].slice(0, m).forEach((x) => sel.add(x));
  }
  function tap(c) {
    const col = colOf(c);
    if (!sel.has(c)) pick(c); else {
      const free = col.cs.filter((x) => !sel.has(x));
const step = !col.pin && (want?.(0, col.cs) || 1) === 1; const front = c === col.cs[col.cs.length - 1];
      if (step && front && free.length) sel.add(free[free.length - 1]); else if (step && !front) sel.delete(c); else col.cs.forEach((x) => sel.delete(x));
    }
    emit();
  }
  let drag = null;
  const endHold = () => { clearTimeout(drag?.hold); };
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.hc');
    if (!b || e.button) return;
    e.preventDefault();
    try { b.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
    const c = Number(b.dataset.c);
    drag = { id: e.pointerId, c, col: b.dataset.col, x: e.clientX, y: e.clientY, moved: false, on: !sel.has(c), hold: setTimeout(() => { if (drag && !drag.moved) { const col = colOf(drag.c); drag = null; if (col) onPeek?.(col.cs); } }, 420) };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.hc');
    if (!b || !el.contains(b) || b.dataset.col === drag.col) return;
    endHold();
    const put = (c) => { if (drag.on) { if (!sel.has(c)) pick(c); } else colOf(c)?.cs.forEach((x) => sel.delete(x)); };
    if (!drag.moved) { drag.moved = true; put(drag.c); }
    drag.col = b.dataset.col;
    put(Number(b.dataset.c));
    emit();
  });
  const stop = (e) => { if (!drag || e.pointerId !== drag.id) return; endHold(); const d = drag; drag = null; if (!d.moved && e.type === 'pointerup' && cards.has(d.c)) tap(d.c); };
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    const b = e.target.closest('.hc');
    if (!b) return;
    const flat = cols.flatMap((x) => x.cs);
    const i = flat.indexOf(Number(b.dataset.c));
    if (e.key === ' ') { e.preventDefault(); const c = flat[i]; if (sel.has(c)) sel.delete(c); else sel.add(c); emit(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); cards.get(flat[(i + (e.key === 'ArrowRight' ? 1 : -1) + flat.length) % flat.length])?.focus(); }
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(box).observe(el);
  const relay = () => { sort(); box(); paint(); };
  return {
    set(next, level, { fresh = false } = {}) {
      list = next.slice();
      const keep = new Set(list);
      for (const [c, e] of cards) if (!keep.has(c)) { cards.delete(c); sel.delete(c); e.remove(); }
      const added = [];
      for (const c of list) if (!cards.has(c)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'hc'; b.dataset.c = c; cards.set(c, b); added.push(c); el.append(b); }
      if (added.length || level !== L) { L = level; for (const c of list) { const b = cards.get(c); b.innerHTML = cardFace(L, c); b.setAttribute('aria-label', cardName(c)); } }
      if (fresh) pins = [];
      relay();
      if (fresh) cols.flatMap((x) => x.cs).forEach((c, i) => cards.get(c)?.firstElementChild.animate([{ transform: 'translateY(-46vh) rotate(-14deg) scale(.7)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none' }], { duration: 420, delay: i * 32, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
      return added;
    },
    select(cs) { sel.clear(); cs.forEach((c) => cards.has(c) && sel.add(c)); emit(); },
    toggle(c) { if (sel.has(c)) sel.delete(c); else sel.add(c); emit(); },
    dim(f) { dim = f; paint(); },
    pin(cs) { pins = pins.filter((g) => !g.some((c) => cs.includes(c))); pins.unshift(cs.slice().sort((a, b) => val(L, b) - val(L, a))); sel.clear(); relay(); onChange?.([]); },
    unpin() { pins = []; relay(); },
    el: (c) => cards.get(c),
    get pins() { return pins; },
    get sel() { return [...sel]; },
    get cards() { return list; },
  };
}
