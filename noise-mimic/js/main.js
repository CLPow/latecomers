import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, fireworks } from '../../shared/juice.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import * as R from './rules.js';
import * as A from './rec.js';
import { encode, alike, peaks } from './codec.js';
import { sfx } from './fx.js';

const ui = { key: '', state: 'idle', mine: null, note: '', live: '', heard: false, view: 0, step: 0, done: false };
const clock = clockwork();
const bars = new Map();
let K;
const name = (id) => { const x = R.SOUNDS.find((y) => y.id === id); return x ? x[getLang() === 'zh' ? 'zh' : 'en'] : ''; };
const FLAT = Array(40).fill(0.12);
const wavHtml = (p, cls = '') => `<span class="nm-w ${cls}">${(p || FLAT).map((v) => `<i style="--h:${v.toFixed(2)}"></i>`).join('')}</span>`;
const LIP = '<svg class="nm-lip" viewBox="0 0 64 44" aria-hidden="true"><path d="M3 20C12 6 22 3 32 9 42 3 52 6 61 20 52 38 42 42 32 42S12 38 3 20z" fill="#e2496b"/><path d="M12 20c8-5 32-5 40 0-6 12-12 16-20 16S18 32 12 20z" fill="#2a0713"/><path d="M17 19h30l-3 6H20z" fill="#fff"/></svg>';

