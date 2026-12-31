import { dprCap } from './perf.js';
import { ic } from './icons.js';
import { INKS, PENS, PAPER, W, H, packed, unpack } from './ink.js';

const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const inkOf = (c) => (c === 1 ? PAPER : INKS[c] || INKS[0]);
function flood(cx, x0, y0, col) {
  const { width: w, height: h } = cx.canvas;
  const x = Math.max(0, Math.min(w - 1, Math.round(x0)));
  const y = Math.max(0, Math.min(h - 1, Math.round(y0)));
  const img = cx.getImageData(0, 0, w, h);
  const d = img.data;
  const at = (y * w + x) * 4;
  const [tr, tg, tb] = [d[at], d[at + 1], d[at + 2]];
  const [r, g, b] = rgb(col);
  if (Math.abs(tr - r) + Math.abs(tg - g) + Math.abs(tb - b) < 12) return;
  const seen = new Uint8Array(w * h);
  const same = (i) => !seen[i] && Math.abs(d[i * 4] - tr) + Math.abs(d[i * 4 + 1] - tg) + Math.abs(d[i * 4 + 2] - tb) < 150;
  const stack = [y * w + x];
  while (stack.length) {
    let i = stack.pop();
    if (!same(i)) continue;
    const row = Math.floor(i / w) * w;
    while (i > row && same(i - 1)) i--;
    let up = false; let down = false;
    for (; i < row + w && same(i); i++) {
      seen[i] = 1;
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b;
      if (i >= w) { const u = same(i - w); if (u && !up) stack.push(i - w); up = u; }
      if (i < w * (h - 1)) { const v = same(i + w); if (v && !down) stack.push(i + w); down = v; }
    }
  }
  cx.putImageData(img, 0, 0);
}
export function blank(cx) { cx.fillStyle = PAPER; cx.fillRect(0, 0, cx.canvas.width, cx.canvas.height); }
export function stroke(cx, s, upto = Infinity) {
  const k = cx.canvas.width / W;
  const p = s.p;
  if (s.f) { flood(cx, p[0] * k, p[1] * k, inkOf(s.c)); return; }
  const n = Math.min(p.length, upto);
  cx.strokeStyle = cx.fillStyle = inkOf(s.c);
  cx.lineWidth = Math.max(1, PENS[s.w] * k);
  cx.lineCap = cx.lineJoin = 'round';
  cx.beginPath();
  if (n <= 2) { cx.arc(p[0] * k, p[1] * k, cx.lineWidth / 2, 0, 7); cx.fill(); return; }
  cx.moveTo(p[0] * k, p[1] * k);
  for (let i = 2; i + 3 < n; i += 2) cx.quadraticCurveTo(p[i] * k, p[i + 1] * k, ((p[i] + p[i + 2]) / 2) * k, ((p[i + 1] + p[i + 3]) / 2) * k);
  cx.lineTo(p[n - 2] * k, p[n - 1] * k);
  cx.stroke();
}
export function paint(cv, ink, { ms = 0 } = {}) {
  const segs = unpack(ink);
  const r = cv.getBoundingClientRect();
  const w = Math.max(80, Math.round((r.width || 320) * Math.min(devicePixelRatio || 1, dprCap(), 2)));
  if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * H / W); }
  const cx = cv.getContext('2d', { willReadFrequently: segs.some((s) => s.f) });
  const run = cv._run = {};
  blank(cx);
  if (!ms || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { segs.forEach((s) => stroke(cx, s)); return; }
  const total = segs.reduce((a, s) => a + s.p.length + 6, 0) || 1;
  let i = 0; let at = 0; let spent = 0;
  const t0 = performance.now();
  const step = (now) => {
    if (cv._run !== run || !cv.isConnected) return;
    const want = Math.min(1, (now - t0) / ms) * total;
    while (i < segs.length && spent < want) {
      const s = segs[i];
      const n = Math.max(4, Math.min(s.p.length, at + Math.ceil(want - spent) + 2) & ~1);
      if (s.f || n >= s.p.length) { stroke(cx, s); spent += s.p.length - at + 6; i++; at = 0; continue; }
      stroke(cx, s, n);
      spent += n - at;
      at = n;
      break;
    }
    if (i < segs.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const svg = (d) => `<svg class="ic-s" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  fill: svg('<path d="M4 11L11 4l8 8-7 7a2 2 0 0 1-3 0l-5-5a2 2 0 0 1 0-3zM4.500 12.500h14M21 15.500s-2 2.300-2 3.700a2 2 0 0 0 4 0c0-1.400-2-3.700-2-3.700z"/>'),
  rub: svg('<path d="M8 19.500L3.500 15a2 2 0 0 1 0-3L12 3.500a2 2 0 0 1 3 0l5.500 5.500a2 2 0 0 1 0 3l-7.500 7.500zM7.500 8.500l8 8M8 19.500h13"/>'),
  undo: svg('<path d="M4 9h10a6 6 0 0 1 0 12H9M8.500 4L3.500 9l5 5"/>'),
  bin: svg('<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500l1 14h10l1-14M10 11v5.500M14 11v5.500"/>'),
};
export function makePad(root, { label = {}, onChange = () => {}, sound = () => {} } = {}) {
  let segs = [];
  let tool = 'pen'; let col = 0; let size = 1;
  let live = null; let wiped = null;
  const l = (k) => label[k] || k;
  const inks = INKS.map((c, i) => (i === 1 ? '' : `<button type="button" class="pd-c" data-c="${i}" style="--c:${c}" aria-label="${l('colour')} ${i + 1}"></button>`)).join('');
  root.innerHTML = `<div class="pd-wrap"><canvas class="pd-cv"></canvas></div><div class="pd-tools"><div class="pd-inks">${inks}</div><div class="pd-row">${PENS.map((w, i) => `<button type="button" class="pd-s" data-s="${i}" aria-label="${l('size')} ${i + 1}"><i style="--d:${[5, 11, 20][i]}px"></i></button>`).join('')}${['pen', 'fill', 'rub', 'undo', 'bin'].map((k) => `<button type="button" class="pd-t" data-k="${k}" aria-label="${l(k)}">${k === 'pen' ? ic('pencil') : ICON[k]}</button>`).join('')}</div></div>`;
  const cv = root.querySelector('canvas');
  const wrap = root.querySelector('.pd-wrap');
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const all = () => { blank(cx); segs.forEach((s) => stroke(cx, s)); };
  const fit = () => {
    const r = wrap.getBoundingClientRect();
    const z = wrap.offsetWidth ? r.width / wrap.offsetWidth : 1;
    const w = Math.floor(Math.min(r.width, (r.height * W) / H) / z);
    if (w < 20) return;
    cv.style.width = `${w}px`;
    cv.style.height = `${Math.round((w * H) / W)}px`;
    const px = Math.round(w * z * Math.min(devicePixelRatio || 1, dprCap(), 2));
    if (cv.width === px) return;
    cv.width = px;
    cv.height = Math.round((px * H) / W);
    all();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(wrap);
  const mark = () => {
    root.querySelectorAll('.pd-c').forEach((b) => b.classList.toggle('on', Number(b.dataset.c) === col && tool !== 'rub'));
    root.querySelectorAll('.pd-s').forEach((b) => b.classList.toggle('on', Number(b.dataset.s) === size));
    root.querySelectorAll('.pd-t').forEach((b) => b.classList.toggle('on', b.dataset.k === tool));
    root.querySelector('[data-k=undo]').disabled = !segs.length && !wiped;
    root.querySelector('[data-k=bin]').disabled = !segs.length;
    cv.dataset.tool = tool;
  };
  const at = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(W, Math.round(((e.clientX - r.left) / r.width) * W))), Math.max(0, Math.min(H, Math.round(((e.clientY - r.top) / r.height) * H)))]; };
  const done = () => { if (!live) return; live = null; mark(); onChange(segs.length); };
  cv.addEventListener('pointerdown', (e) => {
    if (live || (e.button && e.pointerType === 'mouse')) return;
    e.preventDefault();
    wiped = null;
    if (segs.length >= 400) return;
    if (tool === 'fill') { const s = { f: 1, c: col, p: at(e) }; segs.push(s); stroke(cx, s); sound('fill'); mark(); onChange(segs.length); return; }
    try { cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    live = { id: e.pointerId, s: { c: tool === 'rub' ? 1 : col, w: tool === 'rub' ? Math.max(1, size) : size, p: at(e) } };
    segs.push(live.s);
    stroke(cx, live.s);
    sound('pen');
  });
  cv.addEventListener('pointermove', (e) => {
    if (!live || e.pointerId !== live.id) return;
    const more = e.getCoalescedEvents?.() || [];
    for (const ev of more.length ? more : [e]) {
      const p = at(ev);
      const q = live.s.p;
      if (q.length > 6000 || Math.abs(p[0] - q[q.length - 2]) + Math.abs(p[1] - q[q.length - 1]) < 4) continue;
      q.push(...p);
      stroke(cx, { ...live.s, p: q.slice(-6) });
    }
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(k, (e) => { if (live && e.pointerId === live.id) done(); });
  cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { c, s, k } = b.dataset;
    if (c != null) { col = Number(c); if (tool === 'rub') tool = 'pen'; } else if (s != null) size = Number(s);
    else if (k === 'undo') { if (wiped) { segs = wiped; wiped = null; } else segs.pop(); all(); onChange(segs.length); } else if (k === 'bin') { wiped = segs; segs = []; all(); onChange(0); } else if (k) tool = k; else return;
    sound('tap');
    mark();
  });
  mark();
  fit();
  return { get segs() { return segs; }, set(v) { segs = v; all(); mark(); }, ink: (cap) => packed(segs, cap), empty: () => !segs.length, el: root, destroy() { ro.disconnect(); } };
}
