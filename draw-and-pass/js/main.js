import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, word, fireworks } from '../../shared/juice.js';
import { opt, secs, buzz, clockwork, rulesList, awards, resultsHtml, seatOf } from '../../shared/quick.js';
import { makePad, paint } from '../../shared/pad.js';
import { unpack } from '../../shared/ink.js';
import * as R from './rules.js';
import { doodle } from './doodles.js';
import { sfx } from './fx.js';

const DRAFT = 'dp-draft';
const ui = { key: '', jobKey: '', pad: null, draft: '', page: '', open: null, sent: false };
const clock = clockwork();
let K;
const ownT = (id) => (id === K.me() ? t('myB') : t('ownB', { name: K.nm(id) }));
const say = (v) => R.text(v, getLang());
const FACE = { laugh: ic('laugh'), heart: ic('heart'), wow: ic('spark') };

const mini = (ink) => `<canvas class="dp-mini" data-ink="${esc(ink)}"></canvas>`;
const hows = {};
const howPic = (k) => mini(hows[k] ||= doodle(k));
const game = {
  id: 'draw-and-pass', prefix: 'dp', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => { setTimeout(inkAll, 0); return [[`<span class="dp-hb">${ic('pencil')}</span>`, t('h1'), t('h1b')], [howPic('cat'), t('h2'), t('h2b')], [`<span class="dp-hq">?</span>`, t('h3'), t('h3b')], [`<span class="dp-hb">${ic('book')}</span>`, t('h4'), t('h4b')]]; },
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_pages'), t('set_pagesd'), 'pages', R.PAGES, st.pages, (n) => t('pages_n', { n }), host) + opt(t('timer'), '', 'timer', R.TIMERS, st.timer, secs, host),
  rulesHtml: () => rulesList(4, [t('big')]),
  waitingFor: (pub) => (pub.stage === 'make' ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me() && !pub.jobs[id][2]) : pub.stage === 'shelf' ? pub.wait.filter((id) => id !== K.me()) : null),
  waitKey: (pub) => (pub.stage === 'make' ? pub.wait.map((id) => id + pub.jobs[id][1]).join() : ''),
  clock: (pub) => { const j = pub.stage === 'make' && pub.jobs[K.me()]; return j ? { left: j[2] ? Math.max(0, j[2] - pub.now) : 0, dur: j[3] } : null; },
  tick: () => { if (K.app.pub.stage === 'make') sfx.tick(); },
  reset: () => { clock.clear(); drop(); Object.assign(ui, { key: '', page: '', open: null, sent: false }); },
  passWait: (pub) => (pub.stage === 'make' ? pub.wait : []),
  describe: (e) => (e.k === 'start' ? t('lg_start') : e.k === 'over' ? t('lg_over') : ''),
  onBlob: () => { if (K?.app.pub) requestAnimationFrame(inkAll); },
  render, events, results,
  actions: {
    more: () => { K.act('more'); sfx.tap(); },
    sug: (b) => submit({ i: Number(b.dataset.i) }, b),
    send: () => send(),
    face: (b) => { if (K.act('react', { b: Number(b.dataset.b), p: Number(b.dataset.p), k: b.dataset.k })) return; sfx.like(b.dataset.k); buzz(12); move(b, 'pop'); },
    next: () => { K.act('ready'); sfx.tap(); },
    openb: (b) => { ui.open = Number(b.dataset.b); K.act('open', { b: ui.open }); sfx.open(); },
  },
};
K = createGame(game);

const store = (v) => { try { if (v) sessionStorage.setItem(DRAFT, JSON.stringify(v)); else sessionStorage.removeItem(DRAFT); } catch { /* storage full */ } };
const stored = (k) => { try { const d = JSON.parse(sessionStorage.getItem(DRAFT) || 'null'); return d?.k === k ? d.v : null; } catch { return null; } };
function drop() { ui.pad?.destroy(); ui.pad = null; ui.jobKey = ''; ui.draft = ''; const m = $('.dp-main'); if (m) m.dataset.k = ''; }
const jobKey = (pub, j) => `${pub.code}:${pub.round}:${K.me()}:${j.b}:${j.p}`;

