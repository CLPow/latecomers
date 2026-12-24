import './strings.js';
import { createGame, $, esc, setHtml } from '../../shared/kit.js';
import { t, L } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, fly, fireworks } from '../../shared/juice.js';
import * as R from './rules.js';
import { SCALES, HOTS } from './scales.js';
import { Dial } from './dial.js';
import { sfx, buzz } from './fx.js';

const GOLD = '#f0d49a';
const GREEN = '#6dff9d';
const ui = { v: 50, moved: false, who: null, key: '', step: 0, timers: [], draft: {}, seenStatic: -1, turn: -1 };
let dial = null;
let K;

const MODE_IC = { all: 'people', static: 'target', teams: 'flag', coop: 'heart', hot: 'question' };
const miniDial = (v, open) => {
  const a = Math.PI * (1 - v / 100);
  const arc = (p, q) => { const f = (x) => { const b = Math.PI * (1 - x / 100); return `${(50 + 40 * Math.cos(b)).toFixed(1)} ${(52 - 40 * Math.sin(b)).toFixed(1)}`; }; return `<path d="M50 52L${f(p)}A40 40 0 0 1 ${f(q)}Z"/>`; };
  return `<svg viewBox="0 0 100 60" class="hd"><path class="f" d="M8 52A42 42 0 0 1 92 52Z"/>${open ? `<g class="w1">${arc(v - 12, v + 12)}</g><g class="w2">${arc(v - 4, v + 4)}</g>` : ''}<path class="n" d="M50 52L${(50 + 38 * Math.cos(a)).toFixed(1)} ${(52 - 38 * Math.sin(a)).toFixed(1)}"/><circle cx="50" cy="52" r="6"/></svg>`;
};
const seg = (key, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${key}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const yes = (v) => t(v ? 'on' : 'no');

const cardOf = (pub, id) => (pub.settings.mode === 'hot' ? HOTS[id] : SCALES[id]);
const clueText = (c) => (typeof c === 'string' ? c : L(c));
const hot = () => K.app.pub.settings.mode === 'hot';
const teams = () => K.app.pub.settings.mode === 'teams';

const game = {
  id: 'fine-tuning', prefix: 'ft', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[miniDial(66, true), t('h1'), t('h1b')], ['<span class="hw-q">“ ”</span>', t('h2'), t('h2b')], [miniDial(58, false), t('h3'), t('h3b')], [miniDial(64, true), t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2><div class="modes ${host ? '' : 'ro'}">${R.MODES.map((m) => `<button data-set="mode" data-v='"${m}"' class="${st.mode === m ? 'on' : ''}" aria-pressed="${st.mode === m}">${ic(MODE_IC[m])}<b>${esc(t('m_' + m))}</b><small>${esc(t(`m_${m}_d`))}${R.minPlayers({ mode: m }) > 2 ? ` · ${esc(t('min', { n: R.minPlayers({ mode: m }) }))}` : ''}</small></button>`).join('')}</div>${game.settings(st, host)}`,
  settings: (st, host) => `<div class="opt"><div class="opt-h">${esc(t('rounds'))}</div>${seg('rounds', R.ROUNDS, st.rounds, String, host)}</div>
    <div class="opt"><div class="opt-h">${esc(t('timer'))}</div>${seg('timer', R.TIMERS, st.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host)}</div>
    ${st.mode === 'hot' ? '' : `<div class="opt"><div class="opt-h">${esc(t('abstract'))}<small>${esc(t('abstract_d'))}</small></div>${seg('abstract', [true, false], st.abstract, yes, host)}</div><div class="opt"><div class="opt-h">${esc(t('spicy'))}<small>${esc(t('spicy_d'))}</small></div>${seg('spicy', [true, false], st.spicy, yes, host)}</div>`}`,
  rulesHtml: () => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul>${R.MODES.map((m) => `<h3>${esc(t('m_' + m))}</h3><p>${esc(t(`m_${m}_d`))}</p>`).join('')}`,
  waitingFor: (pub) => (['clue', 'guess', 'talk', 'call'].includes(pub.stage) ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  hideTimer: (pub) => pub.stage === 'reveal',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { clearTimers(); Object.assign(ui, { key: '', turn: -1, who: null, moved: false, seenStatic: -1, draft: {} }); },
  describe(e) {
    const name = K.nm(e.pid);
    if (e.k === 'start') return t('lg_start', { n: e.rounds });
    if (e.k === 'clue') return e.clue ? t('lg_clue', { name, x: clueText(e.clue) }) : t('lg_hot', { name });
    if (e.k === 'talk') return t('lg_talk');
    if (e.k === 'late') return t('lg_late', { name });
    if (e.k === 'reveal') return e.void ? t('lg_void') : t('lg_reveal', { n: Math.round(e.best) });
    return e.k === 'over' ? t('lg_over') : '';
  },
  render, events, results,
  actions: {
    lockin: () => doLock(), unlock: () => { K.act('unlock'); ui.moved = true; sfx.unlock(); },
    nl: () => nudge(-1), nr: () => nudge(1),
    sendclue: () => sendClue(), swapcard: () => { K.act('swap', { job: K.app.priv.job.i }); sfx.unlock(); },
    idea: () => idea(), setself: () => { K.act('clue', { job: K.app.priv.job.i, v: ui.v }); sfx.lock(); },
    calll: () => { K.act('call', { v: -1 }); sfx.lock(); }, callr: () => { K.act('call', { v: 1 }); sfx.lock(); },
    accuse: (b) => { ui.who = b.dataset.pid; sfx.tap(); render(K.app.pub, K.app.priv); },
    nextclue: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);

function build() {
  if (dial) return;
  $('#game').innerHTML = `<div class="ft"><div class="ft-head"></div><div class="ft-dialbox"><div class="ft-dial"></div></div><div class="ft-ends"><span class="l"></span><span class="r"></span></div><div class="ft-panel"></div><div class="ft-crew"></div></div>`;
  new ResizeObserver(([e]) => $('.ft').style.setProperty('--dw', `${Math.round(e.contentRect.width)}px`)).observe($('.ft-dial'));
  dial = new Dial($('.ft-dial'), { onChange: (v) => { ui.v = v; ui.moved = true; dial.eye(0.15 + 0.35 * Math.abs(Math.sin(v))); } });
}
function clearTimers() { ui.timers.forEach(clearTimeout); ui.timers = []; }
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
function nudge(d) { if (!dial.can) return; dial.nudge(d); ui.v = dial.v; ui.moved = true; }
function doLock() {
  const m = { v: ui.v };
  if (K.app.pub.stage === 'talk') m.who = ui.who;
  if (K.act('lock', m)) return;
  sfx.lock();
  buzz(18);
  const p = dial.point(ui.v);
  wave(p, { color: GOLD, size: 70 });
  burst(p, { n: 12, speed: 5, size: 8, life: 30 });
}
function sendClue() {
  const i = $('#clueIn');
  const text = i.value.trim();
  const err = K.act('clue', { job: K.app.priv.job.i, text });
  if (err) { move(i, 'shake'); return; }
  i.blur();
  sfx.lock();
}
function idea() {
  const j = K.app.priv.job;
  const near = SCALES[j.card].ex.map((e) => ({ e, d: Math.abs(e.at - j.target) })).sort((a, b) => a.d - b.d)[0];
  if (near.d > 14) { K.toast(t('noIdea')); return; }
  $('#clueIn').value = L(near.e);
  ui.draft[j.i] = L(near.e);
  sfx.tap();
}

function view(pub, priv) {
  const mine = K.me();
  const guessing = pub.guessers.includes(mine);
  if (pub.stage === 'reveal') return 'reveal';
  if (pub.stage === 'guess') {
    if (guessing && !pub.locked.includes(mine)) return 'guess';
    if (priv.job && pub.op !== mine) return 'write';
    return guessing ? 'locked' : 'watch';
  }
  if (pub.stage === 'talk') return guessing && !pub.locked.includes(mine) ? 'talk' : 'talkwatch';
  if (pub.stage === 'call') return pub.wait.includes(mine) ? 'call' : 'callwatch';
  return priv.job ? 'write' : 'wait';
}

const who = (id, cls = 'xs') => { const p = K.P(id); return p ? K.av(p, cls) : ''; };

function headHtml(pub, v, priv) {
  const face = `<span class="ft-op vt" data-pid="${esc(pub.op)}">${who(pub.op, '')}</span>`;
  if (v === 'write') {
    const mineNow = pub.op === K.me() && priv.job.i === pub.turn;
    if (hot()) return `${who(K.me(), '')}<div><small>${esc(t('hotSet', { name: K.rawName(K.P(K.me())) }))}</small><b class="q">${esc(L(HOTS[priv.job.card].q))}</b></div>`;
    return `${who(K.me(), '')}<div><small>${esc(mineNow ? t('youOp') : t('nextFor'))}</small><b class="sm">${esc(t('wordsFor'))}</b></div>`;
  }
  if (pub.stage === 'clue') return `${face}<div><small>${esc(t('op'))}</small><b class="sm">${esc(t('opThinks', { name: K.nm(pub.op) }))}<i class="dots"></i></b></div>`;
  if (hot()) return `${face}<div><small>${esc(t('hotGuess', { name: K.nm(pub.op) }))}</small><b class="q">${esc(L(HOTS[pub.card].q))}</b></div>`;
  const c = pub.clue ? clueText(pub.clue) : '';
  return `${face}<div><small>${esc(pub.op === K.me() ? t('youOp') : t('opIs', { name: K.nm(pub.op) }))}</small><b class="${[...c].length > 20 ? 'q' : ''}">“${esc(c)}”</b></div>`;
}

const lockRow = (label) => `<div class="ft-lock"><button class="pp-btn ft-n" data-action="nl" aria-label="−">${ic('up')}</button><button class="pp-btn big primary" data-action="lockin">${ic('lock')}<span>${esc(label)}</span></button><button class="pp-btn ft-n r" data-action="nr" aria-label="+">${ic('up')}</button></div>`;
function waitLine(pub) {
  const w = pub.wait.filter((id) => id !== K.me());
  return !w.length ? '' : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t('waitN', { n: w.length });
}

function panelHtml(pub, priv, v) {
  const mine = K.me();
  const spectator = K.P(mine)?.spectator;
  if (spectator && v !== 'reveal') return `<p class="ft-say">${esc(t('watchOnly'))}</p>`;
  switch (v) {
    case 'write':
      if (hot()) return `<p class="ft-say">${esc(t('hotSetD'))}</p>${lockRow(t('hotLock')).replace('lockin', 'setself')}`;
      return `<form class="ft-write"><input id="clueIn" class="pp-input" maxlength="48" autocomplete="off" enterkeyhint="send" placeholder="${esc(t('cluePh'))}" value="${esc(ui.draft[priv.job.i] || '')}"><button class="pp-btn primary" type="submit">${esc(t('send'))}</button></form><div class="ft-aid"><button class="pp-btn small ghost" data-action="idea">${ic('spark')}${esc(t('idea'))}</button><button class="pp-btn small ghost" data-action="swapcard" ${priv.job.swaps ? '' : 'disabled'}>${ic('swap')}${esc(t('swap', { n: priv.job.swaps }))}</button></div>`;
    case 'guess': return `${priv.static != null ? `<p class="ft-say bad">${ic('target')}<span><b>${esc(t('staticYou'))}</b> ${esc(t('staticYouD'))}</span></p>` : `<p class="ft-say">${esc(t('drag'))}</p>`}${lockRow(t('lock'))}`;
    case 'locked': return `<p class="ft-say ok">${ic('check')}<span><b>${esc(t('locked'))}</b> ${esc(waitLine(pub))}</span></p><button class="pp-btn ghost" data-action="unlock">${esc(t('relock'))}</button>`;
    case 'watch': return `<p class="ft-say">${esc(pub.op === mine ? t('watching') : teams() ? t('teamWait', { name: K.nm(pub.op) }) : '')} <span class="muted">${esc(waitLine(pub))}</span></p>`;
    case 'talk': return `<p class="ft-say"><span><b>${esc(t('talkT'))}</b> ${esc(t('talkD'))}</span></p><div class="ft-sus">${pub.guessers.filter((id) => id !== mine).map((id) => `<button data-action="accuse" data-pid="${esc(id)}" class="${ui.who === id ? 'on' : ''}" aria-pressed="${ui.who === id}">${who(id)}<span>${esc(K.nm(id))}</span></button>`).join('')}</div>${lockRow(t('lock'))}`;
    case 'talkwatch': return `<p class="ft-say"><span><b>${esc(t('talkT'))}</b> ${esc(waitLine(pub))}</span></p>`;
    case 'call': return `<p class="ft-say"><span><b>${esc(t('callT'))}</b> ${esc(t('callD'))}</span></p><div class="ft-call"><button class="pp-btn big primary" data-action="calll"><i class="bi l">${ic('up')}</i>${esc(t('left'))}</button><button class="pp-btn big primary" data-action="callr">${esc(t('right'))}<i class="bi rr">${ic('up')}</i></button></div>`;
    case 'callwatch': return `<p class="ft-say"><span><b>${esc(t('callT'))}</b> ${esc(waitLine(pub))}</span></p>`;
    case 'reveal': return revealPanel(pub);
    default: return `<p class="ft-say muted">${esc(waitLine(pub))}</p>`;
  }
}

const grade = (d) => (d <= 4 ? 'dead' : d <= 10 ? 'close' : d <= 18 ? 'near' : 'miss');
function verdict(pub) {
  const s = pub.show;
  const mine = K.me();
  if (s.void) return { k: 'miss', b: t('voided'), n: 0 };
  if (s.teamPts != null) { const d = Math.abs(s.dial - s.target); return { k: grade(d), b: t(grade(d)), n: s.teamPts }; }
  const g = s.dials.find((x) => x.id === mine);
  if (g && s.static !== mine) { const d = Math.abs(g.v - s.target); return { k: grade(d), b: t(grade(d)), n: s.pts[mine] || 0 }; }
  const n = s.pts[mine] || 0;
  return { k: n >= 4 ? 'dead' : n >= 2 ? 'close' : n ? 'near' : 'miss', b: s.static === mine ? t('staticYou') : t('youOp'), n };
}
function revealPanel(pub) {
  const s = pub.show;
  const done = ui.step >= 3;
  const vd = verdict(pub);
  const list = s.dials || [];
  const byD = list.slice().sort((a, b) => Math.abs(a.v - s.target) - Math.abs(b.v - s.target));
  const deads = byD.filter((g) => Math.abs(g.v - s.target) <= 4 && g.id !== s.static);
  let line = '';
  if (!s.void) {
    if (s.static) line = t(s.caught ? 'caught' : 'escaped', { name: K.nm(s.static) });
    else if (s.team != null) line = `${t('teamGot', { team: t('team' + s.team), n: s.teamPts })}${s.call ? ' · ' + t(s.callOk ? 'callOk' : 'callBad') : ''}`;
    else if (s.teamPts != null) line = t('together', { n: s.teamPts });
    else if (deads.length) line = deads.length === 1 ? t('deadBy', { name: K.nm(deads[0].id) }) : t('deadMany', { n: deads.length });
    else if (list.length > 2) { const o = list.slice().sort((a, b) => a.v - b.v); if (o[o.length - 1].v - o[0].v > 40) line = t('split', { a: K.nm(o[0].id), b: K.nm(o[o.length - 1].id) }); }
  }
  const ready = pub.ready.includes(K.me());
  return `<div class="ft-verdict ${done ? 'in' : ''} ${vd.k}"><b>${esc(vd.b)}</b>${vd.n ? `<span class="pts">+${vd.n}</span>` : ''}<small>${esc(line)}</small></div>${K.P(K.me())?.spectator ? '' : `<button class="pp-btn big primary" data-action="nextclue" ${ready || !done ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t('next'))}</button>`}`;
}

function gain(pub, id) {
  const s = pub.show;
  if (s.void) return 0;
  if (s.team != null) return K.P(id).team === s.team ? s.teamPts : s.callOk ? 1 : 0;
  return s.teamPts != null ? s.teamPts : s.pts[id] || 0;
}
function subtitle(pub) {
  const st = pub.settings;
  const s = pub.stage === 'reveal' && ui.step < 3 ? pub.show : null;
  if (st.mode === 'coop') return t('k_pts', { n: pub.pool - (s?.teamPts || 0) });
  if (st.mode !== 'teams') return t('m_' + st.mode);
  const n = [0, 1].map((i) => pub.team[i] - (!s || s.void ? 0 : i === s.team ? s.teamPts : s.callOk ? 1 : 0));
  return `${t('team0')} ${n[0]} : ${n[1]} ${t('team1')}`;
}

function crewHtml(pub) {
  const cap = $('.ft-crew').clientWidth ? Math.max(4, Math.floor(($('.ft-crew').clientWidth - 40) / 46)) : 8;
  const s = pub.show;
  const done = pub.stage === 'reveal' && ui.step >= 3;
  const hush = pub.stage === 'reveal' && !done;
  let ids = K.seated().map((p) => p.id);
  ids.sort((a, b) => (done ? (s.pts[b] || 0) - (s.pts[a] || 0) : 0) || (b === K.me()) - (a === K.me()) || (b === pub.op) - (a === pub.op) || pub.wait.includes(b) - pub.wait.includes(a));
  const more = ids.length - cap;
  if (more > 0) ids = ids.slice(0, cap);
  return `${ids.map((id) => { const p = K.P(id); const pt = done ? s.pts?.[id] || 0 : 0; return `<span class="cw vt ${pub.locked?.includes(id) ? 'lk' : ''} ${pub.op === id ? 'op' : ''} ${p.on || p.bot ? '' : 'off'} ${p.team != null ? 't' + p.team : ''}" data-pid="${esc(id)}" title="${esc(K.nm(id))}">${K.av(p, 'xs')}${pub.locked?.includes(id) ? `<i class="ok">${ic('check')}</i>` : ''}${pub.op === id ? `<i class="ok o">${ic('mic')}</i>` : ''}<em>${pt ? '+' + pt : hush ? p.score - gain(pub, id) : p.score}</em></span>`; }).join('')}${more > 0 ? `<span class="cw more">+${more}</span>` : ''}`;
}

function render(pub, priv = {}, { redraw } = {}) {
  build();
  if (pub.phase !== 'play') return;
  if (ui.turn !== pub.turn) { ui.turn = pub.turn; ui.who = null; ui.moved = false; if (pub.stage !== 'reveal') { ui.v = 50; dial.set(50); } }
  const v = view(pub, priv);
  const key = `${pub.turnId}:${v}:${priv.job?.i ?? ''}`;
  const changed = ui.key !== key;
  ui.key = key;
  if (changed && pub.stage !== 'reveal') clearTimers();
  if (changed && v === 'guess' && priv.v == null) { ui.v = 50; ui.moved = false; }
  $('#phaseTitle').textContent = t('turnOf', { n: pub.turn + 1, m: pub.total });
  if (pub.stage !== 'reveal') $('#phaseSub').textContent = subtitle(pub);
  const root = $('.ft');
  root.className = `ft v-${v}`;
  setHtml($('.ft-head'), headHtml(pub, v, priv));
  const card = v === 'write' ? cardOf(pub, priv.job.card) : cardOf(pub, pub.card);
  $('.ft-ends .l').textContent = L(card.l);
  $('.ft-ends .r').textContent = L(card.r);
  const held = document.activeElement?.id === 'clueIn' && v === 'write' ? $('#clueIn') : null;
  if (!held || changed || redraw) {
    if (held) ui.draft[priv.job.i] = held.value;
    if (setHtml($('.ft-panel'), panelHtml(pub, priv, v)) && held) { const i = $('#clueIn'); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }
    const form = $('.ft-write');
    if (form && !form._on) { form._on = true; form.addEventListener('submit', (e) => { e.preventDefault(); sendClue(); }); $('#clueIn').addEventListener('input', (e) => { ui.draft[K.app.priv.job?.i] = e.target.value; }); }
  }
  if (pub.stage !== 'reveal') setHtml($('.ft-crew'), crewHtml(pub));
  const myTurn = ['guess', 'talk', 'call'].includes(v) || (v === 'write' && pub.op === K.me());
  document.body.classList.toggle('sh-my-turn', myTurn);
  dial.enable(v === 'guess' || v === 'talk' || (v === 'write' && hot()), t('drag'));
  if (pub.stage === 'reveal') { renderReveal(pub, changed, redraw); return; }
  dial.el.classList.toggle('static', priv.static != null);
  if (v === 'write') { dial.show({ target: hot() ? null : priv.job.target, cover: hot(), needle: hot(), eye: 1 }); dial.clear(); if (hot()) dial.set(ui.v); return; }
  if (v === 'guess') {
    if (priv.v != null && !ui.moved) ui.v = priv.v;
    dial.show({ target: priv.static ?? null, cover: priv.static == null, eye: 0.3 });
    dial.set(ui.v);
    dial.clear();
    return;
  }
  if (pub.stage === 'talk') {
    if (!ui.moved && priv.v != null) ui.v = priv.v;
    dial.show({ target: priv.static ?? priv.target ?? null, cover: priv.static == null && priv.target == null, needle: v === 'talk', eye: 0.3 });
    dial.set(ui.v);
    dial.others(pinList(pub.dials.filter((g) => g.v != null && (v !== 'talk' || g.id !== K.me()))), pinOpts(pub.dials.length));
    return;
  }
  if (pub.stage === 'call') { dial.show({ target: priv.target ?? null, cover: priv.target == null, eye: 0.5 }); dial.set(pub.dial); dial.clear(); return; }
  dial.show({ target: priv.target ?? null, cover: priv.target == null, needle: priv.v != null, eye: priv.target != null ? 1 : 0.2 });
  if (priv.v != null) dial.set(priv.v);
  dial.clear();
}

const pinList = (list) => list.map((g) => { const p = K.P(g.id); return { ...g, color: p?.color || '#555', p, me: g.id === K.me() }; });
const pinOpts = (n) => ({ heat: n > 12, html: (g) => (g.p ? K.av(g.p, 'xs') : '') });

function renderReveal(pub, changed, redraw) {
  const s = pub.show;
  const list = pinList(s.dials || []);
  const best = list.slice().sort((a, b) => Math.abs(a.v - s.target) - Math.abs(b.v - s.target))[0]?.id;
  const shared = s.teamPts != null;
  const paint = () => {
    dial.show({ target: s.void && s.target == null ? null : s.target, cover: ui.step < 2, needle: shared && !s.void, eye: ui.step >= 3 ? 1 : ui.step === 2 ? 0.6 : 0.1, instant: redraw });
    if (shared && s.dial != null) dial.set(s.dial);
    dial.others(ui.step >= 1 ? list : [], { ...pinOpts(list.length), best: ui.step >= 3 && !shared ? best : null, bad: ui.step >= 3 ? s.static : null });
    setHtml($('.ft-panel'), panelHtml(pub, {}, 'reveal'));
    setHtml($('.ft-crew'), crewHtml(pub));
    $('#phaseSub').textContent = subtitle(pub);
  };
  if (!changed) { if (redraw) { paint(); } else { setHtml($('.ft-panel'), panelHtml(pub, {}, 'reveal')); } return; }
  clearTimers();
  const gone = 5200 - (pub.late ?? 5200);
  if (s.void || gone > 2500 || document.hidden) { ui.step = 3; paint(); return; }
  ui.step = 0;
  dial.el.classList.remove('static');
  paint();
  later(120, () => { ui.step = 1; paint(); list.slice(0, 12).forEach((g, i) => sfx.needle(i, g.v)); });
  later(1150, () => { sfx.sweep(); setHeat(1); });
  later(1500, () => { ui.step = 2; paint(); });
  later(2900, () => { ui.step = 3; paint(); land(pub, list, best); });
}

function land(pub, list, best) {
  const s = pub.show;
  const vd = verdict(pub);
  const p = dial.point(s.target);
  const anyDead = s.teamPts === 4 || list.some((g) => Math.abs(g.v - s.target) <= 4 && g.id !== s.static);
  wave(p, { color: anyDead ? GREEN : GOLD, size: anyDead ? 220 : 120 });
  if (anyDead) { sfx.dead(); burst(p, { n: 60, speed: 12, colors: [GOLD, GREEN, '#fff1d0'] }); shake(0.45); buzz([30, 40, 60]); } else if (vd.k === 'miss') sfx.miss(); else sfx.good();
  if (vd.k === 'dead') slam(t('dead'), { sub: `+${vd.n}`, color: GREEN, ms: 1100, tone: 'light' });
  if (s.static) later(900, () => { sfx.caught(); slam(t(s.caught ? 'caught' : 'escaped', { name: K.nm(s.static) }), { color: s.caught ? GOLD : '#ff6a4a', ms: 1500, tone: 'light' }); });
  Object.entries(s.pts).filter(([, n]) => n > 0).slice(0, 10).forEach(([id, n], i) => {
    const to = $(`.ft-crew [data-pid="${CSS.escape(id)}"]`);
    const from = $(`[data-pin="${CSS.escape(id)}"]`) || $('.ft-op');
    if (to && from) fly(`<b class="ft-chip">+${n}</b>`, from, to, { delay: 500 + i * 70, dur: 460, arc: 40, onLand: () => move(to, 'pop') });
  });
  if (vd.n) later(600, () => sfx.points(vd.n));
  const pin = best && $(`[data-pin="${CSS.escape(best)}"]`);
  if (pin && s.teamPts == null) move(pin, 'pop');
  later(1800, () => setHeat(0.2));
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.2); if (pub.turn === 0) sfx.onair(); }
  for (const e of evs) {
    if (e.k === 'clue') {
      sfx.clue();
      move($('.ft-head'), 'pop');
      wave($('.ft-op'), { color: GOLD, size: 70 });
      if (pub.guessers.includes(K.me())) buzz(20);
    }
    if (e.k === 'talk') { sfx.talk(); slam(t('talkT'), { color: '#ff6a4a', ms: 1200 }); }
  }
  if (pub.stage === 'guess' && ui.seenStatic !== pub.turn) setTimeout(() => {
    if (K.app.priv.static == null || K.app.pub?.stage !== 'guess' || ui.seenStatic === K.app.pub?.turn) return;
    ui.seenStatic = K.app.pub.turn;
    sfx.staticRole();
    slam(t('staticYou'), { color: '#ff6a4a', ms: 1300 });
  }, 500);
  if (prev?.stage === pub.stage && prev?.turn === pub.turn && pub.locked?.length > prev.locked?.length) lockSeen(pub, prev);
}
function lockSeen(pub, prev) {
  sfx.other();
  pub.locked.filter((id) => !prev.locked.includes(id)).forEach((id) => { const el = $(`.ft-crew [data-pid="${CSS.escape(id)}"]`); if (el) move(el, 'pop'); });
  const left = pub.wait.length;
  setHeat(left <= 2 ? 0.7 : 0.35);
}

function results(pub, { fresh }) {
  clearTimers();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const st = pub.settings;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  let title;
  let mine = false;
  if (st.mode === 'coop') { const f = r.pool / (4 * r.rounds); title = t('coop' + (f >= 0.85 ? 4 : f >= 0.65 ? 3 : f >= 0.45 ? 2 : f >= 0.25 ? 1 : 0)); mine = f >= 0.45; } else if (st.mode === 'teams') { const w = r.team[0] === r.team[1] ? null : r.team[0] > r.team[1] ? 0 : 1; title = w == null ? t('overDraw') : t('overTeam', { team: t('team' + w) }); mine = w == null || K.P(K.me())?.team === w; } else { title = tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }); mine = rk[0].score === K.P(K.me())?.score; }
  const aw = Object.entries(r.awards).filter(([, id]) => id && K.P(id)).map(([k, id]) => `<div class="aw">${who(id)}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(id))} · ${esc(t(`aw_${k}_d`, { n: r.avgErr[id] ?? '' }))}</small></div></div>`).join('');
  const top = st.mode === 'coop' ? `<div class="ft-pool">${r.pool}<small>/ ${4 * r.rounds}</small></div>` : st.mode === 'teams' ? `<div class="ft-pool">${r.team[0]}<small>:</small>${r.team[1]}</div>` : K.podium(rk);
  setHtml($('#results'), `<div class="res-side">${top}<div class="sh-hero"><h2>${esc(title)}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}${st.mode === 'coop' ? '' : `<div class="pp-card">${K.boardHtml(rk)}</div>`}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('m_' + st.mode);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (mine) { sfx.win(); fireworks(4); } else sfx.lose();
}

document.addEventListener('keydown', (e) => {
  if (!K.app.pub || K.app.pub.phase !== 'play' || K.app.modal || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (['ArrowLeft', 'ArrowRight'].includes(e.key) && document.activeElement !== dial?.el) nudge((e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
  else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('.ft-panel .primary:not(:disabled)')?.click();
});
K.boot();
