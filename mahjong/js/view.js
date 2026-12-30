import { t, getLang } from '../../shared/i18n.js';
import { ui } from '../../shared/paper.js';
import { isDesk } from '../../shared/ff.js';
import { ic } from '../../shared/icons.js';
import { app, $, $$, esc, setHtml, P, rawName, nm, av, hooks, mySeat, physical, isHost, reduced, lowFx } from './state.js';
import { tile, setTiles } from './tiles.js';
import { clearSlam } from '../../shared/juice.js';
import { renderBetween, champLine, fansLine } from './seating.js';
import { counts, waits, sortTiles, RS } from './hand.js';
import { sfx, buzz } from './fx.js';
import { tileName, fanName, rsName } from './strings.js';
import { initHurry } from '../../shared/hurry.js';
import { initHScroll } from '../../shared/hscroll.js';
import { openPeek } from '../../shared/peek.js';
import { playEvents, snapshot, flow, winSlam, countFan, rushFlip, rushTake, rushSwap, rushReveal, rushHu, rushCalled, slam, move, bigWin, setMood, setHeat } from './moves.js';

const WINDS = ['東', '南', '西', '北'];
const windName = (w) => t('wind' + w);

function tleft(dl, at) { return Math.max(0, dl - (performance.now() - at)); }

export function relSeat(T, s) {
  const me = mySeat();
  const base = me >= 0 ? me : 0;
  return (s - base + T.n) % T.n;
}

function sideOf(T, s) {
  const r = relSeat(T, s);
  if (r === 0) return 'me';
  if (T.n === 3) return r === 1 ? 'right' : 'left';
  return ['me', 'right', 'top', 'left'][r];
}

export function visibleCounts(T) {
  const v = new Array(34).fill(0);
  if (!T) return v;
  for (let s = 0; s < T.n; s++) {
    for (const c of T.ponds[s]) v[c]++;
    for (const m of T.melds[s]) {
      if (m.t === 'chow') { v[m.tile]++; v[m.tile + 1]++; v[m.tile + 2]++; } else v[m.tile] += m.t === 'kong' ? 4 : 3;
    }
  }
  return v;
}

function remaining(T, hand, c) {
  const v = visibleCounts(T);
  const mine = hand.filter((x) => x === c).length;
  return Math.max(0, 4 - v[c] - mine);
}

function seatHtml(T, s) {
  const pid = T.seats[s];
  const p = P(pid);
  const side = sideOf(T, s);
  const turn = T.turn === s && T.stage === 'discard';
  const sw = (s - T.dealer + T.n) % T.n;
  const melds = T.melds[s].map((m) => `<span class="ms">${setTiles(m, 'xs')}</span>`).join('');
  const fl = T.flowers[s].length ? `<span class="fl">${T.flowers[s].map((c) => tile(c, 'xs')).join('')}</span>` : '';
  return `<div class="seat vt s-${side} ${turn ? 'turn' : ''} ${p && !p.on && !p.bot ? 'off' : ''}" data-pid="${esc(pid)}" data-seat="${s}">
    <div class="st-head">${av(p, 'sm')}<div class="st-nm"><b>${esc(rawName(p))}</b><small><span class="wd ${s === T.dealer ? 'dealer' : ''}">${WINDS[sw]}</span><span class="pt">${T.pts[s] > 0 ? '+' : ''}${T.pts[s]}</span><span class="hc" title="${esc(t('handCount'))}">${tile(-1, 'xs')}${T.hc[s]}</span>${T.idle?.[s] ? `<span class="afk" title="${esc(t('afkTag'))}">${ic('moon')}</span>` : ''}</small></div></div>
    <div class="hb" aria-hidden="true">${'<i></i>'.repeat(T.hc[s])}</div>
    ${melds || fl ? `<div class="st-sets">${melds}${fl}</div>` : ''}
  </div>`;
}

function pondHtml(T, s) {
  const pond = T.ponds[s];
  const isLast = T.last && T.last.s === s && pond.length && pond[pond.length - 1] === T.last.c;
  return `<div class="pond" data-seat="${s}">${pond.map((c, i) => tile(c, 'pd' + (isLast && i === pond.length - 1 ? ' last' : ''))).join('')}</div>`;
}

const ANG = { top: 0, right: 90, me: 180, left: 270 };
let ptrAt = 0;
function centerHtml(T) {
  const live = T.stage === 'discard' || T.stage === 'claim';
  const from = ptrAt;
  const want = ANG[sideOf(T, T.turn)];
  let d = (want - from) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  ptrAt = from + d;
  const lab = (s) => {
    const sw = (s - T.dealer + T.n) % T.n;
    return `<span class="cw cw-${sideOf(T, s)} ${T.turn === s && live ? 'on' : ''}">${WINDS[sw]}</span>`;
  };
  let mid;
  if (T.stage === 'claim' && T.claimOn) mid = tile(T.claimOn.c, 'cc-claim');
  else if (T.result?.kind === 'draw') mid = `<b class="cc-big sm">${esc(t('drawShort'))}</b>`;
  else mid = `<b class="cc-big">${WINDS[T.wind % 4]}</b>`;
  return `<div class="dial ${live ? 'live' : ''}" title="${esc(t('roundLine', { w: windName(T.wind % 4), n: T.handNo }))}"><i class="dl-ptr" data-from="${from}" style="rotate:${ptrAt}deg"></i>${Array.from({ length: T.n }, (_, s) => lab(s)).join('')}<div class="dl-in">${mid}<span class="dl-n ${T.left <= 10 ? 'low' : ''}" title="${esc(t('tilesLeft', { n: T.left }))}">${tile(-1, 'xs')}${T.left}</span></div></div>`;
}

function boardHtml(T) {
  const seat = { top: '', left: '', right: '' };
  const pond = { top: '', left: '', right: '', me: '' };
  for (let s = 0; s < T.n; s++) {
    const side = sideOf(T, s);
    const mine = side === 'me' && mySeat() >= 0;
    if (!mine && side !== 'me') seat[side] = seatHtml(T, s);
    else if (!mine) seat.me = seatHtml(T, s);
    pond[side] = pondHtml(T, s);
  }
  if (physical()) {
    const last = T.last ? `<div class="phys-last">${tile(T.last.c, 'lg')}<small>${esc(t('lastBy', { name: nm(T.seats[T.last.s]) }))}</small></div>` : '';
    return `<div class="phys-in" data-shake><div class="phys-seats">${T.seats.map((pid, s) => (pid === app.me.key ? '' : seatHtml(T, s))).join('')}</div><div class="phys-mid">${centerHtml(T)}${last}</div>${T.last ? '' : `<p class="phys-note">${esc(t('physNote'))}</p>`}</div>`;
  }
  return `<div class="tbl toy-table n${T.n}" data-shake>
    <div class="srow">${seat.left}${seat.top}${seat.right}</div>
    <div class="pt">${pond.top}</div>
    <div class="pl">${pond.left}</div>
    <div class="mid">${centerHtml(T)}</div>
    <div class="pr">${pond.right}</div>
    <div class="pm">${pond.me}${seat.me || ''}</div>
  </div>`;
}

const vp = { w: innerWidth, h: innerHeight };
addEventListener('resize', () => { vp.w = innerWidth; vp.h = innerHeight; });
const landPhone = () => vp.w > vp.h && vp.h <= 540;
const bigScreen = () => vp.w >= 1500 && vp.h >= 900;
const hugeScreen = () => vp.w >= 2200 && vp.h >= 1250;
const portraitPhone = () => vp.w < vp.h && vp.w <= 760;

