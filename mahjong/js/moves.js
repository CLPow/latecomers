import { t } from '../../shared/i18n.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, sparks, smoke, wave, stream, flash, shake, move, word, slam, fly, fireworks, toys, win as bigWin, glow, calmFx, pt } from '../../shared/juice.js';
import { app, $, $$, P, rawName, nm, mySeat, reduced } from './state.js';
import { tile } from './tiles.js';
import { rsName } from './strings.js';
import { sfx } from './fx.js';

export { slam, word, move, burst, wave, glow, bigWin, toys, stream, shake, setMood, setHeat };

const RED = '#d63a2c';
const GOLD = '#e6bd74';
const JADE = '#4fae84';
const COL = { chow: '#4fae84', pung: '#5493dc', kong: '#9a78dc', addkong: '#9a78dc', win: RED, ready: GOLD };
const GLYPH = { chow: '吃', pung: '碰', kong: '杠' };
const pip = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="#f6ead0"/>`;
const DIE = `<svg class="die" viewBox="0 0 84 84" width="76" height="76"><rect x="4" y="7" width="76" height="75" rx="12" fill="#4d0806"/><rect x="4" y="3" width="76" height="74" rx="12" fill="#b3201a"/><rect x="5.5" y="4.5" width="73" height="71" rx="11" fill="none" stroke="#f0786a" stroke-width="1.5" opacity=".7"/>${pip(24, 22) + pip(60, 22) + pip(42, 40) + pip(24, 58) + pip(60, 58)}</svg>`;
const rect = (el) => el?.getBoundingClientRect() || null;
const lone = (c, w, cls = '') => tile(c, cls, `style="--w:${Math.round(w)}px;margin:0"`);
const hide = (el, ms) => { if (el?.animate && !reduced) el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms }); };
const later = (fn, ms) => setTimeout(() => { if (app.pub && !document.hidden) fn(); }, ms);

const seatEl = (s) => (s === mySeat() ? $('#rack') : $(`#board .seat[data-seat="${s}"]`));
const seatHead = (s) => (s === mySeat() ? $('#myMelds .me-tag') : $(`#board .seat[data-seat="${s}"] .st-head`)) || seatEl(s);
const handEl = (s) => (s === mySeat() ? $('#rack') : [...(seatEl(s)?.querySelectorAll('.hb, .st-head') || [])].find((x) => x.offsetWidth) || seatEl(s));
const dial = () => $('#board .dial') || $('#board');
const pondEl = (s) => $(`#board .pond[data-seat="${s}"]`);
const lastOf = (s) => { const k = pondEl(s)?.querySelectorAll('.mt'); return k?.length ? k[k.length - 1] : null; };
const setsOf = (s) => $$(s === mySeat() ? '#myMelds .ms' : `#board .seat[data-seat="${s}"] .st-sets > .ms`);
const flowersOf = (s) => $$(s === mySeat() ? '#myMelds .fl .mt' : `#board .seat[data-seat="${s}"] .fl .mt`);

export function snapshot() {
  const T = app.tbl;
  if (!T) return {};
  const last = {};
  for (let s = 0; s < T.n; s++) { const el = lastOf(s); if (el) last[s] = { r: rect(el), c: Number(el.dataset.c) }; }
  return { last };
}

function onDiscard(T, e) {
  const el = lastOf(e.s);
  if (!el || Number(el.dataset.c) !== e.c) { sfx.clack(); return; }
  const mine = e.s === mySeat();
  const th = app.thrown && app.thrown.c === e.c && performance.now() - app.thrown.at < 4000 ? app.thrown.r : null;
  app.thrown = null;
  const dur = mine ? 250 : 320;
  const w = el.offsetWidth;
  hide(el, dur);
  sfx.toss();
  fly(lone(e.c, w), (mine && th) || handEl(e.s), el, {
    dur, arc: 46, spin: mine ? 0 : 180, from: mine ? 1.7 : 0.7,
    onLand: (p) => { sfx.clack(); if (el.isConnected) move(el, 'thud', { ms: 280 }); smoke(p, { n: 5, size: w * 0.7, speed: 2.6, life: 30, color: '#8a7a62' }); sparks(p, { n: 7, speed: 7, size: 9, life: 14 }); },
  });
}

