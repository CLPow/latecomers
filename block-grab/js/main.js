import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, slam, move, shake, word, fireworks, calmFx } from '../../shared/juice.js';
import { dprCap } from '../../shared/perf.js';
import { opt, secs, buzz, clockwork, rulesList, awards, seatOf } from '../../shared/quick.js';
import { waitKey } from '../../shared/tables.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import { ORI, TURNS, sizeOf, cellsAt, maskOf, movesOf, fits } from './pieces.js';
import { TINT, markSvg, pieceSvg, paint, ground } from './draw.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const fresh = () => ({ key: '', sel: -1, turn: {}, ghost: null, drag: null, view: null, seen: '', at: 0, arm: 0, lit: -1, bg: '', legal: null });
const ui = fresh();
const T0 = clockwork();
let K;
let raf = 0;
let base = null;

const demo = (l, w = 5) => `<svg class="bgr-demo" viewBox="0 0 ${w * 10} 40" aria-hidden="true">${l.map(([x, y, k]) => `<rect x="${x * 10 + 0.5}" y="${y * 10 + 0.5}" width="9" height="9" rx="1.5" fill="${k < 0 ? '#1b2d5c' : TINT[k]}"/>`).join('')}</svg>`;
const game = {
  id: 'block-grab', prefix: 'bg', rules: R, passOpen: true, passSolo: () => true, passGap: 350,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="bgr-star">★</span>`, t('h1'), t('h1b')], [demo([[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 2, 0], [3, 2, 0], [2, 3, 0], [3, 1, 1], [4, 1, 1]]), t('h2'), t('h2b')], [demo([[0, 1, 2], [1, 1, 2], [2, 1, 3], [3, 1, 3], [3, 0, 3], [2, 2, 3]]), t('h3'), t('h3b')], [`<span class="bgr-num">41</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => `${formatRow(R.SEATING, st.seating, host)}${opt(t('set_turns'), t('set_turnsD'), 'turns', R.TURNS, st.turns, (v) => t('turns_' + v), host)}${opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host)}`,
  rulesHtml: () => rulesList(4, [t('r_all'), t('r_done')]),
  formats: () => ({ list: R.SEATING, text: { all: 'all_d' } }),
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => table()?.stage !== 'pick',
  tick: (sec) => { const T = table(); if (!canAct(T)) return; sfx.tick(); if (sec === 1 && ui.ghost?.ok) place(); },
  reset: () => { T0.clear(); cancelAnimationFrame(raf); raf = 0; base = null; Object.assign(ui, fresh()); },
  describe: (e) => (['land', 'sit', 'quit'].includes(e.k) ? t('lg_' + e.k, { name: K.nm(e.pid), q: e.q }) : e.k === 'bump' ? t('lg_bump', { name: K.nm(e.pid), by: K.nm(e.by) }) : ['start', 'lands', 'sub', 'full'].includes(e.k) ? t('lg_' + e.k, e) : ''),
  render, events, results,
  actions: {
    pick: (b) => choose(Number(b.dataset.i)), turn: () => spin(0), flip: () => spin(1), place: () => place(),
    change: () => { if (!K.act('undo', { tid: table().tid })) sfx.lift(); },
    pass: () => { K.act('pass', { tid: table().tid }); sfx.tap(); },
    done: () => { const gone = Date.now() - ui.arm; if (gone < 600) return; if (gone < 3000) { ui.arm = 0; K.act('quit'); buzz(30); } else { ui.arm = Date.now(); sfx.tap(); T0.later(3050, () => K.app.pub && panel(K.app.pub)); panel(K.app.pub); } },
    view: (b) => { ui.view = Number(b.dataset.t); ui.seen = ''; K.closeModal(); if (K.app.pub) render(K.app.pub, K.app.priv, { redraw: true }); },
    tables: () => { const pub = K.app.pub; K.modal(`${K.sheetHead(t('k_board'))}<div class="bgr-tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><b>${esc(t('boardN', { n: T.id }))}</b>${T.teams.map((g, k) => `<span>${markSvg(k)}${esc(K.nm(g[0]))}<em>${T.ts[k]}</em></span>`).join('')}</button>`).join('')}</div>`, { tag: 'tables', wide: true }); },
    crews: () => { const T = table(); K.modal(`${K.sheetHead(t('k_board'))}${teamList(T.teams.map((ids, k) => ({ k, ids, q: T.ts[k] })), (id) => T.got[id] || 0)}`, { tag: 'crews', wide: true }); },
  },
};
K = createGame(game);

const mineT = () => K.app.pub?.tables?.find((T) => T.seats.includes(K.me()));
const table = () => { const p = K.app.pub; return p?.tables ? p.tables.find((T) => T.id === ui.view) || mineT() || p.tables[0] : null; };
const canAct = (T) => !!T && T.stage === 'pick' && T.act.includes(K.me()) && !T.picked.includes(K.me());
const myTeam = (T) => T.teams.findIndex((g) => g.includes(K.me()));
const oriOf = (i) => { const p = K.app.priv.rack?.[i]; const q = ui.turn[p] || [0, 0]; return p ? TURNS[p][q[0] * 4 + q[1]] : 0; };
const teamList = (list, score) => `<div class="bgr-list">${list.slice().sort((a, b) => b.q - a.q).map(({ k, ids, q }, i) => `<div class="tm k${k} ${i ? '' : 'top'}"><div class="th2">${markSvg(k)}<b>${esc(t('t' + k))}</b>${ids.includes(K.me()) ? `<small>${esc(t('myTeam'))}</small>` : ''}<em>${q}</em></div><div class="tp">${ids.filter((id) => K.P(id)).sort((a, b) => score(b) - score(a)).map((id) => `<span class="vt ${id === K.me() ? 'me' : ''}" data-pid="${esc(id)}">${K.av(K.P(id), 'xs')}<i>${esc(K.nm(id))}</i><u>${score(id)}</u></span>`).join('')}</div></div>`).join('')}</div>`;

function build() {
  if ($('.bgr')) return;
  $('#game').innerHTML = `<div class="bgr"><div class="bgr-teams"></div><div class="bgr-board"><canvas role="img"></canvas></div><div class="bgr-side"><p class="bgr-note"></p><div class="bgr-rack"></div><div class="bgr-btns"></div></div></div>`;
  const cv = $('.bgr canvas');
  cv.addEventListener('pointerdown', boardDown);
  new ResizeObserver(() => { if (K.app.pub?.phase === 'play') { base = null; draw(); } }).observe($('.bgr-board'));
}
function legality(T) {
  const { priv } = K.app;
  const k = myTeam(T);
  const key = `${K.me()}:${T.id}:${T.tid}:${JSON.stringify(priv.mates || [])}:${priv.rack}`;
  if (ui.legal?.key === key) return ui.legal;
  const cells = Array(T.w * T.w).fill(0);
  T.put.forEach(([q, p, o, at]) => cellsAt(p, o, at, T.w).forEach((c) => { cells[c] = q + 1; }));
  const mask = maskOf(cells, T.w, k, T.flags[k]);
  (priv.mates || []).forEach(([, p, o, at]) => cellsAt(p, o, at, T.w).forEach((c) => { const x = c % T.w; [c, x ? c - 1 : c, x < T.w - 1 ? c + 1 : c, c - T.w, c + T.w].forEach((n) => { if (n >= 0 && n < mask.shut.length) { mask.shut[n] = 1; mask.hook[n] = 0; } }); }));
  const mv = {};
  for (const p of new Set(priv.rack || [])) mv[p] = movesOf(mask, p);
  ui.legal = { key, mask, mv };
  return ui.legal;
}
const centre = (p, o, at, w) => [at % w + ORI[p][o].w / 2, Math.floor(at / w) + ORI[p][o].h / 2];
function nearest(T, p, x, y, { o = null, max = 99, lean = 1.6 } = {}) {
  const cur = o ?? oriOf(ui.sel);
  let best = null;
  for (const [q, at] of legality(T).mv[p] || []) {
    if (o != null && q !== o) continue;
    const [cx, cy] = centre(p, q, at, T.w);
    const d = Math.hypot(cx - x, cy - y) + (q === cur ? 0 : lean);
    if (d <= max && (!best || d < best.d)) best = { d, o: q, at };
  }
  return best;
}
const setOri = (p, o) => { if (TURNS[p][(ui.turn[p] || [0, 0]).reduce((a, b, i) => a + (i ? b : b * 4), 0)] === o) return; const i = TURNS[p].indexOf(o); ui.turn[p] = [i >> 2, i & 3]; };
function hold(T, p, o, x, y) {
  const w = ORI[p][o].w;
  const h = ORI[p][o].h;
  const cx = Math.max(0, Math.min(T.w - w, Math.round(x - w / 2)));
  const cy = Math.max(0, Math.min(T.w - h, Math.round(y - h / 2)));
  return { p, o, at: cy * T.w + cx, ok: false };
}
function setGhost(g) {
  const old = ui.ghost;
  ui.ghost = g;
  if (g?.ok && (!old?.ok || old.at !== g.at || old.o !== g.o)) { sfx.snap(); buzz(6); }
}
function choose(i) {
  const T = table();
  if (!canAct(T)) return;
  const p = K.app.priv.rack?.[i];
  if (!p) return;
  if (ui.sel === i) { spin(0); return; }
  ui.sel = i;
  ui.ghost = null;
  sfx.lift();
  refresh();
}
function spin(flip) {
  const T = table();
  const p = K.app.priv.rack?.[ui.sel];
  if (!p || !canAct(T)) return;
  const [f, r] = ui.turn[p] || [0, 0];
  const n = new Set(TURNS[p]).size;
  if (flip) ui.turn[p] = [f ^ 1, r];
  else { let q = r; do q = (q + 1) % 4; while (n > 1 && TURNS[p][f * 4 + q] === TURNS[p][f * 4 + r] && q !== r); ui.turn[p] = [f, q]; }
  sfx[flip ? 'flip' : 'turn']();
  if (ui.ghost) {
    const [x, y] = centre(p, ui.ghost.o, ui.ghost.at, T.w);
    const o = oriOf(ui.sel);
    const s = nearest(T, p, x, y, { o, max: 3 });
    setGhost(s ? { p, ...s, ok: true } : hold(T, p, o, x, y));
  }
  refresh();
}
function place() {
  const T = table();
  const g = ui.ghost;
  if (!canAct(T)) return;
  if (!g?.ok) { buzz(30); move($('.bgr-note'), 'hit'); return; }
  if (K.act('place', { p: g.p, o: g.o, at: g.at, tid: T.tid })) return;
  sfx.lock();
  buzz(20);
}
function refresh() { rack(); panel(K.app.pub); draw(); }

const cvs = () => $('.bgr canvas');
const spotAt = (e, lift = 0) => { const r = cvs().getBoundingClientRect(); const w = table().w; return [(e.clientX - r.left) / r.width * w, (e.clientY - lift - r.top) / r.height * w]; };
function aim(x, y, max, lean) {
  const T = table();
  const p = K.app.priv.rack?.[ui.sel];
  if (!p) return;
  const o = oriOf(ui.sel);
  const s = (lean === 9 && nearest(T, p, x, y, { o, max })) || nearest(T, p, x, y, { max: lean === 9 ? 2.2 : max, lean: lean === 9 ? 0 : lean });
  if (s) { setOri(p, s.o); setGhost({ p, o: s.o, at: s.at, ok: true }); } else setGhost(hold(T, p, o, x, y));
}
function follow(e, moveFn, endFn) {
  const up = (q) => { if (q.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); endFn(q); };
  const mv = (q) => { if (q.pointerId === e.pointerId) moveFn(q); };
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
function boardDown(e) {
  const T = table();
  if (e.button > 0 || !canAct(T)) return;
  e.preventDefault();
  if (ui.sel < 0) { move($('.bgr-rack'), 'pop'); return; }
  const tid = T.tid;
  const [x, y] = spotAt(e);
  const g = ui.ghost;
  let off = [0, 0];
  if (g) { const c = centre(g.p, g.o, g.at, T.w); if (Math.hypot(c[0] - x, c[1] - y) < Math.max(1.8, 26 / (cvs().clientWidth / T.w))) off = [c[0] - x, c[1] - y]; else aim(x, y, 99); } else aim(x, y, 99);
  if (!off[0] && !off[1] && ui.ghost) { const c = centre(ui.ghost.p, ui.ghost.o, ui.ghost.at, T.w); off = [c[0] - x, c[1] - y]; }
  refresh();
  follow(e, (q) => { if (table()?.tid !== tid) return; const [a, b] = spotAt(q); if (Math.hypot(a - x, b - y) < 0.4) return; aim(a + off[0], b + off[1], 2.4, 9); refresh(); }, () => {});
}
document.addEventListener('pointerdown', (e) => {
  const b = e.button > 0 ? null : e.target.closest('.bgr-rack .rk');
  const T = table();
  if (!b || !canAct(T)) return;
  const i = Number(b.dataset.i);
  const tid = T.tid;
  const lift = e.pointerType === 'mouse' ? 0 : 64;
  let on = false;
  follow(e, (q) => {
    if (!on) {
      if (Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 9 || table()?.tid !== tid) return;
      on = true;
      ui.dragged = Date.now();
      if (ui.sel !== i) { ui.sel = i; ui.ghost = null; }
      sfx.lift();
      const p = K.app.priv.rack[i];
      const el = document.createElement('div');
      el.className = 'bgr-fly';
      const cs = cvs().clientWidth / T.w;
      el.style.cssText = `width:${cs * 5.2}px;height:${cs * 5.2}px`;
      el.innerHTML = pieceSvg(p, oriOf(i), myTeam(T));
      document.body.append(el);
      ui.drag = el;
    }
    if (table()?.tid !== tid || !canAct(table())) return;
    ui.drag.style.translate = `${q.clientX}px ${q.clientY - lift}px`;
    const [x, y] = spotAt(q, lift);
    const inside = x > -1 && y > -1 && x < T.w + 1 && y < T.w + 1;
    if (inside) aim(x, y, 2.6, 9); else ui.ghost = null;
    ui.drag.classList.toggle('near', !!ui.ghost?.ok);
    refresh();
  }, () => { if (on) ui.dragged = Date.now(); ui.drag?.remove(); ui.drag = null; if (on && K.app.pub?.phase === 'play') refresh(); });
});
document.addEventListener('click', (e) => { if (e.target.closest?.('.rk') && Date.now() - (ui.dragged || 0) < 120) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (p?.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || !canAct(table())) return;
  const key = e.key.toLowerCase();
  if (key === 'r') spin(0);
  else if (key === 'f') spin(1);
  else if (key === 'enter' && document.activeElement?.tagName !== 'BUTTON') place();
  else if (/^[1-9]$/.test(key)) choose(Number(key) - 1);
  else if (key.startsWith('arrow') && ui.sel >= 0) {
    e.preventDefault();
    const T = table();
    const id = K.app.priv.rack[ui.sel];
    if (!ui.ghost) { aim(T.w / 2, T.w / 2, 99); refresh(); return; }
    const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key];
    const [x, y] = centre(id, ui.ghost.o, ui.ghost.at, T.w);
    let best = null;
    for (const [o, at] of legality(T).mv[id]) { if (o !== ui.ghost.o) continue; const [a, b] = centre(id, o, at, T.w); const f = (a - x) * d[0] + (b - y) * d[1]; const s = Math.abs((a - x) * d[1]) + Math.abs((b - y) * d[0]); if (f > 0.1 && (!best || f + s * 2 < best.v)) best = { v: f + s * 2, o, at }; }
    if (best) { setGhost({ p: id, o: best.o, at: best.at, ok: true }); refresh(); }
  }
});

function chips(pub, T) {
  const me = K.me();
  const all = pub.format === 'all';
  const now = performance.now() - ui.at;
  const count = (k) => { if (T.stage !== 'final' || !ui.order) return T.ts[k]; const i = ui.order.indexOf(k); return Math.round(T.ts[k] * Math.max(0, Math.min(1, (now - 1000 - i * 1000) / 850))); };
  return T.teams.map((ids, k) => {
    const id = ids[0];
    const mine = ids.includes(me);
    const wait = T.stage === 'pick' && ids.some((x) => T.act.includes(x) && !T.picked.includes(x));
    const out = T.stage === 'pick' && !ids.some((x) => T.act.includes(x)) && !(pub.solo && ids.some((x) => T.rest[x] && !T.quit.includes(x)));
    const name = all ? t('t' + k) : id ? K.nm(id) : '';
    return `<button class="tc k${k} ${all ? '' : 'vt'} ${mine ? 'me' : ''} ${wait ? 'wait' : ''} ${out ? 'out' : ''} ${T.stage === 'pick' && !wait && !out && !pub.solo ? 'in' : ''}" ${all ? 'data-action="crews"' : `data-pid="${esc(id || '')}"`}>${markSvg(k)}<span class="who"><b>${esc(name)}</b><small>${all ? esc(t('people', { n: ids.length })) : esc(t('left', { n: T.rest[id] ?? 0 }))}</small></span><em data-k="${k}">${count(k)}</em><span class="avs">${ids.slice(0, 10).map((x) => (K.P(x) ? K.av(K.P(x), 'xs') : '')).join('')}</span></button>`;
  }).join('');
}
function rack() {
  const T = table();
  const el = $('.bgr-rack');
  if (!T || !el) return;
  const list = mineT() === T && T.stage !== 'final' && T.stage !== 'done' ? K.app.priv.rack || [] : [];
  const on = canAct(T);
  const k = Math.max(0, myTeam(T));
  const L = on ? legality(T).mv : null;
  const cols = document.documentElement.classList.contains('ff-land') && !document.documentElement.classList.contains('ff-desk') ? (list.length > 8 ? 6 : list.length === 5 ? 5 : 4) : list.length > 10 ? 6 : list.length > 8 || list.length === 5 ? 5 : list.length > 4 ? 4 : Math.max(3, list.length);
  el.style.setProperty('--cols', cols);
  el.classList.toggle('wide1', list.length <= cols);
  setHtml(el, list.map((p, i) => `<button class="rk ${i === ui.sel && on ? 'on' : ''} ${L && !L[p].length ? 'dead' : ''}" data-action="pick" data-i="${i}" ${on ? '' : 'disabled'} aria-label="${esc(t('block', { n: sizeOf(p) }))}">${pieceSvg(p, oriOf(i), k, Math.max(3, ORI[p][0].w, ORI[p][0].h))}</button>`).join(''));
}
function noteOf(pub, T) {
  const me = K.me();
  const mine = T.seats.includes(me);
  if (T.stage === 'final' || T.stage === 'done') return ['full', t('full')];
  const b = T.last.bump.find((x) => x[0] === me);
  if (T.stage === 'land') { if (b) return ['bad', t('bumped', { name: K.nm(b[1]) })]; const w = T.last.bump.find((x) => x[1] === me); return w ? ['good', t('bumpedBy', { name: K.nm(w[0]) })] : ['', t(pub.solo ? 'lg_land' : 'landing', { name: K.nm(T.last.who?.[0]), q: T.put.length ? sizeOf(T.put.at(-1)[1]) : 0 })]; }
  if (!mine) return ['', K.P(me) ? t('watch') : t('turnN', { n: T.no })];
  if (T.quit.includes(me)) return ['', t('quitted')];
  if (!T.act.includes(me)) return ['', pub.solo && T.act[0] ? t('theirTurn', { name: K.nm(T.act[0]) }) : t('stuck')];
  if (T.picked.includes(me)) return ['good', t('waitN', { n: T.act.length - T.picked.length })];
  const p = K.app.priv.rack?.[ui.sel];
  const L = legality(T).mv;
  if (!Object.values(L).some((x) => x.length)) return ['', t('matesTook')];
  if (p && !L[p]?.length) return ['bad', t('noSpot')];
  if (ui.ghost) return ui.ghost.ok ? ['good', `${t('good', { n: sizeOf(ui.ghost.p) })} · ${t('hintDrag')}`] : ['bad', t(ui.ghost.taken ? 'taken' : 'badSpot')];
  if (p && !L[p].some(([o]) => o === oriOf(ui.sel))) return ['bad', t('noTurn')];
  if (b) return ['bad', t('bumped', { name: K.nm(b[1]) })];
  if (!T.put.some(([k]) => k === myTeam(T))) return ['', t('hintStar')];
  return ['', t('hintPick')];
}
function panel(pub) {
  const T = table();
  if (!T || !$('.bgr')) return;
  const [c, x] = noteOf(pub, T);
  const n = $('.bgr-note');
  n.className = `bgr-note ${c}`;
  setHtml(n, esc(x));
  const me = K.me();
  let h = '';
  if (canAct(T)) {
    const any = Object.values(legality(T).mv).some((l) => l.length);
    const arm = Date.now() - ui.arm < 3000;
    const dis = ui.sel < 0 ? 'disabled' : '';
    h = `<button class="lc-btn sq" data-action="turn" ${dis} title="R" aria-label="${esc(t('turn'))}"><svg class="gi" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5"/></svg></button><button class="lc-btn sq" data-action="flip" ${dis} title="F" aria-label="${esc(t('flip'))}"><svg class="gi" viewBox="0 0 24 24"><path d="M12 3v18M8 7l-5 10h5zM16 7l5 10h-5z"/></svg></button>${any ? `<button class="lc-btn primary go" data-action="place" ${ui.ghost?.ok ? '' : 'disabled'}>${esc(t('place'))}</button>` : `<button class="lc-btn primary go" data-action="pass">${esc(t('pass'))}</button>`}<button class="lc-btn ghost dn ${arm ? 'arm' : ''}" data-action="done">${esc(t(arm ? 'sure' : 'done'))}</button>`;
  } else if (T.stage === 'pick' && !pub.solo && T.picked.includes(me) && T.act.includes(me)) h = `<button class="lc-btn go" data-action="change">${esc(t('change'))}</button>`;
  else if (!K.app.screen && pub.tables.length > 1 && !T.act.includes(me)) h = `<button class="lc-btn ghost go" data-action="tables">${ic('eye')}${esc(t('boardN', { n: T.id }))} / ${pub.tables.length}</button>`;
  setHtml($('.bgr-btns'), h);
}