function sizeBoard() {
  const b = $('#board');
  const T = app.tbl;
  const tb = b?.querySelector('.tbl');
  if (!tb || !T) return;
  let longest = 0;
  for (let s = 0; s < T.n; s++) longest = Math.max(longest, T.ponds[s].length);
  const lp = landPhone();
  const up = portraitPhone();
  const need = longest <= 8 ? 8 : longest <= 12 ? 12 : longest <= 18 ? 18 : longest;
  const bh = b.clientHeight;
  const phone = lp || up;
  const seatH = () => {
    const mineH = b.querySelector('.pm .seat')?.offsetHeight || 0;
    return [up ? Math.max(0, ...[...b.querySelectorAll('.srow .seat')].map((e) => e.offsetHeight)) : b.querySelector('.s-top')?.offsetHeight || 0, mineH];
  };
  const shown = T.melds.map((m, i) => m.length * 4 + T.flowers[i].length).join();
  const key = `${vp.w}x${vp.h}:${app.display}:${need}:${bh}:${shown}:${phone ? '' : seatH()}:${T.n}`;
  if (b._k === key) return;
  b._k = key;
  const cs = getComputedStyle(tb);
  const gap = parseFloat(cs.rowGap) || 4;
  const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) * 2;
  const inner = tb.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const sideW = up ? 0 : [...b.querySelectorAll('.s-left, .s-right')].reduce((a, e) => Math.max(a, e.offsetWidth), 0) + parseFloat(cs.columnGap);
  const w = inner - sideW * 2;
  const cap = app.display ? 74 : hugeScreen() ? 64 : bigScreen() ? 50 : up ? 34 : lp ? 30 : 50;
  let pw = cap;
  let cols = 4;
  let mcols = 8;
  let dial = 100;
  const plan = (low, avail) => {
    for (pw = cap; pw >= low; pw--) {
      const row = pw * 1.54 + 2;
      const small = phone && pw < 20;
      dial = Math.max(lp ? (pw < 15 ? 52 : 62) : up ? (pw < 15 ? 60 : small ? 78 : 104) : 116, Math.min(hugeScreen() ? 250 : bigScreen() ? 210 : up ? 112 : 170, row * (lp ? 2 : 3)));
      mcols = Math.max(6, Math.min(lp ? 26 : small ? 20 : 9, Math.floor(w / (pw + 2))));
      const fit = Math.floor(((w - dial) / 2 - gap * 2) / (pw + 2));
      cols = Math.max(3, Math.min(small ? 10 : lp ? 7 : 6, fit));
      if (fit < 3) continue;
      const mid = Math.max(dial, Math.ceil(need / cols) * row);
      if (mid + (T.n === 3 ? 1 : 2) * Math.ceil(need / mcols) * row <= avail) return true;
    }
    pw = low;
    return false;
  };
  if (phone || (vp.w >= 900 && vp.h <= 800 && !app.display)) {
    const room = bh - pad;
    for (const [sw, low] of phone ? [[19, 15], [16, 15], [13, 14], [11, 13], [10, 9]] : [[22, 20], [19, 18], [16, 14]]) {
      b.style.setProperty('--sw', `${sw}px`);
      const [seats, mine] = seatH();
      const sides = up ? 0 : Math.max(0, ...[...b.querySelectorAll('.s-left, .s-right')].map((e) => [...e.children].reduce((a, c) => a + c.offsetHeight + 4, -4)));
      const head = b.querySelector('.s-top');
      const topW = lp && head ? [...head.children].reduce((a, c) => a + c.scrollWidth + 10, 0) : 0;
      if (plan(low, room - seats - mine - gap * 4) && sides <= room && topW <= w) break;
    }
  } else {
    const [seats, mine] = seatH();
    plan(20, bh - pad - seats - mine - gap * 4);
  }
  b.style.setProperty('--pw', `${pw}px`);
  b.style.setProperty('--pcols', cols);
  b.style.setProperty('--mcols', mcols);
  b.style.setProperty('--dial', `${Math.round(dial)}px`);
}

function sizeRack(count, gaps, drawn) {
  const r = $('#rack');
  if (!r._hs) r._hs = initHScroll(r);
  const up = portraitPhone();
  const lp = landPhone();
  const two = up && count > 8;
  const cols = two ? Math.ceil(count / 2) : count;
  const spare = two ? 0 : gaps * 5 + (drawn ? 14 : 0);
  let tw;
  if (up || lp) {
    const dock = $('#dock');
    const cs = getComputedStyle(dock);
    const W = dock.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const mm = $('#myMelds .mm');
    const nM = mm ? mm.querySelectorAll('.mt').length : 0;
    const mGap = mm ? mm.children.length * 7 : 0;
    const tag = $('#myMelds .me-tag')?.offsetWidth || 0;
    const H = $('#table').clientHeight || vp.h;
    const max = up ? Math.min(54, Math.floor(H * (two ? 0.076 : 0.1))) : Math.min(46, Math.floor(H / 7.6));
    const per = (w) => Math.floor((w - spare) / Math.max(1, cols)) - 1;
    let mw = 30;
    let stack = false;
    if (lp) {
      mw = 20;
      const room = W - 138 - count * (Math.min(37, max) + 1) - spare;
      const one = nM ? Math.floor((room - tag - mGap) / nM) - 1 : 20;
      stack = one < 12 || room < Math.max(tag, 150);
      if (nM) mw = Math.max(12, Math.min(20, stack ? Math.floor((W - tag - 200 - mGap) / nM) - 1 : one));
      tw = Math.min(max, per(stack ? W - 16 : W - 138 - Math.max(tag + nM * (mw + 1) + mGap, 150)));
    } else {
      tw = Math.min(max, per(W - (two ? 28 : 18)));
      if (nM) mw = Math.max(12, Math.min(30, Math.floor(H * 0.045), Math.floor((W - mGap) / nM) - 1));
    }
    tw = Math.max(28, tw);
    dock.classList.toggle('stack', stack);
    dock.style.setProperty('--mm', `${mw}px`);
  } else {
    $('#dock').classList.remove('stack');
    const key = `${vp.w}x${vp.h}:${$('#myMelds')?.offsetWidth}`;
    if (r._k !== key) { r._k = key; r._w = r.offsetWidth - 28; }
    const max = hugeScreen() ? 104 : bigScreen() ? 84 : vp.w > 900 ? 68 : 54;
    tw = Math.max(34, Math.min(max, Math.floor((r._w - spare) / Math.max(1, cols)) - 2));
  }
  r.style.setProperty('--tw', `${tw}px`);
  r.style.setProperty('--rcols', cols);
  r.classList.toggle('two', two);
  return two;
}

export function myHandState() {
  if (app.pub?.mode === 'rush') {
    const r = app.priv.rush;
    if (!r) return { hand: [], drawn: null };
    return { hand: r.hand, drawn: r.took, rush: true, due: r.due };
  }
  const pv = app.priv;
  return { hand: pv.hand || [], drawn: pv.drawn ?? null };
}

function hintInfo() {
  const T = app.tbl;
  const pv = app.priv;
  if (!T || !pv.hand || !app.prefs.hint || app.pub.mode === 'rush' || (T.stage !== 'discard' && T.stage !== 'claim')) return null;
  const melds = T.melds[pv.seat]?.length || 0;
  const h = pv.hand;
  const key = `${T.rs}|${melds}|${h.join(',')}`;
  if (hintMemo.key !== key) hintMemo = { key, v: hintFor(h, T.rs, melds) };
  return hintMemo.v;
}

