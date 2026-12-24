import { quality, dprCap } from './perf.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const K = { low: 0.3, med: 0.65, high: 1, ultra: 1.8 };
const amount = () => (reduced.matches ? 0 : K[quality()] ?? 1);
export const calmFx = () => reduced.matches || quality() === 'low';
export const FOIL = ['#f0d49a', '#cfa157', '#8a6430', '#fff1d0'];
export const TOY = FOIL;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function pt(p) {
  if (typeof p === 'string') p = document.querySelector(p);
  if (!p) return { x: innerWidth / 2, y: innerHeight * 0.42 };
  if (p.getBoundingClientRect) {
    const r = p.getBoundingClientRect();
    return { x: Math.max(0, Math.min(innerWidth, r.left + r.width / 2)), y: Math.max(0, Math.min(innerHeight, r.top + r.height / 2)), w: r.width, h: r.height };
  }
  if (p.width != null && p.left != null) return { x: p.left + p.width / 2, y: p.top + p.height / 2, w: p.width, h: p.height };
  return p;
}

let layer = null;
let cv = null;
let g = null;
let dpr = 1;
let parts = [];
let raf = 0;
let last = 0;
function mount() {
  if (layer?.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'jx';
  layer.setAttribute('aria-hidden', 'true');
  cv = document.createElement('canvas');
  layer.append(cv);
  document.body.append(layer);
  g = cv.getContext('2d');
  size();
  return layer;
}
function size() {
  if (!cv) return;
  dpr = Math.min(devicePixelRatio || 1, dprCap(), 2);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', size, { passive: true });

const art = new Map();
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const t = k < 0 ? 0 : 255;
  const a = Math.abs(k);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t - v) * a)).join()})`;
}
const PAL = { ball: 'ember', cube: 'leaf', ring: 'band' };
function sprite(name, color) {
  const kind = PAL[name] || name;
  const id = kind + color;
  if (art.has(id)) return art.get(id);
  const c = document.createElement('canvas');
  c.width = c.height = 72;
  const x = c.getContext('2d');
  x.translate(36, 36);
  const metal = () => { const m = x.createLinearGradient(-26, -26, 26, 26); m.addColorStop(0, shade(color, 0.55)); m.addColorStop(0.42, color); m.addColorStop(0.56, shade(color, 0.3)); m.addColorStop(1, shade(color, -0.55)); return m; };
  x.beginPath();
  if (kind === 'ember') {
    const e = x.createRadialGradient(0, 0, 0, 0, 0, 34);
    e.addColorStop(0, '#fffaf0'); e.addColorStop(0.14, shade(color, 0.45)); e.addColorStop(0.32, color); e.addColorStop(0.5, `${color}55`); e.addColorStop(1, `${color}00`);
    x.fillStyle = e; x.arc(0, 0, 34, 0, 7); x.fill();
  } else if (kind === 'leaf') { x.fillStyle = metal(); x.rect(-20, -13, 40, 26); x.fill(); } else if (kind === 'card') {
    x.fillStyle = metal(); x.roundRect(-19, -28, 38, 56, 3); x.fill();
    x.strokeStyle = 'rgba(240,212,154,.7)'; x.lineWidth = 1.5; x.strokeRect(-14, -23, 28, 46);
  } else if (kind === 'band') { x.strokeStyle = metal(); x.lineWidth = 5; x.arc(0, 0, 26, 0, 7); x.stroke(); } else if (kind === 'coin') {
    x.fillStyle = metal(); x.arc(0, 0, 30, 0, 7); x.fill();
    x.strokeStyle = shade(color, -0.5); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 23, 0, 7); x.stroke();
    x.fillStyle = shade(color, -0.6); x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 0); x.lineTo(0, 13); x.lineTo(-9, 0); x.closePath(); x.fill();
  } else if (kind === 'shard') { x.fillStyle = metal(); x.moveTo(-28, 10); x.lineTo(-4, -27); x.lineTo(24, -11); x.lineTo(9, 25); x.closePath(); x.fill(); } else if (kind === 'star') {
    const e = x.createRadialGradient(0, 0, 0, 0, 0, 34);
    e.addColorStop(0, '#ffffff'); e.addColorStop(0.25, shade(color, 0.5)); e.addColorStop(1, `${color}00`);
    x.fillStyle = e; x.moveTo(0, -34); x.quadraticCurveTo(2, -2, 34, 0); x.quadraticCurveTo(2, 2, 0, 34); x.quadraticCurveTo(-2, 2, -34, 0); x.quadraticCurveTo(-2, -2, 0, -34); x.fill();
  } else if (kind === 'smoke') {
    const e = x.createRadialGradient(0, 0, 2, 0, 0, 34);
    e.addColorStop(0, color); e.addColorStop(0.5, `${color}66`); e.addColorStop(1, `${color}00`);
    x.fillStyle = e; x.arc(0, 0, 34, 0, 7); x.fill();
  } else {
    const e = x.createLinearGradient(-34, 0, 34, 0);
    e.addColorStop(0, `${color}00`); e.addColorStop(0.7, color); e.addColorStop(1, '#fffaf0');
    x.fillStyle = e; x.moveTo(-34, 0); x.lineTo(28, -2.6); x.lineTo(34, 0); x.lineTo(28, 2.6); x.closePath(); x.fill();
  }
  art.set(id, c);
  return c;
}

function frame(now) {
  const dt = Math.min(3, (now - last) / 16.67);
  last = now;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  const keep = [];
  for (const p of parts) {
    if (p.delay > 0) { p.delay -= dt * 16.67; keep.push(p); continue; }
    p.t += dt / p.life;
    if (p.t >= 1) { p.done?.(); continue; }
    let { x, y } = p;
    let a = p.t > 0.7 ? (1 - p.t) / 0.3 : 1;
    let s = p.size;
    if (p.path) {
      const e = p.t < 0.5 ? 2 * p.t * p.t : 1 - (2 - 2 * p.t) ** 2 / 2;
      const i = 1 - e;
      x = i * i * p.path[0] + 2 * i * e * p.path[2] + e * e * p.path[4];
      y = i * i * p.path[1] + 2 * i * e * p.path[3] + e * e * p.path[5];
      a = Math.min(1, p.t * 8);
    } else if (p.wave) {
      const e = 1 - (1 - p.t) ** 3;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalAlpha = (1 - p.t) ** 1.2;
      g.lineWidth = Math.max(0.6, p.width * 0.3 * (1 - e * 0.85));
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = p.color;
      g.beginPath();
      g.ellipse(x, y, Math.max(1, s * e), Math.max(1, s * e * p.squash), 0, 0, 7);
      g.stroke();
      g.globalAlpha *= 0.28;
      g.lineWidth = Math.max(1, p.width * 1.3 * (1 - e * 0.6));
      g.stroke();
      g.globalCompositeOperation = 'source-over';
      keep.push(p);
      continue;
    } else {
      p.vx *= p.drag ** dt;
      p.vy = p.vy * p.drag ** dt + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.floor && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -0.45; p.vx *= 0.7; }
      x = p.x; y = p.y;
      if (p.grow) s *= 1 + p.t * p.grow;
    }
    p.rot += p.vr * dt;
    const r = p.aim ? Math.atan2(p.vy, p.vx) : p.rot;
    const flip = p.tumble ? Math.cos(p.rot * 1.7) : 1;
    const co = Math.cos(r) * s * dpr / 36;
    const si = Math.sin(r) * s * dpr / 36;
    g.setTransform(co * flip, si * flip, -si, co, x * dpr, y * dpr);
    g.globalAlpha = a * p.alpha;
    if (p.add) g.globalCompositeOperation = 'lighter';
    g.drawImage(p.img, -36, -36);
    if (p.add) g.globalCompositeOperation = 'source-over';
    keep.push(p);
  }
  parts = keep;
  if (parts.length) raf = requestAnimationFrame(frame);
  else { raf = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
}
function push(p) {
  if (parts.length > 900) return;
  mount();
  parts.push({ t: 0, delay: 0, alpha: 1, rot: Math.random() * 6, vr: 0, drag: 0.97, g: 0, vx: 0, vy: 0, life: 50, size: 10, ...p });
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

export function burst(at, { n = 26, colors = TOY, kinds = ['ball', 'cube', 'ring'], speed = 9, gravity = 0.32, size = 11, life = 58, dir = -Math.PI / 2, cone = Math.PI * 2, delay = 0, floor = 0 } = {}) {
  const k = amount();
  if (!k || document.hidden) return;
  const p = pt(at);
  const count = Math.max(3, Math.round(n * k));
  for (let i = 0; i < count; i++) {
    const a = dir + (Math.random() - 0.5) * cone;
    const v = speed * (0.35 + Math.random() * 0.85);
    const kind = kinds[i % kinds.length];
    const glow = kind === 'ball' || kind === 'ember' || kind === 'star';
    push({ img: sprite(kind, colors[i % colors.length]), x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity * (glow ? 0.45 : 1), drag: glow ? 0.94 : 0.965, add: glow, size: size * (0.5 + Math.random() * 0.8), life: life * (0.65 + Math.random() * 0.7), vr: (Math.random() - 0.5) * (kind === 'star' ? 0.04 : 0.3), tumble: !glow, delay, floor });
  }
}
export function sparks(at, { n = 18, color = '#ffc56a', speed = 13, dir = 0, cone = Math.PI * 2, life = 24, size = 16, delay = 0 } = {}) {
  const k = amount();
  if (!k || document.hidden) return;
  const p = pt(at);
  for (let i = 0; i < Math.max(4, n * k); i++) {
    const a = dir + (Math.random() - 0.5) * cone;
    const v = speed * (0.5 + Math.random() * 0.8);
    push({ img: sprite('spark', color), x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.9, g: 0.16, aim: true, add: true, size: size * (0.6 + Math.random() * 0.7), life: life * (0.7 + Math.random() * 0.6), delay });
  }
}
export function smoke(at, { n = 10, color = '#6b5a48', size = 34, speed = 3.4, life = 46, delay = 0, rise = -0.04 } = {}) {
  const k = amount();
  if (!k || document.hidden) return;
  const p = pt(at);
  for (let i = 0; i < Math.max(3, n * k); i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random());
    push({ img: sprite('smoke', color), x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.93, g: rise, grow: 1.8, alpha: 0.42, size: size * (0.5 + Math.random() * 0.7), life: life * (0.7 + Math.random() * 0.6), delay });
  }
}
export function wave(at, { color = '#f0d49a', size = 150, width = 16, life = 30, delay = 0, squash = 1 } = {}) {
  if (reduced.matches || document.hidden) return;
  const p = pt(at);
  push({ wave: true, x: p.x, y: p.y, color, size, width, life, delay, squash });
}
export function stream(from, to, { n = 8, kind = 'coin', color = '#d8a94f', size = 14, dur = 620, gap = 55, arc = 110, onHit } = {}) {
  const a = pt(from);
  const b = pt(to);
  const k = amount();
  if (!k || document.hidden) { onHit?.(0, true); return Promise.resolve(); }
  const count = Math.max(2, Math.round(n * Math.min(1.3, k)));
  return new Promise((ok) => {
    for (let i = 0; i < count; i++) {
      const j = (Math.random() - 0.5) * 90;
      push({ img: sprite(kind, color), size, life: dur / 16.67, delay: i * gap, vr: 0.16, tumble: true, path: [a.x + (Math.random() - 0.5) * 24, a.y + (Math.random() - 0.5) * 24, (a.x + b.x) / 2 + j, Math.min(a.y, b.y) - arc - Math.random() * 50, b.x, b.y],
        done: () => { onHit?.(i, i === count - 1); if (i === count - 1) ok(); } });
    }
    setTimeout(ok, dur + count * gap + 900);
  });
}
export function zap(from, to, { color = '#ffd58a', width = 4 } = {}) {
  if (reduced.matches || document.hidden) return;
  const a = pt(from);
  const b = pt(to);
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'jx-zap');
  const line = () => { let d = `M${a.x} ${a.y}`; for (let i = 1; i < 9; i++) { const t = i / 9; d += `L${a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 56} ${a.y + (b.y - a.y) * t + (Math.random() - 0.5) * 56}`; } return `${d}L${b.x} ${b.y}`; };
  const d = line();
  s.innerHTML = `<path d="${d}" stroke="${color}" stroke-width="${width * 2.4}" opacity=".35"/><path d="${d}" stroke="${color}" stroke-width="${width}"/><path d="${d}" stroke="#fff" stroke-width="${width * 0.4}"/>`;
  mount().append(s);
  s.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.4, offset: 0.35 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 420 }).onfinish = () => s.remove();
  sparks(b, { color, n: 16 });
}

let lastFlash = 0;
export function flash(color = '#fff1d8', peak = 0.4, ms = 260) {
  const now = performance.now();
  if (calmFx() || now - lastFlash < 400) return;
  lastFlash = now;
  const d = document.createElement('div');
  d.className = 'jx-flash';
  d.style.background = color;
  mount().append(d);
  d.animate([{ opacity: Math.min(0.45, peak * 0.8) }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => d.remove();
}
export function shake(power = 0.5, el = document.querySelector('[data-shake]')) {
  if (!el || calmFx()) return;
  const m = 13 * Math.min(1, power);
  const n = 9;
  el.animate(Array.from({ length: n + 1 }, (_, i) => { const k = m * (1 - i / n) ** 1.4; return { translate: i === n ? '0 0' : `${((i % 2 ? 1 : -1) * k * (0.6 + Math.random() * 0.4)).toFixed(1)}px ${((Math.random() - 0.5) * 1.6 * k).toFixed(1)}px` }; }), { duration: 220 + power * 260 });
}

const MOVES = {
  pop: [{ scale: 1 }, { scale: 1.09, filter: 'brightness(1.35)', offset: 0.3 }, { scale: 1, filter: 'brightness(1)' }],
  thud: [{ scale: 1.34, translate: '0 -30px', opacity: 0.4 }, { scale: 0.975, translate: '0 2px', opacity: 1, offset: 0.42 }, { scale: 1.008, translate: '0 0', offset: 0.7 }, { scale: 1, translate: '0 0' }],
  wobble: [{ rotate: '0deg' }, { rotate: '-3.5deg', offset: 0.18 }, { rotate: '3deg', offset: 0.4 }, { rotate: '-1.8deg', offset: 0.62 }, { rotate: '0deg' }],
  spin: [{ rotate: 'y 0deg', scale: 1 }, { rotate: 'y 180deg', scale: 1.12 }, { rotate: 'y 360deg', scale: 1 }],
  flip: [{ rotate: 'y 0deg', scale: 1 }, { rotate: 'y 90deg', scale: 1.08 }, { rotate: 'y 0deg', scale: 1 }],
  hit: [{ translate: '0 0', filter: 'brightness(2) saturate(.4)' }, { translate: '-7px 0', offset: 0.2 }, { translate: '6px 0', offset: 0.42 }, { translate: '-3px 0', offset: 0.65 }, { translate: '0 0', filter: 'brightness(1) saturate(1)' }],
  drop: [{ translate: '0 -90px', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.6 }, { translate: '0 -4px', offset: 0.78 }, { translate: '0 0' }],
};
export function move(el, kind = 'pop', { ms = 420, delay = 0 } = {}) {
  if (!el?.animate || reduced.matches) return null;
  return el.animate(MOVES[kind], { duration: ms, delay, easing: 'cubic-bezier(.2,.8,.24,1)', fill: delay ? 'backwards' : 'none' });
}

export function word(at, text, { color = '#cfa157', size = 34, ms = 1200, rise = 54, delay = 0 } = {}) {
  if (document.hidden) return;
  const p = pt(at);
  const d = document.createElement('div');
  d.className = 'jx-word';
  d.textContent = text;
  d.style.cssText = `--jc:${color};font-size:${size}px;left:0;top:0;visibility:hidden`;
  mount().append(d);
  const w = d.offsetWidth / 2 + 8;
  const h = d.offsetHeight / 2;
  d.style.left = `${Math.max(w, Math.min(innerWidth - w, p.x))}px`;
  d.style.top = `${Math.max(h + rise * 0.6, Math.min(innerHeight - h, p.y))}px`;
  d.style.visibility = '';
  const still = reduced.matches;
  d.animate(still ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [
    { transform: 'translate(-50%,-50%) scale(1.45)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.2 },
    { transform: `translate(-50%,calc(-50% - ${rise * 0.45}px)) scale(1)`, opacity: 1, offset: 0.74 },
    { transform: `translate(-50%,calc(-50% - ${rise}px)) scale(1)`, opacity: 0 },
  ], { duration: ms, delay, fill: 'both', easing: 'ease-out' }).onfinish = () => d.remove();
}

let slamEl = null;
export function slam(title, { sub = '', art: pic = '', color = '#cfa157', ms = 1400, rays = true, tone = '' } = {}) {
  slamEl?.remove();
  const d = document.createElement('div');
  slamEl = d;
  d.className = `jx-slam ${tone}`;
  d.style.setProperty('--jc', color);
  const zh = /[\u3400-\u9fff]/.test(title);
  const word1 = [...title];
  d.innerHTML = `<i class="jx-band"></i>${rays && !calmFx() ? '<i class="jx-rays"></i>' : ''}<div class="jx-in"><div class="jx-art"></div><div class="jx-tt${word1.length > (zh ? 9 : 18) ? ' long' : ''}"></div><div class="jx-ts"></div></div>`;
  const a = d.querySelector('.jx-art');
  if (pic) a.innerHTML = pic; else a.remove();
  const tt = d.querySelector('.jx-tt');
  title.split(' ').forEach((w, wi) => {
    if (wi) tt.append(' ');
    const s = document.createElement('span');
    [...w].forEach((ch) => { const b = document.createElement('b'); b.textContent = ch; b.style.setProperty('--i', tt.querySelectorAll('b').length + s.children.length); s.append(b); });
    tt.append(s);
  });
  const ts = d.querySelector('.jx-ts');
  if (sub) ts.textContent = sub; else ts.remove();
  mount().append(d);
  if (!calmFx()) burst({ x: innerWidth / 2, y: innerHeight / 2 }, { n: 34, colors: [color, '#f0d49a'], kinds: ['ember'], speed: 12, size: 5, life: 90, gravity: -0.03 });
  return wait(ms).then(() => { d.classList.add('out'); return wait(reduced.matches ? 0 : 240); }).then(() => { d.remove(); if (slamEl === d) slamEl = null; });
}
export const clearSlam = () => { slamEl?.remove(); slamEl = null; };

export function glow(el, { color = '#e6bd74', ms = 1000 } = {}) {
  if (!el?.animate || reduced.matches) return;
  el.animate([{ boxShadow: `0 0 0 0 ${color}` }, { boxShadow: `0 0 0 2px ${color}, 0 0 46px 8px ${color}`, offset: 0.3 }, { boxShadow: `0 0 0 0 ${color}00` }], { duration: ms, easing: 'ease-out' });
}

export function fly(html, from, to, { dur = 440, delay = 0, spin = 0, flip = 0, arc = 90, cls = '', scale = 1, from: s0 = 0.8, trail = '', onLand } = {}) {
  const a = pt(from);
  const b = pt(to);
  const land = () => { try { onLand?.(b); } catch { /* landing effect failed */ } };
  if (reduced.matches || document.hidden || !from || !to) { setTimeout(land, delay); return wait(delay); }
  const d = document.createElement('div');
  d.className = `jx-fly ${cls}`;
  if (typeof html === 'string') d.innerHTML = html; else d.append(html);
  d.style.left = `${a.x}px`;
  d.style.top = `${a.y}px`;
  mount().append(d);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lift = Math.min(arc, 40 + Math.hypot(dx, dy) * 0.3);
  const step = (t, s, o) => ({ transform: `translate(-50%,-50%) translate3d(${(dx * t).toFixed(1)}px,${(dy * t - lift * 4 * t * (1 - t)).toFixed(1)}px,0) perspective(700px) rotateY(${flip * t}deg) rotateX(${(28 * Math.sin(t * Math.PI)).toFixed(1)}deg) rotate(${spin * t}deg) scale(${s})`, opacity: o });
  const an = d.animate([step(0, s0, 0.2), step(0.2, scale * 1.06, 1), step(0.5, scale * 1.14, 1), step(0.8, scale * 1.05, 1), step(1, scale, 1)], { duration: dur, delay, easing: 'cubic-bezier(.35,.1,.35,1)', fill: 'both' });
  if (trail && amount() >= 0.65) {
    const n = amount() > 1 ? 14 : 7;
    for (let i = 1; i < n; i++) { const t = i / n; push({ img: sprite('ember', trail), add: true, x: a.x + dx * t, y: a.y + dy * t - lift * 4 * t * (1 - t), size: 7, life: 26, delay: delay + dur * t, vy: 0.4, alpha: 0.85 }); }
  }
  return new Promise((ok) => {
    let done = false;
    const end = () => { if (done) return; done = true; d.remove(); land(); ok(); };
    an.onfinish = end;
    setTimeout(end, delay + dur + 300);
  });
}

export function boom(at, { color = '#ff7a2c', power = 1 } = {}) {
  const p = pt(at);
  flash('#ffe2b0', 0.55 * power, 320);
  shake(0.95 * power);
  wave(p, { color: '#fff1d8', size: 320 * power, width: 30, life: 26 });
  wave(p, { color, size: 210 * power, width: 40, delay: 60, life: 38 });
  smoke(p, { n: 20 * power, color: '#2c2420', size: 78 * power, speed: 6.5, life: 95 });
  burst(p, { n: 26 * power, colors: [color, '#ffb04a', '#fff0cc'], kinds: ['ember'], speed: 9, size: 30, life: 26, gravity: 0 });
  sparks(p, { n: 46 * power, color: '#ffb04a', speed: 25, life: 38 });
  burst(p, { n: 22 * power, colors: ['#3a302a', '#5a4838', '#1a1512'], kinds: ['shard'], speed: 17, size: 11, life: 75, gravity: 0.5 });
}
export function toys(at, { n = 60, colors = FOIL } = {}) {
  const p = at || { x: innerWidth / 2, y: innerHeight * 0.6 };
  burst(p, { n, colors, kinds: ['leaf', 'ember', 'leaf', 'star'], speed: 17, size: 8, life: 130, cone: Math.PI * 1.1, gravity: 0.2 });
}
export function fireworks(rounds = 4, colors = FOIL) {
  if (calmFx()) { toys(null, { n: 40 }); return; }
  for (let i = 0; i < rounds; i++) {
    setTimeout(() => {
      const p = { x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * (0.16 + Math.random() * 0.32) };
      const c = colors[i % colors.length];
      flash(c, 0.12, 200);
      sparks(p, { n: 44, color: c, speed: 17, life: 52, size: 13 });
      burst(p, { n: 30, colors: [c, '#fff1d0'], kinds: ['ember', 'star'], speed: 9, size: 7, life: 95, gravity: 0.08 });
    }, i * 360);
  }
}
export function win(at, color = '#e6bd74') {
  toys(at, { n: 90 });
  wave(at, { color, size: 380, width: 36, life: 46 });
  setTimeout(() => fireworks(5), 300);
}

export const juiceStatus = () => ({ parts: parts.length, running: !!raf, nodes: layer?.childElementCount || 0 });