function submit(v, el) {
  const j = K.app.priv.job;
  if (!j || ui.sent) return;
  const from = el || $('.dp-main');
  ui.sent = true;
  if (K.act('page', { b: j.b, p: j.p, ...v })) { ui.sent = false; if (from) move(from, 'hit'); return; }
  setTimeout(() => { ui.sent = false; }, 1500);
  store(null);
  sfx.send();
  buzz(20);
  if (from) wave(from, { size: 140 });
}
function send(auto) {
  const j = K.app.priv.job;
  if (!j) return;
  if (j.k === 'd') { if (ui.pad && !ui.pad.empty()) submit({ v: ui.pad.ink(j.cap) }, $('.pd-cv')); else if (!auto) submit({ v: '' }); return; }
  const i = $('.dp-in');
  const v = i?.value.trim();
  if (!v) { if (!auto) i?.focus(); return; }
  submit({ v }, i);
  i.blur();
}

function build() {
  if ($('.dp')) return;
  $('#game').innerHTML = '<div class="dp"><div class="dp-top"></div><div class="dp-main"></div><div class="dp-foot"></div><div class="dp-crew crew"></div></div>';
}
function inkAll() {
  $$('canvas[data-ink]').forEach((c) => { if (c._ink === c.dataset.ink + getLang() && c.width === c._w) return; c._ink = c.dataset.ink + getLang(); paint(c, c.dataset.ink); c._w = c.width; });
  $$('canvas[data-blob]').forEach((c) => {
    const v = K.app.blobs.get(c.dataset.blob);
    if (!v || c._ink === c.dataset.blob) return;
    c._ink = c.dataset.blob;
    paint(c, v, { ms: c.dataset.slow && !c._still ? 1500 : 0 });
  });
}
const formHtml = (ph) => `<form class="dp-form"><input class="lc-input dp-in" maxlength="${R.TEXT}" autocomplete="off" autocapitalize="off" enterkeyhint="send" placeholder="${esc(t(ph))}"><button class="lc-btn primary" type="submit">${esc(t('send'))}</button></form>`;

