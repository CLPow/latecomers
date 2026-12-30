import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, fly, fireworks, flash, smoke } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { watchGrid } from '../../shared/desks.js';
import { seg, buzz } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const GREEN = '#8ff0b0';
const RED = '#ff7a5c';
const WHO = ['empty', 'cat', 'cleaner', 'courier'];
const whoOf = (o) => (o.boss ? 'boss' + o.who : WHO[o.who]);
const pic = (n) => artUrl('look-busy', n);
const G = {
  work: '<path d="M4 9h24v15H4zM11 9V6.500h10V9M4 15.500h24M14 14h4v3.500h-4z"/>',
  slack: '<path d="M8 11h16l-2.200 16H10.200zM7 11h18M17 11l3.500-8M12 21.500v.1M16 23.500v.1M20 21.500v.1M14 18.500v.1M18 18.500v.1"/>',
  meeting: '<path d="M3 5h26v14H3zM16 19v5M10 28l6-4 6 4M8 15l4-4 4 3 6-6"/>',
  blame: '<path d="M3 13h15l8-1.500a2 2 0 0 1 0 5H18M3 13v11h11a3 3 0 0 0 3-3v-1.500M3 13"/>',
};
const gi = (k) => `<svg class="gi" viewBox="0 0 32 32" aria-hidden="true">${G[k]}</svg>`;
const ui = { key: '', step: 0, timers: [], naming: false, hour: -1 };
let grid = null;
let K;
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const clearTimers = () => { ui.timers.forEach(clearTimeout); ui.timers = []; };
const sg = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const clock = (h) => ((9 + h - 1) % 12) + 1;

const door = (cls = '') => `<div class="lb-door ${cls}"><div class="fr"><div class="in"></div><div class="leaf"><i class="gl"></i><i class="hd"></i></div></div></div>`;

