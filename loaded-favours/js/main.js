import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, flash, fireworks, stream, word } from '../../shared/juice.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import { artUrl } from '../../shared/stage.js';
import { waitKey } from '../../shared/tables.js';
import * as R from './rules.js';
import { ROLES, ACTS, ACT_IDS, canAct } from './roles.js';
import { sfx, buzz } from './fx.js';

const GOLD = '#f6e3b0';
const RED = '#ff7a5a';
const ui = { view: null, ev: {}, aim: null, sel: null, keep: [], timers: [], tk: '' };
let K;
const role = (r) => t('r_' + r);
const img = (r) => `<img src="${artUrl('loaded-favours', 'r-' + r)}" alt="" draggable="false">`;
const card = (r, cls = '', name = true) => `<span class="fc ${r} ${cls}">${img(r)}${name ? `<b>${esc(role(r))}</b>` : ''}</span>`;
const back = '<span class="fc bk"><i></i></span>';
const coin = (n) => `<span class="cn">${ic('coin')}<b>${n}</b></span>`;
const PIC = { wages: 'coin', tips: 'gift', favour: 'hand' };
const face = (k) => (ACTS[k].role ? img(ACTS[k].role) : `<span class="ap">${ic(PIC[k])}</span>`);

const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const guide = () => `<div class="gd">${ACT_IDS.map((k) => `<div class="gr"><span class="gp">${face(k)}</span><span><b>${esc(t('a_' + k))}</b><small>${esc(t('d_' + k))}${ACTS[k].role && t('c_' + k) ? ` <em>${esc(t('c_' + k))}</em>` : ''}</small></span></div>`).join('')}</div>`;

