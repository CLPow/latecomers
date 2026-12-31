import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, word, flash, fireworks, clearSlam } from '../../shared/juice.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import * as R from './rules.js';
import { makeSea, finalMap, nameOf } from './sea.js';
import { sfx } from './fx.js';

const SHIP = '<svg viewBox="0 0 60 24" aria-hidden="true"><path d="M3 6h36c9 0 14 3 18 6-4 3-9 6-18 6H3z" fill="#d3dee5" stroke="#0b1c2c" stroke-width="2"/><g fill="#0b1c2c"><circle cx="13" cy="12" r="3.4"/><path d="M13 11h10v2H13z"/><circle cx="32" cy="12" r="3.4"/><path d="M32 11h10v2H32z"/></g></svg>';
const ui = { fired: '', landed: true, aim: null, no: -1, seat: '', ships: null, shipsAt: 0, sent: null, peek: true, who: null, stage: '' };
const T = clockwork();
let sea = null;
let K;

const game = {
  id: 'room-fleet', prefix: 'rf', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="rf-hs">${SHIP}${SHIP}</span>`, t('h1'), t('h1b')], [`<span class="rf-hi aim">${ic('target')}</span>`, t('h2'), t('h2b')], [`<span class="rf-hi hit">${ic('fire')}<b>2</b></span>`, t('h3'), t('h3b')], [`<span class="rf-hi mine">${ic('bomb')}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_mines'), '', 'mines', [true, false], st.mines, (v) => t(v ? 'on' : 'off'), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4, [t('r_end', { n: R.planFor(40).limit })]),
  waitingFor: (pub) => (pub.stage === 'salvo' ? null : pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me())),
  waitKey: (pub) => `${pub.no}`,
  hideTimer: (pub) => pub.stage === 'salvo',
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { T.clear(); sea?.stop(); Object.assign(ui, { fired: '', landed: true, aim: null, no: -1, seat: '', ships: null, sent: null, peek: true, who: null, stage: '' }); },
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'over' ? t('lg_over') : hush(e) ? '' : e.k === 'sunk' ? t('lg_sunk', { name: K.nm(e.pid) }) : e.k === 'mine' ? t('lg_mine', { name: K.nm(e.pid) }) : ''),
  render, events, results,
  actions: {
    shuffle: () => { if (K.act('shuffle')) return; ui.ships = null; sfx.shuffle(); buzz(15); },
    ready: () => { if (K.act('ready')) return; sfx.ready(); buzz(25); },
    fire: () => {
      if (ui.aim == null) return;
      if (K.act('fire', { c: ui.aim })) { buzz([40, 30, 60]); return; }
      ui.sent = ui.aim;
      sfx.lock();
      buzz(30);
    },
    peek: () => { ui.peek = !ui.peek; sfx.tap(); render(K.app.pub, K.app.priv, { redraw: true }); },
    who: (b) => { ui.who = ui.who === b.dataset.id || b.dataset.id === '' ? null : b.dataset.id; sfx.tap(); drawMap(); },
  },
};
K = createGame(game);
const passing = () => K.pass.on && K.app.pub?.pass?.length > 1;
const hush = (e) => { const p = K.app.pub; return p?.stage === 'salvo' && e.r === p.no && !ui.landed; };
const playing = (pub, priv) => !!priv.ships && !K.P(K.me())?.spectator && (!priv.ghost || pub.mined);

