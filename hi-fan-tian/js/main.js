import { initVoice, isInCall, leaveCall, joinCall } from '../../shared/voice.js';
import { initToy, fxSettings } from '../../shared/fxmenu.js';
import { initFeedback } from '../../shared/feedback.js';
import { logo } from '../../shared/logos.js';
import '../../shared/paper.js';
import { ic } from '../../shared/icons.js';
import { joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, savedHost, clearSavedHost } from './host.js';
import { initPwa, keepAwake } from './pwa.js';
import { t, setLang, uiLang, onLang, word, pickLang } from './i18n.js';
import { $, $$, esc, patch, avatar, pop, setNight, watchStage } from './ui.js';
import * as mv from './moves.js';
import { sfx, buzz, unlockAudio, getNarrate, setNarrate } from './fx.js';
import { GAME_ORDER, GAMES } from './box.js';
import * as vUndercover from './v-undercover.js';
import * as vDraw from './v-draw.js';
import * as vBomb from './v-bomb.js';
import * as vTruth from './v-truth.js';
import * as vMeld from './v-meld.js';
import * as vWolf from './v-wolf.js';
import { startPass } from './pass.js';
import { initHurry } from '../../shared/hurry.js';
import { initLobby } from '../../shared/lobby.js';
import { qrSvg } from '../../shared/qr.js';
import { mountChat } from '../../shared/chat.js';
import { AVATARS, avSvg } from '../../shared/avatars.js';
import { isDesk, onFormFactor } from '../../shared/ff.js';
import * as narr from './narrator.js';

const VIEWS = { undercover: vUndercover, draw: vDraw, bomb: vBomb, truth: vTruth, meld: vMeld, wolf: vWolf };
const EMOJI = AVATARS;
const COLORS = ['#a3322b', '#b8782c', '#3f7a4c', '#2f7280', '#64508f', '#8f4f2c', '#9c8438', '#3f5f8f'];
const params = new URLSearchParams(location.search);
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

function store(kind, key, val) {
  try {
    const s = kind === 'l' ? localStorage : sessionStorage;
    if (val === undefined) return JSON.parse(s.getItem(key) || 'null');
    if (val === null) s.removeItem(key);
    else s.setItem(key, JSON.stringify(val));
  } catch { /* storage unavailable */ }
  return null;
}

function loadMe() {
  const saved = store('l', 'hft-me') || {};
  let key = store('s', 'hft-key');
  if (!key) { key = rid(); store('s', 'hft-key', key); }
  let tok = store('s', 'hft-tok');
  if (!tok) { tok = rid() + rid(); store('s', 'hft-tok', tok); }
  return {
    key,
    tok,
    name: saved.name || '',
    emoji: saved.emoji || EMOJI[Math.floor(Math.random() * EMOJI.length)],
    color: COLORS.includes(saved.color) ? saved.color : COLORS[Math.floor(Math.random() * COLORS.length)],
    where: saved.where || 'away',
  };
}

const app = window.__hft = { me: loadMe(), role: null, code: null, pub: null, priv: {}, seq: -1, host: null, client: null, welcomed: false, display: false, clockOff: 0, lastPhaseKey: '', lastGameKey: '', modalFor: null, lastDeadline: 0 };

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'hi-fan-tian', kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

export function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  const box = $('#toasts');
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => el.classList.add('out'), 3000);
  setTimeout(() => el.remove(), 3500);
}

function modal(html, { tag = null, lock = false, wide = false } = {}) {
  const m = $('#modal');
  const card = $('#modalCard');
  card.className = 'modal-card' + (wide ? ' wide' : '');
  card.innerHTML = html;
  m.hidden = false;
  m._lock = lock;
  m._openAt = Date.now();
  app.modalFor = tag;
  m.scrollTop = 0;
  return card;
}
function closeModal(force = true) {
  const m = $('#modal');
  if (m.hidden || (!force && m._lock)) return;
  m.hidden = true;
  app.modalFor = null;
}
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && Date.now() - ($('#modal')._openAt || 0) > 450) closeModal(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(false); });

function show(screen) {
  if (screen !== 'table') { document.body.classList.remove('my-turn'); $('#turnStrip').hidden = true; delete document.body.dataset.game; mv.reset(); mv.setMood('lobby'); }
  for (const id of ['home', 'lobby', 'table', 'pass']) {
    const el = document.getElementById(id);
    const on = id === screen;
    if (el.hidden === !on) continue;
    el.hidden = !on;
  }
  if (screen !== 'table') { keepAwake(false); setNight(false); }
}

const P = (id) => app.pub?.players.find((p) => p.id === id);
const isHost = () => app.role === 'host';
const myWhere = () => P(app.me.key)?.where || app.me.where;

function applyI18n() {
  $$('[data-i18n]').forEach((el) => { el.innerHTML = (el.dataset.ic ? ic(el.dataset.ic) : '') + esc(t(el.dataset.i18n)); });
  $$('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', el.title); });
  $$('.langbtn').forEach((b) => { b.textContent = uiLang() === 'zh' ? 'EN' : '中文'; });
  $('#nameIn').placeholder = t('namePh');
  document.title = uiLang() === 'zh' ? '嗨翻天 Hi Fan Tian' : 'Hi Fan Tian 嗨翻天';
}

function gameName(id) { return VIEWS[id] ? VIEWS[id].name() : id; }

const NAMES_ZH = ['阿明', '小美', '阿强', '靓仔', '肥仔', '小龙', '阿花', '大头', '咸鱼', '奶茶', '榴莲', '拉茶', '小猪', '阿杰', '阿伟', '小乐'];
const NAMES_EN = ['Ah Ming', 'Mei Mei', 'Jason', 'Leng Zai', 'Durian', 'Teh Tarik', 'Kopi', 'Ah Boy', 'Milo', 'Roti', 'Cendol', 'Satay'];
const randName = () => {
  const list = uiLang() === 'en' ? NAMES_EN : NAMES_ZH;
  return list[Math.floor(Math.random() * list.length)] + (10 + Math.floor(Math.random() * 90));
};
const STEP_IC = ['spark', 'people', 'dice', 'trophy'];
function renderHowto() {
  patch($('#howto'), `<h2>${t('howTo')}</h2><ol class="how-steps">${STEP_IC.map((k, i) => `<li><span class="hw-ic s${i}">${ic(k)}</span><div><b>${esc(t('ht' + (i + 1)))}</b><p>${esc(t('hs' + (i + 1)))}</p></div></li>`).join('')}</ol>`);
}

