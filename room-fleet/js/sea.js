import { cellsOf, fits, FLIGHT, spanOf } from './rules.js';
import { low, rich } from '../../shared/perf.js';

const COLS = 'ABCDEFGHIJKL';
export const nameOf = (size, c) => `${COLS[c % size]}${Math.floor(c / size) + 1}`;
const TAU = Math.PI * 2;
const PAD = 0.62;

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

function hull(g, x, y, w, h, { fill = '#c9d6de', edge = '#0b1c2c', hits = [], n = 2, wide = 0.7, plain = false } = {}) {
  const upright = h > w;
  g.save();
  g.translate(x + w / 2, y + h / 2);
  if (upright) g.rotate(Math.PI / 2);
  const L = Math.max(w, h);
  const u = Math.min(w, h);
  const a = L / 2 - u * 0.1;
  const b = (u * wide) / 2;
  g.beginPath();
  g.moveTo(-a, -b * 0.72);
  g.lineTo(a - u * 0.55, -b);
  g.quadraticCurveTo(a - u * 0.05, -b * 0.55, a, 0);
  g.quadraticCurveTo(a - u * 0.05, b * 0.55, a - u * 0.55, b);
  g.lineTo(-a, b * 0.72);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = Math.max(1.4, u * 0.05);
  g.strokeStyle = edge;
  g.stroke();
  if (!plain) {
    g.fillStyle = 'rgba(8, 26, 42, .32)';
    rr(g, -a + u * 0.18, -b * 0.36, L - u * 0.95, b * 0.72, b * 0.3);
    g.fill();
    for (let i = 0; i < n; i++) {
      const cx = -L / 2 + u * (i + 0.5);
      g.fillStyle = edge;
      g.beginPath();
      g.arc(cx, 0, u * 0.15, 0, TAU);
      g.fill();
      g.fillRect(cx, -u * 0.035, u * 0.32, u * 0.07);
    }
  }
  hits.forEach((v, i) => {
    if (!v) return;
    const cx = -L / 2 + u * (i + 0.5);
    g.strokeStyle = '#ff5a36';
    g.lineWidth = Math.max(2, u * 0.11);
    g.beginPath();
    g.moveTo(cx - u * 0.18, -u * 0.18); g.lineTo(cx + u * 0.18, u * 0.18);
    g.moveTo(cx + u * 0.18, -u * 0.18); g.lineTo(cx - u * 0.18, u * 0.18);
    g.stroke();
  });
  g.restore();
}

