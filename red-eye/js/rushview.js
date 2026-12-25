import { $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setHeat } from '../../shared/audio.js';
import { burst, wave, smoke, sparks, slam, word, move, shake, flash, fireworks, calmFx } from '../../shared/juice.js';
import { geo, legTime } from './big.js';
import { COLORS, DARK, MARK, mark, planeSvg, pip, dieHtml, FACE } from './draw.js';
import { sfx, buzz } from './fx.js';

const W = 1.75;
let K;
const u = { key: '', lap: 0, hold: new Set(), timers: [], run: 0, die: '', land: 0, until: 0 };
export const initRush = (kit) => { K = kit; };
export function resetRush() { u.timers.forEach(clearTimeout); Object.assign(u, { key: '', hold: new Set(), timers: [], run: u.run + 1, die: '', land: 0, until: 0, last: null }); document.body.classList.remove('redeye'); }
const later = (ms, fn) => { const run = u.run; u.timers.push(setTimeout(() => { if (run === u.run) fn(); }, ms)); };
const T = () => K.app.pub?.all;
const mine = (a = T()) => a.seats.indexOf(K.me());
const viewOf = (a) => { const k = mine(a); return k < 0 ? 0 : a.colors[k]; };
const crowd = (a) => a.seats.filter(Boolean).length > 8;
const el = (k, j) => $(`.p[data-k="${k}"][data-i="${j}"]`);
const rank = (a) => a.seats.map((id, k) => ({ id, k, p: a.pct[k] })).filter((x) => x.id && K.P(x.id)).sort((x, y) => y.p - x.p || x.k - y.k);

