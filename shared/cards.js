const SUIT = [
  'M50 6L84 50L50 94L16 50Z',
  'M50 8A20 20 0 0 1 66 40A20 20 0 1 1 57 68Q58 82 68 92H32Q42 82 43 68A20 20 0 1 1 34 40A20 20 0 0 1 50 8Z',
  'M50 90C20 64 8 50 8 32A21 21 0 0 1 50 26A21 21 0 0 1 92 32C92 50 80 64 50 90Z',
  'M50 6C62 26 92 40 92 60A20 20 0 0 1 58 70Q59 84 68 94H32Q41 84 42 70A20 20 0 0 1 8 60C8 40 38 26 50 6Z',
];
export const suitSvg = (s, cls = '') => `<svg class="su s${s} ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUIT[s]}"/></svg>`;
export const SUIT_NAMES = { en: ['diamonds', 'clubs', 'hearts', 'spades'], zh: ['方块', '梅花', '红心', '黑桃'] };
const JOKER = '<svg class="jk" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 40Q42 14 16 20Q30 30 27 62H73Q70 30 84 20Q58 14 50 40Z"/><circle cx="16" cy="19" r="7"/><circle cx="84" cy="19" r="7"/><circle cx="50" cy="38" r="7"/><path d="M27 68H73V78H27Z"/></svg>';

export function face({ r, s, joker = 0, mark = '' }) {
  if (joker) return `<span class="cf jo j${joker}"><i class="ix"><b>${joker === 2 ? '★' : '☆'}</b></i>${JOKER}<i class="ix br"><b>${joker === 2 ? '★' : '☆'}</b></i></span>`;
  return `<span class="cf c${s === 0 || s === 2 ? 'r' : 'k'} ${mark}"><i class="ix"><b>${r}</b>${suitSvg(s)}</i>${'JQK'.includes(r) ? `<span class="crt">${r}${suitSvg(s)}</span>` : suitSvg(s, 'big')}<i class="ix br"><b>${r}</b>${suitSvg(s)}</i></span>`;
}
export const cardBack = '<span class="cb"></span>';

export function createHand(el, { faceOf, label, onChange, order = (a) => a, rows = null }) {
  const cards = new Map();
  const sel = new Set();
  let list = [];
  let dim = null;
  let live = true;
  el.classList.add('hand');
  const emit = () => { paint(); onChange?.([...sel]); };
  function box() {
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return;
    const n = list.length;
    const rw = rows ? rows(W, H, n) : W < 560 && n > 8 ? 2 : 1;
    const per = Math.ceil(n / rw);
    const lift = Math.min(16, H * 0.12);
    const maxH = rw === 1 ? H - lift : (H - lift) / (1 + 0.62 * (rw - 1));
    const w = Math.max(30, Math.min(maxH / 1.42, W / (per === 1 ? 1 : 1 + (per - 1) * (rw > 1 ? 0.58 : 0.5)), 118));
    const h = w * 1.42;
    el.style.setProperty('--cw', `${w.toFixed(1)}px`);
    el.style.setProperty('--lift', `${lift.toFixed(1)}px`);
    const gapY = rw > 1 ? Math.min(h * 0.8, (H - lift - h) / (rw - 1)) : 0;
    const top = H - h - gapY * (rw - 1);
    list.forEach((c, i) => {
      const row = Math.floor(i / per);
      const inRow = row === rw - 1 ? n - per * (rw - 1) : per;
      const step = inRow > 1 ? Math.min(w * 1.04, (W - w) / (Math.max(inRow, per) - 1)) : 0;
      const x = (W - w - step * (inRow - 1)) / 2 + step * (i - row * per);
      const e = cards.get(c);
      e.style.translate = `${x.toFixed(1)}px ${(top + gapY * row).toFixed(1)}px`;
      e.style.zIndex = i + 1;
    });
  }
  function paint() {
    for (const [c, e] of cards) {
      e.classList.toggle('on', sel.has(c));
      e.classList.toggle('dim', !!dim && !dim.has(c) && !sel.has(c));
      e.setAttribute('aria-pressed', sel.has(c));
      e.disabled = !live;
    }
  }
  function toggle(c, on = !sel.has(c)) { if (on === sel.has(c)) return; if (on) sel.add(c); else sel.delete(c); emit(); }
  let drag = null;
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.hc');
    if (!b || !live || e.button) return;
    const c = Number(b.dataset.c);
    drag = { on: !sel.has(c), id: e.pointerId, last: c };
    toggle(c, drag.on);
    try { b.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
    e.preventDefault();
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.hc');
    if (!b || !el.contains(b)) return;
    const c = Number(b.dataset.c);
    if (c === drag.last) return;
    drag.last = c;
    toggle(c, drag.on);
  });
  const stop = () => { drag = null; };
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  el.addEventListener('keydown', (e) => {
    const b = e.target.closest('.hc');
    if (!b) return;
    const i = list.indexOf(Number(b.dataset.c));
    if (e.key === ' ') { e.preventDefault(); toggle(list[i]); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); cards.get(list[(i + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length])?.focus(); }
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(box).observe(el);
  return {
    set(next, { fresh = false } = {}) {
      list = order(next.slice());
      const keep = new Set(list);
      for (const [c, e] of cards) if (!keep.has(c)) { cards.delete(c); sel.delete(c); e.remove(); }
      const added = [];
      for (const c of list) {
        if (cards.has(c)) continue;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hc';
        b.dataset.c = c;
        cards.set(c, b);
        added.push(b);
      }
      for (const c of list) { const b = cards.get(c); b.innerHTML = faceOf(c); b.setAttribute('aria-label', label(c)); el.append(b); }
      box();
      paint();
      if (fresh) added.forEach((b, i) => b.firstElementChild.animate([{ transform: 'translateY(-46vh) rotate(-14deg) scale(.7)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none' }], { duration: 420, delay: i * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
      return added.length;
    },
    resort() { list = order(list); list.forEach((c) => el.append(cards.get(c))); box(); },
    select(cs) { sel.clear(); cs.forEach((c) => cards.has(c) && sel.add(c)); emit(); },
    dim(set) { dim = set; paint(); },
    live(v) { live = v; el.classList.toggle('off', !v); paint(); },
    el: (c) => cards.get(c),
    get sel() { return [...sel]; },
    get cards() { return list; },
    refit: box,
  };
}

export function flyCards(els, from, { gap = 40, flip = false } = {}) {
  if (!from?.width) return;
  els.forEach((e, i) => {
    const r = e.getBoundingClientRect();
    const dx = from.left + from.width / 2 - r.left - r.width / 2;
    const dy = from.top + from.height / 2 - r.top - r.height / 2;
    e.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.55) rotate(${-12 + i * 5}deg)`, opacity: flip ? 0.2 : 0.7 }, { transform: `translate(0, -10px) scale(1.12) rotate(${i - 2}deg)`, opacity: 1, offset: 0.72 }, { transform: 'none' }], { duration: 340, delay: i * gap, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
  });
}