let hintMemo = { key: '', v: null };
function hintFor(h, rs, melds) {
  if (h.length % 3 === 1) {
    const w = waits(counts(h), rs, melds);
    return w.length ? { now: w } : null;
  }
  if (h.length % 3 === 2) {
    const by = new Map();
    for (const c of new Set(h)) {
      const rest = h.slice();
      rest.splice(rest.indexOf(c), 1);
      const w = waits(counts(rest), rs, melds);
      if (w.length) by.set(c, w);
    }
    return by.size ? { by } : null;
  }
  return null;
}

function rushHint() {
  if (!app.prefs.hint) return null;
  const r = app.priv.rush;
  if (!r || app.pub.rush?.stage !== 'beat') return null;
  const h = r.took != null ? [...r.hand, r.took] : r.hand;
  const key = `rush|${r.melds.length}|${h.join(',')}`;
  if (hintMemo.key !== key) hintMemo = { key, v: hintFor(h, 'hk', r.melds.length) };
  return hintMemo.v;
}

function renderRack() {
  const { hand, drawn, rush } = myHandState();
  const rack = $('#rack');
  if (!hand.length && drawn == null) { setHtml(rack, ''); rack.hidden = true; return; }
  rack.hidden = false;
  const list = hand.slice();
  if (drawn != null && !rush) list.splice(list.lastIndexOf(drawn), 1);
  const sorted = sortTiles(list);
  const hint = rush ? rushHint() : hintInfo();
  const L = app.lift;
  let liftedAt = -1;
  if (L) liftedAt = L.d ? -2 : sorted.indexOf(L.c);
  if (L && liftedAt === -1) app.lift = null;
  if (L && L.d && drawn == null) app.lift = null;
  const can = canDiscard();
  const tcls = (c, lifted) => `rt${lifted ? ' up' : ''}${hint?.by?.has(c) ? ' ting' : ''}${can ? ' can' : ''}`;
  const suitOf = (c) => (c < 27 ? Math.floor(c / 9) : 3);
  const gaps = new Set(sorted.map(suitOf)).size - 1;
  const two = sizeRack(sorted.length + (drawn != null ? 1 : 0), gaps, drawn != null);
  let groups = '';
  sorted.forEach((c, i) => {
    if (!two && i && suitOf(c) !== suitOf(sorted[i - 1])) groups += '<span class="gap"></span>';
    groups += tile(c, tcls(c, liftedAt === i), `data-i="${i}" data-c="${c}"`);
  });
  const dt = drawn != null ? tile(drawn, tcls(drawn, liftedAt === -2) + ' new', `data-i="d" data-c="${drawn}"`) : '';
  setHtml(rack, two ? `<div class="rk">${groups}${dt}</div>` : `<div class="rk">${groups}</div>${dt ? `<span class="drawn-wrap">${dt}</span>` : ''}`);
  if (rack._hs) {
    rack._hs.update();
    const up = rack.querySelector('.rt.up');
    if (up) rack._hs.reveal(up);
  }
}

function canDiscard() {
  if (app.pub?.mode === 'rush') return !!app.priv.rush && (app.priv.rush.took != null || app.priv.rush.due);
  const T = app.tbl;
  return !!T && T.stage === 'discard' && T.turn === mySeat() && app.priv.hand?.length % 3 === 2;
}

function liftedCode() {
  const { hand, drawn } = myHandState();
  if (!app.lift) return null;
  if (app.lift.d) return drawn;
  return hand.includes(app.lift.c) ? app.lift.c : null;
}

function renderHelper() {
  const el = $('#helper');
  if (app.display) { setHtml(el, ''); return; }
  const rush = app.pub?.mode === 'rush';
  const hint = rush ? rushHint() : hintInfo();
  const { hand } = myHandState();
  const T = app.tbl;
  const lc = liftedCode();
  let ting = '';
  const waitsChips = (w) => w.map((c) => { const n = rush ? '' : remaining(T, hand, c); return `<span class="wt">${tile(c, 'xs')}${rush ? '' : `<b class="${n ? '' : 'zero'}">×${n}</b>`}</span>`; }).join('');
  if (hint?.now) ting = `<span class="ting-l">${esc(t('tingNow'))}</span>${waitsChips(hint.now)}`;
  else if (hint?.by && lc != null && hint.by.has(lc)) ting = `<span class="ting-l">${esc(t('tingIf', { t: tileName(lc) }))}</span>${waitsChips(hint.by.get(lc))}`;
  else if (hint?.by) ting = `<span class="ting-l soft dots">${esc(t('tingDots'))}</span>`;
  const toggles = rush ? `<button class="atg ${app.prefs.win ? 'on' : ''}" data-pref="win">${esc(t('autoWin'))}</button>`
    : `<button class="atg ${app.prefs.win ? 'on' : ''}" data-pref="win">${esc(t('autoWin'))}</button><button class="atg ${app.prefs.pass ? 'on' : ''}" data-pref="pass">${esc(t('autoPass'))}</button>`;
  const show = T || rush;
  setHtml(el, show && app.priv && (app.priv.hand || app.priv.rush) ? `<div class="ting">${ting}</div><div class="tgs">${toggles}</div>` : '');
}

function renderMyMelds() {
  const el = $('#myMelds');
  const T = app.tbl;
  const s = mySeat();
  if (app.pub.mode === 'rush') { const m = app.priv.rush?.melds || []; setHtml(el, m.length ? `<span class="mm">${m.map((x) => `<span class="ms">${x.map((c) => tile(c, 'sm')).join('')}</span>`).join('')}</span>` : ''); return; }
  if (!T || s < 0) { setHtml(el, ''); return; }
  const melds = T.melds[s].map((m) => `<span class="ms">${setTiles(m, 'sm')}</span>`).join('');
  const fl = T.flowers[s].map((c) => tile(c, 'sm')).join('');
  const sw = (s - T.dealer + T.n) % T.n;
  setHtml(el, `<span class="me-tag vt" data-pid="${esc(app.me.key)}"><span class="wd ${s === T.dealer ? 'dealer' : ''}">${WINDS[sw]}</span>${s === T.dealer ? `<span class="dl">${esc(t('dealerTag'))}</span>` : ''}<b class="pt">${T.pts[s] > 0 ? '+' : ''}${T.pts[s]}</b></span>${melds || fl ? `<span class="mm">${melds}${fl ? `<span class="fl">${fl}</span>` : ''}</span>` : ''}`);
}

function previewFor(o, c) {
  if (o.a === 'win') return tile(c, 'xs');
  if (o.a === 'kong') return [c, c, c, c].map((x) => tile(x, 'xs')).join('');
  if (o.a === 'pung') return [c, c, c].map((x) => tile(x, 'xs')).join('');
  if (o.a === 'chow') return [o.st, o.st + 1, o.st + 2].map((x) => tile(x, 'xs' + (x === c ? ' got' : ''))).join('');
  return '';
}

