import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, smoke, fireworks, word } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { watchGrid } from '../../shared/desks.js';
import { opt, seg, buzz, clockwork, rulesList } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const pic = (n) => artUrl('who-buys-tea', n);
const lid = '<svg class="cup" viewBox="0 0 48 56" aria-hidden="true"><path class="b" d="M7 14h34l-4 40H11z"/><path class="l" d="M4 8h40v7H4z"/><path class="l" d="M9 3h30l2 5H7z"/><path class="s" d="M9.600 28h28.800l-1.300 13H10.900z"/></svg>';
const MI = { cups: '<path d="M7 9h18l-2 18H9zM5 5h22v4H5zM8 16h16"/>', straw: '<path d="M8 28V5M14 28V9M20 28V3M26 28V17"/>', race: '<path d="M5 9h12l-1 11H6zM17 11h4v5h-4M4 27h24M22 21h6M24 16h4"/>', pour: '<path d="M7 5h18l-2 23H9zM8 14h16M20 10v0"/>' };
const mi = (k) => `<svg class="gi" viewBox="0 0 32 32" aria-hidden="true">${MI[k]}</svg>`;
const ui = { key: '', step: 9, raf: 0, pour: null, lead: '', last: '', say: '' };
const T = clockwork();
let grid = null;
let K;
const payText = (ids) => (ids.length === 1 && ids[0] === K.me() ? t('payerYou') : t('payer', { names: names(ids), n: ids.length }));
const names = (ids) => ids.map((id) => K.nm(id)).join(getLang() === 'zh' ? '、' : ' & ');

