import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, slam, move, word, fireworks } from '../../shared/juice.js';
import { opt, secs, buzz, clockwork, rulesList, awards, seatOf } from '../../shared/quick.js';
import { waitKey } from '../../shared/tables.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import { isJ, numOf, colOf, classify, check, without, withTiles } from './sets.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const fresh = () => ({ sent: 0, seat: '', sort: 'run', order: [], draft: null, base: null, hist: [], sel: [], drag: null, zoom: null, view: null, tab: '', bg: '', tid: 0, chip: {} });
const ui = fresh();
const T0 = clockwork();
const els = new Map();
let G = null;
let K;

const SHAPE = ['<circle cx="6" cy="6" r="4.6"/>', '<path d="M6 .6 11.400 6 6 11.400.600 6z"/>', '<path d="M6 1l5.300 9.800H.700z"/>', '<rect x="1.600" y="1.600" width="8.800" height="8.800"/>'];
const STAR = '<path d="M12 1.500l3.200 6.900 7.500.900-5.600 5.100 1.500 7.500L12 18.200 5.400 21.900l1.500-7.500L1.300 9.300l7.500-.900z"/>';
const face = (id) => (isJ(id) ? `<i><svg class="jk" viewBox="0 0 24 24">${STAR}</svg></i>` : `<i><b>${numOf(id)}</b><svg viewBox="0 0 12 12">${SHAPE[colOf(id)]}</svg></i>`);
const klass = (id) => (isJ(id) ? 'cj' : 'c' + colOf(id));
const mini = (l) => `<span class="rtl-mini">${l.map((id) => `<span class="mt ${klass(id)}">${face(id)}</span>`).join('')}</span>`;
const id = (c, n) => c * 26 + (n - 1) * 2;