function riverBar(bar) {
  const c = app.river;
  const list = app.pub.rush?.stage === 'beat' && c != null ? (app.priv.rush?.calls || []).filter((o) => o.c === c) : [];
  if (!list.length) { app.river = null; bar.hidden = true; setHtml(bar, ''); return; }
  const btns = list.map((o) => { const rest = o.tiles.slice(); rest.splice(rest.indexOf(c), 1); const pung = o.tiles[0] === o.tiles[1]; return `<button class="cb ${pung ? 'pung' : 'chow'}" data-call="${c}:${o.tiles[0]}"><b>${esc(t(pung ? 'cl_pung' : 'cl_chow'))}</b><span class="pv">${tile(c, 'xs')}${rest.map((x) => tile(x, 'xs')).join('')}</span></button>`; }).join('');
  bar.hidden = false;
  setHtml(bar, `<div class="cb-head">${tile(c, 'sm')}<span>${esc(t('riverQ'))}</span></div><div class="cb-row">${btns}<button class="cb pass" data-river="${c}"><b>${esc(t('cbBack'))}</b></button></div>`);
}
export function pickRiver(c) { app.river = app.river === c ? null : c; ui('tap'); renderClaims(); }

function riverHtml(R, r) {
  if (!R.river.length) return `<div class="rr-river empty"><small>${esc(t(R.beat > 1 ? 'riverNone' : 'riverHint'))}</small></div>`;
  const can = new Set((r?.calls || []).map((o) => o.c));
  const list = R.river.slice().sort((a, b) => can.has(b[0]) - can.has(a[0]) || a[0] - b[0]);
  let room = landPhone() ? Math.floor((vp.w - 190) / 27) : portraitPhone() ? Math.floor((vp.w - 50) / 27) : 30;
  let left = 0;
  const html = list.map(([c, n]) => {
    const x = n > 1 ? `<em>${n}</em>` : '';
    room -= can.has(c) ? 1.65 : 1;
    if (room < 0 && !can.has(c)) { left++; return ''; }
    return can.has(c) ? `<button class="rt-c" data-river="${c}">${tile(c, 'sm')}${x}</button>` : `<span class="rt-o">${tile(c, 'xs')}${x}</span>`;
  }).join('');
  return `<div class="rr-river">${html}${left ? `<b>+${left}</b>` : ''}</div>`;
}

function renderClaims() {
  const bar = $('#claimBar');
  const T = app.tbl;
  const pv = app.priv;
  if (app.pub.mode === 'rush' && !app.display) { riverBar(bar); return; }
  if (!T || app.pub.mode === 'rush' || app.display) { bar.hidden = true; setHtml(bar, ''); return; }
  const unit = RS[T.rs].unit === 'tai' ? 'taiN' : 'fanN';
  if (pv.opts && T.stage === 'claim' && T.claimOn) {
    const c = T.claimOn.c;
    const key = `c:${T.handNo}:${T.log.length ? T.log[T.log.length - 1].n : 0}`;
    const chows = pv.opts.filter((o) => o.a === 'chow');
    let btns = '';
    if (app.chowPick && chows.length > 1) {
      btns = chows.map((o) => `<button class="cb chow" data-cl="chow" data-st="${o.st}"><b>${esc(t('cl_chow'))}</b><span class="pv">${previewFor(o, c)}</span></button>`).join('') + `<button class="cb pass" data-cl="back"><b>${esc(t('cbBack'))}</b></button>`;
    } else {
      for (const o of pv.opts) {
        if (o.a === 'chow') continue;
        btns += `<button class="cb ${o.a}" data-cl="${o.a}"><b>${esc(t('cl_' + o.a))}</b>${o.a === 'win' ? `<small>${esc(t(unit, { n: o.fan }))}</small>` : ''}<span class="pv">${previewFor(o, c)}</span></button>`;
      }
      if (chows.length === 1) btns += `<button class="cb chow" data-cl="chow" data-st="${chows[0].st}"><b>${esc(t('cl_chow'))}</b><span class="pv">${previewFor(chows[0], c)}</span></button>`;
      else if (chows.length > 1) btns += `<button class="cb chow" data-cl="chowpick"><b>${esc(t('cl_chow'))}</b><small>${esc(t('chowN', { n: chows.length }))}</small></button>`;
      btns += `<button class="cb pass" data-cl="pass"><b>${esc(t('cl_pass'))}</b></button>`;
    }
    bar.hidden = false;
    const html = `<div class="cb-head">${tile(c, 'sm')}<span>${esc(t('claimQ', { name: nm(T.seats[T.claimOn.from]) }))}</span></div><div class="cb-row">${btns}</div><i class="cb-time"></i>`;
    if (setHtml(bar, html) || app.claimKey !== key) {
      const left = tleft(pv.cdl, app.precvAt);
      const bar2 = bar.querySelector('.cb-time');
      if (bar2 && !lowFx()) { bar2.style.transition = 'none'; bar2.style.transform = `scaleX(${Math.min(1, left / pv.cdur)})`; void bar2.offsetWidth; bar2.style.transition = `transform ${left}ms linear`; bar2.style.transform = 'scaleX(0)'; }
      if (app.claimKey !== key) { app.claimKey = key; buzz(pv.opts.some((o) => o.a === 'win') ? [60, 40, 60] : 30); ui('pop'); }
    }
    return;
  }
  app.chowPick = false;
  if (pv.self && T.stage === 'discard' && T.turn === mySeat() && (pv.self.win != null || pv.self.kongs.length)) {
    let btns = '';
    if (pv.self.win != null) btns += `<button class="cb win" data-cl="win"><b>${esc(t('cl_zimo'))}</b><small>${esc(t(unit, { n: pv.self.win }))}</small><span class="pv">${tile(pv.drawn, 'xs')}</span></button>`;
    for (const k of pv.self.kongs) btns += `<button class="cb kong" data-cl="kong" data-c="${k}"><b>${esc(t('cl_kong'))}</b><span class="pv">${[k, k, k, k].map((x) => tile(x, 'xs')).join('')}</span></button>`;
    bar.hidden = false;
    setHtml(bar, `<div class="cb-head"><span>${esc(t(pv.self.win != null ? 'selfWinQ' : 'selfKongQ'))}</span></div><div class="cb-row">${btns}</div>`);
    return;
  }
  bar.hidden = true;
  setHtml(bar, '');
}

function nowText() {
  const pub = app.pub;
  const T = app.tbl;
  if (app.display) return [t('tvWatching', { n: (T?.id ?? 0) + 1 }), false];
  if (pub.phase === 'over') return [t('finalLine'), false];
  if (pub.stage === 'bracket') return ['', false];
  if (pub.mode === 'rush') {
    const R = pub.rush;
    const r = app.priv.rush;
    if (!R) return ['', false];
    if (R.stage === 'beat') {
      if (!r) return [t('watching'), false];
      if (r.acted === 'win') return [t('rushOut'), false];
      if (r.canWin) return [t('rushCanWin'), true];
      if (r.took != null || r.due) return [t('rushPickOut'), true];
      if (r.acted) return [t('rushWaitBeat'), false];
      return [t('rushDecide'), true];
    }
    if (R.stage === 'reveal') return [R.last?.winners.length ? (R.last.winners[0].pid === app.me.key ? t('youWin') : t('rushRevealWin', { name: nm(R.last.winners[0].pid) })) : t('rushRevealNone'), false];
    return [t('rushNext'), false];
  }
  if (!T) return [t('watching'), false];
  const s = mySeat();
  if (T.stage === 'done') return [t('tableDone'), false];
  if (T.stage === 'over') return [T.result?.kind === 'win' ? (T.seats[T.result.s] === app.me.key ? t('youWin') : t('nowWin', { name: nm(T.seats[T.result.s]) })) : t('nowDraw'), false];
  if (s < 0) return [t('watchingTable', { n: T.id + 1 }), false];
  if (app.priv.opts) return [t('nowClaim'), true];
  if (T.stage === 'discard' && T.turn === s) return [app.priv.self?.win != null ? t('nowSelfWin') : T.idle?.[s] ? t('nowAfk') : t('nowDiscard'), true];
  if (T.stage === 'claim') return [t('nowClaimWait'), false];
  return [t('nowWait', { name: nm(T.seats[T.turn]) }), false];
}