function makeView(pub, priv) {
  const j = priv.job;
  const m = $('.dp-main');
  const top = $('.dp-top');
  const pc = Math.round((pub.got / pub.all) * 100);
  $('#phaseTitle').textContent = t(K.app.screen ? 'gameName' : !j ? 't_wait' : j.p === 0 ? 't_start' : j.k === 'd' ? 't_draw' : 't_guess');
  $('#phaseSub').textContent = t('prog', { n: pc });
  document.body.classList.toggle('sh-my-turn', !!j);
  $('.dp').className = `dp s-make ${j ? `j-${j.k}` : 'j-no'}`;
  if (!j) {
    drop();
    const spec = K.P(K.me())?.spectator || K.app.screen;
    setHtml(top, '');
    setHtml(m, `<div class="dp-wait"><div class="dp-fan"><i></i><i></i><i></i></div><h2>${esc(t(K.app.screen ? 'scrB' : spec ? 'watch' : pc > 80 ? 'soon' : 'waitB'))}</h2><p>${esc(t('waitBb', { n: pub.wait.length }))}</p><div class="dp-bar"><i style="width:${pc}%"></i></div></div>`);
    setHtml($('.dp-foot'), '');
    return;
  }
  const key = jobKey(pub, j) + getLang() + (j.sug || '');
  const real = jobKey(pub, j);
  if (ui.jobKey !== real) { ui.pad?.destroy(); ui.pad = null; ui.draft = ''; ui.jobKey = real; ui.sent = false; }
  if (m.dataset.k === key) { arm(pub, j); return; }
  m.dataset.k = key;
  m._h = null;
  top._h = null;
  if (j.k === 'd') {
    const segs = ui.pad?.segs || unpack(stored(real) || '');
    ui.pad?.destroy();
    top.innerHTML = `<p class="dp-line ${say(j.prev.v).length > (getLang() === 'zh' ? 16 : 34) ? 'long' : ''}">${esc(say(j.prev.v))}</p>`;
    m.innerHTML = '<div class="pd"></div>';
    ui.pad = makePad($('.pd', m), { label: { colour: t('colour'), size: t('size'), pen: t('pen'), fill: t('fill'), rub: t('rub'), undo: t('undo'), bin: t('bin') }, sound: (k) => sfx[k](), onChange: (n) => { store(n ? { k: real, v: ui.pad.ink() } : null); $('.dp-send').disabled = !n; } });
    ui.pad.set(segs);
    $('.dp-foot').innerHTML = `<button class="lc-btn big primary dp-send" data-action="send" ${segs.length ? '' : 'disabled'}>${esc(t('send'))}</button>`;
  } else {
    top.innerHTML = '';
    m.innerHTML = j.p ? `<div class="dp-see"><canvas data-ink="${esc(j.prev.v)}"></canvas></div>${formHtml('ph1')}` : `<div class="dp-sug">${j.sug.map((i) => `<button data-action="sug" data-i="${i}">${esc(say({ p: i }))}</button>`).join('')}<button class="more" data-action="more">${ic('rotate')}${esc(t('more'))}</button></div><p class="q-say">${esc(t('orOwn'))}</p>${formHtml('ph0')}`;
    const i = $('.dp-in', m);
    i.value = ui.draft;
    i.addEventListener('input', () => { ui.draft = i.value; });
    $('form', m).addEventListener('submit', (e) => { e.preventDefault(); send(); });
    $('.dp-foot').innerHTML = '';
    if (document.documentElement.classList.contains('ff-desk')) i.focus({ preventScroll: true });
    requestAnimationFrame(inkAll);
  }
  arm(pub, j);
}
let armed = 0;
function arm(pub, j) {
  clearTimeout(armed);
  if (!j.until) return;
  armed = setTimeout(() => { const x = K.app.priv.job; if (x && x.b === j.b && x.p === j.p) send(true); }, Math.max(0, j.until - pub.now - 250));
}

const faces = (b, p, pg, mine, off) => `<div class="dp-faces">${R.FACES.map((k) => `<button data-action="face" data-b="${b}" data-p="${p}" data-k="${k}" class="f-${k} ${mine === k ? 'on' : ''}" aria-label="${esc(t('r_' + k))}" ${off ? 'disabled' : ''}>${FACE[k]}<b>${pg.r?.[k] || ''}</b></button>`).join('')}</div>`;
const pageBody = (pg, slow) => (pg.k === 'd' ? `<canvas class="dp-cv" ${pg.raw ? `data-ink="${esc(pg.raw)}"` : `data-blob="${esc(pg.ink)}" ${slow ? 'data-slow="1"' : ''}`}></canvas>` : `<p class="dp-txt ${say(pg.v).length > (getLang() === 'zh' ? 14 : 30) ? 'long' : ''}">${esc(say(pg.v))}</p>`);

