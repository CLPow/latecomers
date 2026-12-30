import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, sparks, smoke, slam, word, move, shake, flash, fireworks } from '../../shared/juice.js';
import * as R from './rules.js';
import { WORDS } from './words.js';
import { sfx, buzz } from './fx.js';

const COL = ['#e2574f', '#e8b84a', '#a99b86', '#7fae52'];
const ui = { tg: new Set(), w: '', n: 1, formKey: '', dec: false, timers: [], lockN: '', boardKey: '' };
let K;
const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const SIGN = ['<path d="M12 5c1-2 3-3 5-3-1 2-2 3-4 3.4M8.4 9a2.6 2.6 0 1 0 .01 0M15.6 9a2.6 2.6 0 1 0 .01 0M12 13.4a2.6 2.6 0 1 0 .01 0"/>', '<path d="M7 3h10c.6 6-1 9.4-5 9.4S6.400 9 7 3ZM12 12.400V20M8 20.600h8"/>', '<path d="M5 12h14"/>', '<path d="M6 6l12 12M18 6L6 18"/>'];
const sign = (k) => `<svg class="sg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${SIGN[k]}</svg>`;
const T = (k) => t('T' + k);
const kname = (k, tm) => (k === tm ? t('found') : k < 2 ? T(k) : t('K' + k));
const plain = (id) => { const w = WORDS[id]; const L = K.app.pub?.settings.lang; return L === 'both' ? (getLang() === 'zh' ? w.zh : w.en) : w[L] || w.en; };
const size = (s) => (/\p{Script=Han}/u.test(s) ? [...s].length * 1.72 : Math.max(...s.split(' ').map((x) => x.length)));
function wordHtml(id) {
  const w = WORDS[id];
  const L = K.app.pub.settings.lang;
  const a = plain(id);
  const b = L === 'both' ? (getLang() === 'zh' ? w.en : w.zh) : '';
  return `<span class="wd ${b ? 'two' : ''}" style="--n:${Math.max(size(a), 4).toFixed(1)};--k:${a.split(' ').length}"><b>${esc(a)}</b>${b ? `<small style="--n:${Math.max(size(b), 5).toFixed(1)}">${esc(b)}</small>` : ''}</span>`;
}