export function timerTick() {
  const el = $('#timer');
  if (!el || !app.pub || app.pub.phase !== 'play') { if (el) el.hidden = true; return; }
  let rem = 0;
  let dur = 0;
  if (app.pub.mode === 'rush') {
    const R = app.pub.rush;
    if (R && R.stage === 'beat') { rem = tleft(R.dl, app.recvAt); dur = R.dur; }
  } else if (app.tbl && app.tbl.stage === 'discard') { rem = tleft(app.tbl.dl, app.trecvAt); dur = app.tbl.dur; }
  if (!dur) { el.hidden = true; return; }
  el.hidden = false;
  const s = Math.ceil(rem / 1000);
  if (s !== el._s) { el._s = s; if (s <= 5 && s > 0 && document.body.classList.contains('sh-my-turn')) { sfx.tick(); move(el, 'pop', { ms: 240 }); } }
  el.querySelector('b').textContent = s;
  el.querySelector('i').style.transform = `scaleX(${Math.min(1, rem / dur).toFixed(3)})`;
  el.classList.toggle('warn', rem < 4000);
  const beat = $('#rush .beat i');
  if (beat && app.pub.mode === 'rush') beat.style.transform = `scaleX(${Math.min(1, rem / Math.max(1, dur)).toFixed(3)})`;
  const ws = $('#winBox .wc-next b');
  if (ws && app.tbl && app.tbl.stage === 'over') ws.textContent = Math.ceil(tleft(app.tbl.dl, app.trecvAt) / 1000);
}

function topBar() {
  const pub = app.pub;
  const T = app.tbl;
  let title = '';
  let sub = '';
  if (pub.mode === 'rush') {
    const R = pub.rush;
    title = t('rushTitle', { r: R?.round || 1, n: R?.rounds || 1 });
    sub = R && R.stage === 'beat' && R.goal > 1 && portraitPhone() ? t('rushGoalN', { w: R.winners.length, g: R.goal }) : R && R.stage === 'beat' ? t('rushSub', { b: R.beat, m: R.maxBeats }) + (R.goal > 1 ? ' · ' + t('rushGoalN', { w: R.winners.length, g: R.goal }) : '') : t('modeRush');
  } else if (pub.stage === 'bracket') {
    title = t('fm_cup');
    sub = pub.cup.next.length === 1 ? t('cu_final') : t('cu_round', { n: pub.cup.round });
  } else if (T) {
    title = t('roundLine', { w: windName(T.wind % 4), n: T.handNo });
    const lim = T.minFan ? t(RS[T.rs].unit === 'tai' ? 'minTai' : 'minFan', { n: T.minFan }) : '';
    sub = [pub.cup ? t(pub.tables.length === 1 ? 'cu_final' : 'cu_round', { n: pub.cup.round }) : '', pub.tables.length > 1 ? t('tableN', { n: T.id + 1 }) : '', rsName(T.rs), lim, pub.endsIn ? t('endsIn', { m: Math.ceil(pub.endsIn / 60000) }) : ''].filter(Boolean).join(' · ');
  }
  setHtml($('#phaseTitle'), esc(pub.phase === 'over' ? t('gameOver') : title));
  setHtml($('#phaseSub'), esc(sub));
  const [line, hot] = nowText();
  const mine = pub.phase === 'play' && hot;
  document.body.classList.toggle('sh-my-turn', mine && !app.display);
  const now = $('#nowLine');
  now.className = 'sh-now' + (hot ? ' hot' : ' idle');
  now.hidden = pub.phase === 'over' || pub.stage === 'bracket';
  const throwNow = hot && pub.mode !== 'rush' && line === t('nowDiscard');
  setHtml(now, throwNow && !isDesk() ? `<b>${esc(app.tbl.handNo === 1 && app.tbl.ponds[mySeat()].length < 2 && !landPhone() ? line : t('stripMine'))}</b>` : throwNow ? `<b>${esc(t('stripMine'))}</b> <span>${esc(line)}</span>` : esc(line));
}

function rushHtml() {
  const R = app.pub.rush;
  if (!R) return '';
  const r = app.priv.rush;
  const pub = app.pub;
  const people = pub.players.filter((p) => R.pts[p.id] != null);
  const rank = people.slice().sort((a, b) => (R.pts[b.id] || 0) - (R.pts[a.id] || 0));
  const did = { take: ic('hand'), swap: ic('swap'), pass: ic('skip'), win: ic('trophy') };
  const dots = Array.from({ length: R.maxBeats }, (_, i) => `<i class="${i < R.beat ? 'on' : ''}"></i>`).join('');
  let mid = '';
  const strip = landPhone() || portraitPhone() ? 10 : 14;
  const rows = portraitPhone() && vp.h < 620 ? 1 : landPhone() || (portraitPhone() && vp.h < 700) ? 3 : innerWidth > 900 ? 12 : 5;
  if (R.stage === 'beat') {
    const acts = r ? `<div class="rr-acts">
        <button class="lc-btn big rr-take" data-rr="take" ${r.acted || r.took != null ? 'disabled' : ''}>${ic('hand')} ${esc(t('rrTake'))}</button>
        <button class="lc-btn big ghost rr-pass" data-rr="pass" ${r.acted && r.acted !== 'take' ? 'disabled' : ''}>${ic('skip')} ${esc(t('rrPass'))}</button>
        <button class="lc-btn big rr-win ${r.canWin ? 'hot' : ''}" data-rr="win" ${r.canWin ? '' : 'disabled'}>${r.canWin && r.winTile !== R.flip ? tile(r.winTile, 'xs') : ''}${esc(t('cl_win'))}</button>
      </div>` : '';
    mid = `<div class="rr-flip"><div class="flip-card" data-rr="take">${tile(R.flip, 'xl')}</div><div class="beat"><i></i></div><small>${esc(t('rrFlipNo', { b: R.beat, m: R.maxBeats }))}</small></div>${riverHtml(R, r)}${acts}`;
    if (R.winners.length) mid += `<div class="rr-wins">${R.winners.slice(landPhone() || portraitPhone() ? -3 : -5).map((w) => `<span class="rw">${av(P(w.pid), 'xs')}<b>${esc(nm(w.pid))}</b> +${w.pts}</span>`).join('')}</div>`;
  } else if (R.stage === 'reveal' && R.last) {
    const L = R.last;
    const cap = landPhone() ? 2 : portraitPhone() ? (vp.h < 620 ? 3 : 5) : 12;
    mid = L.winners.length ? `<div class="rr-reveal">${L.winners.slice(0, 1).map((w) => `<div class="rv lc-card"><div class="rv-h">${av(P(w.pid), 'sm')}<b>${esc(nm(w.pid))}</b><span class="rank">${ic(w.rank === 0 ? 'crown' : 'star', 'fill')}</span><b class="pts">+${w.pts}</b></div><div class="rv-hand">${(w.melds || []).map((m) => `<span class="ms">${m.map((c) => tile(c, 'sm')).join('')}</span>`).join('')}<span class="ms">${w.hand.map((c) => tile(c, 'sm' + (c === w.tile ? ' got' : ''))).join('')}</span></div><div class="rv-items">${w.items.map(([k, v]) => `<span class="fi">${esc(fanName(k))} +${v}</span>`).join('')}${w.from?.length ? `<span class="fi off">${esc(t('rushFed', { names: w.from.map((id) => nm(id)).slice(0, 3).join(getLang() === 'zh' ? '、' : ', ') }))}</span>` : ''}</div></div>`).join('')}${L.winners.length > 1 ? `<div class="rr-wins">${L.winners.slice(1, cap + 1).map((w) => `<span class="rw">${av(P(w.pid), 'xs')}<b>${esc(nm(w.pid))}</b> +${w.pts}</span>`).join('')}${L.winners.length > cap + 1 ? `<span class="rw more">+${L.winners.length - cap - 1}</span>` : ''}</div>` : ''}</div>`
      : `<div class="rr-reveal none lc-card"><h3>${esc(t('rushNoWin'))}</h3><p>${esc(L.ready.length ? t('rushReady', { names: L.ready.map((id) => nm(id)).join(getLang() === 'zh' ? '、' : ', ') }) : t('rushNobodyReady'))}</p></div>`;
  } else {
    mid = `<div class="rr-flip"><div class="flip-card wait">${tile(-1, 'xl')}</div><small>${esc(R.round ? t('rushNext') : t('rushFirst'))}</small></div>`;
  }
  return `<div class="rr-head ${R.stage}"><span class="lc-chip on">${esc(t('rushTitle', { r: R.round || 1, n: R.rounds }))}</span><div class="rr-dots">${dots}</div></div>
    ${mid}
    ${R.stage === 'beat' ? `<div class="rr-strip">${rank.slice(0, strip).map((p) => `<span class="rs vt ${R.acted[p.id] ? 'did' : ''}" data-pid="${esc(p.id)}" title="${esc(rawName(p))}">${av(p, 'xs')}<i>${did[R.acted[p.id]] || ''}</i>${R.open[p.id] ? `<em>${R.open[p.id]}</em>` : ''}</span>`).join('')}${rank.length > strip ? `<b>+${rank.length - strip}</b>` : ''}</div>` : `<div class="rr-board lc-card"><h3>${esc(t('leaderboard'))}</h3><div class="rr-list">${rank.map((p, i) => [p, i]).filter(([p, i]) => i < rows || p.id === app.me.key).map(([p, i]) => `<div class="rl vt ${p.id === app.me.key ? 'me' : ''}" data-pid="${esc(p.id)}"><span class="rk">${i + 1}</span>${av(p, 'xs')}<b>${esc(rawName(p))}</b><span class="st">${R.stage === 'beat' ? did[R.acted[p.id]] || ic('hourglass') : ''}</span><span class="pts">${R.pts[p.id] || 0}</span></div>`).join('')}</div>${rank.length > rows + 1 && rows > 1 ? `<button class="sh-link more" data-action="board">${esc(t('seeAll', { n: rank.length }))}</button>` : ''}</div>`}`;
}