function onClaim(T, e, snap) {
  const at = T.melds[e.s].findLastIndex?.((m) => (e.k === 'chow' ? m.t === 'chow' : m.tile === e.c)) ?? -1;
  const sets = setsOf(e.s);
  const set = sets[at] || sets[sets.length - 1];
  const big = e.k === 'kong' || e.k === 'addkong';
  const color = COL[e.k];
  const hit = () => {
    (big ? sfx.kong : sfx.claim)();
    const p = pt(set?.isConnected ? set : seatHead(e.s));
    if (set?.isConnected) { move(set, 'thud', { ms: 380 }); glow(set, { color }); }
    const k = big ? 'kong' : e.k;
    const label = t('cl_' + k);
    word({ x: p.x, y: p.y - 8 }, GLYPH[k], { color, size: big ? 150 : 108, ms: big ? 1200 : 950, rise: 24 });
    if (label !== GLYPH[k]) word({ x: p.x, y: p.y + (big ? 74 : 54) }, label, { color: GOLD, size: big ? 34 : 27, ms: big ? 1200 : 950, rise: 24, delay: 60 });
    wave(p, { color, size: big ? 280 : 160, width: big ? 26 : 14 });
    smoke(p, { n: big ? 22 : 10, size: big ? 70 : 40, speed: big ? 7 : 4 });
    sparks(p, { n: big ? 40 : 16, speed: big ? 21 : 12 });
    burst(p, { n: big ? 20 : 8, colors: ['#ece0c4', '#0d4a35', '#8f7a48'], kinds: ['shard'], speed: big ? 13 : 8, size: 8, gravity: 0.5 });
    shake(big ? 0.9 : 0.45);
    if (big) flash('#3a1d5e', 0.4, 300);
  };
  if (!set) { hit(); return; }
  const tiles = [...set.querySelectorAll('.mt')];
  const src = e.from != null && snap.last?.[e.from]?.r;
  const hand = handEl(e.s);
  let got = tiles.findIndex((x) => x.classList.contains('got'));
  if (got < 0) got = e.k === 'addkong' ? 3 : -1;
  sfx.grab();
  tiles.forEach((el, i) => {
    const c = el.classList.contains('back') ? -1 : Number(el.dataset.c);
    const last = i === tiles.length - 1;
    const delay = i * 45;
    hide(el, 290 + delay);
    fly(lone(c, el.offsetWidth), i === got && src ? src : hand, el, { dur: 290, delay, arc: 70, spin: i === got ? 360 : 0, flip: big ? 360 : 0, from: 1.5, trail: big ? color : '', onLand: last ? hit : null });
  });
}

function onFlower(T, e) {
  const f = flowersOf(e.s);
  const el = f[f.length - 1];
  const land = () => {
    sfx.flower();
    const p = el?.isConnected ? el : seatHead(e.s);
    burst(p, { n: 22, colors: [GOLD, '#f4e7cb', '#cf6a5a'], kinds: ['ember', 'leaf'], speed: 7, gravity: 0.1, life: 70 });
    if (el?.isConnected) move(el, 'thud', { ms: 360 });
    word(p, t('fx_flower'), { color: GOLD, size: 34, ms: 900 });
  };
  if (!el) { land(); return; }
  hide(el, 380);
  fly(lone(e.c, Math.max(26, el.offsetWidth)), dial(), el, { dur: 380, flip: 360, arc: 80, trail: GOLD, scale: 1, onLand: land });
}

function onBite(T, e, toast) {
  toast(t('bite_' + e.what, { name: nm(T.seats[e.s]), v: e.v }));
  const to = seatHead(e.s);
  sfx.bite();
  for (let s = 0; s < T.n; s++) if (s !== e.s) stream(seatHead(s), to, { n: 5, onHit: () => sfx.coin1() });
  later(() => { word(seatHead(e.s), `${t('biteStamp')} +${e.v}`, { color: RED, size: 44 }); move(seatHead(e.s), 'hit'); shake(0.3); }, 420);
}

const dealerLine = (T, e) => (T.seats[e.dealer] === app.me.key ? t('dealerYou') : t('dealerIs', { name: nm(T.seats[e.dealer]) }));