function renderHome() {
  $('#heroLogo').innerHTML = logo('hi-fan-tian', { text: true });
  patch($('#homeGames'), GAME_ORDER.map((g) => `<span class="hh-g" style="--gc:${VIEWS[g].color}">${VIEWS[g].icon}<b>${esc(gameName(g))}</b></span>`).join(''));
  if (!app.me.name) { app.me.name = randName(); saveMe(true); }
  $('#nameIn').value = app.me.name;
  patch($('#meAv'), `${avatar(app.me, 'big')}<i>${ic('pencil')}</i>`);
  patch($('#avPick'), `<div class="pick-row">${EMOJI.map((e) => `<button data-emo="${e}" class="${e === app.me.emoji ? 'on' : ''}" aria-label="${e}">${avSvg(e)}</button>`).join('')}</div><div class="pick-row colors">${COLORS.map((c) => `<button data-col="${c}" class="${c === app.me.color ? 'on' : ''}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>`);
  const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code) $('#codeIn').value = code;
  const saved = savedHost();
  $('#resumeBox').hidden = !saved;
  if (saved) $('#resumeCode').textContent = saved.code;
  renderHowto();
}

onFormFactor(() => { if (app.pub && app.pub.phase !== 'lobby') renderRail(); });

function pickMe(patchMe) {
  Object.assign(app.me, patchMe);
  document.body.style.setProperty('--mc', app.me.color);
  saveMe();
  renderHome();
  sfx('ready');
  mv.move($('#meAv'), 'pop');
  mv.cheer($('#meAv'));
}

function saveMe(keep) {
  if (!keep) app.me.name = $('#nameIn').value.trim().slice(0, 14) || app.me.name;
  store('l', 'hft-me', { name: app.me.name, emoji: app.me.emoji, color: app.me.color, where: app.me.where });
}

function needName() {
  saveMe();
  if (app.me.name) return true;
  toast(t('needName'), 'bad');
  $('#nameIn').focus();
  return false;
}

function setUrl(code, extra) {
  const u = new URL(location.href);
  u.searchParams.delete('screen');
  if (code) u.searchParams.set('room', code);
  else u.searchParams.delete('room');
  if (extra) u.searchParams.set('screen', '1');
  history.replaceState(null, '', u);
}

function resetView() {
  app.seq = -1;
  app.pub = null;
  app.priv = {};
  app.lastPhaseKey = '';
  app.lastGameKey = '';
  $('#stage')._key = null;
  closeModal();
}

function beginHost(resume) {
  const code = resume ? resume.code : randomCode();
  if (resume) app.me.key = resume.me.key;
  store('s', 'hft-key', app.me.key);
  app.role = 'host';
  app.code = code;
  resetView();
  document.body.classList.add('is-host');
  setUrl(code);
  show('lobby');
  app.host = startHost({
    code,
    me: { ...app.me },
    resume,
    onUpdate: (pub, priv) => { app.priv = priv; onPub(pub); },
    onFx,
    onInk: (seg) => viewInk({ t: 'ink', d: seg }),
    onReady: () => {},
    onError: () => { toast(t('cantReach'), 'bad'); },
    onReplaced: () => { app.host = null; toast(t('hostMoved'), 'bad'); leaveRoom(true); },
    onToast: (m, k) => toast(errText(m), k),
  });
  if (!resume) app.host.where(app.me.where);
  hit('host', { room: code });
}

function beginJoin(code, display = false) {
  app.role = 'client';
  app.code = code;
  app.display = display;
  resetView();
  app.welcomed = false;
  document.body.classList.remove('is-host');
  document.body.classList.toggle('display', display);
  setUrl(code, display);
  toast(t('joining', { code }));
  const join = () => app.client && app.client.send(display ? { t: 'join', display: true } : { t: 'join', key: app.me.key, tok: app.me.tok, name: app.me.name, emoji: app.me.emoji, color: app.me.color, where: app.me.where });
  app.client = joinHost(code, {
    onOpen: () => join(),
    onData: (m) => {
      if (!m || !app.client) return;
      if (m.t === 'welcome') {
        app.seq = -1;
        if (!app.welcomed) { toast(display ? t('displayOn') : t('joined'), 'good'); hit(display ? 'display' : 'join', { room: code }); }
        app.welcomed = true;
        if (m.spectator) toast(t('spectate'));
      } else if (m.t === 'state') {
        if (m.seq < app.seq && m.seq > 2) return;
        app.seq = m.seq;
        if (m.pub.now) app.clockOff = m.pub.now - Date.now();
        onPub(m.pub);
      } else if (m.t === 'priv') {
        const { t: _t, ...rest } = m;
        app.priv = rest;
        if (app.pub) scheduleRender();
      } else if (m.t === 'ink' || m.t === 'inkfull') viewInk(m);
      else if (m.t === 'fx') onFx(m);
      else if (m.t === 'rejoin') join();
      else if (m.t === 'kicked') { toast(t('kicked'), 'bad'); leaveRoom(true); }
      else if (m.t === 'taken') { toast(t('seatTaken'), 'bad'); leaveRoom(true); }
      else if (m.t === 'err') toast(errText(m.err), 'bad');
    },
    onClose: () => { if (app.welcomed) toast(t('hiccup')); },
    onError: (e) => {
      toast(e.type === 'peer-unavailable' ? t('notFound', { code }) : t('cantConnect'), 'bad');
      leaveRoom(true);
    },
  });
}

function leaveRoom(silent = false) {
  narr.stop();
  if (app.host) { app.host.destroy(); app.host = null; }
  if (app.client) { if (!silent) app.client.send({ t: 'leave' }); app.client.destroy(); app.client = null; }
  try { if (isInCall()) leaveCall(true); } catch { /* voice idle */ }
  app.role = null;
  app.code = null;
  app.display = false;
  document.body.classList.remove('is-host', 'display');
  setNight(false);
  resetView();
  setUrl(null);
  setTimer(0);
  renderHome();
  show('home');
}

const errText = (e) => {
  const k = 'err_' + e;
  const s = t(k);
  if (s !== k) return s;
  if (/^need-(\d+)$/.test(e)) return t('need', { n: e.split('-')[1] });
  return t('err_not-now');
};

function send(m) {
  unlockAudio();
  if (app.host) {
    const err = app.host.play(m);
    if (err) toast(errText(err), 'bad');
    return !err;
  }
  if (app.client) app.client.send({ t: 'act', m });
  return true;
}

function sendInk(d) {
  if (app.host) app.host.ink(d);
  else if (app.client) app.client.send({ t: 'ink', d });
}

function hostAct(m) {
  if (!app.host) return;
  const err = app.host.act(m);
  if (err && err !== 'not-now') toast(errText(err), 'bad');
}

function setWhere(w) {
  app.me.where = w;
  saveMe();
  if (app.host) app.host.where(w);
  else if (app.client) app.client.send({ t: 'where', where: w });
}