function takeEvents(T, fresh) {
  const evs = fresh ? T.log.filter((e) => e.k === 'hand' && e.n === T.log[T.log.length - 1].n && !T.last) : T.log.filter((e) => e.n > app.lastLn);
  if (T.log.length) app.lastLn = Math.max(app.lastLn, T.log[T.log.length - 1].n);
  return evs;
}

function turnSplash() {
  slam(t('turnYou'), { sub: t('nowDiscard'), art: av(P(app.me.key), 'big'), color: '#e6bd74', ms: 900 });
}

function turnCue() {
  const T = app.tbl;
  const pub = app.pub;
  if (app.display) return;
  let key = '';
  if (pub.mode === 'rush') {
    const R = pub.rush;
    key = R && R.stage === 'beat' && app.priv.rush ? `r${R.round}:${R.beat}` : '';
    if (key && key !== app.turnKey && physical()) buzz(60);
  } else {
    const mine = !!T && T.stage === 'discard' && T.turn === mySeat();
    if (mine && !app.wasMine) {
      sfx.turn();
      if (physical()) { turnSplash(); buzz([140, 70, 140, 70, 220]); } else buzz([40, 30, 40]);
    }
    app.wasMine = mine;
  }
  app.turnKey = key;
}

function winOverlay() {
  const T = app.tbl;
  const box = $('#winBox');
  if (!T || !T.result || T.stage !== 'over') { if (!box.hidden && !(T && T.stage === 'over')) { box.hidden = true; setHtml(box, ''); } return; }
  const key = `${T.id}:${T.handNo}`;
  if (app.winShown === key) return;
  app.winShown = key;
  const r = T.result;
  const unit = r.unit === 'tai' ? 'taiN' : 'fanN';
  const pays = T.seats.map((pid, s) => `<div class="py ${r.deltas[s] > 0 ? 'up' : r.deltas[s] < 0 ? 'down' : ''}" data-s="${s}">${av(P(pid), 'xs')}<b>${esc(nm(pid))}</b><span>${r.deltas[s] > 0 ? '+' : ''}${r.deltas[s]}</span></div>`).join('');
  let html;
  if (r.kind === 'win') {
    const wp = P(T.seats[r.s]);
    const hand = r.hand.slice();
    hand.splice(hand.lastIndexOf(r.tile), 1);
    const items = r.items.map(([k, v], i) => `<li><b>${esc(fanName(k))}</b><span>+${v}</span></li>`).join('');
    html = `<div class="win-card lc-card">
      <div class="wc-head">${av(wp, 'big')}<div><h2>${esc(T.seats[r.s] === app.me.key ? t('youWin') : t('someoneWins', { name: rawName(wp) }))}</h2><p>${esc(r.self ? t('winSelf') : t('winFrom', { name: nm(T.seats[r.from]) }))}</p></div><span class="wc-num"><b>0</b><small>${esc(t(unit, { n: '' }).trim())}</small></span></div>
      <div class="wc-hand">${r.melds.map((m) => `<span class="ms">${setTiles(m, 'md')}</span>`).join('')}<span class="ms">${sortTiles(hand).map((c) => tile(c, 'md')).join('')}</span><span class="ms win-t">${tile(r.tile, 'md got')}</span></div>
      ${r.flowers.length ? `<div class="wc-fl">${r.flowers.map((c) => tile(c, 'sm')).join('')}</div>` : ''}
      <ul class="wc-items">${items}</ul>
      <div class="wc-pay">${pays}</div>
      <div class="wc-foot"><span class="wc-next">${esc(t('nextIn'))} <b>${Math.ceil(T.dl / 1000)}</b>s</span><button class="lc-btn small ghost" data-action="closewin">${esc(t('close'))}</button></div>
    </div>`;
    if (T.seats[r.s] === app.me.key) buzz([60, 40, 120]);
  } else {
    html = `<div class="win-card lc-card draw"><div class="wc-head"><div class="draw-ic">${tile(-1, "md")}${tile(-1, "md")}</div><div><h2>${esc(t('drawTitle'))}</h2><p>${esc(t('drawSub'))}</p></div></div><div class="wc-foot"><span class="wc-next">${esc(t('nextIn'))} <b>${Math.ceil(T.dl / 1000)}</b>s</span><button class="lc-btn small ghost" data-action="closewin">${esc(t('close'))}</button></div></div>`;
  }
  box.hidden = true;
  setHtml(box, html);
  const show = () => {
    if (app.winShown !== key || app.tbl?.stage !== 'over') return;
    box.hidden = false;
    move(box.firstElementChild, 'pop', { ms: 320 });
    if (r.kind === 'win') countFan(r, app.tbl, box.firstElementChild, key);
  };
  if (r.kind === 'win') winSlam(r, T, show); else setTimeout(show, reduced ? 0 : 1050);
}