const dur = (T) => (T.last.bump.length ? 2600 : K.app.pub.solo ? 750 : 1300);
function draw() {
  const pub = K.app.pub;
  const T = table();
  const cv = cvs();
  if (!T || !cv || pub.phase !== 'play') return;
  const box = $('.bgr-board');
  const side = Math.floor(Math.min(box.clientWidth, box.clientHeight)) - 8;
  if (side < 40) return;
  const dpr = Math.min(devicePixelRatio || 1, Math.max(1.5, dprCap()));
  const px = Math.floor(side * dpr / T.w) * T.w;
  if (cv.width !== px) { cv.width = cv.height = px; base = null; }
  if (cv.style.width !== `${side}px`) cv.style.width = cv.style.height = `${side}px`;
  cv.setAttribute('aria-label', t('boardLabel', { n: T.w }));
  const cs = px / T.w;
  const now = performance.now();
  const age = now - ui.at;
  const landing = T.stage === 'land' && age < dur(T);
  const held = landing ? T.last.from : T.put.length;
  const key = `${T.id}:${T.tid}:${held}:${px}:${pub.round}`;
  if (!base || base.key !== key) { base = document.createElement('canvas'); base.width = base.height = px; ground(base.getContext('2d'), T, cs, held); base.key = key; }
  const g = cv.getContext('2d');
  g.drawImage(base, 0, 0);
  let live = false;
  if (landing) {
    live = true;
    const fresh = T.put.slice(held);
    const step = Math.min(90, 500 / Math.max(1, fresh.length));
    fresh.forEach((m, i) => { const q = Math.max(0, Math.min(1, (age - i * step) / 260)); if (q) paint(g, m, T.w, cs, { alpha: Math.min(1, q * 1.6), scale: 1 + (1 - q) ** 2 * 0.9, lit: q >= 1 ? Math.max(0, 1 - (age - i * step - 260) / 500) : 0 }); });
    const at = 560;
    T.last.bump.forEach((b) => { const k = T.teams.findIndex((x) => x.includes(b[0])); if (k < 0 || age < 200) return; const q = (age - at) / 900; paint(g, [k, b[2], b[3], b[4]], T.w, cs, { bad: q > 0, alpha: q > 0.7 ? Math.max(0, 1 - (q - 0.7) * 1.7) : 0.92, dx: q > 0 && q < 0.7 ? Math.sin(age / 28) * cs * 0.28 * (1 - q) : 0, dy: q > 0.7 ? (q - 0.7) * cs * 4 : 0 }); });
  }
  const mine = T.seats.includes(K.me());
  if (T.stage === 'pick' && mine) {
    const k = myTeam(T);
    (K.app.priv.mates || []).forEach(([, p, o, at]) => paint(g, [k, p, o, at], T.w, cs, { alpha: 0.45 }));
    const pick = K.app.priv.pick;
    if (Array.isArray(pick)) paint(g, [k, ...pick], T.w, cs, { ghost: true, alpha: 0.95 });
    else if (canAct(T)) {
      const p = K.app.priv.rack?.[ui.sel];
      const L = legality(T);
      const beat = calmFx() ? 0.7 : 0.62 + Math.sin(now / 260) * 0.28;
      if (p) {
        const cur = oriOf(ui.sel);
        const hot = new Map();
        for (const [o, at] of L.mv[p]) for (const c of cellsAt(p, o, at, T.w)) if (L.mask.hook[c]) hot.set(c, Math.max(hot.get(c) || 0, o === cur ? 1 : 0.38));
        g.save();
        for (const [c, v] of hot) { const x = (c % T.w + 0.5) * cs; const y = (Math.floor(c / T.w) + 0.5) * cs; g.globalAlpha = v * beat; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, cs * 0.3, 0, 7); g.fill(); g.globalAlpha = v; g.strokeStyle = TINT[k]; g.lineWidth = Math.max(1.5, cs * 0.14); g.beginPath(); g.arc(x, y, cs * 0.36, 0, 7); g.stroke(); }
        g.restore();
        if (!calmFx()) live = true;
      }
      if (ui.ghost) paint(g, [k, ui.ghost.p, ui.ghost.o, ui.ghost.at], T.w, cs, { ghost: ui.ghost.ok, bad: !ui.ghost.ok, alpha: ui.ghost.ok ? 0.92 : 0.7 });
    }
  }
  if (T.stage === 'final' || T.stage === 'done') {
    ui.order ||= T.teams.map((_, i) => i).sort((a, b) => T.ts[a] - T.ts[b]);
    const q = (T.stage === 'done' ? 1e5 : age) - 1000;
    g.save();
    g.fillStyle = `rgba(4,8,22,${Math.min(0.68, Math.max(0, age / 600) * 0.68)})`;
    g.fillRect(0, 0, px, px);
    g.restore();
    ui.order.forEach((k, i) => {
      const f = (q - i * 1000) / 850;
      if (f <= 0) return;
      const l = T.put.filter((m) => m[0] === k);
      l.forEach((m, j) => { const v = Math.min(1, Math.max(0, f * 1.25 - j / l.length)); if (v > 0) paint(g, m, T.w, cs, { alpha: Math.min(1, v * 5), lit: Math.max(i === ui.order.length - 1 ? 0.35 : 0.12, 1 - Math.max(0, f * 1.25 - j / l.length) * 1.4) }); });
      if (ui.lit < i && T.stage === 'final') { ui.lit = i; if (!document.hidden) sfx.light(i); }
    });
    if (T.stage === 'final') { $$('.tc em').forEach((el) => { const k = Number(el.dataset.k); const v = Math.round(T.ts[k] * Math.max(0, Math.min(1, (q - ui.order.indexOf(k) * 1000) / 850))); if (el.textContent !== String(v)) el.textContent = v; el.closest('.tc').classList.toggle('lit', v > 0); }); live = true; }
  }
  if (live && !raf && !document.hidden) raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { raf = 0; draw(); }); });
}

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play' || !pub.tables) return;
  build();
  const T = table();
  const me = K.me();
  const seen = `${T.id}:${T.tid}`;
  if (ui.seen !== seen) {
    const same = ui.seen.startsWith(`${T.id}:`);
    ui.seen = seen;
    ui.at = performance.now() - (re || !same ? T.since && T.stage === 'final' ? 0 : 1e5 : 0);
    if (T.stage !== 'final' && T.stage !== 'done') { ui.order = null; ui.lit = -1; }
  }
  const key = `${me}:${T.id}:${T.stage === 'pick' ? T.tid : ''}`;
  if (ui.key !== key) {
    ui.arm = 0;
    if (canAct(T) && priv.rack) {
      ui.key = key;
      ui.ghost = null;
      const L = legality(T).mv;
      const back = T.last.bump.find((b) => b[0] === me);
      ui.sel = back && L[back[2]]?.length ? priv.rack.indexOf(back[2]) : priv.rack.findIndex((p) => L[p].some(([o]) => o === TURNS[p][(ui.turn[p] || [0, 0])[0] * 4 + (ui.turn[p] || [0, 0])[1]]));
      if (ui.sel < 0) ui.sel = priv.rack.findIndex((p) => L[p].length);
    } else if (T.stage !== 'pick') { ui.key = key; ui.ghost = null; ui.sel = -1; ui.drag?.remove(); ui.drag = null; }
  }
  if (ui.sel >= (priv.rack?.length || 0)) { ui.sel = -1; ui.ghost = null; }
  if (ui.ghost && canAct(T) && ui.ghost.ok && !fits(legality(T).mask, ui.ghost.p, ui.ghost.o, ui.ghost.at)) { ui.ghost.ok = false; ui.ghost.taken = true; }
  document.body.classList.toggle('sh-my-turn', canAct(T));
  $('#phaseTitle').textContent = pub.cup && pub.tables.length < 2 ? t('cu_final') : pub.tables.length > 1 ? t('boardN', { n: T.id }) : t('turnN', { n: T.no });
  $('#phaseSub').textContent = mineT() === T ? t('left', { n: T.rest[me] ?? 0 }) : pub.tables.length > 1 ? t('turnN', { n: T.no }) : '';
  $('.bgr').className = `bgr s-${T.stage} n${T.teams.length} ${pub.format === 'all' ? 'all' : ''} ${mineT() === T ? 'play' : 'look'}`;
  setHtml($('.bgr-teams'), chips(pub, T));
  rack();
  panel(pub);
  draw();
}

