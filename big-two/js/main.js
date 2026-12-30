import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, flash, fireworks, stream } from '../../shared/juice.js';
import { face, suitSvg, cardBack, createHand, flyCards, SUIT_NAMES } from '../../shared/cards.js';
import { crowdHtml, everyone, revealHtml, capOf } from '../../shared/floor.js';
import { waitKey } from '../../shared/tables.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import * as R from './rules.js';
import { RANKS, PRESETS, rulesOf, read, legal, why, key, rk, st, KINDS } from './combos.js';
import { sfx, buzz } from './fx.js';

const GOLD = '#f6e3b0';
const ui = { view: null, hand: null, ev: {}, tid: '', sort: 'rank', hints: [], hi: -1, timers: [], plays: [], pileKey: '' };
let K;
const cardFace = (c) => face({ r: RANKS[rk(c)], s: st(c) });
const cardName = (c) => `${RANKS[rk(c)]} ${SUIT_NAMES[getLang()][st(c)]}`;
const short = (c) => `${'♦♣♥♠'[st(c)]}${RANKS[rk(c)]}`;
const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const suitKey = (r) => `<span class="skey">${[0, 1, 2, 3].sort((a, b) => r.suits[a] - r.suits[b]).map((s) => suitSvg(s)).join('<i>‹</i>')}</span>`;
function summary(st0) {
  const r = PRESETS[st0.preset];
  const rows = [['suits', suitKey(r)], ['lead', t(r.lead === 'low' ? 'v_low3d' : 'v_winner')], ['straight', t('v_' + r.straight)], ['flush', t('v_' + (r.flush || 'none'))], ['pass', t(r.reenter ? 'v_yes' : 'v_no')], ['pen', t('v_pen', { x: r.mult.map(([n, m]) => t('v_penx', { n, m })).join(', ') }) + (r.twos ? t('v_twos') : '')]];
  if (r.cut) rows.push(['cut', t('v_cut')]);
  if (!r.last2) rows.push(['single2', t('v_no2')]);
  return `<dl class="sumr">${rows.map(([k, v]) => `<div><dt>${esc(t('sum_' + k))}</dt><dd>${k === 'suits' ? v : esc(v)}</dd></div>`).join('')}</dl>`;
}

