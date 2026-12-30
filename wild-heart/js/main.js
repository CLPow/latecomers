import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, word, move, shake, flash, fireworks, stream, sparks } from '../../shared/juice.js';
import { face, cardBack, flyCards } from '../../shared/cards.js';
import { crowdHtml, everyone, revealHtml, capOf } from '../../shared/floor.js';
import { waitKey } from '../../shared/tables.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import * as R from './rules.js';
import { RANKS, legal, options, why, think, rk, st, val, wild, joker, TIER } from './combos.js';
import { createFan, cardFace } from './hand.js';
import { sfx, buzz } from './fx.js';

const GOLD = '#f6e3b0';
const TC = ['#e2574f', '#5b9be0'];
const ui = { view: null, hand: null, ev: {}, plays: [], hints: [], hi: -1, timers: [], pileKey: '', tk: '', dealKey: '', quiet: false };
let K;
const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const short = (c) => (joker(c) ? (joker(c) === 2 ? '★' : '☆') : `${'♦♣♥♠'[st(c)]}${RANKS[rk(c)]}`);
const mini = (a) => `<span class="mc" style="--cw:${a.length > 2 ? 28 : 42}px">${a.map((x) => face(x)).join('')}</span>`;
const kname = (k, n) => t('k_' + k, { n });