function albumView(pub, priv) {
  const b = pub.book;
  const i = b.pages.length - 1;
  const pg = b.pages[i];
  const was = b.pages[i - 1];
  const a = K.P(pg.by);
  $('#phaseTitle').textContent = ownT(b.own);
  $('#phaseSub').textContent = t('bookNo', { n: b.no, m: b.of });
  $('.dp').className = 'dp s-album';
  drop();
  document.body.classList.remove('sh-my-turn');
  setHtml($('.dp-top'), was ? `<div class="dp-was">${was.k === 'd' ? `<canvas data-blob="${esc(was.ink)}"></canvas>` : `<p>${esc(say(was.v))}</p>`}</div>` : `<div class="dp-was no"><p>${esc(t('pageN', { n: 1 }))}</p></div>`);
  if (setHtml($('.dp-main'), `<div class="dp-pg k-${pg.k}" data-pg="${i}">${pageBody(pg, true)}<span class="dp-by">${a ? K.av(a, 'xs') : ''}${esc(t('by_' + pg.k, { name: K.nm(pg.by) }))}</span></div>`)) $$('.dp-main canvas').forEach((c) => { c._still = pub.book.late > 1500; });
  requestAnimationFrame(inkAll);
  const ready = pub.ready.includes(K.me());
  const last = i === b.total - 1;
  const spec = K.P(K.me())?.spectator;
  setHtml($('.dp-foot'), `${faces(b.id, i, pg, priv.b === b.id ? priv.mine?.[i] : '', pg.by === K.me() || spec || K.app.screen)}${spec || K.app.screen ? '' : `<button class="lc-btn dp-next" data-action="next" ${ready ? 'disabled' : ''}>${esc(t(ready ? 'nextW' : !last ? 'next' : b.no < b.of ? 'nextB' : 'toShelf'))}</button>`}<div class="dp-dots">${Array.from({ length: b.total }, (_, x) => `<i class="${x < i ? 'was' : x === i ? 'now' : ''}"></i>`).join('')}</div>`);
}
function shelfView(pub, priv) {
  $('#phaseTitle').textContent = t('t_shelf');
  $('#phaseSub').textContent = '';
  $('.dp').className = 'dp s-shelf';
  drop();
  setHtml($('.dp-top'), `<p class="q-say">${esc(t('shelfTip'))}</p>`);
  const n = pub.shelf.length;
  setHtml($('.dp-main'), `<div class="dp-shelf ${n > 12 ? 'many' : n > 8 ? 'mid' : ''}">${pub.shelf.map((b) => { const p = K.P(b.own); return `<button data-action="openb" data-b="${b.id}" ${K.app.screen ? 'disabled' : ''}>${p ? K.av(p, 'xs') : ic('book')}<span><b>${esc(p ? K.nm(b.own) : '—')}</b><small>${esc(say(b.v))}</small></span>${b.q ? `<em>${ic('heart')}${b.q}</em>` : ''}</button>`; }).join('')}</div>`);
  const ready = pub.ready.includes(K.me());
  setHtml($('.dp-foot'), K.P(K.me())?.spectator || K.app.screen ? '' : `<button class="lc-btn big primary" data-action="next" ${ready ? 'disabled' : ''}>${esc(t(ready ? 'nextW' : 'done'))}</button>`);
  if (priv.book && ui.open === priv.b) { ui.open = null; bookSheet(priv); }
}
function bookSheet(priv) {
  const b = priv.book;
  const c = K.modal(`${K.sheetHead(ownT(b.own))}<div class="dp-read">${b.pages.map((pg) => `<div class="dp-pg k-${pg.k}">${pageBody(pg)}<span class="dp-by">${K.P(pg.by) ? K.av(K.P(pg.by), 'xs') : ''}${esc(t('by_' + pg.k, { name: K.nm(pg.by) }))}</span></div>`).join('')}</div>`, { tag: 'book' });
  requestAnimationFrame(inkAll);
  return c;
}