const game = {
  id: 'look-busy', prefix: 'lb', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hw2">${gi('work')}${gi('slack')}</span>`, t('h1'), t('h1b')], [`<img class="hwi" src="${pic('boss1')}" alt="">`, t('h2'), t('h2b')], ['<span class="hw3"><i class="b"></i><i></i><i class="b"></i><i></i></span>', t('h3'), t('h3b')], [`<span class="hw2">${gi('meeting')}${gi('blame')}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => `<div class="opt"><div class="opt-h">${esc(t('set_hours'))}</div>${seg('hours', R.HOURS, st.hours, (n) => t('hours_n', { n }), host)}</div>
    <div class="opt"><div class="opt-h">${esc(t('set_boss'))}</div>${seg('boss', R.BOSSES, st.boss, (v) => t('b_' + v), host)}</div>
    <div class="opt"><div class="opt-h">${esc(t('set_cards'))}<small>${esc(t('set_cardsd'))}</small></div>${seg('cards', [true, false], st.cards, (v) => t(v ? 'on' : 'no'), host)}</div>
    <div class="opt"><div class="opt-h">${esc(t('timer'))}</div>${seg('timer', R.TIMERS, st.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host)}</div>`,
  rulesHtml: () => `<ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}<li>${esc(t('last'))}</li></ul>`,
  waitingFor: (pub) => (pub.stage === 'pick' ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  hideTimer: (pub) => pub.stage !== 'pick',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { clearTimers(); Object.assign(ui, { key: '', step: 0, naming: false, hour: -1 }); },
  describe: (e) => (e.k === 'start' ? t('lg_start', { n: e.hours }) : e.k === 'door' ? (hush(e) ? '' : t(e.boss ? 'lg_boss' : 'lg_calm', { n: e.boss ? e.caught : e.slack })) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: {
    pick: (b) => pick(b.dataset.c), undo: () => { K.act('undo'); sfx.undo(); }, noname: () => { ui.naming = false; sfx.undo(); redraw(); },
    seat: (b) => { if (!ui.naming || b.dataset.pid === K.me()) return; ui.naming = false; send('blame', b.dataset.pid); },
    nexthour: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);
const redraw = () => render(K.app.pub, K.app.priv);
const hush = (e) => { const p = K.app.pub; return p?.stage === 'door' && e.hour === p.hour && ui.step < 3; };

function send(c, to) {
  if (K.act('pick', { c, to })) return;
  sfx.pick(c);
  buzz(18);
  const el = $(`.lb-desks [data-pid="${CSS.escape(K.me())}"]`);
  if (el) { wave(el, { size: 60 }); move(el, 'pop'); }
}
function pick(c) {
  if (c === 'blame') { ui.naming = true; sfx.tap(); redraw(); return; }
  ui.naming = false;
  send(c);
}

function build() {
  if ($('.lb')) return;
  $('#game').innerHTML = `<div class="lb"><div class="lb-top"><div class="lb-deck"></div>${door()}</div><div class="lb-desks q-desks"></div><div class="lb-panel"></div></div>`;
  grid = watchGrid($('.lb-desks'), () => $('.lb-desks').childElementCount, () => ({ ratio: 1.12, gap: 5, min: 20, max: document.documentElement.classList.contains('ff-desk') ? 132 : 92 }));
}

function deckHtml(pub) {
  const done = pub.stage !== 'door' || ui.step < 2;
  const boss = pub.boss - (done ? 0 : pub.out.boss);
  const calm = pub.calm - (done ? 0 : 1 - pub.out.boss);
  return `<div class="cnt b"><b>${boss}</b><span>${esc(t('bossN', { n: '' }).trim())}</span></div><div class="pile">${'<i class="b"></i>'.repeat(boss)}${'<i></i>'.repeat(calm)}</div><div class="cnt"><b>${calm}</b><span>${esc(t('calmN', { n: '' }).trim())}</span></div>`;
}

function deskHtml(pub, p) {
  const r = pub.stage === 'door' ? pub.out.rows[p.id] : null;
  const locked = pub.stage === 'pick' && pub.locked.includes(p.id);
  const open = r && ui.step >= 3;
  const now = r && !open ? p.score - r.d : p.score;
  const cls = [p.id === K.me() ? 'me' : '', locked ? 'lk' : '', p.on || p.bot ? '' : 'off', open ? `op ${r.d < 0 ? 'bad' : r.c === 'work' ? 'wk' : 'good'}` : '', ui.naming && p.id !== K.me() && (p.on || p.bot) ? 'aim' : ''].join(' ');
  return `<button class="dk vt ${cls}" data-action="seat" data-pid="${esc(p.id)}" ${ui.naming ? '' : 'tabindex="-1"'}>${K.av(p)}<span class="nm">${esc(K.nm(p.id))}</span>${open ? `<span class="act">${gi(r.c)}</span><em class="dl">${sg(r.d)}</em>` : `<em>${now}</em>`}${locked ? `<i class="ok">${ic('check')}</i>` : ''}</button>`;
}

const waitLine = (pub) => { const w = pub.wait.filter((id) => id !== K.me()); return !w.length ? '' : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t('waitN', { n: w.length }); };
function panelHtml(pub, priv) {
  const me = K.P(K.me());
  if (pub.stage === 'door') return doorPanel(pub);
  if (!me || me.spectator) return `<p class="lb-say"><span>${esc(t('watchOnly'))}<small>${esc(waitLine(pub))}</small></span></p>`;
  if (ui.naming) return `<p class="lb-say big">${esc(t('whoQ'))}</p><button class="lc-btn ghost" data-action="noname">${esc(t('cancel'))}</button>`;
  if (priv.pick) return `<p class="lb-say ok">${gi(priv.pick.c)}<span><b>${esc(t('chosen', { x: t(priv.pick.c) }))}</b><small>${esc(waitLine(pub))}</small></span></p><button class="lc-btn ghost" data-action="undo">${esc(t('undo'))}</button>`;
  const x = pub.hour === pub.total - 1 ? 2 : 1;
  const card = (c, d, off) => `<button class="cd c-${c}" data-action="pick" data-c="${c}" ${off ? 'disabled' : ''}>${gi(c)}<span><b>${esc(t(c))}</b><small>${esc(off ? t('usedUp') : d)}</small></span></button>`;
  return `<div class="lb-cards">${card('work', t('workD', { n: R.PAY.work * x }))}${card('slack', t('slackD', { a: R.PAY.slack * x, b: -R.PAY.caught * x }))}${pub.settings.cards ? card('meeting', t('meetingD'), priv.used?.meeting) + card('blame', t('blameD'), priv.used?.blame) : ''}</div>`;
}
function doorPanel(pub) {
  if (ui.step < 3) return `<p class="lb-say big">${esc(ui.step < 2 ? t('whos') : t('w_' + whoOf(pub.out)))}</p>`;
  const r = pub.out.rows[K.me()];
  const rows = Object.values(pub.out.rows);
  const caught = rows.filter((x) => x.caught).length;
  const sl = rows.filter((x) => x.c !== 'work').length;
  const sum = pub.out.boss ? (caught ? t('s_caught', { n: caught }) : t('s_none')) : sl === rows.length ? t('s_all') : sl ? t('s_slack', { n: sl }) : t('s_noslack');
  const v = !r ? t('v_none') : r.by ? t('v_blamed', { name: K.nm(r.by[0]) }) : r.caught ? t('v_caught') : r.c === 'work' ? t(pub.out.boss ? 'v_seen' : 'v_work') : r.c === 'blame' && r.to ? t('v_blame') : r.c === 'meeting' ? t('v_meeting') : t('v_slack');
  const ready = pub.ready.includes(K.me());
  return `<div class="lb-ver ${r?.d < 0 ? 'bad' : 'good'}"><b>${esc(v)}</b>${r ? `<span>${sg(r.d)}</span>` : ''}<small>${esc(sum)}</small></div>${K.P(K.me())?.spectator ? '' : `<button class="lc-btn big primary" data-action="nexthour" ${ready ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t(pub.hour === pub.total - 1 ? 'nextLast' : 'next'))}</button>`}`;
}

function paint(pub, priv) {
  const last = pub.hour === pub.total - 1;
  $('#phaseTitle').textContent = `${t('hour', { h: clock(pub.hour) })}`;
  $('#phaseSub').textContent = last ? t('last') : t('hourOf', { n: pub.hour + 1, m: pub.total });
  $('.lb').className = `lb s-${pub.stage} d-${pub.stage === 'door' ? ui.step : 0} ${ui.naming ? 'naming' : ''} ${last ? 'last' : ''}`;
  setHtml($('.lb-deck'), deckHtml(pub));
  if (pub.stage === 'door') setHtml($('.lb-door .in'), `<img src="${pic(whoOf(pub.out))}" alt="">`);
  if (setHtml($('.lb-desks'), K.seated().map((p) => deskHtml(pub, p)).join(''))) grid();
  setHtml($('.lb-panel'), panelHtml(pub, priv));
}

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const key = `${pub.turnId}:${pub.stage}`;
  const changed = ui.key !== key;
  ui.key = key;
  if (changed) { clearTimers(); ui.naming = false; }
  if (ui.naming && !pub.wait?.includes(K.me())) ui.naming = false;
  document.body.classList.toggle('sh-my-turn', pub.stage === 'pick' && pub.wait.includes(K.me()));
  if (pub.stage === 'pick') { ui.step = 0; paint(pub, priv); return; }
  if (!changed) { paint(pub, priv); return; }
  const past = 5600 - (pub.late ?? 0);
  if (re || past > 2400 || document.hidden) { ui.step = 3; paint(pub, priv); return; }
  ui.step = 0;
  paint(pub, priv);
  const cur = () => K.app.pub?.turnId === pub.turnId;
  const at = (ms, fn) => later(ms, () => { if (cur()) fn(K.app.pub); });
  at(250, (p) => { ui.step = 1; paint(p, K.app.priv); sfx.handle(); setHeat(1); });
  at(1650, (p) => { ui.step = 2; paint(p, K.app.priv); sfx.open(); opened(p); });
  at(3000, (p) => { ui.step = 3; paint(p, K.app.priv); land(p); });
}

function opened(pub) {
  const o = pub.out;
  const el = $('.lb-door');
  if (o.boss) {
    later(180, () => { sfx.boss(); shake(0.7); flash('#ffcf72', 0.35, 220); buzz([60, 40, 120]); slam(t('w_' + whoOf(o)), { color: RED, ms: 1000, tone: 'light' }); smoke(el, { n: 8, color: '#3a3320', size: 30 }); });
  } else later(180, () => { sfx.calm(WHO[o.who]); wave(el, { color: GREEN, size: 130 }); slam(t('w_' + whoOf(o)), { color: GREEN, ms: 900, tone: 'light', rays: false }); });
}
function land(pub) {
  const o = pub.out;
  const mine = o.rows[K.me()];
  $$('.lb-desks .dk').forEach((el, i) => {
    const r = o.rows[el.dataset.pid];
    if (!r) return;
    const d = Math.min(i, 14) * 35;
    move(el, r.d < 0 ? 'hit' : 'pop', { delay: d });
    if (i < 14) later(d + 60, () => (r.d < 0 ? smoke(el, { n: 3, color: '#7a2a1c', size: 16 }) : r.c !== 'work' && burst(el, { n: 8, speed: 5, size: 7, life: 32 })));
    for (const from of (r.by || []).slice(0, 3)) { const a = $(`.lb-desks [data-pid="${CSS.escape(from)}"]`); if (a) fly(`<b class="lb-fl">${gi('blame')}</b>`, a, el, { delay: 150, dur: 520, arc: 60 }); }
  });
  if (!mine) { sfx.room(o.boss); return; }
  if (mine.d < 0) { sfx.caught(); buzz([40, 50, 40]); } else { sfx.gain(mine.d); if (mine.c !== 'work') { const el = $('.dk.me'); if (el) burst(el, { n: 20, speed: 8 }); } }
  later(900, () => setHeat(0.3));
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.2); }
  if (pub.stage === 'pick' && ui.hour !== pub.hour) {
    ui.hour = pub.hour;
    sfx.hour();
    move($('.lb-deck'), 'pop');
    if (pub.hour === pub.total - 1) slam(t('last'), { color: '#ffcf72', ms: 1100 });
  }
  if (pub.stage === 'pick' && prev?.turnId === pub.turnId && pub.locked.length > prev.locked.length) {
    sfx.other();
    pub.locked.filter((id) => !prev.locked.includes(id)).forEach((id) => move($(`.lb-desks [data-pid="${CSS.escape(id)}"]`), 'pop'));
    setHeat(pub.wait.length <= 2 ? 0.7 : 0.3);
  }
}

function results(pub, { fresh }) {
  clearTimers();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const field = { month: 'work', slacker: 'slack', caught: 'caught', goat: 'blamed', snitch: 'blame' };
  const aw = Object.entries(r.awards).filter(([, id]) => id && K.P(id)).map(([k, id]) => `<div class="aw">${K.av(K.P(id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(id))} · ${esc(t(`aw_${k}_d`, { n: r.stats[id]?.[field[k]] ?? '' }))}</small></div></div>`).join('');
  setHtml($('#results'), `<div class="res-side">${K.podium(rk)}<div class="sh-hero"><h2>${esc(tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }))}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(rk)}</div></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}

document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (!p || p.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (p.stage === 'pick' && ['1', '2', '3', '4'].includes(e.key)) $(`.lb-cards [data-c="${R.MOVES[e.key - 1]}"]:not(:disabled)`)?.click();
  else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('.lb-panel .primary:not(:disabled)')?.click();
});
K.boot();
