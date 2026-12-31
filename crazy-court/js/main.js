import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, word, flash, fireworks } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml, shrink, seatOf } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const ui = { key: '', step: 0, draft: '' };
const clock = clockwork();
const COL = ['#ff8a6b', '#8fd0ff'];
let K;
const L = () => (getLang() === 'zh' ? 'zh' : 'en');
const item = (i) => R.ITEMS[i][L()];
const GAVEL = () => `<img class="cc-gav" src="${artUrl('crazy-court', 'gavel')}" alt="">`;
const NOISE = { laugh: ic('laugh'), gasp: ic('spark'), boo: ic('fire') };

const game = {
  id: 'crazy-court', prefix: 'cc', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="cc-hl"><b>${esc(t('s0'))}</b><b>${esc(t('s1'))}</b></span>`, t('h1'), t('h1b')], [`<span class="cc-hc"><i>${esc(item(3))}</i></span>`, t('h2'), t('h2b')], ['<span class="cc-hq">?</span>', t('h3'), t('h3b')], [GAVEL(), t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_rounds'), '', 'rounds', R.ROUNDS, st.rounds, (n) => t('rounds_n', { n }), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4, [t('big')]),
  waitingFor: (pub) => (pub.stage === 'reveal' ? null : pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me())),
  waitKey: (pub) => `${pub.side}`,
  hideTimer: (pub) => pub.stage === 'reveal',
  tick: () => sfx.tick(),
  reset: () => { clock.clear(); Object.assign(ui, { key: '', step: 0, draft: '' }); },
  passOpen: (pub) => pub.stage === 'case' || pub.stage === 'twist',
  passSolo: (pub, m) => m.a === 'skip' || m.a === 'object',
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'object' ? t('lg_o', { name: K.nm(e.who) }) : e.k === 'verdict' ? (hush(e) ? '' : e.win < 0 ? t('lg_t', e) : t('lg_v', { ...e, name: K.nm(e.who) })) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: {
    begin: () => { if (!K.act('begin')) buzz(20); }, skip: () => { K.act('skip'); sfx.tap(); },
    go: () => { K.act('go'); sfx.up(); buzz(20); }, rest: () => { K.act('rest'); sfx.tap(); },
    showit: (b) => { if (!K.act('show', { i: Number(b.dataset.i) })) buzz(30); },
    objection: () => { if (!K.act('object')) buzz([40, 30, 60]); },
    noise: (b) => { if (K.act('noise', { k: b.dataset.k })) return; move(b, 'pop'); buzz(10); },
    vote: (b) => { if (K.act('vote', { v: Number(b.dataset.v) })) return; sfx.vote(); buzz(20); move(b, 'pop'); },
    next: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);
const hush = (e) => { const p = K.app.pub; return p?.stage === 'reveal' && e.q === p.no && ui.step < 1; };
const sideOf = (pub) => pub.law.indexOf(K.me());

function build() {
  if ($('.cc')) return;
  $('#game').innerHTML = '<div class="cc"><div class="cc-case"></div><div class="cc-room"></div><div class="cc-say"></div><div class="cc-foot"></div><div class="cc-crew crew"></div></div>';
}
function deskHtml(pub, k) {
  const id = pub.law[k];
  const p = K.P(id);
  const rev = pub.stage === 'reveal' && ui.step > 0;
  const on = ['speech', 'final'].includes(pub.stage) && pub.side === k;
  const won = rev && pub.out.win === k;
  return `<div class="cc-side k${k} ${on ? 'on' : ''} ${on && pub.running ? 'run' : ''} ${won ? 'won' : rev && pub.out.win >= 0 ? 'lost' : ''}" data-side="${k}"><div class="who">${p ? K.av(p, 'sm') : ''}<span><b>${esc(K.nm(id))}</b><small>${esc(t('s' + k))}</small></span></div><div class="ev">${pub.table[k].map((i, x) => `<div class="cc-card ${i === pub.pick ? 'tw' : ''}" style="--r:${[-3, 2, -1.5, 3][x]}deg"><small>${esc(i === pub.pick ? t('twistIs') : `${t('exhibit')} ${'ABCDEF'[k * 3 + x] || ''}`)}</small><b>${esc(item(i))}</b></div>`).join('')}${['case', 'speech'].includes(pub.stage) ? '<i class="cc-dn"></i>'.repeat(pub.left3[k]) : ''}</div>${rev ? `<div class="vt">${Object.entries(pub.out.votes).filter(([, v]) => v === k).slice(0, 8).map(([v]) => K.av(K.P(v), 'xs')).join('')}<b>${pub.out.tally[k]}</b></div>` : ''}</div>`;
}
function sayHtml(pub) {
  const s = pub.said;
  if (!s || !['speech', 'final'].includes(pub.stage)) return '';
  const x = s.x ?? (s.l != null ? R.LINES[s.l][L()] : R.CLOSERS[s.c][L()]);
  return `<p class="k${s.side}">${esc(x)}</p>`;
}
const noiseBar = () => `<div class="cc-noise">${R.NOISE.map((k) => `<button data-action="noise" data-k="${k}" class="n-${k}">${NOISE[k]}<span>${esc(t('n_' + k))}</span></button>`).join('')}</div>`;
const msg = (x) => `<p class="q-say">${esc(x)}</p>`;

function footHtml(pub, priv) {
  const k = sideOf(pub);
  const spec = K.P(K.me())?.spectator || K.app.screen;
  const name = K.nm(pub.law[pub.side]);
  const cards = (go) => `<div class="cc-hand">${(priv.hand || []).map((i) => `<button class="cc-card" data-action="showit" data-i="${i}" ${go ? '' : 'disabled'}><b>${esc(item(i))}</b></button>`).join('')}</div>`;
  const pass = document.body.classList.contains('is-pass');
  if (pub.stage === 'case') {
    if (k < 0 || spec) return msg(pub.wait.length ? t('c_wait', { name: K.nm(pub.law[0]) }) : t('t_case'));
    return `${pass ? '' : cards(false)}<div class="cc-btns"><button class="lc-btn ghost" data-action="skip">${esc(t('skip'))}</button>${k ? msg(t('c_wait', { name: K.nm(pub.law[0]) })) : `<button class="lc-btn big primary" data-action="begin">${esc(t('begin'))}</button>`}</div>`;
  }
  if (pub.stage === 'speech' || pub.stage === 'final') {
    if (k === pub.side && !spec) {
      if (!pub.running) return `${pub.stage === 'final' ? msg(t('finTip')) : cards(false)}<button class="lc-btn big primary wide" data-action="go">${ic('mic')}${esc(t('go'))}</button>`;
      const put = pub.stage === 'final' ? (pub.table[k].includes(pub.pick) ? '' : `<div class="cc-hand"><button class="cc-card tw" data-action="showit" data-i="${pub.pick}"><b>${esc(item(pub.pick))}</b></button></div>`) : cards(true);
      return `${put || ''}${pub.stage === 'speech' && !priv.hand?.length ? msg(t('all3')) : ''}<div class="cc-btns"><form class="cc-form"><input class="lc-input cc-in" maxlength="${R.TEXT}" autocomplete="off" enterkeyhint="send" placeholder="${esc(t('ph'))}"><button class="lc-btn" type="submit">${esc(t('send'))}</button></form><button class="lc-btn primary" data-action="rest">${esc(t('rest'))}</button></div>`;
    }
    const line = msg(t(pub.running ? 'saywait' : 'ready2', { name }));
    if (spec) return line;
    if (k >= 0) return `${pub.stage === 'speech' && pub.running && !pub.objected.includes(k) ? `<button class="lc-btn big cc-obj" data-action="objection">${esc(t('object'))}</button>` : line}${pub.stage === 'speech' && k === 1 ? msg(t('yourTurnNext')) : ''}`;
    return `${line}${noiseBar()}`;
  }
  if (pub.stage === 'twist') {
    if (k >= 0 || spec) return `${msg(t('twistL'))}<div class="cc-hand">${pub.twist.map((i) => `<div class="cc-card tw"><b>${esc(item(i))}</b></div>`).join('')}</div>`;
    return `${msg(t('twistQ'))}<div class="cc-hand">${pub.twist.map((i, x) => `<button class="cc-card tw ${priv.vote === x ? 'on' : ''}" data-action="vote" data-v="${x}"><b>${esc(item(i))}</b></button>`).join('')}</div>`;
  }
  if (pub.stage === 'vote') {
    const n = msg(t('votedN', { n: pub.done.length, m: pub.of }));
    if (k >= 0 || spec) return `${msg(t('voteL'))}${n}`;
    return `<div class="cc-vote">${[0, 1].map((v) => `<button data-action="vote" data-v="${v}" class="k${v} ${priv.vote === v ? 'on' : ''}"><b>${esc(t('d' + v))}</b><small>${esc(K.nm(pub.law[v]))}</small></button>`).join('')}</div>${n}`;
  }
  if (ui.step < 1) return msg(' ');
  const w = pub.out.win;
  const g = pub.out.gain[K.me()] || 0;
  const ready = pub.ready.includes(K.me());
  return `<div class="cc-ver"><b>${esc(w < 0 ? t('tieT') : t('winBy', { name: K.nm(pub.law[w]) }))}</b>${g ? `<span>${esc(t('plus', { n: g }))}</span>` : ''}</div>${spec ? '' : `<button class="lc-btn primary wide" data-action="next" ${ready ? 'disabled' : ''}>${esc(t(ready ? 'nextW' : pub.no === pub.total ? 'nextL' : 'nextC'))}</button>`}`;
}

function paint(pub, priv) {
  const st = pub.stage;
  $('#phaseTitle').textContent = t(st === 'case' ? 't_case' : st === 'speech' ? 't_sp' + pub.side : st === 'twist' ? 't_twist' : st === 'final' ? 't_fin' : st === 'vote' ? 't_vote' : 't_rev');
  $('#phaseSub').textContent = t('no', { n: pub.no, m: pub.total });
  $('.cc').className = `cc s-${st} ${sideOf(pub) >= 0 ? 'law' : 'jury'}`;
  const c = R.CASES[pub.case];
  const k = sideOf(pub);
  const role = st === 'case' ? (k >= 0 ? t('c_you' + k) : t('c_jury', { a: K.nm(pub.law[0]), b: K.nm(pub.law[1]) })) : '';
  setHtml($('.cc-case'), `<p class="${c[L()].length > (L() === 'zh' ? 22 : 52) ? 'long' : ''}">${esc(c[L()])}</p>${role ? `<small>${esc(role)}</small>` : ''}`);
  setHtml($('.cc-room'), `${deskHtml(pub, 0)}<div class="cc-mid">${st === 'reveal' ? `<div class="cc-drop ${ui.step ? 'hit' : ''}">${GAVEL()}</div>` : pub.pick != null && st !== 'reveal' ? `<div class="cc-card tw big"><small>${esc(t('twistIs'))}</small><b>${esc(item(pub.pick))}</b></div>` : ''}</div>${deskHtml(pub, 1)}`);
  setHtml($('.cc-say'), sayHtml(pub));
  const foot = $('.cc-foot');
  const old = $('.cc-in');
  if (old) ui.draft = old.value;
  const had = old && document.activeElement === old;
  if (setHtml(foot, footHtml(pub, priv))) {
    const f = $('.cc-form');
    if (f) { const i = $('.cc-in'); i.value = ui.draft; if (had) i.focus({ preventScroll: true }); f.addEventListener('submit', (e) => { e.preventDefault(); const x = i.value.trim(); if (!x) { i.focus(); return; } if (!K.act('say', { x })) { i.value = ui.draft = ''; } }); } else ui.draft = '';
  }
  tidy();
  document.body.classList.toggle('sh-my-turn', !!pub.wait?.includes(K.me()));
  const el = $('.cc-crew');
  setHtml(el, K.crew(el, { cls: (p) => (pub.done?.includes(p.id) ? 'lk' : ''), badge: (p) => (pub.done?.includes(p.id) ? `<i class="ok">${ic('check')}</i>` : ''), sub: (p) => (st === 'reveal' && ui.step < 1 ? p.score - (pub.out.gain[p.id] || 0) : p.score) }));
}
function tidy() {
  shrink($('.cc-case'), $('.cc-case p'), 14);
  $$('.cc-card').forEach((c) => shrink(c, $('b', c), 11));
}
addEventListener('resize', () => requestAnimationFrame(tidy));

function render(pub, priv = {}) {
  if (pub.phase !== 'play') return;
  build();
  const key = `${pub.turnId}:${pub.stage}`;
  const changed = ui.key !== key;
  ui.key = key;
  if (changed) clock.clear();
  if (pub.stage !== 'reveal') { ui.step = 0; paint(pub, priv); return; }
  if (!changed) { paint(pub, priv); return; }
  ui.step = pub.late >= R.DROP || document.hidden ? 1 : 0;
  paint(pub, priv);
  if (ui.step) return;
  clock.later(R.DROP - pub.late, () => { if (K.app.pub?.turnId !== pub.turnId) return; ui.step = 1; paint(K.app.pub, K.app.priv); verdict(K.app.pub); });
}
function verdict(pub) {
  const w = pub.out.win;
  sfx.gavel();
  shake(0.8);
  flash(w < 0 ? '#ffd76a' : COL[w]);
  slam(t(w < 0 ? 'tie' : 'win' + w), { color: w < 0 ? '#ffd76a' : COL[w], sub: w < 0 ? '' : t('winBy', { name: K.nm(pub.law[w]) }), ms: 1700 });
  const s = $(`.cc-side[data-side="${w}"]`);
  if (s) { burst(s, { n: 34, speed: 10, color: COL[w] }); wave(s, { size: 180, color: COL[w] }); }
  const g = pub.out.gain[K.me()];
  if (g) { buzz([60, 40, 60]); clock.later(500, () => sfx.gain(g)); }
  setHeat(0.3);
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) setMood('play');
  for (const e of evs) if (e.k === 'object') { sfx.object(); shake(0.6); slam(t('object'), { color: '#ff5a4a', sub: K.nm(e.who), ms: 1200 }); }
  if (prev?.turnId !== pub.turnId || fresh) {
    const st = pub.stage;
    if (st === 'case') { sfx.open(); setHeat(0.15); move($('.cc-case'), 'pop'); }
    if (st === 'speech') { sfx.up(); setHeat(0.4); slam(t('s' + pub.side), { color: COL[pub.side], sub: K.nm(pub.law[pub.side]), ms: 1000, rays: false }); }
    if (st === 'twist') { setHeat(0.3); sfx.twist(); }
    if (st === 'final' && pub.side === 0) { sfx.twist(); slam(t('twistIs'), { color: '#ffd76a', sub: item(pub.pick), ms: 1500 }); }
    if (st === 'final' && pub.side === 1) sfx.up();
    if (st === 'vote') { setHeat(0.6); sfx.roll(); }
    if (st === 'reveal' && pub.late < 1200) { setHeat(0.9); sfx.roll(); }
    return;
  }
  for (const k of [0, 1]) if (pub.table[k].length > (prev.table?.[k].length || 0)) { sfx.card(); shake(0.35); const c = $$(`.cc-side[data-side="${k}"] .cc-card`).at(-1); if (c) { c.classList.add('drop'); wave(c, { size: 110, color: COL[k] }); burst(c, { n: 14, speed: 7 }); } }
  if (pub.said && pub.said.i !== prev.said?.i) { sfx.say(); move($('.cc-say p'), 'pop'); }
  let loud = 0;
  for (const k of R.NOISE) {
    const d = pub.noise[k] - (prev.noise?.[k] || 0);
    if (d <= 0) continue;
    loud += d;
    sfx[k]();
    const s = $(`.cc-side[data-side="${pub.side}"] .who`);
    if (s) word(s, t('n_' + k), { color: k === 'boo' ? '#ff8a6b' : k === 'gasp' ? '#8fd0ff' : '#ffd76a', size: 24 + Math.min(12, d * 4), ms: 1000 });
  }
  if (loud && Math.floor(pub.noise.laugh / 6) > Math.floor((prev.noise?.laugh || 0) / 6)) sfx.crowd();
  if (pub.done && prev.done && pub.done.length > prev.done.length) { sfx.other(); pub.done.filter((id) => !prev.done.includes(id)).forEach((id) => { const s = seatOf(id, '.cc-crew'); if (s) move(s, 'pop'); }); }
}

function results(pub, { fresh }) {
  clock.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const field = { silver: 'wins', nose: 'right', clown: 'laugh', loud: 'objects' };
  const book = r.book.length ? `<div class="lc-card cc-book"><small>${esc(t('rec'))}</small>${r.book.map((b) => `<p><em class="${b.win < 0 ? '' : 'k' + b.win}">${esc(t(b.win < 0 ? 'tie' : b.win ? 'ng' : 'g'))}</em><span>${esc(R.CASES[b.c][L()])}</span></p>`).join('')}</div>` : '';
  setHtml($('#results'), resultsHtml(K, rk, tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? '') + book));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}
K.boot();