function render(pub, priv = {}) {
  if (pub.phase !== 'play') return;
  build();
  const key = `${pub.turnId}:${pub.stage}`;
  if (ui.key !== key) { ui.key = key; clock.clear(); }
  if (pub.stage === 'make') makeView(pub, priv);
  else if (pub.stage === 'album') albumView(pub, priv);
  else shelfView(pub, priv);
  const el = $('.dp-crew');
  const job = (p) => pub.jobs?.[p.id];
  setHtml(el, K.crew(el, { cls: (p) => (pub.stage === 'make' && !job(p) ? 'lk' : ''), badge: (p) => (pub.stage !== 'make' ? '' : job(p) ? `<i class="ok jb">${ic(job(p)[0] === 'd' ? 'pencil' : 'chat')}</i>` : `<i class="ok">${ic('check')}</i>`), sub: (p) => (pub.stage === 'make' ? '' : p.score) }));
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh || prev?.stage !== pub.stage) setMood('play');
  if (pub.stage === 'make') {
    setHeat(0.2 + (pub.got / pub.all) * 0.3);
    const j = pub.jobs[K.me()];
    const was = prev?.jobs?.[K.me()];
    if (j && (!was || was[1] !== j[1])) { sfx.book(); move($('.dp-main'), 'pop'); } else if (prev?.got != null && pub.got > prev.got) sfx.other();
    return;
  }
  if (prev?.stage === 'make') { sfx.ready(); slam(t('t_album'), { sub: t('lg_album'), color: '#7fe0dc' }); }
  if (pub.stage !== 'album') return;
  setHeat(0.55);
  const pg = `${pub.book.id}:${pub.book.pages.length}`;
  const turned = prev?.book && `${prev.book.id}:${prev.book.pages.length}` !== pg;
  if (ui.page !== pg) {
    ui.page = pg;
    const now = pub.book.pages.at(-1);
    sfx.page(now.k === 'd');
    const el = $('.dp-main .dp-pg');
    if (el) move(el, 'pop', { ms: 460 });
    if (turned && prev.book.id !== pub.book.id) sfx.open();
    return;
  }
  const i = pub.book.pages.length - 1;
  const now = pub.book.pages[i].r;
  const old = prev?.book?.pages[i]?.r || {};
  let up = 0;
  for (const k of R.FACES) {
    const d = (now[k] || 0) - (old[k] || 0);
    if (d > 0) { up += d; const el = $(`.dp-faces .f-${k}`); if (el) { move(el, 'pop'); word(el, `+${d}`, { size: 26, color: k === 'heart' ? '#ff9db8' : '#ffd76a', ms: 900 }); } if (k !== K.app.priv.mine?.[i]) sfx.like(k); }
  }
  if (up && Object.values(now).reduce((a, b) => a + b, 0) === 3) { sfx.crowd(); const el = $('.dp-main .dp-pg'); if (el) burst(el, { n: 22, speed: 8 }); }
  if (up && pub.book.pages[i].by === K.me()) { buzz([20, 30, 20]); const s = seatOf(K.me(), '.dp-crew'); if (s) wave(s, { size: 60 }); }
}

function results(pub, { fresh }) {
  clock.clear();
  drop();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const none = !rk[0]?.score;
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  const b = r.best;
  const field = { artist: 'draw', writer: 'write', clown: 'laugh', loved: 'heart', crowd: 'given' };
  const card = b ? `<div class="lc-card dp-best"><small>${esc(t('bestPg'))}</small><div class="dp-pg k-${b.k}">${pageBody(b)}<span class="dp-by">${K.P(b.by) ? K.av(K.P(b.by), 'xs') : ''}${esc(t('by_' + b.k, { name: K.nm(b.by) }))} · ${esc(t('likes', { n: b.q }))}</span></div>${b.from ? `<small>${esc(t('wasT', { x: say(b.from) }))}</small>` : ''}</div>` : '';
  setHtml($('#results'), resultsHtml(K, rk, none ? t('overNone') : tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }), card + awards(K, r.awards, (k, id) => r.stats[id]?.[field[k]] ?? '')));
  requestAnimationFrame(inkAll);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden || none) return;
  sfx.win();
  if (K.app.screen || rk[0].score === K.P(K.me())?.score) fireworks(4);
}
addEventListener('resize', () => requestAnimationFrame(() => { $$('canvas[data-blob], canvas[data-ink]').forEach((c) => { c._ink = ''; c._still = true; }); inkAll(); }));
K.boot();
