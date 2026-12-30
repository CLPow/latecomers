import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, smoke, fireworks, glow } from '../../shared/juice.js';
import { artUrl } from '../../shared/stage.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml } from '../../shared/quick.js';
import * as R from './rules.js';
import { sfx } from './fx.js';

const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const die = (n, cls = '') => `<i class="die ${cls}">${Array.from({ length: 9 }, (_, i) => `<u${PIPS[n].includes(i) ? ' class="p"' : ''}></u>`).join('')}</i>`;
const tent = '<svg class="gi" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 6L3 27h26zM16 6v0M16 14l-6 13M16 14l6 13"/></svg>';
const boot = '<svg class="gi" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27V6M7 15l9-9 9 9"/></svg>';
const flag = '<svg class="fl" viewBox="0 0 20 24" aria-hidden="true"><path d="M4 1v22" stroke="currentColor" stroke-width="2.4"/><path d="M5 2h13l-4 5 4 5H5z" fill="currentColor"/></svg>';
const ui = { key: '', st: '', run: -1, day: 0 };
const T = clockwork();
let K;

const game = {
  id: 'one-more-step', prefix: 'os', rules: R, passOpen: true,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hd">${die(3)}${die(4)}</span>`, t('h1'), t('h1b')], ['<span class="hc"><i></i><i></i><i></i></span>', t('h2'), t('h2b')], [`<span class="hw2">${tent}${boot}</span>`, t('h3'), t('h3b')], [`<img class="hwi" src="${artUrl('one-more-step', 'top')}" alt="">`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_hill'), '', 'hill', R.HILLS, st.hill, (v) => t('p_' + v), host) + opt(t('set_goal'), '', 'goal', R.GOALS, st.goal, (n) => t('goal_n', { n }), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4),
  waitingFor: (pub) => (pub.stage === 'climb' ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  hideTimer: (pub) => pub.stage !== 'climb',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { T.clear(); Object.assign(ui, { key: '', st: '', run: -1, day: 0 }); },
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'fall' ? t('lg_fall', { name: K.nm(e.pid), n: e.lost }) : e.k === 'camp' ? t('lg_camp', { name: K.nm(e.pid) }) : e.k === 'top' ? t(e.q > 1 ? 'lg_topN' : 'lg_top', { n: e.q, name: K.nm(e.pid), c: e.c }) : e.k === 'over' ? t('lg_over') : ''),
  render, events, results,
  actions: {
    roll: () => { K.act('roll'); },
    camp: () => { if (!K.act('camp')) { sfx.camp(); buzz(25); } },
    step: (b) => { K.act('step', { i: Number(b.dataset.i) }); },
    morning: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);

function build() {
  if ($('.os')) return;
  $('#game').innerHTML = '<div class="os"><div class="os-hill"></div><div class="os-dice"></div><div class="q-panel"></div></div>';
}
const mineOf = (pub) => { const x = pub.c[K.me()]; return x ? { camp: R.unpack(x[0]), up: R.unpack(x[1]), st: x[2] } : { camp: {}, up: {}, st: '' }; };

function hillHtml(pub, priv) {
  const mine = mineOf(pub);
  const was = R.unpack(priv.was || '');
  const others = {};
  for (const [id, x] of Object.entries(pub.c)) {
    if (id === K.me()) continue;
    const pos = { ...R.unpack(x[0]), ...R.unpack(x[1]) };
    for (const [c, h] of Object.entries(pos)) if (h) (others[`${c}.${h}`] ||= []).push(id);
  }
  const aims = new Set(priv.st === 'pick' ? (priv.opts || []).flatMap((o) => o.go) : []);
  return R.COLS.map((c) => {
    const len = R.lenOf(pub.settings, c);
    const tops = pub.top[c] || [];
    const shut = tops.length >= pub.flags;
    const cells = Array.from({ length: len }, (_, i) => {
      const h = i + 1;
      const who = others[`${c}.${h}`] || [];
      const cls = mine.up[c] === h ? 'up' : mine.camp[c] === h ? 'cp' : was[c] === h ? 'was' : (mine.up[c] ?? mine.camp[c] ?? 0) > h ? 'done' : '';
      return `<i class="${cls} ${h === len ? 'top' : ''}">${cls === 'up' ? '<b class="me"></b>' : cls === 'cp' ? '<b class="me c"></b>' : who.length ? (who.length > 3 ? `<em>${who.length}</em>` : who.map((id) => `<s style="--c:${esc(K.P(id)?.color || '#888')}"></s>`).join('')) : ''}</i>`;
    }).join('');
    return `<div class="col ${shut ? 'shut' : ''} ${aims.has(c) ? 'aim' : ''} ${tops.includes(K.me()) ? 'won' : ''}" data-c="${c}" style="--n:${len}"><div class="cells">${cells}</div>${tops.length ? `<span class="fg" style="--c:${esc(K.P(tops[0])?.color || '#888')}">${flag}${tops.length > 1 ? tops.length : ''}</span>` : ''}<b class="no">${c}</b></div>`;
  }).join('');
}

function diceHtml(pub, priv) {
  if (pub.stage === 'dusk' || !priv.dice || !['pick', 'fell'].includes(priv.st)) return '';
  return priv.st === 'fell' ? priv.dice.map((n) => die(n, 'bad')).join('') : '';
}
function panelHtml(pub, priv) {
  const mine = mineOf(pub);
  const me = K.P(K.me());
  if (pub.stage === 'dusk') {
    const n = pub.news || [];
    const ready = pub.ready.includes(K.me());
    const line = n.length ? n.slice(0, 3).map((x) => t(x.ids.length > 1 ? 'toppedN' : 'topped', { name: K.nm(x.ids[0]), n: x.ids.length, c: x.c })).join(' · ') : t('noTop');
    return `<p class="q-say big"><span>${esc(t('night'))}<small>${esc(line)}</small></span></p>${me && !me.spectator ? `<button class="lc-btn big primary" data-action="morning" ${ready ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t('next'))}</button>` : ''}`;
  }
  const left = pub.wait.filter((id) => id !== K.me()).length;
  const still = left ? t('stillN', { n: left }) : t('allDone');
  if (!me || me.spectator || !mine.st) return `<p class="q-say"><span>${esc(me ? t('watch') : still)}${me ? `<small>${esc(still)}</small>` : ''}</span></p>`;
  if (priv.st === 'fell') return `<p class="q-say big bad"><span>${esc(t('fell'))}<small>${esc(t('fellD', { n: priv.lost }))} · ${esc(still)}</small></span></p>`;
  if (priv.st === 'camp') return `<p class="q-say big"><span>${esc(t('camped'))}<small>${esc(still)}</small></span></p>`;
  if (priv.st === 'pick') {
    return `<div class="os-opts n${priv.opts.length}">${priv.opts.map((o, i) => {
      const [a, b] = o.s;
      const lab = !o.go.length ? t('noGo') : o.go.length === 1 ? t('goOne', { a: o.go[0] }) : a === b ? t('goTwice', { a }) : t('goBoth', { a, b });
      const pair = (x, y, s) => `<span class="pr ${o.go.includes(s) ? '' : 'no'}">${die(priv.dice[x])}${die(priv.dice[y])}</span>`;
      return `<button class="op" data-action="step" data-i="${i}" ${o.go.length ? '' : 'disabled'}><span class="prs">${pair(o.d[0], o.d[1], a)}${pair(o.d[2], o.d[3], b)}</span><b>${esc(lab)}</b></button>`;
    }).join('')}</div>`;
  }
  const n = Object.entries(mine.up).reduce((q, [c, h]) => q + h - (mine.camp[c] || 0), 0);
  const roll = `<button class="gb up" data-action="roll">${boot}<span><b>${esc(t(n ? 'again' : 'rollFirst'))}</b><small>${esc(priv.bust ? t('slip', { n: priv.bust }) : t('noSlip'))}</small></span></button>`;
  return n ? `<div class="os-go"><button class="gb" data-action="camp">${tent}<span><b>${esc(t('camp'))}</b><small>${esc(t('campD', { n }))}</small></span></button>${roll}</div>` : `<div class="os-go one">${roll}</div>`;
}