const game = {
  id: 'noise-mimic', prefix: 'nm', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[wavHtml(FLAT.map((_, i) => 0.2 + 0.8 * Math.abs(Math.sin(i / 3))), 'sm'), t('h1'), t('h1b')], [LIP, t('h2'), t('h2b')], ['<span class="nm-hq">?</span>', t('h3'), t('h3b')], [`<span class="nm-hb">${ic('crown')}${ic('skull')}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_rounds'), '', 'rounds', R.ROUNDS, st.rounds, (n) => t('rounds_n', { n }), host) + opt(t('set_sound'), t('set_soundd'), 'sound', ['all', 'one'], st.sound, (v) => t('snd_' + v), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4, [t('big')]),
  waitingFor: (pub) => (pub.stage === 'reveal' ? null : pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me())),
  hideTimer: (pub) => pub.stage === 'reveal' || A.busy(),
  tick: () => { if (!A.busy() && K.app.pub.stage === 'record') sfx.tick(); },
  reset: () => { clock.clear(); A.stageAudio(false); Object.assign(ui, { key: '', state: 'idle', mine: null, note: '', live: '', heard: false, view: 0, step: 0, done: false }); },
  passOpen: (pub) => pub.stage === 'record',
  passGap: 900,
  passSolo: (pub, m) => m.a !== 'ready',
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'won' ? (e.who ? t('lg_won', { x: name(e.sound), name: K.nm(e.who) }) : t('lg_none', { x: name(e.sound) })) : e.k === 'over' ? t('lg_over') : ''),
  onBlob: () => { if (K?.app.pub?.tables) load(K.app.pub); },
  render, events, results,
  actions: {
    hear: () => hear(), rec: () => rec(), stop: () => A.stopNow(), again: () => { ui.mine = null; ui.state = 'idle'; ui.note = ''; redraw(); rec(); },
    mine: () => { if (ui.mine) { A.quiet(); A.sound(ui.mine.f); lit('.nm-mine', ui.mine.ms); } },
    send: () => send(),
    sit: () => { A.cancel(); K.act('sit'); sfx.tap(); },
    vote: (b) => vote(b.dataset.id, b),
    replay: (b) => replay(b.dataset.id),
    next: () => { K.act('ready'); sfx.tap(); },
    view: (b) => { ui.view = Number(b.dataset.t); redraw(); schedule(K.app.pub); },
  },
};
K = createGame(game);
const redraw = () => { if (K.app.pub?.phase === 'play') paint(K.app.pub, K.app.priv); };
const spec = () => K.app.screen || !!K.P(K.me())?.spectator;
const isSpeaker = (pub) => pub.settings.sound === 'all' || (pub.screens ? !!K.app.screen : K.isHost());
const myTable = (pub) => pub.tables.find((g) => g.ids.includes(K.me())) || pub.tables[ui.view % pub.tables.length];
function lit(sel, ms) { const el = $(sel); if (!el) return; el.classList.remove('lit'); void el.offsetWidth; el.style.setProperty('--ms', `${ms}ms`); el.classList.add('lit'); clearTimeout(el._lit); el._lit = setTimeout(() => el.classList.remove('lit'), ms); }

async function hear() {
  if (A.busy()) return;
  const id = K.app.pub.sound;
  const r = await A.ref(id);
  if (!r || A.busy() || K.app.pub?.sound !== id || K.app.pub.stage !== 'record') return;
  bars.set(id, r.p);
  redraw();
  A.quiet();
  A.sound(r.f);
  lit('.nm-ref', r.ms);
}
async function rec() {
  if (A.busy() || ui.state === 'open' || ui.state === 'rec') return;
  const key = ui.key;
  A.quiet();
  Object.assign(ui, { state: 'open', mine: null, note: '' });
  redraw();
  const live = [];
  try {
    const f = await A.record({
      onStart: () => { if (ui.key !== key) return; ui.state = 'rec'; buzz(40); redraw(); },
      onLevel: (v, q) => { const el = $('.nm-rec'); if (!el || ui.state !== 'rec') return; el.style.setProperty('--q', q); el.style.setProperty('--v', Math.min(1, v * 6)); const k = Math.min(39, Math.floor(q * 40)); live[k] = Math.max(live[k] || 0.08, Math.min(1, v * 5)); const i = $(`.nm-mine .nm-w i:nth-child(${k + 1})`); if (i) i.style.setProperty('--h', live[k].toFixed(2)); },
    });
    if (ui.key !== key) return;
    buzz([20, 40]);
    if (!f) { ui.state = 'idle'; ui.note = t('silent'); redraw(); return; }
    const r = await A.ref(K.app.pub.sound);
    ui.mine = { f, p: peaks(f), ms: (f.length / 16000) * 1000, sim: r ? alike(r.f, f) : 0 };
    ui.state = 'mine';
    redraw();
    setTimeout(() => { if (ui.state === 'mine' && ui.key === key) { A.sound(f); lit('.nm-mine', ui.mine.ms); } }, 200);
  } catch {
    if (ui.key !== key) return;
    ui.state = 'idle';
    ui.note = t('nomic');
    redraw();
  }
}
function send() {
  if (!ui.mine) return;
  A.quiet();
  if (K.act('take', { d: encode(ui.mine.f), sim: ui.mine.sim })) return;
  if (!K.app.pub.pass) A.release();
  ui.state = 'sent';
  sfx.sent();
  buzz(20);
  const el = $('.nm-mine');
  if (el) { wave(el, { size: 150 }); burst(el, { n: 18, speed: 7 }); }
  if (K.app.pub.pass) Object.assign(ui, { state: 'idle', mine: null, note: '' });
}

function vote(id, el) {
  const v = K.app.priv.vote || {};
  const k = v.b === id ? 'b' : v.w === id ? 'w' : !v.b ? 'b' : 'w';
  if (K.act('vote', { id, k })) return;
  if (k === 'b') sfx.best(); else sfx.worst();
  buzz(15);
  move(el, 'pop');
}
async function replay(id) {
  const pub = K.app.pub;
  if (!pub.tables) return;
  const x = myTable(pub).takes.find((y) => y.id === id);
  const v = x && await A.take(x, pub.sound, K.app.blobs);
  if (!v) return;
  A.quiet();
  A.sound(v.f);
  lit(`.nm-t[data-id="${id}"]`, v.ms);
}
async function load(pub) {
  for (const x of pub.tables ? myTable(pub).takes : []) if (!bars.has(x.id)) { const v = await A.take(x, pub.sound, K.app.blobs); if (v) { bars.set(x.id, v.p); const el = $(`.nm-t[data-id="${x.id}"] .nm-w`); if (el) el.outerHTML = wavHtml(v.p); } }
  if (bars.size > 200) bars.clear();
}
function schedule(pub) {
  clock.clear();
  A.quiet();
  load(pub);
  const g = myTable(pub);
  const late = pub.late + (performance.now() - K.app.recvAt);
  const cur = () => K.app.pub?.turnId === pub.turnId && K.app.pub.stage === pub.stage;
  let at = R.LEAD;
  g.takes.forEach((x) => {
    const go = at - late;
    at += x.ms + R.GAP;
    if (go < -250) return;
    clock.later(Math.max(0, go), async () => {
      if (!cur() || document.hidden) return;
      const v = await A.take(x, pub.sound, K.app.blobs);
      if (!cur()) return;
      if (v && isSpeaker(pub)) A.sound(v.f);
      lit(`.nm-t[data-id="${x.id}"]`, x.ms);
    });
  });
  ui.done = at - late <= 0;
  if (!ui.done) clock.later(at - late, () => { if (cur()) { ui.done = true; redraw(); } });
}

function build() {
  if ($('.nmx')) return;
  $('#game').innerHTML = '<div class="nmx"><div class="nm-top"></div><div class="nm-main"></div><div class="nm-foot q-panel"></div><div class="nm-crew crew"></div></div>';
}
const waitLine = (pub, a) => { const w = pub.wait.filter((id) => id !== K.me()); return !w.length ? t('wait0') : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t(a, { n: w.length }); };
const say = (x) => `<p class="q-say">${esc(x)}</p>`;

function recordHtml(pub, priv) {
  const r = `<button class="nm-ref" data-action="hear" ${K.app.screen ? 'disabled' : ''}>${wavHtml(bars.get(pub.sound))}<span>${ic('sound')}${esc(t('hear'))}</span></button>`;
  if (spec()) return `${r}${say(K.app.screen ? waitLine(pub, 'waitN') : t('watchOnly'))}`;
  if (priv.sent) return `${r}<div class="nm-mine ok">${wavHtml(ui.mine?.p)}<span>${ic('check')}${esc(t('sent'))}</span></div>`;
  if (priv.sat) return `${r}<div class="nm-sat">${ic('eye')}<b>${esc(t('sitting'))}</b></div>`;
  if (ui.state === 'mine') return `${r}<div class="nm-mine">${wavHtml(ui.mine.p)}<span>${esc(t('like', { n: ui.mine.sim }))}</span></div>`;
  const on = ui.state === 'rec';
  return `${r}<div class="nm-mine ${on ? 'on' : 'no'}">${wavHtml(null)}</div><button class="nm-rec ${ui.state}" data-action="${on ? 'stop' : 'rec'}" ${ui.state === 'open' ? 'disabled' : ''}><i></i>${ic('mic')}<b>${esc(t(on ? 'recNow' : ui.state === 'open' ? 'opening' : 'tapRec'))}</b></button>`;
}
function recordFoot(pub, priv) {
  if (spec()) return '';
  if (priv.sent) return say(waitLine(pub, 'waitN'));
  if (priv.sat) return `${say(waitLine(pub, 'waitN'))}<button class="lc-btn ghost" data-action="sit">${esc(t('unsit'))}</button>`;
  if (ui.state === 'mine') return `<div class="nm-btns"><button class="lc-btn" data-action="mine">${ic('play')}${esc(t('mine'))}</button><button class="lc-btn" data-action="again">${ic('rotate')}${esc(t('again'))}</button><button class="lc-btn big primary" data-action="send">${esc(t('send'))}</button></div>`;
  return `${ui.note ? `<p class="q-say warn">${esc(ui.note)}</p>` : ''}${ui.state === 'idle' ? `<button class="lc-btn ghost" data-action="sit">${esc(t('sit'))}</button>` : ''}`;
}
function takesHtml(pub, priv) {
  const g = myTable(pub);
  const v = priv.vote || {};
  return `<div class="nm-ts n${g.takes.length}">${g.takes.map((x, i) => {
    const own = priv.own === x.id;
    const k = v.b === x.id ? 'b' : v.w === x.id ? 'w' : '';
    return `<div class="nm-t ${own ? 'own' : ''} ${k}" data-id="${x.id}"><button class="pk" data-action="vote" data-id="${x.id}" ${own || spec() ? 'disabled' : ''}><b>${esc(own ? t('own') : t('take', { n: i + 1 }))}</b>${wavHtml(bars.get(x.id))}${k ? `<em>${ic(k === 'b' ? 'crown' : 'skull')}${esc(t(k === 'b' ? 'best' : 'worst'))}</em>` : ''}</button>${K.app.screen ? '' : `<button class="rp" data-action="replay" data-id="${x.id}" aria-label="${esc(t('hear'))}">${ic('play')}</button>`}</div>`;
  }).join('')}</div>`;
}
function revealHtml(pub) {
  const o = pub.out;
  if (!o.takes.length) return say(t('nobody'));
  const ref = `<div class="nm-ref big">${wavHtml(bars.get(pub.sound))}<span>${esc(name(pub.sound))}</span></div>`;
  return `${ref}<div class="nm-ts rv n${o.takes.length}">${o.takes.map((x) => `<div class="nm-t ${x.id === o.win ? 'b' : x.id === o.low ? 'w' : ''}" data-id="${x.id}">${K.P(x.by) ? K.av(K.P(x.by), 'sm') : ''}<span class="nn"><b>${esc(K.nm(x.by))}</b><small>${esc(t('simS', { n: x.sim }))}</small></span><span class="vt">${x.b ? `<i class="vb">${ic('crown')}${x.b}</i>` : ''}${x.w ? `<i class="vw">${ic('skull')}${x.w}</i>` : ''}</span></div>`).join('')}</div>`;
}

function paint(pub, priv) {
  const st = pub.stage;
  $('#phaseTitle').textContent = t(st === 'record' ? 't_rec' : st === 'vote' ? 't_vote' : st === 'final' ? 't_final' : 't_rev');
  $('#phaseSub').textContent = t('no', { n: pub.no, m: pub.total });
  $('.nmx').className = `nmx s-${st} r-${ui.state}`;
  setHtml($('.nm-top'), `<h2>${esc(name(pub.sound))}</h2>`);
  if (st === 'record') { setHtml($('.nm-main'), recordHtml(pub, priv)); setHtml($('.nm-foot'), recordFoot(pub, priv)); } else if (st === 'reveal') {
    setHtml($('.nm-main'), revealHtml(pub));
    const o = pub.out;
    const w = o.takes.find((x) => x.id === o.win);
    const g = o.gain[K.me()] || 0;
    const ready = pub.ready.includes(K.me());
    setHtml($('.nm-foot'), `${w ? `<div class="nm-ver"><b>${esc(t(w.b ? 'winR' : 'noV', { name: K.nm(w.by) }))}</b>${g ? `<span>${esc(t('plus', { n: g }))}</span>` : ''}</div>` : ''}${spec() ? '' : `<button class="lc-btn primary" data-action="next" ${ready ? 'disabled' : ''}>${esc(t(ready ? 'nextW' : pub.no === pub.total ? 'nextL' : 'next'))}</button>`}`);
  } else {
    setHtml($('.nm-main'), takesHtml(pub, priv));
    const v = priv.vote || {};
    const opts = myTable(pub).takes.filter((x) => x.id !== priv.own).length;
    const line = spec() ? (ui.done ? waitLine(pub, 'votN') : t('listen')) : !v.b ? t(ui.done ? 'pickB' : 'listen') : !v.w && opts > 1 ? t('pickW') : pub.wait.length ? `${t('pickD')} · ${waitLine(pub, 'votN')}` : t('pickD');
    setHtml($('.nm-foot'), `${say(line)}${isSpeaker(pub) || K.app.screen ? '' : `<small>${ic('sound')}${esc(t('other', { name: K.nm(pub.hostId) }))}</small>`}`);
  }
  document.body.classList.toggle('sh-my-turn', !!pub.wait?.includes(K.me()) && !priv.sent);
  const el = $('.nm-crew');
  setHtml(el, K.crew(el, { cls: (p) => (pub.done?.includes(p.id) ? 'lk' : ''), badge: (p) => (pub.done?.includes(p.id) ? `<i class="ok">${ic('check')}</i>` : pub.sat?.includes(p.id) ? `<i class="ok jb">${ic('eye')}</i>` : ''), sub: (p) => p.score }));
}

function render(pub, priv = {}) {
  if (pub.phase !== 'play') return;
  build();
  const key = `${pub.turnId}:${pub.stage}:${pub.pass ? K.me() : ''}`;
  const changed = ui.key !== key;
  if (!changed) { paint(pub, priv); return; }
  const heard = ui.live === `${pub.turnId}`;
  ui.key = key;
  clock.clear();
  A.cancel();
  Object.assign(ui, { state: 'idle', mine: null, note: '', done: false });
  A.stageAudio(false);
  duck(true);
  paint(pub, priv);
  if (document.hidden) return;
  if (pub.stage === 'record') { ui.live = `${pub.turnId}`; if (!priv.sent) clock.later(heard ? 300 : 900, hear); } else if (pub.stage === 'reveal') duet(pub); else schedule(pub);
}
const duck = (v) => A.stageAudio(v);

async function duet(pub) {
  const o = pub.out;
  const w = o.takes.find((x) => x.id === o.win);
  const r = await A.ref(pub.sound);
  if (!w || !r || K.app.pub?.turnId !== pub.turnId) return;
  bars.set(pub.sound, r.p);
  redraw();
  const v = await A.take(w, pub.sound, K.app.blobs);
  const loud = isSpeaker(pub);
  const late = pub.late + (performance.now() - K.app.recvAt);
  const cur = () => K.app.pub?.turnId === pub.turnId && !document.hidden;
  const at = (ms, fn) => { if (ms - late > -200) clock.later(Math.max(0, ms - late), () => { if (cur()) fn(); }); };
  if (!v) return;
  at(1200, () => { if (loud) A.sound(r.f); lit('.nm-ref', r.ms); });
  at(1200 + r.ms + 350, () => { if (loud) A.sound(v.f); lit(`.nm-t[data-id="${w.id}"]`, v.ms); });
  at(1200 + r.ms + v.ms + 750, () => { if (loud) { A.sound(r.f, { vol: 0.7, pan: -0.5 }); A.sound(v.f, { vol: 0.85, pan: 0.5 }); } lit('.nm-ref', r.ms); lit(`.nm-t[data-id="${w.id}"]`, v.ms); });
  at(1200 + r.ms + v.ms + 750 + Math.max(r.ms, v.ms) + 200, () => { const el = $(`.nm-t[data-id="${w.id}"]`); if (el) burst(el, { n: 26, speed: 8 }); duck(false); });
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) setMood('play');
  if (prev?.turnId !== pub.turnId || fresh) {
    if (pub.stage === 'record') { setHeat(0.2); if (!fresh) sfx.open(); move($('.nm-top'), 'pop'); }
    if (pub.stage === 'vote' || pub.stage === 'final') { setHeat(0.4); slam(t(pub.stage === 'final' ? 't_final' : 't_vote'), { color: '#b9f27c', ms: 1100 }); }
    if (pub.stage === 'reveal') {
      setHeat(0.7);
      const o = pub.out;
      const w = o.takes.find((x) => x.id === o.win);
      if (w) { sfx.show(); slam(K.nm(w.by), { sub: t('best'), color: '#ffd76a', ms: 1100 }); }
      const g = o.gain[K.me()];
      if (g) { buzz([40, 30, 40]); clock.later(900, () => sfx.gain(g)); }
    }
    return;
  }
  if (pub.done && prev.done && pub.done.length > prev.done.length) { if (!A.busy() && pub.stage === 'record') sfx.other(); pub.done.filter((id) => !prev.done.includes(id)).forEach((id) => { const s = seatOf(id, '.nm-crew'); if (s) move(s, 'pop'); }); }
}

function results(pub, { fresh }) {
  clock.clear();
  A.stageAudio(false);
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const field = { mimic: 'best', worst: 'worst', champ: 'wins', ear: 'sim' };
  const top = r.top && K.P(r.top.by) ? `<div class="lc-card nm-best">${K.av(K.P(r.top.by), 'sm')}<b>${esc(t('topT', { name: K.nm(r.top.by), x: name(r.top.sound) }))}</b></div>` : '';
  setHtml($('#results'), resultsHtml(K, rk, tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), top + awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? '')));
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen || rk[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else sfx.lose();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.cancel(); A.release(); A.quiet(); } });
addEventListener('pagehide', () => A.release());
K.boot();