const game = {
  id: 'rummy-tiles', prefix: 'rt', rules: R, passGap: 500,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[mini([id(0, 4), id(0, 5), id(0, 6)]) + mini([id(0, 8), id(1, 8), id(2, 8)]), t('h1'), t('h1b')], ['<span class="rtl-num">20</span>', t('h2'), t('h2b')], [mini([id(1, 3), id(1, 4), id(1, 5)]) + mini([id(1, 5), 104, id(1, 7)]), t('h3'), t('h3b')], ['<span class="rtl-num">0</span>', t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => `${opt(t('set_length'), t('set_lengthD'), 'length', R.LENGTHS, st.length, (v) => t('length_' + v), host)}${formatRow(R.SEATING, st.seating, host)}${opt(t('set_opening'), t('set_openingD'), 'opening', R.OPENS, st.opening, (v) => t(v ? 'yes' : 'no'), host)}${opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host)}`,
  rulesHtml: () => rulesList(4, [t('r_joker'), t('r_score'), t('r_touch')]),
  formats: () => ({ list: R.SEATING }),
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((x) => !K.P(x)?.bot && x !== K.me()),
  hideTimer: () => table()?.stage !== 'pick',
  tick: (sec) => { if (!canAct()) return; sfx.tick(); if (sec === 1 && verdict()?.sets) main(); },
  reset: () => { T0.clear(); wipe(); G = null; Object.assign(ui, fresh()); document.querySelectorAll('.rtl-tip').forEach((x) => x.remove()); },
  describe: (e) => (['open', 'play', 'draw', 'pass'].includes(e.k) ? t('lg_' + e.k, { name: K.nm(e.pid), q: e.q }) : ['start', 'empty', 'out', 'stuck', 'sub'].includes(e.k) ? t('lg_' + e.k) : ''),
  render, events, results,
  actions: {
    main: () => main(), undo: () => undo(), reset: () => { if (ui.draft) { ui.hist = []; ui.draft = null; ui.sel = []; sfx.back(); refresh(); } },
    sort: (b) => { ui.sort = b.dataset.s; ui.order = []; sfx.sort(); refresh(); },
    zoom: () => { ui.zoom = ui.zoom ? null : zoomAt(G.felt.w / 2, G.felt.h / 2); sfx.tap(); refresh(); },
    view: (b) => { ui.view = Number(b.dataset.t); K.closeModal(); if (K.app.pub) render(K.app.pub, K.app.priv, { redraw: true }); },
    tables: () => { const pub = K.app.pub; K.modal(`${K.sheetHead(t('k_board'))}<div class="rtl-tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><b>${esc(t('boardN', { n: T.id }))}</b>${T.seats.map((x) => `<span>${K.P(x) ? K.av(K.P(x), 'xs') : ''}${esc(K.nm(x))}<em>${T.rest[x]}</em></span>`).join('')}</button>`).join('')}</div>`, { tag: 'tables', wide: true }); },
  },
};
K = createGame(game);

const passing = () => K.pass.on && K.app.pub?.pass?.length > 1;
const mineT = () => K.app.pub?.tables?.find((T) => T.seats.includes(K.me()));
const table = () => { const p = K.app.pub; return p?.tables ? p.tables.find((T) => T.id === ui.view) || mineT() || p.tables[0] : null; };
const canAct = () => { const T = table(); return !!T && T.stage === 'pick' && T.turn === K.me(); };
const maxN = () => R.KIND[K.app.pub.settings.length].max;
const isOpen = (T) => T.open.includes(K.me());
const rackIds = () => (table() === mineT() ? K.app.priv.rack || [] : []);
const sets = () => ui.draft || table().sets;
const onFelt = () => new Set(sets().flat());
const verdict = () => { const T = table(); return ui.draft && canAct() ? check(ui.draft, { sets: T.sets, rack: rackIds(), open: isOpen(T), need: R.needOf(K.app.pub.settings), max: maxN() }) : null; };
const shown = () => { const T = table(); return rackIds().length > 0 && T.stage !== 'done' && !K.app.screen && (!passing() || T.turn === K.me()); };
function rackView() {
  const out = onFelt();
  const l = rackIds();
  const known = new Map(ui.order.map((x, i) => [x, i]));
  const by = ui.sort === 'run' ? (x) => (isJ(x) ? 999 : colOf(x) * 20 + numOf(x)) : (x) => (isJ(x) ? 999 : numOf(x) * 10 + colOf(x));
  const list = l.slice().sort((a, b) => by(a) - by(b) || a - b);
  if (ui.order.length) list.sort((a, b) => (known.get(a) ?? 900) - (known.get(b) ?? 900));
  return list.filter((x) => !out.has(x));
}

function wipe() { els.forEach((e) => e.remove()); els.clear(); }
function build() {
  if ($('.rtl')) return;
  wipe();
  $('#game').innerHTML = `<div class="rtl"><div class="rtl-felt"></div><div class="rtl-sets"></div><div class="rtl-seats"></div><p class="rtl-note"></p><div class="rtl-rack"></div><div class="rtl-btns"></div><button class="rtl-zoom" data-action="zoom" hidden></button></div>`;
  $('.rtl').addEventListener('pointerdown', down);
  $('.rtl').addEventListener('wheel', (e) => { if (!G || !e.ctrlKey && !ui.zoom) return; e.preventDefault(); if (e.ctrlKey) { const [x, y] = local(e); pinch(x - G.felt.x, y - G.felt.y, Math.exp(-e.deltaY / 200)); } else pan(-e.deltaX, -e.deltaY); refresh(); }, { passive: false });
  new ResizeObserver(() => { if (K.app.pub?.phase === 'play' && K.app.pub.tables) paint(true); }).observe($('.rtl-felt'));
}

const box = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.clientWidth, h: el.clientHeight });
const RATIO = 1.26;
function flow(list, W, H, top) {
  const longest = Math.max(3, ...list.map((l) => l.length));
  const step = list.length > 12 ? 0.5 : 1;
  for (let s = Math.min(top, (W - 10) / longest - 1); s > 8; s -= step) {
    const gap = Math.max(5, s * 0.34);
    const row = s * RATIO + Math.max(5, s * 0.2);
    const rows = [];
    let x = 0;
    let cur = [];
    list.forEach((l, i) => { const w = l.length * (s + 1); if (cur.length && x + w > W - 8) { rows.push([cur, x - gap]); cur = []; x = 0; } cur.push([i, x, w]); x += w + gap; });
    if (cur.length) rows.push([cur, x - gap]);
    if (rows.length * row > H - 4) continue;
    const y0 = Math.max(4, (H - rows.length * row) / 2);
    const nook = (j) => (s < 30 && !K.app.screen && y0 + (j + 1) * row > H - 50 ? 54 : 0);
    if (rows.some(([, w], j) => w > W - 4 - nook(j))) continue;
    const pos = [];
    rows.forEach(([r, w], j) => { const free = (W - w) / 2; const left = Math.min(free, W - w - nook(j)); r.forEach(([i, a, b]) => { pos[i] = { x: left + a, y: y0 + j * row, w: b, h: s * RATIO }; }); });
    return { s, pos, gap };
  }
  return { s: 8, pos: list.map(() => ({ x: 0, y: 0, w: 0, h: 0 })), gap: 4 };
}
function rackPlan(n, W, H, land) {
  const cap = land ? 48 : W > 700 ? 62 : 46;
  let best = null;
  for (let r = 1; r <= (land ? 5 : 3); r++) {
    const per = Math.ceil(n / r);
    const s = Math.min(cap, W / Math.max(1, per) - 3, H / r / RATIO - 3);
    if (!best || s > best.s + 2.5) best = { s, r, per: Math.max(per, Math.floor(W / (s + 3))) };
  }
  return best;
}
function measure() {
  const root = $('.rtl');
  const n = shown() ? rackView().length : 0;
  const total = shown() ? Math.max(n, 1) : passing() || rackIds().length ? 1 : 0;
  const el = $('.rtl-rack');
  const land = document.documentElement.classList.contains('ff-phone') && document.documentElement.classList.contains('ff-land');
  if (!land) {
    const W = root.clientWidth - 16;
    const p = rackPlan(total || 1, W, Math.min(root.clientHeight * 0.31, 200), false);
    const need = total ? p.r * (Math.max(30, p.s) * RATIO + 3) + 10 : 0;
    root.style.setProperty('--rh', `${Math.round(ui.drag || ui.draft ? Math.max(need, ui.rh || 0) : need)}px`);
    if (!ui.drag && !ui.draft) ui.rh = need;
  }
  const felt = box($('.rtl-felt'));
  const rack = box(el);
  const plan = rackPlan(total || 1, rack.w - 10, rack.h - 8, land);
  const big = K.app.screen ? 84 : root.clientWidth > 900 ? 64 : 46;
  const L = flow(sets(), felt.w, felt.h, big);
  G = { felt, rack, plan, L, k: 1, ox: 0, oy: 0 };
  if (L.s >= 33 && ui.zoom && !ui.drag) ui.zoom = null;
  if (ui.zoom) {
    const k = ui.zoom.k;
    const z = ui.zoom;
    z.x = Math.max(0, Math.min(felt.w * (k - 1), z.x));
    z.y = Math.max(0, Math.min(felt.h * (k - 1), z.y));
    Object.assign(G, { k, ox: z.x, oy: z.y });
  }
}
function zoomAt(x, y, want = 0) {
  const k = want || Math.max(1.5, 40 / G.L.s);
  const px = (x + G.ox) / G.k;
  const py = (y + G.oy) / G.k;
  return { k, x: px * k - x, y: py * k - y };
}
function pinch(x, y, f) { const k = Math.max(1, Math.min(4, G.k * f)); ui.zoom = k < 1.04 ? null : zoomAt(x, y, k); }
function pan(dx, dy) { if (ui.zoom) { ui.zoom.x -= dx; ui.zoom.y -= dy; } }

const setBox = (i) => { const p = G.L.pos[i]; return { x: G.felt.x + p.x * G.k - G.ox, y: G.felt.y + p.y * G.k - G.oy, w: p.w * G.k, h: p.h * G.k }; };
function spots() {
  const out = new Map();
  const s = G.L.s * G.k;
  sets().forEach((l, i) => { const b = setBox(i); l.forEach((x, j) => out.set(x, { x: b.x + j * (G.L.s + 1) * G.k, y: b.y, s, felt: 1, set: i, j })); });
  if (shown()) {
    const l = rackView();
    const { s: r, per } = G.plan;
    const rows = Math.ceil(l.length / per) || 1;
    const top = G.rack.y + Math.max(4, (G.rack.h - rows * (r * RATIO + 3)) / 2);
    l.forEach((x, i) => { const row = Math.floor(i / per); const inRow = Math.min(per, l.length - row * per); out.set(x, { x: G.rack.x + (G.rack.w - inRow * (r + 3)) / 2 + (i % per) * (r + 3), y: top + row * (r * RATIO + 3), s: r, i }); });
  }
  return out;
}
function paint(still) {
  const T = table();
  const root = $('.rtl');
  if (!T || !root) return;
  measure();
  const at = spots();
  G.at = at;
  const lastOf = T.last || { fresh: [], moved: [] };
  const news = T.stage === 'show' || T.stage === 'pick' ? new Set(ui.draft ? [] : lastOf.fresh) : new Set();
  const moved = T.stage === 'show' && !ui.draft ? new Set(lastOf.moved) : new Set();
  const own = new Set(ui.draft ? rackIds() : []);
  const sel = new Set(ui.sel);
  const drag = new Set(ui.drag?.on ? ui.drag.ids : []);
  els.forEach((e, x) => { if (!at.has(x)) { e.remove(); els.delete(x); } });
  const from = seatOf(lastOf.who || '', '.rtl-seats');
  const lone = T.how === 'out' ? at.get(lastOf.fresh.at(-1)) : null;
  at.forEach((p, x) => {
    let e = els.get(x);
    const born = !e;
    if (!e) { e = document.createElement('div'); e.dataset.id = x; e.innerHTML = face(x); root.append(e); els.set(x, e); }
    const f = p.felt;
    const off = f && (p.x + p.s * 0.6 < G.felt.x || p.x + p.s * 0.4 > G.felt.x + G.felt.w || p.y + p.s < G.felt.y || p.y + p.s * 0.3 > G.felt.y + G.felt.h);
    const cross = !born && e._f !== f;
    const c = `tl ${klass(x)} ${f ? 'f' : 'r'} ${p.s < 19 ? 'xs' : ''} ${sel.has(x) ? 'sel' : ''} ${f && own.has(x) ? 'own' : ''} ${f && news.has(x) ? 'new' : ''} ${moved.has(x) ? 'mv' : ''} ${!f && x === K.app.priv.drew && !ui.draft ? 'drew' : ''} ${off ? 'off' : ''} ${drag.has(x) ? 'drag' : ''} ${T.stage === 'final' && T.how === 'out' && f ? 'rip' : ''} ${born || still ? 'still' : ''} ${cross ? 'fly' : ''}`.replace(/ +/g, ' ');
    if (e.className !== c) e.className = c;
    if (lone && f) e.style.setProperty('--d', `${Math.round(Math.hypot(p.x - lone.x, p.y - lone.y) * 2.2 + 250)}ms`);
    if (e._s !== p.s) { e._s = p.s; e.style.setProperty('--s', `${p.s.toFixed(1)}px`); }
    if (born && !still && f && from && lastOf.fresh.includes(x)) { const r = from.getBoundingClientRect(); const o = root.getBoundingClientRect(); e.style.translate = `${r.left - o.left + r.width / 2}px ${r.top - o.top}px`; e.getBoundingClientRect(); e.classList.remove('still'); }
    e._f = f;
    if (off) { p.x = Math.max(G.felt.x, Math.min(G.felt.x + G.felt.w - p.s, p.x)); p.y = Math.max(G.felt.y, Math.min(G.felt.y + G.felt.h - p.s * RATIO, p.y)); p.off = 1; }
    const clip = f && ui.zoom && !p.off && !drag.has(x) ? [G.felt.y - p.y, p.x + p.s - G.felt.x - G.felt.w, p.y + p.s * RATIO - G.felt.y - G.felt.h, G.felt.x - p.x] : null;
    const cut = clip?.some((v) => v > 0) ? `inset(${clip.map((v) => (v > 0 ? `${v.toFixed(1)}px` : '-14px')).join(' ')})` : '';
    if (e._c !== cut) { e._c = cut; e.style.clipPath = cut; }
    if (!drag.has(x)) e.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
  });
  const v = T.stage === 'pick' && ui.draft;
  setHtml($('.rtl-sets'), sets().map((l, i) => { const b = setBox(i); const ok = !v || classify(l, maxN()); const hot = ui.drag?.on && ui.drag.to?.set === i; return ok && !hot ? '' : `<span class="${hot ? 'hot' : 'bad'}" style="left:${(b.x - 3).toFixed(1)}px;top:${(b.y - 3).toFixed(1)}px;width:${(b.w + 5).toFixed(1)}px;height:${(b.h + 6).toFixed(1)}px">${ok || hot ? '' : ic('warn')}</span>`; }).join(''));
  const z = $('.rtl-zoom');
  z.hidden = !(ui.zoom || G.L.s < 30) || K.app.screen;
  z.setAttribute('aria-label', t(ui.zoom ? 'zoomOut' : 'zoomIn'));
  setHtml(z, ic(ui.zoom ? 'expand' : 'search'));
  $('.rtl-felt').classList.toggle('drop', !!ui.drag?.on && ui.drag.to?.fresh === 1);
  $('.rtl-rack').classList.toggle('drop', !!ui.drag?.on && ui.drag.to?.rack === 1);
}

const local = (e) => { const r = $('.rtl').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const inside = (b, x, y, m = 0) => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m;
function tileAt(x, y, slop = 6) {
  const felt = inside(G.felt, x, y);
  let best = null;
  G.at.forEach((p, k) => {
    if (!!p.felt !== felt || p.off) return;
    const dx = Math.max(p.x - x, 0, x - p.x - p.s);
    const dy = Math.max(p.y - y, 0, y - p.y - p.s * RATIO);
    const d = Math.hypot(dx, dy);
    if (d <= slop && (!best || d < best.d)) best = { d, id: k, p };
  });
  return best;
}
const save = () => { ui.hist.push(JSON.stringify([ui.draft, ui.sel])); if (ui.hist.length > 60) ui.hist.shift(); };
function undo() {
  if (!ui.hist.length) return;
  ui.draft = JSON.parse(ui.hist.pop())[0];
  ui.sel = [];
  sfx.back();
  refresh();
}
const tip = (k, vars) => { sfx.bad(); buzz(25); K.toast(t(k, vars)); };
const homeOf = (x) => sets().findIndex((l) => l.includes(x));
function put(ids, to) {
  const T = table();
  if (!canAct() || !ids.length) return false;
  const base = new Set(T.sets.flat());
  if (to.rack) {
    const back = ids.filter((x) => !base.has(x));
    if (!back.length || back.every((x) => homeOf(x) < 0)) return false;
    save();
    lift(back);
    sfx.back();
    return done();
  }
  const locked = !isOpen(T) && R.needOf(K.app.pub.settings) > 0;
  if (locked && (ids.some((x) => base.has(x)) || (to.set != null && sets()[to.set].some((x) => base.has(x))))) { tip('e_locked'); return false; }
  if (to.set != null && ids.every((x) => homeOf(x) === to.set)) return false;
  if (to.set == null && ids.length && homeOf(ids[0]) >= 0 && sets()[homeOf(ids[0])].length === ids.length && ids.every((x) => homeOf(x) === homeOf(ids[0]))) return false;
  save();
  const mark = to.set != null ? sets()[to.set].find((x) => !ids.includes(x)) : null;
  const before = to.at != null ? sets().slice(to.at).flat().find((x) => !ids.includes(x)) : null;
  lift(ids);
  if (mark != null) {
    const i = homeOf(mark);
    const parts = withTiles(ui.draft[i], ids, maxN(), to.j ?? -1);
    ui.draft.splice(i, 1, ...parts);
    if (parts.every((l) => classify(l, maxN()))) sfx.good(); else sfx.drop();
  } else {
    const l = classify(ids, maxN())?.order || ids.slice().sort((a, b) => (isJ(a) ? 99 : numOf(a)) - (isJ(b) ? 99 : numOf(b)));
    const i = before != null ? homeOf(before) : ui.draft.length;
    ui.draft.splice(i, 0, l);
    if (classify(l, maxN())) sfx.good(); else sfx.drop();
  }
  return done();
}
function lift(ids) {
  let d = (ui.draft || table().sets).map((l) => l.slice());
  d = d.flatMap((l) => (l.some((x) => ids.includes(x)) ? without(l, ids, maxN()) : [l]));
  ui.draft = d;
}
function done() {
  ui.sel = [];
  const T = table();
  const key = (l) => l.map((x) => x.slice().sort((a, b) => a - b).join()).sort().join('|');
  if (ui.draft && key(ui.draft) === key(T.sets)) { ui.draft = null; ui.hist = []; }
  buzz(8);
  refresh();
  return true;
}
function main() {
  const T = table();
  if (!canAct()) return;
  if (!ui.draft) { K.act('draw', { tid: T.tid }); return; }
  const v = verdict();
  if (!v?.sets) { buzz(30); move($('.rtl-btns .go'), 'hit'); return; }
  if (!K.act('play', { tid: T.tid, sets: v.sets })) ui.sent = T.tid;
}
function target(x, y, ids) {
  if (inside(G.rack, x, y) || (y > G.rack.y && !inside(G.felt, x, y, 4))) return { rack: 1 };
  if (!inside(G.felt, x, y, 24)) return {};
  let best = null;
  const s = G.L.s * G.k;
  sets().forEach((l, i) => {
    if (ids.length === l.length && l.every((q) => ids.includes(q))) return;
    const b = setBox(i);
    const dx = Math.max(b.x - x, 0, x - b.x - b.w);
    const dy = Math.max(b.y - y, 0, y - b.y - b.h);
    const d = Math.hypot(dx, dy * 1.2);
    if (d < Math.max(7, s * 0.32) && (!best || d < best.d)) best = { d, set: i, j: Math.max(0, Math.min(l.length, Math.round((x - b.x) / ((G.L.s + 1) * G.k)))) };
  });
  if (best) return best;
  let at = sets().length;
  for (let i = 0; i < sets().length; i++) { const b = setBox(i); if (y < b.y - 2 || (y < b.y + b.h + 4 && x < b.x + b.w / 2)) { at = i; break; } }
  return { fresh: 1, at };
}
function tap(x, y) {
  const h = tileAt(x, y, 9);
  const act = canAct();
  if (!h) {
    if (!act || !ui.sel.length) { if (ui.sel.length) { ui.sel = []; refresh(); } return; }
    const to = target(x, y, []);
    if (to.set != null || to.fresh || to.rack) { if (!put(ui.sel, to)) { ui.sel = []; refresh(); } }
    return;
  }
  if (!h.p.felt) { ui.sel = ui.sel.includes(h.id) ? ui.sel.filter((q) => q !== h.id) : ui.sel.concat(h.id); sfx.lift(); refresh(); return; }
  if (!act) return;
  const l = sets()[h.p.set];
  const near = ui.sel.some((q) => l.includes(q));
  if (ui.sel.length && !near) { const dx = x - setBox(h.p.set).x; put(ui.sel, { set: h.p.set, j: Math.round(dx / ((G.L.s + 1) * G.k)) }); return; }
  if (!isOpen(table()) && R.needOf(K.app.pub.settings) && table().sets.flat().includes(h.id)) { tip('e_locked'); return; }
  if (!ui.sel.includes(h.id)) ui.sel = ui.sel.concat(h.id);
  else if (ui.sel.length < l.length) ui.sel = l.slice();
  else ui.sel = [];
  sfx.lift();
  refresh();
}

const touch = new Map();
let tapped = { t: 0, x: 0, y: 0 };
function down(e) {
  if (e.button > 0 || e.target.closest('button, .vt') || !G || K.app.screen) return;
  const [x, y] = local(e);
  if (!inside(G.felt, x, y) && !inside(G.rack, x, y, 6)) return;
  e.preventDefault();
  touch.set(e.pointerId, [x, y]);
  if (touch.size === 2) { cancel(); return; }
  if (touch.size > 2 || ui.drag) return;
  const h = tileAt(x, y);
  const T = table();
  const locked = h?.p.felt && (!canAct() || (!isOpen(T) && R.needOf(K.app.pub.settings) > 0 && T.sets.flat().includes(h.id)));
  ui.drag = { pid: e.pointerId, x0: x, y0: y, x, y, on: false, tid: T.tid, h: h && !locked ? h : null, ids: h && !locked ? (ui.sel.includes(h.id) ? ui.sel.slice() : [h.id]) : [], up: e.pointerType === 'mouse' ? 0 : 46, mouse: e.pointerType === 'mouse' };
}
function cancel() { if (ui.drag) { ui.drag = null; paint(); } }
addEventListener('pointermove', (e) => {
  if (!touch.has(e.pointerId) || !G || !$('.rtl')) return;
  const [x, y] = local(e);
  if (touch.size === 2) {
    const [a, b] = [...touch.values()];
    const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
    touch.set(e.pointerId, [x, y]);
    const [c, d] = [...touch.values()];
    const mx = (c[0] + d[0]) / 2 - G.felt.x;
    const my = (c[1] + d[1]) / 2 - G.felt.y;
    ui.pinched = Date.now();
    pan(mx - (a[0] + b[0]) / 2 + G.felt.x, my - (a[1] + b[1]) / 2 + G.felt.y);
    pinch(mx, my, Math.hypot(c[0] - d[0], c[1] - d[1]) / Math.max(20, d0));
    paint(true);
    return;
  }
  touch.set(e.pointerId, [x, y]);
  const D = ui.drag;
  if (!D || D.pid !== e.pointerId) return;
  if (!D.on) {
    if (Math.hypot(x - D.x0, y - D.y0) < (D.mouse ? 5 : 8)) return;
    D.on = true;
    if (D.ids.length) { sfx.lift(); buzz(10); } else D.pan = !!ui.zoom && inside(G.felt, D.x0, D.y0);
  }
  if (D.pan) { pan(x - D.x, y - D.y); D.x = x; D.y = y; paint(true); return; }
  D.x = x;
  D.y = y;
  if (!D.ids.length || !raf) raf = requestAnimationFrame(carry);
});
let raf = 0;
function carry() {
  raf = 0;
  const D = ui.drag;
  if (!D?.on || !D.ids.length || !G) return;
  const T = table();
  if (canAct() && T.tid !== D.tid) { cancel(); return; }
  if (ui.zoom && inside(G.felt, D.x, D.y - D.up)) {
    const y = D.y - D.up;
    const m = 26;
    const vx = D.x < G.felt.x + m ? 7 : D.x > G.felt.x + G.felt.w - m ? -7 : 0;
    const vy = y < G.felt.y + m ? 7 : y > G.felt.y + G.felt.h - m ? -7 : 0;
    if (vx || vy) { pan(vx, vy); raf = requestAnimationFrame(carry); }
  }
  D.to = target(D.x, D.y - D.up, D.ids);
  if (!canAct() && !D.to.rack) D.to = {};
  paint(true);
  const s = Math.max(30, G.L.s * G.k, D.h.p.felt ? 0 : G.plan.s);
  const lead = D.ids.indexOf(D.h.id);
  D.ids.forEach((x, i) => { const el = els.get(x); if (!el) return; if (el._s !== s) { el._s = s; el.style.setProperty('--s', `${s}px`); } el.style.translate = `${D.x - s / 2 + (i - lead) * Math.min(s, 30)}px ${D.y - D.up - s * RATIO / 2}px`; });
}
function up(e) {
  if (!touch.delete(e.pointerId)) return;
  const D = ui.drag;
  if (!D || D.pid !== e.pointerId) return;
  ui.drag = null;
  if (K.app.pub?.phase !== 'play' || !$('.rtl') || !table()) return;
  if (e.type === 'pointercancel') { paint(); return; }
  if (!D.on) {
    if (Date.now() - (ui.pinched || 0) < 250) return;
    const now = Date.now();
    if (inside(G.felt, D.x, D.y) && !D.h && !ui.sel.length && now - tapped.t < 320 && Math.hypot(D.x - tapped.x, D.y - tapped.y) < 30 && (ui.zoom || G.L.s < 33)) { ui.zoom = ui.zoom ? null : zoomAt(D.x - G.felt.x, D.y - G.felt.y); tapped.t = 0; refresh(); return; }
    tapped = { t: now, x: D.x, y: D.y };
    tap(D.x, D.y);
    return;
  }
  if (!D.ids.length) return;
  const to = target(D.x, D.y - D.up, D.ids);
  const T = table();
  if (to.rack && D.ids.every((x) => homeOf(x) < 0)) {
    const l = rackView().filter((x) => !D.ids.includes(x));
    let best = { d: 1e9, i: l.length };
    const all = rackView();
    all.forEach((x, i) => { const p = G.at.get(x); if (!p) return; const d = Math.hypot(p.x + p.s / 2 - D.x, (p.y + p.s * 0.6 - D.y + D.up) * 1.5); if (d < best.d) best = { d, i: i + (D.x > p.x + p.s / 2 ? 1 : 0) }; });
    const i = all.slice(0, best.i).filter((x) => !D.ids.includes(x)).length;
    l.splice(i, 0, ...D.ids);
    ui.order = l.concat(rackIds().filter((x) => !l.includes(x)));
    sfx.drop();
    ui.sel = [];
    refresh();
    return;
  }
  if (!canAct() || T.tid !== D.tid || !(to.rack || to.fresh || to.set != null) || !put(D.ids, to)) { paint(); }
}
addEventListener('pointerup', up);
addEventListener('pointercancel', up);
document.addEventListener('keydown', (e) => {
  if (K.app.pub?.phase !== 'play' || !K.app.pub.tables || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || !canAct()) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON' && ui.draft) main(); else if (e.key === 'Escape' && ui.sel.length) { ui.sel = []; refresh(); }
});

function seatsHtml(T) {
  const me = K.me();
  const i = Math.max(0, T.seats.indexOf(me));
  const l = T.seats.slice(i).concat(T.seats.slice(0, i));
  const on = T.stage === 'pick' || T.stage === 'show';
  return l.map((x) => { const p = K.P(x); if (!p) return ''; const n = T.rest[x]; return `<span class="seat vt ${x === me ? 'me' : ''} ${on && T.turn === x ? 'on' : ''} ${T.stage === 'pick' && T.turn === x ? 'tk' : ''} ${n <= 3 ? 'low' : ''} ${p.on || p.bot ? '' : 'away'}" data-pid="${esc(x)}">${K.av(p, 'xs')}<b>${esc(K.nm(x))}</b><em>${T.left2 ? (T.how === 'out' ? n : T.left2[x]) : n}</em></span>`; }).join('');
}
function noteOf(pub, T) {
  const me = K.me();
  const L = T.last;
  if (T.stage === 'final' || T.stage === 'done') return ['good', T.how === 'out' ? (L.who === me && !passing() ? t('outMe') : t('outBy', { name: K.rawName(K.P(L.who)) })) : t('stuckD')];
  if (canAct()) {
    if (ui.draft) { const v = verdict(); return v?.sets ? ['good', t('yourTurn')] : ['', t('yourTurn')]; }
    return ['good', !isOpen(T) ? t('openHint', { n: R.needOf(pub.settings) }) : t('playHint')];
  }
  if (T.stage === 'show' && L) {
    if (L.who === me && L.drew) return ['good', t('drew')];
    const name = K.nm(L.who);
    return ['', L.fresh.length ? t('played', { name, n: L.fresh.length }) + (L.moved.length ? t('moved', { n: L.moved.length }) : '') : t(L.drew ? 'drewOne' : 'passed', { name })];
  }
  return ['', t('theirTurn', { name: K.nm(T.turn) })];
}
const REASON = { short: 'e_short', mixed: 'e_mixed', none: 'e_none', locked: 'e_locked', open: 'e_open', bad: 'e_bad' };
function panel(pub, T) {
  const [c, x] = noteOf(pub, T);
  const n = $('.rtl-note');
  n.className = `rtl-note ${c}`;
  setHtml(n, `<span>${esc(x)}</span>${T.stage === 'final' || T.stage === 'done' ? '' : `<em>${esc(T.pool ? t('poolN', { n: T.pool }) : t('poolNone'))}</em>`}`);
  let h = '';
  const mine = T === mineT() && !K.app.screen;
  const live = T.stage === 'pick' || T.stage === 'show';
  if (mine && live && shown()) {
    const sq = (a, icon, key, cls = '', extra = '') => `<button class="lc-btn sq ${cls}" data-action="${a}" ${extra} aria-label="${esc(t(key))}" title="${esc(t(key))}">${icon}</button>`;
    const sorts = sq('sort', '<span class="so"><i>1</i><i>2</i><i>3</i></span>', 'sortRun', `srt ${ui.sort === 'run' && !ui.order.length ? 'on' : ''}`, 'data-s="run"') + sq('sort', '<span class="so"><i>7</i><i>7</i><i>7</i></span>', 'sortGroup', `srt ${ui.sort === 'group' && !ui.order.length ? 'on' : ''}`, 'data-s="group"');
    h = ui.draft ? sq('undo', '<svg class="gi" viewBox="0 0 24 24"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/></svg>', 'undo', '', ui.hist.length ? '' : 'disabled') + sq('reset', ic('x'), 'reset') : sorts;
    if (canAct()) {
      const v = verdict();
      const text = !v ? t(T.pool ? 'draw' : 'pass') : v.sets ? t('play', { n: v.used.length }) : t(REASON[v.err], v.err === 'open' ? { n: R.needOf(pub.settings), q: v.pts } : {});
      h += `<button class="lc-btn go ${v?.sets ? 'primary' : !v ? 'ghost dr' : 'why'}" data-action="main" ${v && !v.sets ? 'aria-disabled="true"' : ''}>${esc(text)}</button>`;
    } else h += `<span class="wt">${esc(T.stage === 'pick' ? t('planHint') : '')}</span>`;
  } else if (pub.tables.length > 1 && !K.app.screen && (!mine || T.stage === 'done')) h = `<button class="lc-btn ghost go" data-action="tables">${ic('eye')}${esc(t('boardN', { n: T.id }))} / ${pub.tables.length}</button>`;
  setHtml($('.rtl-btns'), h);
}
function refresh() {
  const pub = K.app.pub;
  const T = table();
  if (!T || pub.phase !== 'play' || !$('.rtl')) return;
  panel(pub, T);
  $('.rtl-felt').classList.toggle('busy', sets().length > 0);
  paint();
}

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play' || !pub.tables) return;
  build();
  const T = table();
  const me = K.me();
  const tab = `${pub.round}:${pub.cup?.round || 0}:${T.id}`;
  let still = !!re;
  if (ui.tab !== tab) { ui.tab = tab; wipe(); still = true; ui.zoom = null; }
  if (ui.seat !== me) { ui.seat = me; ui.order = []; ui.sel = []; ui.draft = null; ui.hist = []; still = true; }
  if (ui.tid !== T.tid) { ui.tid = T.tid; if (ui.draft) { ui.draft = null; ui.hist = []; ui.sel = []; } if (ui.drag?.h?.p.felt) ui.drag = null; if (T.stage === 'final') ui.zoom = null; }
  const have = new Set([...rackIds(), ...T.sets.flat()]);
  if (ui.draft && ui.sent === T.tid && ui.draft.flat().some((x) => !have.has(x))) return;
  ui.sel = ui.sel.filter((x) => have.has(x));
  if (ui.draft && ui.draft.flat().some((x) => !have.has(x))) { ui.draft = null; ui.hist = []; }
  document.body.classList.toggle('sh-my-turn', canAct());
  const final = pub.cup && pub.tables.length < 2;
  $('#phaseTitle').textContent = canAct() ? t('yourTurn') : final ? t('cu_final') : pub.tables.length > 1 ? t('boardN', { n: T.id }) : t('gameName');
  $('#phaseSub').textContent = T === mineT() ? t('tilesN', { n: T.rest[me] ?? 0 }) : '';
  $('.rtl').className = `rtl s-${T.stage} ${T === mineT() && !K.app.screen ? 'play' : 'look'} ${passing() && !shown() && T === mineT() ? 'hid' : ''}`;
  setHtml($('.rtl-seats'), seatsHtml(T));
  $('.rtl-felt').setAttribute('aria-label', t('table'));
  setHtml($('.rtl-felt'), sets().length ? '' : `<div class="rtl-hint">${mini([id(0, 4), id(0, 5), id(0, 6)])}${mini([id(0, 8), id(1, 8), id(2, 8)])}<p>${esc(t('h1b'))}</p></div>`);
  panel(pub, T);
  if (ui.drag?.on && ui.drag.ids.length) carry(); else paint(still);
}

function events(evs, pub, { fresh: first }) {
  if (pub.phase !== 'play' || !pub.tables) return;
  if (first) { setMood('play'); setHeat(0.15); sfx.deal(); }
  const T = table();
  const mark = `${T.id}:${T.tid}`;
  if (ui.bg === mark) return;
  const was = ui.bg;
  ui.bg = mark;
  if (first || document.hidden || !was.startsWith(`${T.id}:`)) return;
  const me = K.me();
  const L = T.last;
  if (T.stage === 'pick') { if (canAct()) { sfx.turn(); buzz(20); const el = seatOf(me, '.rtl-seats'); if (el) move(el, 'pop'); } return; }
  if (T.stage === 'show' && L) {
    const el = seatOf(L.who, '.rtl-seats');
    if (L.fresh.length) {
      sfx.play(L.fresh.length);
      if (L.moved.length) T0.later(260, () => sfx.shift(L.moved.length));
      if (el) { word(el, `−${L.fresh.length}`, { color: '#ffcf70', size: 28 }); move(el, 'pop'); }
      if (L.moved.length >= 5) setHeat(0.6);
    } else sfx.draw(L.who === me);
    const low = Math.min(...Object.values(T.rest));
    setHeat(low <= 3 ? 0.8 : low <= 6 ? 0.5 : 0.2);
    return;
  }
  if (T.stage === 'final') {
    setHeat(0.9);
    if (T.how === 'out') {
      sfx.last();
      const at = els.get(L.fresh.at(-1));
      if (at) T0.later(120, () => burst(at, { n: 24, colors: ['#ffcf70', '#fff', '#1f9aa0'] }));
      T0.later(1700, () => slam(t('out'), { sub: K.rawName(K.P(L.who)), color: '#ffcf70', ms: 1400 }));
    } else { sfx.stuck(); slam(t('stuck'), { sub: t('stuckD'), color: '#ffcf70', ms: 1800 }); }
  }
}
function results(pub, { fresh: first }) {
  T0.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked().sort((a, b) => r.win.includes(b.id) - r.win.includes(a.id) || b.score - a.score);
  const head = pub.cup ? champText(K, pub.cup) : r.many > 1 ? t('overMany', { n: r.many }) : r.win.length > 1 ? t('overTie') : t('overT', { name: K.rawName(K.P(r.win[0]) || rk[0]) });
  setHtml($('#results'), `<div class="res-side">${K.podium(rk)}<div class="sh-hero"><h2>${esc(head)}</h2></div>${K.againBtns()}</div><div class="scroll">${awards(K, r.awards, (k) => r.num[k])}<div class="lc-card">${K.boardHtml(rk)}</div>${pub.cup ? `${fansHtml(K, r.fans)}<button class="lc-btn ghost wide" data-action="tree">${esc(t('cu_tree'))}</button>` : ''}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!first || document.hidden) return;
  if (K.app.screen || passing() || r.win.includes(K.me())) { sfx.win(); fireworks(4); } else sfx.lose();
}
K.boot();