function svg(G, v, a) {
  let h = '';
  const deg = (x) => (x * 180) / Math.PI;
  for (let c = 0; c < G.A; c++) {
    const [x, y] = G.hangar(c, v);
    h += `<circle cx="${x}" cy="${y}" r="${G.hr}" fill="${DARK[c]}" stroke="${COLORS[c]}" stroke-width=".09"/><circle cx="${x}" cy="${y}" r="${G.hr - 0.28}" fill="#0a0f1d" opacity=".55"/>`;
    const f1 = G.at(c, G.f0, v); const f2 = G.at(c, G.f1, v);
    h += `<g class="ln" data-l="${c}"><path d="M${f1.join(' ')}L${f2.join(' ')}" stroke="#070b15" stroke-width=".26" stroke-linecap="round" opacity=".6"/><path class="lt" d="M${f1.join(' ')}L${f2.join(' ')}" stroke="${COLORS[c]}" stroke-width=".14" stroke-dasharray=".02 .36" stroke-linecap="round"/></g>`;
  }
  const sq = (x, y, r, fill, inner) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-.47" y="-.47" width=".94" height=".94" rx=".2" fill="${fill}" stroke="#080c17" stroke-width=".05"/>${inner}</g>`;
  for (let i = 0; i < G.N; i++) {
    const c = G.tint(i); const arm = Math.floor(i / 13); const [x, y] = G.cell(i, v); const st = i % 13 === 8;
    const r = deg(G.axis(arm, v)) - 90;
    h += sq(x, y, r, st ? '#0a0f1d' : COLORS[c], st ? `<circle r=".4" fill="none" stroke="${COLORS[arm]}" stroke-width=".1"/><g transform="rotate(${-r}) scale(.8)" fill="${COLORS[arm]}">${MARK[arm]}</g>` : `<circle r=".33" fill="#f6ecd6"/><g transform="rotate(${-r}) scale(.68)" fill="${DARK[c]}">${MARK[c]}</g>`);
  }
  for (let c = 0; c < G.A; c++) {
    for (let p = G.end + 1; p < G.home; p++) { const [x, y] = G.at(c, p, v); h += sq(x, y, deg(G.axis(c, v)) - 90, COLORS[c], '<circle r=".12" fill="#fff6df"/>'); }
    const a0 = G.axis(c, v); const r = G.apo + 0.02; const e = 0.5; const p1 = [Math.cos(a0) * r - Math.sin(a0) * e, Math.sin(a0) * r + Math.cos(a0) * e]; const p2 = [Math.cos(a0) * r + Math.sin(a0) * e, Math.sin(a0) * r - Math.cos(a0) * e];
    h += `<path d="M0 0L${p1.join(' ')}L${p2.join(' ')}Z" fill="${COLORS[c]}" stroke="#080c17" stroke-width=".06"/>`;
  }
  h += `<circle r="${(G.apo * 0.3).toFixed(2)}" fill="#0a0f1d" stroke="#e8c27c" stroke-width=".1"/><path transform="scale(${(G.apo * 0.5).toFixed(2)})" d="M0-.38L.12-.1L.42 0L.12 .1L0 .38L-.12 .1L-.42 0L-.12-.1Z" fill="#f4d694"/>`;
  return `<svg class="bd" viewBox="${-G.half} ${-G.half} ${G.half * 2} ${G.half * 2}" aria-hidden="true" fill="none">${h}<g class="path"></g></svg>`;
}
const pc = (G, x) => ((x + G.half) / (2 * G.half)) * 100;
const tr = (G, [x, y]) => `${(((x + G.half) / W - 0.5) * 100).toFixed(1)}% ${(((y + G.half) / W - 0.5) * 100).toFixed(1)}%`;
const angle = (a, b) => (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI;
function face(e, a) { const n = Number(e.dataset.a || 0); const v = n + ((((a - n) % 360) + 540) % 360) - 180; e.dataset.a = v; e.style.setProperty('--a', `${v.toFixed(0)}deg`); }
function spot(a, G, v, k, j, p) {
  const c = a.colors[k];
  const q = G.at(c, p, v);
  if (p < 0) return crowd(a) ? q : [q[0] + (j ? 0.72 : -0.72), q[1] + G.hr * 0.36];
  if (p >= G.home) return [q[0] + (j ? 0.3 : -0.3), q[1]];
  return q;
}
function sync(a, instant) {
  const G = geo(a.A); const v = viewOf(a); const at = {};
  a.planes.forEach((row, k) => { if (a.seats[k]) row.forEach((p, j) => { if (p >= 0 && p < G.home) { const q = G.at(a.colors[k], p, v); (at[q.map((x) => x.toFixed(1)).join()] ||= []).push(`${k}:${j}`); } }); });
  const off = {};
  Object.values(at).forEach((l) => { if (l.length > 1) l.forEach((id, i) => { const t2 = (i / l.length) * Math.PI * 2 - 1.2; off[id] = [Math.cos(t2) * 0.34, Math.sin(t2) * 0.34]; }); });
  a.planes.forEach((row, k) => row.forEach((p, j) => {
    const e = el(k, j);
    if (!e || u.hold.has(`${k}:${j}`)) return;
    const s = spot(a, G, v, k, j, p); const o = off[`${k}:${j}`] || [0, 0];
    if (instant) e.classList.add('still');
    e.style.translate = tr(G, [s[0] + o[0], s[1] + o[1]]);
    face(e, p < 0 || p >= G.home ? 0 : angle(G.at(a.colors[k], p, v), G.at(a.colors[k], p + 1, v)));
    e.classList.toggle('off', !a.seats[k] || (crowd(a) && k !== mine(a) && (p < 0 || p >= G.home)));
    e.classList.toggle('done', p >= G.home);
    if (instant) { void e.offsetWidth; e.classList.remove('still'); }
  }));
}
function platesHtml(a) {
  const G = geo(a.A); const v = viewOf(a); const big = crowd(a);
  return Array.from({ length: G.A }, (_, c) => {
    const [x, y] = G.hangar(c, v);
    const ks = a.seats.map((id, k) => k).filter((k) => a.seats[k] && a.colors[k] === c);
    if (!ks.length) return '';
    const pos = `style="--c:${COLORS[c]};left:${pc(G, x).toFixed(2)}%;top:${pc(G, y).toFixed(2)}%;width:${(G.hr / G.half * 100).toFixed(2)}%"`;
    if (big) { const n = ks.reduce((m, k) => m + a.planes[k].filter((p) => p < 0).length, 0); return `<div class="hp big ${c === (mine(a) < 0 ? -1 : a.colors[mine(a)]) ? 'me' : ''}" ${pos}><span class="hc">${mark(c)}<em>${n}</em></span></div>`; }
    const k = ks[0]; const p = K.P(a.seats[k]); const st = a.st[k];
    return `<div class="hp vt ${st.ok && a.stage === 'pick' ? 'ok' : ''}" data-pid="${esc(a.seats[k])}" ${pos}>${K.av(p, 'xs')}${st.d && a.stage === 'pick' ? pip(Math.max(...st.d)) : ''}</div>`;
  }).join('');
}
const rowsHtml = (a, n) => { const l = rank(a); const top = l.slice(0, n); const me = l.find((x) => x.id === K.me()); if (me && !top.includes(me)) top[top.length - 1] = me; return top.map((x) => `<div class="crw vt ${x.id === K.me() ? 'turn' : ''}" data-pid="${esc(x.id)}" style="--c:${COLORS[a.colors[x.k]]}"><span class="cm">${mark(a.colors[x.k])}</span><span class="cn"><b>${l.indexOf(x) + 1}. ${esc(K.rawName(K.P(x.id)))}</b></span><strong>${esc(t('pct', { n: x.p }))}</strong></div>`).join(''); };
export function standings() { const a = T(); K.modal(`${K.sheetHead(t('ru_rank'))}<p class="dn">${esc(t('ru_count', { n: a.seats.filter(Boolean).length }))}</p><div class="ru-l">${rowsHtml(a, 99)}</div>`, { tag: 'rank', wide: true }); }
function topHtml(a, pub, WX) {
  const w = a.weather || 'none';
  const l = rank(a);
  const live = a.seats.filter(Boolean).length;
  return `${pub.settings.weather ? `<button class="modc wx ${a.weather ? 'on' : ''}" data-action="weather">${ic(WX[w])}${esc(t('w_' + w))}</button>` : ''}<button class="modc ld" data-action="standings" aria-label="${esc(t('ru_rank'))}">${ic('trophy')}${l.slice(0, 3).map((x) => K.av(K.P(x.id), 'xs')).join('')}</button><span class="modc rd">${ic('check')}${a.stage === 'pick' ? a.st.filter((x, k) => a.seats[k] && x.ok).length : live}/${live}</span>`;
}
const label = (o, G, from) => { const has = (k) => o.legs.some((l) => l.k === k); const r = []; if (has('launch')) r.push(t('m_launch')); if (has('fly')) r.push(t('m_fly')); else if (has('jump')) r.push(t('m_jump')); const end = o.legs[o.legs.length - 1]; if (end.to === G.home) r.push(t('m_home')); if (has('bounce')) r.push(t('m_bounce')); const h = o.legs.reduce((n, l) => n + l.hits.length, 0); if (h) r.push(t('m_hit')); if (!r.length) r.push(t('m_hop', { n: o.legs[0].to - from })); return r.join(' · '); };
export function rushBar() {
  const a = T(); const box = $('.re-act');
  if (!a || !box) return;
  const k = mine(a); const st = a.st[k]; const pv = K.app.priv || {}; const G = geo(a.A);
  const settle = Date.now() < u.land;
  const canRoll = k >= 0 && a.stage === 'pick' && st && !st.d && !st.ok && Date.now() > u.until;
  const die = $('.re-die');
  die.disabled = !canRoll;
  die.classList.toggle('go', canRoll);
  const opts = !settle && a.stage === 'pick' && pv.lap === a.lap && pv.pick == null && pv.opts?.length > 1 ? pv.opts : null;
  let h;
  if (k < 0) h = `<p><b>${esc(t('ru_watch'))}</b></p>`;
  else if (canRoll) h = `<button class="lc-btn big primary" data-action="roll">${esc(t(a.extra[k] ? 'ru_roll2' : 'roll'))}</button>`;
  else if (opts) h = `<div class="ops n${opts.length}">${opts.map((o, i) => `<button class="lc-btn" data-action="move" data-i="${i}">${new Set(st.d).size > 1 ? pip(o.v) : ''}<i>${o.j + 1}</i><span>${esc(label(o, G, a.planes[k][o.j]))}</span></button>`).join('')}</div>`;
  else if (a.stage === 'pick' && st?.ok && !settle) { const w = (K.app.pub.wait || []).filter((id) => id !== K.me()); h = `<p><b>${esc(pv.pick === -1 && st.d ? t('noMove') : t('ru_set'))}</b><small>${esc(w.length ? t('ru_wait', { n: w.length }) : t('ru_go'))}</small></p>`; }
  else if (a.stage === 'fly' && !a.moves?.some((m) => m.k === k)) h = `<p><b>${esc(t('ru_all'))}</b><small>${esc(t('ru_order'))}</small></p>`;
  else if (a.stage === 'fly') { const m = a.moves.find((x) => x.k === k); h = `<p><b>${esc(m.legs ? label(m, G, m.from) : t('ru_lost'))}</b><small>${esc(t('ru_order'))}</small></p>`; }
  else h = '<p><b></b></p>';
  setHtml(box, h);
  marks(a, G, k, opts || []);
}
function marks(a, G, k, opts) {
  const g = $('.re-svg .path'); const v = viewOf(a);
  $$('.p').forEach((e) => { const ok = Number(e.dataset.k) === k && opts.some((o) => o.j === Number(e.dataset.i)); e.classList.toggle('can', ok); });
  if (!g) return;
  const seen = new Set();
  const two = new Set(opts.map((o) => o.v)).size > 1;
  setHtml(g, opts.map((o) => {
    const from = a.planes[k][o.j]; const c = a.colors[k]; let p = from; const pts = [spot(a, G, v, k, o.j, from)];
    for (const l of o.legs) { if ((l.k === 'hop' || l.k === 'bounce') && p >= 0) { const d = l.to > p ? 1 : -1; while (p !== l.to) { p += d; pts.push(G.at(c, p, v)); } } else { p = l.to; pts.push(G.at(c, p, v)); } }
    const [x, y] = pts[pts.length - 1]; const key = `${x.toFixed(1)}${y.toFixed(1)}`; const dup = seen.has(key); seen.add(key);
    const d = `M${pts.map((q) => q.map((z) => z.toFixed(2)).join(' ')).join('L')}`;
    return `<path d="${d}" stroke="#070b15" stroke-width=".34" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/><path class="rt" d="${d}" stroke="#fff6df" stroke-width=".15" stroke-dasharray=".28 .22" stroke-linejoin="round"/>${dup ? '' : `<circle class="gh" cx="${x}" cy="${y}" r=".8" fill="${COLORS[c]}" stroke="#fff6df" stroke-width=".14"/><text x="${x}" y="${y + 0.36}" text-anchor="middle" style="font-size:1.05px">${two ? o.v : o.j + 1}</text>`}`;
  }).join(''));
}
export function setDie(v, roll) {
  const cube = $('.cube');
  if (!cube || !v) return;
  const [x, y] = FACE[v]; const end = `rotateX(${x}deg) rotateY(${y}deg)`;
  cube.style.transform = end;
  if (roll && !calmFx()) cube.animate([{ transform: `rotateX(${x + 720}deg) rotateY(${y - 900}deg) rotateZ(200deg)` }, { transform: end }], { duration: 640, easing: 'cubic-bezier(.2,.6,.4,1)' });
}
export function rushRender(pub, { redraw, fresh } = {}, WX) {
  const a = pub.all; const G = geo(a.A); const v = viewOf(a);
  if (!$('.re.ru')) { $('#game')._h = null; $('#game').innerHTML = `<div class="re ru"><div class="re-top"></div><div class="re-crews" data-action="standings"></div><div class="re-mid"><button class="re-board" data-action="who" aria-label="${esc(t('ru_who'))}" data-shake><div class="re-svg"></div><div class="re-plates"></div><div class="re-planes"></div></button></div><div class="re-bar"><button class="re-die" data-action="roll" aria-label="${esc(t('roll'))}">${dieHtml()}</button><div class="re-act"></div></div></div>`; u.key = ''; }
  $('#phaseTitle').textContent = t('ru_lap', { n: a.lap });
  $('#phaseSub').textContent = mine(a) >= 0 ? t('ru_place', { n: rank(a).findIndex((x) => x.id === K.me()) + 1, m: rank(a).length }) : t('ru_watch');
  const key = [a.A, v, a.seats.length, mine(a), crowd(a)].join('|');
  if (key !== u.key) {
    u.key = key;
    $('.re').classList.toggle('crowd', crowd(a));
    $('.re-svg').innerHTML = svg(G, v, a);
    $('.re-planes').innerHTML = a.planes.map((row, k) => row.map((_, j) => `<span class="p still ${k === mine(a) ? 'mine' : ''}" data-k="${k}" data-i="${j}" style="width:${((W / (2 * G.half)) * 100).toFixed(2)}%">${planeSvg(a.colors[k], k === mine(a) ? j + 1 : '')}</span>`).join('')).join('');
    redraw = true;
  }
  const last = a.log.findLast((e) => e.k === 'go');
  if (a.stage === 'fly' && last && u.last !== last.n && !fresh && u.last !== undefined && u.last !== null) a.moves.forEach((m) => { u.hold.add(`${m.k}:${m.j}`); m.legs?.forEach((l) => l.hits.forEach(([x, y]) => u.hold.add(`${x}:${y}`))); });
  if (a.stage === 'pick' && u.hold.size && u.lap !== a.lap) { u.run++; u.timers.forEach(clearTimeout); u.timers = []; u.hold.clear(); document.body.classList.remove('redeye'); $$('.p.up').forEach((e) => { e.classList.remove('up'); e.style.removeProperty('--t'); }); }
  u.lap = a.lap;
  const k = mine(a);
  const d = a.st[k]?.d;
  if (d && a.stage === 'pick' && u.die !== `${a.lap}`) { u.die = `${a.lap}`; const v2 = Math.max(...d); if (fresh || redraw) setDie(v2, false); else { sfx.roll(); setDie(v2, true); u.land = Date.now() + 680; later(500, () => sfx.land(v2)); later(700, () => { rushBar(); if (v2 === 6) wave('.re-die', { color: '#f4d694', size: 110 }); }); } }
  setHtml($('.re-plates'), platesHtml(a));
  setHtml($('.re-crews'), rowsHtml(a, $('.ff-phone.ff-land') ? 4 : 8));
  setHtml($('.re-top'), topHtml(a, pub, WX));
  sync(a, redraw || fresh);
  rushBar();
  document.body.classList.toggle('sh-my-turn', a.stage === 'pick' && k >= 0 && !a.st[k]?.ok);
}
export function rushEvents(pub, { fresh, prev }) {
  const a = pub.all;
  const old = u.last;
  u.last = a.log.length ? a.log[a.log.length - 1].n : 0;
  if (fresh || old == null) { sfx.board(); setHeat(0.15); return; }
  for (const e of a.log.filter((x) => x.n > old)) {
    if (e.k === 'go' && a.moves) fly(a);
    if (e.k === 'weather') { u.until = Date.now() + 1900; later(1950, rushBar); sfx.weather(); slam(t('w_' + e.w), { sub: t(`ru_${e.w}_d`), color: '#9fc0ff', ms: 1800 }); }
  }
  if (a.stage === 'pick' && prev?.all && prev.all.stage !== 'pick' && mine(a) >= 0) { sfx.turn(); buzz(24); wave('.re-die', { color: '#f4d694', size: 120 }); }
  setHeat(Math.max(0.15, Math.max(...a.pct) / 100));
}
let lastHop = 0;
function fly(a) {
  const G = geo(a.A); const v = viewOf(a); const me = mine(a); const big = crowd(a);
  sfx.go();
  const total = a.moves.reduce((n, m) => n + (m.legs ? m.legs.reduce((x, l) => x + l.hits.length, 0) : 0), 0);
  for (const m of a.moves) {
    const node = el(m.k, m.j);
    if (!node) continue;
    const c = a.colors[m.k]; const own = m.k === me; const loud = own || !big;
    if (!m.legs) { later(m.at, () => { u.hold.delete(`${m.k}:${m.j}`); if (own) { word(node, t('ru_lostS'), { color: '#ff8a6a', size: 26, ms: 900 }); sfx.stay(); } }); continue; }
    const times = legTime(m.legs, m.from);
    let at = m.at; let p = m.from;
    const to = (q, ms) => { const A = G.at(c, Math.max(0, p), v); const B = G.at(c, q, v); node.style.setProperty('--t', `${ms}ms`); node.style.translate = tr(G, q >= G.home ? spot(a, G, v, m.k, m.j, q) : B); if (p >= 0 && p !== q) face(node, angle(A, B)); p = q; };
    const pop = (s, ms) => { if (!big || own) node.firstElementChild.animate([{ scale: 1 }, { scale: s, offset: 0.5 }, { scale: 1 }], { duration: ms }); };
    later(at, () => { node.classList.remove('off'); node.classList.add('up'); });
    m.legs.forEach((l, i) => {
      const from = i ? m.legs[i - 1].to : m.from;
      if (l.k === 'hop') { const n = Math.abs(l.to - from); for (let s = 1; s <= n; s++) later(at + s * 95 - 95, () => { to(from + s, 92); if (own || (!big && performance.now() - lastHop > 60)) { lastHop = performance.now(); sfx.hop(s); } }); }
      else if (l.k === 'launch') later(at, () => { to(0, 560); pop(1.5, 560); if (loud) sfx.launch(); if (own) smoke(node, { n: 8, color: '#8fa0c0', size: 20 }); });
      else if (l.k === 'fly') later(at, () => { document.body.classList.add('redeye'); const ln = $(`.ln[data-l="${c}"]`); ln?.classList.add('lit'); to(l.to, 1420); pop(2.3, 1420); sfx.fly(); later(1450, () => { document.body.classList.remove('redeye'); ln?.classList.remove('lit'); wave(node, { color: '#fff1d0', size: 120 }); if (own) sparks(node, { n: 12 }); }); });
      else later(at, () => { to(l.to, l.k === 'jump' ? 340 : 380); pop(1.6, 360); if (loud) (l.k === 'jump' ? sfx.jump : sfx.bounce)(); if (own) wave(node, { color: COLORS[c], size: 70 }); });
      at += times[i];
      l.hits.forEach(([x, y, back]) => later(at, () => down(a, G, v, x, y, back, m.k, me, big)));
    });
    later(at + 60, () => { node.classList.remove('up'); node.style.removeProperty('--t'); if (m.home) { sfx.home(); burst(node, { n: 22, speed: 8 }); if (loud) word(node, t('landed'), { color: COLORS[c], size: own ? 40 : 26, ms: 1000 }); if (own) buzz([20, 40, 30]); } });
  }
  const end = Math.max(600, ...a.moves.map((m) => m.end || 0)) + 200;
  if (total >= 3) later(end - 100, () => { if (!a.win) slam(t('ru_pile'), { sub: t('ru_pileN', { n: total }), color: '#ff8a5a', ms: 1100 }); });
  if (a.win) later(end + 300, () => { const w = a.win === K.me(); setHeat(0); if (w) sfx.win(); else sfx.lose(); flash('#ffe7b0', 0.3); slam(w ? t('winMe') : t('winBoard', { name: K.nm(a.win) }), { color: COLORS[a.colors[a.seats.indexOf(a.win)]], ms: 2400 }); fireworks(w ? 5 : 2); });
  later(end + 260, () => { u.hold.clear(); const now = T(); if (now) sync(now); });
}
function down(a, G, v, k, j, back, by, me, big) {
  const node = el(k, j);
  if (!node) return;
  const mineHit = k === me || by === me;
  if (mineHit || !big) { sfx.crash(); shake(0.4); burst(node, { n: 16, speed: 9, colors: [COLORS[a.colors[k]], '#fff1d0', '#3a4258'] }); } else { burst(node, { n: 6, speed: 6, colors: [COLORS[a.colors[k]], '#fff1d0'] }); sfx.bump(); }
  if (k === me) { flash('#ff6a4a', 0.28); buzz([60, 40, 80]); }
  if (mineHit) word(node, t(k === me ? 'ru_divert' : 'crash'), { color: '#ff8a6a', size: 30, ms: 1000 });
  node.classList.add('up');
  node.style.setProperty('--t', '580ms');
  if (mineHit || !big) node.firstElementChild.animate([{ rotate: '0deg', scale: 1 }, { rotate: '540deg', scale: 1.5, offset: 0.5 }, { rotate: '720deg', scale: 1 }], { duration: 580 });
  node.style.translate = tr(G, spot(a, G, v, k, j, back));
  later(600, () => { node.classList.remove('up'); node.style.removeProperty('--t'); });
}
export function who(ev) {
  const a = T(); const list = $$('.p:not(.off)').map((e) => { const r = e.getBoundingClientRect(); return { k: Number(e.dataset.k), d: Math.hypot(r.left + r.width / 2 - ev.clientX, r.top + r.height / 2 - ev.clientY) }; }).filter((x) => x.d < 26).sort((x, y) => x.d - y.d);
  const names = [...new Set(list.map((x) => x.k))].slice(0, 5).map((k) => `${K.nm(a.seats[k])} ${t('pct', { n: a.pct[k] })}`);
  if (names.length) K.toast(names.join(' · '));
  const k = mine(a); const me = list.find((x) => x.k === k); return me ? k : -1;
}
