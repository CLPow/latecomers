import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, move, fly, word, glow, fireworks, slam } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { watchGrid } from '../../shared/desks.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const T = clockwork();
const ui = { key: '', sel: [], two: false, open: '', out: false, turn: 0 };
let grid = null;
let wall = null;
let K;
const flat = (k) => (/^r[123]$/.test(k) ? 'roll' : k);
const pic = (k) => `<img src="${artUrl('plate-pass', 'p-' + flat(k))}" alt="" draggable="false">`;
const dish = (k, cls = '') => `<i class="ds k-${flat(k)} ${cls}">${pic(k)}${/^r[123]$/.test(k) ? `<u>${k[1]}</u>` : ''}</i>`;
const nameOf = (k) => t('k_' + flat(k));
const passing = () => K.pass.on && K.app.pub?.pass?.length > 1;
const turnKey = (pub) => `${pub.no}:${pub.turn}:${K.me()}`;

const game = {
  id: 'plate-pass', prefix: 'pl', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="plt-h">${dish('salmon')}${dish('prawn')}</span>`, t('h1'), t('h1b')], [`<span class="plt-h">${dish('trio')}${dish('trio')}${dish('trio')}</span>`, t('h2'), t('h2b')], [`<span class="plt-h">${dish('sauce')}${dish('tuna')}</span>`, t('h3'), t('h3b')], [`<span class="plt-h">${dish('r3')}${dish('cake')}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_rounds'), '', 'rounds', R.ROUNDS, st.rounds, (n) => t('rounds_n', { n }), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4, [t('r2'), t('r3')]),
  waitingFor: (pub) => (pub.stage === 'pick' ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  hideTimer: (pub) => pub.stage !== 'pick',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { T.clear(); Object.assign(ui, { key: '', sel: [], two: false, open: '', out: false }); },
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'round' ? t('lg_round', e) : e.k === 'set' ? t('lg_set', { name: K.nm(e.pid), x: t('k_' + e.kd), q: e.q }) : e.k === 'score' ? t('lg_score', { name: K.nm(e.pid), q: e.q }) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: {
    plate: (b) => take(b.dataset.c, b),
    tongs: () => { ui.two = !ui.two; ui.sel = []; sfx.tongs(); again(); },
    peek: () => { ui.open = turnKey(K.app.pub); sfx.tap(); again(); },
    tables: () => openTables(), look: (b) => openTables(b.dataset.pid),
    ready: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);
const again = () => render(K.app.pub, K.app.priv, { redraw: true });

function take(c, el) {
  const pub = K.app.pub;
  if (pub.stage !== 'pick' || pub.auto) return;
  if (ui.two) {
    ui.sel = ui.sel.includes(c) ? ui.sel.filter((x) => x !== c) : [...ui.sel, c].slice(-2);
    sfx.pick();
    if (ui.sel.length < 2) { again(); return; }
  } else ui.sel = [c];
  const sel = ui.sel;
  ui.sel = [];
  ui.two = false;
  if (K.act('pick', { c: sel })) return;
  sfx.pick();
  buzz(18);
  move(el, 'pop');
}

const liveOf = (pub, id) => { const p = K.P(id); if (!p) return 0; if (pub.stage === 'score' || !pub.tab[id]) return p.score; return p.score + Object.values(R.tally(pub.tab, pub.ring, id)).reduce((a, b) => a + b, 0); };
const cakesOf = (pub, id) => (pub.cakes[id] || 0) + (pub.stage === 'score' ? 0 : R.count(pub.tab[id], 'cake'));

function groups(pub, id) {
  const l = pub.tab[id] || [];
  const v = R.tally(pub.tab, pub.ring, id);
  const of = (k) => l.filter((x) => flat(x) === k);
  const out = [];
  const add = (k, list, pts, sub) => out.push({ k, list, pts, sub });
  const need = (k, m) => { const n = of(k).length; if (n) add(k, of(k), v[k], n % m ? t('need', { n: m - (n % m) }) : ''); };
  need('prawn', 2);
  need('trio', 3);
  if (of('dumpling').length) add('dumpling', of('dumpling'), v.dumpling, '');
  let sauce = 0;
  const top = l.filter((x) => R.TOP[x] || x === 'sauce').map((x) => { if (x === 'sauce') { sauce++; return [x]; } if (sauce) { sauce--; return [x, 'x2']; } return [x]; });
  if (top.length) add('nigiri', top, v.nigiri, sauce ? t('d_sauce') : '');
  if (of('roll').length) add('roll', of('roll'), v.roll, t('beat', { n: R.rollsOf(l) }));
  if (of('tongs').length) add('tongs', of('tongs'), null, t('d_tongs'));
  const c = cakesOf(pub, id);
  if (c) add('cake', Array(c).fill('cake'), null, t('d_cake'));
  return out;
}
const groupHtml = (pub, id) => groups(pub, id).map((g) => `<div class="gp g-${g.k}" data-g="${g.k}"><span class="st" style="--m:${g.list.length}">${g.list.map((x) => (Array.isArray(x) ? dish(x[0], x[1]) : dish(x))).join('')}</span><span class="gt"><b>${g.pts == null ? esc(t('k_' + g.k)) : g.pts}</b><small>${esc(g.sub || t('k_' + g.k))}</small></span></div>`).join('');
const FEW = ['prawn', 'trio', 'dumpling', 'roll', 'tuna', 'salmon', 'egg', 'sauce', 'tongs', 'cake'];
function brief(pub, id) {
  const l = pub.tab[id] || [];
  const row = FEW.map((k) => [k, k === 'roll' ? R.rollsOf(l) : k === 'cake' ? cakesOf(pub, id) : R.count(l, k)]).filter(([, q]) => q);
  return row.map(([k, q]) => `<span class="bf">${dish(k)}${q > 1 || k === 'roll' ? `<b>${q}</b>` : ''}</span>`).join('') || '<span class="bf none"></span>';
}
const briefLen = (pub, id) => Math.max(1, new Set((pub.tab[id] || []).map(flat)).size + (pub.cakes[id] && !R.count(pub.tab[id], 'cake') ? 1 : 0));
function nearHtml(pub, id, right) {
  const p = K.P(id);
  if (!p) return '';
  const gets = (pub.dir === 1) === right || pub.ring.length === 2;
  const took = pub.took?.[id];
  return `<button class="plt-nb vt ${right ? 'r' : 'l'} ${pub.wait.includes(id) || pub.stage !== 'pick' ? '' : 'lk'}" data-action="look" data-pid="${esc(id)}"><span class="hd">${K.av(p, 'xs')}<span><b>${esc(K.nm(id))}</b><small>${gets ? `<i class="ar ${right ? 'r' : 'l'}">${ic('up')}</i>` : ''}${esc(gets ? t('gives') : t('givesYou'))}</small></span><em>${liveOf(pub, id)}</em></span><span class="bs" style="--c:${briefLen(pub, id) + (took?.length || 0)}">${took ? took.map((k) => dish(k, 'new')).join('') : ''}${brief(pub, id)}</span></button>`;
}

function openTables(only) {
  const pub = K.app.pub;
  if (!pub?.ring) return;
  const ids = only ? [only] : [...pub.ring].sort((a, b) => liveOf(pub, b) - liveOf(pub, a));
  if (only && !pub.ring.includes(only)) return;
  K.modal(`${K.sheetHead(only ? K.nm(only) : t('tables'))}<div class="plt-all ${only ? 'one' : ''}">${ids.map((id) => `<div class="tb"><div class="hd">${K.av(K.P(id), 'xs')}<b>${esc(only ? t('total', { n: liveOf(pub, id) }) : K.nm(id))}</b>${only ? '' : `<em>${liveOf(pub, id)}</em>`}</div>${only ? `<div class="plt-me">${groupHtml(pub, id) || `<p class="q-say">–</p>`}</div>` : `<div class="bs">${brief(pub, id)}</div>`}</div>`).join('')}</div>`, { tag: 'tables', wide: !only });
}

function build() {
  if ($('.pl')) return;
  FEW.forEach((k) => { new Image().src = artUrl('plate-pass', `p-${k}`); });
  $('#game').innerHTML = '<div class="pl"><div class="plt-play"><div class="plt-near"></div><div class="plt-me"></div><div class="plt-bar"></div><div class="plt-belt"><div class="run"></div></div></div><div class="plt-wall"></div><div class="plt-sum"></div><div class="plt-crew crew"></div></div>';
  const desk = () => document.documentElement.classList.contains('ff-desk');
  grid = watchGrid($('.plt-belt .run'), () => $('.plt-belt .run').childElementCount, () => ({ ratio: 1.36, gap: desk() ? 14 : 6, min: 40, max: desk() ? 150 : 112 }));
  wall = watchGrid($('.plt-wall'), () => $('.plt-wall').childElementCount, () => ({ ratio: 0.62, gap: 8, min: 60, max: 330 }));
  $('.plt-crew').addEventListener('click', (e) => { const c = e.target.closest('.cw'); if (!c || K.app.pub?.phase !== 'play') return; openTables(c.dataset.pid); });
}

const waitLine = (pub) => { const w = pub.wait.filter((id) => id !== K.me()); return !w.length ? '' : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t('waitN', { n: w.length }); };
function barHtml(pub, priv, lids) {
  const everyone = `<button class="sh-icon" data-action="tables" aria-label="${esc(t('tables'))}" title="${esc(t('tables'))}">${ic('people')}</button>`;
  if (pub.stage === 'reveal') return `<p class="q-say big">${esc(t('off_you_go'))}</p>`;
  if (lids) return `<button class="lc-btn big primary" data-action="peek">${ic('eye')}${esc(t('show'))}</button>`;
  if (pub.auto) return `<p class="q-say big">${esc(t('lastOne'))}</p>`;
  const can = R.count(pub.tab[K.me()], 'tongs') && priv.hand?.length > 1;
  const p = ui.two ? null : priv.pick?.map((c) => nameOf(R.kind(c)));
  const main = ui.two ? t(ui.sel.length ? 'pick1' : 'pick2') : p ? t('picked', { x: p.length > 1 ? t('and', { a: p[0], b: p[1] }) : p[0] }) : t('pickQ');
  const sub = p ? waitLine(pub) || t('change') : waitLine(pub);
  return `${everyone}<p class="q-say"><span>${esc(main)}<small>${esc(sub)}</small></span></p>${can ? `<button class="lc-btn ${ui.two ? 'ghost' : 'primary'} tg" data-action="tongs">${ui.two ? '' : dish('tongs')}<span>${esc(t(ui.two ? 'noTongs' : 'useTongs'))}</span></button>` : ''}`;
}
function plateHtml(pub, priv, c, lids) {
  const k = R.kind(c);
  const on = ui.two ? ui.sel.includes(c) : priv.pick?.includes(c);
  const gone = pub.stage === 'reveal' && priv.pick?.includes(c);
  if (lids) return `<div class="pt lid" data-c="${esc(c)}"><i class="ds"><s></s></i></div>`;
  const list = pub.tab[K.me()] || [];
  const free = R.TOP[k] && R.nigiri([...list, k]) - R.nigiri(list) > R.TOP[k];
  return `<button class="pt k-${flat(k)} ${on ? 'on' : ''} ${gone ? 'gone' : ''} ${free ? 'hot' : ''}" data-action="plate" data-c="${esc(c)}" ${pub.stage === 'pick' && !pub.auto ? '' : 'tabindex="-1"'}>${dish(k)}<b>${esc(nameOf(k))}</b><small>${esc(free ? t('d_x2', { n: R.TOP[k] * 2 }) : t('d_' + flat(k)))}</small></button>`;
}
function wallHtml(pub) {
  const desk = document.documentElement.classList.contains('ff-desk');
  const land = document.documentElement.classList.contains('ff-land');
  const cap = desk ? 40 : land ? 6 : 8;
  let ids = pub.ring;
  if (ids.length > cap) { const pages = Math.ceil(ids.length / cap); ids = ids.slice((pub.turn % pages) * cap).slice(0, cap); }
  return ids.map((id) => { const p = K.P(id); return p ? `<div class="tb vt ${pub.stage === 'pick' && !pub.wait.includes(id) ? 'lk' : ''}" data-pid="${esc(id)}"><div class="hd">${K.av(p, 'xs')}<b>${esc(K.nm(id))}</b><em>${liveOf(pub, id)}</em></div><div class="bs">${pub.took ? pub.took[id].map((k) => dish(k, 'new')).join('') : ''}${brief(pub, id)}</div></div>` : ''; }).join('');
}
function sumHtml(pub) {
  const me = K.me();
  const r = pub.rows[me];
  const icon = { nigiri: 'salmon' };
  const lines = r ? R.PARTS.filter((k) => r[k]).map((k) => `<li>${dish(icon[k] || k)}<span>${esc(t('k_' + k))}</span><b>${r[k]}</b></li>`).join('') : '';
  const desk = document.documentElement.classList.contains('ff-desk');
  const rk = K.ranked().filter((p) => pub.rows[p.id]);
  const cap = desk ? 8 : document.documentElement.classList.contains('ff-land') ? 4 : innerHeight < 620 ? 3 : innerHeight < 700 ? 4 : 6;
  let top = rk.slice(0, cap);
  if (rk.some((p) => p.id === me) && !top.some((p) => p.id === me)) top = [...top.slice(0, cap - 1), K.P(me)];
  const ready = pub.ready.includes(me);
  const end = pub.no >= pub.of;
  return `${r ? `<div class="bill"><h3>${esc(t('sumMe'))}</h3><ul>${lines || `<li class="no">${esc(t('nothing'))}</li>`}</ul><p><span>${esc(t('total2'))}</span><b>${r.sum}</b></p></div>` : ''}
    <div class="rank"><h3>${esc(t('board'))}</h3>${top.map((p) => `<div class="rw vt ${p.id === me ? 'me' : ''}" data-pid="${esc(p.id)}"><i>${rk.findIndex((x) => x.score === p.score) + 1}</i>${K.av(p, 'xs')}<span>${esc(K.nm(p.id))}</span><em>${esc(t('plus', { n: pub.rows[p.id].sum }))}</em><b>${p.score}</b></div>`).join('')}</div>
    ${K.P(me) && !K.P(me).spectator ? `<button class="lc-btn big primary" data-action="ready" ${ready ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t(end ? 'last' : 'next'))}</button>` : ''}`;
}

function render(pub, priv = {}, { fresh: taken, redraw: re } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const me = K.me();
  const mine = pub.ring.includes(me);
  const tk = turnKey(pub);
  if (taken && re && passing()) ui.open = tk;
  const key = `${tk}:${pub.stage}`;
  const isNew = ui.key !== key;
  const go = isNew && !re && !document.hidden;
  const was = ui.key;
  ui.key = key;
  if (isNew) { T.clear(); ui.out = false; ui.sel = []; ui.two = false; $('.plt-belt').classList.remove('mv'); $('.plt-belt .run').getAnimations().forEach((a) => a.cancel()); }
  document.body.classList.toggle('sh-my-turn', pub.wait.includes(me));
  $('#phaseTitle').textContent = t('roundOf', { n: pub.no, m: pub.of });
  $('#phaseSub').textContent = mine ? t('total', { n: liveOf(pub, me) }) : t(K.P(me) ? 'sitOut' : 'watch');
  const view = pub.stage === 'score' ? 'sum' : mine ? 'play' : 'wall';
  $('.pl').className = `pl v-${view} s-${pub.stage}`;
  const lids = passing() && view === 'play' && !pub.auto && ui.open !== tk;
  const from = {};
  if (go && pub.stage === 'reveal' && mine) $$('.plt-belt .pt.on').forEach((el) => { from[el.dataset.c] = el.getBoundingClientRect(); });
  if (view === 'play') {
    const i = pub.ring.indexOf(me);
    const m = pub.ring.length;
    const l = pub.ring[(i - 1 + m) % m];
    const r = pub.ring[(i + 1) % m];
    setHtml($('.plt-near'), l === r ? nearHtml(pub, r, pub.dir === 1) : nearHtml(pub, l, false) + nearHtml(pub, r, true));
    $('.plt-near').classList.toggle('solo', l === r);
    setHtml($('.plt-me'), groupHtml(pub, me) || `<p class="q-say">${esc(t('emptyT'))}</p>`);
    $('.plt-me').classList.toggle('many', groups(pub, me).length > 5);
    setHtml($('.plt-bar'), barHtml(pub, priv, lids));
    if (setHtml($('.plt-belt .run'), (priv.hand || []).map((c) => plateHtml(pub, priv, c, lids)).join(''))) grid();
  } else if (view === 'wall') { if (setHtml($('.plt-wall'), wallHtml(pub))) wall(); } else setHtml($('.plt-sum'), sumHtml(pub));
  setHtml($('.plt-crew'), view === 'play' ? K.crew($('.plt-crew'), { sort: (a, b) => liveOf(pub, b.id) - liveOf(pub, a.id), cls: (p) => (pub.stage === 'pick' && pub.ring.includes(p.id) && !pub.wait.includes(p.id) ? 'lk' : ''), sub: (p) => liveOf(pub, p.id) }) : '');
  if (!go) return;
  const run = $('.plt-belt .run');
  const side = pub.dir === 1 ? 1 : -1;
  if (pub.stage === 'pick' && view === 'play') {
    if (pub.turn === 0) sfx.round(); else sfx.come();
    if (was) { run.animate([{ translate: `${-side * 112}% 0` }, { translate: `${side * 1.5}% 0`, offset: 0.86 }, { translate: '0 0' }], { duration: 720, easing: 'cubic-bezier(.2,.7,.3,1)' }); roll(side, 700); }
  }
  if (pub.stage === 'reveal') {
    sfx.take();
    if (view === 'play') {
      (priv.pick || []).forEach((c, j) => {
        const k = R.kind(c);
        const g = R.TOP[k] || k === 'sauce' ? 'nigiri' : flat(k);
        const to = $(`.plt-me [data-g="${g}"]`);
        if (from[c] && to) fly(`<span class="plt-fly">${dish(k)}</span>`, { x: from[c].x + from[c].width / 2, y: from[c].y + from[c].height / 2 }, to, { dur: 520, delay: j * 120, arc: 70, scale: 0.6, from: 1, onLand: () => { move(to, 'pop'); glow(to, { color: '#ffc7a0', ms: 700 }); if (k === 'sauce') sfx.sauce(); } });
      });
      T.later(1550, () => { sfx.belt(); roll(side, 1000); run.animate([{ translate: '0 0' }, { translate: `${side * 112}% 0` }], { duration: 900, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }); });
    }
  }
  if (pub.stage === 'score') {
    const n = pub.rows[me]?.sum || 0;
    sfx.bill(n);
    $$('.plt-sum li, .plt-sum .rw').forEach((el, i) => el.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 60 * i, fill: 'backwards' }));
  }
}
function roll(side, ms) {
  const b = $('.plt-belt');
  b.style.setProperty('--d', side);
  b.classList.add('mv');
  T.later(ms, () => b.classList.remove('mv'));
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.2); }
  if (evs.some((e) => e.k === 'round')) { setHeat(0.15 + 0.2 * pub.no); if (!fresh && pub.no > 1) slam(t('round', { n: pub.no }), { color: '#ffc7a0', ms: 900, rays: false }); }
  if (pub.stage === 'pick' && prev?.stage === 'pick' && pub.wait.length < (prev.wait || []).length) sfx.other();
  for (const e of evs) {
    if (e.k !== 'set') continue;
    const mine = e.pid === K.me();
    T.later(mine ? 620 : 300, () => {
      const el = mine ? $(`.plt-me [data-g="${e.kd}"]`) : $(`.plt-near [data-pid="${CSS.escape(e.pid)}"], .plt-crew [data-pid="${CSS.escape(e.pid)}"], .plt-wall [data-pid="${CSS.escape(e.pid)}"]`);
      if (!el) return;
      word(el, `+${e.q}`, { color: '#ffd9a8', size: mine ? 44 : 24 });
      if (mine) { sfx.set(e.q); burst(el, { n: 22, colors: ['#ffc7a0', '#fff1d8', '#e0673f'] }); buzz([20, 30, 20]); } else move(el, 'pop');
    });
  }
}
function results(pub, { fresh }) {
  T.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const field = { roller: 'roll', chef: 'nigiri', feast: 'top' };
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
  if (/^[1-8]$/.test(e.key)) $$('.plt-belt button.pt')[e.key - 1]?.click();
  else if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('[data-action=ready]:not(:disabled), [data-action=peek]')?.click();
});
K.boot();
