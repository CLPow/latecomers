import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, stream, fireworks } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { opt, buzz, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const F = [
  '<path fill="#d92f2f" stroke="#fff3dc" d="M16 29C7 25 3 17 5 12c2-4 7-4 11-2 4-2 9-2 11 2 2 5-2 13-11 17z"/><path fill="#3f8f3c" stroke="#fff3dc" d="M8 9l5-1 3-5 3 5 5 1-5 3-3-2-3 2z"/><path stroke="#ffe08a" d="M11 16v.1M16 15v.1M21 16v.1M13 21v.1M19 21v.1M16 25v.1"/>',
  '<circle cx="16" cy="16" r="12.500" fill="#6fb52c" stroke="#1d3a08"/><circle cx="16" cy="16" r="8.500" fill="#d8f09a" stroke="none"/><path stroke="#6fb52c" d="M16 8v16M9 12l14 8M23 12L9 20"/>',
  '<path fill="#6a35a8" stroke="#fff3dc" d="M16 8c9 0 12 7 11 12-1 6-6 9-11 9s-10-3-11-9C4 15 7 8 16 8z"/><path stroke="#fff3dc" fill="none" d="M16 8V3M16 6c3-3 6-3 8-2M12 13c-3 2-4 5-3 8"/>',
  '<path fill="#ffce2e" stroke="#4a3200" d="M5 6c1 12 9 19 23 18 1-1 1-3-1-3C17 21 11 14 9 5c-1-1-4-1-4 1z"/><path stroke="#4a3200" fill="none" d="M10 13c3 6 8 9 14 10"/>',
];
const fruit = (f) => `<svg viewBox="0 0 32 32" fill="none" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${F[f]}</svg>`;
const SPOT = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9] };
const card = (f, n) => `<div class="cd n${n}" role="img" aria-label="${n} ${esc(t('fr' + f))}">${SPOT[n].map((p) => `<i style="grid-area:${Math.ceil(p / 3)}/${((p - 1) % 3) + 1}">${fruit(f)}</i>`).join('')}</div>`;
const ui = { n: 0, at: 0, why: null, wonN: -1, mine: false };
const T = clockwork();
let K;

const game = {
  id: 'snap-bell', prefix: 'sb', rules: R, passOpen: true,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hc">${card(1, 3)}</span>`, t('h1'), t('h1b')], [`<span class="hc">${card(0, 2)}${card(0, 3)}</span>`, t('h2'), t('h2b')], [`<img class="hwi" src="${artUrl('snap-bell', 'bell')}" alt="">`, t('h3'), t('h3b')], [`<span class="hc">${card(3, 4)}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_mode'), '', 'mode', R.MODES, st.mode, (v) => t('m_' + v), host) + opt(t('set_mins'), '', 'mins', R.MINS, st.mins, (n) => t('mins_n', { n }), host) + opt(t('set_speed'), '', 'speed', R.SPEEDS, st.speed, (v) => t('sp_' + v), host),
  rulesHtml: () => rulesList(4),
  waitingFor: () => null,
  hideTimer: () => false,
  tick: () => sfx.tick(),
  reset: () => { T.clear(); Object.assign(ui, { n: 0, at: 0, why: null, wonN: -1 }); },
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'win' ? t('lg_win', { name: K.nm(e.pid), n: e.q, s: (e.rt / 1000).toFixed(2) }) : e.k === 'wrong' ? t('lg_wrong', { name: K.nm(e.pid) }) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: { view: (b) => { ui.look = Number(b.dataset.t); ui.n = 0; render(K.app.pub); } },
};
K = createGame(game);
const passing = () => K.pass.on && K.app.pub?.pass?.length > 1;
const tableOf = (pub) => pub.tables.find((x) => x.ids.includes(K.me())) || pub.tables.find((x) => x.k === ui.look) || pub.tables[0];