export function renderGame() {
  const pub = app.pub;
  if (!pub || pub.phase === 'lobby') return;
  document.body.classList.toggle('phys', physical());
  document.body.classList.toggle('rush-mode', pub.mode === 'rush');
  topBar();
  const res = $('#results');
  if (pub.phase === 'over') {
    $('#between').hidden = true;
    app.stage = null;
    $('#board').hidden = true;
    $('#rush').hidden = true;
    $('#dock').hidden = true;
    $('#winBox').hidden = true;
    if (app.resultsFor !== pub.game) renderResults();
    return;
  }
  res.hidden = true;
  let evs = [];
  let snap = {};
  let fresh = false;
  const rushFrom = $('#rush .flip-card .mt')?.getBoundingClientRect();
  const hadTook = app.rushHad;
  const gap = pub.stage === 'bracket';
  if (gap && app.stage !== 'bracket') { clearSlam(); hooks.closeModal(); $('#winBox').hidden = true; app.lastTid = null; if (pub.cup.next.flat().includes(app.me.key)) ui('success'); else ui('pop'); }
  app.stage = pub.stage;
  $('#between').hidden = !gap;
  $('#dock').hidden = app.display || gap || (pub.mode === 'rush' && pub.rush?.stage === 'reveal' && (landPhone() || portraitPhone()));
  if (gap) { $('#board').hidden = true; $('#rush').hidden = true; document.body.classList.remove('sh-my-turn'); $('#timer').hidden = true; renderBetween(); return; }
  if (pub.mode === 'rush') {
    $('#board').hidden = true;
    $('#rush').hidden = false;
    setHtml($('#rush'), rushHtml());
    renderClaims();
    renderMyMelds();
    const mc = app.priv.rush?.melds?.length || 0;
    if (mc > (app.rushMelds || 0)) rushCalled();
    app.rushMelds = mc;
    const wn = pub.rush?.stage === 'beat' ? pub.rush.winners.length : 0;
    if (wn > (app.rushWins || 0)) rushHu(pub.rush.winners.find((w) => w.pid === app.me.key && !app.rushMine) || pub.rush.winners[wn - 1], wn === 1);
    app.rushWins = wn;
    app.rushMine = wn > 0 && pub.rush.winners.some((w) => w.pid === app.me.key);
    const key = pub.rush ? `${pub.rush.round}:${pub.rush.stage}` : '';
    if (key !== app.rushKey) {
      if (pub.rush?.stage === 'reveal' && pub.rush.last) rushReveal(pub.rush.last);
      if (pub.rush?.stage === 'beat' && pub.rush.beat === 1) slam(t('rushTitle', { r: pub.rush.round, n: pub.rush.rounds }), { sub: t('rushGo'), art: `<span class="sl-tiles">${tile(31, '', 'style="--w:84px"')}</span>`, color: '#d63a2c', ms: 900 });
      app.rushKey = key;
    }
    const R = pub.rush;
    const bk = R?.stage === 'beat' ? `${R.round}:${R.beat}` : '';
    if (bk && bk !== app.rushBeat) { rushFlip(R); setMood(R.beat > R.maxBeats * 0.7 ? 'tension' : 'play'); setHeat(R.beat / R.maxBeats); }
    app.rushBeat = bk;
    if (app.prefs.win && app.priv.rush?.canWin && !app.rushWinSent) { app.rushWinSent = true; hooks.act('win'); setTimeout(() => { app.rushWinSent = false; }, 800); }
  } else {
    $('#rush').hidden = true;
    const T = app.tbl;
    $('#board').hidden = !T;
    if (T) {
      if (app.lastTid !== T.id) { app.lastTid = T.id; app.lastLn = -1; }
      fresh = app.lastLn < 0;
      snap = snapshot();
      setHtml($('#board'), boardHtml(T));
      evs = takeEvents(T, fresh);
      app.lastHand = `${T.id}:${T.handNo}`;
      winOverlay();
    }
    renderMyMelds();
    renderClaims();
  }
  renderRack();
  renderHelper();
  turnCue();
  hurryCheck();
  if (pub.mode !== 'rush' && app.tbl) {
    sizeBoard();
    playEvents(evs, snap, hooks.toast);
    flow({ ready: !!hintInfo()?.now, fresh, intro: evs.some((e) => e.k === 'hand'), canWin: app.priv.self?.win != null || app.priv.opts?.some((o) => o.a === 'win') });
  } else if (pub.mode === 'rush') {
    const took = app.priv.rush?.took ?? null;
    if (took != null && hadTook == null) rushTake(took, rushFrom);
    app.rushHad = took;
  }
  timerTick();
}

let hurryUi = null;
function hurryCheck() {
  const T = app.tbl;
  if (!hurryUi) {
    const tools = $('#table .sh-tools');
    if (!tools) return;
    hurryUi = initHurry({ mount: tools, before: $('#timer'), onHurry: () => { ui('tap'); app.host?.act({ a: 'hurry', tid: app.tbl?.id }); } });
  }
  const pub = app.pub;
  const pid = T && T.stage === 'discard' && T.hurry ? T.seats[T.turn] : null;
  const p = pid ? P(pid) : null;
  const ok = isHost() && pub.phase === 'play' && pub.mode !== 'rush' && p && !p.bot && p.on && pid !== app.me.key;
  hurryUi.update(ok ? `${T.id}:${T.handNo}:${T.hurry}` : null, ok ? rawName(p) : '');
}

export function rerenderRack() { renderRack(); renderHelper(); if (app.tbl && app.pub.mode !== 'rush') sizeBoard(); }

export function ranking() {
  const pub = app.pub;
  const tot = pub.totals || {};
  return pub.players.filter((p) => tot[p.id] != null && (!p.fill || (pub.cup && pub.phase === 'over'))).sort((a, b) => tot[b.id] - tot[a.id]);
}

export function renderResults() {
  const pub = app.pub;
  if (!pub || pub.phase !== 'over') return;
  if (hooks.modalTag() !== null && hooks.modalTag() !== 'menu') hooks.closeModal();
  app.resultsFor = pub.game;
  const tot = pub.totals;
  const rk = ranking();
  const pod = [rk[1], rk[0], rk[2]];
  const places = [2, 1, 3];
  const w = rk[0];
  const place = (p) => 1 + rk.filter((x) => tot[x.id] > tot[p.id]).length;
  const tied = rk.filter((p) => place(p) === 1);
  const topLine = !w ? t('gameOver') : tied.length > 3 ? t('topTieN', { n: tied.length }) : tied.length > 1 ? t('topTie', { names: tied.map(rawName).join(getLang() === 'zh' ? '、' : ', ') }) : w.id === app.me.key ? t('youTop') : t('topIs', { name: rawName(w) });
  const tblOf = (pid) => pub.tables.findIndex((x) => x.seats.includes(pid));
  const wins = pub.mode === 'rush' ? (pid) => pub.rush?.wins[pid] || 0 : null;
  const res = $('#results');
  res.hidden = false;
  setHtml(res, `
    <div class="lc-podium">${pod.map((p, i) => (p ? `<div class="pd p${places[i]}">${place(p) === 1 ? `<span class="crown">${ic('crown', 'fill')}</span>` : ''}${av(p)}<span class="nm">${esc(rawName(p))}</span><div class="blk">${place(p)}</div></div>` : '')).join('')}</div>
    <div class="sh-hero"><h2>${esc(pub.cup?.champ?.length ? champLine(pub.cup) : topLine)}</h2><p>${esc(w && tot[w.id] ? t('topPts', { n: tot[w.id] }) : '')}</p>${fansLine(pub.fans)}</div>
    <div class="lc-card res-list"><h3>${esc(t('roomBoard'))}</h3>
      ${rk.map((p) => `<div class="res-row ${place(p) === 1 ? 'win' : ''} ${p.id === app.me.key ? 'me' : ''}"><span class="rk">${place(p)}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span class="tb">${pub.mode === 'rush' ? `${ic('trophy')} ${wins(p.id)}` : pub.tables.length > 1 ? esc(t('tableN', { n: tblOf(p.id) + 1 })) : ''}</span><span class="pts ${tot[p.id] > 0 ? 'up' : tot[p.id] < 0 ? 'down' : ''}">${tot[p.id] > 0 ? '+' : ''}${tot[p.id]}</span></div>`).join('')}
    </div>
    <div class="sh-actions">${pub.cup ? `<button class="lc-btn big ghost" data-action="tree">${ic('trophy')} ${esc(t('cu_tree'))}</button>` : ''}${isHost() ? `<button class="lc-btn big primary" data-action="again">${esc(t('again'))}</button><button class="lc-btn big ghost" data-action="tolobby">${esc(t('toLobby'))}</button>` : `<p class="muted">${esc(t('waitNext'))}</p>`}</div>`);
  if (w) setTimeout(() => { if (app.pub?.phase === 'over') { sfx.win(); bigWin($('#results .p1')); } }, 1500);
  setMood('victory');
  window.scrollTo({ top: 0 });
}