function intro(T, e) {
  const board = $('#board .tbl');
  const first = e.no === 1;
  const tables = app.pub.tables.length;
  const title = t('roundLine', { w: t('wind' + (e.wind % 4)), n: e.no });
  const sub = first && tables > 1 ? t('tcTables', { s: app.pub.tables.map((x) => x.n).join(' + ') }) : first ? `${rsName(T.rs)} · ${dealerLine(T, e)}` : dealerLine(T, e);
  sfx.shuffle();
  if (!board || reduced) { slam(title, { sub, art: tile(27 + (e.wind % 4), '', 'style="--w:110px"'), color: RED, ms: 900 }); return; }
  const b = rect(board);
  const box = $('#fly');
  const th = Math.max(16, Math.min(34, b.height * 0.07));
  const w = b.width * 0.52;
  const h = b.height * 0.5;
  const cx = b.left + b.width / 2;
  const cy = b.top + b.height / 2;
  const sides = [[cx, cy - h / 2, w, th, 0, -1], [cx + w / 2, cy, th, h, 1, 0], [cx, cy + h / 2, w, th, 0, 1], [cx - w / 2, cy, th, h, -1, 0]];
  sides.forEach(([x, y, ww, hh, dx, dy], i) => {
    const d = document.createElement('div');
    d.className = `wall ${dx ? 'v' : ''}`;
    d.style.cssText = `left:${x - ww / 2}px;top:${y - hh / 2}px;width:${ww}px;height:${hh}px;--u:${th * 0.86}px`;
    box.append(d);
    d.animate([
      { transform: `translate(${dx * 160}px,${dy * 160}px) scale(1.3)`, opacity: 0 },
      { transform: 'none', opacity: 1, offset: 0.2 },
      { transform: `translate(${-dx * 5}px,${-dy * 5}px)`, opacity: 1, offset: 0.26 },
      { transform: 'none', opacity: 1, offset: 0.72 },
      { transform: `translate(${cx - x}px,${cy - y}px) scale(.12)`, opacity: 0 },
    ], { duration: 1250, delay: i * 80, fill: 'both', easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => d.remove();
    setTimeout(() => sfx.brick(), 230 + i * 80);
  });
  [-1, 1].forEach((k, i) => fly(DIE, { x: cx + k * 120, y: b.bottom + 60 }, { x: cx + k * 34, y: cy + 6 }, { dur: 480, delay: 260 + i * 70, spin: k * 540, arc: 120, scale: 0.6, onLand: (p) => { sfx.dice(); wave(p, { size: 60, width: 9, life: 18 }); sparks(p, { n: 8, speed: 7, life: 16 }); } }));
  later(() => word({ x: cx, y: cy }, title, { color: GOLD, size: Math.min(50, Math.max(30, b.width / 13)), ms: 1300 }), 820);
  later(() => word({ x: cx, y: cy + 52 }, sub, { color: '#f4e7cb', size: 21, ms: 1200 }), 920);
  later(deal, 520);
}

export function deal() {
  const k = $$('#rack .rt');
  if (!k.length || reduced) return;
  k.forEach((el, i) => el.animate([{ translate: '0 -90px', opacity: 0 }, { translate: '0 3px', opacity: 1, offset: 0.72 }, { translate: '0 0' }], { duration: 280, delay: i * 32, fill: 'backwards', easing: 'ease-out' }));
  sfx.rackUp(k.length);
}

function onDrawGame() {
  sfx.draw0();
  slam(t('drawTitle'), { sub: t('drawSub'), art: `<span class="sl-tiles">${tile(-1, '', 'style="--w:62px"').repeat(3)}</span>`, color: '#a9bfc6', ms: 1000, rays: false });
  smoke(dial(), { n: 18, size: 80, speed: 5, life: 80 });
}

export function playEvents(evs, snap, toast) {
  const T = app.tbl;
  for (const e of evs) {
    switch (e.k) {
      case 'discard': onDiscard(T, e); break;
      case 'pung': case 'chow': case 'kong': case 'addkong': onClaim(T, e, snap); break;
      case 'flower': onFlower(T, e); break;
      case 'bite': onBite(T, e, toast); break;
      case 'hand': intro(T, e); break;
      case 'draw': onDrawGame(); break;
      default: break;
    }
  }
}

let drawKey = '';
let wasReady = false;
let turnWas = '';
let lowWas = 0;
export function flow({ ready, fresh, intro: dealt, canWin }) {
  const T = app.tbl;
  if (!T) return;
  const live = T.stage === 'discard' || T.stage === 'claim';
  const me = mySeat();
  const key = `${T.id}:${T.handNo}:${T.turn}:${T.left}`;
  if (T.stage === 'discard' && key !== drawKey) {
    const was = drawKey;
    drawKey = key;
    if (was && !fresh && !dealt && T.drew) {
      if (T.turn === me) {
        const el = $('#rack .new');
        if (el && app.priv.drawn != null) {
          hide(el, 300);
          fly(lone(app.priv.drawn, el.offsetWidth), dial(), el, { dur: 300, flip: 360, arc: 60, from: 0.5, onLand: (p) => { sfx.draw(); if (el.isConnected) move(el, 'pop', { ms: 260 }); sparks(p, { n: 6, speed: 6, size: 9, life: 14 }); } });
        } else sfx.draw();
      } else {
        const to = handEl(T.turn);
        if (to) fly(tile(-1, '', 'style="--w:20px;margin:0"'), dial(), to, { dur: 260, arc: 40, from: 0.6, onLand: () => { sfx.lift(); const h = seatEl(T.turn)?.querySelector('.hb'); if (h) move(h, 'pop', { ms: 220 }); } });
      }
    }
  }
  const tk = live ? `${T.id}:${T.turn}` : '';
  if (tk && tk !== turnWas) {
    const ptr = $('#board .dl-ptr');
    if (ptr && turnWas && !reduced) ptr.animate([{ rotate: `${ptr.dataset.from || 0}deg` }, { rotate: ptr.style.rotate }], { duration: 320, easing: 'cubic-bezier(.3,.1,.2,1)' });
    if (T.turn !== me && !fresh) move(seatHead(T.turn), 'pop', { ms: 260 });
    turnWas = tk;
  }
  if (live && ready && !wasReady && !fresh) {
    sfx.ready();
    const r = $('#rack');
    word(r, t('fx_ready'), { color: COL.ready, size: 54, ms: 1200 });
    glow(r, { color: GOLD, ms: 1100 });
    sparks(r, { n: 26, speed: 15 });
    wave(r, { color: GOLD, size: 240, width: 14, squash: 0.4 });
  }
  if (live || T.stage === 'over') wasReady = live && ready;
  if (live && T.left <= 10 && T.left !== lowWas && T.left % 2 === 0) { move($('#board .dl-n'), 'pop'); sfx.tick(); }
  lowWas = T.left;
  if (live) {
    setMood(canWin || T.left <= 8 ? 'tension' : 'play');
    setHeat(Math.max(ready ? 0.6 : 0, T.left <= 24 ? 0.7 - T.left / 60 : 0, 0.05));
  }
}

const huLine = (word1, mine, p) => { const who = mine ? t('youWin') : t('someoneWins', { name: rawName(p) }); return word1 === '胡' ? who : `${word1} · ${who}`; };

export function winSlam(r, T, show) {
  const mine = T.seats[r.s] === app.me.key;
  setMood('victory');
  setHeat(0);
  sfx.slam();
  if (reduced) { show(); return; }
  const from = r.self ? handEl(r.s) : lastOf(r.from) || dial();
  slam('胡', { sub: huLine(r.self ? t('cl_zimo') : t('stampHu'), mine, P(T.seats[r.s])), color: RED, ms: 1000, rays: false, tone: 'hu' });
  shake(1);
  flash('#7a0f0a', 0.5, 380);
  smoke(from, { n: 24, size: 80, speed: 6 });
  sparks(from, { n: 40, speed: 22 });
  burst(null, { n: 34, speed: 15, kinds: ['shard', 'ember'], colors: ['#ece0c4', '#ff6a3c', '#0d4a35'] });
  setTimeout(show, 1050);
}

export function countFan(r, T, card, key) {
  const live = () => app.winShown === key && card.isConnected;
  const n = r.items.length;
  const step = reduced ? 0 : Math.min(360, 2700 / Math.max(1, n));
  const faces = [...card.querySelectorAll('.wc-hand .mt:not(.back)')];
  const each = Math.min(64, 1000 / Math.max(1, faces.length));
  const t0 = reduced ? 0 : 420 + faces.length * each;
  const num = card.querySelector('.wc-num b');
  const mine = T.seats[r.s] === app.me.key;
  let sum = 0;
  if (!reduced) {
    faces.forEach((el, i) => {
      el.classList.add('cov');
      const up = i === faces.length - 1 ? 240 : 0;
      setTimeout(() => {
        const open = () => { el.classList.remove('cov'); el.animate([{ transform: 'rotateY(-90deg) translateY(-7px)' }, { transform: 'none' }], { duration: 120, easing: 'ease-out' }); };
        if (!live()) { open(); return; }
        el.animate([{ transform: 'none' }, { transform: 'rotateY(90deg) translateY(-7px)' }], { duration: 90, easing: 'ease-in' }).onfinish = open;
        sfx.turnTile(i);
        if (up) { sfx.stamp(); shake(0.3); sparks(el, { n: 20, speed: 12 }); wave(el, { color: GOLD, size: 110, width: 10 }); }
      }, 120 + i * each + up);
    });
  }
  const rows = card.querySelectorAll('.wc-items li');
  r.items.forEach(([, v], i) => {
    sum += Number(v) || 0;
    const now = Math.min(sum, r.total);
    if (!step) return;
    rows[i].animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: t0 + i * step, fill: 'backwards', easing: 'cubic-bezier(.3,0,.2,1)' });
    setTimeout(() => { if (!live()) return; sfx.fan(i); num.textContent = now; move(num.parentNode, 'pop', { ms: 260 }); sparks(rows[i], { n: 8, speed: 7, life: 16 }); }, t0 + i * step + 160);
  });
  setTimeout(() => {
    if (!live()) return;
    num.textContent = r.total;
    sfx.win();
    move(num.parentNode, 'thud', { ms: 500 });
    wave(num, { color: GOLD, size: 260, width: 20 });
    sparks(num, { n: 30, speed: 18 });
    shake(0.5);
    if (r.limit) {
      sfx.jackpot();
      flash('#f0c069', 0.45, 420);
      word(card.querySelector('.wc-hand') || num, t('limitHit'), { color: '#ff6a55', size: 92, ms: 1500 });
      fireworks(7);
      toys(null, { n: 70 });
    } else if (mine) bigWin(num);
    else if (!calmFx()) burst(num, { n: 26, kinds: ['ember', 'leaf'], colors: [GOLD, '#f4e7cb'], speed: 11 });
    const winRow = card.querySelector(`.py[data-s="${r.s}"]`);
    r.deltas.forEach((d, s) => { if (d < 0 && s !== r.s) stream(card.querySelector(`.py[data-s="${s}"]`), winRow, { n: 5, onHit: () => { sfx.coin1(); if (winRow.isConnected) move(winRow, 'pop', { ms: 200 }); } }); });
  }, t0 + n * step + 200);
}