function build() {
  if ($('.rf')) return;
  $('#game').innerHTML = '<div class="rf"><div class="rf-map"><div class="rf-sea" role="img"></div></div><div class="rf-panel"></div><div class="rf-crew crew"></div></div>';
  sea = makeSea($('.rf-sea'), {
    onAim(c, done) {
      const pub = K.app.pub;
      if (!pub || pub.stage !== 'aim') return;
      if (ui.aim !== c) { ui.aim = c; sfx.aim(); }
      sea.aim(c, !!badAt(pub, K.app.priv, c), K.app.priv.lock && K.app.priv.aim === c);
      setHtml($('.rf-panel'), panelHtml(pub, K.app.priv));
      if (done) tell(pub, K.app.priv);
    },
    onShips(list, how) {
      ui.ships = list;
      ui.shipsAt = Date.now();
      if (how === 'drop') sfx.drop(); else sfx.turn();
      buzz(12);
      if (K.act('place', { ships: list.map((q) => [q.x, q.y, q.d]) })) ui.ships = null;
    },
    onLift: () => sfx.lift(),
    onBump: () => { sfx.turn(); buzz([20, 20, 20]); move($('.rf-sea'), 'hit'); },
  });
}
function badAt(pub, priv, c) {
  if (c == null) return '';
  if (pub.sea[c] != null) return 'shot';
  return priv.ships?.some((q) => R.cellsOf(pub.size, q).some((z, i) => z === c && !q.h[i])) ? 'own' : '';
}
function tell(pub, priv) {
  if (!pub.left || pub.stage !== 'aim' || ui.aim == null || ui.sent === ui.aim || priv.lock || !pub.wait.includes(K.me()) || badAt(pub, priv, ui.aim)) return;
  ui.sent = ui.aim;
  K.act('aim', { c: ui.aim });
}

const read = (big, a, b, cls = '') => `<div class="rf-read ${cls}">${big ? `<b class="co">${big}</b>` : ''}<span><b>${esc(a)}</b>${b ? `<small>${esc(b)}</small>` : ''}</span></div>`;
function outcome(pub, priv) {
  const v = pub.salvo;
  const me = K.me();
  if (!playing(pub, priv)) { const up = Object.values(pub.ships).filter(Boolean).length; return read('', v.sunk.length ? t('sunkN', { n: v.sunk.length }) : t('sea'), t('afloat', { n: up })); }
  const mine = v.shots.find((q) => q.ids.includes(me));
  const trap = v.shots.filter((q) => q.mine?.includes(me));
  const gain = v.gain[me] ? `<em>${esc(t('plus', { n: v.gain[me] }))}</em>` : '';
  const own = new Set(priv.ships.flatMap((q) => R.cellsOf(pub.size, q)));
  const took = v.shots.filter((q) => !q.mine && own.has(q.c)).length;
  const sub = priv.ghost && !took ? '' : took ? t('took', { n: took }) : t('safe');
  const spot = mine && nameOf(pub.size, mine.c);
  const line = trap.length ? read(ic('bomb'), t('rTrap', { n: trap.reduce((a, q) => a + q.ids.length, 0) }), '', 'good') : !mine ? read('', t(priv.ghost && !took ? 'rTrapNo' : 'rNone'), sub) : mine.mine ? read(spot, t('rMine'), t('rMineD'), 'bad') : mine.q ? read(spot, t('rHit', { n: mine.q }), sub, 'good') : read(spot, t('rMiss', { c: spot }), sub);
  return line.replace('</div>', `${gain}</div>`);
}
function panelHtml(pub, priv) {
  const me = K.me();
  const rest = pub.wait.filter((id) => id !== me).length;
  if (!playing(pub, priv) && pub.stage !== 'salvo') return read('', t(K.P(me) ? 'watch' : 'sea'), pub.stage === 'place' ? t('placing', { n: pub.wait.length }) : t('aiming', { n: pub.wait.length }));
  if (pub.stage === 'place') {
    if (priv.ready) return read('', t('ready'), rest ? t('readyWait', { n: rest }) : t('allReady'));
    return `${read('', t('placeT'), t('placeSub'))}<div class="rf-btns"><button class="lc-btn ghost" data-action="shuffle">${ic('swap')}${esc(t('shuffle'))}</button><button class="lc-btn primary" data-action="ready">${ic('check')}${esc(t('ready'))}</button></div>`;
  }
  if (pub.stage === 'salvo') return ui.landed ? outcome(pub, priv) : read('', t('incoming'), t('round', { n: pub.no, m: pub.limit }));
  const bad = badAt(pub, priv, ui.aim);
  const at = ui.aim == null ? '' : nameOf(pub.size, ui.aim);
  const same = priv.lock && priv.aim === ui.aim;
  const g = priv.ghost;
  const peek = passing() && !g ? `<button class="lc-btn ghost rf-peek" data-action="peek">${ic('eye')}${esc(t(ui.peek ? 'hideMine' : 'showMine'))}</button>` : '';
  const text = same ? [t(g ? 'laid' : 'locked'), rest ? t(g ? 'laidD' : 'lockedD', { n: rest }) : t('lockedAll')] : bad ? [t(bad), t('pick')] : ui.aim == null ? [t(g ? 'layPick' : 'pick'), t(g ? 'layD' : 'pickD')] : [t(g ? 'lay' : 'fire'), t(g ? 'layD' : 'aiming', { n: pub.wait.length })];
  const btn = same ? '' : `<button class="lc-btn primary rf-fire ${g ? 'g' : ''}" data-action="fire" ${ui.aim == null || bad ? 'disabled' : ''}>${ic(g ? 'bomb' : 'fire')}${esc(priv.lock ? t('change', { c: at }) : t(g ? 'lay' : 'fire'))}</button>`;
  return `${read(at || '?', ...text, bad ? 'bad' : g ? 'gh' : '')}${btn || peek ? `<div class="rf-btns">${peek}${btn}</div>` : ''}`;
}