const game = {
  id: 'wild-heart', prefix: 'wh', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hs">${ic('people')}</span>`, t('h1'), t('h1b')], [mini([{ r: '2', s: 2, mark: 'wild' }]), t('h2'), t('h2b')], [mini([3, 1, 2, 0].map((s) => ({ r: '9', s }))), t('h3'), t('h3b')], ['<span class="hs up">+3</span>', t('h4'), t('h4b')]],
  setup: (s, host) => `<h2>${esc(t('mode'))}</h2><div class="modes whm ${host ? '' : 'ro'}">${R.MODES.map((m) => `<button data-set="mode" data-v='"${m}"' class="${s.mode === m ? 'on' : ''}" aria-pressed="${s.mode === m}"><b>${esc(t('m_' + m))}</b><small>${esc(t(`m_${m}_d`))}</small></button>`).join('')}</div>${game.settings(s, host)}`,
  formats: () => ({ list: ['boards', 'cup', 'all'], text: { all: 'fl_d', cup: 'fl_cup' }, win: 2 }),
  settings: (s, host) => `${formatRow(['boards', 'cup', 'all'], s.seating, host)}${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}${group(t('counts'), seg('counts', [true, false], s.counts, (v) => t(v ? 'on' : 'offS'), host), t('counts_d'))}${group(t('autopass'), seg('autopass', [true, false], s.autopass, (v) => t(v ? 'on' : 'offS'), host), t('autopass_d'))}`,
  rulesHtml: () => `${K.app.pub?.settings.seating === 'all' ? allRules() : ''}<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul><div class="kinds">${KINDS.map(([k, a, n]) => `<div>${mini(a)}<b>${esc(kname(k, n))}</b></div>`).join('')}</div><h3>${esc(t('h3'))}</h3><p>${[['bomb', 4], ['bomb', 5], ['sflush'], ['bomb', '6–10'], ['jokers']].map(([k, n]) => esc(kname(k, n))).join(' ‹ ')}</p><h3>${esc(t('trib'))}</h3><p>${esc(t('tribD'))}. ${esc(t('antiD'))}.</p>`,
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' && pub.stage === 'tables' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => ['end', 'done', 'pay', 'swap', 'show'].includes(rawTable()?.stage) || K.app.pub?.stage === 'seats',
  tick: () => { if (K.app.pub?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { clear(); Object.assign(ui, { fin: null, view: null, hand: null, ev: {}, plays: [], hints: [], hi: -1, pileKey: '', tk: '', dealKey: '' }); $('#game')._h = null; $('#game').innerHTML = ''; },
  describe(e) {
    const name = e.pid && K.nm(e.pid);
    if (e.k === 'deal') return t('l_deal', { n: e.d, r: RANKS[e.L] });
    if (e.k === 'play') return t('l_play', { name, k: kname(e.kd, e.c.length), c: e.c.map(short).join(' ') });
    if (['pass', 'sit', 'wind'].includes(e.k)) return t('l_' + e.k, { name });
    if (e.k === 'show') return e.q ? t('fl_l', { name, n: e.q, k: kname(e.kd, e.c.length) }) : t('fl_l0', { name });
    if (e.k === 'outs') return t('fl_outs', { names: e.ids.map((id) => K.nm(id)).join(', ') });
    if (e.k === 'out') return t('l_out', { name, p: t('p' + e.p) });
    if (e.k === 'pay' || e.k === 'back') return t('l_' + e.k, { name, to: K.nm(e.to), c: short(e.c) });
    if (e.k === 'end') return t('l_end', { t: t((table()?.open ? 'S' : 'T') + e.w), n: e.up });
    return e.k === 'sub' || e.k === 'anti' ? t('l_' + e.k) : '';
  },
  render, events, results,
  actions: {
    play: (b) => doPlay(b.dataset.k), pass: () => { if (K.act('pass', { tid: table().tid })) return; ui.hand.select([]); }, hint: () => hint(), arrange: () => arrange(),
    back: () => { const c = ui.hand.sel[0]; if (c == null) return; K.act('back', { c, tid: table().tid }); }, ready: () => { K.act('ready'); sfx.ui('tap'); },
    sit: (b) => { if (K.pass.on) { swapPass(b); return; } K.act('sit', { tb: Number(b.dataset.t), i: Number(b.dataset.i) }); sfx.seat(); }, mix: () => K.act('mix'), begin: () => K.act('begin'),
    everyone: () => { const T = table(); everyone(K, T, [0, 1].map((k) => [`${t('S' + k)} ${outs(T, k)}/${T.need}`, side(T, k)]), tc(T)); }, tables: () => tablesSheet(), ladder: () => ladderSheet(), view: (b) => { ui.view = Number(b.dataset.t); delete ui.ev[ui.view]; K.closeModal(); ui.pileKey = ''; render(K.app.pub, K.app.priv, { redraw: true }); },
    pk: (b) => { ui.hand.toggle(Number(b.dataset.c)); b.classList.toggle('on'); }, pkall: () => { const cs = $$('.peek [data-c]').map((x) => Number(x.dataset.c)); ui.hand.select([...new Set([...ui.hand.sel, ...cs])]); unpeek(); }, unpeek: () => unpeek(),
  },
};
const f = (r, s, mark = '') => ({ r, s, mark });
const KINDS = [['pair', [f('9', 3), f('9', 0)]], ['triple', [f('9', 3), f('9', 0), f('9', 1)]], ['full', [f('9', 3), f('9', 0), f('9', 1), f('4', 0), f('4', 1)]], ['straight', [f('5', 3), f('6', 0), f('7', 1), f('8', 2), f('9', 3)]], ['tube', [f('5', 3), f('5', 0), f('6', 1), f('6', 2), f('7', 3), f('7', 0)]], ['plate', [f('5', 3), f('5', 0), f('5', 1), f('6', 2), f('6', 3), f('6', 0)]]];
const allRules = () => `<h3>${esc(t('fm_all'))}</h3><ul>${[1, 2, 3, 4, 5].map((i) => `<li>${esc(t('fl_r' + i))}</li>`).join('')}</ul>`;
K = createGame(game);
function swapPass(b) {
  const pub = K.app.pub;
  const at = (id) => { const T = pub.tables.find((x) => x.seats.includes(id)); return { a: 'sit', tb: T.id, i: T.seats.indexOf(id) }; };
  const id = pub.tables.find((x) => x.id === Number(b.dataset.t)).seats[Number(b.dataset.i)];
  sfx.seat();
  if (!pub.tables.some((x) => x.seats.includes(ui.from)) || ui.from === id || K.P(ui.from)?.bot) { ui.from = ui.from === id ? null : id; render(pub, K.app.priv); return; }
  const from = ui.from;
  ui.from = null;
  const to = at(id);
  const back = at(from);
  K.app.host.as(from, to);
  if (!K.P(id)?.bot) K.app.host.as(id, back);
}

const clear = () => { ui.timers.forEach(clearTimeout); ui.timers = []; };
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const mineT = () => K.app.pub?.tables?.find((x) => x.seats.includes(K.me()));
const HOLD = 1700;
const rawTable = () => { const p = K.app.pub; if (!p?.tables || p.stage !== 'tables') return null; return p.tables.find((x) => x.id === ui.view) || mineT() || p.tables[0]; };
const table = () => { const T = rawTable(); return T && ui.fin?.t === T.id && ui.fin.till > Date.now() ? { ...T, stage: 'play', turn: null, fin: true } : T; };
const playing = (T) => T.seats.includes(K.me());
const myTurn = () => { const T = table(); return T?.stage === 'play' ? T.turn === K.me() : T?.stage === 'open' && playing(T) && T.last.pid !== K.me() && T.counts[K.me()] !== 0 && !T.in.includes(K.me()); };
const floor = (T) => T.stage === 'open' || T.stage === 'show';
const inPlay = (T) => T.stage === 'play' || floor(T);
const side = (T, k) => T.seats.filter((id, i) => i % 2 === k);
const outs = (T, k) => side(T, k).filter((id) => T.order.includes(id)).length;
const tc = (T) => (id) => `t${teamOf(T, id)}`;
const dealsOf = () => R.dealsOf(K.app.pub.settings, K.app.pub.cup);
const teamOf = (T, id) => T.seats.indexOf(id) % 2;
const myTeam = (T) => (playing(T) ? teamOf(T, K.me()) : 0);
const givingTo = (T) => (T.stage === 'back' ? T.trib.pays.find((x) => x.to === K.me() && x.back == null) : null);

function build() {
  if ($('.wh')) return;
  $('#game')._h = null;
  $('#game').innerHTML = '<div class="wh"><div class="wh-seats"></div><div class="wh-mid"><div class="wh-info"></div><div class="wh-prev"></div><div class="wh-pile"></div><div class="wh-say"></div></div><div class="wh-bar"></div><div class="wh-hand"></div></div>';
  ui.hand = createFan($('.wh-hand'), { onChange: () => { if (!ui.quiet) sfx.tap(); choose(); }, want, onPeek: peek });
}
function want(have, col) {
  const l = table()?.last;
  if (!myTurn() || !l || joker(col[0])) return 1;
  if (TIER(l)) return l.k === 'bomb' ? col.length : 1;
  return { pair: 2, tube: 2, triple: 3, plate: 3, full: have ? 2 : 3 }[l.k] || 1;
}
function peek(cs) {
  if (cs.length < 2) return;
  unpeek();
  const d = document.createElement('div');
  d.className = 'peek';
  d.innerHTML = `<button class="pk-bg" data-action="unpeek" aria-label="${esc(t('k_close') || '')}"></button><div>${cs.map((c) => `<button data-action="pk" data-c="${c}" class="${ui.hand.sel.includes(c) ? 'on' : ''}">${cardFace(table().L, c)}</button>`).join('')}<button class="lc-btn" data-action="pkall">${esc(t('peekAll'))}</button></div>`;
  $('.wh').append(d);
  sfx.sort();
  buzz(18);
}
const unpeek = () => $('.peek')?.remove();
function choose() {
  const T = table();
  const g = T && givingTo(T);
  if (g) { const ok = new Set(K.app.priv.give || []); const s = ui.hand.sel; if (s.length > 1) { ui.hand.select(s.slice(-1)); return; } ui.hand.dim((c) => ok.has(c)); } else if (myTurn() && T.last) { const ranks = new Set(ui.plays.flatMap((x) => x.cards.map(rk))); ui.hand.dim((c) => ranks.has(rk(c)) || wild(T.L, c)); } else ui.hand.dim(null);
  if (T) bar();
}
function hint() {
  const T = table();
  if (!ui.hints.length) {
    const mt = T.seats[(T.seats.indexOf(K.me()) + 2) % 4];
    const foes = T.seats.filter((id) => (T.open ? teamOf(T, id) !== teamOf(T, K.me()) : id !== K.me() && id !== mt)).map((id) => T.counts[id] ?? 27).filter(Boolean);
    const first = think(T.L, ui.hand.cards, T.last, { mate: T.open ? 27 : T.counts[mt] ?? 27, mateOut: !T.open && T.counts[mt] === 0, foes: foes.length ? foes : [27], byMate: !T.open && T.last?.pid === mt });
    const seen = new Set();
    const rest = ui.plays.slice().sort((a, b) => TIER(a) - TIER(b) || a.cards.filter((c) => wild(T.L, c)).length - b.cards.filter((c) => wild(T.L, c)).length || (T.last ? 0 : b.n - a.n) || a.v - b.v).filter((x) => { const k = x.k + x.v + x.n; if (seen.has(k)) return false; seen.add(k); return true; }).map((x) => x.cards);
    ui.hints = first ? [first, ...rest] : rest;
    ui.hi = -1;
  }
  if (!ui.hints.length) return;
  ui.hi = (ui.hi + 1) % ui.hints.length;
  ui.hand.select(ui.hints[ui.hi]);
}
function arrange() {
  const s = ui.hand.sel;
  sfx.sort();
  if (s.length > 1) { ui.hand.pin(s); return; }
  if (ui.hand.pins.length) { ui.hand.unpin(); bar(); return; }
  const T = table();
  const used = new Set();
  const all = legal(T.L, ui.hand.cards).filter((x) => x.k === 'sflush').sort((a, b) => a.cards.filter((c) => wild(T.L, c)).length - b.cards.filter((c) => wild(T.L, c)).length || b.v - a.v);
  let n = 0;
  for (const x of all) if (x.cards.every((c) => !used.has(c))) { x.cards.forEach((c) => used.add(c)); ui.hand.pin(x.cards); n++; }
  if (!n) K.toast(t('noflush'));
}
function doPlay(k) {
  const T = table();
  const cards = ui.hand.sel;
  if (why(T.L, cards, T.last)) { move($('.wh-bar .primary'), 'shake'); sfx.ui('error'); return; }
  K.act('play', { cards, k, tid: T.tid });
  buzz(16);
}

function shown(L, last) {
  const as = (last.as || []).slice();
  const out = last.cards.filter((c) => !wild(L, c)).map((c) => ({ c, r: rk(c), s: st(c) }));
  for (const c of last.cards.filter((x) => wild(L, x))) { const a = as.shift(); out.push({ c, r: a ? a.r : rk(c), s: a ? a.s : 2, w: true, same: !a }); }
  if (['straight', 'sflush', 'tube', 'plate'].includes(last.k)) { const len = { tube: 3, plate: 2 }[last.k] || 5; const lo = last.v - len + 1; const pos = (x) => (x.r - lo + 13) % 13; out.sort((a, b) => pos(a) - pos(b)); } else if (last.k === 'full') { const n = {}; out.forEach((x) => { n[x.r] = (n[x.r] || 0) + 1; }); out.sort((a, b) => n[b.r] - n[a.r]); }
  return out;
}
const pileHtml = (L, last, cls = '') => `<div class="pc n${last.cards.length} ${cls}">${shown(L, last).map((x) => (x.w ? `<span class="wf" data-w>${face({ r: RANKS[x.r], s: x.s, mark: 'wild' })}<i>♥</i></span>` : cardFace(L, x.c))).join('')}</div>`;
function outsHtml(T) {
  const r = T.res;
  const cap = capOf(4, 6, 14);
  const h = r.won ? t('wonT', { t: t('S' + r.w) }) : r.fall != null ? t('fallT', { t: t('S' + r.fall), r: RANKS[r.to[r.fall]] }) : t('upT', { t: t('S' + r.w), n: r.to[r.w] - r.from[r.w] || r.up });
  const col = (k) => { const ids = r.order.filter((id) => K.P(id) && teamOf(T, id) === k); const more = ids.length > cap ? ids.length - cap + 1 : 0; return `<div class="osd t${k} ${k === r.w ? 'won' : ''}"><b>${esc(t('S' + k))}<em>${r.outs[k]}/${r.need}</em></b><div>${(more ? ids.slice(0, cap - 1) : ids).map((id, i) => `<span class="${id === K.me() ? 'me' : ''}" style="--i:${i}">${K.av(K.P(id), 'xs')}</span>`).join('')}${more ? `<i>+${more}</i>` : ''}</div></div>`; };
  return `<div class="dend all"><h3 class="t${r.w}">${esc(h)}</h3>${ladder(T, r.to, r.tries, 'big')}<div class="osds">${col(0)}${col(1)}</div></div>`;
}
const sidesHtml = (T) => { const a = myTeam(T); return `<button class="sds" data-action="everyone">${[a, 1 - a].map((k, i) => `<span class="sd t${k}"><small>${esc(playing(T) ? t(i ? 'them' : 'us') : t('S' + k))}</small><b>${outs(T, k)}<em>/${T.need}</em></b><i style="--p:${Math.min(1, outs(T, k) / T.need)}"></i></span>`).join('')}</button>`; };
function seatsHtml(T) {
  if (T.open) return crowdHtml(K, T, tc(T));
  const me = T.seats.indexOf(K.me());
  const from = me >= 0 ? me : 0;
  const ids = me >= 0 ? [1, 2, 3].map((i) => T.seats[(from + i) % 4]) : T.seats;
  return ids.map((id, i) => {
    const p = K.P(id);
    const c = T.counts[id];
    const tm = teamOf(T, id);
    const pl = T.order.indexOf(id) + 1;
    const mt = me >= 0 && tm === me % 2;
    return `<div class="seat vt t${tm} p${i} n${ids.length} ${T.turn === id ? 'turn' : ''} ${p?.on || p?.bot ? '' : 'off'} ${c && c <= 3 && T.stage === 'play' ? 'hot' : ''}" data-pid="${esc(id)}">${K.av(p, 'xs')}<div class="nm"><b>${esc(K.rawName(p))}</b><small>${esc(mt ? t('mate') : t('T' + tm))}</small></div>${pl ? `<span class="plc p${pl}">${esc(t('p' + pl))}</span>` : `<span class="cnt" aria-label="${esc(c == null ? t('hidden') : t('count', { n: c }))}">${cardBack}<b>${c ?? '10+'}</b></span>`}${T.did?.[id] === 'pass' && T.stage === 'play' ? `<i class="say">${esc(t('passed'))}</i>` : ''}</div>`;
  }).join('');
}
function infoHtml(T, pub) {
  const a = myTeam(T);
  const long = !dealsOf();
  const lv = (k, lab) => `<span class="lv t${k} ${T.dec === k ? 'dec' : ''}">${esc(lab)}<b>${RANKS[T.lv[k]]}</b>${long && T.tries[k] ? `<em>${'●'.repeat(T.tries[k])}</em>` : ''}</span>`;
  const tree = pub.cup ? `<button class="modc" data-action="tree">${ic('trophy')}<span>${esc(t('cu_tree'))}</span></button>` : '';
  return `${T.open ? sidesHtml(T) : ''}<button class="lads" data-action="ladder">${lv(a, playing(T) ? t('us') : t('T0'))}${lv(1 - a, playing(T) ? t('them') : t('T1'))}</button><span class="wis">${face({ r: RANKS[T.L], s: 2, mark: 'wild' })}<small>${esc(t('wildIs'))}</small></span>${tree}${pub.tables.length > 1 ? `<button class="modc" data-action="tables">${ic('people')}<span>${esc(t('tables'))}</span></button>` : ''}`;
}
function ladder(T, lv, tries, cls = '') {
  return `<div class="ladr ${cls}">${RANKS.map((r, i) => `<span class="${i === 12 ? 'top' : ''}" data-l="${i}"><b>${r}</b>${[0, 1].map((k) => (lv[k] === i ? `<i class="pn t${k}" data-k="${k}"></i>` : '')).join('')}</span>`).join('')}</div>`;
}
function midHtml(T) {
  if (T.trib) {
    const g = givingTo(T);
    if (T.trib.anti) return `<div class="trb anti"><h3>${esc(t('anti'))}</h3><div class="aj">${T.trib.by.length === 1 ? face({ joker: 2 }).repeat(2) : T.trib.by.map((id) => `<span>${K.av(K.P(id), 'xs')}${face({ joker: 2 })}</span>`).join('')}</div><p>${esc(t('antiD'))}</p></div>`;
    const wt = T.trib.pays.find((x) => x.back == null);
    const h = T.stage === 'pay' ? t('trib') : T.stage === 'swap' ? t('swapT') : g ? t('backT') : t('trib');
    const sub = T.stage === 'pay' ? t('tribD') : T.stage === 'swap' ? t('leads', { name: K.nm(T.trib.lead) }) : g ? t('backD', { name: K.nm(g.from) }) : t('backWait', { name: K.nm(wt?.to) });
    return `<div class="trb"><h3>${esc(h)}</h3>${T.trib.pays.map((x, i) => `<div class="tr" style="--i:${i}"><span class="tp">${K.av(K.P(x.from), 'xs')}<b>${esc(K.nm(x.from))}</b></span><span class="tc up">${cardFace(T.L, x.c)}${ic('play')}</span><span class="tc dn">${x.back != null ? cardFace(T.L, x.back) : '<span class="gap"></span>'}${ic('play')}</span><span class="tp">${K.av(K.P(x.to), 'xs')}<b>${esc(K.nm(x.to))}</b></span></div>`).join('')}<p>${esc(sub)}</p></div>`;
  }
  if (T.stage === 'end' || T.stage === 'done') {
    const r = T.res;
    if (!r) return '';
    if (T.open) return outsHtml(T);
    const tn = t('T' + r.w);
    const h = r.won ? t('wonT', { t: tn }) : r.fall != null ? t('fallT', { t: t('T' + r.fall), r: RANKS[r.to[r.fall]] }) : t('upT', { t: tn, n: r.to[r.w] - r.from[r.w] || r.up });
    return `<div class="dend"><h3 class="t${r.w}">${esc(h)}</h3>${ladder(T, r.to, r.tries, 'big')}<div class="ords">${r.order.map((id, i) => `<div class="od t${teamOf(T, id)} ${id === K.me() ? 'me' : ''}" style="--i:${i}"><em>${esc(t('p' + (i + 1)))}</em>${K.av(K.P(id), 'xs')}<b>${esc(K.nm(id))}</b>${r.left[id] ? `<small>${r.left[id].length}</small>` : ''}</div>`).join('')}</div></div>`;
  }
  if (T.stage === 'show') return revealHtml(K, T, { big: (x) => pileHtml(T.L, x), card: (c) => cardFace(T.L, c), cls: tc(T) });
  return T.last ? pileHtml(T.L, T.last) : '<div class="pc none"><span></span></div>';
}
function sayHtml(T) {
  if (T.stage === 'open') return `<b>${esc(kname(T.last.k, T.last.n))}</b> · ${esc(K.nm(T.last.pid))}<span class="rdy">${ic('check')}${T.in.length}/${T.seats.filter((id) => id !== T.last.pid && T.counts[id] !== 0).length}</span>`;
  if (T.stage === 'show') { const x = T.shows[0]; return x ? `<b>${esc(kname(x.k, x.n))}</b> · ${esc(t('fl_top', { name: K.nm(x.pid) }))}` : esc(t('fl_none', { name: K.nm(T.last.pid) })); }
  if (T.stage !== 'play') return T.stage === 'done' && playing(T) ? esc(t('done')) : '';
  if (T.last) return `<b>${esc(kname(T.last.k, T.last.n))}</b> · ${esc(K.nm(T.last.pid))}`;
  return esc(T.turn === K.me() ? t('lead') : t('leadOf', { name: K.nm(T.turn) }));
}
function bar() {
  const T = table();
  const pub = K.app.pub;
  const el = $('.wh-bar');
  if (!T || !el) return;
  const n = dealsOf();
  let h = '';
  let cls = '';
  if (T.fin) { setHtml(el, ''); return; }
  if (!playing(T)) h = `<p class="wh-note">${esc(t('watching', { n: T.id }))}${mineT() || pub.cup?.round > 1 ? '' : `<small>${esc(t('seatSoon'))}</small>`}</p>${mineT() ? `<button class="lc-btn primary one" data-action="view" data-t="${mineT().id}">${esc(t('mine'))}</button>` : ''}`;
  else if (T.stage === 'end') { const rd = T.ready?.includes(K.me()); h = `<button class="lc-btn big primary one" data-action="ready" ${rd ? 'disabled' : ''}>${esc(rd ? t('nextWait') : t(T.res.won || (n && T.deal >= n) ? 'last' : 'next'))}</button>`; } else if (T.stage === 'done') h = pub.tables.length > 1 ? `<button class="lc-btn primary one" data-action="tables">${esc(t('tables'))}</button>` : '';
  else if (givingTo(T)) h = `<button class="lc-btn primary one" data-action="back" ${ui.hand.sel.length === 1 && K.app.priv.give?.includes(ui.hand.sel[0]) ? '' : 'disabled'}>${esc(t('backB'))}</button>`;
  else if (T.counts[K.me()] === 0) h = `<p class="wh-note">${esc(T.open ? t('fl_out') : t('p' + (T.order.indexOf(K.me()) + 1)))}</p>`;
  else {
    const mine = myTurn();
    const sel = ui.hand.sel;
    const no = mine ? why(T.L, sel, T.last) : null;
    const opts = mine && !no ? options(T.L, sel, T.last) : [];
    const stuck = mine && K.app.priv.stuck;
    const arr = sel.length > 1 ? 'group' : ui.hand.pins.length ? 'ungroup' : 'arrange';
    const main = opts.length > 1 ? opts.map((o) => `<button class="lc-btn primary ply" data-action="play" data-k="${o.k}">${esc(kname(o.k, o.n))}</button>`).join('') : `<button class="lc-btn primary ply" data-action="play" data-k="${opts[0]?.k || ''}" ${mine && !no ? '' : 'disabled'}>${esc(stuck ? t('stuck') : !mine ? floor(T) ? t(T.stage === 'show' ? 'fl_show' : T.last.pid === K.me() ? 'fl_led' : K.app.priv.picked?.length ? 'fl_set' : 'passed') : (T.turn ? t('turnOf', { name: K.nm(T.turn) }) : t('play')) : no ? t('why_' + no) : kname(opts[0].k, opts[0].n))}</button>`;
    cls = opts.length > 1 ? 'two' : '';
    h = `<button class="lc-btn srt" data-action="arrange">${esc(t(arr))}</button><button class="lc-btn pas ${stuck ? 'primary' : ''}" data-action="pass" ${mine && T.last ? '' : `disabled${mine ? ` data-why="${esc(t('lead'))}"` : ''}`}>${esc(t(T.open ? 'fl_skip' : 'pass'))}</button><button class="lc-btn hin" data-action="hint" ${mine && ui.plays.length ? '' : 'disabled'}>${esc(t('hint'))}</button>${main}`;
  }
  el.className = `wh-bar ${cls}`;
  setHtml(el, h);
}
function tablesSheet() {
  const pub = K.app.pub;
  K.modal(`${K.sheetHead(t('tables'))}<div class="tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><b>${esc(t('table', { n: T.id }))}</b>${[0, 1].map((k) => `<span class="lv t${k}">${K.av(K.P(T.seats[k]), 'xs')}${K.av(K.P(T.seats[k + 2]), 'xs')}<b>${RANKS[T.lv[k]]}</b></span>`).join('')}</button>`).join('')}</div>`, { tag: 'tables', wide: true });
}
function ladderSheet() {
  const T = table();
  if (!T) return;
  K.modal(`${K.sheetHead(t('ladder'))}${ladder(T, T.lv, T.tries, 'sheet')}<div class="lts">${[0, 1].map((k) => `<p><span class="lv t${k}">${esc(t('T' + k))}<b>${RANKS[T.lv[k]]}</b></span>${esc(K.nm(T.seats[k]))} + ${esc(K.nm(T.seats[k + 2]))}${T.tries[k] ? ` · ${esc(t('tries', { n: T.tries[k] + 1 }))}` : ''}</p>`).join('')}</div><p>${esc(t('h4b'))}</p>`, { tag: 'ladder' });
}
function seatsStage(pub) {
  const host = K.isHost();
  const order = pub.tables.slice().sort((a, b) => b.seats.includes(K.me()) - a.seats.includes(K.me()));
  const ask = Object.entries(pub.asks).find(([, to]) => to === K.me())?.[0];
  const at = ask && pub.tables.flatMap((T) => T.seats.map((id, i) => ({ id, i, t: T.id }))).find((x) => x.id === ask);
  const open = pub.tables[0].open;
  const seat = (T, i) => { const id = T.seats[i]; const p = K.P(id); const me = id === K.me(); return `<button class="ss ${me && !K.pass.on ? 'me' : ''} ${ui.from === id && K.pass.on ? 'me' : ''} ${p?.bot ? 'bot' : ''}" data-action="sit" data-t="${T.id}" data-i="${i}" ${me && !K.pass.on ? 'disabled' : ''}>${K.av(p, 'xs')}<b>${esc(K.rawName(p))}</b>${pub.asks[K.me()] === id ? `<em>${esc(t('asked'))}</em>` : ''}</button>`; };
  const sit = (T, k) => { const ix = T.seats.map((_, i) => i).filter((i) => i % 2 === k); if (!open) return ix.map((i) => seat(T, i)).join(''); const bots = ix.filter((i) => K.P(T.seats[i])?.bot); return ix.filter((i) => !bots.includes(i)).map((i) => seat(T, i)).join('') + (bots.length ? `<button class="ss bts" data-action="sit" data-t="${T.id}" data-i="${bots[0]}" ${T.seats.indexOf(K.me()) % 2 === k ? 'disabled' : ''}>${ic('robot')}<b>${esc(t('fl_bots', { n: bots.length }))}</b></button>` : ''); };
  return `<div class="stg ${pub.tables.length > 1 ? 'many' : ''} ${open ? 'sall' : ''}"><h2>${esc(t(open ? 'fl_seat' : 'seatT'))}</h2><p>${esc(t(K.pass.on ? 'passSeat' : open ? 'fl_seatd' : 'seatD'))}</p><div class="stb">${order.map((T) => `<section>${pub.tables.length > 1 ? `<h3>${esc(t('table', { n: T.id }))}</h3>` : ''}${[0, 1].map((k) => `<div class="pr t${k}"><small>${esc(t((open ? 'S' : 'T') + k))}</small>${sit(T, k)}</div>`).join('')}</section>`).join('')}</div>${at ? `<div class="ask">${esc(t('wants', { name: K.nm(ask) }))}<button class="lc-btn primary" data-action="sit" data-t="${at.t}" data-i="${at.i}">${esc(t('swapB'))}</button></div>` : ''}<div class="sbt">${host ? `<button class="lc-btn" data-action="mix">${esc(t('mix'))}</button><button class="lc-btn primary big" data-action="begin">${esc(t('begin'))}</button>` : `<p>${esc(t('beginWait'))}</p>`}</div></div>`;
}

function render(pub, priv = {}, { redraw } = {}) {
  if (pub.phase !== 'play') return;
  if (pub.stage === 'seats') { $('#phaseTitle').textContent = t('gameName'); $('#phaseSub').textContent = t('m_' + pub.settings.mode); ui.hand = null; setHtml($('#game'), seatsStage(pub)); document.body.classList.toggle('sh-my-turn', K.isHost()); return; }
  build();
  const now = rawTable();
  if (!now) return;
  if (!redraw && ui.ev[now.id] != null && now.stage === 'end' && now.last && now.log.some((e) => e.n > ui.ev[now.id] && e.k === 'end')) { ui.fin = { t: now.id, till: Date.now() + HOLD }; later(HOLD + 20, () => { if (K.app.pub?.phase === 'play' && K.app.pub.stage === 'tables') { render(K.app.pub, K.app.priv, { redraw: true }); if (rawTable()?.id === now.id && rawTable().stage === 'end') endFx(rawTable()); } }); }
  const T = table();
  const mine = playing(T);
  const n = dealsOf();
  $('#phaseTitle').textContent = n ? t('dealOf', { n: T.deal, m: n }) : t('dealN', { n: T.deal });
  $('#phaseSub').textContent = pub.tables.length > 1 ? t('table', { n: T.id }) : t('m_' + pub.settings.mode);
  const noHand = !mine || T.fin || ['end', 'done'].includes(T.stage) || !(priv.hand || []).length;
  $('.wh').className = `wh ${T.open ? 'opn' : ''} s-${T.stage} ${T.fin ? 'hold' : ''} ${mine ? '' : 'watch'} ${noHand ? 'nohand' : ''} ${pub.tables.length > 1 ? 'many' : ''}`;
  setHtml($('.wh-seats'), seatsHtml(T));
  setHtml($('.wh-info'), infoHtml(T, pub));
  const pk = `${T.id}:${T.stage}:${T.shows?.length}:${T.last ? T.last.cards.join() : ''}:${T.trib ? T.trib.pays.map((x) => x.back).join() : ''}:${T.deal}`;
  if (pk !== ui.pileKey || redraw) {
    const was = ui.lastSeen;
    ui.pileKey = pk;
    setHtml($('.wh-prev'), T.stage === 'play' && T.last && was && was.t === T.id && was.l !== T.last ? pileHtml(T.L, was.l) : '');
    setHtml($('.wh-pile'), midHtml(T));
    ui.lastSeen = T.last ? { t: T.id, l: T.last } : null;
  }
  setHtml($('.wh-say'), sayHtml(T));
  const hand = noHand ? [] : priv.hand;
  ui.quiet = true;
  const dk = `${T.id}:${T.deal}`;
  const newDeal = ui.dealKey !== dk && hand.length > 0;
  const added = ui.hand.set(hand, T.L, { fresh: newDeal && !redraw });
  if (newDeal) { ui.dealKey = dk; ui.hand.select([]); } else if (added.length && added.length < 3) added.forEach((c) => later(60, () => ui.hand.el(c)?.classList.add('got')));
  const turn = myTurn();
  const tk = `${T.id}:${T.tid}:${hand.length}:${turn}`;
  if (tk !== ui.tk) { ui.tk = tk; ui.hints = []; ui.plays = turn && !(T.stage === 'open' && priv.stuck) ? legal(T.L, hand, T.last) : []; }
  choose();
  ui.quiet = false;
  if (!inPlay(T)) unpeek();
  document.body.classList.toggle('sh-my-turn', turn || !!givingTo(T));
}

const seatEl = (id) => (id === K.me() ? $('.wh-hand') : $(`.wh .seat[data-pid="${CSS.escape(id)}"]`));
const panOf = (id) => { const r = seatEl(id)?.getBoundingClientRect(); return r ? Math.max(-0.7, Math.min(0.7, ((r.left + r.width / 2) / innerWidth - 0.5) * 1.4)) : 0; };
function events(_, pub, { fresh, prev }) {
  if (pub.phase !== 'play' || pub.stage !== 'tables') return;
  const T = table();
  if (!T) return;
  const old = ui.ev[T.id];
  ui.ev = { ...ui.ev, [T.id]: T.log.length ? T.log[T.log.length - 1].n : 0 };
  if (fresh) { setMood('play'); setHeat(0.15); return; }
  const evs = T.log.filter((e) => e.n > (old ?? (T.deal === 1 && T.log.length < 3 ? 0 : 1e9))).slice(-5);
  for (const e of evs) one(e, T);
  const pT = prev?.tables?.find((x) => x.id === T.id);
  if (myTurn() && pT && (T.open ? pT.stage !== T.stage : pT.turn !== K.me())) { sfx.turn(); buzz(30); }
  const low = Math.min(...Object.values(T.counts).filter((x) => x));
  if (T.open) { setHeat(!inPlay(T) ? 0 : Math.min(1, 0.15 + Math.max(outs(T, 0), outs(T, 1)) / T.need)); return; }
  setHeat(T.stage !== 'play' ? 0 : low <= 4 ? 1 : low <= 9 ? 0.7 : T.counts && low <= 15 ? 0.4 : 0.15);
}
function one(e, T) {
  if (e.k === 'deal') sfx.deal(); else if (e.k === 'pass') { sfx.pass(panOf(e.pid)); move(seatEl(e.pid), 'shake'); } else if (e.k === 'clear') sfx.clear();
  else if (e.k === 'wind') { sfx.wind(); later(200, () => word('.wh-pile', t('wind'), { color: GOLD, size: 36, ms: 1500 })); } else if (e.k === 'pay' || e.k === 'back') {
    const i = T.trib?.pays.findIndex((x) => (e.k === 'pay' ? x.from : x.to) === e.pid) ?? -1;
    later(i * 260, () => { sfx.pay(); const c = $$('.tr')[i]?.querySelector(e.k === 'pay' ? '.tc.up .cf' : '.tc.dn .cf'); const r = seatEl(e.pid)?.getBoundingClientRect(); if (c && r) flyCards([c], r); if (c) later(320, () => wave(c, { color: GOLD, size: 110 })); });
  } else if (e.k === 'anti') { sfx.anti(); later(250, () => { shake(0.5); flash('#ffb0a0', 0.25); $$('.aj .cf').forEach((c) => burst(c, { n: 22, speed: 9, colors: ['#e2574f', '#ffe3b0', '#fff'] })); }); } else if (e.k === 'play') playFx(e, T);
  else if (e.k === 'show') {
    if (T.stage !== 'show') return;
    sfx.card(Math.min(6, e.q + 1), 0);
    const tier = TIER({ k: e.kd, n: e.c.length });
    const bombs = T.shows.filter((x) => TIER(x)).length;
    later(260, () => { wave('.fw', { color: GOLD, size: 160 }); burst('.fw', { n: 14, speed: 7 }); if (e.kd === 'jokers') { sfx.king(); slam(t('k_jokers'), { sub: K.nm(e.pid), color: GOLD, ms: 2000 }); shake(0.8); fireworks(3); } else if (tier) { sfx.bomb(tier); shake(Math.min(0.9, 0.2 + tier * 0.08)); burst('.fw', { n: 20 + tier * 6, speed: 9, colors: ['#ff7a3a', '#ffd27a', '#fff3d0'] }); buzz(20 + tier * 7); } else if (e.pid === K.me()) sfx.turn(); });
    if (bombs > 1) later(900, () => word('.wh-pile', t('fl_boom', { n: bombs }), { color: '#ffb060', size: 38, ms: 1500 }));
  } else if (e.k === 'outs') later(1150, () => { sfx.out(1); e.ids.slice(0, 6).forEach((id, i) => { const s = seatEl(id); if (s) burst(s, { n: 18, speed: 9 }); if (id === K.me()) word('.wh-pile', t('fl_out'), { color: GOLD, size: 40, ms: 1600 }); }); $$('.sd').forEach((x) => move(x, 'pop')); });
  else if (e.k === 'out') {
    later(e.p === 1 ? 700 : 350, () => { sfx.out(e.p); const s = seatEl(e.pid); if (s) { burst(s, { n: e.p === 1 ? 40 : 16, speed: 10 }); word(e.pid === K.me() ? '.wh-pile' : s, t('p' + e.p), { color: GOLD, size: 44, ms: 1700 }); } if (e.p === 1) flash('#ffe7b0', 0.25); });
  } else if (e.k === 'end' && !T.fin) endFx(T);
}
function playFx(e, T) {
  const onPile = T.last?.cards.join() === e.c.join();
  const tier = TIER({ k: e.kd, n: e.c.length });
  if (onPile) {
    flyCards($$('.wh-pile .pc > *'), seatEl(e.pid)?.getBoundingClientRect(), { gap: 38 });
    const ws = $$('.wh-pile .wf').filter(() => e.as?.length);
    if (ws.length) {
      sfx.wild();
      ws.forEach((w, i) => {
        w.classList.add('turning');
        w.style.setProperty('--d', `${330 + e.c.length * 30 + i * 160}ms`);
        w.insertAdjacentHTML('beforeend', `<span class="was">${face({ r: RANKS[T.L], s: 2, mark: 'wild' })}</span>`);
        later(620 + e.c.length * 30 + i * 160, () => { burst(w, { n: 16, speed: 6, colors: ['#ff5a5a', '#ffd3a0', '#fff'] }); wave(w, { color: '#ff6a6a', size: 130 }); });
      });
    }
  }
  if (e.kd === 'jokers') {
    sfx.king();
    document.body.classList.add('lights');
    later(900, () => { document.body.classList.remove('lights'); slam(t('k_jokers'), { sub: K.nm(e.pid), color: GOLD, ms: 2200 }); shake(1); flash('#fff0c0', 0.45); fireworks(4); burst('.wh-pile', { n: 60, speed: 14 }); });
    buzz([60, 40, 60, 40, 160]);
  } else if (tier) {
    sfx.bomb(tier);
    later(300, () => { shake(Math.min(0.9, 0.2 + tier * 0.08)); wave('.wh-pile', { color: '#ff9a4a', size: 170 + tier * 26 }); burst('.wh-pile', { n: 18 + tier * 6, speed: 8 + tier * 0.6, colors: ['#ff7a3a', '#ffd27a', '#fff3d0'] }); if (tier > 5) { flash('#ffb060', 0.25); sparks('.wh-pile', { n: 24 }); } });
    buzz(20 + tier * 7);
  } else sfx.card(e.c.length, panOf(e.pid));
  if (e.left === 1) later(420, () => { sfx.last(); const s = seatEl(e.pid); if (s && e.pid !== K.me()) { move(s, 'pop'); word(s, t('oneLeft'), { color: '#ffb09a', size: 24, ms: 1500 }); } });
}
function endFx(T) {
  const r = T.res;
  if (!r) return;
  setHeat(0);
  const k = r.fall ?? r.w;
  const pn = $(`.dend .pn[data-k="${k}"]`);
  const cell = (i) => $(`.dend .ladr [data-l="${i}"]`);
  if (pn && r.from[k] !== r.to[k]) {
    const path = [];
    for (let l = r.from[k]; l !== r.to[k]; l += Math.sign(r.to[k] - r.from[k])) path.push(l);
    path.push(r.to[k]);
    const pts = path.length > 5 ? [path[0], path[path.length - 1]] : path;
    const home = cell(r.to[k]).getBoundingClientRect();
    const off = pts.map((l) => { const c = cell(l).getBoundingClientRect(); return [c.left - home.left, c.top - home.top]; });
    const fr = off.flatMap(([x, y], l) => [...(l ? [{ transform: `translate(${(x + off[l - 1][0]) / 2}px, ${(y + off[l - 1][1]) / 2 - 24}px) scale(1.3)` }] : []), { transform: `translate(${x}px, ${y}px)` }]);
    pn.animate(fr, { duration: 420 * (pts.length - 1), delay: 1100, easing: 'linear', fill: 'backwards' });
    pts.slice(1).forEach((i, j) => later(1100 + 420 * (j + 1), () => { sfx.step(j); wave(cell(i), { color: TC[k], size: 90 }); move(cell(i), 'pop'); buzz(18); }));
  }
  const good = playing(T) && teamOf(T, K.me()) === r.w;
  later(1300 + 420 * Math.min(4, Math.abs(r.to[r.w] - r.from[r.w])), () => { if (good || !playing(T)) { sfx.win(); burst('.dend h3', { n: 40, speed: 11 }); if (r.up === 3 || r.won) fireworks(r.won ? 6 : 2); } else sfx.lose(); });
}

function results(pub, { fresh }) {
  clear();
  document.body.classList.remove('sh-my-turn', 'lights');
  const list = K.ranked();
  const tb = pub.result.tables;
  const my = tb.find((x) => x.seats.includes(K.me()));
  const main = my || tb[0];
  const w = [main.seats[main.win], main.seats[main.win + 2]].map((id) => K.P(id));
  const aw = Object.entries(pub.result.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  const tl = tb.length > 1 ? `<div class="tbs">${tb.map((x) => `<div class="tw"><b>${esc(t('winners', { n: x.id }))}</b>${[x.win, 1 - x.win].map((k, i) => `<span class="lv t${k} ${i ? 'lost' : ''}">${K.av(K.P(x.seats[k]), 'xs')}${K.av(K.P(x.seats[k + 2]), 'xs')}<b>${RANKS[x.lv[k]]}</b></span>`).join('')}</div>`).join('')}</div>` : '';
  const cup = pub.cup;
  const won = main.open ? main.seats.filter((id, i) => i % 2 === main.win && K.P(id)) : [];
  const cap = capOf(8, 10, 20);
  const head = main.open ? t('overS', { t: t('S' + main.win) }) : cup ? champText(K, cup) : t('overT', { a: K.rawName(w[0]), b: K.rawName(w[1]) });
  setHtml($('#results'), `<div class="res-side">${main.open ? `<div class="crw t${main.win}">${won.slice(0, won.length > cap ? cap - 1 : cap).map((id) => K.av(K.P(id), 'xs')).join('')}${won.length > cap ? `<b>+${won.length - cap + 1}</b>` : ''}</div>` : `<div class="duo t${main.win}">${K.av(w[0])}<i>♥</i>${K.av(w[1])}</div>`}<div class="fin"><span class="lv t${main.win}"><b>${RANKS[main.lv[main.win]]}</b></span><span class="lv lost t${1 - main.win}"><b>${RANKS[main.lv[1 - main.win]]}</b></span></div><div class="sh-hero"><h2>${esc(head)}</h2></div>${K.againBtns()}</div><div class="scroll">${tl}${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card"><h3 class="bh">${esc(t(cup ? 'cu_tree' : 'steps'))}</h3>${K.boardHtml(list)}</div>${cup ? `${fansHtml(K, pub.result.fans)}<button class="lc-btn ghost wide" data-action="tree">${esc(t('cu_tree'))}</button><p class="dn">${esc(t('cu_note'))}</p>` : ''}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('m_' + pub.settings.mode);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (!my || w.some((p) => p?.id === K.me()) || won.includes(K.me())) { sfx.win(); fireworks(4); } else sfx.lose();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') unpeek();
  if (K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const on = { Enter: 'play', p: 'pass', h: 'hint', s: 'arrange' }[e.key];
  if (on && !(e.key === 'Enter' && document.activeElement?.closest('button:not(.hc)'))) { const b = $(`.wh-bar [data-action="${on}"]:not(:disabled)`); if (b) { e.preventDefault(); b.click(); } }
});
K.boot();