const game = {
  id: 'who-buys-tea', prefix: 'wt', rules: R, passOpen: (pub) => pub.mode !== 'straw', passWait: (pub) => (ui.pour?.on ? [] : pub.wait || []),
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => R.MODES.map((m, i) => [`<span class="hw2">${mi(m)}</span>`, t(`h${i + 1}`), t(`h${i + 1}b`)]),
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => `<div class="opt"><div class="opt-h">${esc(t('set_mode'))}</div><div class="wt-modes ${host ? '' : 'ro'}">${R.MODES.map((m, i) => `<button data-set="mode" data-v='"${m}"' class="${m === st.mode ? 'on' : ''}" aria-pressed="${m === st.mode}">${mi(m)}<span><b>${esc(t('m_' + m))}</b><small>${esc(t(`h${i + 1}b`))}</small></span></button>`).join('')}</div></div>
    ${opt(t('set_pay'), '', 'pay', R.PAYS, st.pay, (n) => t('pay_n', { n }), host)}<div class="opt"><div class="opt-h">${esc(t('set_rest'))}<small>${esc(t('set_restd'))}</small></div>${seg('rest', [true, false], st.rest, (v) => t(v ? 'on' : 'no'), host)}</div>
    <div class="opt"><div class="opt-h">${esc(t('set_skip'))}<small>${esc(t('set_skipd'))}</small></div><div class="wt-skip ${host ? '' : 'ro'}">${(K?.app.pub?.players || []).map((p) => { const off = st.skip.includes(p.id); return `<button data-set="skip" data-v='${esc(JSON.stringify(off ? st.skip.filter((x) => x !== p.id) : [...st.skip, p.id]))}' class="${off ? 'on' : ''}" aria-pressed="${off}">${esc(K.rawName(p))}</button>`; }).join('')}</div></div>`,
  rulesHtml: () => rulesList(4, [t('noMoney')]),
  waitingFor: (pub) => (pub.wait?.length ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  hideTimer: (pub) => !['cups', 'straw', 'pour'].includes(pub.stage),
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { T.clear(); cancelAnimationFrame(ui.raf); Object.assign(ui, { key: '', step: 9, raf: 0, pour: null, lead: '', last: '', say: '' }); },
  describe: (e) => (e.k === 'start' ? t('lg_start', { x: t('m_' + e.mode) }) : e.k === 'cheer' ? t('lg_cheer', { name: K.nm(e.pid) }) : e.k === 'pay' ? (K.app.pub?.stage === 'reveal' && ui.step < 3 ? '' : t('lg_pay', { names: names(e.ids), n: e.ids.length })) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: {
    cup: (b) => { if (!K.act('cup', { i: Number(b.dataset.i) })) { sfx.take(); buzz(20); } },
    keep: () => { if (!K.act('straw', { to: 'keep' })) sfx.straw(); },
    swap: (b) => { const p = K.app.pub; if (p.stage !== 'straw' || !p.wait.includes(K.me()) || b.dataset.pid === K.me()) return; if (!K.act('straw', { to: b.dataset.pid })) { sfx.swap(); buzz(20); } },
    cheer: () => { K.act('cheer'); sfx.cheer(); move($('[data-action=cheer]'), 'pop'); },
    pour: pourTap,
    show: () => { K.act('ready'); sfx.tap(); },
    nextmode: () => { const m = R.MODES[(R.MODES.indexOf(K.app.pub.settings.mode) + 1) % R.MODES.length]; K.hostAct('settings', { patch: { mode: m } }); K.hostAct('start'); },
  },
};
K = createGame(game);

function build(mode) {
  if ($('.wt')?.dataset.mode === mode) return;
  const main = { cups: '<div class="wt-main q-desks"></div>', straw: '<div class="wt-main st"><div class="wt-hand"></div><div class="wt-list q-desks"></div></div>', race: '<div class="wt-main rc"><p class="wt-say"></p><div class="wt-lanes"></div></div>', pour: '<div class="wt-main pr"><div class="wt-glass"><i class="tea"></i><i class="ln"></i><b></b></div><div class="wt-list q-desks"></div></div>' }[mode];
  $('#game').innerHTML = `<div class="wt m-${mode}" data-mode="${mode}">${main}<div class="q-panel"></div></div>`;
  const g = $('.wt .q-desks');
  const desk = document.documentElement.classList.contains('ff-desk');
  grid = g ? watchGrid(g, () => g.childElementCount, () => ({ ratio: mode === 'cups' ? 1.28 : 1.12, gap: g.childElementCount > 24 ? 4 : 6, min: 20, max: mode === 'cups' ? (desk ? 150 : 104) : desk ? 110 : 80 })) : () => {};
}
const open = (pub) => pub.stage === 'reveal' && ui.step >= 2;
const done = (pub) => pub.stage === 'reveal' && ui.step >= 3;

function seat(pub, p, extra = '', cls = '') {
  const pays = done(pub) && pub.pay.includes(p.id);
  const ok = pub.locked?.includes(p.id) || pub.done?.includes(p.id);
  return `<button class="dk vt ${p.id === K.me() ? 'me' : ''} ${p.on || p.bot ? '' : 'off'} ${pays ? 'op bad' : ''} ${cls}" data-pid="${esc(p.id)}" ${pub.stage === 'straw' ? 'data-action="swap"' : 'tabindex="-1"'}>${K.av(p)}<span class="nm">${esc(K.nm(p.id))}</span>${extra}${ok && pub.stage !== 'reveal' ? '<i class="ok"><svg class="ic-s" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 12l6 6L20 6"/></svg></i>' : ''}</button>`;
}
function mainHtml(pub, priv) {
  const folk = pub.in.map((id) => K.P(id)).filter(Boolean);
  if (pub.mode === 'cups') {
    const by = Object.fromEntries(Object.entries(pub.own).map(([id, i]) => [i, id]));
    const can = pub.stage === 'cups' && pub.wait.includes(K.me());
    if (setHtml($('.wt-main'), pub.cups.map((c, i) => {
      if (c < 0) return '';
      const p = K.P(by[i]);
      const face = open(pub);
      return `<button class="cp ${p ? 'tk' : ''} ${by[i] === K.me() ? 'me' : ''} ${face ? (c ? 'cold' : 'hot') : ''} ${can && !p ? 'can' : ''}" data-action="cup" data-i="${i}" ${p ? `data-pid="${esc(p.id)}"` : ''} ${can && !p ? '' : 'tabindex="-1"'}>${face ? `<img src="${pic(c ? 'cold' : 'hot')}" alt="${esc(t(c ? 'cold' : 'hot'))}">` : lid}${p ? K.av(p, 'xs') : `<b>${i + 1}</b>`}${p ? `<span class="nm">${esc(K.nm(p.id))}</span>` : ''}</button>`;
    }).join(''))) grid();
  } else if (pub.mode === 'straw') {
    const len = priv.len;
    const top = Math.max(12, pub.in.length);
    setHtml($('.wt-hand'), pub.stage === 'straw' && len ? `<span>${esc(t('strawYours'))}</span><i class="sw" style="--l:${(len / top) * 100}%"></i>` : '');
    const list = open(pub) ? folk.slice().sort((a, b) => pub.len[a.id] - pub.len[b.id]) : folk;
    $('.wt').classList.toggle('bars', open(pub));
    if (setHtml($('.wt-list'), list.map((p) => seat(pub, p, open(pub) ? `<i class="sb" style="--l:${(pub.len[p.id] / top) * 100}%"></i>` : '', pub.stage === 'straw' && pub.wait.includes(K.me()) && p.id !== K.me() ? 'can' : priv.pick === p.id ? 'tgt' : '')).join(''))) grid();
  } else if (pub.mode === 'race') {
    const n = folk.length;
    if (setHtml($('.wt-lanes'), folk.map((p) => `<div class="lane ${p.id === K.me() ? 'me' : ''} ${done(pub) && pub.pay.includes(p.id) ? 'lose' : ''}" data-pid="${esc(p.id)}"><span class="rn">${K.av(p, 'xs')}<b>${esc(K.nm(p.id))}</b></span></div>`).join(''))) { $('.wt-lanes').style.setProperty('--n', n); $('.wt-lanes').classList.toggle('pack', n > 14); }
    run(pub);
  } else {
    const v = ui.pour?.on ? null : pub.pour?.[K.me()] ?? priv.pour ?? 0;
    $('.wt-glass').style.setProperty('--line', `${pub.line}%`);
    if (v !== null) { $('.wt-glass').style.setProperty('--v', `${Math.min(100, v)}%`); setHtml($('.wt-glass b'), priv.pour === undefined ? '' : esc(offText(pub, priv.pour))); $('.wt-glass').classList.toggle('over', priv.pour > 100); }
    $('.wt').classList.toggle('all', open(pub));
    if (setHtml($('.wt-list'), folk.map((p) => seat(pub, p, open(pub) ? `<i class="mg" style="--v:${Math.min(100, pub.pour[p.id])}%;--line:${pub.line}%"></i><em>${esc(pub.pour[p.id] > 100 ? '!!' : String(Math.round(Math.abs(pub.pour[p.id] - pub.line))))}</em>` : '')).join(''))) grid();
  }
}
const offText = (pub, v) => (v > 100 ? t('spill') : Math.abs(v - pub.line) < 1 ? t('perfect') : t('offBy', { n: Math.round(Math.abs(v - pub.line)) }));

function panelHtml(pub, priv) {
  const me = K.me();
  const w = (pub.wait || []).filter((id) => id !== me);
  const wait = !w.length ? t('allIn') : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t('waitN', { n: w.length });
  if (pub.stage === 'reveal') {
    if (!done(pub)) return `<p class="q-say big">${esc(t('reveal'))}</p>`;
    const ready = pub.ready.includes(me);
    const sub = pub.mode === 'straw' ? (pub.moves.length ? pub.moves.slice(0, 3).map(([a, b]) => t('swaps', { a: K.rawName(K.P(a)), b: K.rawName(K.P(b)) })).join(' · ') : t('noSwaps')) : '';
    return `<p class="q-say big"><span>${esc(payText(pub.pay))}${sub ? `<small>${esc(sub)}</small>` : ''}</span></p>${K.P(me) ? `<button class="lc-btn big primary" data-action="show" ${ready ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t('next'))}</button>` : ''}`;
  }
  if (pub.stage === 'race') return `<button class="lc-btn big primary" data-action="cheer">${esc(t('cheer'))}</button>`;
  if (!pub.in.includes(me)) return `<p class="q-say"><span>${esc(K.P(me) ? t('watch') : t('m_' + pub.mode))}<small>${esc(wait)}</small></span></p>`;
  const mine = pub.wait.includes(me);
  if (pub.mode === 'cups') return `<p class="q-say big"><span>${esc(mine ? t('cupQ') : t('cupMine', { n: pub.own[me] + 1 }))}<small>${esc(wait)}</small></span></p>`;
  if (pub.mode === 'straw') return priv.pick ? `<p class="q-say big"><span>${esc(priv.pick === 'keep' ? t('kept') : t('swapTo', { name: K.nm(priv.pick) }))}<small>${esc(wait)}</small></span></p>` : `<p class="q-say">${esc(t('strawQ'))}</p><button class="lc-btn big primary" data-action="keep">${esc(t('keep'))}</button><p class="q-say"><small>${esc(t('orTap'))}</small></p>`;
  return mine ? `<button class="lc-btn big primary wt-pour ${ui.pour?.on ? 'on' : ''}" data-action="pour">${esc(t(ui.pour?.on ? 'pourStop' : 'pourStart'))}</button><p class="q-say"><small>${esc(t('pourQ'))}</small></p>` : `<p class="q-say big"><span>${esc(t('pourDone'))}<small>${esc(wait)}</small></span></p>`;
}

function pourTap() {
  const pub = K.app.pub;
  if (pub.stage !== 'pour' || !pub.wait.includes(K.me())) return;
  if (!ui.pour) {
    const T0 = 2500 + (pub.seed % 9) * 130;
    ui.pour = { on: true, at: performance.now(), T: T0, v: 0 };
    sfx.pour();
    const go = (now) => {
      const u = ui.pour;
      if (!u?.on) return;
      const x = (now - u.at) / u.T;
      u.v = Math.max(0, 100 * (0.55 * x + 0.45 * x * x + 0.025 * Math.sin(x * 14)));
      $('.wt-glass')?.style.setProperty('--v', `${Math.min(100, u.v)}%`);
      if (u.v >= 104) { stopPour(105); return; }
      ui.raf = requestAnimationFrame(go);
    };
    ui.raf = requestAnimationFrame(go);
    paint(pub, K.app.priv);
  } else if (ui.pour.on && performance.now() - ui.pour.at > 120) stopPour(ui.pour.v);
}
function stopPour(v) {
  ui.pour.on = false;
  cancelAnimationFrame(ui.raf);
  const pub = K.app.pub;
  const el = $('.wt-glass');
  if (v > 100) { sfx.spill(); shake(0.5); buzz([60, 40, 60]); burst(el, { n: 30, colors: ['#c47a2c', '#8f4f16'], speed: 10 }); } else { sfx.stop(); buzz(25); if (Math.abs(v - pub.line) < 2) { sfx.perfect(); wave(el, { color: '#ffd76a', size: 180 }); } }
  word(el, offText(pub, v), { color: '#ffe3a6', size: 34 });
  ui.pour = null;
  K.act('pour', { v });
}

function run(pub) {
  cancelAnimationFrame(ui.raf);
  const t0 = performance.now() - (pub.stage === 'race' ? pub.age : 1e6);
  const lanes = $$('.lane');
  let beat = 0;
  const pos = (id, x) => { const p = pub.runs[id]; const f = Math.max(0, Math.min(1, x)) * (p.length - 1); const i = Math.min(p.length - 2, Math.floor(f)); return p[i] + (p[i + 1] - p[i]) * (f - i); };
  const go = (now) => {
    if (!lanes[0]?.isConnected) return;
    const x = (now - t0 - 900) / (R.RACE_MS - 1500);
    const at = lanes.map((el) => [el.dataset.pid, pos(el.dataset.pid, x)]);
    lanes.forEach((el, i) => el.style.setProperty('--x', at[i][1].toFixed(2)));
    if (x > 0.12 && x < 1 && now - beat > 1300) {
      beat = now;
      sfx.hoof();
      at.sort((a, b) => b[1] - a[1]);
      const lead = at[0][0];
      const last = at[at.length - 1][0];
      const say = lead !== ui.lead ? t('leads', { name: K.nm(lead) }) : last !== ui.last ? t('lastIs', { name: K.nm(last) }) : '';
      if (lead !== ui.lead) sfx.lead();
      ui.lead = lead; ui.last = last;
      if (say) { ui.say = say; setHtml($('.wt-say'), esc(say)); move($('.wt-say'), 'pop'); }
    }
    if (x < 1) ui.raf = requestAnimationFrame(go);
  };
  ui.raf = requestAnimationFrame(go);
}

function paint(pub, priv = {}) {
  $('#phaseTitle').textContent = t('m_' + pub.mode);
  $('#phaseSub').textContent = t('set_pay') + (getLang() === 'zh' ? '：' : ': ') + t('pay_n', { n: pub.k });
  mainHtml(pub, priv);
  setHtml($('.q-panel'), panelHtml(pub, priv));
}
function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play') return;
  build(pub.mode);
  document.body.classList.toggle('sh-my-turn', (pub.wait || []).includes(K.me()));
  const key = `${pub.turnId}:${pub.stage}`;
  const changed = ui.key !== key;
  ui.key = key;
  if (changed) { T.clear(); if (ui.pour) { ui.pour = null; cancelAnimationFrame(ui.raf); } }
  if (!changed) { paint(pub, priv); return; }
  if (pub.stage === 'race') { ui.lead = ''; ui.last = ''; setHtml($('.wt-say'), esc(t('raceGo'))); if (!re) { sfx.go(); setHeat(0.8); } }
  if (pub.stage !== 'reveal' || re || document.hidden || pub.age > 2500) { ui.step = 9; paint(pub, priv); return; }
  ui.step = pub.mode === 'race' ? 2 : 1;
  paint(pub, priv);
  const at = (ms, fn) => T.later(ms, () => { if (K.app.pub?.turnId === pub.turnId) fn(K.app.pub); });
  const gap = pub.mode === 'race' ? 200 : 1300;
  if (gap > 500) sfx.drum();
  setHeat(0.9);
  if (pub.mode !== 'race') at(gap, (p) => { ui.step = 2; paint(p, K.app.priv); $$('.cp.hot, .wt-list .dk').slice(0, 24).forEach((el, i) => { move(el, 'flip', { delay: i * 25 }); if (i < 6) T.later(i * 60, sfx.hot); }); });
  at(gap + (pub.mode === 'straw' ? 1500 : pub.mode === 'race' ? 0 : 700), (p) => { ui.step = 3; paint(p, K.app.priv); landed(p); });
}
function landed(pub) {
  const mine = pub.pay.includes(K.me());
  sfx.cold();
  sfx.paid(mine);
  shake(0.5);
  buzz(mine ? [80, 40, 120] : 40);
  pub.pay.forEach((id) => { const el = $(`.wt-main [data-pid="${CSS.escape(id)}"]`); if (el) { move(el, 'thud'); wave(el, { color: '#9fdcff', size: 150 }); smoke(el, { n: 6, color: '#bfe6ff', size: 24 }); } });
  slam(payText(pub.pay), { color: '#ffd9a0', ms: 1700 });
  setHeat(0.3);
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.3); }
  if (prev?.turnId === pub.turnId && pub.wait?.length < prev.wait?.length) {
    const went = prev.wait.filter((id) => !pub.wait.includes(id) && id !== K.me());
    if (went.length) sfx.other();
    went.forEach((id) => { const el = $(`.wt-main [data-pid="${CSS.escape(id)}"]`); if (el) move(el, 'pop'); });
  }
  evs.filter((e) => e.k === 'cheer').slice(-3).forEach((e) => { const el = $(`.lane[data-pid="${CSS.escape(e.pid)}"] .rn`); if (el) { move(el, 'wobble'); word(el, t('cheer'), { color: '#ffd76a', size: 20, ms: 800 }); } });
}
function results(pub, { fresh }) {
  T.clear();
  cancelAnimationFrame(ui.raf);
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const mine = r.pay.includes(K.me());
  const tab = K.seated().map((p) => ({ p, n: pub.tab[p.id] || 0 })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const nextM = R.MODES[(R.MODES.indexOf(pub.settings.mode) + 1) % R.MODES.length];
  setHtml($('#results'), `<div class="res-side wt-res"><div class="wt-pay">${r.pay.map((id) => K.P(id)).filter(Boolean).map((p) => K.av(p)).join('')}</div><div class="sh-hero"><h2>${esc(mine && r.pay.length === 1 ? t('overYou') : t('overT', { names: names(r.pay), n: r.pay.length }))}</h2><p>${esc(t('thanks'))}</p>${r.close && K.P(r.close) ? `<p class="muted">${esc(t('close', { name: K.nm(r.close) }))}</p>` : ''}</div>${K.againBtns()}<button class="lc-btn ghost host-only" data-action="nextmode">${mi(nextM)}${esc(t('m_' + nextM))}</button></div><div class="scroll"><div class="lc-card"><h3>${esc(t('tab'))}</h3><p class="muted">${esc(t('tabD'))}</p><div class="wt-tab">${tab.map((x) => `<div>${K.av(x.p, 'xs')}<span>${esc(K.nm(x.p.id))}</span><b>${x.n}</b></div>`).join('')}</div></div></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (!mine) fireworks(2);
  const el = $('.wt-pay');
  move(el, 'thud');
}
document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (!p || p.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === ' ' && p.stage === 'pour' && !document.activeElement?.closest('button:not(.wt-pour)')) { e.preventDefault(); if (!e.repeat) pourTap(); } else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('.q-panel .primary:not(:disabled)')?.click();
});
K.boot();
