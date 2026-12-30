import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, flash, smoke, stream, fireworks, boom, sparks } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { watchGrid } from '../../shared/desks.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const pic = (n) => artUrl('lift-panic', n);
const G = {
  cable: '<path d="M9 3c6 5 6 9 0 13s-6 8 0 13M17 3c6 5 6 9 0 13s-6 8 0 13M20 16l7-3M20 19l6 4"/>',
  smoke: '<path d="M8 27c-5-4 3-7 0-12s3-6 1-11M16 27c-5-4 3-7 0-12s3-6 1-11M24 27c-5-4 3-7 0-12s3-6 1-11"/>',
  flicker: '<path d="M16 3v5M10 14a6 6 0 0 1 12 0c0 4-3 4-3 8h-6c0-4-3-4-3-8zM13 26h6M4 12l3 1M28 12l-3 1M5 21l3-2M27 21l-3-2"/>',
  rattle: '<path d="M11 9h10v14H11zM7 12v8M25 12v8M3 14v4M29 14v4"/>',
  up: '<path d="M16 27V6M7 15l9-9 9 9"/>', out: '<path d="M14 5H5v22h9M12 16h16M21 9l7 7-7 7"/>',
};
const gi = (k) => `<svg class="gi" viewBox="0 0 32 32" aria-hidden="true">${G[k]}</svg>`;
const ui = { key: '', step: 9 };
const T = clockwork();
let grid = null;
let K;

