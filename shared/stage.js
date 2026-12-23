import { quality, onQuality } from './perf.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = new URL(import.meta.url).search;
let box = null;
for (const k of ['felt', 'wood', 'rosewood', 'marble', 'steel', 'rock']) document.documentElement.style.setProperty(`--tex-${k}`, `url("${new URL(`tex/${k}.webp${V}`, import.meta.url).href}")`);

export const artUrl = (game, name, root = '../') => new URL(`${root}${game}/art/${name}.webp${V}`, location.href).href;
export function setBackdrop(game, wide = 'wide', tall = 'tall', root = '../') {
  const st = document.documentElement.style;
  st.setProperty('--art-wide', `url("${artUrl(game, wide, root)}")`);
  st.setProperty('--art-tall', `url("${artUrl(game, tall, root)}")`);
}
export function initStage(game, { root = '../' } = {}) {
  setBackdrop(game, 'wide', 'tall', root);
  box = document.createElement('div');
  box.className = 'toy-stage';
  box.setAttribute('aria-hidden', 'true');
  document.body.prepend(box);
  const fill = () => {
    const n = reduced || innerWidth < 900 ? 0 : { high: 7, ultra: 16 }[quality()] || 0;
    if (n === box.childElementCount) return;
    box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--x:${(i * 61.8 + 7) % 100}%;--s:${3 + (i * 7) % 5}px;--d:${17 + (i * 5) % 13}s;--w:-${(i * 3.7) % 23}s;--dx:${(i % 2 ? 1 : -1) * (30 + (i * 23) % 90)}px"></i>`).join('');
  };
  fill();
  onQuality(fill);
  addEventListener('resize', fill, { passive: true });
}