function press(id) {
  const pub = K.app.pub;
  if (pub?.phase !== 'play' || pub.stage !== 'ring') return;
  const tb = pub.tables.find((x) => x.ids.includes(id));
  if (!tb || !tb.n || tb.show || tb.lock.includes(id) || tb.rang.includes(id)) return;
  const m = { n: ui.n || tb.n, rt: Math.round(performance.now() - ui.at) };
  if (K.pass.on) K.app.host.as(id, { a: 'ring', ...m }); else K.act('ring', m);
  sfx.ring();
  buzz(30);
  const el = document.querySelector(`.bell[data-ring="${CSS.escape(id)}"]`);
  if (el) { move(el, 'thud', { ms: 260 }); wave(el, { color: '#ffd76a', size: 170 }); }
}
document.addEventListener('pointerdown', (e) => { const b = e.button > 0 ? null : e.target.closest('.bell[data-ring]'); if (b) { e.preventDefault(); press(b.dataset.ring); } });
document.addEventListener('click', (e) => { if (e.detail) setTimeout(() => { const el = document.activeElement; if (!K.covered() && el?.tagName === 'BUTTON' && el.closest('#table')) el.blur(); }); });
document.addEventListener('keydown', (e) => {
  if (e.repeat || K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === ' ' || e.key === 'Enter') {
    if (document.activeElement?.closest('button:not(.bell), a')) return;
    e.preventDefault();
    press(passing() ? K.app.pub.pass[0] : K.me());
  } else if (passing() && /^[1-8]$/.test(e.key)) press(K.app.pub.pass[e.key - 1]);
});

function build(pub) {
  const kind = passing() ? `pass p${pub.pass.length}` : 'solo';
  if ($('.sb')?.dataset.kind === kind) return;
  $('#game').innerHTML = `<div class="sb ${kind}" data-kind="${kind}"><div class="sb-folk"></div><div class="sb-cards"></div><div class="sb-info"></div><div class="sb-bells"></div></div>`;
}
const bell = (id, cls = '', name = '') => `<button class="bell ${cls}" data-ring="${esc(id)}" aria-label="${esc(t('bell'))}"><img src="${artUrl('snap-bell', 'bell')}" alt="" draggable="false">${name}</button>`;
function sumList(s) {
  const l = s.map((n, f) => [n, f]).filter(([n]) => n);
  return l.length ? l.map(([n, f]) => `<span class="fc">${fruit(f)}${n}</span>`).join('') : esc(t('none'));
}
function infoHtml(pub, tb) {
  const me = K.me();
  if (tb.show) {
    const w = tb.show.rows[0];
    return `<div class="won"><b>${w.id === me && !passing() ? esc(t('wonYou')) : esc(t('won', { name: K.nm(w.id) }))}</b><div class="rts">${tb.show.rows.slice(0, 4).map((r) => `<span class="${r.id === me ? 'me' : ''}">${esc(K.nm(r.id))} ${esc(t('sec', { n: (r.rt / 1000).toFixed(2) }))}${r.n ? ` <em>${esc(t('plus', { n: r.n }))}</em>` : ''}</span>`).join('')}</div></div>`;
  }
  if (ui.why && performance.now() - ui.why.at < 1900) return `<div class="bad"><b>${esc(ui.why.mine ? t(ui.why.early ? 'early' : 'wrong') : t('someWrong', { name: K.nm(ui.why.id) }))}</b><div class="rts">${sumList(ui.why.s)}</div></div>`;
  if (!tb.n) return `<div class="won"><b>${esc(t('ready'))}</b></div>`;
  if (tb.rang.length) return `<div class="won"><b>${esc(t('rang'))}</b></div>`;
  return `<div class="pot"><i></i><b class="big-n">${tb.pot}</b><span>${esc(t('pot', { n: '' }).trim())}</span></div>`;
}