function render(pub, priv = {}, { redraw: re } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const me = K.me();
  document.body.classList.toggle('sh-my-turn', pub.stage === 'climb' && pub.wait.includes(me));
  $('#phaseTitle').textContent = t('day', { n: pub.day });
  $('#phaseSub').textContent = K.P(me) ? t('tops', { n: K.P(me).score, m: pub.settings.goal }) : t('stillN', { n: pub.wait.length });
  $('.os').className = `os s-${pub.stage} h-${pub.settings.hill} p-${priv.st || 'none'}`;
  const key = `${me}:${pub.day}:${priv.run}:${priv.st}`;
  const fresh = ui.key !== key && !re && !document.hidden;
  const before = ui.st;
  ui.key = key;
  ui.st = priv.st || '';
  setHtml($('.os-hill'), hillHtml(pub, priv));
  setHtml($('.os-dice'), diceHtml(pub, priv));
  setHtml($('.q-panel'), panelHtml(pub, priv));
  if (!fresh || pub.stage !== 'climb') return;
  const col = (c) => $(`.col[data-c="${c}"]`);
  if (priv.st === 'pick') { sfx.roll(); buzz(15); $$('.os-opts .die').forEach((el, i) => el.animate([{ rotate: `${200 + i * 40}deg`, scale: 0.3, opacity: 0 }, { rotate: '0deg', scale: 1, opacity: 1 }], { duration: 320, delay: (i % 4) * 45, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1.2)' })); setHeat(Math.min(0.9, 0.15 + 0.1 * priv.run)); }
  else if (priv.st === 'roll' && before === 'pick') { sfx.step(priv.last?.length || 1); (priv.last || []).forEach((c, i) => { const el = $('.me:not(.c)', col(c)); move(el, 'thud', { delay: i * 110 }); if (el) wave(el, { size: 50, delay: i * 110 }); }); if (Object.entries(mineOf(pub).up).some(([c, h]) => h >= R.lenOf(pub.settings, Number(c)))) { const c = (priv.last || [])[0]; if (col(c)) burst(col(c), { n: 26 }); sfx.top(true); } }
  else if (priv.st === 'fell') { sfx.roll(); T.later(360, () => { sfx.fall(); shake(0.6); buzz([60, 40, 90]); $$('.was').forEach((el) => { smoke(el, { n: 5, color: '#9fc4e6', size: 20 }); move(el, 'hit'); }); slam(t('fell'), { color: '#a6d6ff', ms: 900, tone: 'light', rays: false }); }); setHeat(0.1); }
  else if (priv.st === 'camp') { $$('.me').forEach((el) => glow(el, { color: '#ffe3a6' })); setHeat(0.1); }
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.15); }
  if (pub.stage === 'climb' && ui.day !== pub.day) { ui.day = pub.day; sfx.day(); }
  if (evs.some((e) => (e.k === 'fall' || e.k === 'camp') && e.pid !== K.me()) && !fresh) sfx.other();
  if (pub.stage === 'dusk' && prev?.stage !== 'dusk' && !fresh) {
    const n = pub.news || [];
    const mine = n.find((x) => x.ids.includes(K.me()));
    if (!n.length) { sfx.night(); return; }
    T.later(400, () => {
      sfx.top(!!mine);
      n.forEach((x) => { const el = $(`.col[data-c="${x.c}"] .fg`); if (el) { move(el, 'drop'); burst(el, { n: 18, speed: 7 }); } });
      const x = mine || n[0];
      slam(mine ? t('topped', { name: K.nm(K.me()), c: x.c }) : t(x.ids.length > 1 ? 'toppedN' : 'topped', { name: K.nm(x.ids[0]), n: x.ids.length, c: x.c }), { sub: x.shut ? t('shut', { c: x.c }) : '', color: '#ffe3a6', ms: 1500 });
      if (mine) { fireworks(2); buzz([30, 40, 30]); }
    });
  }
}
function results(pub, { fresh }) {
  T.clear();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked().sort((a, b) => b.score - a.score || (r.steps[b.id] || 0) - (r.steps[a.id] || 0));
  const field = { nerve: 'best', faller: 'falls', roller: 'rolls' };
  setHtml($('#results'), resultsHtml(K, rk, r.win.length > 1 ? t('overTie') : t('overT', { name: K.rawName(K.P(r.win[0]) || rk[0]) }), awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? '')));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || r.win.includes(K.me())) { sfx.win(); fireworks(4); } else sfx.lose();
}
document.addEventListener('keydown', (e) => {
  const p = K.app.pub;
  if (!p || p.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (/^[1-6]$/.test(e.key)) $$('.os-opts .op')[e.key - 1]?.click();
  else if (e.key.toLowerCase() === 'c') $('[data-action=camp]')?.click();
  else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); $('[data-action=roll], [data-action=morning]:not(:disabled)')?.click(); }
});
K.boot();