const game = {
  id: 'cellar-list', prefix: 'cl', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hs" style="color:${COL[0]}">${sign(0)}</span>`, t('h1'), t('h1b')], [`<span class="hn">2</span>`, t('h2'), t('h2b')], [`<span class="hs hi">${ic('hand')}</span>`, t('h3'), t('h3b')], [`<span class="hs" style="color:${COL[3]}">${sign(3)}</span>`, t('h4'), t('h4b')]],
  setup: (s, host) => `<h2>${esc(t('style'))}</h2><div class="modes clm ${host ? '' : 'ro'}">${R.MODES.map((m) => `<button data-set="mode" data-v='"${m}"' class="${s.mode === m ? 'on' : ''}" aria-pressed="${s.mode === m}">${ic(m === 'coop' ? 'heart' : 'swap')}<b>${esc(t('m_' + m))}</b><small>${esc(t(`m_${m}_d`))}</small></button>`).join('')}</div>${game.settings(s, host)}`,
  settings: (s, host) => `${group(t('lang'), seg('lang', R.LANGS, s.lang, (v) => t('L_' + v), host), t('lang_d'))}${group(t('grid'), seg('grid', R.GRIDS, s.grid, String, host), t('grid_d'))}${group(t(s.mode === 'coop' ? 'games_c' : 'games'), seg('games', [1, 2, 3], s.games, String, host))}
    ${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}${group(t('decant'), seg('decant', [true, false], s.decant, (v) => t(v ? 'on' : 'offS'), host), t('decant_d'))}`,
  rulesHtml: () => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul><h3>${esc(t('decant'))}</h3><p>${esc(t('decant_d'))}</p><h3>${esc(t('m_coop'))}</h3><p>${esc(t('m_coop_d'))}</p>`,
  waitingFor: (pub) => (pub.stage === 'end' ? K.seated().filter((p) => p.on && !pub.ok.includes(p.id)).map((p) => p.id) : pub.wait)?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: (pub) => ['seat', 'reveal', 'end'].includes(pub.stage),
  tick: () => { if (mine()) sfx.tick(); },
  reset: () => { ui.timers.forEach(clearTimeout); Object.assign(ui, { tg: new Set(), w: '', n: 1, formKey: '', dec: false, timers: [], lockN: '', boardKey: '' }); document.body.classList.remove('corked'); $('#game').innerHTML = ''; },
  describe(e) {
    if (e.k === 'cellar') return t(K.app.pub.settings.mode === 'coop' ? 'l_cellarC' : 'l_cellar', { n: e.q, t: T(e.t) });
    if (e.k === 'clue') return t('l_clue', { name: K.nm(e.pid), w: e.w, n: e.q });
    if (e.k === 'flip') return t('l_flip', { t: T(e.t), w: plain(e.w), k: kname(e.c, e.t) });
    if (e.k === 'decant') return t('l_decant', { t: T(e.t), w: plain(e.w) });
    if (e.k === 'stop' || e.k === 'late') return t('l_' + e.k, { t: T(e.t) });
    return e.k === 'end' ? t(e.t == null || e.t < 0 || K.app.pub.settings.mode === 'coop' ? 'l_endC' : 'l_end', { t: T(e.t) }) : '';
  },
  render, events, results,
  actions: {
    team: (b) => { K.act('team', { tm: Number(b.dataset.t) }); sfx.ui('tap'); }, write: () => { K.act('write'); sfx.ui('tap'); }, begin: () => (K.pass.on ? K.hostAs('begin') : K.act('begin')),
    shift: (b) => { const p = K.P(b.dataset.pid); K.app.host.as(p.id, { a: 'team', tm: 1 - p.team }); sfx.ui('tap'); }, pen: (b) => { K.app.host.as(b.dataset.pid, { a: 'write' }); sfx.ui('tap'); },
    card: (b) => tap(Number(b.dataset.i)),
    stop: () => { K.act('mark', { i: -1 }); sfx.mark(); },
    dec: () => { ui.dec = !ui.dec; sfx.ui('tap'); bar(); },
    num: (b) => { if (ui.tg.size) return; ui.n = Math.max(1, Math.min(9, ui.n + Number(b.dataset.d))); form(); },
    send: () => send(), their: () => K.act('clue', { from: K.app.priv.mate.id, w: K.app.priv.mate.w, n: K.app.priv.mate.n, ctx: null }),
    unclue: () => { K.act('unclue', { ctx: null }); }, ready: () => { K.act('ready'); sfx.ui('tap'); },
    hist: () => histSheet(),
  },
};
K = createGame(game);

const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const me = () => K.app.pub?.players.find((p) => p.id === K.me());
const mine = () => { const m = me(); const p = K.app.pub; return m && !m.spectator && p.turn === m.team && ((p.stage === 'clue' && m.wr) || (p.stage === 'guess' && !m.wr)); };
const team = (k) => K.app.pub.players.filter((p) => p.team === k && !p.spectator);

function tap(i) {
  const pub = K.app.pub;
  const m = me();
  if (!m || m.spectator || pub.open[i] != null || pub.stage === 'end') return;
  if (m.wr) {
    if (K.app.priv.key?.[i] !== m.team) { move($(`.cd[data-i="${i}"]`), 'shake'); return; }
    if (K.app.priv.next) return;
    if (ui.tg.has(i)) ui.tg.delete(i); else ui.tg.add(i);
    sfx.pick();
    paintTargets();
    form();
    draft();
    return;
  }
  if (pub.stage !== 'guess' || pub.turn !== m.team) return;
  K.act('mark', { i, d: ui.dec });
  ui.dec = false;
  sfx.mark();
  buzz(12);
}
let draftT = 0;
function draft() { clearTimeout(draftT); if (team(me().team).filter((p) => p.wr).length > 1) draftT = setTimeout(() => K.act('draft', { w: ui.w, n: num(), targets: [...ui.tg], ctx: null }), 450); }
const num = () => ui.tg.size || ui.n;
function send() {
  const w = ui.w.trim();
  if (!w) { move($('.cl-form'), 'shake'); $('#clw')?.focus(); return; }
  K.act('clue', { w, n: num(), targets: [...ui.tg], ctx: null });
}
function form() {
  const b = $('.cl-n b');
  if (b) b.textContent = num();
  $$('.cl-n button').forEach((x) => { x.disabled = ui.tg.size > 0; });
}
const paintTargets = () => $$('.cd').forEach((e) => e.classList.toggle('tg', ui.tg.has(Number(e.dataset.i))));

function build() {
  if ($('.cl')) return;
  $('#game').innerHTML = '<div class="cl"><div class="cl-top"></div><button class="cl-clue" data-action="hist"></button><div class="cl-grid" data-shake></div><div class="cl-bar"></div></div>';
}
function seatHtml(pub) {
  const m = me();
  const co = pub.settings.mode === 'coop';
  const host = K.isHost();
  const col = (k) => { const a = team(k); const big = a.length > 8; const mineT = m?.team === k; return `<section class="st t${k} ${mineT ? 'me' : ''}"><header>${sign(k)}<b>${esc(co ? t('m_coop') : T(k))}</b><em>${a.length}</em></header><div class="sm ${big ? 'big' : ''}">${a.sort((x, y) => y.wr - x.wr).map((p) => `<span class="${p.wr ? 'wr' : ''} ${p.id === K.me() && !K.pass.on ? 'you' : ''}" ${K.pass.on ? `data-action="shift" data-pid="${esc(p.id)}" role="button" tabindex="0"` : ''}>${K.av(p, 'xs')}${big && !p.wr ? '' : `<b>${esc(K.rawName(p))}</b>`}${K.pass.on ? `<button class="pn" data-action="pen" data-pid="${esc(p.id)}" aria-label="${esc(t('write'))}">${ic('pencil')}</button>` : p.wr ? ic('pencil') : ''}</span>`).join('')}</div>${m && !m.spectator && !K.pass.on ? (mineT ? `<button class="lc-btn ${m.wr ? 'on' : ''}" data-action="write">${ic(m.wr ? 'hand' : 'pencil')}${esc(t(m.wr ? 'unwrite' : 'write'))}</button>` : `<button class="lc-btn" data-action="team" data-t="${k}">${esc(t('join'))}</button>`) : ''}</section>`; };
  return `<div class="seats ${co ? 'one' : ''}"><h2>${esc(t(co ? 'seatC' : 'seatT'))}</h2><div class="sts">${col(0)}${co ? '' : col(1)}</div><p>${esc(t(K.pass.on ? 'passSeat' : 'tw'))}</p>${host ? `<button class="lc-btn big primary" data-action="begin">${esc(t('begin'))}</button>` : `<p class="bw">${esc(t('beginWait'))}</p>`}</div>`;
}
function topHtml(pub) {
  const co = pub.settings.mode === 'coop';
  const side = (k) => `<div class="tm t${k} ${pub.turn === k ? 'on' : ''}">${sign(k)}<strong>${pub.rem[k]}</strong><span>${esc(T(k))}</span>${pub.settings.games > 1 ? `<i class="wn">${'<u></u>'.repeat(pub.wins[k])}</i>` : ''}</div>`;
  return co ? `${side(0)}<div class="tm tc"><strong>${pub.turns}</strong><span>${esc(t('turnsLeft', { n: pub.turns }).replace(/\d+\s?/, ''))}</span></div>` : side(0) + side(1);
}
function clueHtml(pub) {
  const h = pub.hist[pub.hist.length - 1];
  const m = me();
  const us = m && !m.spectator && m.team === pub.turn;
  if (pub.stage === 'end') { const co = pub.settings.mode === 'coop'; return `<p class="ce">${esc(co ? t('end_c_' + pub.how) : t('end_' + pub.how, { t: T(pub.win), l: T(1 - pub.win) }))}</p>`; }
  if (pub.stage === 'clue') { const w = team(pub.turn).find((p) => p.wr); return `<p class="cq t${pub.turn}">${esc(pub.auto ? t('clueReady') : us && m.wr ? t('turnUs') : t('waitClue', { name: K.nm(w?.id) }))}</p>`; }
  if (!h) return '';
  const max = h.n + 1 + (pub.stage === 'guess' || pub.stage === 'reveal' ? pub.extra[pub.turn] : 0);
  return `<div class="cc t${h.t}"><b>${esc(h.w)}</b><strong>${h.n}</strong><span class="dots" aria-label="${esc(t('guessesLeft', { n: Math.max(0, max - pub.made) }))}">${Array.from({ length: max }, (_, i) => `<i class="${i < h.picks.length ? 'k' + h.picks[i].k : i === h.n ? 'pl' : i > h.n ? 'pl ex' : ''}"></i>`).join('')}</span></div>`;
}
function cardHtml(pub, priv, i) {
  const k = pub.open[i];
  const m = me();
  const seen = k ?? (pub.key ? pub.key[i] : null);
  const key = priv.key && k == null && !pub.key ? priv.key[i] : null;
  const votes = Object.entries(pub.votes || {}).filter(([, v]) => v.i === i);
  const lock = pub.lock?.i === i;
  const pk = priv.peek?.find((x) => x.i === i);
  const can = m && !m.spectator && k == null && ((pub.stage === 'guess' && pub.turn === m.team && !m.wr) || (key === m.team && pub.stage !== 'end'));
  const cls = [seen != null ? `op k${seen}` : '', k == null && seen != null ? 'late' : '', key != null ? `ky y${key}` : '', votes.length ? 'vt' : '', lock ? 'lk' : '', can ? 'can' : '', pub.votes?.[K.me()]?.i === i ? 'my' : ''].join(' ');
  return `<button class="cd ${cls}" data-action="card" data-i="${i}" ${can ? '' : 'aria-disabled="true"'}>${seen != null || key != null ? sign(seen ?? key) : ''}${wordHtml(pub.ids[i])}${votes.length && k == null ? `<span class="vs">${votes.slice(0, votes.length > 3 ? 2 : 3).map(([id]) => K.av(K.P(id), 'xs')).join('')}${votes.length > 3 ? `<em>+${votes.length - 2}</em>` : ''}${votes[0][1].d ? ic('eye') : ''}</span>` : ''}${pk && k == null ? `<i class="pk ${pk.ok ? 'y' : 'n'}">${ic(pk.ok ? 'check' : 'x')}</i>` : ''}</button>`;
}
function bar() {
  const pub = K.app.pub;
  const priv = K.app.priv || {};
  const el = $('.cl-bar');
  const m = me();
  if (!el || !m) return;
  const us = !m.spectator && m.team === pub.turn;
  let key;
  let h;
  if (pub.stage === 'end') { const rd = pub.ok.includes(K.me()); const last = pub.settings.mode === 'coop' ? pub.cellar >= pub.settings.games : Math.max(...pub.wins) >= pub.settings.games; key = 'end' + rd; h = `<button class="lc-btn" data-action="hist">${ic('book')}<span>${esc(t('meant'))}</span></button><button class="lc-btn primary big" data-action="ready" ${rd || m.spectator ? 'disabled' : ''}>${esc(t(rd ? 'waitR' : last ? 'lastC' : 'nextC'))}</button>`; } else if (m.wr && !m.spectator) {
    if (priv.next) { key = 'next'; h = `<p class="rd"><b>${esc(t('preReady', priv.next))}</b></p><button class="lc-btn" data-action="unclue">${esc(t('change'))}</button>`; } else if (pub.stage === 'guess' && us) { key = 'quiet'; h = `<p>${esc(t('quiet'))}</p>`; } else {
      const mt = priv.mate;
      key = `form${us && pub.stage === 'clue'}`;
      h = `<div class="cl-form"><p class="fh">${esc(t(us && pub.stage === 'clue' ? 'myClue' : 'pre'))}</p><input id="clw" class="lc-input" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="${esc(t('cluePh'))}" value="${esc(ui.w)}"><div class="cl-n"><button class="lc-btn" data-action="num" data-d="-1" aria-label="−">${ic('minus')}</button><b>${num()}</b><button class="lc-btn" data-action="num" data-d="1" aria-label="+">${ic('plus')}</button></div><button class="lc-btn primary" data-action="send">${esc(t('send'))}</button></div>`;
      if (key === ui.formKey && $('#clw')) { form(); mateBtn(mt); return; }
      setHtml(el, h); ui.formKey = key; form(); mateBtn(mt); return;
    }
  } else if (us && pub.stage === 'guess') {
    const st = Object.values(pub.votes).filter((v) => v.i === -1).length;
    const top = Math.max(0, ...Object.values(Object.values(pub.votes).filter((v) => v.i >= 0).reduce((a, v) => ({ ...a, [v.i]: (a[v.i] || 0) + 1 }), {})));
    key = 'guess';
    h = `<p>${esc(ui.dec ? t('decantOn') : pub.lock ? t('mark1') : top ? t('marked', { n: top, m: pub.need }) : t('guess'))}</p>${pub.decant[pub.turn] ? `<button class="lc-btn ${ui.dec ? 'on' : ''}" data-action="dec" aria-pressed="${ui.dec}">${ic('eye')}<span>${esc(t('decantB'))}</span></button>` : ''}<button class="lc-btn ${pub.votes[K.me()]?.i === -1 ? 'on' : ''}" data-action="stop" ${pub.made ? '' : 'disabled'}>${esc(st ? t('stopN', { n: st, m: pub.need }) : t('stop'))}</button>`;
  } else { key = 'idle'; h = `<p>${esc(us ? '' : t('turnThem', { t: T(pub.turn) }))}</p>`; }
  ui.formKey = key;
  setHtml(el, h);
}
function mateBtn(mt) {
  let b = $('.cl-mate');
  if (!mt) { b?.remove(); return; }
  if (!b) { b = document.createElement('button'); b.className = 'lc-btn cl-mate'; b.dataset.action = 'their'; $('.cl-form').append(b); }
  b.textContent = t('sendTheir', { name: K.nm(mt.id), w: mt.w, n: mt.n });
}

function render(pub, priv = {}) {
  if (pub.phase !== 'play') return;
  const m = me();
  $('#phaseTitle').textContent = pub.stage === 'seat' ? t('gameName') : pub.settings.games > 1 ? t('cellarN', { n: pub.cellar }) : t('gameName');
  $('#phaseSub').textContent = m?.team != null && !m.spectator ? `${pub.settings.mode === 'coop' ? '' : T(m.team) + ' · '}${t(m.wr ? 'writer' : 'guesser')}` : '';
  if (pub.stage === 'seat') { ui.boardKey = ''; setHtml($('#game'), seatHtml(pub)); document.body.classList.toggle('sh-my-turn', K.isHost()); return; }
  build();
  const root = $('.cl');
  root.className = `cl g${pub.ids.length} l-${pub.settings.lang} s-${pub.stage} turn${pub.turn} ${m?.wr ? 'wr' : ''} ${pub.settings.mode}`;
  const bk = `${pub.cellar}`;
  if (bk !== ui.boardKey) { ui.boardKey = bk; ui.tg.clear(); ui.w = ''; ui.n = 1; ui.formKey = ''; $('.cl-grid').innerHTML = ''; document.body.classList.remove('corked'); }
  for (const i of [...ui.tg]) if (pub.open[i] != null) ui.tg.delete(i);
  if (priv.next) { ui.sent = true; } else if (ui.sent) { ui.sent = false; if (pub.hist.length !== ui.hl) { ui.tg.clear(); ui.w = ''; ui.n = 1; ui.formKey = ''; } }
  if (pub.hist.length !== ui.hl) { const h = pub.hist[pub.hist.length - 1]; if (h && m?.wr && h.t === m.team) { ui.tg.clear(); ui.w = ''; ui.n = 1; ui.formKey = ''; } ui.hl = pub.hist.length; }
  if (pub.stage !== 'guess' || pub.turn !== m?.team) ui.dec = false;
  setHtml($('.cl-top'), topHtml(pub));
  setHtml($('.cl-clue'), clueHtml(pub));
  const g = $('.cl-grid');
  if (g.children.length !== pub.ids.length) g.innerHTML = pub.ids.map(() => '<div class="cel"></div>').join('');
  pub.ids.forEach((_, i) => setHtml(g.children[i], cardHtml(pub, priv, i)));
  paintTargets();
  bar();
  document.body.classList.toggle('sh-my-turn', !!mine());
  const lk = pub.lock ? `${pub.turnId}:${pub.lock.i}` : '';
  if (lk && lk !== ui.lockN) sfx.lock();
  ui.lockN = lk;
}
const above = (c) => { const r = c.getBoundingClientRect(); return new DOMRect(r.left, r.top - 14, r.width, 4); };
const cd = (i) => $(`.cd[data-i="${i}"]`);
function events(evs, pub, { fresh }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.15); return; }
  const m = me();
  for (const e of evs.slice(-4)) {
    if (e.k === 'cellar') { sfx.open(); $$('.cd').forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(-26px) rotateX(70deg)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 260 + i * 38, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' })); } else if (e.k === 'clue') {
      sfx.clue();
      move($('.cl-clue'), 'pop');
      wave($('.cl-clue'), { color: COL[e.t], size: 220, squash: 0.4 });
      if (m && !m.wr && m.team === e.t) buzz(30);
    } else if (e.k === 'flip') flipFx(e, pub);
    else if (e.k === 'stop' || e.k === 'late') sfx.stop();
    else if (e.k === 'decant') { sfx.decant(); const c = cd(e.i); wave(c, { color: '#cfe0ff', size: 130 }); const pk = K.app.priv.peek?.find((x) => x.i === e.i); later(650, () => { if (pk) word(cd(e.i), t(pk.ok ? 'yours' : 'notYours'), { color: pk.ok ? '#8ff0a8' : '#ff9d80', size: 26, ms: 1500 }); }); } else if (e.k === 'end') endFx(e, pub);
  }
  if (mine() && evs.some((e) => ['clue', 'stop', 'late', 'cellar'].includes(e.k)) && pub.stage === 'clue') sfx.turn();
  setHeat(pub.stage === 'end' ? 0 : Math.min(...(pub.settings.mode === 'coop' ? [pub.rem[0], pub.turns] : pub.rem)) <= 2 ? 0.8 : 0.35);
}
function flipFx(e, pub) {
  const c = cd(e.i);
  if (!c) return;
  const good = e.c === e.t;
  c.style.zIndex = 5;
  c.animate([{ transform: 'rotateY(180deg) scale(1.02)', filter: 'brightness(.5)' }, { transform: 'rotateY(80deg) scale(1.2)', filter: 'brightness(1.6)', offset: 0.55 }, { transform: 'none', filter: 'none' }], { duration: e.c === 3 ? 900 : 460, easing: 'cubic-bezier(.3,.6,.3,1)' });
  later(1000, () => { c.style.zIndex = ''; });
  if (e.c === 3) {
    document.body.classList.add('corked');
    sfx.trap();
    later(760, () => { shake(1); flash('#b8ff7a', 0.35); burst(c, { n: 50, speed: 14, colors: ['#9fd35a', '#3f5a24', '#d9ffd0', '#2a1a12'] }); smoke(c, { n: 26, color: '#5f7f34', size: 60 }); slam(t('corked'), { color: COL[3], ms: 2000 }); buzz([90, 50, 160]); });
    return;
  }
  if (good) {
    const h = pub.hist[pub.hist.length - 1];
    const n = h.picks.filter((x) => x.k === h.t).length;
    sfx.good(n);
    later(200, () => { burst(c, { n: 14 + n * 6, colors: [COL[e.t], '#fff1d0', '#c79a63'], speed: 8 }); wave(c, { color: COL[e.t], size: 120 + n * 20 }); word(above(c), t(n >= h.n && n > 1 ? 'perfect' : 'hit'), { color: '#fff1d0', size: n >= h.n && n > 1 ? 40 : 28 }); if (n >= h.n && n > 1) { shake(0.3); sparks(c, { n: 24 }); } });
    buzz(24);
  } else { (e.c === 2 ? sfx.meh : sfx.theirs)(); later(200, () => { word(above(c), t(e.c === 2 ? 'miss_2' : 'miss_1'), { color: '#e9dcc6', size: 25 }); move(c, 'shake'); }); }
}
function endFx(e, pub) {
  setHeat(0);
  const m = me();
  const won = e.t != null && e.t >= 0 && (m?.team === e.t || m?.spectator);
  if (e.t == null || e.t < 0) { sfx.lose(); return; }
  const cs = (pub.key || []).map((k, i) => (k === e.t ? i : -1)).filter((i) => i >= 0);
  cs.forEach((i, n) => later(200 + n * 130, () => { sfx.pop(n); const c = cd(i); burst(c, { n: 9, colors: [COL[e.t], '#c79a63', '#fff1d0'], speed: 9, dir: -Math.PI / 2 }); move(c, 'pop'); }));
  later(300 + cs.length * 130, () => { if (won) { sfx.win(); fireworks(3); } else sfx.lose(); });
}
function histSheet() {
  const pub = K.app.pub;
  K.modal(`${K.sheetHead(t('hist'))}<div class="hl">${pub.hist.length ? pub.hist.slice().reverse().map((h) => `<div class="t${h.t}"><header>${sign(h.t)}<b>${esc(h.w)} ${h.n}</b><small>${esc(K.nm(h.by))}</small></header>${h.targets?.length ? `<p>${esc(t('meant'))}: ${h.targets.map((i) => `<span class="${h.picks.some((x) => x.i === i) ? 'ok' : ''}">${esc(plain(pub.ids[i]))}</span>`).join('')}</p>` : ''}<p>${h.picks.map((x) => `<span class="k${x.k}">${sign(x.k)}${esc(plain(pub.ids[x.i]))}</span>`).join('') || '–'}</p></div>`).join('') : `<p>${esc(t('histNone'))}</p>`}</div>`, { tag: 'hist', wide: true });
}

function results(pub, { fresh }) {
  ui.timers.forEach(clearTimeout);
  document.body.classList.remove('sh-my-turn', 'corked');
  const r = pub.result;
  const list = K.ranked();
  const head = r.coop ? t(r.wins[0] ? 'overC' : 'overCno') : r.win == null ? t('overTie') : t('overT', { t: T(r.win) });
  const aw = Object.entries(r.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, a))}</small></div></div>`).join('');
  const crew = r.win == null ? '' : team(r.win).slice(0, 12).map((p) => `<span>${K.av(p, 'xs')}</span>`).join('');
  setHtml($('#results'), `<div class="res-side"><div class="cl-won t${r.win ?? 2}">${sign(r.win ?? 2)}${r.coop ? '' : `<strong>${r.wins[0]} : ${r.wins[1]}</strong>`}<div class="crewr">${crew}</div></div><div class="sh-hero"><h2>${esc(head)}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(list)}</div></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (r.win != null && me()?.team === r.win) { sfx.win(); fireworks(4); }
}

document.addEventListener('input', (e) => { if (e.target.id === 'clw') { ui.w = e.target.value; draft(); } });
document.addEventListener('keydown', (e) => { if (e.target.id === 'clw' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } });
document.addEventListener('focusin', (e) => { if (e.target.id === 'clw') document.body.classList.add('typing'); });
document.addEventListener('focusout', (e) => { if (e.target.id === 'clw') document.body.classList.remove('typing'); });
K.boot();