function render(pub) {
  if (pub.phase !== 'play') return;
  build(pub);
  document.body.classList.remove('sh-my-turn');
  const tb = tableOf(pub);
  const me = K.me();
  const mine = tb.ids.includes(me);
  $('#phaseTitle').textContent = pub.tables.length > 1 ? t('table', { n: tb.k + 1 }) : t('gameName');
  $('#phaseSub').textContent = K.P(me) && !passing() ? t('cards', { n: K.P(me).score }) : t('pot', { n: tb.pot });
  const slots = $('.sb-cards');
  slots.className = `sb-cards k${tb.size} ${tb.show ? 'show' : ''}`;
  slots.classList.toggle('few', tb.size === 4);
  if (setHtml(slots, tb.slots.map((c, i) => `<div class="slot ${tb.show && c && c[0] === tb.show.f ? 'hit' : ''}" data-i="${i}">${c ? card(c[0], c[1]) : ''}</div>`).join('')) || ui.n !== tb.n) {
    if (tb.n && ui.n !== tb.n) {
      ui.n = tb.n;
      ui.at = performance.now();
      requestAnimationFrame(() => { if (ui.n === tb.n) ui.at = performance.now(); });
      const i = tb.slots.findIndex((c) => c && c[2] === tb.n);
      const el = $(`.slot[data-i="${i}"] .cd`);
      if (el && !document.hidden) { sfx.flip(); el.animate([{ translate: '0 -24%', scale: 1.12, opacity: 0.35 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 130, easing: 'ease-out' }); }
    }
  }
  const folk = tb.ids.map((id) => K.P(id)).filter(Boolean);
  const list = folk.length > 8 ? K.ranked().filter((p) => p.id === me || folk.includes(p)).slice(0, 5).concat(K.P(me) || []).filter((p, i, a) => a.indexOf(p) === i) : folk;
  const other = pub.tables.length > 1 && document.documentElement.classList.contains('ff-desk') ? `<div class="ot"><b>${esc(t('others'))}</b>${pub.tables.filter((x) => x !== tb).map((x) => { const p = x.ids.map((id) => K.P(id)).filter(Boolean).sort((a, b) => b.score - a.score)[0]; return p ? `<span>${esc(t('table', { n: x.k + 1 }))} · ${esc(K.nm(p.id))} ${p.score}</span>` : ''; }).join('')}</div>` : '';
  setHtml($('.sb-folk'), `<div class="fk">${list.map((p) => `<button class="pc vt ${p.id === me && !passing() ? 'me' : ''} ${p.on || p.bot ? '' : 'off'} ${tb.lock.includes(p.id) ? 'lk' : ''} ${tb.show?.rows[0].id === p.id ? 'win' : ''}" data-pid="${esc(p.id)}" tabindex="-1">${K.av(p, 'xs')}<span>${esc(K.nm(p.id))}</span><b>${p.score}</b></button>`).join('')}</div>${other}`);
  setHtml($('.sb-info'), infoHtml(pub, tb));
  const bells = passing() ? pub.pass.map((id) => { const p = K.P(id); return p ? bell(id, tb.lock.includes(id) ? 'lk' : '', `<span style="--c:${esc(p.color)}">${esc(K.rawName(p))} · ${p.score}</span>`) : ''; }).join('') : mine ? bell(me, `${tb.lock.includes(me) ? 'lk' : ''}`, `<span>${esc(tb.lock.includes(me) ? t('lock') : document.documentElement.classList.contains('ff-desk') ? t('space') : t('bell'))}</span>`) : K.P(me) ? `<p class="q-say">${esc(t('watch'))}</p>` : '';
  setHtml($('.sb-bells'), bells);
}

function events(evs, pub, { fresh }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.35); }
  const tb = tableOf(pub);
  const me = K.me();
  for (const e of evs) {
    if (e.t !== tb.k) continue;
    if (e.k === 'wrong') {
      ui.why = { at: performance.now(), id: e.pid, mine: e.pid === me && !passing(), early: e.early, s: e.sums };
      T.later(1950, () => { if (K.app.pub?.phase === 'play') render(K.app.pub); });
      sfx.wrong();
      const el = seatOf(e.pid, '.sb-folk');
      if (el) move(el, 'hit');
      if (ui.why.mine) { shake(0.5); buzz([50, 40, 80]); }
      render(pub);
    }
    if (e.k === 'win') {
      const mine = e.pid === me && !passing();
      const at = seatOf(e.pid, '.sb-folk');
      if (mine) { sfx.mine(); buzz([20, 30, 20]); slam(t('wonYou'), { sub: `${t('sec', { n: (e.rt / 1000).toFixed(2) })} · ${t('plus', { n: e.q })}`, color: '#ffd76a', ms: 1200 }); burst($('.sb-cards'), { n: 34, colors: ['#d92f2f', '#6fb52c', '#6a35a8', '#ffce2e'] }); } else sfx.theirs();
      if (at) { stream($('.sb-info'), at, { n: Math.min(10, e.q) }); move(at, 'pop'); }
      $$('.slot.hit .cd').forEach((el) => move(el, 'pop'));
    }
  }
  if (pub.left && pub.left < 11000 && !ui.end) { ui.end = true; K.toast(t('timeUp')); setHeat(0.9); }
  if (pub.left > 20000) ui.end = false;
}
function results(pub, { fresh }) {
  T.clear();
  const r = pub.result;
  const rk = K.ranked();
  const val = { quick: (x) => (x.fast / 1000).toFixed(2), ringer: (x) => x.ok, jumpy: (x) => x.bad };
  setHtml($('#results'), resultsHtml(K, rk, rk.length > 1 && rk[0].score === rk[1].score ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), awards(K, r.awards, (k, id) => (r.stats[id] ? val[k](r.stats[id]) : ''))));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}
K.boot();
