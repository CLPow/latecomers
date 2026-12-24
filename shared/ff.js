const coarse = typeof matchMedia !== 'undefined' ? matchMedia('(pointer: coarse)') : null;
const listeners = [];
let current = null;
let full = { w: 0, h: 0 };

const typing = () => { const e = document.activeElement; return !!e && (e.isContentEditable || e.matches('textarea, input:not([type=button], [type=checkbox], [type=radio], [type=range], [type=file], [type=color])')); };
function viewHeight() {
  const w = innerWidth;
  const h = innerHeight;
  if (typing() && w === full.w && h < full.h) return full.h;
  full = { w, h };
  return h;
}

export function formFactor() {
  if (typeof window === 'undefined') return 'desk';
  const w = innerWidth;
  const h = innerHeight;
  const touch = !!coarse?.matches;
  if (w <= 760) return 'phone';
  if (touch && (Math.min(w, h) <= 540 || w <= 1024)) return 'phone';
  if (h <= 460) return 'phone';
  return 'desk';
}

export const deskZoom = () => (isPhone() ? 1 : innerWidth >= 2400 && innerHeight >= 1300 ? 1.5 : innerWidth >= 1800 && innerHeight >= 980 ? 1.2 : 1);
export const isPhone = () => (current ?? formFactor()) === 'phone';
export const isDesk = () => !isPhone();
export const onFormFactor = (f) => listeners.push(f);

function apply() {
  const ff = formFactor();
  const vh = viewHeight();
  const land = innerWidth > vh;
  const de = document.documentElement;
  if (ff === 'phone') de.style.setProperty('--vh', vh + 'px');
  else de.style.removeProperty('--vh');
  de.classList.toggle('ff-phone', ff === 'phone');
  de.classList.toggle('ff-desk', ff === 'desk');
  de.classList.toggle('ff-land', ff === 'phone' && land);
  const z = ff === 'desk' ? (innerWidth >= 2400 && innerHeight >= 1300 ? 1.5 : innerWidth >= 1800 && innerHeight >= 980 ? 1.2 : 1) : 1;
  de.style.setProperty('--z', String(z));
  if (ff !== current) {
    const was = current;
    current = ff;
    if (was) listeners.forEach((f) => { try { f(ff); } catch { /* listener failed */ } });
  }
}

if (typeof document !== 'undefined') {
  let soon = 0;
  let late = 0;
  const settle = () => {
    apply();
    clearTimeout(soon);
    clearTimeout(late);
    soon = setTimeout(apply, 80);
    late = setTimeout(apply, 500);
  };
  settle();
  addEventListener('resize', settle, { passive: true });
  addEventListener('orientationchange', settle);
  globalThis.visualViewport?.addEventListener('resize', settle, { passive: true });
  addEventListener('pageshow', settle);
  document.addEventListener('focusout', () => setTimeout(apply, 350));
  coarse?.addEventListener?.('change', apply);
}