const game = {
  id: 'loaded-favours', prefix: 'lf', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hc">${card('singer', '', false)}${back}</span>`, t('h1'), t('h1b')], [card('cashier', '', false), t('h2'), t('h2b')], [card('fixer', 'x', false), t('h3'), t('h3b')], [ic('trophy'), t('h4'), t('h4b')]],
  setup: (s, host) => `<h2>${esc(t('style'))}</h2><div class="modes lfp ${host ? '' : 'ro'}">${R.PRESETS.map((m) => `<button data-set="preset" data-v='"${m}"' class="${s.preset === m ? 'on' : ''}" aria-pressed="${s.preset === m}"><b>${esc(t('p_' + m))}</b><small>${esc(t(`p_${m}_d`))}</small></button>`).join('')}</div>${game.settings(s, host)}<h2>${esc(t('k_rules'))}</h2>${guide()}`,
  formats: () => ({ list: ['boards', 'cup', 'all'], size: R.SIZE, text: { all: 'fa_d' } }),
  settings: (s, host) => `${group(t('rounds'), seg('rounds', R.ROUNDS, s.rounds, (n) => t('roundsN', { n }), host))}${formatRow(['boards', 'cup', 'all'], s.seating, host, R.SIZE)}${group(t('marker'), seg('marker', [true, false], s.marker, (v) => t(v ? 'on' : 'offS'), host), t('marker_d'))}${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}`,
  rulesHtml: () => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul>${guide()}<h3>${esc(t('marker'))}</h3><p>${esc(t('marker_d'))}</p><h3>${esc(t('fm_all'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li>${esc(t('fa_r' + i))}</li>`).join('')}</ul>`,
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => ['end', 'done', 'flip', 'rest'].includes(table()?.stage),
  tick: () => { if (table()?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { ui.timers.forEach(clearTimeout); Object.assign(ui, { view: null, ev: {}, aim: null, sel: null, keep: [], timers: [], tk: '' }); $('#game').innerHTML = ''; },
  describe(e) {
    const name = e.pid && K.nm(e.pid);
    if (e.k === 'deal') return t('l_deal', { n: e.d });
    if (e.k === 'act') return t(e.to ? 'l_actTo' : 'l_act', { name, a: t('a_' + e.a), to: e.to && K.nm(e.to) });
    if (e.k === 'block') return t('l_block', { name, r: role(e.r) });
    if (e.k === 'call') return t(e.ok ? 'l_call1' : 'l_call0', { name, of: K.nm(e.of), r: role(e.r) });
    if (e.k === 'lose') return t(e.dead ? 'l_dead' : 'l_lose', { name, r: role(e.r) });
    if (e.k === 'owe') return t('l_owe', { name, to: K.nm(e.to) });
    if (e.k === 'iou') return t('l_iou', { name, of: K.nm(e.of) });
    if (e.k === 'pay') return e.c ? t('l_pay', { name, n: e.c }) : '';
    if (e.k === 'hit') return t('l_hit', { name, to: K.nm(e.to) });
    if (e.k === 'final') return t('l_final', { n: e.q });
    if (e.k === 'showdown') return t('l_showdown', { n: e.q, d: e.dead });
    return ['stopped', 'swap', 'win', 'sub', 'sit', 'bet'].includes(e.k) ? t('l_' + e.k, { name }) : '';
  },
  render, events, results,
  actions: {
    do: (b) => choose(b.dataset.k), aim: (b) => target(b.dataset.id), unaim: () => { ui.aim = null; ui.sel = null; sfx.ui('tap'); redraw(); },
    pass: () => send('pass'), call: () => send('call'), block: (b) => send('block', { role: b.dataset.r }), iou: () => send('iou'), calls: () => { send('call', { of: ui.sel }); ui.sel = null; },
    losec: (b) => send('lose', { i: Number(b.dataset.i) }), owe: () => send('owe'), ready: () => { K.act('ready'); sfx.ui('tap'); },
    kp: (b) => { const i = Number(b.dataset.i); const n = lives(); sfx.tap(); ui.keep = ui.keep.includes(i) ? ui.keep.filter((x) => x !== i) : [...ui.keep, i].slice(-n); redraw(); },
    keep: () => { if (!send('keep', { idx: ui.keep })) ui.keep = []; },
    hush: () => { K.act('hush', { on: !K.app.priv.hush }); sfx.ui('tap'); },
    tables: () => tablesSheet(), view: (b) => { ui.view = Number(b.dataset.t); K.closeModal(); redraw(); },
  },
};
K = createGame(game);

const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const mineT = () => K.app.pub?.tables?.find((x) => x.seats.includes(K.me()));
const table = () => { const p = K.app.pub; if (!p?.tables) return null; return p.tables.find((x) => x.id === ui.view) || mineT() || p.tables[0]; };
const playing = (T) => T.seats.includes(K.me());
const up = (T, id) => T.cards[id].filter((c) => !c).length;
const priv = () => K.app.priv || {};
const lives = () => (priv().cards || []).filter((c) => !c.up).length;
const redraw = () => K.app.pub && render(K.app.pub, K.app.priv, { redraw: true });
const send = (a, x = {}) => { const e = K.act(a, { tid: table().tid, ...x }); if (!e) { sfx.tap(); buzz(12); } return e; };
const asT = (T) => ({ coins: T.coins, cards: Object.fromEntries(Object.entries(T.cards).map(([id, cs]) => [id, cs.map((r) => ({ r, up: !!r }))])) });
const picking = (T) => playing(T) && lives() > 0 && ((T.stage === 'turn' && T.turn === K.me()) || (T.stage === 'pick' && !priv().picked));
const targets = (T) => T.seats.filter((id) => id !== K.me() && up(T, id));

function choose(k) {
  const T = table();
  if (!picking(T)) return;
  if (!ACTS[k].aim) { ui.aim = null; send('do', { k }); return; }
  const l = targets(T);
  if (l.length === 1) { send('do', { k, to: l[0] }); return; }
  ui.aim = ui.aim === k ? null : k;
  sfx.tap();
  redraw();
}
function target(id) {
  const T = table();
  if (ui.aim) { const k = ui.aim; ui.aim = null; send('do', { k, to: id }); return; }
  if (T.stage === 'calls' && T.wait.includes(K.me())) { ui.sel = ui.sel === id ? null : id; sfx.tap(); redraw(); return; }
  if (betting(T)) { K.act('bet', { id }); sfx.bet(); }
}
const betting = (T) => playing(T) && !lives() && !priv().bet && !['end', 'done'].includes(T.stage) && targets(T).length > 1;
const canTap = (T, id) => id !== K.me() && up(T, id) > 0 && (!!ui.aim || betting(T) || (T.stage === 'calls' && T.wait.includes(K.me()) && T.picks[id] && !!ACTS[T.picks[id].k].role));

function seatHtml(T, id, small) {
  const p = K.P(id);
  const n = up(T, id);
  const pick = T.picks?.[id];
  const on = canTap(T, id);
  const cls = [T.turn === id && n ? 'turn' : '', n ? '' : 'dead', p?.on || p?.bot ? '' : 'off', on ? 'tap' : '', ui.sel === id ? 'sel' : '', T.act?.to === id && ['react', 'block', 'flip', 'lose'].includes(T.stage) ? 'hitme' : '', id === K.me() ? 'me' : '', priv().bet === id ? 'bet' : '', T.show?.hurt[id] ? 'hurt' : ''].join(' ');
  const cards = `<span class="cs">${T.cards[id].map((r) => (r ? card(r, 'up', false) : back)).join('')}</span>`;
  const mark = T.wait.includes(id) ? '<i class="wt"></i>' : '';
  const iou = !small && T.iou[id]?.length ? `<i class="io" title="${esc(t('marker'))}">${ic('pencil')}${T.iou[id].length}</i>` : '';
  const tag = on ? 'button' : 'div';
  return `<${tag} class="seat vt ${cls}" data-pid="${esc(id)}" ${on ? `data-action="aim" data-id="${esc(id)}"` : ''}>${K.av(p, 'xs')}<b class="nm">${esc(K.rawName(p))}</b>${pick && small ? `<span class="pk">${face(pick.k)}</span>` : cards}${coin(T.coins[id])}${mark}${iou}${T.blocks?.[id] && small ? `<span class="pk bl">${img(T.blocks[id])}</span>` : ''}</${tag}>`;
}
function seatsHtml(T) {
  if (T.open) return '';
  const me = T.seats.indexOf(K.me());
  let order = me >= 0 ? T.seats.map((_, i) => T.seats[(me + 1 + i) % T.seats.length]).slice(0, -1) : T.seats;
  if (T.crowd) order = order.filter((id) => up(T, id));
  return order.map((id) => seatHtml(T, id)).join('');
}
const claim = (T, pid, r, line, sub, cls) => `<div class="cl ${cls}"><span class="cp">${ACTS[r] && !ACTS[r].role ? face(r) : card(r, '', false)}</span><div class="cw2"><span class="who">${K.av(K.P(pid), 'xs')}<b>${esc(K.nm(pid))}</b></span><strong>${esc(line)}</strong><small>${sub}</small></div></div>`;
function actClaim(T, cls = '') {
  const a = T.act;
  const A = ACTS[a.k];
  const aim = a.to ? ` <em class="${a.to === K.me() ? 'me' : ''}">${esc(a.to === K.me() ? t('ontoMe') : t('onto', { name: K.nm(a.to) }))}</em>` : '';
  return claim(T, a.pid, a.k, A.role ? t('says', { r: role(A.role) }) : t('does_' + a.k), `${esc(t('d_' + a.k))}${aim}`, cls);
}
function midHtml(T, pub) {
  if (T.stage === 'end' || T.stage === 'done') return endHtml(T, pub);
  if (priv().swap && playing(T)) return swapHtml();
  if (T.stage === 'flip') {
    const f = T.flip;
    return `<div class="fl ${f.ok ? 'ok' : 'no'}"><p class="f0">${esc(t('showing', { by: K.nm(f.by), of: K.nm(f.of) }))}</p><div class="fx"><span class="fi">${back}${f.ok ? card(f.role) : `<span class="fc none ${f.role}">${img(f.role)}</span>`}</span><strong class="st">${esc(t(f.ok ? 'truth' : 'lie'))}</strong></div><p class="f1">${esc(f.ok ? t('truthD', { of: K.nm(f.of), by: K.nm(f.by), r: role(f.role) }) : t('lieD', { of: K.nm(f.of), r: role(f.role) }))}</p></div>`;
  }
  if (T.open) return crowdMid(T);
  if (T.stage === 'lose') return `<div class="bigl"><span>${K.av(K.P(T.lose.pid))}</span><b>${esc(T.lose.pid === K.me() ? t('loseMe') : t('loseOf', { name: K.nm(T.lose.pid) }))}</b></div>`;
  if (T.stage === 'swap') return `<div class="bigl"><span class="hc">${card('dealer', '', false)}</span><b>${esc(t('swapOf', { name: K.nm(T.turn) }))}</b></div>`;
  if (T.act && T.stage !== 'turn') return `<div class="cls ${T.block ? 'two' : ''}">${actClaim(T, T.block ? 'was' : '')}${T.block ? claim(T, T.block.pid, T.block.role, t('stops', { r: role(T.block.role) }), '', 'blk') : ''}</div>`;
  if (T.turn === K.me()) return `<div class="bigl me"><b>${esc(t(ui.aim ? 'aim' : T.coins[K.me()] >= 10 ? 'forced' : 'turnMe'))}</b></div>`;
  return `<div class="bigl"><span>${K.av(K.P(T.turn))}</span><b>${esc(t('turnOf', { name: K.nm(T.turn) }))}</b></div>`;
}
function crowdMid(T) {
  const on = T.seats.filter((id) => up(T, id));
  const me = K.me();
  if (T.stage === 'show') {
    const s = T.show;
    const h = s.hurt[me];
    const line = h ? t('hurt_' + h) : s.gains[me] ? t('gotN', { n: s.gains[me] }) : t('safe');
    const news = s.rows.filter((x) => x.by).sort((a, b) => (b.of === me || b.by.includes(me)) - (a.of === me || a.by.includes(me)));
    const max = $('.ff-phone.ff-land') ? 3 : 5;
    return `<div class="sd"><h3 class="${h ? 'bad' : ''}">${esc(line)}</h3>${news.slice(0, max).map((x, i) => `<div class="sr ${x.ok ? 'ok' : 'no'}" style="--i:${i}">${K.av(K.P(x.of), 'xs')}${card(x.role, '', false)}<span>${esc(t(x.ok ? 'l_call1' : 'l_call0', { name: x.by.length > 1 ? `${K.nm(x.by[0])} +${x.by.length - 1}` : K.nm(x.by[0]), of: K.nm(x.of), r: role(x.role) }))}</span></div>`).join('')}${news.length > max ? `<p>${esc(t('more', { n: news.length - max }))}</p>` : ''}${news.length ? '' : `<p>${esc(t('nobody'))}</p>`}</div>`;
  }
  const list = [...on].sort((a, b) => (b === me) - (a === me) || (T.picks ? (T.picks[b]?.to === me) - (T.picks[a]?.to === me) : 0));
  return `<div class="crowd c${on.length > 28 ? 3 : on.length > 14 ? 2 : 1}">${list.map((id) => seatHtml(T, id, true)).join('')}</div>`;
}
function swapHtml() {
  const l = priv().swap;
  const n = lives();
  return `<div class="sw"><b>${esc(t('keepN', { n }))}</b><div class="swc">${l.map((r, i) => `<button class="kc ${ui.keep.includes(i) ? 'on' : ''}" data-action="kp" data-i="${i}" aria-pressed="${ui.keep.includes(i)}">${card(r)}</button>`).join('')}</div></div>`;
}
function endHtml(T, pub) {
  const r = T.res;
  if (!r) return '';
  return `<div class="ed"><h3>${esc(r.pid === K.me() ? t('winMe') : t('win', { name: K.nm(r.pid) }))}</h3><div class="ec">${r.cards.map((c) => card(c)).join('')}</div><div class="ep">${Object.entries(r.pts).filter(([id]) => K.P(id)).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => `<span>${K.av(K.P(id), 'xs')}<b>+${n}</b></span>`).join('')}</div>${r.fans.length ? `<p>${esc(t('fans', { names: r.fans.slice(0, 4).map(K.nm).join(', ') }))}</p>` : ''}</div>`;
}
function handHtml(T) {
  if (!playing(T)) return `<p class="note">${esc(t('watching', { n: T.id }))}${mineT() ? '' : `<small>${esc(t('seatSoon'))}</small>`}</p>`;
  const cs = priv().cards || [];
  const losing = (T.stage === 'lose' && T.lose.pid === K.me()) || priv().mustLose;
  return `<div class="hd ${losing ? 'pick' : ''}">${cs.map((c, i) => (losing && !c.up ? `<button data-action="losec" data-i="${i}">${card(c.r)}</button>` : card(c.r, c.up ? 'up' : ''))).join('')}</div><div class="pu">${coin(T.coins[K.me()])}${(T.iou[K.me()] || []).length ? `<span class="io big">${ic('pencil')}${T.iou[K.me()].map((id) => K.av(K.P(id), 'xs')).join('')}</span>` : ''}</div>`;
}
function tiles(T) {
  const me = K.me();
  const s = asT(T);
  const have = new Set((priv().cards || []).filter((c) => !c.up).map((c) => c.r));
  const any = targets(T)[0];
  return `<div class="acts">${ACT_IDS.map((k) => { const no = canAct(s, me, k, any); return `<button class="ax ${k} ${ui.aim === k ? 'on' : ''} ${have.has(ACTS[k].role) ? 'have' : ''}" data-action="do" data-k="${k}" title="${esc(t('d_' + k))}" ${no ? 'disabled' : ''}><span class="ai">${face(k)}</span><span class="al"><b>${esc(t('a_' + k))}</b><small>${esc(t('s_' + k))}</small></span></button>`; }).join('')}</div>`;
}
const hushBtn = () => `<button class="hush ${priv().hush ? 'on' : ''}" data-action="hush" aria-pressed="${!!priv().hush}">${ic(priv().hush ? 'check' : 'skip')}<span>${esc(t('hush'))}</span></button>`;
const btn = (cls, a, label, x = '') => `<button class="lc-btn ${cls}" data-action="${a}" ${x}>${label}</button>`;
function barHtml(T, pub) {
  const me = K.me();
  const pv = priv();
  if (!playing(T)) return mineT() ? btn('primary wide', 'view', esc(t('mine')), `data-t="${mineT().id}"`) : pub.tables.length > 1 ? btn('ghost wide', 'tables', esc(t('tables'))) : '';
  if (T.stage === 'end') { const rd = T.ready?.includes(me); return btn('big primary wide', 'ready', esc(rd ? t('nextWait') : t(T.round >= pub.settings.rounds ? 'last' : 'next')), rd ? 'disabled' : ''); }
  if (T.stage === 'done') return `<p class="note">${esc(t('done'))}</p>${pub.tables.length > 1 ? btn('ghost wide', 'tables', esc(t('tables'))) : ''}`;
  if (pv.swap) return btn('big primary wide', 'keep', esc(t('keep')), ui.keep.length === lives() ? '' : 'disabled');
  if (T.stage === 'lose' && T.lose.pid === me) return `<p class="note">${esc(t('loseMe'))}</p>${T.lose.owe ? btn('primary wide owe', 'owe', `${ic('pencil')}<span>${esc(t('owe', { name: K.nm(T.lose.by) }))}</span>`, `title="${esc(t('oweD'))}"`) : ''}`;
  if (pv.mustLose) return `<p class="note">${esc(t('loseMe'))}</p>`;
  if (!lives()) return `<p class="note"><b>${esc(t('outMe'))}</b><small>${esc(pv.bet ? t('betDone', { name: K.nm(pv.bet) }) : betting(T) ? t('bet') : '')}</small></p>`;
  if (picking(T)) return `${T.open ? `<p class="note one">${esc(t(ui.aim ? 'aim' : T.coins[me] >= 10 ? 'forced' : 'pickMe'))}</p>` : ''}${tiles(T)}`;
  if (pv.opt && T.act && ['react', 'block'].includes(T.stage)) {
    const o = pv.opt;
    const b = [];
    if (o.block) b.push(btn('blk', 'block', `<span class="bi">${img(o.block)}</span><span>${esc(t('block', { r: role(o.block) }))}</span>`, `data-r="${o.block}"`));
    if (o.iou) b.push(btn('iou', 'iou', `${ic('pencil')}<span>${esc(t('iou'))}</span>`));
    if (o.call) b.push(btn('danger', 'call', esc(t('call'))));
    b.push(btn(b.length ? 'ghost' : 'primary', 'pass', esc(t(T.stage === 'block' && T.act.pid === me ? 'accept' : 'pass'))));
    return `<div class="rx n${b.length}">${b.join('')}</div>${T.act.to === me || T.act.pid === me ? '' : hushBtn()}`;
  }
  if (T.stage === 'calls' && T.wait.includes(me)) {
    const b = (pv.blocks || []).map((r) => btn('blk', 'block', `<span class="bi">${img(r)}</span><span>${esc(t('block', { r: role(r) }))}</span>`, `data-r="${r}"`));
    if (ui.sel && T.picks[ui.sel]) b.push(btn('danger', 'calls', esc(t('callOne', { name: K.nm(ui.sel), r: role(ACTS[T.picks[ui.sel].k].role) }))));
    b.push(btn(b.length ? 'ghost' : 'primary', 'pass', esc(t('pass'))));
    return `<p class="note one">${esc(t('callsMe'))}</p><div class="rx n${b.length}">${b.join('')}</div>`;
  }
  if (T.stage === 'counter' && T.wait.includes(me) && T.picks[me]) { const by = T.picks[me].to; return `<p class="note one">${esc(t('counterMe', { name: K.nm(by), r: role(T.blocks[by]) }))}</p><div class="rx n2">${btn('danger', 'call', esc(t('call')))}${btn('ghost', 'pass', esc(t('accept')))}</div>`; }
  if (T.open) return `<p class="note">${esc(t(T.stage === 'pick' ? 'picked' : 'callsSet'))}<small>${T.wait.length ? esc(t('waitN', { n: T.wait.length })) : ''}</small></p>`;
  const w = T.wait.filter((id) => id !== me);
  return `<div class="idle">${w.length && T.stage !== 'turn' ? `<span class="wl">${w.slice(0, 5).map((id) => K.av(K.P(id), 'xs')).join('')}</span>` : ''}</div>${pv.hush ? hushBtn() : ''}`;
}
function tablesSheet() {
  const pub = K.app.pub;
  K.modal(`${K.sheetHead(t('tables'))}<div class="tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><span class="tn"><b>${esc(t('table', { n: T.id }))}</b><small>${esc(t('roundN', { n: T.round, m: pub.settings.rounds }))}</small></span><span class="ta">${T.seats.map((id) => `<span class="${up(T, id) ? '' : 'dead'}">${K.av(K.P(id), 'xs')}</span>`).join('')}</span></button>`).join('')}</div>`, { tag: 'tables', wide: true });
}

function render(pub, _, opt = {}) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  if (!$('.lf')) { $('#game')._h = null; $('#game').innerHTML = '<div class="lf"><div class="lf-seats"></div><div class="lf-mid"></div><div class="lf-bar"></div><div class="lf-hand"></div></div>'; }
  const tk = `${T.id}:${T.tid}:${T.stage}`;
  if (tk !== ui.tk) { ui.tk = tk; ui.aim = null; ui.sel = null; ui.keep = []; }
  if (ui.aim && !picking(T)) ui.aim = null;
  const many = pub.tables.length > 1;
  $('#phaseTitle').textContent = T.open ? t('lapN', { n: T.lap }) : T.crowd ? t('finalT') : t('roundN', { n: T.round, m: pub.settings.rounds });
  $('#phaseSub').textContent = T.crowd ? t('finalD', { n: T.seats.filter((id) => up(T, id)).length }) : many ? t('table', { n: T.id }) : `${K.P(K.me())?.score ?? 0}`;
  const mine = playing(T);
  const need = T.wait.includes(K.me());
  $('.lf').className = `lf s-${T.stage} ${T.open ? 'open' : ''} ${mine ? '' : 'watch'} ${need ? 'need' : ''} ${ui.aim || betting(T) ? 'aiming' : ''} n${T.seats.length}`;
  setHtml($('.lf-seats'), seatsHtml(T));
  setHtml($('.lf-mid'), midHtml(T, pub));
  setHtml($('.lf-bar'), barHtml(T, pub));
  setHtml($('.lf-hand'), handHtml(T));
  document.body.classList.toggle('sh-my-turn', need);
  if (opt.redraw) return;
}

const seatEl = (id) => (id === K.me() && !table()?.open ? $('.lf-hand') : $(`.seat[data-pid="${CSS.escape(id)}"]`));
const panOf = (id) => { const r = seatEl(id)?.getBoundingClientRect(); return r ? Math.max(-0.7, Math.min(0.7, ((r.left + r.width / 2) / innerWidth - 0.5) * 1.4)) : 0; };
function events(_, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  const old = ui.ev[T.id];
  ui.ev = { ...ui.ev, [T.id]: T.log.at(-1)?.n || 0 };
  if (fresh) { setMood('play'); setHeat(0.15); if (T.round === 1 && T.log.length < 3) sfx.deal(T.seats.length * 2); return; }
  if (old == null) return;
  for (const e of T.log.filter((x) => x.n > old).slice(-4)) one(e, T);
  const pT = prev?.tables?.find((x) => x.id === T.id);
  if (T.wait.includes(K.me()) && pT && !(pT.wait || []).includes(K.me())) { sfx.turn(); buzz(T.act?.to === K.me() ? [30, 40, 30] : 28); }
  const on = T.seats.filter((id) => up(T, id));
  setHeat(['end', 'done'].includes(T.stage) ? 0 : on.length === 2 ? 1 : T.stage === 'lose' || T.stage === 'flip' ? 0.8 : on.some((id) => T.coins[id] >= 7) ? 0.6 : 0.25);
}
function one(e, T) {
  const me = K.me();
  const pan = e.pid ? panOf(e.pid) : 0;
  if (e.k === 'deal') { sfx.deal(T.seats.length * 2); } else if (e.k === 'act') {
    sfx.act[e.a]?.(pan);
    later(60, () => { const s = seatEl(e.pid); if (s) move(s, 'pop'); if (e.a === 'fixer' || e.a === 'favour') { shake(e.a === 'favour' ? 0.4 : 0.25); if (e.to === me) flash('#b3261a', 0.22); } });
  } else if (e.k === 'block') { sfx.block(pan); shake(0.3); later(90, () => wave('.cl.blk', { color: GOLD, size: 190 })); } else if (e.k === 'stopped') sfx.stopped();
  else if (e.k === 'call') {
    sfx.call(); shake(0.45); flash('#fff1d8', 0.2);
    later(1500, () => {
      if (T.stage !== 'flip') return;
      if (e.ok) { sfx.truth(); wave('.fi', { color: GOLD, size: 240 }); burst('.fi', { n: 26, speed: 9 }); } else { sfx.lie(); shake(0.6); burst('.fi', { n: 34, speed: 11, colors: [RED, '#b3261a', '#f6e3b0'] }); }
      buzz(40);
    });
  } else if (e.k === 'lose') {
    sfx.lose(pan);
    const s = seatEl(e.pid);
    if (s) { move(s, 'shake'); burst(s, { n: 16, speed: 6, colors: [RED, '#7a2016'] }); }
    if (e.dead) { sfx.out(); later(260, () => shake(0.5)); if (!T.open) slam(e.pid === me ? t('outMe') : K.nm(e.pid), { sub: t('r_' + e.r), color: RED, ms: 1300, tone: 'light', rays: false }); }
  } else if (e.k === 'owe') { sfx.owe(); stream(seatEl(e.pid), seatEl(e.to), { n: 1, kind: 'coin' }); if (e.to === me) K.toast(t('l_owe', { name: K.nm(e.pid), to: K.nm(e.to) })); } else if (e.k === 'iou') { sfx.iou(); slam(t('marker'), { sub: t('l_iou', { name: K.nm(e.pid), of: K.nm(e.of) }), color: GOLD, ms: 1500 }); } else if (e.k === 'pay') {
    if (!e.c) return;
    sfx.pay(e.c);
    if (e.from?.length) e.from.forEach((id) => stream(seatEl(id), seatEl(e.pid), { n: 2 })); else stream('.lf-mid', seatEl(e.pid), { n: e.c });
    later(560, () => { const s = seatEl(e.pid); if (s) word(s, `+${e.c}`, { color: GOLD, size: 30, ms: 900 }); });
  } else if (e.k === 'swap') sfx.swap(); else if (e.k === 'bet') sfx.bet(); else if (e.k === 'shown') { sfx.shown(); shake(0.3); } else if (e.k === 'showdown') {
    sfx.call();
    later(700, () => { const h = T.show?.hurt[me]; if (h) { sfx.lie(); shake(0.6); flash('#b3261a', 0.24); } else sfx.truth(); });
  } else if (e.k === 'final') { sfx.final(); slam(t('finalT'), { sub: t('finalD', { n: e.q }), color: GOLD, ms: 2200 }); fireworks(2); } else if (e.k === 'win') {
    const w = e.pid === me;
    if (w) sfx.win(); else sfx.round();
    later(250, () => { slam(w ? t('winMe') : t('win', { name: K.nm(e.pid) }), { color: GOLD, ms: 1500 }); if (w) fireworks(3); else burst('.lf-mid', { n: 30 }); });
  }
}

function results(pub, { fresh }) {
  ui.timers.forEach(clearTimeout);
  document.body.classList.remove('sh-my-turn');
  const list = K.ranked();
  const tie = list.length > 1 && list[0].score === list[1].score;
  const aw = Object.entries(pub.result.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  const cup = pub.cup;
  setHtml($('#results'), `<div class="res-side">${K.podium(list)}<div class="sh-hero"><h2>${esc(cup ? champText(K, cup) : tie ? t('overTie') : t('overT', { name: K.rawName(list[0]) }))}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(list)}</div>${cup ? `${fansHtml(K, pub.result.fans)}<button class="lc-btn ghost wide" data-action="tree">${esc(t('cu_tree'))}</button><p class="dn">${esc(t('cu_note'))}</p>` : ''}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('p_' + pub.settings.preset);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (list[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else if (K.P(K.me())) sfx.lost();
}

document.addEventListener('keydown', (e) => {
  if (K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === 'Escape' && ui.aim) { ui.aim = null; redraw(); return; }
  const n = Number(e.key);
  const b = n ? $$('.lf-bar .ax, .lf-bar .rx button')[n - 1] : null;
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});
for (const r of ROLES) new Image().src = artUrl('loaded-favours', 'r-' + r);
K.boot();