let drag = null;
function rackTarget(e) { return e.target.closest?.('#rack .mt[data-i]'); }

function throwTile(el, c) {
  const rush = app.pub?.mode === 'rush';
  if (!canDiscard()) { hooks.toast(t(rush ? 'rushTakeFirst' : 'notYourTurn')); sfx.bad(); return; }
  const r = el?.getBoundingClientRect();
  if (el) el.style.visibility = 'hidden';
  app.lift = null;
  app.thrown = { c, r, at: performance.now() };
  if (rush) rushSwap(c, r);
  const err = hooks.act(rush ? 'swap' : 'discard', { c });
  if (el && (err || app.role === 'client')) setTimeout(() => { if (el.isConnected) el.style.visibility = ''; }, err ? 0 : 1600);
}

function peekTiles(nodes, caption) {
  const first = nodes[0];
  const t0 = first?.classList.contains('mt') ? first : first?.querySelector('.mt');
  if (!t0) return;
  const tw = t0.offsetWidth || 20;
  const target = Math.min(64, Math.max(44, Math.floor(innerWidth / 9)));
  ui('tap');
  openPeek(nodes, { unit: first.offsetWidth * (target / tw), caption, cls: 'mj-peek' });
}

function bindPeeks() {
  const owner = (el) => {
    const T = app.tbl;
    const s = Number(el.closest('[data-seat]')?.dataset.seat);
    return T && s >= 0 ? rawName(P(T.seats[s])) : '';
  };
  $('#board').addEventListener('click', (e) => {
    const pond = e.target.closest('.pond');
    if (pond) { const tiles = [...pond.querySelectorAll('.mt')]; if (tiles.length) peekTiles(tiles, owner(pond)); return; }
    const sets = e.target.closest('.st-sets');
    if (sets) peekTiles([...sets.children], owner(sets));
  });
  $('#myMelds').addEventListener('click', (e) => {
    if (!e.target.closest('.ms, .fl')) return;
    const kids = [...$('#myMelds').querySelectorAll('.ms, .fl')];
    if (kids.length) peekTiles(kids, '');
  });
}

export function bindRack() {
  bindPeeks();
  const rack = $('#rack');
  rack.addEventListener('pointerdown', (e) => {
    const el = rackTarget(e);
    if (!el) return;
    drag = { el, x: e.clientX, y: e.clientY, at: performance.now() };
  });
  rack.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) { drag.el.style.transform = ''; drag = null; return; }
    if (dy < -10) drag.el.style.transform = `translateY(${Math.max(-60, dy)}px)`;
  });
  const end = (e, cancel) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    const dy = e.clientY - d.y;
    const dx = e.clientX - d.x;
    d.el.style.transform = '';
    if (cancel) return;
    const c = Number(d.el.dataset.c);
    if (dy < -32 && Math.abs(dy) > Math.abs(dx)) { throwTile(d.el, c); return; }
    if (Math.abs(dx) > 14 || Math.abs(dy) > 14) return;
    const isDrawn = d.el.dataset.i === 'd';
    const L = app.lift;
    if (L && L.c === c && !!L.d === isDrawn) { throwTile(d.el, c); return; }
    app.lift = { c, d: isDrawn };
    sfx.lift();
    rerenderRack();
  };
  rack.addEventListener('pointerup', (e) => end(e, false));
  rack.addEventListener('pointercancel', (e) => end(e, true));
  let fitAt = '';
  const refit = () => {
    vp.w = innerWidth;
    vp.h = innerHeight;
    const k = `${vp.w}x${$('#table').clientHeight}`;
    if (k === fitAt || app.pub?.phase !== 'play') return;
    fitAt = k;
    $('#rack')._k = null;
    $('#board')._k = null;
    renderGame();
  };
  addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe($('#table'));
}

export function claimClick(b) {
  const k = b.dataset.cl;
  if (k === 'chowpick') { app.chowPick = true; ui('tap'); renderClaims(); return; }
  if (k === 'back') { app.chowPick = false; renderClaims(); return; }
  ui('stamp');
  if (k === 'chow') hooks.act('chow', { st: Number(b.dataset.st) });
  else if (k === 'kong' && b.dataset.c) hooks.act('kong', { c: Number(b.dataset.c) });
  else hooks.act(k);
  app.chowPick = false;
  if (k === 'pass') sfx.toss();
  $('#claimBar').hidden = true;
}

export function boardSheetHtml() {
  const pub = app.pub;
  const tot = pub.totals || {};
  const rk = ranking();
  const rows = rk.map((p, i) => `<div class="res-row ${p.id === app.me.key ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span class="tb"></span><span class="pts">${(tot[p.id] || 0) > 0 ? '+' : ''}${tot[p.id] || 0}</span></div>`).join('');
  const tables = pub.mode === 'rush' ? '' : pub.tables.map((T) => `<div class="tb-card ${app.tbl && app.tbl.id === T.id ? 'on' : ''}"><div class="tb-h"><b>${esc(t('tableN', { n: T.id + 1 }))}</b><small>${esc(rsName(T.rs))} · ${T.done ? esc(t('tableDoneShort')) : esc(t('roundLine', { w: windName(T.wind % 4), n: T.handNo }))}</small><button class="lc-btn small ghost" data-watch="${T.id}">${esc(t('watch'))}</button></div><div class="tb-s">${T.seats.map((pid, s) => `<span>${av(P(pid), 'xs')}${esc(rawName(P(pid)))} <b>${T.pts[s] > 0 ? '+' : ''}${T.pts[s]}</b></span>`).join('')}</div></div>`).join('');
  return `<h2>${ic('trophy')} ${esc(t('roomBoard'))}</h2><div class="res-list">${rows}</div>${tables ? `<h3 class="set-h">${esc(t('tables'))}</h3><div class="tb-list">${tables}</div>` : ''}<div class="sh-actions">${pub.cup ? `<button class="lc-btn ghost" data-action="tree">${esc(t('cu_tree'))}</button>` : ''}<button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`;
}

export { getLang };