function setMic(on) {
  if (on && !isInCall()) setTimeout(() => { if (voiceAllowed()) joinCall().catch(() => {}); }, 600);
  if (app.host) app.host.mic(on);
  else if (app.client) app.client.send({ t: 'mic', on });
}

function onFx(m) {
  if (m.k === 'typing') { vBomb.onFx(m); return; }
  if (m.k !== 'react') return;
  const el = document.querySelector(`.seat[data-pid="${CSS.escape(m.from)}"]`);
  if (el) mv.word(el, m.e, { size: 46 });
}

function viewInk(m) {
  if (!app.pub || app.pub.game !== 'draw') return;
  vDraw.onInk(m);
}

let timerIv = 0;
function setTimer(deadline, totalMs) {
  const el = $('#timer');
  if (!deadline) {
    el.hidden = true;
    clearInterval(timerIv);
    timerIv = 0;
    app.lastDeadline = 0;
    return;
  }
  if (deadline === app.lastDeadline) return;
  app.lastDeadline = deadline;
  const bar = el.querySelector('i');
  const num = el.querySelector('b');
  const left = () => deadline - (Date.now() + app.clockOff);
  const total = Math.max(1000, totalMs || left());
  el.hidden = false;
  bar.style.transition = 'none';
  bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left() / total))})`;
  void bar.offsetWidth;
  bar.style.transition = `transform ${Math.max(0, left())}ms linear`;
  bar.style.transform = 'scaleX(0)';
  let lastS = -1;
  const upd = () => {
    const s = Math.max(0, Math.ceil(left() / 1000));
    if (s === lastS) return;
    lastS = s;
    num.textContent = s;
    el.classList.toggle('warn', s <= 5);
    if (s <= 5 && s > 0) mv.move(el, 'pop', { ms: 260 });
    if (s <= 3 && s > 0 && app.pub?.phase === 'play' && (app.pub.mode === 'online' || app.display || document.body.classList.contains('my-turn'))) sfx('tick');
    if (s === 0) { clearInterval(timerIv); timerIv = 0; }
  };
  clearInterval(timerIv);
  upd();
  timerIv = setInterval(upd, 250);
}

function ctx() {
  const pub = app.pub;
  return {
    pub,
    g: pub.g,
    priv: app.priv || {},
    me: app.display ? null : app.me.key,
    host: isHost(),
    display: app.display,
    mode: pub.mode,
    cl: pub.lang,
    P,
    name: (id) => (id === app.me.key ? t('you') : P(id)?.name || '?'),
    rawName: (id) => P(id)?.name || '?',
    where: (id) => P(id)?.where || 'away',
    W: (w) => word(w, pub.lang),
    L: (o) => pickLang(o),
    send,
    sendInk,
    toast,
    sfx,
    buzz,
    now: () => Date.now() + app.clockOff,
    timer: setTimer,
    stage: $('#stage'),
    modal,
    closeModal,
    rerender: () => render(),
    typing: (v) => { if (app.host) app.host.typing(v); else if (app.client) app.client.send({ t: 'typing', v }); },
    narrate: (line) => { if (judgeVoiceGame(app.pub)) narr.say(line, uiLang(), { voice: narrateHere(app.pub) }); },
  };
}

const judgeVoiceGame = (pub) => !!pub && pub.game === 'wolf' && !pub.penaltyRun;

function narrateHere(pub) {
  if (!judgeVoiceGame(pub)) return false;
  if (app.display) return true;
  if (pub.mode === 'online') return true;
  if (pub.mode === 'hybrid') return myWhere() === 'away' || pub.roomMic === app.me.key;
  return isHost() && !pub.displays;
}

let doneFx = false;
const localBots = (pub) => (pub ? { ...pub, players: pub.players.map((p) => { const m = p.bot && /^(?:Bot|机器人) (\d+)$/.exec(p.name); return m ? { ...p, name: t('botN', { n: m[1] }) } : p; }) } : pub);

function onPub(pub) {
  const prev = app.pub;
  app.pub = localBots(pub);
  pub = app.pub;
  checkVoiceMode();
  if (prev && prev.phase !== pub.phase && pub.phase === 'done') doneFx = true;
  scheduleRender();
}

let renderQueued = false;
function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; render(); });
}

function render() {
  const pub = app.pub;
  if (!pub) return;
  document.body.classList.toggle('mode-offline', pub.mode === 'offline');
  if (pub.phase === 'lobby') {
    app.lastGameKey = '';
    app.lastPhaseKey = '';
    setTimer(0);
    show('lobby');
    renderLobby();
    return;
  }
  show('table');
  keepAwake(pub.phase === 'play');
  if (pub.phase === 'done') {
    document.body.classList.remove('my-turn');
    $('#turnStrip').hidden = true;
    setTimer(0);
    setNight(false);
    document.body.dataset.game = pub.result?.game || '';
    renderDone();
    renderRail();
    if (doneFx) { doneFx = false; mv.finale(ctx(), pub.result); }
    return;
  }
  const V = VIEWS[pub.game];
  const c = ctx();
  document.body.dataset.game = pub.game;
  const gk = pub.game + ':' + (pub.g?.ids || []).join(',').length + ':' + pub.played + ':' + (pub.penaltyRun ? 'p' : '');
  if (gk !== app.lastGameKey) { app.lastGameKey = gk; $('#stage')._key = null; V.enter?.(c); }
  const head = V.title(c);
  patch($('#phaseTitle'), esc(head.title));
  patch($('#phaseSub'), esc(head.sub || ''));
  const pk = pub.game + ':' + (pub.g?.phase || '') + ':' + (V.phaseKey ? V.phaseKey(c) : '');
  if (pk !== app.lastPhaseKey) {
    app.lastPhaseKey = pk;
    const card = V.card?.(c);
    if (card) titleCard(card);
    const line = V.narration?.(c);
    if (line && judgeVoiceGame(pub)) narr.say(typeof line === 'string' ? { text: line } : line, uiLang(), { voice: narrateHere(pub) });
    V.onPhase?.(c);
  }
  V.render(c);
  mv.after(c);
  turnLayer(V, c);
  hurryCheck();
  renderRail();
}

let railChat = false;
function renderRail() {
  const pub = app.pub;
  let r = $('#rail');
  const on = isDesk() && pub && pub.phase !== 'lobby' && !app.display;
  document.body.classList.toggle('has-rail', !!on);
  if (!on) { if (r) r.hidden = true; return; }
  if (!r) {
    r = document.createElement('aside');
    r.id = 'rail';
    r.className = 'hft-rail';
    r.innerHTML = '<section class="rl-card rl-score"><h3 class="rl-h"></h3><div class="rl-rows"></div></section><section class="rl-card rl-chatbox"><h3 class="rl-h"></h3><div class="rl-chat"></div></section>';
    $('#table').appendChild(r);
  }
  r.hidden = false;
  if (!railChat) { railChat = true; mountChat(r.querySelector('.rl-chat')); }
  const hs = r.querySelectorAll('.rl-h');
  patch(hs[0], `${ic('trophy')}${t('nightBoard')}`);
  patch(hs[1], `${ic('chat')}${t('chat')}`);
  const list = [...pub.players].filter((p) => !p.spectator).sort((a, b) => (b.score || 0) - (a.score || 0));
  patch(r.querySelector('.rl-rows'), list.map((p, i) => `<div class="rl-row ${p.id === app.me.key ? 'me' : ''} ${!p.on && !p.bot ? 'off' : ''}" data-pid="${esc(p.id)}"><span class="rk">${i + 1}</span>${avatar(p)}<b>${esc(p.name)}</b><span class="pts">${p.score || 0}</span></div>`).join(''));
}

watchStage($('#stage'));

let hurryUi = null;
function hurryCheck() {
  if (!hurryUi) {
    const box = document.querySelector('#table .tb-right');
    if (!box) return;
    hurryUi = initHurry({ mount: box, before: $('#timer'), onHurry: () => { sfx('tap'); hostAct({ a: 'hurry' }); } });
  }
  const g = app.pub?.g;
  const ok = isHost() && !app.display && app.pub.phase === 'play' && g && g.hurryKey;
  const who = ok && g.target && g.phase === 'choose' ? P(g.target)?.name || '' : '';
  hurryUi.update(ok ? `${app.pub.game}:${app.pub.played}:${g.hurryKey}` : null, who);
}

let cardAt = 0;
const TONES = { night: ['#c8362f', 2700], dawn: ['#9fb0b4', 2500], danger: ['#c8362f', 1500] };
function titleCard({ icon, title, sub, tone }) {
  const [color, ms] = TONES[tone] || [VIEWS[app.pub.game].glow || '#e2c684', 1350];
  cardAt = Date.now() + ms - 1200;
  mv.slam(title || '', { sub, art: icon, color, ms, tone: tone || '', rays: tone !== 'night' && tone !== 'dawn' });
}

let lastTurnKey = '';
function turnLayer(V, c) {
  const tn = V.turnOf ? V.turnOf(c) : null;
  const strip = $('#turnStrip');
  const mine = !!tn && !app.display && tn.id === app.me.key;
  document.body.classList.toggle('my-turn', mine);
  if (!tn || !tn.id) {
    strip.hidden = true;
    lastTurnKey = '';
    return;
  }
  const p = P(tn.id);
  const nextMe = !app.display && tn.next === app.me.key;
  strip.hidden = false;
  strip.className = 'turn-strip' + (mine ? ' mine' : nextMe ? ' soon' : '');
  strip.style.setProperty('--tc', p?.color || '#e2c684');
  patch(strip, mine
    ? `<b>${esc(t('turnYou'))}</b><span>${esc(tn.what || '')}</span>`
    : `<span class="tw">${avatar(p)}<b>${esc(t('turnOf', { name: p?.name || '?' }))}</b></span>${tn.next ? `<span class="tn">${nextMe ? esc(t('turnNextYou')) : esc(t('turnNext', { name: P(tn.next)?.name || '?' }))}</span>` : ''}`);
  const key = `${app.pub.game}:${tn.key}:${tn.id}`;
  if (key === lastTurnKey) return;
  lastTurnKey = key;
  if (mine) setTimeout(() => { if (lastTurnKey === key) splash(tn); }, Math.max(0, cardAt + 1300 - Date.now()));
  else if (nextMe) { buzz(70); sfx('ready'); }
}

function splash(tn) {
  const me = P(app.me.key);
  const phys = app.pub.mode === 'offline' || (app.pub.mode === 'hybrid' && myWhere() === 'here');
  buzz(phys ? [140, 70, 140, 70, 260] : [90, 50, 90]);
  sfx('turn');
  mv.slam(t('turnYou'), { sub: phys ? t('turnShow') : tn.what || '', art: `<span class="slam-av" style="--c:${esc(me?.color || '#8f2a24')}">${avSvg(me?.emoji)}</span>`, color: VIEWS[app.pub.game].glow || '#e2c684', ms: phys ? 1300 : 850 });
}

const MODE_IC = { online: 'globe', offline: 'house', hybrid: 'swap' };
let codeShown = true;
function presetOf(V, set, n, mode) {
  const list = V.presets ? V.presets(n, mode) : [];
  const hit = list.find((pr) => Object.entries(pr.patch).every(([k, v]) => JSON.stringify(set[k]) === JSON.stringify(v)));
  return { list, cur: hit ? hit.id : 'custom' };
}

function renderLobby() {
  const pub = app.pub;
  $('#topCode').innerHTML = `<span class="${codeShown ? '' : 'blur'}">${esc(app.code || '')}</span>${ic('eye')}`;
  const seated = pub.players.filter((p) => !p.spectator);
  const n = seated.length;
  $('#lobbyCount').textContent = `${n}/40`;
  const G = GAMES[pub.pickedGame];
  const want = Math.max(G.min, Math.min(40, Math.max(6, n + 2)));
  const empties = Math.max(0, want - pub.players.length);
  patch($('#lobbyPlayers'), pub.players.map((p) => `<div class="sg sh-seat ${p.id === app.me.key ? 'me' : ''} ${!p.on && !p.bot ? 'off' : ''}" data-pid="${esc(p.id)}">${avatar(p)}<span class="nm">${esc(p.name)}</span><span class="tags">${p.id === pub.hostId ? ic('crown', 'fill') : ''}${p.bot ? ic('robot') : ''}${pub.mode === 'hybrid' ? ic(p.where === 'here' ? 'house' : 'globe') : ''}${pub.roomMic === p.id ? ic('mic') : ''}</span>${isHost() && p.id !== app.me.key ? `<button class="x" data-kick="${esc(p.id)}" aria-label="kick">${ic('x')}</button>` : ''}</div>`).join('') + Array.from({ length: empties }, () => `<div class="sg sh-seat empty"><span class="av ghost">${ic('plus')}</span><span class="nm">${t('emptySeat')}</span></div>`).join(''));
  patch($('#sceneBar'), `<button class="chip-btn ${isHost() ? '' : 'ro'}" data-action="scene">${ic(MODE_IC[pub.mode])}${t('m_' + pub.mode)}</button><button class="chip-btn ${isHost() ? '' : 'ro'}" data-action="wordlang">${ic('book')}${t('cl_' + pub.lang)}</button><button class="chip-btn ${pub.penalty ? 'on' : ''} ${isHost() ? '' : 'ro'}" data-action="penalty">${ic('warn')}${pub.penalty ? t('penOn') : t('penOff')}</button>${pub.displays ? `<span class="chip-note">${ic('expand')} ${t('displays', { n: pub.displays })}</span>` : ''}`);
  const wp = $('#wherePanel');
  wp.hidden = pub.mode !== 'hybrid' || app.display;
  if (!wp.hidden) {
    const mine = myWhere();
    const micName = pub.roomMic ? P(pub.roomMic)?.name : null;
    patch(wp, `<span>${t('whereTitle')}</span><div class="seg cool mini">${['here', 'away'].map((w) => `<button data-where="${w}" class="${mine === w ? 'on' : ''}">${ic(w === 'here' ? 'house' : 'globe')}${t(w)}</button>`).join('')}</div>${mine === 'here' ? `<button class="btn small ${pub.roomMic === app.me.key ? 'good' : 'ghost'}" data-mic="${pub.roomMic === app.me.key ? 0 : 1}">${pub.roomMic === app.me.key ? ic('mic') + t('roomMicOn') : ic('mic') + t('roomMic')}</button>` : ''}<small>${micName ? t('micIs', { name: esc(micName) }) : t('noMic')}</small>`);
  }
  patch($('#pickPanel'), GAME_ORDER.map((g) => {
    const Gx = GAMES[g];
    const V = VIEWS[g];
    return `<button class="gcard ${pub.pickedGame === g ? 'on' : ''} ${n < Gx.min ? 'dis' : ''} ${isHost() ? '' : 'ro'}" data-pick="${g}" style="--gc:${V.color}"><span class="gi">${V.icon}</span><b>${esc(V.name())}</b><small>${t('playersRange', { min: Gx.min, max: Gx.max })}</small></button>`;
  }).join(''));
  const V = VIEWS[pub.pickedGame];
  const set = pub.gset[pub.pickedGame];
  const { list, cur } = presetOf(V, set, n, pub.mode);
  const extras = V.extras ? V.extras(set, n, pub.mode) : [];
  patch($('#setPanel'), `<div class="set-head" style="--gc:${V.color}"><div class="pp-ico">${V.icon}</div><div class="grow"><h2>${esc(V.name())}</h2><p>${esc(V.blurb())}</p></div><button class="btn small ghost" data-rules="${pub.pickedGame}">${ic('question')}${t('howTo')}</button></div>
    <div class="presets">${list.map((pr) => `<button class="pre ${cur === pr.id ? 'on' : ''} ${isHost() ? '' : 'ro'}" data-preset="${pr.id}"><span class="pi">${pr.icon}</span><b>${esc(pr.name)}</b><small>${esc(pr.desc)}</small></button>`).join('')}<button class="pre more ${cur === 'custom' ? 'on' : ''}" data-action="custom"><span class="pi">${ic('gear')}</span><b>${t('customize')}</b><small>${cur === 'custom' ? t('customOn') : t('customSub')}</small></button></div>
    ${extras.length ? `<div class="extras">${extras.map((x) => `<button class="chip-btn ${x.val ? 'on' : ''} ${isHost() ? '' : 'ro'}" data-extra="${x.k}">${x.label}</button>`).join('')}</div>` : ''}
    ${V.lineup ? `<div class="pp-lineup">${V.lineup(set, n, pub.mode)}</div>` : ''}`);
  const sb = $('#startBtn');
  const short = Math.max(0, G.min - n);
  patch(sb, `${ic('play', 'fill')}<span>${esc(t('start'))} <em>${esc(V.name())}</em></span>`);
  sb.disabled = short > 0;
  $('#startWhy').textContent = short > 0 ? t('needMore', { n: short }) : t('readyGo', { n });
  refreshCustom();
  lobbyUi().update();
  if (app.display) patch($('#setPanel'), `<div class="tv-join"><div class="lbl">${t('roomCode')}</div><div class="room-code">${esc(app.code)}</div><div id="qr" class="qr big"></div><p>${t('tvJoin')}</p></div>`), drawQr();
}

let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'hi-fan-tian',
      name: () => (uiLang() === 'zh' ? '嗨翻天' : 'Hi Fan Tian'),
      tagline: () => t('tagline'),
      logoHtml: () => logo('hi-fan-tian'),
      code: () => app.code || '',
      link: () => `${location.origin}${location.pathname}?room=${app.code}`,
      shown: () => codeShown,
      toggleShown: () => { codeShown = !codeShown; if (app.pub) renderLobby(); },
      count: () => (app.pub?.players || []).filter((p) => !p.spectator).length,
      min: () => GAMES[app.pub?.pickedGame]?.min || 2,
      host: () => isHost(),
      me: () => app.me.key,
      players: () => app.pub?.players || [],
      invite: () => openInvite(),
      preview: () => {
        const g = app.pub?.pickedGame;
        const V = g && VIEWS[g];
        if (!V) return '';
        return `<div class="hft-pv" style="--gc:${V.color}"><span class="gi">${V.icon}</span><div class="grow"><small>${esc(t('nowPlaying'))}</small><b>${esc(V.name())}</b><p>${esc(V.blurb())}</p></div><button class="btn small ghost" data-rules="${g}">${ic('question')}${esc(t('howTo'))}</button></div>`;
      },
    });
  }
  return lobbyRef;
}

function openInvite() {
  const url = `${location.origin}${location.pathname}?room=${app.code}`;
  const msg = `${t('inviteMsg')} ${url}`;
  const card = modal(`<h2>${ic('share')}${t('invite')}</h2><div class="inv-code">${esc(app.code)}</div><div id="invQr" class="qr big"></div><div class="actions"><a class="btn good" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="btn hot" data-m="copylink">${ic('copy')}${t('copyLink')}</button>${navigator.share ? `<button class="btn ghost" data-m="share">${ic('share')}${t('share')}</button>` : ''}</div><div class="actions"><button class="btn ghost" data-m="close">${t('close')}</button></div>`);
  try { card.querySelector('#invQr').innerHTML = qrSvg(url); } catch { /* qr failed */ }
}

function openScene() {
  if (!isHost()) return;
  const pub = app.pub;
  modal(`<h2>${t('mode')}</h2><div class="scene-opts">${['online', 'offline', 'hybrid'].map((m) => `<button class="scene ${pub.mode === m ? 'on' : ''}" data-mode="${m}"><b>${ic(MODE_IC[m])}${t('m_' + m)}</b><small>${t('md_' + m)}</small></button>`).join('')}</div><div class="actions"><button class="btn hot" data-m="close">${t('close')}</button></div>`);
}

function openWordLang() {
  if (!isHost()) return;
  const pub = app.pub;
  modal(`<h2>${ic('book')}${t('contentLang')}</h2><div class="scene-opts">${['auto', 'zh', 'en', 'both'].map((v) => `<button class="scene ${pub.lang === v ? 'on' : ''}" data-wl="${v}"><b>${t('cl_' + v)}</b><small>${t('cld_' + v)}</small></button>`).join('')}</div><div class="actions"><button class="btn hot" data-m="close">${t('close')}</button></div>`);
}

function openCustom() {
  const pub = app.pub;
  const V = VIEWS[pub.pickedGame];
  const set = pub.gset[pub.pickedGame];
  const n = pub.players.filter((p) => !p.spectator).length;
  const rows = V.settingsUI(set, n, pub.mode);
  const card = modal(`<h2>${ic('gear')}${esc(V.name())} · ${t('customize')}</h2><div class="sets setPanel-ctl" id="customSets">${rows.map(setRow).join('')}</div><div class="actions"><button class="btn hot" data-m="close">${t('done')}</button></div>`, { tag: 'custom', wide: true });
  card.classList.add('custom-sheet');
}

function refreshCustom() {
  if (app.modalFor !== 'custom') return;
  const pub = app.pub;
  const V = VIEWS[pub.pickedGame];
  const n = pub.players.filter((p) => !p.spectator).length;
  const box = document.getElementById('customSets');
  if (box) patch(box, V.settingsUI(pub.gset[pub.pickedGame], n, pub.mode).map(setRow).join(''));
}

function setRow(r) {
  let ctl = '';
  if (r.type === 'step') ctl = `<div class="step"><button data-set="${r.k}" data-d="-1" aria-label="-">${ic('minus')}</button><b>${esc(r.fmt ? r.fmt(r.val) : r.val)}</b><button data-set="${r.k}" data-d="1" aria-label="+">${ic('plus')}</button></div>`;
  else if (r.type === 'tog') ctl = `<button class="tog ${r.val ? 'on' : ''}" data-set="${r.k}" data-tog="1" aria-pressed="${!!r.val}"></button>`;
  else if (r.type === 'seg') ctl = `<div class="seg">${r.opts.map(([v, l]) => `<button data-set="${r.k}" data-v="${esc(v)}" class="${String(r.val) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  else if (r.type === 'pair') ctl = `<div class="pairrow"><input data-pair="${r.k}" data-side="civ" maxlength="12" placeholder="${esc(t('uc_civPh'))}" value="${esc(r.val?.civ || '')}"><input data-pair="${r.k}" data-side="uw" maxlength="12" placeholder="${esc(t('uc_ucPh'))}" value="${esc(r.val?.uw || '')}"></div>`;
  else if (r.type === 'chips') ctl = `<div class="chips">${r.opts.map(([v, l]) => `<button class="chip ${r.val.includes(v) ? 'on' : ''}" data-set="${r.k}" data-chip="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
  if (r.type === 'chips' || r.type === 'seg' || r.type === 'pair') return `<div class="setblock"><div class="setrow"><span>${r.icon || ''}${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span></div>${ctl}</div>`;
  return `<div class="setrow"><span>${r.icon || ''}${esc(r.label)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span>${ctl}</div>`;
}

function changeSetting(el) {
  if (!isHost()) return;
  const pub = app.pub;
  const k = el.dataset.set;
  if (k === '_lang') { hostAct({ a: 'settings', patch: { lang: el.dataset.v } }); return; }
  if (k === '_pen') { hostAct({ a: 'settings', patch: { penalty: !pub.penalty } }); return; }
  const gid = pub.pickedGame;
  const V = VIEWS[gid];
  const set = pub.gset[gid];
  const row = V.settingsUI(set, pub.players.filter((p) => !p.spectator).length, pub.mode).find((r) => r.k === k);
  if (!row) return;
  let v;
  if (row.type === 'step') {
    const list = row.list;
    if (list) {
      const i = Math.max(0, list.indexOf(set[k]));
      v = list[Math.max(0, Math.min(list.length - 1, i + Number(el.dataset.d)))];
    } else v = Math.max(row.min, Math.min(row.max, (set[k] || 0) + Number(el.dataset.d) * (row.step || 1)));
  } else if (row.type === 'tog') v = !set[k];
  else if (row.type === 'seg') v = row.num ? Number(el.dataset.v) : el.dataset.v;
  else if (row.type === 'chips') {
    const c = el.dataset.chip;
    v = set[k].includes(c) ? set[k].filter((x) => x !== c) : [...set[k], c];
    if (!v.length) return;
  }
  sfx('tap');
  hostAct({ a: 'settings', patch: { game: gid, set: { [k]: v } } });
}

function renderDone() {
  const pub = app.pub;
  const r = pub.result;
  const V = VIEWS[r.game];
  const c = ctx();
  patch($('#phaseTitle'), esc(r.penalty ? t('doPenalty') : `${V.name()} · ${t('resultTitle')}`));
  patch($('#phaseSub'), esc(t('played', { n: pub.played })));
  const stage = $('#stage');
  stage._key = 'done';
  const hero = V.resultHero(c, r);
  const pts = Object.entries(r.pts || {}).sort((a, b) => b[1] - a[1]);
  const losers = (r.losers || []).filter((id) => P(id));
  const canPen = isHost() && pub.penalty && !r.penalty && losers.length;
  const tiers = [];
  for (const [id, v] of pts) {
    if (v <= 0) continue;
    const tier = tiers.find((x) => x.v === v);
    if (tier) tier.ids.push(id);
    else if (tiers.length < 3) tiers.push({ v, ids: [id] });
  }
  const podSlot = (tier, rank) => {
    if (!tier) return '';
    const shown = tier.ids.slice(0, 3);
    const more = tier.ids.length - shown.length;
    const label = tier.ids.length === 1 ? esc(c.name(tier.ids[0])) : esc(t('podTie', { n: tier.ids.length }));
    return `<div class="pd p${rank}">${rank === 1 ? `<span class="crown">${ic('crown', 'fill')}</span>` : ''}<div class="pd-avs">${shown.map((id) => avatar(P(id))).join('')}${more > 0 ? `<span class="pd-more">+${more}</span>` : ''}</div><span class="nm">${label}</span><div class="bar">${rank}</div></div>`;
  };
  const podium = !r.penalty && tiers.length ? `<div class="podium">${podSlot(tiers[1], 2)}${podSlot(tiers[0], 1)}${podSlot(tiers[2], 3)}</div>` : '';
  const html = `
    ${podium}
    <div class="result-hero">${hero}</div>
    ${V.resultDetail ? V.resultDetail(c, r) : ''}
    ${!r.penalty && pts.length ? `<div class="card"><h3>${t('pointsGained')}</h3><div class="ptlist">${pts.map(([id, v]) => `<div class="${(r.winners || []).includes(id) ? 'win' : ''}">${avatar(P(id))}<span class="nm">${esc(c.name(id))}</span><span class="pt ${v ? '' : 'z'}">+${v}</span></div>`).join('')}</div></div>` : ''}
    ${canPen ? `<div class="hint">${esc(t('penaltyFor', { names: losers.map((id) => c.rawName(id)).join(t('sep')) }))}</div>` : ''}
    <div class="actions host-only">
      ${canPen ? `<button class="btn big bad" data-done="penalty">${t('doPenalty')}</button>` : ''}
      <button class="btn big hot" data-done="again">${r.penalty && pub.prevResult ? t('again') : t('again')}</button>
      <button class="btn big ghost" data-done="lobby">${t('nextGame')}</button>
    </div>
    <div class="guest-only hint">${t('waitNext')}</div>`;
  if (patch(stage, html)) pop(stage.firstElementChild);
}

function openBoard() {
  const pub = app.pub;
  if (!pub) return;
  const list = [...pub.players].sort((a, b) => b.score - a.score);
  const any = list.some((p) => p.score);
  modal(`<h2>${ic('trophy')}${t('nightBoard')}</h2><p class="hint">${t('played', { n: pub.played })}</p>${any ? `<div class="board">${list.map((p, i) => `<div class="br"><span class="rk">${i === 0 && p.score > 0 ? ic('crown', 'fill') : i + 1}</span>${avatar(p)}<span class="nm">${esc(p.name)}${i === 0 && p.score > 0 ? ` <span class="badge-tag">MVP</span>` : ''}</span><span class="sc">${p.score}</span></div>`).join('')}</div>` : `<p class="hint">${t('noScores')}</p>`}
    ${pub.history.length ? `<div class="timeline">${pub.history.map((h) => `<span>${VIEWS[h.game].icon}${esc(VIEWS[h.game].name())}</span>`).join('')}</div>` : ''}
    <div class="actions">${isHost() && pub.phase !== 'play' && any ? `<button class="btn ghost" data-m="reset">${t('resetScores')}</button>` : ''}<button class="btn hot" data-m="close">${t('close')}</button></div>`, { tag: 'board' });
}

function openRules(gid) {
  const V = VIEWS[gid];
  modal(`<h2>${V.icon} ${t('rulesOf', { game: V.name() })}</h2><div class="rules">${V.rules()}</div><div class="actions"><button class="btn hot" data-m="close">${t('close')}</button></div>`, { wide: true });
}

function openMenu() {
  const pub = app.pub;
  modal(`<h2>${ic('menu')}${t('menu')}</h2>
    <div class="sets">
      ${fxSettings()}
      ${pub && (pub.game === 'wolf' || pub.pickedGame === 'wolf') ? `<div class="setrow"><span>${t('narrate')}</span><button class="tog ${getNarrate() ? 'on' : ''}" data-m="narr"></button></div>` : ''}
      <div class="setrow"><span>中文 / English</span><button class="btn small ghost" data-m="lang">${uiLang() === 'zh' ? 'English' : '中文'}</button></div>
    </div>
    <div class="actions">
      ${$('#stage :is(.cluelog, .loglist)') ? `<button class="btn ghost" data-m="log">${t('gameLog')}</button>` : ''}
      ${pub && pub.game ? `<button class="btn ghost" data-rules="${pub.game}">${t('howTo')}</button>` : ''}
      ${isHost() && pub && pub.phase === 'play' ? `<button class="btn bad" data-m="abort">${t('abort')}</button>` : ''}
      <button class="btn ghost" data-m="leave">${t('leaveRoom')}</button>
      <button class="btn hot" data-m="close">${t('close')}</button>
    </div>`);
}

function confirmLeave() {
  modal(`<h2>${t('confirmLeave')}</h2><div class="actions"><button class="btn ghost" data-m="close">${t('no')}</button><button class="btn bad" data-m="leaveyes">${t('yes')}</button></div>`);
}

function openDisplayJoin() {
  modal(`<h2>${ic('expand')}${t('displayJoin')}</h2><p class="hint">${t('displayCode')}</p><input id="dispCode" maxlength="5" placeholder="ABCDE" class="code-in"><div class="actions"><button class="btn ghost" data-m="close">${t('no')}</button><button class="btn hot" data-m="dispgo">${t('join')}</button></div>`);
  setTimeout(() => $('#dispCode')?.focus(), 50);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action],[data-mode],[data-where],[data-mic],[data-pick],[data-set],[data-kick],[data-done],[data-m],[data-rules],[data-q],[data-preset],[data-extra],[data-wl],[data-emo],[data-col]');
  if (!el) return;
  unlockAudio();
  if (el.dataset.preset) {
    if (!isHost()) return;
    const V = VIEWS[app.pub.pickedGame];
    const pr = (V.presets ? V.presets(app.pub.players.length, app.pub.mode) : []).find((x) => x.id === el.dataset.preset);
    if (pr) { sfx('ready'); hostAct({ a: 'settings', patch: { game: app.pub.pickedGame, set: pr.patch } }); }
    return;
  }
  if (el.dataset.extra) {
    if (!isHost()) return;
    const k = el.dataset.extra;
    const cur = app.pub.gset[app.pub.pickedGame][k];
    sfx('tap');
    hostAct({ a: 'settings', patch: { game: app.pub.pickedGame, set: { [k]: !cur } } });
    return;
  }
  if (el.dataset.emo) { pickMe({ emoji: el.dataset.emo }); return; }
  if (el.dataset.col) { pickMe({ color: el.dataset.col }); return; }
  if (el.dataset.wl) { if (isHost()) { hostAct({ a: 'settings', patch: { lang: el.dataset.wl } }); closeModal(); } return; }
  if (el.dataset.mode) { if (isHost()) { sfx('tap'); hostAct({ a: 'settings', patch: { mode: el.dataset.mode } }); closeModal(); } return; }
  if (el.dataset.where) { sfx('tap'); setWhere(el.dataset.where); return; }
  if (el.dataset.mic !== undefined) { sfx('tap'); setMic(el.dataset.mic === '1'); return; }
  if (el.dataset.pick) { if (isHost()) { sfx('card'); mv.cheer(el); hostAct({ a: 'settings', patch: { pickedGame: el.dataset.pick } }); } return; }
  if (el.dataset.set) { changeSetting(el); return; }
  if (el.dataset.kick) { hostAct({ a: 'kick', pid: el.dataset.kick }); return; }
  if (el.dataset.rules) { openRules(el.dataset.rules); return; }
  if (el.dataset.done) { hostAct({ a: el.dataset.done }); return; }
  if (el.dataset.m) {
    const m = el.dataset.m;
    if (m === 'close') closeModal();
    else if (m === 'reset') { hostAct({ a: 'reset' }); closeModal(); }
    else if (m === 'narr') { setNarrate(!getNarrate()); openMenu(); }
    else if (m === 'lang') { setLang(uiLang() === 'zh' ? 'en' : 'zh'); openMenu(); }
    else if (m === 'abort') { hostAct({ a: 'abort' }); closeModal(); }
    else if (m === 'log') modal(`<h2>${t('gameLog')}</h2><div class="fulllog">${$('#stage :is(.cluelog, .loglist)')?.parentElement.outerHTML || ''}</div><div class="actions"><button class="btn hot" data-m="close">${t('close')}</button></div>`);
    else if (m === 'leave') confirmLeave();
    else if (m === 'copylink') { const url = `${location.origin}${location.pathname}?room=${app.code}`; navigator.clipboard?.writeText(url).then(() => toast(t('copied'), 'good')).catch(() => toast(url)); }
    else if (m === 'share') { const url = `${location.origin}${location.pathname}?room=${app.code}`; navigator.share?.({ title: '嗨翻天 Hi Fan Tian', text: t('inviteMsg'), url }).catch(() => {}); }
    else if (m === 'leaveyes') { closeModal(); leaveRoom(); }
    else if (m === 'dispgo') {
      const code = ($('#dispCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (code.length === 5) { closeModal(); beginJoin(code, true); }
    }
    return;
  }
  const a = el.dataset.action;
  switch (a) {
    case 'lang': setLang(uiLang() === 'zh' ? 'en' : 'zh'); break;
    case 'avatar': $('#avPick').hidden = !$('#avPick').hidden; sfx('tap'); break;
    case 'randname': app.me.name = randName(); $('#nameIn').value = app.me.name; saveMe(true); mv.move(el, 'spin'); sfx('dice'); break;
    case 'scene': openScene(); break;
    case 'wordlang': openWordLang(); break;
    case 'penalty': if (isHost()) { sfx('tap'); hostAct({ a: 'settings', patch: { penalty: !app.pub.penalty } }); } break;
    case 'invite': openInvite(); break;
    case 'custom': openCustom(); break;
    case 'togglecode': codeShown = !codeShown; if (app.pub) renderLobby(); break;
    case 'create': if (needName()) beginHost(null); break;
    case 'join': {
      const code = $('#codeIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (code.length !== 5) { $('#codeIn').focus(); return; }
      if (needName()) beginJoin(code);
      break;
    }
    case 'resume': { const s = savedHost(); if (s && needName()) beginHost(s); break; }
    case 'forget': clearSavedHost(); renderHome(); break;
    case 'pass': saveMe(); show('pass'); startPass({ el: $('#pass'), me: app.me, exit: () => { renderHome(); show('home'); }, toast }); break;
    case 'display': openDisplayJoin(); break;
    case 'rules': openRules(app.pub?.pickedGame || 'undercover'); break;
    case 'credits': modal(`<h2>${t('credits')}</h2><div class="rules">${t('credits_body')}</div><div class="actions"><button class="btn hot" data-m="close">${t('close')}</button></div>`); break;
    case 'copy': {
      const url = `${location.origin}${location.pathname}?room=${app.code}`;
      navigator.clipboard?.writeText(url).then(() => toast(t('copied'), 'good')).catch(() => toast(url));
      break;
    }
    case 'share': {
      const url = `${location.origin}${location.pathname}?room=${app.code}`;
      if (navigator.share) navigator.share({ title: '嗨翻天 Hi Fan Tian', text: `${t('roomCode')}: ${app.code}`, url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => toast(t('copied'), 'good'));
      break;
    }
    case 'addbot': sfx('ready'); hostAct({ a: 'bot' }); break;
    case 'start': unlockAudio(); sfx('slam'); mv.cheer(el); hostAct({ a: 'start' }); break;
    case 'leave': confirmLeave(); break;
    case 'board': openBoard(); break;
    case 'menu': openMenu(); break;
    default: break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-pair]');
  if (!el || !isHost()) return;
  const box = el.closest('.pairrow');
  const civ = box.querySelector('[data-side="civ"]').value.trim();
  const uw = box.querySelector('[data-side="uw"]').value.trim();
  hostAct({ a: 'settings', patch: { game: app.pub.pickedGame, set: { [el.dataset.pair]: civ && uw ? { civ, uw } : null } } });
});

$('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('[data-action="join"]').click(); });
$('#nameIn').addEventListener('change', saveMe);

function drawQr() {
  const box = $('#qr');
  if (!box || !app.code || box.dataset.code === app.code) return;
  box.dataset.code = app.code;
  try { box.innerHTML = qrSvg(`${location.origin}${location.pathname}?room=${app.code}`); } catch { box.innerHTML = ''; }
}

function voiceAllowed() {
  const pub = app.pub;
  if (!pub || app.display || !(app.host || app.client)) return false;
  if (pub.mode === 'online') return true;
  if (pub.mode === 'hybrid') return myWhere() === 'away' || pub.roomMic === app.me.key;
  return false;
}

let wasAllowed = false;
function checkVoiceMode() {
  const ok = voiceAllowed();
  if (wasAllowed && !ok) { try { if (isInCall()) { leaveCall(true); toast(app.pub?.mode === 'hybrid' ? t('roomMicTip') : t('md_offline')); } } catch { /* idle */ } }
  wasAllowed = ok;
}

onLang(() => {
  applyI18n();
  if ($('#home').hidden === false) renderHome();
  $('#stage')._key = null;
  if (app.pub) { app.pub = localBots(app.pub); render(); }
});

document.body.style.setProperty('--mc', app.me.color);
applyI18n();
renderHome();
initPwa({ toast: (m, k) => toast(m, k) });
initFeedback({ game: 'hi-fan-tian' });
initVoice({ talkSelector: '.seat', me: () => app.me.key, enabled: voiceAllowed, players: () => app.pub?.players || [], toast: (m, k) => toast(m, k) });
initToy('hi-fan-tian');
document.documentElement.lang = uiLang() === 'zh' ? 'zh-Hans' : 'en';

const autoCode = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const ownRoom = savedHost();
if (autoCode && params.get('screen')) beginJoin(autoCode, true);
else if (autoCode && ownRoom && ownRoom.code === autoCode && ownRoom.me?.key === app.me.key) beginHost(ownRoom);
else if (autoCode && app.me.name) beginJoin(autoCode);