function render(pub, priv = {}, { redraw: re, fresh } = {}) {
  if (pub.phase !== 'play') return;
  build();
  const me = K.me();
  const key = `${pub.round}:${pub.no}`;
  if (ui.no !== pub.no || ui.seat !== me || ui.stage !== pub.stage) {
    if (pub.stage === 'aim' && (ui.no !== pub.no || ui.seat !== me)) { ui.aim = priv.aim ?? null; ui.sent = null; if (passing()) ui.peek = !!fresh; }
    ui.no = pub.no;
    ui.seat = me;
    ui.stage = pub.stage;
    if (pub.stage !== 'place') ui.ships = null;
  }
  if (pub.stage === 'salvo') {
    if (ui.fired !== key) {
      ui.fired = key;
      const quiet = !!(document.hidden || re || fresh);
      ui.landed = quiet || matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!ui.landed) T.later(0, () => volley(pub)); else T.later(60, () => { if (!quiet) report(pub); aftermath(pub, quiet); });
    }
  } else if (sea.busy()) { sea.stop(); ui.landed = true; }
  if (ui.ships && (Date.now() - ui.shipsAt > 1500 || priv.ships?.every((q, i) => q.x === ui.ships[i].x && q.y === ui.ships[i].y && q.d === ui.ships[i].d))) ui.ships = null;

  const can = playing(pub, priv);
  const turn = pub.wait.includes(me);
  document.body.classList.toggle('sh-my-turn', turn);
  $('#phaseTitle').textContent = pub.stage === 'place' ? t('placeT') : t('round', { n: pub.no, m: pub.limit });
  const p = K.P(me);
  const held = pub.stage === 'salvo' && !ui.landed;
  $('#phaseSub').textContent = p && !p.spectator ? t('pts', { n: p.score - (held ? pub.salvo.gain[me] || 0 : 0) }) : t('afloat', { n: Object.values(pub.ships).filter(Boolean).length });
  $('.rf').className = `rf s-${pub.stage} ${priv.ghost ? 'gh' : ''}`;

  if (pub.stage !== 'place' || !can || priv.ready) sea.drop();
  if (!sea.dragging() && !sea.busy()) {
    const shown = pub.sea.slice();
    if (held) pub.salvo.shots.forEach((q) => { if (!q.mine) shown[q.c] = null; });
    const secret = passing() && (!ui.peek || pub.stage === 'salvo');
    const ships = priv.ships && !secret ? (ui.ships || priv.ships).map((q, i) => ({ ...q, h: held ? q.h.map((v, j) => (pub.salvo.shots.some((z) => z.mine || z.c === R.cellsOf(pub.size, q)[j]) && v && pub.sea[R.cellsOf(pub.size, q)[j]] !== null ? 0 : v)) : priv.ships[i].h })) : null;
    sea.set({ size: pub.size, sea: shown, ships, mode: pub.stage === 'place' && can && !priv.ready ? 'place' : pub.stage === 'aim' && can ? 'aim' : 'view', aim: pub.stage === 'aim' ? ui.aim : null, bad: pub.stage === 'aim' && !!badAt(pub, priv, ui.aim), lock: priv.lock && priv.aim === ui.aim, ghost: priv.ghost });
  }
  setHtml($('.rf-panel'), panelHtml(pub, priv));
  const el = $('.rf-crew');
  setHtml(el, K.crew(el, {
    sort: (a, b) => (K.app.screen ? b.score - a.score : 0),
    cls: (x) => `${pub.stage !== 'salvo' && pub.ships[x.id] != null && !pub.wait.includes(x.id) && (pub.ships[x.id] || pub.mined) ? 'lk' : ''} ${pub.ships[x.id] === 0 && !held ? 'gh' : ''}`,
    badge: (x) => { const n = pub.ships[x.id]; return n == null || held ? '' : n ? `<i class="rf-pips">${'<u></u>'.repeat(n)}</i>` : `<i class="ok rf-sk">${ic('skull')}</i>`; },
    sub: (x) => (held ? x.score - (pub.salvo.gain[x.id] || 0) : x.score),
  }));
  tell(pub, priv);
}

