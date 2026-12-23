import { quality, onQuality } from './perf.js';

const fine = matchMedia('(hover: hover) and (pointer: fine)').matches && !/Android|iPhone|iPad/.test(navigator.userAgent);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box = null;

const SPOTS = [[7, 24, 0.9, 1], [91, 17, 0.8, 0.6], [4, 72, 1.15, 1.4], [94, 66, 1.05, 1.2], [82, 90, 0.7, 0.8]];
export function initStage(game, { root = '../' } = {}) {
  const dir = `${root}${game}/art/`;
  const de = document.documentElement;
  de.style.setProperty('--art-wide', `url("${new URL(`${dir}wide.webp`, location.href)}")`);
  de.style.setProperty('--art-tall', `url("${new URL(`${dir}tall.webp`, location.href)}")`);
  box = document.createElement('div');
  box.className = 'toy-stage';
  box.setAttribute('aria-hidden', 'true');
  document.body.prepend(box);
  const fill = () => {
    const on = !reduced && innerWidth > 900 && ['high', 'ultra'].includes(quality());
    if (on === !!box.childElementCount) return;
    box.innerHTML = on ? SPOTS.map(([x, y, s, d], i) => `<i style="left:${x}%;top:${y}%;--d:${d};--s:${s};--i:${i}"><img src="${dir}prop${i}.webp" alt="" width="150" height="150" decoding="async"></i>`).join('') : '';
  };
  fill();
  onQuality(fill);
  addEventListener('resize', fill, { passive: true });
  if (!fine) return;
  let queued = false;
  addEventListener('pointermove', (e) => {
    if (queued || !box.childElementCount) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      box.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
      box.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
    });
  }, { passive: true });
}
