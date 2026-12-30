import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, smoke, sparks, slam, word, move, shake, flash, fireworks, calmFx } from '../../shared/juice.js';
import * as R from './rules.js';
import { HOME, PRESETS, rulesOf } from './board.js';
import { COLORS, mark, spot, boardSvg, planeSvg, pip, dieHtml, FACE } from './draw.js';
import { sfx, buzz } from './fx.js';
import { waitKey } from '../../shared/tables.js';
import { formatRow, champText, fansHtml } from '../../shared/formats.js';
import { initRush, resetRush, rushRender, rushEvents, rushBar, standings, who } from './rushview.js';

const PW = 1.62;
const ui = { view: null, ev: {}, boardKey: '', timers: [], run: 0, hold: new Set(), flying: false, rolling: 0, die: '' };
let K;
const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const WX = { tailwind: 'skip', fog: 'eye', clear: 'sun', priority: 'bolt', calm: 'shield', none: 'moon' };
function summary(s) {
  const r = PRESETS[s.preset];
  const rows = [['planes', t('v_planes', { n: r.planes })], ['launch', t('v_launch', { n: r.launch.join(' / ') })], ['jump', t(r.jump ? 'v_yes' : 'v_no')], ['end', t(r.bounce ? 'v_bounce' : 'v_exact')], ['six', t(r.hitRoll ? 'v_againHit' : 'v_again')], ['sixes', t(r.sixes === 'home' ? 'v_home' : 'v_end')]];
  if (r.safe) rows.push(['safe', t('v_safe')]);
  return `<dl class="sumr">${rows.map(([k, v]) => `<div><dt>${esc(t('sum_' + k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
const icoPlane = (c) => `<span class="ip" style="color:${COLORS[c]}">${planeSvg(c)}</span>`;

const game = {
  id: 'red-eye', prefix: 're', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hd">${pip(6)}</span>`, t('h1'), t('h1b')], [`<span class="hm" style="color:${COLORS[2]}">${mark(2)}</span>`, t('h2'), t('h2b')], [`<span class="h2p">${icoPlane(3)}${icoPlane(0)}</span>`, t('h3'), t('h3b')], [ic('house'), t('h4'), t('h4b')]],
  setup: (s, host) => `<h2>${esc(t('style'))}</h2><div class="modes rep ${host ? '' : 'ro'}">${R.PRESET_IDS.map((m) => `<button data-set="preset" data-v='"${m}"' class="${s.preset === m ? 'on' : ''}" aria-pressed="${s.preset === m}"><b>${esc(t('p_' + m))}</b><small>${esc(t(`p_${m}_d`))}</small></button>`).join('')}</div>${summary(s)}${game.settings(s, host)}`,
  settings: (s, host) => `${formatRow(R.SEATING, s.seating, host)}${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}
    ${s.preset === 'ludo' ? '' : group(t('weather'), seg('weather', [true, false], s.weather, (v) => t(v ? 'on' : 'offS'), host), t('weather_d'))}${group(t('help'), seg('help', [true, false], s.help, (v) => t(v ? 'on' : 'offS'), host), t('help_d'))}`,
  rulesHtml: (s = { preset: 'redeye' }) => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].filter((i) => i !== 2 || PRESETS[s.preset].jump).map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(i === 4 && !PRESETS[s.preset].bounce ? 'h4l' : `h${i}b`))}</li>`).join('')}</ul><h3>${esc(t('p_' + s.preset))}</h3>${summary(s)}${s.preset === 'ludo' ? '' : `<h3>${esc(t('weather'))}</h3><p>${esc(t('wNext'))}</p><ul>${['tailwind', 'fog', 'clear', 'priority', 'calm'].map((w) => `<li><b>${esc(t('w_' + w))}.</b> ${esc(t(`w_${w}_d`))}</li>`).join('')}</ul>`}<h3>${esc(t('fm_all'))}</h3><ul>${[1, 2, 3, 4, 5].map((i) => `<li>${esc(t('ru_r' + i))}</li>`).join('')}</ul><h3>${esc(t('dice'))}</h3><p>${esc(t('diceB'))}</p>`,
  formats: () => ({ list: R.SEATING, text: { all: 'ru_d' } }),
  clock: () => { const T = K.app.pub?.all || table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? pub.all?.log || table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => ['anim', 'done', 'fly'].includes((K.app.pub?.all || table())?.stage),
  tick: () => { if (K.app.pub?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { stopAll(); resetRush(); Object.assign(ui, { view: null, ev: {}, boardKey: '', die: '', rolling: 0 }); $('#game').innerHTML = ''; },
  describe(e) {
    const name = e.pid && K.nm(e.pid);
    if (e.k === 'roll') return t(e.free ? 'l_free' : 'l_roll', { name, v: e.v });
    if (e.k === 'move') return t('l_move', { name, what: what(e.legs, e.from) });
    if (e.k === 'go') return t(e.hits ? 'ru_lh' : 'ru_l', { n: e.lap, m: e.q, h: e.hits });
    if (e.k === 'weather') return t('l_weather', { w: t('w_' + e.w) });
    return ['stay', 'three', 'win', 'sit', 'sub', 'board'].includes(e.k) ? t('l_' + e.k, { name }) : '';
  },
  render, events, results,
  actions: {
    roll: () => { K.act('roll', { tid: (K.app.pub.all || table()).tid }); buzz(14); },
    move: (b) => { K.act('move', K.app.pub.all ? { i: Number(b.dataset.i), tid: K.app.pub.all.tid } : { j: Number(b.dataset.j), tid: table().tid }); buzz(14); },
    standings, who: (_, e) => who(e),
    dice: () => diceSheet(), weather: () => wxSheet(), tables: () => tablesSheet(),
    view: (b) => { ui.view = Number(b.dataset.t); delete ui.ev[ui.view]; K.closeModal(); stopAll(); ui.boardKey = ''; ui.die = ''; if (K.app.pub) render(K.app.pub, K.app.priv, { redraw: true }); },
  },
};
K = createGame(game);
initRush(K);

const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
function stopAll() { ui.timers.forEach(clearTimeout); ui.timers = []; ui.run++; ui.hold.clear(); ui.flying = false; document.body.classList.remove('redeye'); }
const mineT = () => K.app.pub?.tables?.find((x) => x.crews.some((c) => c.includes(K.me())));
const table = () => { const p = K.app.pub; if (!p?.tables) return null; return p.tables.find((x) => x.id === ui.view) || mineT() || p.tables[0]; };
const crewIx = (T, id = K.me()) => T.crews.findIndex((c) => c.includes(id));
const viewOf = (T) => { const i = crewIx(T); return i < 0 ? 0 : (5 - T.colors[i]) % 4; };
const rules = (T) => rulesOf(K.app.pub.settings, T.weather);
function what(legs, from) {
  const out = [];
  const has = (k) => legs.some((l) => l.k === k);
  if (has('launch')) out.push(t('m_launch'));
  if (has('fly')) out.push(t('m_fly')); else if (has('jump')) out.push(t('m_jump'));
  if (legs[legs.length - 1].to === HOME) out.push(t('m_home'));
  if (has('bounce')) out.push(t('m_bounce'));
  if (legs.some((l) => l.hits.length)) out.push(t('m_hit'));
  if (!out.length) out.push(t('m_hop', { n: legs[0].to - from }));
  return out.join(' · ');
}

function build() {
  if ($('.re:not(.ru)')) return;
  $('#game')._h = null;
  $('#game').innerHTML = `<div class="re"><div class="re-top"></div><div class="re-crews"></div><div class="re-mid"><div class="re-board" data-shake><div class="re-svg"></div><div class="re-plates"></div><div class="re-planes"></div></div></div><div class="re-bar"><button class="re-die" data-action="roll" aria-label="${esc(t('roll'))}">${dieHtml()}</button><div class="re-act"></div></div></div>`;
}
const planeEl = (k, j) => $(`.p[data-k="${k}"][data-i="${j}"]`);
const tr = ([r, c]) => `${(((c + 0.5) / PW - 0.5) * 100).toFixed(2)}% ${(((r + 0.5) / PW - 0.5) * 100).toFixed(2)}%`;
const angle = (a, b) => (Math.atan2(b[1] - a[1], a[0] - b[0]) * 180) / Math.PI;
const near = (now, to) => now + ((((to - now) % 360) + 540) % 360) - 180;
function face(el, a) { const v = near(Number(el.dataset.a || 0), a); el.dataset.a = v; el.style.setProperty('--a', `${v.toFixed(1)}deg`); }
function sit(T, k, j, instant) {
  const el = planeEl(k, j);
  if (!el) return;
  const v = viewOf(T);
  const n = T.planes[k].length;
  const p = T.planes[k][j];
  let at = spot(v, T.colors[k], p, j, n);
  if (p >= 0 && p < HOME) {
    const here = [];
    T.planes.forEach((row, a) => row.forEach((q, b) => { if (q >= 0 && q < HOME) { const s = spot(v, T.colors[a], q); if (s[0] === at[0] && s[1] === at[1]) here.push(`${a}:${b}`); } }));
    if (here.length > 1) { const o = (here.indexOf(`${k}:${j}`) - (here.length - 1) / 2) * 0.42; at = [at[0] + o * 0.55, at[1] + o]; }
  }
  if (instant) el.classList.add('still');
  el.style.translate = tr(at);
  face(el, p < 0 ? 0 : p >= HOME ? 0 : angle(spot(v, T.colors[k], p), spot(v, T.colors[k], Math.min(HOME, p + 1))));
  el.classList.toggle('in', p < 0);
  el.classList.toggle('done', p === HOME);
  if (instant) { void el.offsetWidth; el.classList.remove('still'); }
}
const sync = (T, instant) => T.planes.forEach((row, k) => row.forEach((_, j) => { if (!ui.hold.has(`${k}:${j}`)) sit(T, k, j, instant); }));

function platesHtml(T) {
  const v = viewOf(T);
  return T.crews.map((c, k) => {
    const [r, q] = spot(v, T.colors[k], -1, 0, 4);
    const who = T.turn === k ? T.pid : c[0];
    const p = K.P(who);
    return `<div class="plate vt ${T.turn === k && T.stage !== 'done' ? 'turn' : ''}" data-crew="${k}" data-pid="${esc(who)}" style="--c:${COLORS[T.colors[k]]};left:${((q + 0.95 - 1.88) / 15) * 100}%;top:${((r - 0.1 - 1.88) / 15) * 100}%">${K.av(p, 'xs')}<b>${esc(K.rawName(p))}</b>${c.length > 1 ? `<em>+${c.length - 1}</em>` : ''}<i class="pg"><i style="width:${T.pct[k]}%"></i></i></div>`;
  }).join('');
}
const crewsHtml = (T) => T.crews.map((c, k) => { const p = K.P(T.turn === k ? T.pid : c[0]); return `<div class="crw ${T.turn === k && T.stage !== 'done' ? 'turn' : ''}" style="--c:${COLORS[T.colors[k]]}"><span class="cm">${mark(T.colors[k])}</span><span class="cn"><b>${esc(K.rawName(p))}</b><small>${esc(c.length > 1 ? t('crewOf', { n: c.length }) : t('c' + T.colors[k]))}</small></span><strong>${esc(t('pct', { n: T.pct[k] }))}</strong></div>`; }).join('');
function topHtml(T, pub) {
  const w = T.weather || 'none';
  const wx = pub.settings.weather && pub.settings.preset !== 'ludo';
  return `${wx ? `<button class="modc wx ${T.weather ? 'on' : ''}" data-action="weather">${ic(WX[w])}${esc(t('w_' + w))}</button>` : `<button class="modc" data-action="rules">${esc(t('p_' + pub.settings.preset))}</button>`}<button class="modc rec" data-action="dice" aria-label="${esc(t('dice'))}">${T.recent.length ? T.recent.slice(-4).map(pip).join('') : ic('dice')}</button>${pub.cup ? `<button class="modc" data-action="tree">${ic('trophy')}${esc(t('cu_tree'))}</button>` : ''}${pub.tables.length > 1 ? `<button class="modc" data-action="tables">${ic('people')}${esc(t('tables'))}</button>` : ''}`;
}
function bar(T = table(), pub = K.app.pub) {
  const el = $('.re-act');
  if (!T || !el) return;
  const mine = T.pid === K.me();
  const rolling = ui.rolling > Date.now();
  const die = $('.re-die');
  const can = mine && T.stage === 'roll' && !ui.flying;
  die.disabled = !can;
  die.classList.toggle('go', can);
  const who = K.nm(T.pid);
  let h = '';
  if (T.stage === 'done') h = `<p><b>${esc(T.crews[T.res.win].includes(K.me()) ? t('winMe') : t('winBoard', { name: K.nm(T.crews[T.res.win][0]) }))}</b><small>${esc(pub.tables.length > 1 ? t('done') : '')}</small></p>`;
  else if (T.stage === 'roll') h = can ? `<button class="lc-btn big primary" data-action="roll">${esc(t(T.log.findLast((e) => e.k === 'move' || e.k === 'weather')?.again ? 'rollAgain' : 'roll'))}</button>` : `<p><b>${esc(crewIx(T) === T.turn && !mine ? t('myCrew', { name: who }) : ui.flying ? t('flying') : t('turnOf', { name: who }))}</b></p>`;
  else if (T.stage === 'move' && mine && !rolling) h = `<div class="ops n${T.opts.length}">${T.opts.map((o) => `<button class="lc-btn ${T.opts.length === 1 ? 'primary' : ''}" data-action="move" data-j="${o.j}"><i>${o.j + 1}</i><span>${esc(what(o.legs, T.planes[T.turn][o.j]))}</span></button>`).join('')}</div>`;
  else if (T.stage === 'move') h = `<p><b>${esc(rolling ? '' : t('choosing', { name: who }))}</b></p>`;
  else { const e = T.log[T.log.length - 1]; h = `<p><b>${esc(rolling || !e || e.k === 'roll' ? '' : e.k === 'stay' ? t('noMove') : e.k === 'three' ? t('threeT') : e.k === 'move' ? what(e.legs, e.from) : '')}</b>${e?.k === 'three' ? `<small>${esc(t(PRESETS[pub.settings.preset].sixes === 'home' ? 'threeHome' : 'threeEnd'))}</small>` : ''}</p>`; }
  if (crewIx(T) < 0 && T.stage !== 'done') h += `<button class="lc-btn wt" ${mineT() ? `data-action="view" data-t="${mineT().id}"` : 'disabled'}>${esc(mineT() ? t('mine') : t('watching', { n: T.id }))}</button>`;
  setHtml(el, h);
  marks(T, mine && T.stage === 'move' && !rolling);
}
function marks(T, on) {
  const v = viewOf(T);
  const g = $('.re-svg .path');
  const opts = on ? T.opts : [];
  $$('.p').forEach((e) => { const ok = opts.some((o) => Number(e.dataset.k) === T.turn && Number(e.dataset.i) === o.j); e.classList.toggle('can', ok); e.disabled = !ok; });
  if (!g) return;
  const col = COLORS[T.colors[T.turn]];
  const xyOf = (p, j) => { const [r, c] = spot(v, T.colors[T.turn], p, j, T.planes[T.turn].length); return [c + 0.5, r + 0.5]; };
  setHtml(g, opts.map((o) => {
    const from = T.planes[T.turn][o.j];
    const pts = [xyOf(from, o.j)];
    let p = from;
    for (const l of o.legs) { if ((l.k === 'hop' || l.k === 'bounce') && p >= 0) { const d = l.to > p ? 1 : -1; while (p !== l.to) { p += d; pts.push(xyOf(p, o.j)); } } else { p = l.to; pts.push(xyOf(p, o.j)); } }
    const [x, y] = pts[pts.length - 1];
    return `<path d="M${pts.map((q) => q.join(' ')).join('L')}" stroke="#070b15" stroke-width=".3" stroke-linejoin="round" stroke-linecap="round" opacity=".75"/><path class="rt" d="M${pts.map((q) => q.join(' ')).join('L')}" stroke="#fff6df" stroke-width=".13" stroke-dasharray=".28 .22" stroke-linejoin="round"/><circle class="gh" cx="${x}" cy="${y}" r=".62" fill="${col}" stroke="#fff6df" stroke-width=".12"/><text x="${x}" y="${y + 0.27}" text-anchor="middle">${o.j + 1}</text>`;
  }).join(''));
}
function setDie(v, roll) {
  const cube = $('.cube');
  if (!cube || !v) return;
  const [x, y] = FACE[v];
  const end = `rotateX(${x}deg) rotateY(${y}deg)`;
  cube.style.transform = end;
  if (!roll || calmFx()) return;
  cube.animate([{ transform: `rotateX(${x + 720}deg) rotateY(${y - 900}deg) rotateZ(200deg)` }, { transform: `rotateX(${x + 40}deg) rotateY(${y - 30}deg) rotateZ(12deg)`, offset: 0.78 }, { transform: end }], { duration: 640, easing: 'cubic-bezier(.2,.6,.4,1)' });
  $('.die3').animate([{ translate: '0 0', scale: 1 }, { translate: '0 -26px', scale: 1.22, offset: 0.35 }, { translate: '0 0', scale: 1, offset: 0.76 }, { translate: '0 -5px', offset: 0.88 }, { translate: '0 0' }], { duration: 640 });
}

function render(pub, _, { redraw, fresh } = {}) {
  if (pub.phase !== 'play') return;
  if (pub.all) { rushRender(pub, { redraw, fresh }, WX); return; }
  build();
  const T = table();
  if (!T) return;
  $('#phaseTitle').textContent = pub.cup && pub.tables.length < 2 ? t('cu_final') : pub.tables.length > 1 ? t('boardN', { n: T.id }) : t('p_' + pub.settings.preset);
  $('#phaseSub').textContent = crewIx(T) >= 0 ? t('pct', { n: T.pct[crewIx(T)] }) : t('watching', { n: T.id });
  const r = rules(T);
  const bk = [T.id, viewOf(T), T.colors, r.fly, r.jump, T.planes.map((x) => x.length)].join('|');
  const newBoard = bk !== ui.boardKey;
  if (newBoard) {
    const shape = [T.id, viewOf(T), T.colors].join('|');
    ui.boardKey = bk;
    $('.re-svg').innerHTML = boardSvg(viewOf(T), T.colors, PRESETS[pub.settings.preset].fly && !r.fly ? { ...r, fly: false } : r);
    if (shape !== ui.shape || !$('.p')) { ui.shape = shape; $('.re-planes').innerHTML = T.planes.map((row, k) => row.map((__, j) => `<button class="p still" data-action="move" data-j="${j}" data-k="${k}" data-i="${j}" style="--w:${PW}" aria-label="${esc(t('plane', { n: j + 1 }))}" disabled>${planeSvg(T.colors[k], crewIx(T) === k ? j + 1 : '')}</button>`).join('')).join(''); redraw = true; }
  }
  const old = ui.ev[T.id];
  if (!fresh && old != null) for (const e of T.log) if (e.n > old) { if (e.k === 'move') { ui.hold.add(`${e.me}:${e.j}`); e.legs.forEach((l) => l.hits.forEach(([a, b]) => ui.hold.add(`${a}:${b}`))); } if (e.k === 'roll') ui.rolling = Date.now() + 660; }
  setHtml($('.re-plates'), platesHtml(T));
  setHtml($('.re-crews'), crewsHtml(T));
  setHtml($('.re-top'), topHtml(T, pub));
  sync(T, redraw || fresh);
  if (T.roll && ui.die !== `${T.id}:${T.log.findLast((e) => e.k === 'roll')?.n}` && old == null) setDie(T.roll, false);
  bar(T, pub);
  document.body.classList.toggle('sh-my-turn', T.pid === K.me() && ['roll', 'move'].includes(T.stage));
}

function events(_, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (pub.all) { if (fresh) setMood('play'); rushEvents(pub, { fresh, prev }); return; }
  const T = table();
  if (!T) return;
  const old = ui.ev[T.id];
  ui.ev = { ...ui.ev, [T.id]: T.log.length ? T.log[T.log.length - 1].n : 0 };
  if (fresh || old == null) { if (fresh) { setMood('play'); setHeat(0.15); if (T.log.length < 3) sfx.board(); } return; }
  T.log.filter((e) => e.n > old).slice(-3).forEach((e) => one(e, T));
  if (!ui.flying && ui.hold.size) { ui.hold.clear(); sync(T, true); }
  const pT = prev?.tables?.find((x) => x.id === T.id);
  if (T.stage === 'roll' && T.pid === K.me() && pT && pT.tid !== T.tid) { sfx.turn(); buzz(30); wave('.re-die', { color: '#f4d694', size: 120 }); }
  setHeat(Math.max(0.15, Math.max(...T.pct) / 100));
}
const wait = (ms) => new Promise((r) => { ui.timers.push(setTimeout(r, ms)); });
function crewAt(T, k) { const b = $(`.plate[data-crew="${k}"]`); return b || '.re-board'; }
async function flight(e, T) {
  const run = ++ui.run;
  const el = planeEl(e.me, e.j);
  if (!el) return;
  ui.flying = true;
  const v = viewOf(T);
  const c = T.colors[e.me];
  const n = T.planes[e.me].length;
  const go = (p, q) => { const a = spot(v, c, p, e.j, n); const b = spot(v, c, q, e.j, n); el.style.translate = tr(b); if (p >= 0) face(el, angle(a, b)); return [a, b]; };
  let p = e.from;
  el.classList.add('up');
  el.classList.remove('in');
  let step = 0;
  for (const l of e.legs) {
    if (run !== ui.run) return;
    if (l.k === 'launch') {
      sfx.launch();
      face(el, angle(spot(v, c, -1, e.j, n), spot(v, c, 0)));
      smoke(el, { n: 8, color: '#8fa0c0', size: 22 });
      await wait(170);
      el.style.setProperty('--t', '460ms');
      go(-1, 0);
      el.firstElementChild.animate([{ scale: 1 }, { scale: 1.6, offset: 0.5 }, { scale: 1 }], { duration: 460 });
      await wait(480);
      el.style.removeProperty('--t');
      wave(el, { color: COLORS[c], size: 90 });
    } else if (l.k === 'hop' || l.k === 'bounce') {
      if (l.k === 'bounce') { sfx.bounce(); await wait(280); }
      const d = l.to > p ? 1 : -1;
      while (p !== l.to) {
        if (run !== ui.run) return;
        go(p, p + d);
        p += d;
        el.firstElementChild.animate([{ scale: 1 }, { scale: 1.28, offset: 0.45 }, { scale: 1 }], { duration: 145 });
        sfx.hop(step++);
        await wait(150);
      }
    } else if (l.k === 'jump') {
      sfx.jump();
      el.style.setProperty('--t', '390ms');
      go(p, l.to);
      el.firstElementChild.animate([{ scale: 1 }, { scale: 1.75, offset: 0.5 }, { scale: 1 }], { duration: 390 });
      await wait(400);
      el.style.removeProperty('--t');
      wave(el, { color: COLORS[c], size: 80 });
    } else if (l.k === 'fly') {
      document.body.classList.add('redeye');
      const line = $(`.ln[data-l="${c}"]`);
      line?.classList.add('lit');
      sfx.fly();
      face(el, angle(spot(v, c, 18), spot(v, c, 30)));
      el.firstElementChild.animate([{ scale: 1 }, { scale: 2.5, offset: 0.45 }, { scale: 2.5, offset: 0.6 }, { scale: 1 }], { duration: 1950, easing: 'ease-in-out' });
      await wait(320);
      if (run !== ui.run) return;
      el.style.setProperty('--t', '1500ms');
      el.style.setProperty('--e', 'cubic-bezier(.5,.05,.5,.95)');
      go(18, l.to);
      if (!calmFx()) for (let i = 1; i < 9; i++) later(i * 150, () => smoke(el, { n: 3, color: '#cfd8ee', size: 26, speed: 0.8, life: 40 }));
      if (l.hits.length) later(700, () => l.hits.forEach((h) => down(h, T, e, true)));
      await wait(1560);
      el.style.removeProperty('--t');
      el.style.removeProperty('--e');
      document.body.classList.remove('redeye');
      line?.classList.remove('lit');
      shake(0.25);
      wave(el, { color: '#fff1d0', size: 160 });
      sparks(el, { n: 14 });
      await wait(120);
    }
    p = l.to;
    if (l.hits.length) { if (l.k !== 'fly') l.hits.forEach((h) => down(h, T, e)); await wait(l.k === 'fly' ? 120 : 620); }
  }
  if (run !== ui.run) return;
  el.classList.remove('up');
  if (e.home) { sfx.home(); burst(el, { n: 30, speed: 9 }); wave(el, { color: '#f4d694', size: 170 }); word(el, t('landed'), { color: COLORS[c], size: 40, ms: 1100 }); buzz([20, 40, 30]); await wait(700); }
  if (run !== ui.run) return;
  ui.flying = false;
  ui.hold.clear();
  const now = table();
  if (now) { sync(now); bar(now); }
}
function down([k, j], T, e, quiet) {
  const el = planeEl(k, j);
  if (!el || el.dataset.down) return;
  el.dataset.down = '1';
  const v = viewOf(T);
  sfx.crash();
  shake(0.55);
  burst(el, { n: 22, speed: 10, colors: [COLORS[T.colors[k]], '#fff1d0', '#3a4258'] });
  smoke(el, { n: 12, color: '#48506a', size: 34 });
  const me = crewIx(T);
  if (me === k) { flash('#ff6a4a', 0.28); buzz([60, 40, 80]); }
  if (!quiet && (me === k || me === e.me || me < 0)) word(el, t('crash'), { color: '#ff8a6a', size: 34, ms: 1000 });
  el.classList.add('up');
  el.style.setProperty('--t', '600ms');
  el.firstElementChild.animate([{ rotate: '0deg', scale: 1 }, { rotate: '620deg', scale: 1.5, offset: 0.5 }, { rotate: '1080deg', scale: 1 }], { duration: 600 });
  el.style.translate = tr(spot(v, T.colors[k], -1, j, T.planes[k].length));
  later(620, () => { delete el.dataset.down; el.classList.remove('up'); el.classList.add('in'); el.style.removeProperty('--t'); face(el, 0); move(crewAt(T, k), 'shake'); });
}
function one(e, T) {
  if (e.k === 'roll') {
    ui.die = `${T.id}:${e.n}`;
    sfx.roll();
    setDie(e.v, true);
    later(500, () => sfx.land(e.v));
    later(670, () => { bar(); if (e.v === 6) wave('.re-die', { color: '#f4d694', size: 110 }); });
  } else if (e.k === 'move') flight(e, T);
  else if (e.k === 'stay') later(700, () => { sfx.stay(); move('.re-die', 'shake'); });
  else if (e.k === 'three') later(700, () => { sfx.three(); slam(t('threeT'), { sub: t(e.back.length ? 'threeHome' : 'threeEnd'), color: '#ff7a5a', ms: 1200 }); });
  else if (e.k === 'weather') { sfx.weather(); slam(t('w_' + e.w), { sub: t(`w_${e.w}_d`), color: '#9fc0ff', ms: 1900 }); } else if (e.k === 'win') {
    const mine = T.crews[e.me].includes(K.me());
    setHeat(0);
    if (mine) sfx.win(); else sfx.lose();
    flash('#ffe7b0', 0.3);
    slam(mine ? t('winMe') : t('winBoard', { name: K.nm(e.pid) }), { color: COLORS[T.colors[e.me]], ms: 2400 });
    fireworks(mine ? 5 : 2);
  }
}

function diceSheet() {
  const T = table();
  K.modal(`${K.sheetHead(t('dice'))}<p class="dn">${esc(t('diceB'))}</p><div class="dr"><b>${esc(t('diceRecent'))}</b>${T.recent.map(pip).join('')}</div><div class="dt">${T.crews.map((c, k) => { const m = Math.max(1, ...T.dice[k]); return `<div style="--c:${COLORS[T.colors[k]]}"><h4>${mark(T.colors[k])}${esc(K.nm(c[0]))}<small>${esc(t('diceTotal', { n: T.dice[k].reduce((a, b) => a + b, 0) }))}</small></h4><div class="dh">${T.dice[k].map((n, i) => `<span><i style="height:${(n / m) * 34}px"></i>${pip(i + 1)}<b>${n}</b></span>`).join('')}</div></div>`; }).join('')}</div>`, { tag: 'dice', wide: true });
}
function wxSheet() { const all = K.app.pub.all; const w = (all || table()).weather || 'none'; K.modal(`${K.sheetHead(t('w_' + w))}<p class="dn">${esc(t(all ? `ru_${w}_d` : `w_${w}_d`))}</p><p class="dn">${esc(t(K.app.pub.all ? 'ru_wNext' : 'wNext'))}</p>`, { tag: 'wx' }); }
function tablesSheet() {
  const pub = K.app.pub;
  K.modal(`${K.sheetHead(t('tables'))}<div class="tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><span class="tn"><b>${esc(t('boardN', { n: T.id }))}</b></span><span class="ta">${T.crews.map((c, k) => `<span>${K.av(K.P(c[0]), 'xs')}<em style="color:${COLORS[T.colors[k]]}">${T.pct[k]}</em></span>`).join('')}</span></button>`).join('')}</div>`, { tag: 'tables', wide: true });
}

function results(pub, { fresh }) {
  stopAll();
  document.body.classList.remove('sh-my-turn');
  const list = K.ranked();
  const tb = pub.result.tables;
  const w = tb[0]?.res?.win;
  const head = pub.cup ? champText(K, pub.cup) : pub.result.all ? t('overT', { name: K.rawName(list[0]) }) : tb.length > 1 ? t('overMany', { n: tb.length }) : tb[0]?.crews[w]?.length > 1 ? t('overC', { c: t('c' + tb[0].colors[w]) }) : t('overT', { name: K.rawName(list[0]) });
  const aw = Object.entries(pub.result.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  setHtml($('#results'), `<div class="res-side">${K.podium(list)}<div class="sh-hero"><h2>${esc(head)}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(list)}</div>${pub.cup ? `${fansHtml(K, pub.result.fans)}<button class="lc-btn ghost wide" data-action="tree">${esc(t('cu_tree'))}</button>` : ''}<p class="dn">${esc(t(pub.cup ? 'cu_note' : 'scoreNote'))}</p></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('p_' + pub.settings.preset);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.P(K.me())?.score === 100) fireworks(4);
}

document.addEventListener('keydown', (e) => {
  if (K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (K.app.pub.all) { const q = $('.re-die:not(:disabled)') || (/^[1-4]$/.test(e.key) ? $$('.ops button')[e.key - 1] : null); if (q && (/^[1-4 ]$/.test(e.key) || e.key === 'Enter') && !document.activeElement?.closest('button:not(.re-board)')) { e.preventDefault(); q.click(); } return; }
  const T = table();
  if (T?.pid !== K.me()) return;
  let b = null;
  if ((e.key === ' ' || e.key === 'Enter') && !document.activeElement?.closest('button')) b = $('.re-die:not(:disabled)') || ($$('.ops button').length === 1 ? $('.ops button') : null);
  if (/^[1-4]$/.test(e.key)) b = $(`.ops [data-j="${e.key - 1}"]`);
  if (b) { e.preventDefault(); b.click(); }
});
K.boot();