function volley(pub) {
  if (K.app.pub?.stage !== 'salvo' || !sea) { ui.landed = true; return; }
  const me = K.me();
  clearSlam();
  if (!pub.salvo.shots.length) { ui.landed = true; aftermath(pub); return; }
  sfx.launch(pub.salvo.shots.length);
  setHeat(0.75);
  sea.volley(pub.salvo.shots, {
    onLand(q) {
      const mine = q.ids.includes(me);
      if (q.mine) sfx.mine(); else if (q.q) sfx.boom(q.q); else sfx.miss();
      if (q.q || q.mine) shake(q.mine ? 0.5 : mine ? 0.45 : 0.18);
      if (mine) { const at = sea.point(q.c); wave(at, { color: q.mine ? '#c69bff' : q.q ? '#ffd76a' : '#cfeaff', size: 110 }); if (q.q || q.mine) { word(at, q.mine ? '💥' : `+${q.q}`, { color: '#ffd76a', size: 40 }); buzz(q.mine ? [60, 40, 90] : 40); } }
    },
    onEnd: () => { ui.landed = true; aftermath(pub); },
  });
}
function report(pub) {
  const l = pub.salvo.shots;
  const best = Math.max(0, ...l.map((q) => q.q || 0));
  if (l.some((q) => q.mine)) sfx.mine();
  if (best) sfx.boom(best); else if (l.some((q) => !q.mine)) sfx.miss();
  const own = l.find((q) => q.ids.includes(K.me()));
  if (own?.q || own?.mine) buzz(own.mine ? [60, 40, 90] : 40);
}
function aftermath(pub, quiet) {
  const now = K.app.pub;
  if (now?.phase !== 'play' || now.stage !== 'salvo' || now.no !== pub.no) return;
  render(now, K.app.priv);
  const v = pub.salvo;
  const me = passing() ? '' : K.me();
  setHeat(0.25);
  if (quiet) return;
  if (v.gain[me]) { sfx.gain(v.gain[me]); const el = seatOf(me, '.rf-crew'); if (el) burst(el, { n: 14, speed: 6 }); }
  if (!v.sunk.length) return;
  sfx.sink();
  flash('#ffb066', 0.3);
  shake(0.7);
  const own = v.sunk.filter((q) => q.id === me);
  const name = (id) => K.rawName(K.P(id));
  if (own.length) { const out = own.some((q) => q.out); buzz([80, 40, 120]); slam(t(out ? 'outMe' : 'sunkMe'), { sub: out ? t(pub.mined ? 'outMeD' : 'outMeN') : '', color: '#ff9a7a', ms: 1900 }); return; }
  const ids = [...new Set(v.sunk.map((q) => q.id))];
  if (ids.length === 1) { slam(t(v.sunk.some((q) => q.out) ? 'sunkOut' : 'sunkT', { name: name(ids[0]) }), { color: '#ffd76a', ms: 1700 }); return; }
  slam(t('sunkN', { n: v.sunk.length }), { sub: `${ids.slice(0, 3).map(name).join(', ')}${ids.length > 3 ? ` ${t('andMore', { n: ids.length - 3 })}` : ''}`, color: '#ffd76a', ms: 1800 });
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.2); if (pub.stage === 'place') sfx.open(); return; }
  if (pub.stage === 'aim' && prev?.stage !== 'aim') { sfx.round(); setHeat(0.2 + 0.4 * (pub.no / pub.limit)); }
  if (pub.stage === prev?.stage && pub.wait.length < (prev?.wait.length || 0) && prev.wait.some((id) => id !== K.me() && !pub.wait.includes(id))) sfx.other();
}