const game = {
  id: 'big-two', prefix: 'b2', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[mini([[6, 2], [7, 3]]), t('h1'), t('h1b')], [mini([[12, 3]]), t('h2'), t('h2b')], [mini([[4, 0], [5, 1], [6, 2], [7, 3], [8, 0]]), t('h3'), t('h3b')], [ic('door') || ic('check'), t('h4'), t('h4b')]],
  setup: (s, host) => `<h2>${esc(t('style'))}</h2><div class="modes b2p ${host ? '' : 'ro'}">${R.PRESET_IDS.map((m) => `<button data-set="preset" data-v='"${m}"' class="${s.preset === m ? 'on' : ''}" aria-pressed="${s.preset === m}"><b>${esc(t('p_' + m))}</b><small>${esc(t(`p_${m}_d`))}</small></button>`).join('')}</div>${summary(s)}${game.settings(s, host)}`,
  formats: () => ({ list: ['boards', 'cup', 'all'], text: { all: 'fl_d' } }),
  settings: (s, host) => `${formatRow(['boards', 'cup', 'all'], s.seating, host)}${group(t('deals'), seg('deals', R.DEALS, s.deals, (n) => t('dealsN', { n }), host))}${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}
    ${group(t('twist'), seg('twist', [true, false], s.twist, (v) => t(v ? 'on' : 'offS'), host), t('twist_d'))}${group(t('autopass'), seg('autopass', [true, false], s.autopass, (v) => t(v ? 'on' : 'offS'), host), t('autopass_d'))}`,
  rulesHtml: (s) => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul><h3>${esc(t('p_' + (s?.preset || 'mainland')))}</h3>${summary(s || { preset: 'mainland' })}<h3>${esc(t('h3'))}</h3><p>${['straight', 'flush', 'full', 'quad', 'sflush'].map((k) => esc(t('k_' + k))).join(' ‹ ')}</p><h3>${esc(t('fm_all'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li>${esc(t('fl_r' + i))}</li>`).join('')}</ul><h3>${esc(t('twist'))}</h3><ul>${R.MODS.map((m) => `<li><b>${esc(t('mod_' + m))}.</b> ${esc(t(`mod_${m}_d`))}</li>`).join('')}</ul>`,
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => ['end', 'done', 'show'].includes(table()?.stage),
  tick: () => { if (K.app.pub?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { clear(); Object.assign(ui, { view: null, hand: null, ev: {}, tid: '', hints: [], hi: -1, pileKey: '' }); $('#game').innerHTML = ''; },
  describe(e) {
    const name = e.pid && K.nm(e.pid);
    if (e.k === 'deal') return t('l_deal', { n: e.d });
    if (e.k === 'play') return t('l_play', { name, k: t('k_' + (e.kd || 'single')), c: e.c.map(short).join(' ') });
    if (e.k === 'pass' || e.k === 'sit' || e.k === 'dragon') return t('l_' + e.k, { name });
    if (e.k === 'show') return e.q ? t('fl_l', { name, n: e.q, k: t('k_' + e.kd) }) : t('fl_l0', { name });
    if (e.k === 'out') return t('l_out', { name, n: e.pot });
    if (e.k === 'mod') return t('l_mod', { name, m: t('mod_' + e.mod) });
    return e.k === 'sub' ? t('l_sub') : '';
  },
  render, events, results,
  actions: {
    play: () => doPlay(), pass: () => { if (K.act('pass', { tid: table().tid })) return; ui.hand.select([]); },
    hint: () => hint(), sort: () => { ui.sort = ui.sort === 'rank' ? 'suit' : 'rank'; ui.hand.resort(); sfx.sort(); bar(); },
    mod: (b) => { K.act('mod', { mod: b.dataset.m, tid: table().tid }); }, ready: () => { K.act('ready'); sfx.ui('tap'); },
    everyone: () => everyone(K, table()), tables: () => tablesSheet(), view: (b) => { ui.view = Number(b.dataset.t); delete ui.ev[ui.view]; K.closeModal(); ui.pileKey = ''; K.app.pub && render(K.app.pub, K.app.priv, { redraw: true }); },
  },
};
K = createGame(game);

function mini(cs) { return `<span class="mc" style="--cw:${cs.length > 2 ? 26 : 42}px">${cs.map(([r, s]) => face({ r: RANKS[r], s })).join('')}</span>`; }
const clear = () => { ui.timers.forEach(clearTimeout); ui.timers = []; };
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const finale = (T) => ui.finale?.t === T.id && ui.finale.till > Date.now();
const mineT = () => K.app.pub?.tables?.find((x) => x.seats.includes(K.me()));
const table = () => { const p = K.app.pub; if (!p?.tables) return null; return p.tables.find((x) => x.id === ui.view) || mineT() || p.tables[0]; };
const rules = (T = table()) => rulesOf(K.app.pub.settings, T.mod);
const playing = (T) => T.seats.includes(K.me());
const floor = (T) => T.stage === 'open' || T.stage === 'show';
const inPlay = (T) => T.stage === 'play' || floor(T);
const myTurn = () => { const T = table(); return T?.stage === 'play' ? T.turn === K.me() : T?.stage === 'open' && playing(T) && T.last.pid !== K.me() && !T.in.includes(K.me()); };

function build() {
  if ($('.b2')) return;
  $('#game')._h = null;
  $('#game').innerHTML = '<div class="b2"><div class="b2-seats"></div><div class="b2-mid"><div class="b2-info"></div><div class="b2-prev"></div><div class="b2-pile"></div><div class="b2-say"></div></div><div class="b2-bar"></div><div class="b2-hand"></div></div>';
  ui.hand = createHand($('.b2-hand'), {
    faceOf: cardFace, label: cardName,
    order: (cs) => { const r = rules(); return cs.sort((a, b) => (ui.sort === 'suit' ? r.suits[st(a)] - r.suits[st(b)] || rk(a) - rk(b) : key(r, a) - key(r, b))); },
    onChange: () => { if (!ui.quiet) sfx.tap(); choose(); },
  });
}

function choose() {
  const T = table();
  const sel = ui.hand.sel;
  if (myTurn()) {
    const fit = ui.plays.filter((x) => sel.every((c) => x.cards.includes(c)));
    ui.hand.dim(new Set((fit.length ? fit : ui.plays).flatMap((x) => x.cards)));
  } else ui.hand.dim(null);
  if (T) bar();
}
function hint() {
  const sel = ui.hand.sel;
  const r = rules();
  if (!ui.hints.length || !ui.hints.some((h) => h.length === sel.length && h.every((c) => sel.includes(c)))) {
    const base = sel.length ? ui.plays.filter((x) => sel.every((c) => x.cards.includes(c))) : ui.plays;
    const twos = (x) => x.cards.filter((c) => rk(c) === 12).length;
    ui.hints = (base.length ? base : ui.plays).slice().sort((a, b) => twos(a) - twos(b) || (table().last ? 0 : b.n - a.n) || (KINDS[a.k] || 0) - (KINDS[b.k] || 0) || Math.max(...a.cards.map((c) => key(r, c))) - Math.max(...b.cards.map((c) => key(r, c)))).map((x) => x.cards);
    ui.hi = -1;
  }
  if (!ui.hints.length) return;
  ui.hi = (ui.hi + 1) % ui.hints.length;
  ui.hand.select(ui.hints[ui.hi]);
}
function doPlay() {
  const T = table();
  const cards = ui.hand.sel;
  const no = why(rules(), ui.hand.cards, cards, T.last, K.app.priv.must);
  if (no) { move($('.b2-bar .primary'), 'shake'); sfx.ui('error'); return; }
  K.act('play', { cards, tid: T.tid });
  buzz(16);
}

function endAll(T) {
  const r = T.res;
  const rows = Object.entries(r.rows).filter(([id]) => K.P(id)).sort((a, b) => a[1].pts - b[1].pts);
  const cap = capOf(10, 15, 39);
  const cut = rows.length > cap ? rows.slice(0, cap - 1) : rows;
  const me = rows.find(([id]) => id === K.me());
  if (me && !cut.includes(me)) cut[cut.length - 1] = me;
  return `<div class="end all"><h3>${esc(r.pid === K.me() ? t('winMe') : t('win', { name: K.nm(r.pid) }))} <em>+${r.pot}</em></h3><div class="eg">${cut.map(([id, x], i) => `<div class="ec ${id === K.me() ? 'me' : ''}" style="--i:${i}">${K.av(K.P(id), 'xs')}<b>−${x.pts}</b></div>`).join('')}${rows.length > cut.length ? `<div class="ec mo">+${rows.length - cut.length}</div>` : ''}</div></div>`;
}
function seatsHtml(T) {
  if (T.open) return crowdHtml(K, T);
  const me = T.seats.indexOf(K.me());
  const n = T.seats.length;
  const order = me >= 0 ? T.seats.map((_, i) => T.seats[(me + 1 + i) % n]).slice(0, n - 1) : T.seats;
  return order.map((id, i) => {
    const p = K.P(id);
    const c = T.counts[id];
    const st1 = T.did?.[id];
    return `<div class="seat vt p${i} n${order.length} ${T.turn === id ? 'turn' : ''} ${p?.on || p?.bot ? '' : 'off'} ${c === 1 && T.stage === 'play' ? 'hot' : ''}" data-pid="${esc(id)}">${K.av(p, 'xs')}<div class="nm"><b>${esc(K.rawName(p))}</b><small>${p?.score ?? 0}</small></div><span class="cnt" aria-label="${esc(t('cards', { n: c }))}">${cardBack}<b>${c}</b></span>${st1 === 'pass' && T.stage === 'play' ? `<i class="say">${esc(t('passed'))}</i>` : ''}</div>`;
  }).join('');
}
function infoHtml(T, pub) {
  const many = pub.tables.length > 1;
  return `${suitKey(rules(T))}<button class="modc ${T.mod ? 'on' : ''}" data-action="rules">${esc(T.mod ? t('mod_' + T.mod) : t('p_' + pub.settings.preset))}</button>${pub.cup ? `<button class="modc" data-action="tree">${ic('trophy')}${esc(t('cu_tree'))}</button>` : ''}${many ? `<button class="modc tb" data-action="tables">${ic('people')}${esc(t('tables'))}</button>` : ''}`;
}
function midHtml(T) {
  if (T.stage === 'call') {
    const mine = T.caller === K.me();
    return `<div class="call"><small>${esc(t('callT'))}</small><b>${esc(mine ? t('callMe') : t('callWait', { name: K.nm(T.caller) }))}</b><div class="mods">${T.offers.map((m, i) => `<button class="md" style="--i:${i}" data-action="mod" data-m="${m}" ${mine ? '' : 'disabled'}><b>${esc(t('mod_' + m))}</b><small>${esc(t(`mod_${m}_d`))}</small></button>`).join('')}</div></div>`;
  }
  if (T.stage === 'end' || T.stage === 'done') {
    const r = T.res;
    if (!r) return '';
    if (T.open) return endAll(T);
    const rows = T.seats.filter((id) => id !== r.pid).sort((a, b) => r.rows[a]?.pts - r.rows[b]?.pts);
    return `<div class="end"><h3>${esc(r.pid === K.me() ? t('winMe') : t('win', { name: K.nm(r.pid) }))} <em>+${r.pot}</em></h3>${rows.map((id, i) => `<div class="er ${id === K.me() ? 'me' : ''}" style="--i:${i}">${K.av(K.P(id), 'xs')}<span class="lc">${(r.hands[id] || []).map(cardFace).join('')}</span><span class="ep"><b>−${r.rows[id]?.pts ?? 0}</b>${r.rows[id]?.m > 1 ? `<small>×${r.rows[id].m}</small>` : ''}</span></div>`).join('')}</div>`;
  }
  if (T.stage === 'show') return revealHtml(K, T, { big: (x) => x.cards.map(cardFace).join(''), card: cardFace });
  return T.last ? `<div class="pc">${T.last.cards.map(cardFace).join('')}</div>` : '<div class="pc none"><span></span></div>';
}
function sayHtml(T, pub) {
  if (T.stage === 'call' || T.stage === 'end') return '';
  if (T.stage === 'done') return esc(playing(T) ? t('done') : '');
  if (T.stage === 'open') return `<b>${esc(t('k_' + T.last.k))}</b> · ${esc(K.nm(T.last.pid))}<span class="rdy">${ic('check')}${T.in.length}/${T.seats.length - 1}</span>`;
  if (T.stage === 'show') return T.shows.length ? `<b>${esc(t('k_' + T.shows[0].k))}</b> · ${esc(t('fl_top', { name: K.nm(T.shows[0].pid) }))}` : esc(t('fl_none', { name: K.nm(T.last.pid) }));
  const last = T.last ? `<b>${esc(t('k_' + T.last.k))}</b> · ${esc(K.nm(T.last.pid))}` : '';
  if (T.turn !== K.me()) return last || esc(t('leadOf', { name: K.nm(T.turn) }));
  return last || esc(K.app.priv.must != null ? t('leadMust', { c: short(K.app.priv.must) }) : t('lead'));
}
const priv = () => K.app.priv || {};
function bar() {
  const T = table();
  const pub = K.app.pub;
  const el = $('.b2-bar');
  if (!T || !el) return;
  let h = '';
  if (finale(T)) h = '';
  else if (!playing(T)) h = `<p class="b2-note">${esc(t('watching', { n: T.id }))}${mineT() ? '' : `<small>${esc(t('seatSoon'))}</small>`}</p>${mineT() ? `<button class="lc-btn primary" data-action="view" data-t="${mineT().id}">${esc(t('mine'))}</button>` : ''}`;
  else if (T.stage === 'end') { const rd = T.ready?.includes(K.me()); h = `<button class="lc-btn big primary" data-action="ready" ${rd ? 'disabled' : ''}>${esc(rd ? t('nextWait') : t(T.deal >= pub.settings.deals ? 'last' : 'next'))}</button>`; } else if (T.stage === 'done') h = pub.tables.length > 1 ? `<button class="lc-btn primary" data-action="tables">${esc(t('tables'))}</button>` : '';
  else if (inPlay(T)) {
    const mine = myTurn();
    const sel = ui.hand.sel;
    const r = rules(T);
    const no = mine ? why(r, ui.hand.cards, sel, T.last, K.app.priv.must) : null;
    const x = sel.length ? read(r, sel) : null;
    const lab = !mine ? t('play') : no ? t('why_' + no, { n: T.last?.n, c: K.app.priv.must != null ? short(K.app.priv.must) : '' }) : t('k_' + x.k);
    const stuck = mine && K.app.priv.stuck;
    h = `<button class="lc-btn srt" data-action="sort" aria-label="${esc(t(ui.sort === 'rank' ? 'sortSuit' : 'sortRank'))}">${ui.sort === 'rank' ? suitSvg(3) : '<b>A2</b>'}</button><button class="lc-btn pas ${stuck ? 'primary' : ''}" data-action="pass" ${mine && T.last ? '' : `disabled${mine ? ` data-why="${esc(t('lead'))}"` : ''}`}>${esc(t(T.open ? 'fl_skip' : 'pass'))}</button><button class="lc-btn hin" data-action="hint" ${mine && ui.plays.length ? '' : 'disabled'}>${ic('eye')}<span>${esc(t('hint'))}</span></button><button class="lc-btn primary ply" data-action="play" ${mine && !no ? '' : 'disabled'}>${esc(stuck ? t('stuck') : !mine ? (floor(T) ? t(T.stage === 'show' ? 'fl_show' : T.last.pid === K.me() ? 'fl_led' : priv().picked?.length ? 'fl_set' : 'passed') : t('turnOf', { name: K.nm(T.turn) })) : lab)}</button>`;
  }
  setHtml(el, h);
}
function tablesSheet() {
  const pub = K.app.pub;
  K.modal(`${K.sheetHead(t('tables'))}<div class="tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><span class="tn"><b>${esc(t('table', { n: T.id }))}</b><small>${esc(t('dealN', { n: T.deal, m: pub.settings.deals }))}</small></span><span class="ta">${T.seats.map((id) => `<span>${K.av(K.P(id), 'xs')}<em>${T.counts[id]}</em></span>`).join('')}</span></button>`).join('')}</div>`, { tag: 'tables', wide: true });
}

function render(pub, priv = {}, { redraw } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const T = table();
  if (!T) return;
  const seen = ui.ev[T.id];
  if (!redraw && seen != null && T.last && T.log.some((e) => e.n > seen && e.k === 'out')) { ui.finale = { t: T.id, till: Date.now() + 1650 }; later(1660, () => { if (K.app.pub?.phase === 'play') render(K.app.pub, K.app.priv, { redraw: true }); }); }
  const fin = finale(T);
  const mine = playing(T);
  $('#phaseTitle').textContent = t('dealN', { n: T.deal, m: pub.settings.deals });
  $('#phaseSub').textContent = pub.tables.length > 1 ? t('table', { n: T.id }) : `${K.P(K.me())?.score ?? 0}`;
  $('.b2').className = `b2 ${T.open ? 'opn' : ''} s-${fin ? 'play fin' : T.stage} ${mine ? '' : 'watch'} n${T.seats.length}`;
  setHtml($('.b2-seats'), seatsHtml(T));
  setHtml($('.b2-info'), infoHtml(T, pub));
  const pk = `${T.id}:${T.lap}:${T.shows?.length}:${fin}:${T.stage}:${T.last ? T.last.cards.join() : ''}:${T.offers || ''}`;
  if (pk !== ui.pileKey || redraw) {
    ui.pileKey = pk;
    setHtml($('.b2-prev'), (T.stage === 'play' || fin) && T.prev ? `<div class="pc">${T.prev.map(cardFace).join('')}</div>` : '');
    setHtml($('.b2-pile'), midHtml(fin ? { ...T, stage: 'play' } : T));
  }
  setHtml($('.b2-say'), fin ? '' : sayHtml(T, pub));
  const hand = mine && inPlay(T) ? priv.hand || [] : [];
  ui.quiet = true;
  const key2 = `${T.id}:${T.deal}`;
  const newDeal = ui.dealKey !== key2 && hand.length > 0;
  ui.hand.set(hand, { fresh: newDeal && !redraw });
  if (newDeal) { ui.dealKey = key2; ui.hand.select([]); }
  const turn = myTurn();
  const tk = `${T.id}:${T.tid}:${hand.length}:${turn}`;
  if (tk !== ui.tk) {
    ui.tk = tk;
    ui.hints = [];
    ui.plays = turn && !(T.stage === 'open' && priv.stuck) ? legal(rules(T), hand, T.last, priv.must) : [];
  }
  choose();
  ui.quiet = false;
  document.body.classList.toggle('sh-my-turn', turn || (T.stage === 'call' && T.caller === K.me()));
}

const seatEl = (id) => (id === K.me() ? $('.b2-hand') : $(`.seat[data-pid="${CSS.escape(id)}"]`));
const panOf = (id) => { const r = seatEl(id)?.getBoundingClientRect(); return r ? Math.max(-0.7, Math.min(0.7, ((r.left + r.width / 2) / innerWidth - 0.5) * 1.4)) : 0; };
function events(_, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  const old = ui.ev[T.id];
  ui.ev = { ...ui.ev, [T.id]: T.log.length ? T.log[T.log.length - 1].n : 0 };
  if (fresh) { setMood('play'); setHeat(0.15); if (T.deal === 1 && T.log.length < 3) { sfx.shuffle(); sfx.deal(13); } return; }
  if (old == null) return;
  const evs = T.log.filter((e) => e.n > old).slice(-4);
  for (const e of evs) one(e, T);
  const pT = prev?.tables?.find((x) => x.id === T.id);
  if (myTurn() && pT && (T.open ? pT.stage !== T.stage : pT.turn !== K.me())) { sfx.turn(); buzz(30); }
  const low = Math.min(...Object.values(T.counts));
  setHeat(!inPlay(T) ? 0 : low <= 1 ? 1 : low <= 3 ? 0.7 : low <= 6 ? 0.4 : 0.15);
}
function one(e, T) {
  if (e.k === 'deal') { sfx.shuffle(); sfx.deal(13); if (e.mod) slam(t('mod_' + e.mod), { sub: t(`mod_${e.mod}_d`), color: GOLD, ms: 1500 }); } else if (e.k === 'pass') { sfx.pass(panOf(e.pid)); move(seatEl(e.pid), 'shake'); } else if (e.k === 'clear') sfx.clear();
  else if (e.k === 'show') {
    if (T.stage !== 'show') return;
    const n = $$('.fr').length;
    sfx.card(Math.min(5, e.q + 1), 0);
    for (let i = 0; i < Math.min(n, 8); i++) later(160 + i * 80, () => sfx.card(1, (i % 2 ? 0.5 : -0.5)));
    const tier = e.c.length === 5 ? KINDS[e.kd] || 1 : 0;
    later(260, () => { if (tier) sfx.five(tier); wave('.fw', { color: GOLD, size: 150 + tier * 30 }); burst('.fw', { n: 12 + tier * 8, speed: 7 + tier }); if (tier) shake(0.15 + tier * 0.1); if (e.pid === K.me()) { sfx.turn(); buzz(30); } });
    if (e.q) later(700, () => { const x = seatEl(e.pid); if (x) move(x, 'pop'); });
  } else if (e.k === 'mod') sfx.rule();
  else if (e.k === 'dragon') { sfx.dragon(); slam(t('dragon'), { sub: K.nm(e.pid), color: GOLD, ms: 1800 }); fireworks(3); } else if (e.k === 'play') {
    const els = $$('.b2-pile .cf');
    const from = seatEl(e.pid)?.getBoundingClientRect();
    if (T.stage === 'play' || finale(T)) flyCards(els, from, { gap: e.c.length === 5 ? 45 : 60 });
    const tier = e.c.length === 5 ? KINDS[e.kd] || 1 : 0;
    if (tier) {
      sfx.five(tier);
      later(330, () => { shake(0.18 + tier * 0.12); const p = $('.b2-pile'); wave(p, { color: GOLD, size: 170 + tier * 30 }); burst(p, { n: 14 + tier * 9, speed: 8 + tier }); if (tier >= 4) flash('#ffe7b0', 0.25); buzz(20 + tier * 8); });
      if (tier >= 4 && !e.cut) later(420, () => slam(t('k_' + e.kd), { color: GOLD, ms: 1100 }));
    } else sfx.card(e.c.length, panOf(e.pid));
    if (e.cut) { sfx.cut(); slam(t('cut'), { sub: K.nm(e.pid), color: '#ff7a5a', ms: 1200, tone: 'light' }); }
    const twos = e.c.filter((c) => rk(c) === 12).length;
    if (twos && e.left) { sfx.two(panOf(e.pid)); later(300, () => $$('.b2-pile .cf').forEach((x) => { if (x.querySelector('.ix b')?.textContent === '2') wave(x, { color: GOLD, size: 110 }); })); }
    if (e.left === 1) later(420, () => { sfx.last(); const s = seatEl(e.pid); if (s) { move(s, 'pop'); wave(s, { color: '#ff7a5a', size: 130 }); } if (e.pid !== K.me()) K.toast(`${K.nm(e.pid)}: ${t('oneLeft')}`); });
  } else if (e.k === 'out') {
    const mine = e.pid === K.me();
    document.body.classList.add('lights');
    sfx.out();
    later(780, () => { document.body.classList.remove('lights'); shake(0.5); flash('#ffe7b0', 0.3); wave('.b2-pile', { color: GOLD, size: 260 }); });
    later(1660, () => { slam(mine ? t('winMe') : t('win', { name: K.nm(e.pid) }), { sub: t('pot', { n: e.pot }), color: GOLD, ms: 1100 }); });
    later(2900, () => { sfx.pay(e.pot); T.seats.filter((id) => id !== e.pid).forEach((id) => stream(seatEl(id) || '.b2-pile', mine ? '.b2-bar' : seatEl(e.pid), { n: 5 })); });
    if (mine) later(800, () => burst('.b2-pile', { n: 50, speed: 12 }));
  }
}

function results(pub, { fresh }) {
  clear();
  document.body.classList.remove('sh-my-turn', 'lights');
  const list = K.ranked();
  const tie = list.length > 1 && list[0].score === list[1].score;
  const aw = Object.entries(pub.result.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  const cup = pub.cup;
  setHtml($('#results'), `<div class="res-side">${K.podium(list)}<div class="sh-hero"><h2>${esc(cup ? champText(K, cup) : tie ? t('overTie') : t('overT', { name: K.rawName(list[0]) }))}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(list)}</div>${cup ? `${fansHtml(K, pub.result.fans)}<button class="lc-btn ghost wide" data-action="tree">${esc(t('cu_tree'))}</button><p class="dn">${esc(t('cu_note'))}</p>` : ''}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('p_' + pub.settings.preset);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (list[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}

document.addEventListener('keydown', (e) => {
  if (K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const on = { Enter: 'play', p: 'pass', h: 'hint', s: 'sort' }[e.key];
  if (on && !(e.key === 'Enter' && document.activeElement?.closest('button:not(.hc)'))) { const b = $(`.b2-bar [data-action="${on}"]:not(:disabled)`); if (b) { e.preventDefault(); b.click(); } }
});
K.boot();