function flame(g, x, y, r) {
  for (const [k, c] of [[1, '#e0341a'], [0.68, '#ff9a2e'], [0.36, '#fff0b8']]) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU - Math.PI / 2; const q = r * k * (i % 2 ? 0.62 : 1); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath();
    g.fill();
  }
}
function mark(g, x, y, u, q) {
  if (!q) {
    g.strokeStyle = 'rgba(214, 236, 250, .62)';
    g.lineWidth = Math.max(1.4, u * 0.07);
    g.beginPath();
    g.arc(x, y, u * 0.2, 0, TAU);
    g.stroke();
    return;
  }
  flame(g, x, y, u * 0.45);
  if (q > 1) {
    g.font = `700 ${Math.round(u * 0.56)}px Oswald, "League Gothic", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = Math.max(2.5, u * 0.14);
    g.strokeStyle = '#3a0c04';
    g.strokeText(q, x, y + u * 0.03);
    g.fillStyle = '#fff';
    g.fillText(q, x, y + u * 0.03);
  }
}
function minePic(g, x, y, r) {
  g.strokeStyle = '#1a1030';
  g.lineWidth = Math.max(2, r * 0.22);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
  g.fillStyle = '#c69bff';
  g.beginPath(); g.arc(x, y, r * 0.68, 0, TAU); g.fill();
  g.fillStyle = '#1a1030';
  g.beginPath(); g.arc(x, y, r * 0.26, 0, TAU); g.fill();
}
function water(g, size, o, u) {
  const side = size * u;
  const f = g.createLinearGradient(o, o, o + side, o + side);
  f.addColorStop(0, '#1f6a96');
  f.addColorStop(0.55, '#154c74');
  f.addColorStop(1, '#0c3355');
  g.fillStyle = f;
  g.fillRect(o, o, side, side);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if ((x + y) % 2) { g.fillStyle = 'rgba(255, 255, 255, .035)'; g.fillRect(o + x * u, o + y * u, u, u); }
  g.strokeStyle = 'rgba(190, 226, 246, .2)';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i <= size; i++) { const p = Math.round(o + i * u) + 0.5; g.moveTo(p, o); g.lineTo(p, o + side); g.moveTo(o, p); g.lineTo(o + side, p); }
  g.stroke();
}
function names(g, size, o, u, on = -1) {
  g.font = `600 ${Math.round(Math.min(18, Math.max(9.5, u * 0.44)))}px Figtree, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < size; i++) {
    g.fillStyle = on >= 0 && on % size === i ? '#ffd76a' : 'rgba(226, 238, 246, .72)';
    g.fillText(COLS[i], o + (i + 0.5) * u, o / 2);
    g.fillStyle = on >= 0 && Math.floor(on / size) === i ? '#ffd76a' : 'rgba(226, 238, 246, .72)';
    g.fillText(i + 1, o / 2, o + (i + 0.5) * u);
  }
}
function sized(cv, side) {
  const r = Math.min(2, devicePixelRatio || 1);
  const w = Math.round(side * r);
  if (cv.width !== w) { cv.width = w; cv.height = w; }
  const g = cv.getContext('2d');
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, side, side);
  return g;
}

export function finalMap(cv, res, color, only) {
  const side = cv.clientWidth;
  if (!side) return;
  const g = sized(cv, side);
  const u = side / (res.size + PAD);
  const o = u * PAD;
  water(g, res.size, o, u);
  names(g, res.size, o, u);
  const ids = Object.keys(res.fleets);
  const busy = new Map();
  for (const id of ids) {
    const dim = only && only !== id;
    if (dim) continue;
    for (const [x, y, d, n, h] of res.fleets[id]) {
      const cells = cellsOf(res.size, { x, y, d, n });
      const k = Math.max(...cells.map((c) => busy.get(c) || 0));
      cells.forEach((c) => busy.set(c, k + 1));
      const j = only ? 0 : ((k % 3) - (k ? 1 : 0)) * u * 0.17;
      g.globalAlpha = 0.92;
      hull(g, o + x * u + (d ? j : 0), o + y * u + (d ? 0 : j), (d ? 1 : n) * u, (d ? n : 1) * u, { fill: color(id), hits: only ? [...h].map(Number) : [], n, wide: only ? 0.7 : 0.46, plain: !only });
      g.globalAlpha = 1;
    }
  }
  res.sea.forEach((q, c) => {
    if (q == null) return;
    const x = o + ((c % res.size) + 0.5) * u;
    const y = o + (Math.floor(c / res.size) + 0.5) * u;
    if (!q) { g.globalAlpha = 0.5; mark(g, x, y, u, 0); g.globalAlpha = 1; } else if (!only) flame(g, x + u * 0.3, y - u * 0.3, u * 0.17);
  });
}

