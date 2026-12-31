import './strings.js';
import { createGame, $, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, smoke, fireworks } from '../../shared/juice.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import { waitKey } from '../../shared/tables.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const die = (n, cls = '', style = '') => `<i class="die d${n} ${cls}" ${style ? `style="${style}"` : ''}>${Array.from({ length: 9 }, (_, i) => `<u${PIPS[n].includes(i) ? ' class="p"' : ''}></u>`).join('')}</i>`;
const CUP = '<svg class="cup" viewBox="0 0 64 60" aria-hidden="true"><path fill="#5b2c12" d="M14 4h36l9 47H5z"/><path fill="#7d4320" d="M14 4h13l-4 47H5z"/><path fill="#33160a" d="M50 4l9 47H48L42 4z"/><path fill="#e0a94a" d="M6.500 43h51l1.500 8H5zM13 9h38l.8 4H12.200z"/><ellipse cx="32" cy="51" rx="27" ry="4.500" fill="#b97f2c"/><ellipse cx="32" cy="4.500" rx="18" ry="2.500" fill="#8f5128"/></svg>';
const ui = { view: null, ev: {}, key: '', q: 0, f: 0, z: false, shut: false, no: '', liftKey: '' };
const T0 = clockwork();
let K;

const rulesNow = (st) => t('s_' + st.ones);
const sayText = (b) => t(b.z ? 'sayZ' : 'say', b);
const game = {
  id: 'liars-dice', prefix: 'ld', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="ld-h1">${die(4)}${die(1)}${die(4)}</span>`, t('h1'), t('h1b')], [`<span class="ld-h2"><b>7</b><em>×</em>${die(4)}</span>`, t('h2'), t('h2b')], [`<span class="ld-h3">${CUP}</span>`, t('h3'), t('h3b')], [`<span class="ld-h4">${ic('crown')}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => `${formatRow(R.SEATING, st.seating, host, R.SIZE)}${opt(t('set_ones'), t('r_' + st.ones), 'ones', R.ONES, st.ones, (v) => t('o_' + v), host)}${opt(t('set_dice'), '', 'dice', R.DICE, st.dice, (n) => t('dice_n', { n }), host)}${opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host)}`,
  rulesHtml: (st = { ones: 'wild' }) => `${rulesList(4)}<h3>${esc(t('set_ones'))}</h3><p>${esc(t('r_' + st.ones))}</p><h3>${esc(t('fm_all'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li>${esc(t('all_' + i))}</li>`).join('')}</ul>`,
  formats: () => ({ list: R.SEATING, size: R.SIZE, text: { all: 'all_d' } }),
  clock: () => { const x = table(); return x?.time ? { left: x.time, dur: x.dur } : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table(pub)?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => ['lift', 'done'].includes(table()?.stage),
  tick: () => { if (K.app.pub?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { T0.clear(); Object.assign(ui, { view: null, ev: {}, key: '', q: 0, f: 0, z: false, shut: false, no: '', liftKey: '' }); },
  describe(e) {
    const name = e.pid && K.nm(e.pid);
    if (e.k === 'claim') return t('lg_claim', { name, c: sayText(e) });
    if (e.k === 'lift') return t('lg_lift', { c: e.c, r: t(e.ok ? 'isTrue' : 'isLie') });
    return ['roll', 'out', 'win', 'sub'].includes(e.k) ? t('lg_' + e.k, { name, q: e.q }) : '';
  },
  render, events, results,
  actions: {
    less: () => step(-1), more: () => step(1),
    face: (b) => { ui.f = Number(b.dataset.f); ui.q = 0; sfx.tap(); redo(); },
    zhai: () => { ui.z = !ui.z; ui.q = 0; sfx.tap(); redo(); },
    claim: () => { const x = table(); if (!K.act('claim', { q: ui.q, f: ui.f, z: ui.z, tid: x.tid })) { sfx.claim(); buzz(20); } },
    call: () => { if (!K.act('call', { tid: table().tid })) buzz([40, 30, 60]); },
    pick: (b) => { if (K.act('pick', { v: Number(b.dataset.v), tid: table().tid })) return; sfx.pick(); buzz(20); move(b, 'pop'); },
    peek: () => { ui.shut = !ui.shut; sfx.peek(); redo(); },
    view: (b) => { ui.view = Number(b.dataset.t); T0.clear(); ui.liftKey = ''; K.closeModal(); if (K.app.pub?.tables) { delete ui.ev[ui.view]; redo(); } },
  },
};
K = createGame(game);

const redo = () => render(K.app.pub, K.app.priv, { redraw: true });
const mineOf = (pub) => pub?.tables?.find((x) => x.seats.includes(K.me()));
function table(pub = K.app.pub) { return pub?.tables ? pub.tables.find((x) => x.id === ui.view) || mineOf(pub) || pub.tables[0] : null; }
const rangeOf = (x, f, z) => R.range({ total: x.total, bid: x.bid, all: x.all, ones: K.app.pub.settings.ones }, f, z);
const passing = () => K.pass.on && K.app.pub?.pass?.length > 1;
const canSee = (pub) => !passing() || pub.wait.includes(K.me());

function tidy(x) {
  const key = `${K.me()}:${x.id}:${x.tid}`;
  if (ui.key !== key) { ui.key = key; ui.q = 0; ui.z = !!x.bid?.z; ui.f = 0; }
  const ok = (f, z) => rangeOf(x, f, z);
  if (!ui.f || !ok(ui.f, ui.z)) {
    const own = (K.app.priv?.dice || []).filter((d) => ok(d, ui.z));
    const want = x.bid && ok(x.bid.f, ui.z) ? x.bid.f : own.sort((a, b) => own.filter((d) => d === b).length - own.filter((d) => d === a).length)[0];
    ui.f = want || [2, 3, 4, 5, 6, 1].find((f) => ok(f, ui.z)) || 0;
    if (!ui.f && [1, 2, 3, 4, 5, 6].some((f) => ok(f, !ui.z))) { ui.z = !ui.z; ui.f = [6, 5, 4, 3, 2, 1].find((f) => ok(f, ui.z)); }
    ui.q = 0;
  }
  const r = ui.f ? ok(ui.f, ui.z) : null;
  if (r) ui.q = Math.max(r[0], Math.min(r[1], ui.q || r[0]));
  return r;
}
function step(d) { ui.q += d; sfx.tap(); redo(); }

function build() {
  if ($('.ld')) return;
  $('#game').innerHTML = '<div class="ld"><div class="ld-rim"></div><div class="ld-mid"></div><div class="ld-own"></div><div class="ld-act"></div><div class="ld-lift"></div></div>';
}
function rimHtml(pub, x) {
  const list = x.seats.map((id) => K.P(id)).filter(Boolean);
  if (x.all) return `<div class="crew">${K.crew($('.ld-rim'), { sort: (a, b) => (b.id === x.pid) - (a.id === x.pid) || (x.left[b.id] || 0) - (x.left[a.id] || 0), sub: (p) => x.left[p.id] ?? '–', cls: (p) => `${p.id === x.pid ? 'op' : ''} ${x.left[p.id] ? '' : 'off'}`, badge: (p) => (x.done?.includes(p.id) ? `<i class="ok">${ic('check')}</i>` : '') })}</div>`;
  const me = K.me();
  const at = x.seats.indexOf(me);
  const order = at < 0 || K.app.screen ? list : [...x.seats.slice(at + 1), ...x.seats.slice(0, at)].map((id) => K.P(id)).filter(Boolean);
  return order.map((p) => `<div class="st vt ${x.pid === p.id && x.stage === 'claim' ? 'turn' : ''} ${x.left[p.id] ? '' : 'gone'} ${x.bid?.pid === p.id ? 'bid' : ''} ${p.on || p.bot ? '' : 'off'}" data-pid="${esc(p.id)}">${K.av(p, 'xs')}<b>${esc(K.nm(p.id))}</b><span class="pips">${Array.from({ length: pub.settings.dice }, (_, i) => `<i class="${i < x.left[p.id] ? 'on' : ''}"></i>`).join('')}</span></div>`).join('');
}
function sideHtml(pub, x) {
  const other = pub.tables.length > 1 ? pub.tables[(pub.tables.indexOf(x) + 1) % pub.tables.length] : null;
  return `${pub.cup ? `<button class="sh-icon" data-action="tree" aria-label="${esc(t('cu_tree'))}">${ic('trophy')}</button>` : ''}${other ? `<button class="sh-icon" data-action="view" data-t="${other.id}" aria-label="${esc(t('nextTable'))}">${ic('people')}</button>` : ''}`;
}
function midHtml(pub, x) {
  const side = `<div class="sd">${sideHtml(pub, x)}</div>`;
  if (x.stage === 'done') return `${side}<div class="now"><h2>${esc(x.win.includes(K.me()) && !passing() ? t('youWin') : t('winT', { name: K.rawName(K.P(x.win[0])) }))}</h2>${pub.tables.length > 1 ? `<p>${esc(t('done'))}</p>` : ''}</div>`;
  const b = x.bid;
  if (!b) {
    const all = x.all && R.room(x.total, false, pub.settings.ones);
    return `${side}<div class="now rule"><p class="rl">${esc(rulesNow(pub.settings))}</p><h2>${esc(x.all ? t('leastAll', { a: all[0], b: all[1] }) : t('least', { n: R.opening(x.total) }))}</h2><p>${esc(t(x.all ? 'totalAll' : 'total', { n: x.total }))}</p></div>`;
  }
  const p = K.P(b.pid);
  const old = x.bids.slice(0, -1).slice(-3);
  return `${side}<div class="now"><div class="old">${old.map((o) => `<span>${o.q}×${die(o.f)}${o.z ? `<em>${esc(t('zhai'))}</em>` : ''}</span>`).join('')}</div><div class="bidc" data-tid="${x.tid}"><b>${b.q}</b><em>×</em>${die(b.f)}${b.z ? `<strong>${esc(t('zhai'))}</strong>` : ''}</div><p>${K.av(p, 'xs')}<span>${esc(t('by', { name: K.nm(b.pid) }))}</span></p></div>`;
}
function ownHtml(pub, priv, x) {
  if (!priv.dice || x.stage === 'done' || K.app.screen) return '';
  const see = canSee(pub);
  const b = x.bid;
  const lit = (d) => b && R.hits([d], b.f, b.z, pub.settings.ones);
  return `<button class="tray ${ui.shut || !see ? 'shut' : ''}" data-action="peek" aria-label="${esc(t('peek'))}">${see ? `<span class="ds">${priv.dice.map((d, i) => die(d, lit(d) ? 'm' : '', `--i:${i}`)).join('')}</span>` : ''}<span class="lid">${CUP}</span></button>`;
}
function makerHtml(pub, x) {
  const r = tidy(x);
  const z = pub.settings.ones === 'zhai';
  const strict = R.strict(ui.f, ui.z, pub.settings.ones);
  const call = x.bid && !x.all ? `<button class="lc-btn big danger" data-action="call">${esc(t('call'))}</button>` : '';
  if (!r) return `<div class="mk"><div class="go">${call}</div></div>`;
  return `<div class="mk"><div class="qt"><button class="lc-btn" data-action="less" aria-label="−" ${ui.q <= r[0] ? 'disabled' : ''}>−</button><div class="q"><b>${ui.q}</b><em>×</em>${die(ui.f)}</div><button class="lc-btn" data-action="more" aria-label="+" ${ui.q >= r[1] ? 'disabled' : ''}>+</button>${z ? `<button class="lc-btn zh ${strict ? 'on' : ''}" data-action="zhai" aria-pressed="${strict}" ${ui.f === 1 ? 'disabled' : ''}>${esc(t('zhai'))}</button>` : ''}</div>
    <div class="fc">${[1, 2, 3, 4, 5, 6].map((f) => `<button data-action="face" data-f="${f}" class="${f === ui.f ? 'on' : ''}" aria-pressed="${f === ui.f}" aria-label="${f}" ${rangeOf(x, f, ui.z) ? '' : 'disabled'}>${die(f)}</button>`).join('')}</div>
    <div class="go">${call}<button class="lc-btn big primary" data-action="claim">${esc(t('claim'))} ${esc(sayText({ q: ui.q, f: ui.f, z: strict }))}</button></div></div>`;
}
function actHtml(pub, priv, x) {
  const me = K.me();
  const mine = x.seats.includes(me);
  const note = (a, b) => `<p class="q-say big"><span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></p>`;
  if (x.stage === 'done') return '';
  if (x.stage === 'claim') {
    if (x.pid === me && !K.app.screen) return makerHtml(pub, x);
    return note(t(x.all ? 'waitAll' : 'wait', { name: K.nm(x.pid) }), mine && !x.left[me] ? t('youOut') : !mine && K.P(me) ? t('watch') : '');
  }
  if (x.stage !== 'pick') return '';
  const left = x.seats.filter((id) => x.left[id] > 0 && id !== x.pid && !x.done.includes(id)).length;
  if (!priv.dice || x.pid === me || K.app.screen) return note(x.pid === me ? t('yourClaim') : t('isIt', { name: K.nm(x.pid) }), t('stillN', { n: left }));
  const b = (v, k) => `<button class="bl v${v} ${priv.pick === v ? 'on' : ''}" data-action="pick" data-v="${v}" aria-pressed="${priv.pick === v}"><b>${esc(t(k))}</b><small>${esc(t(k + 'D'))}</small></button>`;
  return `<div class="pk"><p class="q-say">${esc(priv.pick == null ? t('isIt', { name: K.nm(x.pid) }) : `${t('picked')} · ${t('stillN', { n: left })}`)}</p><div>${b(1, 'believe')}${b(0, 'liar')}</div></div>`;
}

function lossText(sh) {
  const me = K.me();
  const out = [];
  const mine = !passing() && !K.app.screen;
  if (mine && sh.lose.includes(me)) out.push(t('youLose'));
  if (sh.lose.length === 1 && !(mine && sh.lose[0] === me)) out.push(t('loses', { name: K.rawName(K.P(sh.lose[0])) }));
  else if (sh.lose.length > 1) out.push(t('losesN', { n: sh.lose.length }));
  else if (!sh.lose.length) out.push(t('loses0'));
  if (sh.back) out.push(mine && sh.back === me ? t('youGain') : t('gains', { name: K.rawName(K.P(sh.back)) }));
  return out.join(' · ');
}
function liftHtml(pub, x, still) {
  const sh = x.show;
  const b = x.bid;
  const step1 = R.beat(sh.count);
  let k = 0;
  const wait = () => `${Math.round(R.LIFT + k++ * step1)}ms`;
  const head = `<div class="lh"><div class="cnt"><b class="n">${still ? sh.count : 0}</b><small>${esc(t('found'))}</small></div><div class="want"><span>${b.q}<em>×</em>${die(b.f)}</span><small>${esc(b.z ? `${t('zhai')} · ${t('want')}` : t('want'))}</small></div></div><p class="vd ${sh.ok ? 'yes' : 'no'}"><b>${esc(t(sh.ok ? 'isTrue' : 'isLie'))}</b><span>${esc(lossText(sh))}</span></p>`;
  if (!x.all) {
    const rows = x.seats.filter((id) => sh.dice[id]);
    return `<div class="lf ${still ? 'still' : ''} n${rows.length}">${head}<div class="rows">${rows.map((id, i) => `<div class="rw ${sh.lose.includes(id) ? 'lose' : ''} ${id === b.pid ? 'bid' : ''}" data-pid="${esc(id)}">${K.av(K.P(id), 'xs')}<b>${esc(K.nm(id))}</b><span class="ds">${sh.dice[id].map((d) => (R.hits([d], b.f, b.z, pub.settings.ones) ? die(d, 'hit', `--d0:${wait()}`) : die(d, 'dim'))).join('')}<i class="ov" style="--i:${i}">${CUP}</i></span></div>`).join('')}</div></div>`;
  }
  const votes = Object.entries(sh.picks);
  const yes = votes.filter(([, v]) => v === 1).length;
  const chip = (id) => { const n = sh.at[id]; const d0 = `${Math.round(R.LIFT + k * step1)}ms`; k += n; return `<div class="cp ${id === b.pid ? 'bid' : sh.picks[id] ? 'y' : 'x'} ${n ? 'has' : ''} ${sh.lose.includes(id) ? 'lose' : ''} ${id === K.me() ? 'me' : ''}" data-pid="${esc(id)}" style="--d0:${d0}">${K.av(K.P(id), 'xs')}<b>${n}</b><i class="ov" style="--i:${id.charCodeAt(id.length - 1) % 9}">${CUP}</i></div>`; };
  const ids = x.seats.filter((id) => sh.at[id] != null);
  return `<div class="lf all ${still ? 'still' : ''}">${head}<div class="vs"><span class="y ${sh.ok ? '' : 'lost'}"><b>${yes}</b>${esc(t('believed'))}</span><span class="x ${sh.ok ? 'lost' : ''}"><b>${votes.length - yes}</b>${esc(t('doubted'))}</span></div><div class="cps" style="--n:${ids.length}">${ids.map(chip).join('')}</div></div>`;
}
function playLift(x) {
  const sh = x.show;
  const n = sh.count;
  sfx.lift();
  setHeat(0.9);
  for (let i = 0; i < n; i++) T0.later(R.LIFT + i * R.beat(n), () => { const el = $('.lh .n'); if (el) el.textContent = i + 1; if (n < 14 || i % Math.ceil(n / 14) === 0) sfx.light(i); if (i + 1 === x.bid.q) { move($('.cnt'), 'pop'); wave($('.cnt'), { size: 130 }); } });
  T0.later(R.LIFT + n * R.beat(n) + 250, () => {
    const box = $('.lf');
    if (!box) return;
    box.classList.add('end');
    if (sh.ok) sfx.truth(); else sfx.lie();
    const me = K.me();
    const mine = !passing();
    sh.lose.slice(0, 8).forEach((id) => { const el = seatOf(id, '.ld-lift'); if (el) { move(el, 'hit'); if (!x.all) smoke(el, { n: 6, color: '#c98d5c', size: 22 }); } });
    if (mine && sh.lose.includes(me)) { shake(0.5); buzz([60, 40, 90]); T0.later(200, sfx.drop); }
    if (mine && sh.back === me) { burst($('.cnt'), { n: 24 }); sfx.gain(); }
  });
}

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play' || !pub.tables) return;
  build();
  if (ui.view && !pub.tables.some((x) => x.id === ui.view)) ui.view = null;
  const mine = mineOf(pub);
  if (ui.view && mine && mine.id !== ui.view && mine.stage !== 'done' && pub.wait.includes(K.me())) ui.view = null;
  const x = table(pub);
  const me = K.me();
  const turn = !K.app.screen && pub.wait.includes(me) && x.seats.includes(me);
  document.body.classList.toggle('sh-my-turn', turn && x.stage === 'claim');
  $('#phaseTitle').textContent = x.all ? t('roundN', { n: x.no, m: R.ROUNDS }) : pub.tables.length > 1 ? t('table', { n: x.id }) : turn && x.stage === 'claim' ? t('yourTurn') : t('gameName');
  $('#phaseSub').textContent = t(x.all ? 'totalAll' : 'total', { n: x.total });
  const no = `${x.id}:${x.no}:${me}`;
  const newRound = ui.no !== no;
  if (newRound) { ui.no = no; ui.shut = false; }
  const box = $('.ld');
  box.className = `ld s-${x.stage} ${x.all ? 'all' : 'tb'} ${turn ? 'mine' : ''} ${priv.dice && x.seats.includes(me) ? 'has' : ''} n${x.seats.length}`;
  setHtml($('.ld-rim'), rimHtml(pub, x));
  if (x.stage === 'lift') {
    const key = `${x.id}:${x.tid}`;
    const first = ui.liftKey !== key;
    if (first) { T0.clear(); ui.liftKey = key; ui.lifted = performance.now(); }
    const end = R.LIFT + x.show.count * R.beat(x.show.count) + 250;
    const still = document.hidden || (!first && re && performance.now() - ui.lifted > end);
    const changed = setHtml($('.ld-lift'), liftHtml(pub, x, still));
    if (still) $('.lf').classList.add('end');
    else if (first || changed) { T0.clear(); playLift(x); }
    return;
  }
  setHtml($('.ld-lift'), '');
  if (setHtml($('.ld-mid'), midHtml(pub, x)) && x.bid && !re && !document.hidden) { const el = $('.bidc'); if (el?.dataset.tid && ui.bidc !== `${x.id}:${el.dataset.tid}`) { ui.bidc = `${x.id}:${el.dataset.tid}`; move(el, 'thud', { ms: 300 }); } }
  setHtml($('.ld-own'), ownHtml(pub, x.seats.includes(me) ? priv : {}, x));
  $('.tray')?.classList.toggle('new', newRound && !re && !document.hidden);
  if (newRound && !re && !document.hidden && priv.dice) sfx.shake();
  setHtml($('.ld-act'), actHtml(pub, x.seats.includes(me) ? priv : {}, x));
}

function events(evs, pub, { fresh }) {
  if (pub.phase !== 'play' || !pub.tables) return;
  const x = table(pub);
  const last = ui.ev[x.id];
  const log = x.log || [];
  ui.ev[x.id] = log.length ? log[log.length - 1].n : 0;
  if (fresh) { setMood('play'); setHeat(0.15); return; }
  if (last == null) return;
  const me = K.me();
  for (const e of log.filter((q) => q.n > last)) {
    if (e.k === 'claim') { if (e.pid !== me || K.app.screen) sfx.theirs(); setHeat(Math.min(0.8, 0.15 + (e.q / Math.max(1, x.total)) * 1.4)); }
    if (e.k === 'lift' && e.by) { sfx.call(); shake(0.4); slam(t('call'), { sub: K.nm(e.by), color: '#ffc266', ms: 800 }); }
    if (e.k === 'win' && !x.all && e.pid === me && !passing()) { fireworks(2); buzz([20, 30, 20]); }
    if (e.k === 'roll') setHeat(0.15);
  }
}
function results(pub, { fresh }) {
  T0.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const title = pub.cup ? champText(K, pub.cup) : tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) });
  const field = { liar: 'bluff', hawk: 'right', jinx: 'wrong' };
  setHtml($('#results'), resultsHtml(K, rk, title, `${pub.cup ? fansHtml(K, r.fans) : ''}${awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? 0)}`));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}
document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (!p || p.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const tap = (q) => { const el = $(`.ld-act ${q}`); if (el && !el.disabled) { e.preventDefault(); el.click(); } };
  if (/^[1-6]$/.test(e.key)) tap(`[data-f="${e.key}"]`);
  else if (e.key === 'ArrowUp' || e.key === '+' || e.key === '=') tap('[data-action=more]');
  else if (e.key === 'ArrowDown' || e.key === '-') tap('[data-action=less]');
  else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') tap('[data-action=claim]');
});
K.boot();