const game = {
  id: 'lift-panic', prefix: 'lp', rules: R, passOpen: true,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<img class="hwi" src="${pic('loot2')}" alt="">`, t('h1'), t('h1b')], [`<span class="hw2">${gi('up')}${gi('out')}</span>`, t('h2'), t('h2b')], [`<img class="hwi" src="${pic('cable')}" alt="">`, t('h3'), t('h3b')], [`<img class="hwi" src="${pic('loot1')}" alt="">`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_rides'), '', 'rides', R.RIDES, st.rides, (n) => t('rides_n', { n }), host) + opt(t('set_risk'), '', 'risk', R.RISKS, st.risk, (v) => t('r_' + v), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4),
  waitingFor: (pub) => (pub.stage === 'choose' ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  hideTimer: (pub) => pub.stage !== 'choose',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { T.clear(); Object.assign(ui, { key: '', step: 9 }); },
  describe: (e) => (e.k === 'start' ? t('lg_start', { n: e.rides }) : e.k === 'ride' ? t('lg_ride', { n: e.q }) : e.k === 'warn' ? t('lg_warn', { f: e.floor, w: t('w_' + e.w) }) : e.k === 'loot' ? t('lg_loot', { f: e.floor, n: e.each }) : e.k === 'off' ? t('lg_off', { n: e.q, f: e.floor, g: e.got }) : e.k === 'drop' ? t('lg_drop', { f: e.floor, n: e.q }) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: {
    go: (b) => { const off = b.dataset.off === '1'; if (K.act('go', { off })) return; off ? sfx.off() : sfx.stay(); buzz(18); const el = seatOf(K.me(), '.q-desks'); if (el) { wave(el, { size: 60 }); move(el, 'pop'); } },
    undo: () => { K.act('undo'); sfx.undo(); },
    shake: () => { K.act('shake'); },
    nextride: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);

function build() {
  if ($('.lp')) return;
  $('#game').innerHTML = '<div class="lp"><div class="lp-lift"><div class="lp-dial"><b></b><span></span></div><div class="lp-shaft"><div class="lp-card"></div><i class="dl"></i><i class="dr"></i></div><div class="lp-warn"></div></div><div class="lp-bag"></div><div class="q-desks"></div><div class="q-panel"></div><div class="lp-dark"></div></div>';
  grid = watchGrid($('.q-desks'), () => $('.q-desks').childElementCount, () => ({ ratio: 1.12, gap: 5, min: 20, max: document.documentElement.classList.contains('ff-desk') ? 118 : 84 }));
}
const old = (pub) => pub.stage === 'floor' && ui.step < 1;
const falling = (pub) => pub.stage === 'drop' && ui.step < 3;

function cardHtml(pub) {
  if (pub.stage === 'home') return `<img src="${pic('loot2')}" alt=""><div class="cp"><b>${esc(t('home'))}</b><span>${esc(t('homeD'))}</span></div>`;
  if (pub.stage === 'drop' && ui.step >= 3) return `<img src="${pic('drop')}" alt=""><div class="cp bad"><b>${esc(t('drop'))}</b><span>${esc(t('dropWhy', { w: t('w_' + pub.card.w) }))}</span></div>`;
  const c = pub.card;
  if (!c) return '';
  if (c.w) return `${c.w === 'rattle' ? `<div class="ratt">${gi('rattle')}</div>` : `<img src="${pic(c.w)}" alt="">`}<div class="cp bad"><b>${esc(t('w_' + c.w))}</b><span>${esc(pub.stage === 'drop' ? '' : t('warn1', { w: t('w_' + c.w) }))}</span></div>`;
  return `<img src="${pic('loot' + c.look)}" alt=""><div class="cp"><b>${esc(t('each', { n: c.each }))}</b><span>${esc(t('total', { n: c.v }))}</span></div>`;
}
function seatHtml(pub, p) {
  const inside = pub.inside.includes(p.id);
  const fell = pub.stage === 'drop' && inside && ui.step >= 3;
  const left = pub.off.some((x) => x.id === p.id) && pub.stage !== 'choose';
  const got = pub.gone[p.id];
  const cls = [p.id === K.me() ? 'me' : '', p.on || p.bot ? '' : 'off', inside ? '' : 'out', pub.locked?.includes(p.id) ? 'lk' : '', fell ? 'op bad' : left ? 'op good' : ''].join(' ');
  return `<button class="dk vt ${cls}" data-pid="${esc(p.id)}" tabindex="-1">${K.av(p)}<span class="nm">${esc(K.nm(p.id))}</span><em>${fell ? '0' : got !== undefined ? `+${got}` : p.score}</em>${pub.locked?.includes(p.id) ? `<i class="ok">${ic('check')}</i>` : ''}</button>`;
}
function panelHtml(pub, priv) {
  const me = K.me();
  const mine = K.P(me);
  const inside = pub.inside.includes(me);
  const got = pub.gone[me];
  if (['drop', 'home'].includes(pub.stage)) {
    if (falling(pub)) return '';
    const say = pub.stage === 'home' ? (got !== undefined ? t('youSafe', { n: got }) : t('home')) : inside ? t('youFell', { n: pub.held }) : got !== undefined ? t('youOut') : t('drop');
    const sub = pub.stage === 'drop' ? t('lostN', { n: pub.inside.length, g: pub.held }) : t('homeD');
    const ready = pub.ready.includes(me);
    return `<p class="q-say big ${pub.stage === 'drop' && inside ? 'bad' : ''}"><span>${esc(say)}<small>${esc(sub)}</small></span></p>${mine && !mine.spectator ? `<button class="lc-btn big primary" data-action="nextride" ${ready ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t(pub.ride === pub.rides - 1 ? 'nextLast' : 'next'))}</button>` : ''}`;
  }
  if (pub.stage === 'floor') {
    const o = pub.off;
    if (!old(pub)) return '';
    const g = o[0]?.n;
    return `<p class="q-say big">${esc(!o.length ? (pub.floor > 1 ? t('noOff') : t('floor', { n: 1 })) : o.some((x) => x.id === me) ? t('youSafe', { n: g }) : o.length === 1 ? t('gotOff1', { name: K.nm(o[0].id), g }) : t('gotOff', { n: o.length, g }))}</p>`;
  }
  const w = pub.wait.filter((id) => id !== me);
  const wait = !w.length ? '' : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t('waitN', { n: w.length });
  if (!inside) return `<p class="q-say"><span>${esc(got !== undefined ? t('youSafe', { n: got }) : mine ? t('watch') : t('inN', { n: pub.inside.length }))}<small>${esc(wait)}</small></span></p>${got !== undefined ? `<button class="lc-btn ghost" data-action="shake">${gi('cable')}${esc(t('shake'))}</button>` : ''}`;
  if (priv.pick) return `<p class="q-say"><span>${esc(t(priv.pick === 'off' ? 'youOff' : 'youStay'))}<small>${esc(wait)}</small></span></p><button class="lc-btn ghost" data-action="undo">${esc(t('undo'))}</button>`;
  return `<div class="lp-go"><button class="gb off" data-action="go" data-off="1">${gi('out')}<span><b>${esc(t('off_'))}</b><small>${esc(t('offD', { n: pub.held }))}</small></span></button><button class="gb up" data-action="go">${gi('up')}<span><b>${esc(t('stay'))}</b><small>${esc(pub.risk ? t('stayD', { n: pub.risk }) : t('stayD0'))}</small></span></button></div>`;
}

function paint(pub, priv = {}) {
  const me = K.me();
  const pre = old(pub);
  $('#phaseTitle').textContent = t('ride', { n: pub.ride + 1, m: pub.rides });
  $('#phaseSub').textContent = t('inN', { n: pub.stage === 'home' ? 0 : pub.inside.length });
  $('.lp').className = `lp s-${pub.stage} st-${ui.step} ${pre || (pub.stage === 'drop' && ui.step < 1) ? 'shut' : ''} ${falling(pub) && ui.step >= 1 ? 'dark' : ''}`;
  setHtml($('.lp-dial b'), String(pre ? Math.max(1, pub.floor - 1) : pub.floor));
  setHtml($('.lp-dial span'), esc(t('floor', { n: '' }).trim()));
  if (!pre) setHtml($('.lp-card'), cardHtml(pub));
  setHtml($('.lp-warn'), pub.kinds.map((w) => { const n = (pub.seen[w] || 0) - (pre && pub.card?.w === w ? 1 : 0); return `<div class="wn ${n ? 'lit' : ''} ${n > 1 && ui.step >= 1 ? 'two' : ''}" data-w="${w}">${gi(w)}<span>${esc(t('w_' + w))}</span></div>`; }).join(''));
  const minus = pre && pub.card?.each ? pub.card.each : 0;
  const mine = pub.inside.includes(me);
  setHtml($('.lp-bag'), ['choose', 'floor'].includes(pub.stage) ? `<span>${esc(t(mine ? 'bag' : 'bagAll'))}</span><b class="big-n">${pub.held - minus}</b>${pub.rest && !pre ? `<small>${esc(t('tip', { n: pub.rest }))}</small>` : ''}` : '');
  if (setHtml($('.q-desks'), K.seated().map((p) => seatHtml(pub, p)).join(''))) grid();
  setHtml($('.q-panel'), panelHtml(pub, priv));
}

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const key = `${pub.turnId}:${pub.stage}`;
  const changed = ui.key !== key;
  ui.key = key;
  if (changed) T.clear();
  document.body.classList.toggle('sh-my-turn', pub.stage === 'choose' && pub.wait.includes(K.me()));
  if (!changed) { paint(pub, priv); return; }
  if (re || document.hidden || pub.age > 3000 || !['floor', 'drop'].includes(pub.stage)) { ui.step = 9; paint(pub, priv); return; }
  ui.step = 0;
  paint(pub, priv);
  const at = (ms, fn) => T.later(ms, () => { if (K.app.pub?.turnId === pub.turnId) fn(K.app.pub); });
  const step = (n) => { ui.step = n; paint(K.app.pub, K.app.priv); };
  const wait = pub.off.length ? 1500 : 450;
  if (pub.off.length) {
    sfx.out();
    pub.off.slice(0, 8).forEach((x, i) => { const el = seatOf(x.id, '.q-desks'); move(el, 'pop', { delay: i * 60 }); if (el && i < 5) burst(el, { n: 9, speed: 5, size: 7, life: 32 }); });
    if (pub.off.some((x) => x.id === K.me())) { sfx.gain(pub.off[0].n); stream($('.lp-bag'), seatOf(K.me(), '.q-desks'), { n: 7 }); }
  }
  at(wait, (p) => { step(1); sfx.up(); move($('.lp-dial'), 'pop'); if (p.stage === 'drop') { warned(p); setHeat(1); } else at(260, landed); });
  if (pub.stage !== 'drop') return;
  at(wait + 1100, () => { step(2); sfx.dark(); });
  at(wait + 2300, (p) => { step(3); fell(p); });
}
function warned(pub) { const w = pub.card.w; sfx.warn(w); const el = $(`.wn[data-w="${w}"]`); move(el, 'hit'); sparks(el, { n: 22, color: '#ff8a4c' }); shake(0.4); buzz([50, 30, 50]); }
function landed(pub) {
  const c = pub.card;
  if (c.w) { warned(pub); flash('#ff8a4c', 0.25, 200); setHeat(0.4 + 0.2 * Object.keys(pub.seen).length); return; }
  sfx.loot();
  move($('.lp-card'), 'pop');
  if (pub.inside.includes(K.me())) { stream($('.lp-card'), $('.lp-bag'), { n: Math.min(9, c.each + 2) }); sfx.gain(c.each); }
}
function fell(pub) {
  sfx.fall();
  shake(1);
  flash('#ffb07a', 0.4, 260);
  boom($('.lp-shaft'), { power: 1.1 });
  slam(t('drop'), { color: '#ff8a4c', ms: 1300, tone: 'light' });
  const mine = pub.inside.includes(K.me());
  buzz(mine ? [90, 40, 160] : 60);
  pub.inside.slice(0, 14).forEach((id, i) => { const el = seatOf(id, '.q-desks'); move(el, 'hit', { delay: i * 30 }); if (el && i < 9) smoke(el, { n: 3, color: '#5a2a18', size: 18 }); });
  if (!mine) sfx.safe();
  T.later(1500, () => setHeat(0.2));
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.2); }
  evs.forEach((e) => { if (e.k !== 'shake') return; sfx.shake(); move($('.lp-shaft'), 'wobble'); shake(0.25); K.toast(t('shook', { name: K.nm(e.pid) })); });
  if (pub.stage === 'home' && prev?.stage !== 'home') { sfx.out(); $$('.dk.op').slice(0, 8).forEach((el) => burst(el, { n: 9, speed: 6 })); setHeat(0); }
  if (pub.stage === 'choose' && prev?.turnId === pub.turnId && pub.locked.length > prev.locked.length) { sfx.other(); pub.locked.filter((id) => !prev.locked.includes(id)).forEach((id) => move(seatOf(id, '.q-desks'), 'pop')); }
}
function results(pub, { fresh }) {
  T.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const field = { brave: 'top', faller: 'fell', haul: 'best', stairs: 'early' };
  setHtml($('#results'), resultsHtml(K, rk, rk.length > 1 && rk[0].score === rk[1].score ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? '')));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}
document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (!p || p.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (p.stage === 'choose' && ['1', '2'].includes(e.key)) $$('.lp-go .gb')[e.key - 1]?.click();
  else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('.q-panel .primary:not(:disabled)')?.click();
});
K.boot();
