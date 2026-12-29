export function gridOf(w, h, n, { ratio = 1, gap = 6, max = 120, min = 26 } = {}) {
  let best = { size: min, cols: Math.max(1, Math.floor((w + gap) / (min + gap))), off: Infinity };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const size = Math.min(max, (w - gap * (cols - 1)) / cols, ((h - gap * (rows - 1)) / rows) / ratio);
    const off = Math.abs(Math.log((cols / rows / ratio) / (w / h)));
    if (size > best.size + 0.5 || (size > best.size - 0.5 && off < best.off)) best = { size: Math.max(size, min), cols, off };
  }
  return { size: Math.floor(best.size), cols: best.cols };
}
export function watchGrid(el, count, opts = {}) {
  let last = '';
  const run = () => {
    const r = el.getBoundingClientRect();
    const n = count();
    if (!r.width || !r.height || !n) return;
    const z = el.offsetWidth ? r.width / el.offsetWidth : 1;
    const o = typeof opts === 'function' ? opts() : opts;
    const g = gridOf(r.width / z, r.height / z, n, o);
    const key = `${g.size}:${g.cols}`;
    if (key === last) return;
    last = key;
    el.style.setProperty('--s', `${g.size}px`);
    el.style.setProperty('--cols', g.cols);
    el.style.setProperty('--gap', `${o.gap ?? 6}px`);
    el.classList.toggle('tiny', g.size < 46);
    el.classList.toggle('roomy', g.size >= 74);
  };
  new ResizeObserver(run).observe(el);
  return () => { run(); };
}