export function rushFlip(R) {
  const el = $('#rush .flip-card .mt');
  if (!el) return;
  sfx.draw();
  hide(el, 260);
  fly(lone(R.flip, el.offsetWidth), { x: innerWidth / 2, y: -80 }, el, { dur: 260, flip: 360, arc: 0, from: 0.5, onLand: (p) => { sfx.brick(); if (el.isConnected) move(el, 'thud', { ms: 280 }); shake(0.25); smoke(p, { n: 9, size: 44 }); sparks(p, { n: 14, speed: 11 }); } });
}
export function rushTake(c, from) {
  const el = $('#rack .new');
  sfx.grab();
  if (!el || !from) return;
  hide(el, 280);
  fly(lone(c, el.offsetWidth), from, el, { dur: 280, from: 1.6, arc: 50, onLand: (p) => { sfx.clack(); if (el.isConnected) move(el, 'pop', { ms: 260 }); wave(p, { size: 80, width: 9, life: 18 }); } });
}
export function rushSwap(c, r) {
  sfx.toss();
  fly(lone(c, 44), r, { x: innerWidth / 2, y: innerHeight * 0.3 }, { dur: 300, spin: 180, scale: 0.4, onLand: (p) => { sfx.clack(); smoke(p, { n: 5, size: 20 }); } });
}
export function rushHu(w, first) {
  const mine = w.pid === app.me.key;
  if (!first && !mine) { sfx.clack(); move($('#rush .rw:last-child'), 'pop'); return; }
  sfx.slam();
  shake(0.6);
  slam('胡', { sub: huLine(t('stampHu'), mine, P(w.pid)), color: RED, ms: 800, rays: false, tone: 'hu' });
  if (mine) later(() => bigWin(), 500);
}
export function rushCalled() {
  sfx.grab();
  move($('#myMelds .ms:last-child'), 'thud', { ms: 280 });
  later(() => sfx.clack(), 120);
}
export function rushReveal(L) {
  if (!L.winners.length) { sfx.draw0(); slam(t('rushNoWin'), { color: '#a9bfc6', ms: 900, rays: false }); return; }
  const w = L.winners[0];
  const mine = L.winners.some((x) => x.pid === app.me.key);
  setMood('victory');
  sfx.slam();
  shake(0.8);
  slam('胡', { sub: huLine(t('stampHu'), mine, P(w.pid)), color: RED, ms: 1000, rays: false, tone: 'hu' });
  flash('#7a0f0a', 0.5, 380);
  sparks(null, { n: 40, speed: 22 });
  later(() => { sfx.win(); if (mine) bigWin(); else toys(null, { n: 34 }); }, 700);
}
