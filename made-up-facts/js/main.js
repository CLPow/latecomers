import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, fireworks } from '../../shared/juice.js';
import { opt, secs, buzz, shrink, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const SEEN = 'mf-seen';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };
const keep = (v) => { try { localStorage.setItem(SEEN, JSON.stringify(v)); } catch { /* storage full */ } };
const ui = { key: '', step: 0, view: 0, no: 0, draft: '' };
const clock = clockwork();
let K;

const howOpt = (x, cls, mark) => `<span class="mf-h ${cls}"><i>${esc(x)}</i>${mark ? `<b>${esc(t(mark))}</b>` : ''}</span>`;
const game = {
  id: 'made-up-facts', prefix: 'mf', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="mf-hb">${ic('pencil')}</span>`, t('h1'), t('h1b')], [`<span class="mf-hb">${ic('search')}</span>`, t('h2'), t('h2b')], [`<span class="mf-hb">${ic('laugh')}</span>`, t('h3'), t('h3b')], [howOpt('???', 'no', 'fake'), t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_rounds'), '', 'rounds', R.ROUNDS, st.rounds, (n) => t('rounds_n', { n }), host)
    + opt(t('set_topic'), '', 'topic', ['all', ...Object.keys(R.TOPICS)], st.topic, (v) => t('tp_' + v), host)
    + opt(t('set_lang'), t('set_langd'), 'lang', R.LANGS, st.lang, (v) => t('l_' + v), host)
    + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4, [t('big')]),
  waitingFor: (pub) => (pub.stage === 'reveal' ? [] : pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me())),
  hideTimer: (pub) => pub.stage === 'reveal',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { clock.clear(); Object.assign(ui, { key: '', step: 0, view: 0, no: 0, draft: '' }); },
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'truth' ? (hush(e) ? '' : t('lg_truth', e)) : e.k === 'over' ? t('lg_over') : ''),
  passSolo: (pub, m) => m.a !== 'ready',
  render, events, results,
  actions: {
    start: () => { const h = K.app.host; if (!h) return; h.state.seen = [...new Set([...seen(), ...h.state.seen])]; K.hostAct('start'); keep(h.state.seen); },
    edit: () => { ui.draft = K.app.priv.lie || ''; K.act('undo'); sfx.edit(); },
    pick: (b) => pick(Number(b.dataset.i)),
    like: (b) => { if (K.act('like', { i: Number(b.dataset.i) })) return; sfx.laugh(); move(b, 'pop'); },
    next: () => { K.act('ready'); sfx.tap(); },
    view: (b) => { ui.view = Number(b.dataset.t); redraw(); },
  },
};
K = createGame(game);
const redraw = () => render(K.app.pub, K.app.priv, { redraw: true });
const hush = (e) => { const p = K.app.pub; return p?.stage === 'reveal' && e.q === p.no && ui.step < table(p).order.length; };
const mine = (pub) => pub.tables.find((g) => g.ids.includes(K.me()));
const table = (pub) => mine(pub) || pub.tables[ui.view % pub.tables.length];

function pick(i) {
  if (K.act('pick', { i })) return;
  sfx.pick();
  buzz(18);
  const el = $(`.mf-o[data-i="${i}"]`);
  if (el) { move(el, 'pop'); wave(el, { size: 80 }); }
}
function send(e) {
  e.preventDefault();
  const i = $('.mf-in');
  const x = i.value.trim();
  if (!x) { i.focus(); return; }
  ui.draft = x;
  if (K.act('lie', { x })) { move(i, 'hit'); return; }
  i.blur();
  sfx.send();
  buzz(18);
}

function build() {
  if ($('.mf')) return;
  $('#game').innerHTML = '<div class="mf"><div class="mf-q"></div><div class="mf-main"></div><div class="mf-foot q-panel"></div><div class="mf-crew crew"></div></div>';
}
const waitLine = (pub, a, b) => { const w = pub.wait.filter((id) => id !== K.me()); return !w.length ? t('wait0') : w.length === 1 ? t(b, { name: K.nm(w[0]) }) : t(a, { n: w.length }); };
const long = (x, zh, en) => [...x].length > (/[\u4e00-\u9fff]/.test(x) ? zh : en);

function questionHtml(pub, priv) {
  const T = table(pub);
  const real = pub.stage === 'reveal' && ui.step >= T.order.length ? T.opts.find((o) => o.real).x : '';
  const fill = real || (pub.stage === 'write' && priv.lie) || '';
  const [a, b] = pub.q.split('____');
  return `<p class="${long(pub.q, 40, 105) ? 'long' : ''}">${esc(a)}<span class="gap ${real ? 'yes' : fill ? 'lie' : ''}">${fill ? esc(fill) : '&nbsp;'}</span>${esc(b)}</p>${real && pub.out.note ? `<small>${esc(pub.out.note)}</small>` : ''}`;
}
const heads = (ids, n = 4) => `${ids.slice(0, n).map((id) => K.av(K.P(id), 'xs')).join('')}${ids.length > n ? `<em>+${ids.length - n}</em>` : ''}`;

function optHtml(pub, priv, T, o) {
  if (pub.stage === 'pick') {
    const own = priv.own?.includes(o.i);
    return `<button class="mf-o ${own ? 'own' : ''} ${priv.pick === o.i ? 'on' : ''} ${long(o.x, 14, 30) ? 'long' : ''}" data-action="pick" data-i="${o.i}" ${own || !mine(pub) || K.app.screen ? 'disabled' : ''}><b>${esc(o.x)}</b>${own ? `<small>${esc(t('own'))}</small>` : ''}</button>`;
  }
  const at = T.order.indexOf(o.i);
  const open = at < ui.step;
  const me = o.by.includes(K.me());
  const by = !open || o.real ? '' : o.by.length === 1 && me ? t('byMe') : o.by.length ? t('by', { name: o.by.map(K.nm).join('、').replace(/、/g, document.documentElement.lang.startsWith('zh') ? '、' : ' & ') }) : t('house');
  return `<button class="mf-o rv ${open ? (o.real ? 'yes' : 'no') : ''} ${at === ui.step ? 'now' : ''} ${me ? 'me' : ''} ${long(o.x, 14, 30) ? 'long' : ''}" data-action="like" data-i="${o.i}" ${!open || o.real || me || !mine(pub) ? 'disabled' : ''}><b>${esc(o.x)}</b>${open ? `<span class="mt"><span class="by">${esc(by)}</span><span class="fl">${heads(o.who)}</span>${o.real ? '' : `<span class="lk ${priv.like === o.i ? 'on' : ''}">${ic('laugh')}${o.likes || ''}</span>`}</span><i class="st">${esc(t(o.real ? 'real' : 'fake'))}</i>` : ''}</button>`;
}
function mainHtml(pub, priv) {
  const T = table(pub);
  if (pub.stage === 'write') {
    if (K.app.screen || !mine(pub)) return `<p class="q-say">${esc(K.app.screen ? waitLine(pub, 'waitN', 'waitOne') : t('watchOnly'))}</p>`;
    if (priv.lie) return `<div class="mf-mine"><small>${esc(t('yours'))}</small><b>${esc(priv.lie)}</b></div>`;
    return `<form class="mf-form"><input class="lc-input mf-in" maxlength="${R.LIE}" autocomplete="off" autocapitalize="off" enterkeyhint="send" placeholder="${esc(t('ph'))}"><button class="lc-btn big primary" type="submit">${esc(t('send'))}</button></form>`;
  }
  return `<div class="mf-opts n${T.opts.length}">${T.opts.map((o) => optHtml(pub, priv, T, o)).join('')}</div>`;
}
function footHtml(pub, priv) {
  if (pub.stage === 'write') {
    if (K.app.screen || !mine(pub)) return '';
    return priv.lie ? `<p class="q-say">${esc(waitLine(pub, 'waitN', 'waitOne'))}</p><button class="lc-btn ghost" data-action="edit">${ic('pencil')}${esc(t('edit'))}</button>` : `<p class="q-say">${esc(t('hint'))}</p>`;
  }
  if (pub.stage === 'pick') return `<p class="q-say">${esc(priv.pick != null ? `${t('picked')} ` : '')}${esc(waitLine(pub, 'votN', 'votOne'))}</p>`;
  const T = table(pub);
  if (ui.step < T.order.length) return '<p class="q-say">&nbsp;</p>';
  const got = T.opts.find((o) => o.who.includes(K.me()));
  const n = pub.out.gain[K.me()] || 0;
  const real = T.opts.find((o) => o.real);
  const v = !mine(pub) ? (real.who.length ? t('found', { n: real.who.length }) : t('found0')) : !got ? t('v_none') : got.real ? t('v_found') : got.by.length ? t('v_fell', { name: K.nm(got.by[0]) }) : t('v_fellHouse');
  const ready = pub.ready.includes(K.me());
  return `<div class="mf-ver ${got?.real ? 'good' : ''}"><b>${esc(v)}</b>${mine(pub) ? `<span>${esc(t('plus', { n }))}</span>` : ''}</div>${K.app.screen || K.P(K.me())?.spectator ? '' : `<button class="lc-btn primary" data-action="next" ${ready ? 'disabled' : ''}>${esc(t(ready ? 'nextWait' : pub.no === pub.total ? 'nextLast' : 'next'))}</button>`}`;
}

function paint(pub, priv) {
  const T = table(pub);
  $('#phaseTitle').textContent = t(pub.stage === 'reveal' ? 't_reveal' : pub.stage === 'pick' ? 't_pick' : 't_write');
  $('#phaseSub').textContent = t('no', { n: pub.no, m: pub.total }) + (pub.tables.length > 1 ? ` · ${t('grp', { n: T.id + 1 })}` : '');
  $('.mf').className = `mf s-${pub.stage} ${pub.stage === 'write' && priv.lie ? 'sent' : ''}`;
  setHtml($('.mf-q'), questionHtml(pub, priv));
  if (setHtml($('.mf-main'), mainHtml(pub, priv))) {
    const f = $('.mf-form');
    if (f) { const i = $('.mf-in'); i.value = ui.draft; i.addEventListener('input', () => { ui.draft = i.value; }); f.addEventListener('submit', send); if (document.documentElement.classList.contains('ff-desk')) i.focus({ preventScroll: true }); }
  }
  setHtml($('.mf-foot'), footHtml(pub, priv));
  tidy();
  const el = $('.mf-crew');
  const hide = pub.stage === 'reveal' && ui.step < T.order.length;
  setHtml(el, K.crew(el, { cls: (p) => (pub.done?.includes(p.id) ? 'lk' : ''), badge: (p) => (pub.done?.includes(p.id) ? `<i class="ok">${ic('check')}</i>` : ''), sub: (p) => (hide ? p.score - (pub.out.gain[p.id] || 0) : p.score) }));
}

function tidy() {
  shrink($('.mf-q'), $('.mf-q p'), 14);
  $$('.mf-o').forEach((o) => shrink(o, $('b', o), 11));
}
addEventListener('resize', () => requestAnimationFrame(tidy));

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const key = `${pub.turnId}:${pub.stage}`;
  const changed = ui.key !== key;
  ui.key = key;
  if (changed) clock.clear();
  if (pub.no !== ui.no) { ui.no = pub.no; ui.draft = ''; }
  document.body.classList.toggle('sh-my-turn', !!pub.wait?.includes(K.me()));
  const T = table(pub);
  if (pub.stage !== 'reveal') { ui.step = 0; paint(pub, priv); return; }
  const n = T.order.length;
  if (!changed) { ui.step = Math.min(ui.step, n); if (re) ui.step = Math.max(ui.step, pub.late ? 0 : n); paint(pub, priv); return; }
  const most = Math.max(...pub.tables.map((g) => g.opts.length));
  const past = Math.max(0, R.REVEAL.lead + most * R.REVEAL.each - pub.late);
  const cur = () => K.app.pub?.turnId === pub.turnId && K.app.pub.stage === 'reveal';
  ui.step = Math.max(0, Math.min(n, Math.floor((past - R.REVEAL.lead) / R.REVEAL.each) + 1));
  if (document.hidden) ui.step = n;
  paint(pub, priv);
  for (let i = ui.step; i < n; i++) {
    if (i === n - 1) clock.later(Math.max(0, R.REVEAL.lead + i * R.REVEAL.each - past - 900), () => cur() && sfx.roll());
    clock.later(R.REVEAL.lead + i * R.REVEAL.each - past, () => { if (!cur()) return; ui.step = i + 1; paint(K.app.pub, K.app.priv); land(K.app.pub, i); });
  }
}

function land(pub, i) {
  const T = table(pub);
  const o = T.opts[T.order[i]];
  const el = $(`.mf-o[data-i="${o.i}"]`);
  if (!o) return;
  if (!o.real) {
    sfx.fake(i, o.who.length > 0);
    if (el) { move(el, 'hit'); if (o.who.length) shake(0.25 + 0.08 * Math.min(4, o.who.length)); }
    if (o.by.includes(K.me()) && o.who.length) { buzz([40, 40, 40]); clock.later(260, () => { sfx.gain(o.who.length); const e = $(`.mf-o[data-i="${o.i}"]`); if (e) burst(e, { n: 24, speed: 8 }); }); }
    return;
  }
  const ok = o.who.includes(K.me());
  sfx.truth(ok);
  setHeat(0.2);
  if (el) { wave(el, { size: 170 }); burst(el, { n: 26, speed: 9 }); }
  if (ok) buzz(60);
  const best = T.opts.filter((x) => !x.real && x.by.length).sort((a, b) => b.who.length - a.who.length)[0];
  if (best && best.who.length > 1) for (const id of best.by) { const s = seatOf(id, '.mf-crew'); if (s) wave(s, { size: 60 }); }
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) setMood('play');
  if (prev?.turnId !== pub.turnId || fresh) {
    if (pub.stage === 'write') { setHeat(0.15); sfx.fact(); move($('.mf-q'), 'pop'); }
    if (pub.stage === 'pick') { setHeat(0.45); sfx.deal(table(pub).opts.length); slam(t('t_pick'), { color: '#ffb3d1', ms: 900, rays: false }); $$('.mf-o').forEach((el, i) => move(el, 'pop', { delay: i * 70 })); }
    if (pub.stage === 'reveal') setHeat(0.9);
    return;
  }
  if (pub.done && prev.done && pub.done.length > prev.done.length) {
    sfx.other();
    pub.done.filter((id) => !prev.done.includes(id)).forEach((id) => { const s = seatOf(id, '.mf-crew'); if (s) move(s, 'pop'); });
  }
}

function results(pub, { fresh }) {
  clock.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const field = { nose: 'found', liar: 'fooled', gullible: 'fell', clown: 'likes' };
  const b = r.best;
  const [p, q] = b ? b.text.split('____') : [];
  const lie = b ? `<div class="lc-card mf-best"><small>${esc(t('bestLie'))}</small><p>${esc(p)}<b>${esc(b.x)}</b>${esc(q)}</p><small>${esc(b.by.filter((id) => K.P(id)).map(K.nm).join(', '))} · ${esc(t('fooled', { n: b.q }))} · ${esc(t('real'))}: ${esc(b.a)}</small></div>` : '';
  setHtml($('#results'), resultsHtml(K, rk, tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), lie + awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? '')));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}

document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (!p || p.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (p.stage === 'pick' && /^[1-9]$/.test(e.key)) $$('.mf-o')[e.key - 1]?.click();
  else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('.mf-foot .primary:not(:disabled)')?.click();
});
K.boot();