export function makeSea(box, { onAim, onShips, onLift, onBump }) {
  box.innerHTML = '<canvas></canvas><canvas></canvas>';
  const [base, top] = box.children;
  let S = null;
  let side = 0;
  let u = 0;
  let o = 0;
  let anim = null;
  let raf = 0;
  let drag = null;

  const mid = (c) => [o + ((c % S.size) + 0.5) * u, o + (Math.floor(c / S.size) + 0.5) * u];
  function measure() {
    const r = box.parentNode.getBoundingClientRect();
    const z = box.parentNode.offsetWidth ? r.width / box.parentNode.offsetWidth : 1;
    const s = Math.floor(Math.min(r.width, r.height) / (z || 1));
    if (s < 40) return false;
    side = s;
    box.style.width = box.style.height = `${s}px`;
    return true;
  }
  function drawBase() {
    if (!S || !side) return;
    u = side / (S.size + PAD);
    o = u * PAD;
    const g = sized(base, side);
    water(g, S.size, o, u);
    names(g, S.size, o, u, S.mode === 'aim' ? S.aim ?? -1 : -1);
    if (S.ships) S.ships.forEach((q, i) => {
      if (drag?.i === i) return;
      g.globalAlpha = S.mode === 'place' ? 1 : 0.62;
      hull(g, o + q.x * u, o + q.y * u, (q.d ? 1 : q.n) * u, (q.d ? q.n : 1) * u, { n: q.n, hits: S.mode === 'place' ? [] : q.h, fill: q.h?.every((v) => v) ? '#6d7780' : '#d3dee5' });
      g.globalAlpha = 1;
    });
    S.sea?.forEach((q, c) => { if (q != null) mark(g, ...mid(c), u, q); });
  }
  function drawTop(now) {
    if (!S || !side) return;
    const g = sized(top, side);
    if (drag?.moved) {
      const q = drag.ship;
      const bad = !drag.ok;
      const px = o + q.x * u; const py = o + q.y * u;
      if (drag.on) { g.fillStyle = bad ? 'rgba(255, 80, 50, .35)' : 'rgba(255, 215, 106, .3)'; g.fillRect(px, py, (q.d ? 1 : q.n) * u, (q.d ? q.n : 1) * u); }
      g.globalAlpha = 0.95;
      hull(g, drag.px - drag.dx, drag.py - drag.dy, (q.d ? 1 : q.n) * u, (q.d ? q.n : 1) * u, { n: q.n, fill: bad ? '#ff9a80' : '#fff2cc' });
      g.globalAlpha = 1;
    }
    if (S.mode === 'aim' && S.aim != null) {
      const [x, y] = mid(S.aim);
      const col = S.bad ? '#ff6b4a' : S.ghost ? '#c69bff' : '#ffd76a';
      g.fillStyle = S.ghost ? 'rgba(198, 155, 255, .13)' : 'rgba(255, 215, 106, .13)';
      g.fillRect(o, y - u / 2, S.size * u, u);
      g.fillRect(x - u / 2, o, u, S.size * u);
      if (S.lock && S.ghost && !S.bad) minePic(g, x, y, u * 0.42);
      g.strokeStyle = 'rgba(4, 16, 28, .7)';
      for (const w of [Math.max(5, u * 0.2), Math.max(2.4, u * 0.1)]) {
        g.lineWidth = w;
        g.beginPath(); g.arc(x, y, u * 0.44, 0, TAU);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + dx * u * 0.28, y + dy * u * 0.28); g.lineTo(x + dx * u * 0.72, y + dy * u * 0.72); }
        g.stroke();
        g.strokeStyle = col;
      }
      if (S.lock && !S.ghost) { g.fillStyle = '#ff5a36'; g.beginPath(); g.arc(x, y, u * 0.16, 0, TAU); g.fill(); }
    }
    if (anim) step(g, now);
  }
  function step(g, now) {
    const t = now - anim.t0;
    const A = anim;
    const cheap = low();
    A.shots.forEach((q) => {
      const [x, y] = mid(q.c);
      const k = (t - (q.at - FLIGHT)) / FLIGHT;
      if (k > 0 && k < 1) {
        const e = k * k * (3 - 2 * k);
        const pos = (v) => { const sx = o + q.sx * S.size * u; const sy = side + u; return [sx + (x - sx) * v, sy + (y - sy) * v - Math.sin(v * Math.PI) * side * 0.34]; };
        const [px, py] = pos(e);
        const r = u * (0.13 + 0.2 * Math.sin(e * Math.PI));
        if (!cheap) {
          g.lineCap = 'round';
          const [ax, ay] = pos(Math.max(0, e - 0.09));
          g.strokeStyle = 'rgba(255, 200, 120, .55)';
          g.lineWidth = r * 1.1;
          g.beginPath(); g.moveTo(ax, ay); g.lineTo(px, py); g.stroke();
        }
        g.fillStyle = 'rgba(0, 10, 20, .3)';
        g.beginPath(); g.ellipse(q.sx * S.size * u + o + (x - q.sx * S.size * u - o) * e, side + (y - side) * e, r, r * 0.5, 0, 0, TAU); g.fill();
        g.fillStyle = '#20262c';
        g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
        g.fillStyle = '#ffce7a';
        g.beginPath(); g.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, TAU); g.fill();
      }
      if (t >= q.at && !q.done) {
        q.done = true;
        const b = base.getContext('2d');
        if (!q.mine) mark(b, x, y, u, q.q);
        A.onLand?.(q);
      }
      const f = (t - q.at) / (q.q || q.mine ? 620 : 520);
      if (f > 0 && f < 1) {
        const big = q.mine ? 1.5 : q.q ? 1 + Math.min(3, q.q) * 0.16 : 1;
        g.globalAlpha = 1 - f;
        g.lineWidth = Math.max(2, u * 0.16 * (1 - f));
        g.strokeStyle = q.mine ? '#c69bff' : q.q ? '#ffb14a' : '#e8f6ff';
        g.beginPath(); g.arc(x, y, u * (0.25 + f * 0.9 * big), 0, TAU); g.stroke();
        if (q.q || q.mine) { g.globalAlpha = Math.max(0, 1 - f * 1.6); g.fillStyle = q.mine ? '#e6d0ff' : '#fff0b8'; g.beginPath(); g.arc(x, y, u * 0.55 * big * (0.6 + f), 0, TAU); g.fill(); g.globalAlpha = 1 - f; }
        const bits = cheap ? 4 : rich() ? 12 : 8;
        g.fillStyle = q.mine ? '#c69bff' : q.q ? '#ff7a2c' : '#dff2ff';
        for (let i = 0; i < bits; i++) {
          const a = (i / bits) * TAU + q.c;
          const d = u * big * (0.3 + f * (0.7 + (i % 3) * 0.28));
          const lift = q.q || q.mine ? 0 : Math.sin(f * Math.PI) * u * 0.7;
          g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - lift, u * 0.1 * (1.3 - f), 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
      }
    });
    if (t > A.end) { const f = A.onEnd; anim = null; drawBase(); f?.(); }
  }
  function loop(now) {
    raf = 0;
    drawTop(now);
    if (anim) raf = requestAnimationFrame(loop);
  }
  const redraw = () => { drawBase(); if (!raf) drawTop(performance.now()); };

  const at = (e) => {
    const r = box.getBoundingClientRect();
    const z = r.width / side;
    return [(e.clientX - r.left) / z, (e.clientY - r.top) / z];
  };
  const cell = (x, y) => { const lim = (v) => Math.max(0, Math.min(S.size - 1, Math.floor((v - o) / u))); return lim(y) * S.size + lim(x); };
  const free = (q, i) => { if (!fits(S.size, q)) return false; const mine = new Set(S.ships.flatMap((z, j) => (j === i ? [] : cellsOf(S.size, z)))); return cellsOf(S.size, q).every((c) => !mine.has(c)); };
  box.addEventListener('pointerdown', (e) => {
    if (!S || anim || e.button > 0) return;
    const [x, y] = at(e);
    if (S.mode === 'aim') { e.preventDefault(); drag = { aim: true, id: e.pointerId }; try { box.setPointerCapture(e.pointerId); } catch { /* synthetic */ } onAim(cell(x, y), false); return; }
    if (S.mode !== 'place') return;
    const c = cell(x, y);
    let i = S.ships.findIndex((q) => cellsOf(S.size, q).includes(c));
    if (i < 0) { const d = S.ships.map((q, j) => [Math.min(...cellsOf(S.size, q).map((k) => Math.hypot(mid(k)[0] - x, mid(k)[1] - y))), j]).sort((a, b) => a[0] - b[0])[0]; if (d[0] < Math.max(26, u)) i = d[1]; }
    if (i < 0) return;
    e.preventDefault();
    try { box.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
    const q = S.ships[i];
    drag = { i: -1, k: i, id: e.pointerId, x0: x, y0: y, px: x, py: y, dx: x - (o + q.x * u), dy: y - (o + q.y * u), ship: { ...q }, ok: true, on: true, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !S) return;
    const [x, y] = at(e);
    if (drag.aim) { onAim(cell(x, y), false); return; }
    if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) < 7) return;
    if (!drag.moved) { drag.moved = true; drag.i = drag.k; onLift(); drawBase(); }
    drag.px = x;
    drag.py = y;
    const q = drag.ship;
    q.x = Math.max(0, Math.min(S.size - (q.d ? 1 : q.n), Math.round((x - drag.dx - o) / u)));
    q.y = Math.max(0, Math.min(S.size - (q.d ? q.n : 1), Math.round((y - drag.dy - o) / u)));
    drag.ok = free(q, drag.k);
    drawTop(performance.now());
  });
  const end = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return;
    const D = drag;
    drag = null;
    if (!S) return;
    if (D.aim) { if (S.mode === 'aim' && S.aim != null) onAim(S.aim, true); return; }
    const list = S.ships.map((q) => ({ ...q }));
    if (S.mode === 'place' && !cancel) {
      if (D.moved) { if (D.ok) { list[D.k] = D.ship; S.ships = list; onShips(list, 'drop'); } else onBump(); } else {
        const q = list[D.k];
        const t = { ...q, d: q.d ? 0 : 1 };
        const tries = [];
        for (let a = 0; a < q.n; a++) for (let b = 0; b < q.n; b++) tries.push({ ...t, x: q.x + (q.d ? -a : b), y: q.y + (q.d ? b : -a) });
        const ok = tries.sort((a, b) => Math.abs(a.x - q.x) + Math.abs(a.y - q.y) - Math.abs(b.x - q.x) - Math.abs(b.y - q.y)).find((z) => free(z, D.k));
        if (ok) { list[D.k] = ok; S.ships = list; onShips(list, 'turn'); } else onBump();
      }
    }
    redraw();
  };
  box.addEventListener('pointerup', (e) => end(e, false));
  box.addEventListener('pointercancel', (e) => end(e, true));
  new ResizeObserver(() => { if (measure()) redraw(); }).observe(box.parentNode);
  measure();

  return {
    el: box,
    dragging: () => !!drag?.moved && !drag.aim,
    busy: () => !!anim,
    drop() { if (drag && !drag.aim) drag = null; },
    set(next) { S = next; if (!side) measure(); redraw(); },
    aim(c, bad, lock) { if (!S) return; S.aim = c; S.bad = bad; S.lock = lock; redraw(); },
    volley(shots, { onLand, onEnd }) {
      const span = spanOf(shots.length);
      const list = shots.map((q, i) => ({ ...q, at: FLIGHT + (shots.length > 1 ? (i / (shots.length - 1)) * span : 0), sx: ((i * 0.618) % 1) * 0.9 + 0.05 }));
      anim = { t0: performance.now(), shots: list, end: FLIGHT + span + 640, onLand, onEnd };
      if (!raf) raf = requestAnimationFrame(loop);
    },
    stop() { anim = null; },
    point(c) { const r = box.getBoundingClientRect(); const z = r.width / side; const [x, y] = mid(c); return { x: r.left + x * z, y: r.top + y * z }; },
  };
}