function drawMap() {
  const r = K.app.pub?.result;
  const cv = $('.rf-end canvas');
  if (!r || !cv) return;
  $$('.rf-end [data-action=who]').forEach((b) => b.classList.toggle('on', (ui.who || '') === b.dataset.id));
  const one = ui.who && K.P(ui.who);
  const float = one ? r.float[ui.who] || 0 : 0;
  $('.rf-end .cap').textContent = one ? `${K.rawName(one)} · ${t('floatN', { n: float })}${float ? ` · ${t('floatPts', { n: float * R.PTS.float })}` : ''}` : t('mapT');
  finalMap(cv, r, (id) => K.P(id)?.color === '#1b4a82' ? '#6fa8e8' : K.P(id)?.color || '#9aa7b0', ui.who);
}
function results(pub, { fresh }) {
  T.clear();
  sea?.stop();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const ids = Object.keys(r.fleets).filter((id) => K.P(id));
  const map = `<div class="lc-card rf-end"><p class="cap"></p><canvas></canvas><div class="rf-who"><button class="lc-btn small" data-action="who" data-id="">${esc(t('mapAll'))}</button>${ids.map((id) => `<button data-action="who" data-id="${esc(id)}" aria-label="${esc(K.rawName(K.P(id)))}">${K.av(K.P(id), 'xs')}</button>`).join('')}</div></div>`;
  setHtml($('#results'), resultsHtml(K, rk, tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), awards(K, r.awards, (k) => r.val[k]) + map));
  requestAnimationFrame(drawMap);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}
addEventListener('resize', () => { if (K.app.pub?.phase === 'over') drawMap(); });
document.addEventListener('keydown', (e) => {
  const pub = K.app.pub;
  if (!pub || pub.phase !== 'play' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (pub.stage === 'aim' && playing(pub, K.app.priv) && /^Arrow/.test(e.key)) {
    e.preventDefault();
    const z = pub.size;
    const c = ui.aim ?? Math.floor(z / 2) * z + Math.floor(z / 2);
    const x = Math.max(0, Math.min(z - 1, (c % z) + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)));
    const y = Math.max(0, Math.min(z - 1, Math.floor(c / z) + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0)));
    ui.aim = y * z + x;
    sfx.aim();
    render(pub, K.app.priv);
  } else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); $('[data-action=fire]:not(:disabled), [data-action=ready]')?.click(); }
});
K.boot();