function events(evs, pub, { fresh: first }) {
  if (pub.phase !== 'play' || !pub.tables) return;
  if (first) { setMood('play'); setHeat(0.2); sfx.go(); }
  const T = table();
  const mark = `${T.id}:${T.tid}`;
  if (ui.bg === mark) return;
  const was = ui.bg;
  ui.bg = mark;
  if (first || document.hidden || !was.startsWith(`${T.id}:`)) return;
  const me = K.me();
  if (T.stage === 'land') {
    const n = T.put.length - T.last.from;
    if (n) sfx.land(n);
    if (T.last.who?.includes(me)) sfx.mine();
    const mine = T.last.bump.find((b) => b[0] === me);
    if (T.last.bump.length) T0.later(560, () => { sfx.bump(!!mine); if (mine) { shake(0.5); buzz([40, 30, 70]); } T.last.bump.slice(0, 4).forEach((b) => { const el = seatOf(b[0], '.bgr-teams'); if (el) move(el, 'hit'); }); });
    const cells = T.put.reduce((a, m) => a + sizeOf(m[1]), 0);
    setHeat(Math.min(0.85, 0.2 + cells / T.w ** 2 * 0.8));
  } else if (T.stage === 'pick' && pub.solo && canAct(T)) { sfx.go(); buzz(20); } else if (T.stage === 'final') {
    ui.order = null;
    ui.lit = -1;
    sfx.full();
    slam(t('full'), { color: '#ffd34d', ms: 900 });
    setHeat(0.9);
    const top = Math.max(...T.ts);
    T0.later(1000 + T.teams.length * 1000, () => { if (table()?.stage !== 'final') return; T.ts.forEach((v, k) => { const el = $$('.tc')[k]; if (v === top && el) { burst(el, { n: 26, colors: [TINT[k], '#fff', '#ffd34d'] }); move(el, 'pop'); word(el, t('squares', { n: v }), { color: '#ffd34d' }); } }); });
  }
}
function results(pub, { fresh: first }) {
  T0.clear();
  cancelAnimationFrame(raf);
  raf = 0;
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = r.all ? K.ranked().sort((a, b) => r.win.includes(b.id) - r.win.includes(a.id) || b.score - a.score) : pub.cup ? K.ranked().sort((a, b) => r.win.includes(b.id) - r.win.includes(a.id) || b.score - a.score) : K.ranked();
  const w = r.all?.filter((x) => r.win.includes(x.ids[0]));
  const head = pub.cup ? champText(K, pub.cup) : r.all ? (w.length === 1 ? t('overTeam', { name: t('t' + w[0].k) }) : t('overTie')) : r.many > 1 ? t('overMany', { n: r.many }) : r.win.length > 1 ? t('overTie') : t('overT', { name: K.rawName(K.P(r.win[0]) || rk[0]) });
  const side = awards(K, r.awards, (k) => r.num[k]);
  setHtml($('#results'), `<div class="res-side">${K.podium(rk)}<div class="sh-hero"><h2>${esc(head)}</h2></div>${K.againBtns()}</div><div class="scroll">${side}${r.all ? `<div class="lc-card bgr-card">${teamList(r.all, (id) => K.P(id)?.score || 0)}</div>` : `<div class="lc-card">${K.boardHtml(rk)}</div>`}${pub.cup ? `${fansHtml(K, r.fans)}<button class="lc-btn ghost wide" data-action="tree">${esc(t('cu_tree'))}</button>` : ''}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!first || document.hidden) return;
  if (K.app.screen || (K.pass.on && K.app.pub?.pass?.length > 1) || r.win.includes(K.me())) { sfx.win(); fireworks(4); } else sfx.lose();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
K.boot();
