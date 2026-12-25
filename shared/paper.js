import { burst } from './juice.js';
export { ui, getSfxVolume as uiVolume, setSfxVolume as setUiVolume } from './audio.js';

export function tilt(id, max = 1.6) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (((h % 1000) + 1000) % 1000) / 1000 * max * 2 - max;
}

export function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 36) {
  burst({ x, y }, { n, kinds: ['ball', 'cube', 'ring', 'star'], speed: 13, size: 12, life: 80 });
}

export function note(msg, ms = 2800) {
  let box = document.querySelector('.lc-toasts');
  if (!box) {
    box = document.createElement('div');
    box.className = 'lc-toasts';
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  const bar = [...document.querySelectorAll('.sh-top')].find((b) => b.offsetParent || getComputedStyle(b).position === 'fixed');
  const r = bar && bar.getBoundingClientRect();
  box.style.top = r && r.bottom > 0 ? `${Math.round(r.bottom + 8)}px` : '';
  const same = [...box.children].find((x) => x.textContent === String(msg) && !x.classList.contains('out'));
  if (same) { same._off?.(); same.remove(); }
  const el = document.createElement('div');
  el.className = 'lc-note';
  el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild.remove();
  const a = setTimeout(() => el.classList.add('out'), ms);
  const b = setTimeout(() => el.remove(), ms + 300);
  el._off = () => { clearTimeout(a); clearTimeout(b); };
}

export function sheet(html, { onClose } = {}) {
  const back = document.createElement('div');
  back.className = 'lc-sheet-back';
  back.innerHTML = `<div class="lc-sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  const opener = document.activeElement;
  let open = true;
  const onKey = (e) => {
    if (e.key === 'Escape' && back === [...document.querySelectorAll('.lc-sheet-back')].pop()) { e.preventDefault(); close(); }
  };
  const close = () => {
    if (!open) return;
    open = false;
    document.removeEventListener('keydown', onKey);
    back.remove();
    if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true });
    onClose && onClose();
  };
  const at = Date.now();
  back.addEventListener('click', (e) => { if (e.target === back && Date.now() - at > 400) close(); });
  back.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  document.body.appendChild(back);
  const sh = back.firstElementChild;
  const h = sh.querySelector('h1, h2, h3');
  if (h) { h.id = h.id || `lc-sheet-h${at}`; sh.setAttribute('aria-labelledby', h.id); }
  sh.focus({ preventScroll: true });
  return { el: sh, close };
}
