import { getNick } from '../../shared/nick.js';
import { roomModes } from '../../shared/modes.js';
import { initVoice } from '../../shared/voice.js';
import { setExit, exitRows, askLeave } from '../../shared/leave.js';
import { initToy, fxSettings } from '../../shared/fxmenu.js';
import { initFeedback } from '../../shared/feedback.js';
import { logo } from '../../shared/logos.js';
import { t, getLang, toggleLang, onLang, applyI18n } from '../../shared/i18n.js';
import { note, tilt, ui } from '../../shared/paper.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, sparks, smoke, wave, stream, zap, flash, shake, move, word as jxWord, slam, clearSlam, fly, boom, win, glow, calmFx } from '../../shared/juice.js';
import { joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, savedHost, clearSavedHost } from './host.js';
import { MAX_PLAYERS, WHEEL_2024, WHEEL_2005, HOUSE_RULE_IDS } from './rules.js';
import { parse, ED, EDITIONS, LIGHT, DARK, RULE_CHOICES, OPT_CHOICES, decksFor } from './deck.js';
import { edName, edDesc, cardName, ruleText, dareText, houseRule, optName, ruleName, choiceName, RULES_HTML, callWord, wheelName, roboName, itemName } from './strings.js';
import { esc, cardHtml, backHtml, colorHex, litHex, mark, itemIcon, signArt } from './cards.js';
import { AVATARS, avId, avSvg, newAvatar } from '../../shared/avatars.js';
import { sfx, buzz, unlockAudio } from './fx.js';
import { initPwa, keepAwake } from './pwa.js';
import { initHurry } from '../../shared/hurry.js';
import { initHScroll } from '../../shared/hscroll.js';
import { openPeek, bindPeek } from '../../shared/peek.js';
import { initLobby } from '../../shared/lobby.js';
import { isDesk, onFormFactor } from '../../shared/ff.js';
import { mountChat } from '../../shared/chat.js';
import { qrSvg } from '../../shared/qr.js';

const COLORS = ['#8e1f23', '#1b4a82', '#17694c', '#8a5f16', '#5b2a6e', '#0d5f62', '#96400d', '#4a4f58'];
const RED = '#d63a2c';
const GOLD = '#e6bd74';
const IVORY = '#f4e7cb';
const JADE = '#4fae84';
const STEEL = '#a9bfc6';
const NAMES_ZH = ['阿明', '老陈', '阿强', '九叔', '龙哥', '小龙', '红姐', '大头', '老鬼', '黑桃', '白兰', '阿杰', '师爷', '十三'];
const NAMES_EN = ['Ah Ming', 'Victor', 'Jason', 'Marlowe', 'Ruby', 'Lucky', 'Sterling', 'Vesper', 'Dutch', 'Silva', 'Ace', 'Quinn'];
const TURN_LIST = [10, 15, 20, 30, 45, 60, 90, 120];
const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

const amtOf = (x) => Number(x.amt) || '?';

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
  const saved = store('l', 'ol-me') || {};
  let key = store('s', 'ol-key');
  if (!key) { key = rid(); store('s', 'ol-key', key); }
  let tok = store('s', 'ol-tok');
  if (!tok) { tok = rid() + rid(); store('s', 'ol-tok', tok); }
  return { key, tok, name: getNick() || saved.name || '', emoji: saved.emoji ? avId(saved.emoji) : newAvatar(), color: COLORS.includes(saved.color) ? saved.color : COLORS[Math.floor(Math.random() * COLORS.length)] };
}

const app = {
  me: loadMe(), role: null, code: null, pub: null, hand: [], priv: {}, seq: -1, host: null, client: null, welcomed: false,
  lastN: -1, inGame: false, shownWin: 0, recvAt: 0, modal: null, codeShown: true, seenHand: null, playFrom: null, lines: [],
  resultsFor: 0, unoArm: false, coinArm: false, sel: [], sortBy: store('l', 'ol-sort') || 'color',
};

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'one-left', kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

const toast = (msg) => note(msg);

function modal(html, { tag = null, lock = false, wide = false, cls = '' } = {}) {
  clearSlam();
  closeModal();
  const back = document.createElement('div');
  back.className = 'lc-sheet-back ol-sheet ' + cls;
  back.innerHTML = `<div class="lc-sheet ${wide ? 'wide' : ''}">${html}</div>`;
  const at = Date.now();
  back.addEventListener('click', (e) => { if (e.target === back && !lock && Date.now() - at > 450) dismiss(); });
  back.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dismiss()));
  document.body.appendChild(back);
  app.modal = { el: back, tag, lock };
  ui('rustle');
  return back.firstElementChild;
}
function closeModal() {
  if (!app.modal) return;
  app.modal.el.remove();
  app.modal = null;
  clearTimeout(closeModal.t);
  closeModal.t = setTimeout(() => { if (!app.modal && app.pub?.phase === 'play') stagePrompts(); }, 60);
}
const modalTag = () => app.modal?.tag || null;
function dismiss() {
  const tag = modalTag();
  if (tag?.startsWith('st:')) app.shut = tag.split(':')[1];
  closeModal();
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && app.modal && !app.modal.lock) dismiss(); });

function show(screen) {
  for (const id of ['home', 'lobby', 'table']) document.getElementById(id).hidden = id !== screen;
  if (screen !== 'table') { keepAwake(false); document.body.classList.remove('sh-my-turn', 'side-dark'); clearSlam(); setMood('lobby'); setHeat(0); }
}

const P = (id) => app.pub?.players.find((p) => p.id === id);
const me = () => app.me.key;
const isHost = () => app.role === 'host';
const ed = () => ED[app.pub?.ed || 'classic'];
const rules = () => {
  const r = { ...(app.pub?.settings.rules || {}) };
  if (ed().dos || ed().liars) r.multi = false;
  if (ed().launcher) r.draw = 'one';
  return r;
};
const myTurn = () => app.pub && app.pub.phase === 'play' && app.pub.stage === 'act' && app.pub.turn === me();
function rawName(p) {
  if (!p) return '?';
  const m = p.bot && /^Bot (\d+)$/.exec(p.name || '');
  return m ? t('botName', { n: m[1] }) : p.name || '?';
}
const nm = (id) => (id === me() && !modes.on ? t('you') : rawName(P(id)));
const av = (p, cls = '') => `<span class="lc-avatar ${cls}" style="--c:${esc(p?.color || '#4a4f58')}">${avSvg(p?.emoji)}</span>`;
const seatedN = () => app.pub.players.filter((x) => !x.spectator).length;
const activeColors = () => (ed().flip && app.pub.side ? DARK : LIGHT);
const liveP = (p) => p && !p.dead && !p.fin && p.n > 0;

function setHtml(el, html) {
  if (!el || el._h === html) return false;
  el._h = html;
  el.innerHTML = html;
  return true;
}

function applyStatic() {
  applyI18n();
  $$('[data-ic]').forEach((b) => { if (!b.firstChild) b.innerHTML = ic(b.dataset.ic); });
  $$('[data-langbtn]').forEach((b) => { b.textContent = getLang() === 'zh' ? 'EN' : '中文'; });
  $('#heroLogo').setAttribute('aria-label', t('gameName'));
  if (!app.pub || app.pub.phase === 'lobby') document.title = t('docTitle');
}

const randName = () => {
  const list = getLang() === 'en' ? NAMES_EN : NAMES_ZH;
  return list[Math.floor(Math.random() * list.length)] + (10 + Math.floor(Math.random() * 90));
};

function renderHow() {
  const art = [
    `<div class="hw-art fan3">${cardHtml('r:7', { mini: true })}${cardHtml('r:2', { mini: true })}${cardHtml('b:2', { mini: true })}</div>`,
    `<div class="hw-art">${cardHtml('w:wd4', { mini: true })}</div>`,
    `<div class="hw-art fan3">${cardHtml('g:d2', { mini: true })}${cardHtml('b:d2', { mini: true })}${cardHtml('w:wd4', { mini: true })}</div>`,
    `<div class="hw-art"><span class="hw-one">${esc(callWord(false))}</span></div>`,
  ];
  setHtml($('#howto'), `<h2>${esc(t('howTitle'))}</h2><ol class="how-steps">${[1, 2, 3, 4].map((i) => `<li>${art[i - 1]}<div><b>${esc(t('how' + i))}</b><p>${esc(t('how' + i + 'd'))}</p></div></li>`).join('')}</ol>`);
}

function renderHome() {
  if (!$('#heroLogo').firstChild) $('#heroLogo').innerHTML = logo('one-left');
  if (!app.me.name) { app.me.name = randName(); store('l', 'ol-me', { name: app.me.name, emoji: app.me.emoji, color: app.me.color }); }
  $('#nameIn').value = app.me.name;
  const ma = $('#meAv');
  ma.innerHTML = avSvg(app.me.emoji);
  ma.style.setProperty('--c', app.me.color);
  setHtml($('#avPick'), `<div class="sh-label">${esc(t('pickToken'))}</div><div class="pick-row">${AVATARS.map((e, i) => `<button type="button" data-emoji="${e}" class="${e === app.me.emoji ? 'on' : ''}" aria-label="${esc(t('avatar'))} ${i + 1}">${avSvg(e)}</button>`).join('')}</div><div class="sh-label">${esc(t('pickColor'))}</div><div class="pick-row colors">${COLORS.map((c) => `<button type="button" data-col="${c}" style="--c:${c}" class="${c === app.me.color ? 'on' : ''}" aria-label="${c}"></button>`).join('')}</div>`);
  const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code && !$('#codeIn').value) $('#codeIn').value = code;
  const saved = savedHost();
  $('#resumeBox').hidden = !saved;
  if (saved) $('#resumeCode').textContent = saved.code;
  setHtml($('#homeFacts'), [['people', t('factPlayers')], ['cards', t('factEditions', { n: EDITIONS.length })], ['mic', t('factVoice')]].map(([i, x]) => `<span>${ic(i)}${esc(x)}</span>`).join(''));
  renderHow();
}

function saveMe() {
  app.me.name = $('#nameIn').value.trim().slice(0, 20);
  store('l', 'ol-me', { name: app.me.name, emoji: app.me.emoji, color: app.me.color });
}

function needName() {
  saveMe();
  if (app.me.name) return true;
  toast(t('needName'));
  $('#nameIn').focus();
  return false;
}

function setUrl(code) {
  const u = new URL(location.href);
  if (code) u.searchParams.set('room', code);
  else u.searchParams.delete('room');
  history.replaceState(null, '', u);
}

function resetView() {
  app.seq = -1;
  app.pub = null;
  app.lastN = -1;
  app.shownWin = 0;
  app.inGame = false;
  app.seenHand = null;
  app.lines = [];
  app.resultsFor = 0;
  app.sel = [];
  app.lobbyIds = null;
  closeModal();
}

const modes = roomModes({
  app,
  table: '#table',
  who: (p) => {
    const d = p.pend;
    const left = (ids) => ids.filter((id) => !d.done.includes(id));
    const up = p.order.filter((id) => liveP(p.players.find((x) => x.id === id)));
    if (p.stage === 'pass') return left(Object.keys(d.need));
    if (p.stage === 'point') return left(up);
    if (p.stage === 'vote') return left(up.filter((id) => id !== d.pid));
    if (p.stage === 'lchal' && d.step === 'put') return left(d.need);
    return [actorId()];
  },
  gap: (p) => (p.uno && p.uno.pid === app.me.key && !p.uno.called ? 2400 : 0),
  swap: () => { app.seenHand = null; app.sel = []; closeModal(); },
  create: () => { if (needName()) beginHost(null, true); },
  join: beginJoin,
});

function beginHost(resume, pass) {
  const code = resume ? resume.code : randomCode();
  if (resume) app.me.key = resume.me.key;
  store('s', 'ol-key', app.me.key);
  app.role = 'host';
  modes.begin(pass || !!resume?.s?.pass);
  app.code = code;
  resetView();
  document.body.classList.add('is-host');
  setUrl(code);
  show('lobby');
  app.host = startHost({
    code,
    me: { ...app.me },
    resume,
    local: modes.on,
    onUpdate: (pub, mine) => { const prev = app.pub; app.hand = mine.hand; app.priv = mine; onPub(pub); modes.seen(pub, prev); },
    onFx,
    onReady: () => {},
    onError: () => toast(t('cantReach')),
    onToast: (e) => toast(t(e === 'need-even' ? 'needEven' : 'need2')),
  });
  hit('host', { room: code });
}

function beginJoin(code, screen = false) {
  modes.watch(screen, code);
  app.role = 'client';
  app.code = code;
  resetView();
  app.welcomed = false;
  document.body.classList.remove('is-host');
  setUrl(code);
  toast(t('joining', { code }));
  const join = () => app.client && app.client.send(modes.joinMsg({ t: 'join', key: app.me.key, tok: app.me.tok, name: app.me.name, emoji: app.me.emoji, color: app.me.color }));
  app.client = joinHost(code, {
    onOpen: () => join(),
    onData: (m) => {
      if (!m || !app.client) return;
      if (m.t === 'welcome') {
        if (!app.welcomed) { toast(t('joined')); hit('join', { room: code }); }
        app.welcomed = true;
        app.seq = -1;
        app.answered = null;
        if (m.spectator) toast(t('spectate'));
      } else if (m.t === 'state') {
        if (m.seq < app.seq && m.seq > 2) return;
        app.seq = m.seq;
        onPub(m.pub);
      } else if (m.t === 'hand') {
        const stale = /^st:(pass|choose|lchal):/.test(modalTag() || '') && JSON.stringify(m.hand || []) !== JSON.stringify(app.hand);
        app.hand = m.hand || [];
        app.priv = m;
        if (app.pub && app.pub.phase !== 'lobby') { renderHand(); renderDock(); if (stale) closeModal(); stagePrompts(); }
      } else if (m.t === 'fx') onFx(m);
      else if (m.t === 'rejoin') join();
      else if (m.t === 'kicked') { toast(t('kicked')); leaveRoom(true); }
      else if (m.t === 'taken') { toast(t('seatTaken')); leaveRoom(true); }
      else if (m.t === 'err') { errToast(m.err); app.answered = null; stagePrompts(); }
    },
    onClose: () => { if (app.welcomed) toast(t('hiccup')); },
    onError: (e) => {
      toast(e.type === 'peer-unavailable' ? t('notFound', { code }) : t('cantConnect'));
      leaveRoom(true);
    },
  });
}

function leaveRoom(silent) {
  if (app.host) { app.host.destroy(); app.host = null; }
  if (app.client) {
    if (!silent) app.client.send({ t: 'leave' });
    const c = app.client;
    app.client = null;
    setTimeout(() => c.destroy(), 150);
  }
  modes.end();
  app.role = null;
  app.code = null;
  document.body.classList.remove('is-host', 'sh-my-turn');
  resetView();
  setUrl(null);
  applyStatic();
  renderHome();
  show('home');
}

function errToast(e) {
  if (!e) return;
  if (/^pick-/.test(e)) { toast(t('err_pick', { n: e.slice(5) })); return; }
  const k = 'err_' + e.replace(/-/g, '_');
  const s = t(k);
  if (s !== k) { toast(s); sfx.bad(); }
}

function send(m) {
  if (app.role === 'host') return m.t === 'act' ? app.host.act(m) : app.host.react(m);
  if (app.client?.send(m) === false && m.t === 'act') { app.answered = null; }
  return null;
}

function act(a, extra = {}) {
  if (!app.pub) return null;
  const m = { t: 'act', a, ctx: app.pub.turnId, ...extra };
  if (app.pub.stage && app.pub.stage !== 'act') app.answered = `st:${app.pub.stage}:${app.pub.turnId}`;
  const res = send(m);
  if (res) { errToast(res); app.answered = null; stagePrompts(); }
  return res;
}

function onFx(m) {
  if (m.k === 'react') {
    const el = seatEl(m.from);
    if (!el) return;
    word(el, m.e, { size: 58, rise: 90, ms: 1400 });
    move(el, 'pop');
    ui('pop');
  }
  if (m.k === 'chat') toast(`${nm(m.from)}: ${m.text}`);
}

const cn = (k) => cardName(k);
const colName = (c) => t('c_' + c);

function describe(e) {
  const a = nm(e.pid);
  switch (e.k) {
    case 'start': return t('l_start', { n: e.players, ed: edName(e.ed) });
    case 'play': if (e.num > 1) return t(parse(e.card).wild && e.c ? 'l_comboWild' : 'l_combo', { a, n: e.num, c: comboName(e.card), col: colName(e.c) }); return parse(e.card).wild && e.c ? t('l_playWild', { a, c: cn(e.card), col: colName(e.c) }) : t('l_play', { a, c: cn(e.card) });
    case 'draw': return t('l_draw', { a, n: e.num });
    case 'take': return t('l_take', { a, n: e.num });
    case 'stack': return t('l_stack', { a, b: nm(e.to), n: amtOf(e) });
    case 'deflect': return t('l_deflect', { a, b: nm(e.to), n: e.amt });
    case 'way': return t('l_way', { a, b: nm(e.to), n: e.amt });
    case 'until': return t('l_until', { a, n: e.num, col: colName(e.c) });
    case 'roul': return t('l_roul', { a, col: colName(e.c) });
    case 'press': return e.num ? t('l_pressHit', { a, n: e.num }) : t('l_pressMiss', { a });
    case 'flip': return t(e.side ? 'l_flipDark' : 'l_flipLight');
    case 'swap': return t('l_swap', { a, b: nm(e.with) });
    case 'rotate': return t('l_rotate');
    case 'discall': return t('l_discall', { a, n: e.num, col: colName(e.c) });
    case 'discnum': return t('l_discnum', { a, n: e.num, v: e.v });
    case 'shed': return t('l_shed', { a, n: e.num });
    case 'call': return t('l_call', { a, w: callWord(ed().dos) });
    case 'caught': return t('l_caught', { a, b: nm(e.by), n: ed().launcher ? 2 : app.pub.settings.rules.penalty || 2 });
    case 'challenge': return t(e.guilty ? 'l_chalGuilty' : 'l_chalClean', { a, b: nm(e.by) });
    case 'mercy': return t('l_mercy', { a, n: e.num });
    case 'enter': return t('l_enter', { a, n: e.num });
    case 'out': return t('l_out', { a });
    case 'win': return e.pid ? t('l_win', { a: nm(e.pid), n: e.pts }) : t('l_end');
    case 'again': return t('l_again', { a });
    case 'x2': return t('l_x2', { a });
    case 'power': return t(e.on ? 'l_powerOn' : 'l_powerOff', { a });
    case 'allflip': return t('l_allflip', { a });
    case 'allDraw': return t('l_allDraw', { a, n: e.num });
    case 'final': return t('l_final', { a, n: e.num });
    case 'sudden': return t('l_sudden', { a });
    case 'coin': return t(e.side === 'mercy' ? 'l_coinMercy' : 'l_coinNo', { a });
    case 'spin': return t('l_spin', { a, r: wheelName(e.res) });
    case 'team': return t('l_team', { a, b: nm(e.to) });
    case 'teamDraw': return t('l_teamDraw', { a, b: nm(e.also), n: e.num || 2 });
    case 'passed': return t('l_passed', { a, b: nm(e.to), n: e.num });
    case 'pile': return t('l_pile', { a, col: colName(e.c) });
    case 'pileTake': return t('l_pileTake', { a, n: e.num });
    case 'link': return t('l_link', { a, x: nm(e.a), y: nm(e.b) });
    case 'linked': return t('l_linked', { a, n: e.num });
    case 'pointEnd': return t('l_point');
    case 'item': return t('l_item', { a, i: itemName(e.item) });
    case 'rule': return t(e.change ? 'l_ruleChange' : 'l_rule', { a, v: e.v, r: houseRule(e.rule) });
    case 'raceEnd': return e.losers?.length ? t('l_raceEnd', { a: e.losers.map(nm).join(', ') }) : null;
    case 'dareGo': return t('l_dareGo', { a });
    case 'dareEnd': return t(e.ok ? 'l_dareOk' : 'l_dareFail', { a });
    case 'duelEnd': return e.loser ? t(e.early ? 'l_duelEarly' : 'l_duelLose', { a: nm(e.loser), n: e.num }) : t('l_duelNone');
    case 'liar': return t(e.honest ? 'l_liarTrue' : 'l_liarLie', { a, b: nm(e.by) });
    case 'lchalEnd': return t('l_lchal', { a: nm(e.by) });
    case 'ohana': return t('l_ohana', { a });
    case 'robo': return t('l_robo', { r: roboName(e.e) });
    case 'reshuffle': return t('l_reshuffle');
    case 'dosPlay': return t('l_dos', { a, c: e.ks.map(cn).join(' + ') });
    case 'dosMatch': return t(e.color ? 'l_dosMatchColor' : 'l_dosMatch', { a, c: e.ks.map(cn).join(' + '), on: cn(e.on) });
    case 'rowAdd': return t('l_rowAdd', { a, n: e.ks.length });
    case 'timeout': return e.pid ? t('l_timeout', { a }) : null;
    case 'hurry': return e.pid ? t('l_hurry', { a }) : null;
    case 'color': return t('l_color', { a, col: colName(e.c) });
    default: return null;
  }
}

function onPub(pub) {
  const prev = app.pub;
  app.pub = pub;
  app.recvAt = performance.now();
  if (pub.phase === 'lobby') {
    app.inGame = false;
    app.resultsFor = 0;
    show('lobby');
    renderLobby();
    refreshCustom();
    return;
  }
  const starting = !app.inGame;
  if (starting) {
    app.inGame = true;
    app.lastN = -1;
  }
  if (prev && prev.round !== pub.round) { app.lastN = -1; app.resultsFor = 0; app.sel = []; }
  if (app.modal && ['custom', 'invite', 'editions'].includes(modalTag())) closeModal();
  show('table');
  keepAwake(pub.phase === 'play');
  const fresh = app.lastN < 0;
  const evs = fresh ? [] : pub.log.filter((e) => e.n > app.lastN);
  if (pub.log.length) app.lastN = Math.max(app.lastN, pub.log[pub.log.length - 1].n);
  if (fresh) app.lines = pub.log.map(describe).filter(Boolean).slice(-4);
  if (pub.stage !== 'act' || pub.turn !== me()) { app.sel = []; app.dosPlan = []; }
  if (pub.drawnBy !== me() && !(pub.uno && pub.uno.pid === me())) app.unoArm = app.unoArm && myTurn();
  const dealing = fresh && pub.phase === 'play' && pub.log.length < 4;
  if (dealing) app.seenHand = new Set();
  renderTable();
  mood(pub);
  if (dealing) dealOut(pub);
  playEvents(evs, prev);
  stagePrompts();
  if (pub.phase === 'over' && app.shownWin !== pub.round) {
    app.shownWin = pub.round;
    setTimeout(() => { if (app.pub?.phase === 'over') roundEnd(app.pub.result); }, 500);
    setTimeout(() => { if (app.pub?.phase === 'over') renderResults(); }, 2100);
  }
}

function mood(pub) {
  if (pub.phase === 'over') { setMood('victory'); setHeat(0); return; }
  const low = Math.min(9, ...pub.players.filter(liveP).map((p) => p.n));
  setMood(low <= 1 ? 'tension' : 'play');
  setHeat(Math.max(low <= 4 ? (5 - low) / 5 : 0, pub.stack ? Math.min(1, (pub.stack.amt || 4) / 12) : 0));
}

function dealOut(pub) {
  say(edName(pub.ed), { sub: t('pre_' + pub.settings.preset), art: cardHtml(edSign(pub.ed)), color: GOLD, ms: 1000 });
  const deck = rectOf($('#deckPile'));
  $$('#opps .opp').slice(0, 10).forEach((el, i) => {
    const to = rectOf(el);
    if (to.left > innerWidth || to.top > innerHeight) return;
    for (let k = 0; k < 3; k++) fly(backHtml('mini'), deck, to, { delay: i * 60 + k * 90, dur: 460, flip: 180, spin: 200 - k * 20, arc: 120, onLand: () => { if (k === 2) { move(el, 'hit'); smoke(el, { n: 4, size: 18 }); } } });
  });
}

function roundEnd(r) {
  const won = r?.winner === me() || r?.team?.includes(me());
  const w = P(r?.winner);
  const title = !w ? t('tc_over') : won ? t('tc_winYou') : t('tc_win', { name: rawName(w) });
  say(title, { sub: r?.pts ? t('tc_pts', { n: r.pts }) : won ? '' : t('tc_lose'), art: ic(r?.champion ? 'trophy' : 'crown'), color: won ? GOLD : RED, ms: 1200, now: true, tone: won ? '' : 'kill' });
  if (won || P(me())?.spectator) { sfx.win(); win(discEl()); return; }
  sfx.lose();
  if (w) { burst(seatEl(w.id), { n: 34, kinds: ['card', 'ember', 'leaf'], colors: [w.color, GOLD, IVORY], speed: 11 }); wave(seatEl(w.id), { color: GOLD, size: 180 }); }
}

function inviteUrl() { return `${location.origin}${location.pathname}?room=${app.code}`; }

function renderLobby() {
  const p = app.pub;
  applyStatic();
  $('#topCode').innerHTML = `<span class="${app.codeShown ? '' : 'blur'}">${esc(app.code || p.code)}</span>${ic('eye')}`;
  const seated = p.players.filter((x) => !x.spectator);
  const n = seated.length;
  $('#lobbyCount').textContent = `${n}/${MAX_PLAYERS}`;
  const want = Math.min(MAX_PLAYERS, Math.max(6, n + 2));
  setHtml($('#lobbyPlayers'), seated.map((x) => `<div class="sh-seat vt ${x.id === me() ? 'me' : ''} ${!x.on && !x.bot ? 'off' : ''}" data-pid="${esc(x.id)}">${av(x)}<span class="nm">${esc(rawName(x))}</span><span class="tg">${x.id === p.hostId ? ic('crown') : ''}${x.bot ? ic('robot') : ''}</span>${isHost() && x.id !== me() ? `<button class="x" data-kick="${esc(x.id)}" aria-label="${esc(t('remove'))}">${ic('x')}</button>` : ''}</div>`).join('')
    + Array.from({ length: Math.max(0, want - n) }, () => `<div class="sh-seat empty"><span class="lc-avatar ghost">${ic('plus')}</span><span class="nm">${esc(t('emptySeat'))}</span><span class="tg"></span></div>`).join(''));
  const st = p.settings;
  const e = ED[st.ed];
  const ro = isHost() ? '' : 'ro';
  setHtml($('#edPick'), `<button class="ed-cur ${ro}" data-action="editions"><span class="ed-ic">${cardHtml(edSign(e.id), { mini: true })}</span><span class="grow"><b>${esc(edName(e.id))}</b><small>${esc(edDesc(e.id))}</small></span><span class="ed-chg">${esc(isHost() ? t('change') : t('edition'))}</span></button>`);
  setHtml($('#presets'), ['official', 'house'].map((pr) => `<button class="sh-pre ${st.preset === pr ? 'on' : ''} ${ro}" data-preset="${pr}"><span class="ic">${ic(pr === 'official' ? 'book' : 'house')}</span><b>${esc(t('pre_' + pr))}</b><small>${esc(t('pre_' + pr + 'd'))}</small></button>`).join('')
    + `<button class="sh-pre custom ${st.preset === 'custom' ? 'on' : ''}" data-action="custom"><span class="ic">${ic('gear')}</span><b>${esc(t('pre_custom'))}</b><small>${esc(t(st.preset === 'custom' ? 'pre_customOn' : 'pre_customd'))}</small></button>`);
  const r = st.rules;
  const chips = [
    [t('chip_stack', { v: choiceName('stack', r.stack) }), r.stack !== 'off'],
    ...(e.dos || e.liars ? [] : [[t('rk_multi'), r.multi]]), [t('rk_sevenO'), r.sevenO],
    ...(r.limit ? [[t('chip_limit', { n: r.limit }), true]] : []),
    [st.timer ? t('chipTimer', { s: st.turnSecs }) : t('chipNoTimer'), st.timer],
    [st.scoring ? t('chipScore', { n: st.target }) : t('chipOneRound'), st.scoring],
    [t('chipDecks', { n: decksFor(st.ed, Math.max(2, n), st.opt) }), false],
  ];
  setHtml($('#lobbyChips'), chips.map(([x, on]) => `<button class="lc-chip ${on ? 'on' : ''} ${ro}" data-action="custom">${esc(x)}</button>`).join(''));
  const short = Math.max(0, 2 - n);
  const odd = e.teams && (n < 4 || n % 2);
  $('#startBtn').disabled = short > 0 || odd;
  $('#startWhy').textContent = short ? t('needMore', { n: short }) : odd ? t('needEven') : t('readyGo', { n });
  lobbyUi().update();
  const ids = seated.map((x) => x.id);
  if (app.lobbyIds) {
    ids.filter((id) => !app.lobbyIds.includes(id)).slice(0, 5).forEach((id) => { const el = $(`#lobbyPlayers [data-pid="${CSS.escape(id)}"]`); if (el?.offsetParent) burst(el, { n: 14, speed: 6, size: 9, life: 40 }); });
    if (ids.length < app.lobbyIds.length) ui('peel');
  }
  app.lobbyIds = ids;
}

let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'one-left',
      name: () => t('gameName'),
      tagline: () => t('tagline'),
      code: () => app.code || app.pub?.code || '',
      link: () => inviteUrl(),
      shown: () => app.codeShown,
      toggleShown: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
      count: () => (app.pub ? seatedN() : 0),
      min: () => (ED[app.pub?.settings.ed]?.teams ? 4 : 2),
      host: () => isHost(),
      me: () => app.me.key,
      players: () => (app.pub?.players || []).filter((x) => !x.spectator),
      invite: () => openInvite(),
      preview: () => `<div class="lobby-fan pv-fan" aria-hidden="true">${['r:7', 'w:wd4', 'b:skip', 'y:d2', 'g:rev'].map((k, i) => `<div class="lf" style="--i:${i - 2}">${cardHtml(k)}</div>`).join('')}</div>${$('#howto').innerHTML}`,
    });
  }
  return lobbyRef;
}

function openInvite() {
  const url = inviteUrl();
  const msg = `${t('inviteMsg')} ${app.code} ${url}`;
  modal(`<h2>${esc(t('invite'))}</h2><div class="inv-code">${esc(app.code)}</div><div class="qr">${qrSvg(url)}</div><div class="sh-actions"><a class="lc-btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-m="copy">${esc(t('copyLink'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-m="share">${esc(t('share'))}</button>` : ''}</div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`, { tag: 'invite' });
}

function openEditions() {
  const st = app.pub.settings;
  const waves = [1, 2, 3];
  modal(`<h2>${esc(t('pickEdition'))}</h2><div class="ed-grid">${waves.map((w) => EDITIONS.filter((e) => e.wave === w).map((e) => `<button class="ed-card ${st.ed === e.id ? 'on' : ''} ${isHost() ? '' : 'ro'}" data-ed="${e.id}"><b>${esc(edName(e.id))}</b><small>${esc(edDesc(e.id))}</small><span class="ed-fan">${edSample(e.id).map((k) => cardHtml(k, { mini: true })).join('')}</span></button>`).join('')).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { tag: 'editions', wide: true });
}

const SIGN_AT = { classic: 2, merciless: 1, dos: 2, teams: 1, splash: 2, kart: 1, rulemaker: 2, liars: 1 };
const edSign = (id) => edSample(id)[SIGN_AT[id] || 0];
function edSample(id) {
  return {
    classic: ['r:7', 'b:skip', 'w:wd4'], flip: ['y:flip', 'p:d5', 'w:wdc'], merciless: ['g:d4', 'w:wd10', 'w:wroul'], launcher: ['b:hit2', 'r:discall', 'w:watk'],
    allwild: ['w:wskip2', 'w:wtd2', 'w:wfswap'], flex: ['r:fd2:b', 'g:frev:y', 'w:wallflip'], dos: ['b:3', 'b:4', 'w:wdos'], spin: ['g:3:s', 'y:8', 'w:wild:s'],
    dare: ['r:dare', 'y:5', 'w:wdare'], teams: ['b:5:p', 'w:wteam', 'w:wtd4'], party: ['y:point', 'w:wpile', 'w:wlink'], splash: ['b:9', 'w:down1', 'w:down2'],
    kart: ['r:3', 'w:item', 'w:wd4'], rulemaker: ['g:4:h', 'r:7', 'w:wrule'], liars: ['b:6', 'w:wlchal', 'r:skip'], mini: ['y:d1', 'g:rev', 'w:wd2'], showdown: ['r:show', 'b:2', 'w:wild'],
  }[id] || [];
}

function customRows() {
  const st = app.pub.settings;
  const r = st.rules;
  const ro = isHost() ? '' : 'ro';
  const e = ED[st.ed];
  const tog = (k, on, d) => `<div class="sh-setrow"><span>${esc(ruleName(k))}${d ? `<small>${esc(d)}</small>` : ''}</span><button class="sh-tog ${on ? 'on' : ''} ${ro}" data-rule="${k}" aria-pressed="${!!on}"></button></div>`;
  const seg = (k, list, cur, attr = 'rule') => `<div class="set-seg"><div class="sh-setrow"><span>${esc(attr === 'opt' ? optName(k) : ruleName(k))}<small>${esc(attr === 'opt' ? t('optd_' + k) : t('rd_' + k))}</small></span></div><div class="sh-seg ${ro}">${list.map((v) => `<button data-${attr}="${k}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${esc(choiceName(k, v))}</button>`).join('')}</div></div>`;
  const opts = (e.opts || []).map((k) => (OPT_CHOICES[k] ? seg(k, OPT_CHOICES[k], st.opt[k], 'opt') : `<div class="sh-setrow"><span>${esc(optName(k))}<small>${esc(t('optd_' + k))}</small></span><button class="sh-tog ${st.opt[k] ? 'on' : ''} ${ro}" data-opt="${k}" aria-pressed="${!!st.opt[k]}"></button></div>`)).join('');
  return `${opts ? `<h3 class="set-h">${esc(t('s_edition', { ed: edName(e.id) }))}</h3>${opts}` : ''}
    <h3 class="set-h">${esc(t('s_rules'))}</h3>
    ${e.dos ? '' : seg('stack', RULE_CHOICES.stack, r.stack)}
    ${e.dos ? '' : tog('deflect', r.deflect, t('rd_deflect'))}
    ${e.dos || e.liars ? '' : tog('multi', r.multi, t('rd_multi'))}
    ${tog('sevenO', r.sevenO, t('rd_sevenO'))}
    ${e.launcher || e.dos ? '' : seg('draw', RULE_CHOICES.draw, r.draw)}
    ${e.launcher || e.dos ? '' : tog('force', r.force, t('rd_force'))}
    ${e.launcher ? '' : tog('drawPlay', r.drawPlay, t('rd_drawPlay'))}
    ${tog('challenge', r.challenge, t('rd_challenge'))}
    ${tog('wd4Any', r.wd4Any, t('rd_wd4Any'))}
    ${tog('noFinishAction', r.noFinishAction, t('rd_noFinishAction'))}
    ${seg('penalty', RULE_CHOICES.penalty, r.penalty)}
    ${seg('limit', RULE_CHOICES.limit, r.limit || 0)}
    ${tog('mercy', r.mercy, t('rd_mercy'))}
    ${e.teams || e.dos ? '' : tog('untilEnd', r.untilEnd, t('rd_untilEnd'))}
    ${e.teams || e.dos ? '' : tog('lastStanding', r.lastStanding, t('rd_lastStanding'))}
    ${tog('robo', r.robo, t('rd_robo'))}
    <h3 class="set-h">${esc(t('s_table'))}</h3>
    <div class="sh-setrow"><span>${esc(t('s_timer'))}<small>${esc(t('s_timerd'))}</small></span><button class="sh-tog ${st.timer ? 'on' : ''} ${ro}" data-set="timer" aria-pressed="${st.timer}"></button></div>
    ${st.timer ? `<div class="sh-setrow"><span>${esc(t('s_turn'))}</span><div class="sh-step ${ro}"><button data-set="turnSecs" data-d="-1">−</button><b>${esc(t('secs', { n: st.turnSecs }))}</b><button data-set="turnSecs" data-d="1">+</button></div></div>` : ''}
    <div class="sh-setrow"><span>${esc(t('s_scoring'))}<small>${esc(t('s_scoringd'))}</small></span><button class="sh-tog ${st.scoring ? 'on' : ''} ${ro}" data-set="scoring" aria-pressed="${st.scoring}"></button></div>
    ${st.scoring ? `<div class="sh-setrow"><span>${esc(t('s_target'))}</span><div class="sh-step ${ro}"><button data-set="target" data-d="-1">−</button><b>${st.target}</b><button data-set="target" data-d="1">+</button></div></div>` : ''}
    ${isHost() ? `<div class="sh-actions"><button class="lc-btn small ghost" data-preset="official">${esc(t('resetOfficial'))}</button><button class="lc-btn small ghost" data-preset="house">${esc(t('resetHouse'))}</button></div>` : ''}`;
}
function openCustom() {
  modal(`<h2>${esc(t('customTitle'))}</h2><div class="sh-set" id="customSets">${customRows()}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { tag: 'custom', wide: true });
}
function refreshCustom() {
  if (modalTag() === 'custom') { const box = document.getElementById('customSets'); if (box) setHtml(box, customRows()); }
  if (modalTag() === 'editions') { const st = app.pub.settings; $$('.ed-card').forEach((b) => b.classList.toggle('on', b.dataset.ed === st.ed)); }
}
function patch(p) { if (isHost()) { ui('tap'); app.host.act({ a: 'settings', patch: p }); } }
function changeSetting(el) {
  if (!isHost()) return;
  const st = app.pub.settings;
  const k = el.dataset.set;
  if (k === 'timer' || k === 'scoring') { patch({ [k]: !st[k] }); return; }
  if (k === 'turnSecs') { let i = TURN_LIST.indexOf(st.turnSecs); if (i < 0) i = 3; patch({ turnSecs: TURN_LIST[Math.max(0, Math.min(TURN_LIST.length - 1, i + Number(el.dataset.d)))] }); return; }
  if (k === 'target') patch({ target: Math.max(100, Math.min(2000, st.target + Number(el.dataset.d) * 50)) });
}

function oppHtml(p, pub) {
  const turn = pub.phase === 'play' && (pub.turn === p.id || actorId() === p.id);
  const uno = pub.uno && pub.uno.pid === p.id;
  const mine = P(me());
  const catchable = uno && !pub.uno.called && p.id !== me() && pub.uno.left > 0 && mine && !mine.spectator && !mine.dead;
  const n = p.n;
  const bars = p.back && p.back.length ? p.back.slice(0, 9).map((k, i) => { const f = parse(k); return `<i style="--i:${i};--cc:${colorHex(f.wild ? 'w' : f.c)}"></i>`; }) : Array.from({ length: Math.min(n, 9) }, (_, i) => `<i style="--i:${i}"></i>`);
  const badges = [
    p.dead ? `<b class="o-tag dead">${ic('skull')}</b>` : '',
    p.fin ? `<b class="o-tag fin">#${p.fin}</b>` : '',
    p.team != null ? `<b class="o-tag team t${p.team % 8}">${String.fromCharCode(65 + p.team)}</b>` : '',
    p.power != null ? `<b class="o-tag pow ${p.power ? 'on' : ''}" title="${esc(t('power'))}">${ic('bolt')}</b>` : '',
    p.coin ? `<b class="o-tag coin">${ic('coin')}</b>` : '',
    pub.link && pub.link.includes(p.id) ? `<b class="o-tag link">${signArt('cuffs')}</b>` : '',
    pub.stack && pub.stack.to === p.id && pub.phase === 'play' ? `<b class="o-tag hitme">+${amtOf(pub.stack)}</b>` : '',
  ].join('');
  return `<button class="opp vt ${turn ? 'turn' : ''} ${p.on || p.bot ? '' : 'off'} ${p.dead ? 'dead' : ''} ${p.fin ? 'finx' : ''} ${uno ? 'uno' : ''}" data-pid="${esc(p.id)}" style="--n:${Math.min(n, 9)}">
    <span class="o-pill">${av(p, 'sm')}<span class="o-body"><b class="nm">${esc(rawName(p))}</b><small${near(n) ? ' class="near"' : ''}>${esc(held(n))}</small></span></span>
    <span class="o-fan">${bars.join('')}</span>
    <span class="o-badges">${badges}</span>
    ${uno ? `<span class="o-one ${pub.uno.called ? 'safe' : ''}">${esc(callWord(ed().dos))}</span>` : ''}
    ${catchable ? `<span class="o-catch" data-catch="${esc(p.id)}">${esc(t('catch'))}</span>` : ''}
  </button>`;
}

function seatRing() {
  const box = $('#opps');
  const n = box.children.length;
  const ring = isDesk() && n <= 8;
  box.className = `opps ${ring ? 'ring' : isDesk() ? 'grid' : 'strip'} ${n <= 3 ? 'few' : ''} ${n > 5 ? 'busy' : ''}`;
  const span = Math.min(176, 58 * (n - 1));
  [...box.children].forEach((el, i) => {
    if (!ring) { el.style.left = el.style.top = ''; return; }
    const a = ((270 - span / 2 + (n > 1 ? (span * i) / (n - 1) : 0)) * Math.PI) / 180;
    el.style.left = `${(50 + 42 * Math.cos(a)).toFixed(1)}%`;
    el.style.top = `${(54 + 41 * Math.sin(a)).toFixed(1)}%`;
  });
}

function renderOpps(list, pub) {
  const box = $('#opps');
  const keep = new Set();
  let prev = null;
  for (const p of list) {
    const html = oppHtml(p, pub);
    let el = [...box.children].find((c) => c.dataset.pid === p.id);
    if (!el || el._h !== html) {
      const tpl = document.createElement('template');
      tpl.innerHTML = html.trim();
      const n = tpl.content.firstElementChild;
      n._h = html;
      if (el) el.replaceWith(n); else box.appendChild(n);
      el = n;
    }
    if (el.previousElementSibling !== prev) { if (prev) prev.after(el); else box.prepend(el); }
    prev = el;
    keep.add(p.id);
  }
  for (const c of [...box.children]) if (!keep.has(c.dataset.pid)) c.remove();
  seatRing();
  const cur = box.querySelector('.opp.turn');
  if (cur && !isDesk() && performance.now() - (box._scrollAt || 0) > 600) {
    const r = cur.getBoundingClientRect();
    const br = box.getBoundingClientRect();
    if (r.left < br.left || r.right > br.right) { box._scrollAt = performance.now(); box.scrollTo({ left: cur.offsetLeft - br.width / 2 + r.width / 2, behavior: calmFx() ? 'auto' : 'smooth' }); }
  }
}

function actorId() {
  const p = app.pub;
  if (!p || p.phase !== 'play') return null;
  if (p.stage === 'act') return p.turn;
  if (['choose', 'press', 'spin'].includes(p.stage)) return p.pend?.pid;
  if (p.stage === 'lchal' && p.pend?.step === 'pick') return p.pend.by;
  return null;
}

function nowText(pub) {
  const m = me();
  if (pub.phase === 'over') return [t('now_over'), false];
  if (P(m)?.spectator) return [t('watching'), false];
  const pd = pub.pend;
  const a = actorId();
  switch (pub.stage) {
    case 'act':
      if (pub.turn !== m) {
        if (pub.stack) return [t('now_stackOther', { a: nm(pub.turn), n: amtOf(pub.stack) }), false];
        return [t('now_wait', { name: nm(pub.turn) }), false];
      }
      if (ed().dos) return [pub.need2 === m ? t('now_need2') : app.priv.drawn != null ? t('now_dosDrawn') : pub.row ? t('now_row') : t('now_dos'), true];
      if (pub.stack) return [pub.stack.kind === 'h' ? t('now_stackHit', { n: pub.stack.amt }) : pub.stack.kind === 'u' ? t('now_until') : t('now_stack', { n: pub.stack.amt }), true];
      if (pub.pile) return [t('now_pile', { col: colName(pub.pile.color) }), true];
      if (app.priv.drawn != null) return [t('now_drawn'), true];
      if (pub.plays) return [t('now_x2'), true];
      return [t('now_act'), true];
    case 'choose':
      if (pd.pid !== m) return [t('now_chooseOther', { a: nm(pd.pid) }), false];
      return [t('now_choose'), true];
    case 'press': return pd.pid === m ? [t('now_press', { n: pd.mode === 'fire' ? '∞' : pd.left }), true] : [t('now_pressOther', { a: nm(pd.pid) }), false];
    case 'spin': return pd.pid === m ? [t('now_spin'), true] : [t('now_spinOther', { a: nm(pd.pid) }), false];
    case 'race': return [pd.spin ? t('now_unoSpin') : t('now_race', { r: houseRule(pd.rule) }), !pd.done.includes(m)];
    case 'vote': return [pd.pid === m ? t('now_dareMe') : t('now_vote', { a: nm(pd.pid) }), pd.pid !== m && !pd.done.includes(m)];
    case 'point': return [t('now_point'), !pd.done.includes(m)];
    case 'duel': return [pd.a === m || pd.b === m ? t('now_duelMe') : t('now_duel', { a: nm(pd.a), b: nm(pd.b) }), pd.a === m || pd.b === m];
    case 'pass': return [pd.need[m] && !pd.done.includes(m) ? t('now_pass', { n: pd.need[m].n, b: nm(pd.need[m].to) }) : t('now_passWait'), !!pd.need[m] && !pd.done.includes(m)];
    case 'lchal': return [pd.step === 'put' ? (pd.need.includes(m) && !pd.done.includes(m) ? t('now_lput', { col: colName(pd.color) }) : t('now_lputWait')) : pd.by === m ? t('now_lpick') : t('now_lpickWait', { a: nm(pd.by) }), (pd.step === 'put' && pd.need.includes(m) && !pd.done.includes(m)) || (pd.step === 'pick' && pd.by === m)];
    default: return [a ? t('now_wait', { name: nm(a) }) : '', false];
  }
}

function renderTable() {
  const pub = app.pub;
  if (!pub || pub.phase === 'lobby') return;
  const mine = P(me());
  const over = pub.phase === 'over';
  const a = actorId();
  const tp = P(a || pub.turn);
  setHtml($('#phaseTitle'), esc(over ? t('now_over') : a === me() ? t('turnYou') : t('turnOf', { name: rawName(tp) })));
  setHtml($('#phaseSub'), esc(`${edName(pub.ed)} · ${t('pre_' + pub.settings.preset)}${pub.settings.scoring ? ` · ${t('chipScore', { n: pub.settings.target })}` : ''}`));
  document.body.classList.toggle('sh-my-turn', a === me() && !over);
  document.body.dataset.edition = pub.ed;
  document.body.classList.toggle('side-dark', !!pub.side);
  const [nt, urgent] = nowText(pub);
  const nl = $('#nowLine');
  const next = !over && pub.stage === 'act' && tp ? nextLive(pub.turn) : null;
  setHtml(nl, `<b>${esc(nt)}</b>${next && next !== pub.turn ? `<small>${next === me() ? ic('bolt') : ''}${esc(next === me() ? t('turnNextYou') : t('now_next', { name: nm(next) }))}</small>` : ''}`);
  nl.classList.toggle('mine', urgent);
  const i = pub.order.indexOf(me());
  const rot = i >= 0 ? [...pub.order.slice(i + 1), ...pub.order.slice(0, i)] : pub.order;
  renderOpps(rot.map(P).filter(Boolean), pub);
  renderCenter();
  const logBox = placeLog();
  setHtml(logBox, app.lines.map((l) => `<p>${esc(l)}</p>`).join(''));
  const showRes = over && app.resultsFor === pub.round;
  $('#game').hidden = showRes;
  $('#results').hidden = !showRes;
  $('#dock').hidden = showRes;
  $('#dock').classList.toggle('watch', !mine || mine.spectator);
  renderHand();
  renderDock();
  const ttl = `${a === me() && pub.phase === 'play' ? '● ' : ''}${t('gameName')}`;
  if (document.title !== ttl) document.title = ttl;
  timerTick();
}

function nextLive(from) {
  const pub = app.pub;
  const o = pub.order;
  let i = o.indexOf(from);
  for (let k = 0; k < o.length; k++) {
    i = (i + pub.dir + o.length) % o.length;
    if (liveP(P(o[i]))) return o[i];
  }
  return from;
}

function renderCenter() {
  const pub = app.pub;
  const mid = $('#table-mid');
  const e = ed();
  const color = pub.pile ? pub.pile.color : pub.color;
  mid.style.setProperty('--ac', color ? litHex(color) : GOLD);
  mid.classList.toggle('ccw', pub.dir < 0);
  mid.classList.toggle('nocolor', !color);
  mid.classList.toggle('row', !!pub.row);
  let piles = '';
  if (pub.piles) {
    piles = pub.piles.map((p, i) => `<button class="pile dpile ${app.sel.length ? 'target' : ''}" data-pile="${i}" style="--pc:${litHex(p.c)}">${cardHtml(p.k)}<small><span class="pn">${esc(t('pileN', { n: i + 1 }))} · </span>${mark(p.c, 'in')}${esc(colName(p.c))}</small></button>`).join('');
  } else if (pub.row) {
    piles = `<div class="row-wrap"><small class="row-h">${esc(t('centerRow'))}</small><div class="row">${pub.row.map((k, i) => `<button class="pile rcard ${app.sel.length ? 'target' : ''}" data-pile="${i}">${cardHtml(k)}</button>`).join('')}</div></div>`;
  } else {
    const under = pub.under.map((k, i) => `<div class="und" style="--r:${(tilt('u' + i + pub.round, 14)).toFixed(1)}deg">${cardHtml(k, { mini: false })}</div>`).join('');
    piles = `<div class="pile disc" id="discPile">${under}<div class="topc">${cardHtml(pub.top)}</div>${pub.color && pub.top && parse(pub.top).wild ? `<span class="wildcol" style="--cc:${colorHex(pub.color)}">${mark(pub.color)}${esc(colName(pub.color))}</span>` : ''}</div>`;
  }
  const deckFace = pub.deckBack ? backHtml('deckc', pub.deckBack) : backHtml('deckc');
  const deck = e.launcher
    ? `<button class="pile deck launcher" id="deckPile" data-action="drawbtn"><span class="ln-body"><span class="ln-cards">${backHtml('')}${backHtml('')}</span><span class="ln-btn"></span></span><small>${esc(t('launcher'))} · ${pub.deck}</small></button>`
    : `<button class="pile deck" id="deckPile" data-action="drawbtn"><span class="dstack" style="--dk:${Math.min(5, Math.ceil(pub.deck / 16))}">${deckFace}</span><small>${esc(t('deck'))} · ${pub.deck}</small></button>`;
  const stack = pub.stack ? `<div class="stackm ${pub.stack.kind}" style="--n:${Math.min(10, pub.stack.amt || 4)}"><b>${pub.stack.kind === 'h' ? '×' : '+'}${pub.stack.kind === 'u' ? '?' : pub.stack.amt}</b><span>${esc(nm(pub.stack.to))}</span>${pub.stack.n > 1 ? `<small>${esc(t('stacked', { n: pub.stack.n }))}</small>` : ''}</div>` : '';
  const pile = pub.pile ? `<div class="minipile" style="--cc:${litHex(pub.pile.color)}">${cardHtml(pub.pile.top, { mini: true })}<b>${pub.pile.n}</b><small>${esc(t('pileUp', { col: colName(pub.pile.color) }))}</small></div>` : '';
  const badges = [
    e.flip ? `<span class="cbadge side">${ic(pub.side ? 'moon' : 'sun')}${esc(t(pub.side ? 'darkSide' : 'lightSide'))}</span>` : '',
    pub.x2 ? `<span class="cbadge">×2 ${esc(t('x2on'))}</span>` : '',
    pub.need2 ? `<span class="cbadge warn">${esc(t('need2b', { a: nm(pub.need2) }))}</span>` : '',
    pub.link ? `<span class="cbadge">${signArt('cuffs')}${esc(nm(pub.link[0]))} + ${esc(nm(pub.link[1]))}</span>` : '',
    pub.decks > 1 ? `<span class="cbadge soft">${esc(t('chipDecks', { n: pub.decks }))}</span>` : '',
  ].join('');
  const rulesBox = Object.keys(pub.hrules || {}).length ? `<div class="hrules">${Object.entries(pub.hrules).map(([n, r]) => `<span><b>${n}</b> ${esc(houseRule(r))}</span>`).join('')}</div>` : '';
  const liar = pub.liar && pub.phase === 'play' ? `<div class="liarbar"><span>${av(P(pub.liar.by), 'xs')} ${esc(t('liarClaim', { a: nm(pub.liar.by), c: cn(pub.liar.claim) }))}</span>${pub.liar.by !== me() && liveP(P(me())) ? `<button class="lc-btn small danger" data-action="liar">${esc(t('callLiar'))}</button>` : ''}<i style="--d:${pub.liar.left}ms"></i></div>` : '';
  const shown = pub.shown ? `<div class="shownbar">${esc(t('shownHand', { a: nm(pub.shown.pid) }))}<span>${pub.shown.keys.map((k) => cardHtml(k, { mini: true })).join('')}</span></div>` : '';
  const flow = (c) => `<svg class="flow ${c}" viewBox="0 0 64 150" aria-hidden="true"><path d="M50 138C16 112 14 54 44 20M22 24l24-7 5 25"/><path d="M50 138C16 112 14 54 44 20M22 24l24-7 5 25"/></svg>`;
  setHtml(mid, `<div class="plate toy-table"></div><div class="felt"><div class="piles ${pub.piles ? 'dos2' : pub.row ? 'dos1' : ''}">${flow('fl')}${deck}${piles}${flow('fr')}</div>${stack}${pile}<div class="cbadges">${badges}</div>${liar}${shown}${rulesBox}</div>`);
}

function sortHand(h) {
  const order = (c) => {
    const f = parse(c.k);
    const ci = f.wild ? 9 : ['r', 'y', 'g', 'b', 'p', 't', 'o', 'v'].indexOf(f.c);
    const v = f.num ? f.n : 20 + (f.d || 0);
    return app.sortBy === 'color' ? ci * 100 + v : v * 10 + ci;
  };
  return h.slice().sort((a, b) => order(a) - order(b) || a.id - b.id);
}

function topF() { return app.pub?.top ? parse(app.pub.top) : null; }

function stackOkLocal(f) {
  const st = app.pub.stack;
  const r = rules();
  if (!st) return false;
  if (st.kind === 'h') return !!f.hit && r.stack !== 'off';
  if (st.kind !== 'd') return false;
  if (f.s === 'way') return true;
  if (r.deflect && !f.wild && (f.s === 'skip' || f.s === 'rev') && f.c === app.pub.color) return true;
  if (!f.d || f.hit) return false;
  if (r.stack === 'off') return false;
  if (r.stack === 'any') return true;
  if (r.stack === 'same') return f.d === st.lvl;
  return f.d >= st.lvl;
}

function matchLocal(f, flexSide) {
  const pub = app.pub;
  if (ed().allWild || f.wild) return true;
  if (pub.color == null) return true;
  if (f.c === pub.color) return true;
  if (flexSide && f.x && f.x === pub.color) return true;
  const top = topF();
  if (!top || top.wild) return false;
  if (f.num && top.num) return f.n === top.n;
  if (!f.num && !top.num) return f.s === top.s;
  return false;
}

function canPlayLocal(c) {
  const pub = app.pub;
  if (!myTurn()) return false;
  if (ed().dos) return true;
  const r = rules();
  const f = parse(c.k);
  if (app.priv.drawn != null && !r.drawPlay && c.id !== app.priv.drawn) return false;
  if (ed().liars && f.x === 'l') return true;
  if (pub.stack) return stackOkLocal(f);
  if (pub.pile) return f.wild || f.c === pub.pile.color;
  if (r.noFinishAction && app.hand.length === 1 && !f.num) return false;
  if (f.s === 'way' || (f.s === 'trade' && app.hand.length === 1)) return false;
  if (f.chal && !r.challenge && !r.wd4Any && app.hand.some((x) => x.id !== c.id && !parse(x.k).wild && parse(x.k).c === pub.color)) return false;
  const power = P(me())?.power;
  return matchLocal(f, false) || (f.flex && !!power && matchLocal(f, true));
}

const sameValue = (a, b) => !!a.wild === !!b.wild && (a.num ? !!b.num && a.n === b.n : !b.num && a.s === b.s);
function comboMates(c) {
  if (!rules().multi || !myTurn() || app.pub.pile) return [];
  const f = parse(c.k);
  if (f.flex && !app.pub.stack && !matchLocal(f, false)) return [];
  return app.hand.filter((x) => x.id !== c.id && sameValue(f, parse(x.k)));
}
function comboSel() {
  if (ed().dos || !app.sel.length) return [];
  const list = app.sel.map((id) => app.hand.find((x) => x.id === id)).filter(Boolean);
  const first = list.findIndex(canPlayLocal);
  if (first < 0 || !myTurn()) return [];
  return [list[first], ...list.filter((_, i) => i !== first)];
}
const comboName = (k) => { const f = parse(k); return f.num ? String(f.n) : cardName(`w:${k.split(':')[1]}`); };

function renderHand() {
  const pub = app.pub;
  if (!pub) return;
  const hand = $('#hand');
  const list = sortHand(app.hand);
  const ids = list.map((c) => c.id);
  const turn = myTurn();
  if (!ed().dos) app.sel = comboSel().map((c) => c.id);
  const lead = !ed().dos && app.sel.length ? new Set(comboMates(app.hand.find((x) => x.id === app.sel[0])).map((x) => x.id)) : null;
  const html = list.map((c, i) => {
    const can = turn && canPlayLocal(c);
    const sel = app.sel.includes(c.id) || (app.dosPlan || []).some((pl) => pl.ids.includes(c.id));
    return `<div class="hc ${can ? 'can' : ''} ${turn && !can && !ed().dos ? 'no' : ''} ${sel ? 'sel' : ''} ${lead && !sel && lead.has(c.id) ? 'mate' : ''} ${app.priv.drawn === c.id ? 'drawn' : ''}" data-id="${c.id}" style="--hz:${i}">${cardHtml(c.k, { id: c.id, owner: true, item: pub.ed === 'kart' })}</div>`;
  }).join('') || `<p class="empty-note">${esc(t(P(me())?.fin || P(me())?.dead ? (P(me())?.dead ? 'youOut' : 'youDone') : 'noHand'))}</p>`;
  const changed = setHtml(hand, html);
  hand.classList.toggle('idle', !turn);
  if (changed) layoutFan();
  const seen = app.seenHand;
  app.seenHand = new Set(ids);
  if (!seen || !changed) return;
  const deck = rectOf($('#deckPile'));
  let k = 0;
  if (calmFx()) { if (ids.some((id) => !seen.has(id))) sfx.deal(); return; }
  for (const id of ids) {
    if (seen.has(id)) continue;
    const slot = hand.querySelector(`.hc[data-id="${id}"] .ocard`);
    if (!slot || !deck) continue;
    const r = slot.getBoundingClientRect();
    const dx = deck.left + deck.width / 2 - (r.left + r.width / 2);
    const dy = deck.top + deck.height / 2 - (r.top + r.height / 2);
    slot.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(-24deg) rotateY(180deg) scale(.7)`, opacity: 0 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) rotate(-10deg) rotateY(90deg) scale(1.1)`, opacity: 1, offset: 0.45 }, { transform: 'translate(0,-10px) rotate(2deg) scale(1.05)', opacity: 1, offset: 0.78 }, { transform: 'translate(0,2px) scale(.99)', opacity: 1, offset: 0.92 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: Math.min(k, 12) * 70, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' });
    if (k === 0) setTimeout(() => sfx.deal(), 40);
    k++;
  }
}

const near = (n) => !!app.pub.outAt && n > 0 && app.pub.outAt - n <= 3;
const held = (n) => (near(n) ? `${n} / ${app.pub.outAt - 1}` : t('nCards', { n }));

function renderDock() {
  const pub = app.pub;
  if (!pub || pub.phase === 'lobby') return;
  const m = me();
  const turn = myTurn();
  const e = ed();
  const btns = [];
  const hn = app.hand.length;
  if (turn) {
    if (e.dos) {
      if (app.dosPlan?.length && !app.sel.length) btns.push(`<button class="lc-btn primary" data-action="dossend">${esc(t('dosSendNow'))} (${app.dosPlan.length})</button><button class="lc-btn ghost" data-action="dosclear" aria-label="${esc(t('cancel'))}">${ic('x')}</button>`);
      else if (app.sel.length) btns.push(`<button class="lc-btn primary" data-action="dosgo">${esc(t('dosPlay', { n: app.sel.length }))}</button><button class="lc-btn ghost" data-action="dosclear" aria-label="${esc(t('cancel'))}">${ic('x')}</button>`);
      else if (pub.need2 === m) btns.push(`<button class="lc-btn danger" data-action="drawbtn">${esc(t('take2skip'))}</button>`);
      else if (app.priv.drawn == null) btns.push(`<button class="lc-btn" data-action="drawbtn">${esc(t('draw1'))}</button>`);
      else btns.push(`<button class="lc-btn" data-action="pass">${esc(pub.row ? t('placeRow') : t('passTurn'))}</button>`);
    } else if (app.sel.length) {
      const sel = comboSel();
      const all = comboMates(sel[0]).length + 1;
      const last = parse(sel[sel.length - 1].k);
      btns.push(`<button class="lc-btn ${sel.length > 1 ? 'primary' : ''}" data-action="combogo">${esc(t('comboPlay', { n: sel.length }))}${sel.length > 1 && !last.wild ? mark(last.c, 'in') : ''}</button>`);
      if (sel.length < all) btns.push(`<button class="lc-btn ${sel.length > 1 ? '' : 'primary'}" data-action="comboall">${esc(t('comboAll', { n: all }))}</button>`);
      btns.push(`<button class="sh-icon" data-action="dosclear" aria-label="${esc(t('cancel'))}">${ic('x')}</button>`);
    } else if (pub.stack) {
      if (pub.stack.chal) btns.push(`<button class="lc-btn danger" data-action="chal">${esc(t('challenge'))}</button>`);
      btns.push(`<button class="lc-btn primary" data-action="drawbtn">${esc(pub.stack.kind === 'h' ? t('takeHits', { n: pub.stack.amt }) : pub.stack.kind === 'u' ? t('takeUntil') : t('takeN', { n: pub.stack.amt }))}</button>`);
    } else if (pub.pile) {
      btns.push(`<button class="lc-btn" data-action="drawbtn">${esc(t('takePile', { n: pub.pile.n }))}</button>`);
    } else if (app.priv.drawn != null || pub.plays) {
      btns.push(`<button class="lc-btn" data-action="pass">${esc(pub.plays ? t('endTurn') : t('keepPass'))}</button>`);
    } else {
      btns.push(`<button class="lc-btn" data-action="drawbtn">${esc(e.launcher ? t('press1') : rules().draw === 'match' ? t('drawMatch') : t('draw1'))}</button>`);
    }
  }
  const mineUno = pub.uno && pub.uno.pid === m && !pub.uno.called;
  const mateUno = e.teams && pub.uno && !pub.uno.called && pub.uno.pid !== m && mateOf(m) === pub.uno.pid;
  const unoReady = turn && !e.dos && (hn === 2 || (hn > 2 && hn - app.sel.length === 1));
  const dosReady = turn && e.dos && hn >= 2 && hn <= 4;
  if (mineUno || mateUno || unoReady || dosReady) btns.push(`<button class="lc-btn one ${app.unoArm || mineUno || mateUno ? 'hot' : ''}" data-action="one">${esc(callWord(e.dos))}</button>`);
  const tools = [];
  const coin = P(m)?.coin;
  if (coin && turn && !e.dos) {
    tools.push(`<button class="lc-btn ghost small ${app.coinArm ? 'hot' : ''}" data-action="coinarm" title="${esc(t('coinNoMercyd'))}">${ic('coin')}×2</button>`);
    tools.push(`<button class="lc-btn ghost small" data-action="coinmercy" title="${esc(t('coinMercyd'))}">${ic('coin')}${ic('rotate')}</button>`);
  }
  tools.push(`<button class="sh-icon" data-action="sort" title="${esc(t('sort'))}">${ic('swap')}</button><button class="sh-icon" data-action="reactmenu" title="${esc(t('react'))}">${ic('laugh')}</button>`);
  const desk = isDesk();
  setHtml($('#dockTools'), desk ? '' : tools.join(''));
  setHtml($('#dockBtns'), [...btns, ...(desk ? tools : [])].join(''));
  const self = P(m);
  const close = !!self && !self.dead && pub.phase === 'play' && near(hn);
  if (close && app.nearN !== hn) toast(t('nearLimit', { n: pub.outAt - hn }));
  app.nearN = close ? hn : 0;
  setHtml($('#dockInfo'), self ? `<span class="me-chip vt ${pub.uno?.pid === m ? 'uno' : ''}" data-pid="${esc(m)}">${av(self, 'sm')}<span class="o-body"><b class="nm">${esc(rawName(self))}</b><small${near(hn) ? ' class="near"' : ''}>${esc(held(hn))}</small></span>${self.team != null ? `<b class="o-tag team t${self.team % 8}">${String.fromCharCode(65 + self.team)}</b>` : ''}${self.power != null ? `<b class="o-tag pow ${self.power ? 'on' : ''}">${ic('bolt')}</b>` : ''}</span>${app.priv.peek ? `<button class="lc-btn ghost small" data-action="peek">${ic('eye')}${esc(t('peekHand', { a: nm(app.priv.peek.of) }))}</button>` : ''}` : '');
}

const mateOf = (pid) => { const o = app.pub.order; const n = o.length; return o[(o.indexOf(pid) + n / 2) % n]; };

function placeLog() {
  let box = $('.log-slip');
  if (!box) { box = document.createElement('div'); box.className = 'log-slip'; }
  const home = isDesk() ? $('#logSlot') : $('#logPhone');
  if (box.parentElement !== home) home.appendChild(box);
  return box;
}
mountChat($('#tblChat'));
onFormFactor(() => { placeLog(); if (app.pub && app.pub.phase !== 'lobby') { renderTable(); layoutFan(); } });

function fullCard(el) {
  const k = el?.dataset.k;
  if (!k) return null;
  const d = document.createElement('div');
  d.innerHTML = cardHtml(k, { id: el.dataset.cid != null ? Number(el.dataset.cid) : null, owner: true, item: app.pub?.ed === 'kart' }) + `<p class="peek-cap">${esc(cardName(k))}<br><small>${esc(ruleText(k, app.pub?.ed))}</small></p>`;
  const w = document.createElement('div');
  w.className = 'peek-wrap';
  w.append(...d.childNodes);
  return w;
}
bindPeek(document.body, '.ocard[data-k]', { pick: fullCard, opts: () => ({ natural: true, cls: 'ol-peek', width: Math.min(300, innerWidth * 0.78) }) });

function layoutFan() {
  const hand = $('#hand');
  const hs = initHScroll(hand);
  const slots = [...hand.querySelectorAll('.hc')];
  const n = slots.length;
  if (!n) return;
  const mid = (n - 1) / 2;
  const w = slots[0].offsetWidth || 80;
  const h = slots[0].offsetHeight || 120;
  let spread = Math.min(4, 26 / Math.max(1, n));
  const room = hand.clientWidth - 28;
  let step = n > 1 ? Math.min(w + 4, (room - Math.sin(spread * mid * Math.PI / 180) * h * 2.4 - w) / (n - 1)) : 0;
  const scrolls = n > 1 && step < w * 0.58;
  if (scrolls) { step = w * 0.58; spread = 0; }
  hand.classList.toggle('scrolls', scrolls);
  slots.forEach((s, i) => {
    const d = i - mid;
    s.style.setProperty('--ml', i ? `${(step - w).toFixed(1)}px` : '0px');
    s.style.setProperty('--r', `${(d * spread).toFixed(2)}deg`);
    s.style.setProperty('--y', `${scrolls ? 0 : (Math.abs(d) * Math.abs(d) * 1.2 * spread / 5).toFixed(1)}px`);
  });
  hs?.update();
}
addEventListener('resize', () => { if (app.pub && app.pub.phase !== 'lobby') layoutFan(); });

let hurryUi = null;
function hurryTick() {
  const p = app.pub;
  if (!hurryUi) {
    const el = $('#timer');
    if (!el) return;
    hurryUi = initHurry({ mount: el.parentNode, before: el, onHurry: () => { if (isHost()) { app.host.act({ a: 'hurry' }); ui('tap'); } } });
  }
  const a = actorId();
  const can = isHost() && p && p.phase === 'play' && !p.left && a && a !== me() && !P(a)?.bot;
  if (!can) { hurryUi.update(null); return; }
  hurryUi.update(`${p.turnId}:${p.stage}`, nm(a));
}

function timerTick() {
  hurryTick();
  const p = app.pub;
  const el = $('#timer');
  if (!el) return;
  if (!p || p.phase !== 'play' || !p.left || !p.dur) { el.hidden = true; return; }
  const rem = Math.max(0, p.left - (performance.now() - app.recvAt));
  el.hidden = false;
  el.querySelector('b').textContent = Math.ceil(rem / 1000);
  el.querySelector('i').style.transform = `scaleX(${Math.min(1, rem / p.dur).toFixed(3)})`;
  const warn = rem < 6000;
  el.classList.toggle('warn', warn);
  const sec = Math.ceil(rem / 1000);
  if (warn && myTurn() && sec !== timerTick.s && sec > 0) { sfx.tick(); move(el, 'pop'); }
  timerTick.s = sec;
}
setInterval(timerTick, 500);

const word = (at, text, o = {}) => jxWord(at, text, { ...o, size: Math.min(o.size || 34, (innerWidth - 40) / ([...text].length * (/[\u3400-\u9fff]/.test(text) ? 1.05 : 0.56))) });
let slamBusy = 0;
function say(title, { ms = 1100, now = false, ...o } = {}) {
  const at = performance.now();
  const hold = now ? 0 : Math.max(0, slamBusy - at);
  if (hold > 1700) return;
  slamBusy = at + hold + ms + 180;
  setTimeout(() => { if (app.pub && app.pub.phase !== 'lobby') slam(title, { ms, ...o }); }, hold);
}

function turnCall() {
  sfx.turn();
  buzz([40, 40, 40]);
  glow($('#nowLine'), { color: GOLD });
  if (slamBusy > performance.now()) return;
  say(t('turnYou'), { color: GOLD, ms: 560, rays: false, tone: 'light' });
}

function clampRect(r) {
  const w = Math.max(20, r.width);
  const h = Math.max(20, r.height);
  return { left: Math.max(-w / 2, Math.min(innerWidth - w / 2, r.left)), top: Math.max(-h / 2, Math.min(innerHeight - h / 2, r.top)), width: w, height: h };
}
const rectOf = (el) => (el ? clampRect(el.getBoundingClientRect ? el.getBoundingClientRect() : el) : null);
function seatEl(pid) { return pid === me() ? $('.me-chip') || $('#hand') : $(`#opps [data-pid="${CSS.escape(pid)}"]`); }
function srcOf(pid) {
  if (pid === me() && app.playFrom && performance.now() - app.playFrom.at < 4000) { const r = app.playFrom.r; app.playFrom = null; return r; }
  return rectOf(seatEl(pid));
}
const discEl = () => $('#discPile .topc') || $('#discPile') || $('.piles .pile:not(.deck)') || $('#table-mid');

function flood(c) {
  const p = $('#table-mid .plate');
  if (!p) return;
  const col = colorHex(c);
  const lit = litHex(c);
  const d = discEl();
  wave(d, { color: lit, size: 400, width: 36, life: 46, squash: 0.62 });
  burst(d, { n: 30, colors: [lit, lit, GOLD], kinds: ['ember'], speed: 12, size: 9 });
  smoke(d, { n: 10, color: col, size: 60, speed: 5 });
  if (calmFx()) return;
  const f = document.createElement('i');
  f.className = 'flood';
  f.style.background = col;
  p.append(f);
  f.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.5 }, { transform: 'scale(1)', opacity: 0 }], { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => f.remove();
}

function drawFly(pid, n) {
  if (!n) return;
  const el = seatEl(pid);
  const deck = rectOf($('#deckPile'));
  move($('#deckPile'), 'pop', { ms: 260 });
  if (pid === me()) return;
  const c = Math.min(n, calmFx() ? 2 : 9);
  for (let i = 0; i < c; i++) fly(backHtml('mini'), deck, rectOf(el), { delay: i * 65, dur: 400, flip: 180, spin: i % 2 ? 30 : -30, arc: 110, onLand: () => { if (i === c - 1) { move(seatEl(pid), n > 1 ? 'hit' : 'pop'); smoke(seatEl(pid), { n: 5, size: 20 }); } } });
}

function stackHit(e) {
  const amt = Number(e.amt) || 4;
  const label = Number(e.amt) ? `+${e.amt}` : '+?';
  const el = $('.stackm') || discEl();
  const p = Math.min(1, amt / 14);
  const to = seatEl(e.to);
  sfx.stack(amt);
  move(el, 'thud', { ms: 480 });
  shake(0.3 + p * 0.7);
  wave(el, { color: RED, size: 100 + amt * 22, width: 12 + amt * 2, life: 28 + amt });
  burst(el, { n: 10 + amt * 3, kinds: ['shard', 'card', 'shard'], colors: ['#7a100c', '#2a0a08', IVORY], speed: 8 + p * 10, size: 12, gravity: 0.5 });
  sparks(el, { n: 12 + amt * 3, color: '#ff8a4a', speed: 14 + p * 12 });
  smoke(el, { n: 6 + amt, color: '#3a0e0b', size: 40 + amt * 3, speed: 4 });
  if (amt >= 4) flash('#6d0d08', 0.18 + p * 0.3, 260);
  if (amt >= 8) { sfx.boom(); boom(el, { color: RED, power: 0.5 + p * 0.7 }); }
  zap(el, to, { color: '#ff6a4a', width: 4 + p * 7 });
  setTimeout(() => { move(seatEl(e.to), 'hit'); sparks(seatEl(e.to), { n: 10 + amt, color: '#ff8a4a', speed: 12 }); smoke(seatEl(e.to), { n: 6, color: '#3a0e0b' }); }, 110);
  if (amt >= 10) say(label, { sub: nm(e.to), color: RED, ms: 800, tone: 'kill' });
  else word(wordEl(e.to), label, { color: RED, size: 40 + amt * 4 });
  if (e.to === me()) buzz([60, 30, 60]);
}

const wordEl = (pid) => (pid === me() ? $('#hand') : seatEl(pid));
function hitSeat(pid, text, { color = RED, size = 40 } = {}) {
  const el = seatEl(pid);
  move(el, 'hit');
  word(wordEl(pid), text, { color, size: pid === me() ? size * 1.5 : size });
  smoke(el, { n: 8, size: 26 });
  sparks(el, { n: 10, color: '#ff8a4a', speed: 9 });
}

function worldTurn(side) {
  sfx.flip();
  const g = $('#game');
  if (!calmFx()) g.animate([{ transform: 'perspective(1400px) rotateY(180deg) scale(.7)' }, { transform: 'perspective(1400px) rotateY(80deg) scale(.82)', offset: 0.45 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,.5,.2,1)' });
  $$('#hand .hc').forEach((h, i) => move(h.firstElementChild, 'flip', { ms: 520, delay: i * 45 }));
  const c = side ? '#c2261b' : GOLD;
  flash(side ? '#5d0906' : '#f7deb0', 0.5, 420);
  wave(null, { color: c, size: 560, width: 60, life: 50 });
  burst(null, { n: 60, colors: side ? ['#c2261b', '#ff6a3c', '#5b0c09'] : [GOLD, IVORY, '#cf8f3a'], kinds: ['ember', 'card', 'ember'], speed: 15, life: 80, gravity: side ? -0.04 : 0.3 });
  smoke(null, { n: side ? 26 : 10, color: side ? '#2a0605' : '#6b5a48', size: 120, speed: 8, life: 90 });
  shake(side ? 0.9 : 0.5);
  say(t(side ? 'tc_dark' : 'tc_light'), { art: ic(side ? 'moon' : 'sun'), color: c, ms: 1100, now: true, tone: side ? 'kill' : '' });
}

const ACT_WORD = { skip: 'stk_skip', wskip: 'stk_skip', fskip: 'stk_skip', skipall: 'stk_skipall', wskip2: 'stk_skip2', rev: 'stk_rev', wrev: 'stk_rev', frev: 'stk_rev', discall: 'stk_discall', wdiscall: 'stk_discall', trade: 'stk_swap', wswap: 'stk_swap', wfswap: 'stk_swap' };

function playLand(e, f) {
  const d = discEl();
  $$('.topc.wait').forEach((x) => x.classList.remove('wait'));
  const lit = litHex(f.wild ? e.c || 'w' : f.c);
  const many = e.num || 1;
  const heavy = (f.d || 0) * many >= 4 || many >= 4;
  sfx.play();
  move(d, 'thud', { ms: heavy ? 440 : 320 });
  wave(d, { color: lit, size: heavy ? 190 : 100, width: heavy ? 26 : 12, life: heavy ? 32 : 20, squash: 0.7 });
  smoke(d, { n: heavy ? 14 : 5, size: heavy ? 54 : 26, speed: 4 });
  sparks(d, { n: heavy ? 34 : 9, color: heavy ? '#ff8a4a' : lit, speed: heavy ? 20 : 9 });
  if (heavy) { sfx.slam(); shake(0.5 + Math.min(0.4, (f.d || 1) * many * 0.04)); flash('#6d0d08', 0.3, 260); burst(d, { n: 16, kinds: ['shard'], colors: ['#7a100c', '#1a0605', '#3a2a1c'], speed: 13, size: 11, gravity: 0.5 }); }
  else if (f.d) shake(0.24);
  if (f.wild && !heavy) sfx.wild();
  if (f.wild && e.c) flood(e.c);
  if (many > 1) { word(d, `×${many}`, { color: GOLD, size: 46 + Math.min(5, many) * 6, rise: 90 }); sparks(d, { n: 10 * many, color: GOLD, speed: 12 + many * 2 }); if (!heavy) { sfx.slam(); shake(0.3); } }
  const k = ACT_WORD[f.s];
  if (!k || (k === 'stk_rev' && many % 2 === 0)) return;
  if (k === 'stk_rev') {
    sfx.rev();
    $$('.flow').forEach((x) => move(x, 'spin', { ms: 620 }));
    wave(d, { color: STEEL, size: 260, width: 18, life: 34, squash: 0.6 });
    word(d, t(k), { color: STEEL, size: 44 });
  } else if (k.startsWith('stk_skip')) {
    sfx.skip();
    word(d, t(k), { color: RED, size: 44 });
    if (k === 'stk_skip') { let p = e.pid; for (let i = 0; i < many; i++) { p = skipped(p); if (p === e.pid) break; const v = seatEl(p); zap(d, v, { color: '#ff6a4a', width: 3 }); move(v, 'hit', { delay: i * 90 }); smoke(v, { n: 8, size: 26, delay: i * 5 }); } }
    if (k === 'stk_skipall') { shake(0.5); wave(d, { color: RED, size: 460, width: 30, life: 40, squash: 0.6 }); $$('#opps .opp').forEach((o, i) => { move(o, 'hit', { delay: i * 40 }); smoke(o, { n: 3, size: 20, delay: i * 40 }); }); }
  } else word(d, t(k), { color: GOLD, size: 44 });
}
const skipped = (pid) => nextLive(pid);

function playEvents(evs) {
  let delay = 0;
  const m = me();
  const lastPlay = evs.filter((e) => e.k === 'play').pop();
  const from = document.hidden ? evs.length : evs.length > 12 ? evs.length - 3 : 0;
  for (const [i, e] of evs.entries()) {
    const d = describe(e);
    if (d) {
      app.lines.push(d);
      if (app.lines.length > 4) app.lines.shift();
      if (i >= from && ['deflect', 'way', 'linked', 'passed', 'swap', 'teamDraw'].includes(e.k) && [e.to, e.with, e.by, e.pid, e.also].includes(m)) toast(d);
    }
    if (i < from) continue;
    const at = delay;
    const run = (f) => setTimeout(f, at);
    switch (e.k) {
      case 'play': {
        const from = srcOf(e.pid);
        const f = parse(e.card);
        if (e === lastPlay && !calmFx()) $('.topc')?.classList.add('wait');
        const big = f.wild || f.d;
        const ks = e.ks && !calmFx() ? e.ks.slice(-8, -1) : [];
        ks.forEach((k, i) => setTimeout(() => fly(cardHtml(k), from, rectOf(discEl()), { dur: 300, spin: 170 + (i % 3) * 12, flip: e.pid === m ? 0 : 360, arc: 80 + i * 10, trail: litHex(parse(k).wild ? 'w' : parse(k).c), cls: 'big', onLand: () => { const d2 = discEl(); sfx.play(); move(d2, 'thud', { ms: 200 }); sparks(d2, { n: 6 + i * 3, color: litHex(parse(k).wild ? 'w' : parse(k).c), speed: 8 + i }); } }), at + i * 120));
        delay += ks.length * 120;
        setTimeout(() => fly(cardHtml(e.card), from, rectOf(discEl()), { dur: big ? 420 : 320, spin: e.pid === m ? 176 : 188, flip: e.pid === m ? 0 : 360, arc: big ? 150 : 90, scale: big ? 1.12 : 1, trail: litHex(f.wild ? 'w' : f.c), cls: 'big', onLand: () => playLand(e, f) }), at + ks.length * 120);
        delay += 160;
        break;
      }
      case 'dosPlay':
      case 'dosMatch':
        run(() => {
          const from = srcOf(e.pid);
          const to = discEl();
          e.ks.forEach((k, i) => fly(cardHtml(k), from, rectOf(to), { delay: i * 120, spin: 180, trail: litHex(parse(k).c), onLand: () => { const at = discEl(); sfx.play(); move(at, 'thud'); smoke(at, { n: 5, size: 26 }); sparks(at, { n: 12, color: litHex(parse(k).c), speed: 9 }); } }));
          if (e.color) { setTimeout(() => flood(parse(e.on).c), 460); sfx.wild(); }
        });
        delay += 160;
        break;
      case 'draw': run(() => { drawFly(e.pid, e.num); sfx.draw(); }); break;
      case 'take': case 'until': case 'linked': case 'pileTake': case 'roul':
        run(() => {
          drawFly(e.pid, e.num || 1);
          sfx.take();
          if (!e.num) return;
          setTimeout(() => { hitSeat(e.pid, `+${e.num}`, { size: 36 + Math.min(12, e.num) * 3 }); if (e.pid === m || e.num > 5) shake(Math.min(0.9, 0.2 + e.num * 0.06)); }, 380);
        });
        delay += 180;
        break;
      case 'stack': run(() => stackHit(e)); delay += 220; break;
      case 'deflect': case 'way':
        run(() => {
          const el = seatEl(e.pid);
          sfx.rev();
          fly(ic('shield', 'shieldfx'), discEl(), el, { dur: 320, onLand: () => { wave(el, { color: STEEL, size: 130 }); sparks(el, { color: STEEL, n: 26 }); zap(el, seatEl(e.to), { color: STEEL }); setTimeout(() => move(seatEl(e.to), 'hit'), 90); word(el, t('stk_deflect'), { color: STEEL, size: 38 }); } });
        });
        delay += 240;
        break;
      case 'press':
        run(() => {
          const l = $('#deckPile');
          if (!e.num) { sfx.click(); move(l, 'hit', { ms: 260 }); smoke(l, { n: 6, size: 26 }); sparks(l, { n: 5, speed: 6 }); word(l, t('pressDud'), { color: STEEL, size: 28, ms: 800 }); return; }
          sfx.boom();
          boom(l, { color: '#ff7a2c', power: Math.min(1.1, 0.5 + e.num * 0.08) });
          burst(l, { n: 20 + e.num * 4, kinds: ['card'], colors: ['#0e3324', '#7a100c', IVORY], speed: 17, dir: -Math.PI / 2, cone: 1.4, size: 15, life: 70 });
          drawFly(e.pid, e.num);
          say(`+${e.num}`, { sub: nm(e.pid), color: '#ff7a2c', ms: 760, tone: e.num > 5 ? 'kill' : '' });
          buzz(80);
        });
        delay += 300;
        break;
      case 'flip': run(() => worldTurn(e.side)); delay += 400; break;
      case 'swap':
        run(() => {
          const a = seatEl(e.pid);
          const b = seatEl(e.with);
          for (let i = 0; i < 4; i++) { fly(backHtml('mini'), a, b, { delay: i * 60, dur: 560, spin: 200, trail: GOLD }); fly(backHtml('mini'), b, a, { delay: i * 60, dur: 560, spin: -200, arc: 40, trail: STEEL, onLand: () => { if (i === 3) [a, b].forEach((x) => { move(x, 'hit'); smoke(x, { n: 6 }); }); } }); }
          word(b, t('stk_swap'), { color: GOLD, size: 42 });
          sfx.rev();
        });
        delay += 260;
        break;
      case 'rotate':
        run(() => {
          const s = app.pub.order.filter((id) => liveP(P(id)));
          s.slice(0, 14).forEach((id, i) => fly(backHtml('mini'), seatEl(id), seatEl(nextLive(id)), { delay: i * 40, dur: 620, spin: 360 }));
          $$('.flow').forEach((x) => move(x, 'spin', { ms: 700 }));
          say(t('tc_rotate'), { art: ic('rotate'), color: STEEL, ms: 900 });
          sfx.rev();
        });
        break;
      case 'call':
        run(() => {
          const el = seatEl(e.pid);
          sfx.one();
          say(callWord(ed().dos), { sub: e.pid === m ? t(ed().dos ? 'tc_cards' : 'tc_card') : rawName(P(e.pid)), art: backHtml(), color: RED, ms: 860, rays: false, tone: 'last' });
          [0, 520].forEach((delay) => wave(el, { color: RED, size: 190, width: 20, life: 34, delay }));
          smoke(el, { n: 10, color: '#3a0e0b', size: 40 });
          move(el, 'hit', { ms: 520 });
        });
        break;
      case 'caught':
        run(() => {
          sfx.caught();
          fly(ic('hand', 'handfx'), seatEl(e.by), seatEl(e.pid), { dur: 360, arc: 60, onLand: () => { shake(0.5); sparks(seatEl(e.pid), { n: 26, color: '#ff6a4a' }); smoke(seatEl(e.pid), { n: 10 }); move(seatEl(e.pid), 'hit'); drawFly(e.pid, 2); } });
          say(t('tc_caught', { a: nm(e.pid) }), { sub: t('tc_caughtSub', { b: nm(e.by) }), color: RED, ms: 1000, art: ic('hand'), tone: 'kill' });
        });
        break;
      case 'challenge':
        run(() => {
          zap(seatEl(e.by), seatEl(e.pid), { width: 9 });
          sfx[e.guilty ? 'caught' : 'skip']();
          move(seatEl(e.guilty ? e.by : e.pid), 'hit');
          say(t(e.guilty ? 'tc_guilty' : 'tc_clean'), { sub: t(e.guilty ? 'tc_guiltySub' : 'tc_cleanSub', { a: nm(e.by), b: nm(e.pid) }), art: ic(e.guilty ? 'eye' : 'shield'), color: e.guilty ? RED : JADE, ms: 1100 });
        });
        break;
      case 'mercy':
        run(() => {
          const el = seatEl(e.pid);
          sfx.dead();
          boom(el, { color: '#8e1f23', power: 0.8 });
          smoke(el, { n: 30, color: '#141010', size: 90, speed: 5, life: 110, rise: -0.09 });
          burst(el, { n: 30, kinds: ['card', 'shard'], colors: ['#1a1512', '#3a0e0b', '#0e3324'], speed: 12, life: 90, gravity: 0.4 });
          say(t('tc_mercy', { a: nm(e.pid) }), { sub: e.cap ? t('overSub', { n: e.num, m: e.cap }) : t('tc_mercySub', { n: e.num }), art: ic('skull'), color: RED, ms: 1400, tone: 'kill' });
          if (e.pid === m) buzz([200, 80, 300]);
        });
        break;
      case 'out':
        run(() => { const el = seatEl(e.pid); sfx.wild(); move(el, 'pop'); burst(el, { n: 34, kinds: ['leaf', 'ember', 'card'], colors: [GOLD, IVORY, '#cf8f3a'], speed: 11 }); wave(el, { color: GOLD, size: 170 }); word(el, t('l_out', { a: nm(e.pid) }), { color: GOLD, size: 32 }); });
        break;
      case 'again': case 'x2': case 'power': run(() => { const el = seatEl(e.pid); move(el, 'pop'); wave(el, { color: e.k === 'power' && !e.on ? RED : JADE, size: 90, width: 10 }); sfx.pop(); }); break;
      case 'allflip': run(() => { $$('#opps .opp').forEach((o, i) => { move(o, 'flip', { delay: i * 50 }); sparks(o, { n: 6, delay: i * 50 }); }); sfx.wild(); }); break;
      case 'discall': case 'discnum': case 'shed':
        run(() => { stream(seatEl(e.pid), discEl(), { n: Math.min(12, e.num || 1), kind: 'card', color: e.c ? litHex(e.c) : GOLD, dur: 420, gap: 45, onHit: (i, last) => { sfx.play(); if (last) { move(discEl(), 'thud'); wave(discEl(), { color: e.c ? litHex(e.c) : IVORY, size: 170 }); } } }); });
        break;
      case 'coin': run(() => { const el = seatEl(e.pid); fly(ic('coin', 'coinfx'), el, discEl(), { flip: 720, arc: 160, onLand: () => { sparks(discEl(), { n: 22 }); move(discEl(), 'thud'); sfx.coin(); } }); }); break;
      case 'spin': run(() => spinWheel(e)); delay += 1350; break;
      case 'team': run(() => { zap(seatEl(e.pid), seatEl(e.to), { color: GOLD }); move(seatEl(e.to), 'pop'); sparks(seatEl(e.to), { n: 12 }); sfx.wild(); }); break;
      case 'teamDraw': run(() => { [e.pid, e.also].forEach((id) => { drawFly(id, e.num || 2); hitSeat(id, `+${e.num || 2}`); }); sfx.take(); }); break;
      case 'passed': run(() => { for (let i = 0; i < Math.min(4, e.num); i++) fly(backHtml('mini'), seatEl(e.pid), seatEl(e.to), { delay: i * 70, spin: 90 }); sfx.draw(); }); break;
      case 'link': run(() => { const a = seatEl(e.a); const b = seatEl(e.b); zap(a, b, { color: STEEL, width: 10 }); [a, b].forEach((x) => { move(x, 'hit'); wave(x, { color: STEEL, size: 100 }); sparks(x, { n: 10, color: STEEL }); }); word(b, t('tc_link'), { color: STEEL }); sfx.skip(); }); break;
      case 'item': run(() => itemFx(e)); break;
      case 'robo': run(() => { sfx.slam(); shake(0.35); say(t('tc_robo'), { sub: roboName(e.e), art: ic('robot'), color: STEEL, ms: 1200 }); }); break;
      case 'final': run(() => { sfx.boom(); boom(discEl(), { color: RED, power: 1.1 }); say(t('tc_final', { n: e.num }), { art: ic('skull'), color: RED, tone: 'kill' }); }); break;
      case 'sudden': run(() => { sfx.boom(); boom(discEl(), { color: RED, power: 1.1 }); $$('#opps .opp').slice(0, 12).forEach((o) => stream($('#deckPile'), o, { n: 4, kind: 'card', color: '#7a100c' })); say(t('tc_sudden'), { art: ic('skull'), color: RED, tone: 'kill' }); }); break;
      case 'liar': run(() => { zap(seatEl(e.pid), seatEl(e.by)); sfx[e.honest ? 'pop' : 'caught'](); hitSeat(e.honest ? e.pid : e.by, '+1'); say(t(e.honest ? 'tc_liarTrue' : 'tc_liarLie', { a: nm(e.by) }), { sub: cn(e.real), art: cardHtml(e.real), color: e.honest ? JADE : RED }); }); break;
      case 'duelEnd': run(() => { if (e.loser) { sfx.slam(); hitSeat(e.loser, `+${e.num}`); drawFly(e.loser, e.num); } say(e.loser ? t('tc_duelLose', { a: nm(e.loser) }) : t('l_duelNone'), { sub: e.loser ? `+${e.num}` : '', art: signArt('show'), color: '#ff7a2c', ms: 1000 }); }); break;
      case 'pointEnd': run(() => { sfx.slam(); shake(0.3); $$('#opps .opp').forEach((o, i) => move(o, 'hit', { delay: i * 40 })); }); break;
      case 'rule': run(() => { sfx.wild(); say(t('tc_rule', { v: e.v }), { sub: houseRule(e.rule), art: signArt('quill'), color: GOLD }); }); break;
      case 'raceEnd': run(() => (e.losers || []).forEach((id) => { hitSeat(id, '+1'); drawFly(id, 1); })); break;
      case 'dareGo': run(() => { sfx.wild(); sparks(seatEl(e.pid), { n: 20 }); wave(seatEl(e.pid), { color: RED, size: 150 }); move(seatEl(e.pid), 'pop'); }); break;
      case 'dareEnd': run(() => { if (e.ok) { sfx.wild(); burst(seatEl(e.pid), { n: 34, kinds: ['leaf', 'ember'], colors: [GOLD, IVORY] }); } else { sfx.caught(); hitSeat(e.pid, '+2'); drawFly(e.pid, 2); } }); break;
      case 'reshuffle': run(() => { move($('#deckPile'), 'spin', { ms: 700 }); burst($('#deckPile'), { n: 24, kinds: ['card'], colors: ['#0e3324', IVORY], speed: 8 }); sfx.deal(); }); break;
      case 'allDraw': run(() => { for (const p of app.pub.players) if (p.id !== e.pid && liveP(p)) drawFly(p.id, Math.min(2, e.num)); sfx.take(); say(t('tc_allDraw', { n: e.num }), { art: cardHtml(e.num > 1 ? 'w:down2' : 'w:down1'), color: '#5493dc', ms: 900 }); }); break;
      case 'ohana': run(() => { sfx.slam(); shake(0.3); say(t('tc_ohana'), { art: signArt('four'), color: GOLD }); }); break;
      case 'pile': run(() => { flood(e.c); say(t('tc_pile'), { sub: colName(e.c), art: signArt('pile'), color: litHex(e.c), ms: 900 }); }); break;
      case 'rowAdd': run(() => { e.ks.forEach((k, i) => fly(cardHtml(k), seatEl(e.pid), $('.row') || discEl(), { delay: i * 90, spin: 180, onLand: () => sfx.play() })); }); break;
      case 'color': run(() => flood(e.c)); break;
      case 'timeout': case 'hurry': run(() => { if (e.pid) { move(seatEl(e.pid), 'hit'); wave(seatEl(e.pid), { color: RED, size: 90, width: 10 }); sfx.tick(); } }); break;
      default: break;
    }
    delay += 110;
    if (delay > 1600) delay = 1600;
  }
  const last = evs[evs.length - 1];
  const turnEv = app.pub.phase === 'play' && actorId() === m && (app._turnSeen !== app.pub.turnId);
  if (turnEv && app.pub.stage === 'act' && app.pub.turn === m) {
    app._turnSeen = app.pub.turnId;
    if (!last || last.pid !== m) setTimeout(() => { if (myTurn()) turnCall(); }, Math.min(delay, 900));
  }
  setHtml($('.log-slip'), app.lines.map((l) => `<p>${esc(l)}</p>`).join(''));
}

function itemFx(e) {
  const el = seatEl(e.pid);
  const others = $$('#opps .opp').filter((o) => o.dataset.pid !== e.pid);
  if (e.item === 'bomb') { sfx.boom(); boom(el, { power: 0.9 }); others.forEach((o) => move(o, 'hit')); }
  if (e.item === 'lightning') { others.slice(0, 10).forEach((o) => { zap(discEl(), o, { color: '#bfd8f0', width: 6 }); setTimeout(() => move(o, 'hit'), 80); }); flash('#dce9f7', 0.45); shake(0.5); sfx.slam(); }
  if (e.item === 'mushroom') { move(el, 'pop'); sparks(el, { n: 40, color: '#7fb7f0', speed: 22 }); smoke(el, { n: 14, color: '#5a6672' }); sfx.wild(); }
  if (e.item === 'banana') { smoke(el, { n: 18, color: '#0b0a0a', size: 60 }); move(el, 'hit'); sfx.skip(); }
  if (e.item === 'shell') { zap(discEl(), el, { color: '#ff6a4a', width: 8 }); wave(el, { color: RED, size: 150 }); sparks(el, { n: 26, color: '#ff8a4a' }); move(el, 'hit'); sfx.slam(); }
  say(itemName(e.item), { sub: t('itemd_' + e.item), art: `<span class="item-art">${itemIcon(e.item)}</span>`, color: '#ff7a2c', ms: 1200 });
}

const WHEEL_COLS = ['#8e1f23', '#1b4a82', '#17694c', '#8a5f16', '#16110d', '#0d5f62', '#8a3a0b', '#4a2a7d', '#2b2f36', '#74193f'];
function spinWheel(e) {
  const list = e.wheel === '2005' ? WHEEL_2005 : WHEEL_2024;
  const i = list.indexOf(e.res);
  const segs = list.map((r, k) => `<span style="--k:${k};--n:${list.length}"><b>${esc(wheelName(r))}</b></span>`).join('');
  const box = document.createElement('div');
  box.className = 'wheel-pop';
  box.innerHTML = `<div class="wheel" style="--n:${list.length};background:conic-gradient(${WHEEL_COLS.slice(0, list.length).map((c, k) => `${c} ${k * 100 / list.length}% ${(k + 1) * 100 / list.length}%`).join(',')})">${segs}</div><i class="wheel-pin"></i>`;
  document.body.appendChild(box);
  const w = box.querySelector('.wheel');
  const turns = 4 * 360 + (360 - (i + 0.5) * (360 / list.length));
  if (!calmFx()) w.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${turns}deg)` }], { duration: 1100, easing: 'cubic-bezier(.15,.7,.2,1)', fill: 'forwards' });
  else w.style.transform = `rotate(${turns}deg)`;
  let ticks = 0;
  const iv = setInterval(() => { sfx.tick(); if (++ticks > 9) clearInterval(iv); }, 110);
  setTimeout(() => {
    sfx.wild();
    sparks(box, { n: 50, speed: 20 });
    shake(0.35);
    wave(box, { color: GOLD, size: 240 });
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 160, fill: 'both' }).onfinish = () => box.remove();
    say(wheelName(e.res), { sub: nm(e.pid), color: GOLD, ms: 1000, now: true });
  }, 1100);
}

function pickList(title, items, cb, { sub = '', tag = null, lock = false, cancel = true } = {}) {
  const card = modal(`<h2>${esc(title)}</h2>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}<div class="pick-list">${items.map((it, i) => `<button class="pick ${it.cls || ''}" style="${it.st || ''}" data-i="${i}" ${it.disabled ? 'disabled' : ''}>${it.html}</button>`).join('')}</div>${cancel ? `<div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('cancel'))}</button></div>` : ''}`, { wide: items.length > 4, tag, lock });
  card.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { const it = items[Number(b.dataset.i)]; closeModal(); ui('tap'); cb(it.v); }));
}

function colorPick(title, cb, opt = {}) {
  const cs = activeColors();
  pickList(title, cs.map((c) => ({ v: c, cls: 'colorpick', st: `--cc:${colorHex(c)}`, html: `<span class="swatch">${mark(c)}</span><b>${esc(colName(c))}</b><small>${esc(t('youHave', { n: app.hand.filter((x) => parse(x.k).c === c).length }))}</small>` })), cb, opt);
}

function targetPick(title, cb, { filter = (p) => p.id !== me(), self = false, opt = {} } = {}) {
  const list = app.pub.order.map(P).filter((p) => p && liveP(p) && (self || p.id !== me()) && filter(p));
  if (!list.length) { toast(t('nobody')); return; }
  pickList(title, list.map((p) => ({ v: p.id, html: `${av(p, 'sm')}<span class="tg-t"><b>${esc(rawName(p))}</b><small>${esc(t('nCards', { n: p.n }))}</small></span>` })), cb, opt);
}

function comboTap(c) {
  const i = app.sel.indexOf(c.id);
  if (i >= 0) app.sel.splice(i, 1);
  else if (app.sel.length && comboMates(app.hand.find((x) => x.id === app.sel[0])).some((x) => x.id === c.id)) app.sel.push(c.id);
  else if (canPlayLocal(c) && comboMates(c).length) app.sel = [c.id];
  else return false;
  ui('tap');
  renderHand();
  renderDock();
  return true;
}

function comboAll() {
  const lead = comboSel()[0];
  if (!lead) return;
  const rest = comboMates(lead);
  const bulk = app.hand.filter((x) => x.id !== lead.id && !rest.includes(x)).map((x) => parse(x.k));
  const weight = (x) => bulk.filter((f) => !f.wild && f.c === parse(x.k).c).length;
  const add = rest.filter((x) => !app.sel.includes(x.id)).sort((a, b) => weight(a) - weight(b));
  app.sel = [...app.sel, ...add.map((x) => x.id)];
  renderHand();
  comboGo();
}

function comboGo() {
  const sel = comboSel();
  if (!sel.length) return;
  playCard(sel[0].id, $(`#hand .hc[data-id="${sel[sel.length - 1].id}"] .ocard`), sel.map((c) => c.id));
}

function playCard(id, el, combo = null) {
  const c = app.hand.find((x) => x.id === id);
  if (!c) return;
  const count = combo ? combo.length : 1;
  const pub = app.pub;
  const e = ed();
  const r = rules();
  if (!myTurn()) { openCardPeek(el); return; }
  if (!combo && comboTap(c)) return;
  if (!canPlayLocal(c)) { sfx.bad(); move(el, 'hit', { ms: 300 }); toast(app.priv.drawn != null && c.id !== app.priv.drawn ? t('err_only_drawn') : t('cantPlay')); return; }
  const real = parse(c.k);
  const o = count > 1 ? { id, ids: combo } : { id };
  const go = () => {
    if (app.hand.length - count === 1 && app.unoArm) o.uno = true;
    if (app.coinArm && (parse(o.claim || c.k).d)) o.coin = 'nomercy';
    if (el?.isConnected) app.playFrom = { r: rectOf(el), at: performance.now() };
    const err = act('play', o);
    if (!err) { app.unoArm = false; app.sel = []; if (o.coin) app.coinArm = false; }
  };
  const after = (f) => {
    const steps = [];
    const flexSide = o.side === 'flex';
    if ((f.wild || flexSide) && !f.nocolor && !(e.allWild && !f.wild)) steps.push((next) => (e.allWild ? next() : colorPick(t('pickColor2'), (v) => { o.color = v; next(); })));
    if (e.allWild && f.wild) steps.unshift((next) => { o.color = pub.color || 'r'; next(); });
    const needT = app.hand.length > count && (f.target || (r.sevenO && f.num && f.n === 7) || (flexSide && ['fwtd2', 'fwd4'].includes(f.s)));
    if (f.s === 'way') steps.push((next) => targetPick(t('pickWay'), (v) => { o.target = v; next(); }));
    else if (f.s === 'wlink') steps.push((next) => targetPick(t('pickLink1'), (a) => targetPick(t('pickLink2'), (b) => { o.targets = [a, b]; next(); }, { self: true, filter: (p) => p.id !== a }), { self: true }));
    else if (needT) steps.push((next) => targetPick(f.num ? t('pickSwap') : t('pickTarget', { c: cn(o.claim || c.k) }), (v) => { o.target = v; next(); }));
    const run = (i) => (i >= steps.length ? go() : steps[i](() => run(i + 1)));
    run(0);
  };
  if (e.liars && real.x === 'l') { liarPick(c, (claim) => { o.claim = claim; after(parse(claim)); }); return; }
  if (count === 1 && real.flex && P(me())?.power && !pub.stack) {
    const reg = matchLocal(real, false);
    const flex = matchLocal(real, true);
    if (reg && flex) {
      pickList(t('flexQ'), [
        { v: 'reg', html: `<b>${esc(t('flexReg'))}</b><small>${esc(ruleText(c.k, pub.ed))}</small>` },
        { v: 'flex', html: `<b>${ic('bolt')} ${esc(t('flexFlex'))}</b><small>${esc(t('flexd_' + real.s))}</small>` },
      ], (v) => { if (v === 'flex') o.side = 'flex'; after(real); });
      return;
    }
    if (flex && !reg) o.side = 'flex';
  }
  after(real);
}

function liarPick(c, cb) {
  const honest = c.k.split(':').slice(0, 2).join(':');
  const cs = activeColors();
  const syms = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', 'd2'];
  const card = modal(`<h2>${esc(t('liarTitle'))}</h2><p class="muted">${esc(t('liarHint'))}</p>
    <div class="liar-real">${cardHtml(c.k, { owner: true })}<button class="lc-btn primary" data-claim="${esc(honest)}">${esc(t('liarTruth', { c: cn(honest) }))}</button></div>
    <div class="claim-grid">${cs.map((col) => syms.map((s) => `<button class="claim" data-claim="${col}:${s}">${cardHtml(`${col}:${s}`, { mini: true })}</button>`).join('')).join('')}<button class="claim" data-claim="w:wild">${cardHtml('w:wild', { mini: true })}</button><button class="claim" data-claim="w:wd4">${cardHtml('w:wd4', { mini: true })}</button></div>
    <div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('cancel'))}</button></div>`, { wide: true, tag: 'liar' });
  card.querySelectorAll('[data-claim]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.claim;
    const cf = parse(k);
    const okL = (() => { const pub = app.pub; if (pub.stack) return stackOkLocal(cf); if (pub.pile) return cf.wild || cf.c === pub.pile.color; return matchLocal(cf, false); })();
    if (!okL) { sfx.bad(); toast(t('claimNo')); return; }
    closeModal();
    cb(k);
  }));
}

function openCardPeek(el) {
  const c = el?.closest('.hc')?.querySelector('.ocard');
  if (!c) return;
  const w = fullCard(c);
  if (w) openPeek(w, { natural: true, cls: 'ol-peek', width: Math.min(300, innerWidth * 0.78) });
}

function dosToggle(id) {
  if (!myTurn() || (app.dosPlan || []).some((pl) => pl.ids.includes(id))) return;
  const drawn = app.priv.drawn;
  if (drawn != null && !rules().drawPlay && id !== drawn && !app.sel.includes(drawn) && !(app.dosPlan || []).some((pl) => pl.ids.includes(drawn)) && app.sel.length) { toast(t('err_only_drawn')); return; }
  const i = app.sel.indexOf(id);
  if (i >= 0) app.sel.splice(i, 1);
  else if (app.sel.length < 2) app.sel.push(id);
  else { app.sel = [id]; }
  ui('tap');
  renderHand();
  renderDock();
  renderCenter();
}

function dosPlace(pileIdx) {
  const pub = app.pub;
  if (!myTurn() || !app.sel.length) { if (myTurn()) toast(t('dosPickFirst')); return; }
  const cards = app.sel.map((id) => app.hand.find((x) => x.id === id)).filter(Boolean);
  const plan = { p: pileIdx, ids: cards.map((c) => c.id), as: cards.map(() => ({})) };
  const steps = [];
  cards.forEach((c, i) => {
    const f = parse(c.k);
    if (f.s === 'wdos' || f.s === 'wplay2') steps.push((next) => colorPick(t('pickColorDos'), (v) => { plan.as[i].c = v; next(); }));
    if (f.s === 'wnum') steps.push((next) => numberPick(t('pickNumber'), 1, 10, (v) => { plan.as[i].n = v; next(); }));
  });
  if (pub.row) {
    const rf = parse(pub.row[pileIdx]);
    if (rf.s === 'wnum') steps.push((next) => numberPick(t('pickRowNumber'), 1, 10, (v) => { plan.rn = v; next(); }));
  }
  const run = (i) => {
    if (i < steps.length) { steps[i](() => run(i + 1)); return; }
    app.dosPlan = (app.dosPlan || []).filter((p) => p.p !== pileIdx);
    app.dosPlan.push(plan);
    app.sel = [];
    const used = new Set(app.dosPlan.flatMap((p) => p.ids));
    const room = pub.row ? pub.row.length : 2;
    const moreHand = app.hand.some((x) => !used.has(x.id));
    if (app.dosPlan.length < room && moreHand) {
      toast(t('dosQueued', { n: app.dosPlan.length }));
      renderDock();
      renderHand();
      dosAsk();
      return;
    }
    dosSend();
  };
  run(0);
}

function dosAsk() {
  pickList(t('dosMore'), [{ v: 'send', html: `<b>${esc(t('dosSendNow'))}</b>` }, { v: 'more', html: `<b>${esc(t('dosAddMore'))}</b><small>${esc(t('dosAddMored'))}</small>` }], (v) => { if (v === 'send') dosSend(); }, { cancel: false });
}

function dosSend() {
  const plays = app.dosPlan || [];
  app.dosPlan = [];
  if (!plays.length) return;
  const used = plays.reduce((a, p) => a + p.ids.length, 0);
  const left = app.hand.length - used;
  const err = act('dos', { plays, uno: left > 0 && left <= 2 && app.unoArm });
  if (!err) app.unoArm = false;
  renderDock();
}

function numberPick(title, lo, hi, cb, opt = {}) {
  const items = [];
  for (let v = lo; v <= hi; v++) items.push({ v, cls: 'numpick', html: `<b>${v}</b>` });
  pickList(title, items, cb, opt);
}

function stagePrompts() {
  const pub = app.pub;
  if (!pub) return;
  const tag = modalTag();
  const m = me();
  const pd = pub.pend;
  const st = pub.phase === 'play' ? pub.stage : null;
  const key = st && st !== 'act' ? `st:${st}:${pub.turnId}` : null;
  const stageTag = tag && tag.startsWith('st:');
  if (st !== app.shut) app.shut = null;
  if (!key) { if (stageTag) closeModal(); return; }
  if (modes.on && (st === 'vote' ? pd.pid === m || app.priv.voted : st === 'point' && app.priv.pointed)) { if (stageTag) closeModal(); return; }
  if (key === app.answered && !stageTag && !['race', 'vote', 'point', 'duel'].includes(st)) return;
  if (tag === key) { refreshStage(); return; }
  if (tag && !stageTag && !['menu', 'rules', 'board'].includes(tag)) return;
  if (tag && tag.startsWith(`st:${st}:`) && ['race', 'vote', 'point', 'duel', 'pass', 'lchal'].includes(st)) { app.modal.tag = key; refreshStage(); return; }
  const mine = P(m);
  const isLive = liveP(mine);
  switch (st) {
    case 'choose':
      if (pd.pid !== m) { if (stageTag) closeModal(); return; }
      openChoose(key);
      return;
    case 'press':
      if (pd.pid !== m) { if (stageTag) closeModal(); return; }
      openStageSheet(key, `<div class="press-box"><h2>${esc(t('pressTitle'))}</h2><p class="muted">${esc(pd.mode === 'fire' ? t('pressFire') : t('pressN', { n: pd.left }))}</p><button class="press-btn" data-st="press"><span>${esc(t('press'))}</span></button></div>`, { lock: true });
      return;
    case 'spin':
      if (pd.pid !== m) { if (stageTag) closeModal(); return; }
      openStageSheet(key, `<div class="press-box"><h2>${esc(t('spinTitle'))}</h2><p class="muted">${esc(t(pd.wheel === '2005' ? 'spinNext' : 'spinMine'))}</p><button class="press-btn spin" data-st="spin"><span>${esc(t('spin'))}</span></button></div>`, { lock: true });
      return;
    case 'race':
      if (!isLive) return;
      openStageSheet(key, raceHtml(), { lock: true });
      return;
    case 'vote':
      if (pd.pid === m ? app.shut : !isLive) return;
      openStageSheet(key, voteHtml(), { lock: pd.pid !== m });
      return;
    case 'point':
      if (!isLive) return;
      openStageSheet(key, pointHtml(), { lock: true });
      return;
    case 'duel':
      if ((!isLive || app.shut) && pd.a !== m && pd.b !== m) return;
      openStageSheet(key, duelHtml());
      return;
    case 'pass':
      if (!pd.need[m] || pd.done.includes(m)) { if (stageTag) closeModal(); return; }
      openPassSheet(key, pd.need[m]);
      return;
    case 'lchal':
      if (pd.step === 'put' && pd.need.includes(m) && !pd.done.includes(m)) { openLput(key); return; }
      if (pd.step === 'pick' && pd.by === m) { openLpick(key); return; }
      if (stageTag) closeModal();
      return;
    default:
  }
}

function openStageSheet(key, html, { lock = false } = {}) {
  const card = modal(`<div class="stage-box" id="stageBox">${html}</div>`, { tag: key, lock, cls: 'stage-sheet' });
  return card;
}

function refreshStage() {
  const pub = app.pub;
  const box = $('#stageBox');
  if (!box) return;
  const st = pub.stage;
  if (st === 'race') setHtml(box, raceHtml());
  if (st === 'vote') setHtml(box, voteHtml());
  if (st === 'point') setHtml(box, pointHtml());
  if (st === 'duel') setHtml(box, duelHtml());
  if (st === 'press') { const p = box.querySelector('.muted'); if (p) p.textContent = pub.pend.mode === 'fire' ? t('pressFire') : t('pressN', { n: pub.pend.left }); }
}

function raceHtml() {
  const pd = app.pub.pend;
  const done = pd.done.includes(me());
  const live = app.pub.players.filter(liveP);
  return `<h2>${esc(pd.spin ? t('unoSpinT') : t('raceT', { v: pd.n }))}</h2>${pd.spin ? '' : `<p class="rule-big">${esc(houseRule(pd.rule))}</p>`}
    <button class="press-btn race ${done ? 'done' : ''}" data-st="tap" ${done ? 'disabled' : ''}><span>${esc(done ? t('raceDone') : pd.spin ? t('shout') : t('didIt'))}</span></button>
    <div class="race-row">${live.map((p) => `<span class="${pd.done.includes(p.id) ? 'ok' : ''}">${av(p, 'xs')}</span>`).join('')}</div>`;
}

function voteHtml() {
  const pd = app.pub.pend;
  const meV = app.priv.voted;
  const mine = pd.pid === me();
  return `<h2>${esc(t('dareT', { a: nm(pd.pid) }))}</h2><p class="rule-big">${esc(dareText(pd.dare, app.pub.settings.opt.list))}</p>
    ${mine ? `<p class="muted">${esc(t('dareDoIt'))}</p>` : meV ? `<p class="muted">${esc(t('voted'))}</p>` : `<div class="sh-actions"><button class="lc-btn primary big" data-st="vote" data-v="ok">${ic('check')}${esc(t('dareOk'))}</button><button class="lc-btn danger big" data-st="vote" data-v="no">${ic('x')}${esc(t('dareNo'))}</button></div>`}
    <p class="muted">${ic('check')} ${pd.ok} &nbsp; ${ic('x')} ${pd.no}</p>`;
}

function pointHtml() {
  const pd = app.pub.pend;
  const mine = app.priv.pointed;
  const list = app.pub.order.map(P).filter((p) => p && liveP(p) && p.id !== me());
  return `<h2>${esc(t('pointT'))}</h2><p class="muted">${esc(mine ? t('pointed', { a: nm(mine) }) : t('pointHint'))}</p>
    <div class="pick-list">${list.map((p) => `<button class="pick ${mine === p.id ? 'sel' : ''}" data-st="point" data-v="${esc(p.id)}" ${mine ? 'disabled' : ''}>${av(p, 'sm')}<span class="tg-t"><b>${esc(rawName(p))}</b><small>${esc(t('nCards', { n: p.n }))}</small></span></button>`).join('')}</div>
    <p class="muted">${esc(t('pointDone', { n: pd.done.length }))}</p>`;
}

function duelHtml() {
  const pd = app.pub.pend;
  const mine = pd.a === me() || pd.b === me();
  const goLeft = pd.go - (performance.now() - app.recvAt);
  const go = goLeft <= 0;
  if (!go) setTimeout(() => { if (app.pub?.stage === 'duel') refreshStage(); }, Math.max(60, goLeft + 20));
  return `<h2>${esc(t('duelT'))}</h2><div class="duel-vs">${av(P(pd.a), 'big')}<b>VS</b>${av(P(pd.b), 'big')}</div><p class="muted">${esc(t('duelStake', { n: pd.n }))}</p>
    ${mine ? `<button class="press-btn duel ${go ? 'go' : 'wait'}" data-st="tap" ${pd.done.includes(me()) ? 'disabled' : ''}><span>${esc(go ? t('duelGo') : t('duelWait'))}</span></button>` : `<p class="rule-big">${esc(go ? t('duelGo') : t('duelWait'))}</p>`}`;
}

function openChoose(key) {
  const pd = app.pub.pend;
  const lock = { tag: key, lock: true, cancel: false };
  switch (pd.kind) {
    case 'color': colorPick(pd.why === 'roul' ? t('roulPick') : pd.why === 'spinDraw' ? t('spinDrawPick') : pd.why === 'spinDisc' ? t('spinDiscPick') : t('pickColor2'), (v) => act('choose', { kind: 'color', v }), lock); return;
    case 'target': targetPick(pd.why === 'shell' ? t('shellPick') : t('pickSwap'), (v) => act('choose', { kind: 'target', v }), { opt: lock }); return;
    case 'number': numberPick(t('pickDiscNum'), 0, 9, (v) => act('choose', { kind: 'number', v }), lock); return;
    case 'cards': cardsPick(key, pd); return;
    case 'dare': {
      const card = modal(`<h2>${esc(t('dareFor'))}</h2><p class="rule-big">${esc(dareText(pd.dare, app.pub.settings.opt.list))}</p><div class="sh-actions"><button class="lc-btn primary big" data-v="dare">${esc(t('dareGo'))}</button><button class="lc-btn ghost big" data-v="draw">${esc(t('dareDraw'))}</button></div>`, { tag: key, lock: true });
      card.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { closeModal(); act('choose', { kind: 'dare', v: b.dataset.v }); }));
      return;
    }
    case 'rule': ruleSheet(key, pd); return;
    default:
  }
}

function cardsPick(key, pd) {
  const n = Math.min(pd.n, app.hand.length);
  const sel = new Set();
  const title = { almost: t('almostT', { n }), unoSpin: t('unoSpinPick'), rowAdd: t('rowAddT', { n }) }[pd.why] || t('pickCards', { n });
  const card = modal(`<h2>${esc(title)}</h2><div class="pay-list">${sortHand(app.hand).map((c) => `<button class="pay-item" data-id="${c.id}">${cardHtml(c.k, { mini: true, owner: true })}</button>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" id="cardsGo" disabled>${esc(t('confirm'))}</button></div>`, { tag: key, lock: true, wide: true });
  const upd = () => { card.querySelectorAll('.pay-item').forEach((b) => b.classList.toggle('on', sel.has(Number(b.dataset.id)))); card.querySelector('#cardsGo').disabled = sel.size !== n; };
  card.querySelectorAll('.pay-item').forEach((b) => b.addEventListener('click', () => { const id = Number(b.dataset.id); if (sel.has(id)) sel.delete(id); else if (sel.size < n) sel.add(id); else if (n === 1) { sel.clear(); sel.add(id); } ui('tap'); upd(); }));
  card.querySelector('#cardsGo').addEventListener('click', () => { closeModal(); act('choose', { kind: 'cards', v: [...sel] }); });
}

function openPassSheet(key, need) {
  const n = Math.min(need.n, app.hand.length);
  const sel = new Set();
  const card = modal(`<h2>${esc(t('passT', { n, b: nm(need.to) }))}</h2><p class="muted">${esc(t('passHint'))}</p><div class="pay-list">${sortHand(app.hand).map((c) => `<button class="pay-item" data-id="${c.id}">${cardHtml(c.k, { mini: true, owner: true })}</button>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" id="passGo" disabled>${esc(t('passGo'))}</button></div>`, { tag: key, lock: true, wide: true });
  const upd = () => { card.querySelectorAll('.pay-item').forEach((b) => b.classList.toggle('on', sel.has(Number(b.dataset.id)))); card.querySelector('#passGo').disabled = sel.size !== n; };
  card.querySelectorAll('.pay-item').forEach((b) => b.addEventListener('click', () => { const id = Number(b.dataset.id); if (sel.has(id)) sel.delete(id); else if (sel.size < n) sel.add(id); ui('tap'); upd(); }));
  card.querySelector('#passGo').addEventListener('click', () => { closeModal(); act('pass2', { ids: [...sel] }); });
}

function openLput(key) {
  const pd = app.pub.pend;
  let pick = null;
  const card = modal(`<h2>${esc(t('lputT', { col: colName(pd.color) }))}</h2><p class="muted">${esc(t('lputHint'))}</p><div class="pay-list">${sortHand(app.hand).map((c) => `<button class="pay-item" data-id="${c.id}">${cardHtml(c.k, { mini: true, owner: true })}</button>`).join('')}</div><h3 class="set-h">${esc(t('lclaim', { col: colName(pd.color) }))}</h3><div class="pick-list nums">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => `<button class="pick numpick" data-n="${v}" disabled><b>${v}</b></button>`).join('')}</div>`, { tag: key, lock: true, wide: true });
  card.querySelectorAll('.pay-item').forEach((b) => b.addEventListener('click', () => { pick = Number(b.dataset.id); card.querySelectorAll('.pay-item').forEach((x) => x.classList.toggle('on', x === b)); card.querySelectorAll('[data-n]').forEach((x) => { x.disabled = false; }); ui('tap'); }));
  card.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => { if (pick == null) return; closeModal(); act('lput', { id: pick, n: Number(b.dataset.n) }); }));
}

function openLpick(key) {
  const pd = app.pub.pend;
  const sel = new Set();
  const list = Object.entries(pd.claims || {});
  const card = modal(`<h2>${esc(t('lpickT'))}</h2><p class="muted">${esc(t('lpickHint'))}</p><div class="pick-list">${list.map(([pid, claim]) => `<button class="pick" data-pid="${esc(pid)}">${av(P(pid), 'sm')}<span class="tg-t"><b>${esc(nm(pid))}</b><small>${esc(t('claims', { c: cn(claim) }))}</small></span></button>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" id="lpGo">${esc(t('lpickGo'))}</button></div>`, { tag: key, lock: true, wide: true });
  card.querySelectorAll('[data-pid]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.pid; if (sel.has(id)) sel.delete(id); else sel.add(id); b.classList.toggle('sel', sel.has(id)); ui('tap'); card.querySelector('#lpGo').textContent = sel.size ? t('lpickGoN', { n: sel.size }) : t('lpickGo'); }));
  card.querySelector('#lpGo').addEventListener('click', () => { closeModal(); act('lpick', { list: [...sel] }); });
}

function ruleSheet(key, pd) {
  const change = pd.why === 'change';
  const nums = change ? Object.keys(app.pub.hrules) : [pd.n];
  let n = nums[0];
  const card = modal(`<h2>${esc(change ? t('ruleChangeT') : t('ruleNewT', { v: pd.n }))}</h2>
    ${change ? `<div class="pick-list nums">${nums.map((v) => `<button class="pick numpick ${v === n ? 'sel' : ''}" data-rn="${v}"><b>${v}</b></button>`).join('')}</div>` : ''}
    <p class="muted">${esc(t('ruleHint'))}</p>
    <div class="pick-list">${Array.from({ length: HOUSE_RULE_IDS }, (_, i) => `<button class="pick" data-rid="${i}"><b>${esc(houseRule({ id: i }))}</b></button>`).join('')}</div>
    <div class="sh-row"><input id="ruleIn" class="lc-input grow" maxlength="80" placeholder="${esc(t('rulePh'))}"><button class="lc-btn primary" id="ruleGo">${esc(t('ok'))}</button></div>`, { tag: key, lock: true, wide: true });
  card.querySelectorAll('[data-rn]').forEach((b) => b.addEventListener('click', () => { n = b.dataset.rn; card.querySelectorAll('[data-rn]').forEach((x) => x.classList.toggle('sel', x === b)); }));
  card.querySelectorAll('[data-rid]').forEach((b) => b.addEventListener('click', () => { closeModal(); act('choose', { kind: 'rule', v: { id: Number(b.dataset.rid), n: Number(n) } }); }));
  card.querySelector('#ruleGo').addEventListener('click', () => { const v = card.querySelector('#ruleIn').value.trim(); if (!v) return; closeModal(); act('choose', { kind: 'rule', v: { text: v, n: Number(n) } }); });
}

function ranking() {
  const pub = app.pub;
  const r = pub.result;
  if (r?.rank) return r.rank.map(P).filter(Boolean);
  return pub.order.map(P).filter(Boolean);
}

function renderResults() {
  const pub = app.pub;
  if (!pub || pub.phase !== 'over') return;
  if (modalTag() !== null && modalTag() !== 'menu') closeModal();
  app.resultsFor = pub.round;
  const r = pub.result || {};
  const rk = ranking();
  const pod = [rk[1], rk[0], rk[2]];
  const places = [2, 1, 3];
  const scoring = pub.settings.scoring && !pub.settings.rules.untilEnd && !pub.settings.rules.lastStanding;
  const champ = r.champion;
  setHtml($('#results'), `
    <div class="lc-podium">${pod.map((p, i) => (p ? `<div class="pd p${places[i]}">${places[i] === 1 ? `<span class="crown">${ic('crown', 'fill')}</span>` : ''}${av(p)}<span class="nm">${esc(rawName(p))}</span><div class="blk">${places[i]}</div></div>` : '')).join('')}</div>
    <div class="sh-hero"><h2>${esc(r.winner ? (r.winner === me() || r.team?.includes(me()) ? t('tc_winYou') : t('tc_win', { name: rawName(P(r.winner)) })) : t('tc_over'))}</h2>
      <p>${r.team ? esc(t('teamWin', { a: nm(r.team[0]), b: nm(r.team[1]) })) : ''} ${r.pts ? esc(t('tc_pts', { n: r.pts })) : ''}</p>
      ${scoring && !champ ? `<p class="muted">${esc(t('toTarget', { n: pub.settings.target }))}</p>` : ''}</div>
    <div class="lc-card res-list"><h3>${esc(scoring ? t('scoresTitle') : t('leftTitle'))}</h3>
      <div class="res-row hd"><span></span><span></span><span>${esc(t('colLeft'))}</span><span>${esc(scoring ? t('colTotal') : t('colWins'))}</span></div>
      ${rk.map((p, i) => `<div class="res-row ${p.id === r.winner ? 'win' : ''} ${p.id === me() ? 'me' : ''}"><span class="rk">${p.dead ? ic('skull') : i + 1}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span>${(r.hands?.[p.id] || []).length} · ${r.pointsLeft?.[p.id] ?? 0}</span><span>${scoring ? (pub.scores[p.id] || 0) : ic('trophy') + p.wins}</span></div>`).join('')}
    </div>
    <div class="sh-actions">${isHost() ? `${scoring && !champ ? `<button class="lc-btn big primary" data-action="next">${esc(t('nextRound'))}</button>` : `<button class="lc-btn big primary" data-action="again">${esc(t('again'))}</button>`}<button class="lc-btn big ghost" data-action="tolobby">${esc(t('toLobby'))}</button>` : `<p class="muted">${esc(t('waitNext'))}</p>`}</div>`);
  renderTable();
  $('#stage').scrollTop = 0;
  burst($('.lc-podium .crown'), { n: 40, delay: 1500, kinds: ['leaf', 'ember'], colors: [GOLD, IVORY], speed: 10 });
}

function openBoard() {
  if (!app.pub || app.pub.phase === 'lobby') return;
  const pub = app.pub;
  const rk = pub.order.map(P).filter(Boolean).sort((a, b) => (pub.scores[b.id] || 0) - (pub.scores[a.id] || 0) || a.n - b.n);
  modal(`<h2>${esc(t('boardTitle'))}</h2><div class="res-list"><div class="res-row hd"><span></span><span></span><span>${esc(t('colCards'))}</span><span>${esc(pub.settings.scoring ? t('colTotal') : t('colWins'))}</span></div>${rk.map((p, i) => `<div class="res-row ${p.id === me() ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span>${p.dead ? ic('skull') : p.fin ? '#' + p.fin : p.n}</span><span>${pub.settings.scoring ? (pub.scores[p.id] || 0) : ic('trophy') + p.wins}</span></div>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`, { tag: 'board' });
}

function rulesSheet() {
  const edId = app.pub?.ed || app.pub?.settings?.ed || 'classic';
  modal(`<h2>${esc(t('rules'))}</h2><div class="rules">${RULES_HTML(edId, app.pub?.settings)}</div><div class="rules-cards">${edSample(edId).map((k) => cardHtml(k)).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('ok'))}</button></div>`, { wide: true, tag: 'rules' });
}

function credits() {
  modal(`<h2>${esc(t('credits'))}</h2><p>${esc(t('creditsBody'))}</p><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('ok'))}</button></div>`, { tag: 'credits' });
}

function openMenu() {
  const pub = app.pub;
  const others = isHost() && pub ? pub.players.filter((p) => p.id !== me()) : [];
  const card = modal(`<h2>${esc(t('menu'))}</h2>
    <div class="sh-set">
      <div class="sh-setrow"><span>${esc(t('lang'))}</span><button class="lc-btn small ghost" data-m="lang">${getLang() === 'zh' ? 'English' : '中文'}</button></div>
      ${fxSettings()}
    </div>
    ${isHost() && pub && pub.phase !== 'lobby' ? `<h3 class="set-h">${esc(t('hostTools'))}</h3><div class="kick-list">${others.map((p) => `<div class="kick-row">${av(p, 'xs')}<span>${esc(rawName(p))}${p.on || p.bot ? '' : ` <small class="muted">(${esc(t('offline'))})</small>`}</span><button class="lc-btn small ghost" data-kick="${esc(p.id)}">${esc(t('remove'))}</button></div>`).join('') || `<p class="muted">${esc(t('nobodyElse'))}</p>`}</div>` : ''}
    <div class="sh-actions"><button class="lc-btn ghost" data-m="rules">${esc(t('rules'))}</button><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>${exitRows()}`, { tag: 'menu' });
}

setExit(() => ({ rename: app.pub && !app.display ? (n) => { app.me.name = n; closeModal(); app.host?.act({ a: 'rename', name: n }); } : null, host: isHost(), others: app.pub?.players.some((p) => p.id !== app.me.key && !p.bot), leave: () => { closeModal(); leaveRoom(false); }, end: isHost() && app.pub && app.pub.phase !== 'lobby' ? () => { closeModal(); app.host?.act({ a: 'lobby' }); } : null }));

function reactMenu() {
  const card = modal(`<h2>${esc(t('react'))}</h2><div class="react-row">${['😂', '😱', '😈', '😤', '🙏', '🔥', '👏', '💀'].map((e) => `<button class="sh-icon" data-react="${e}">${e}</button>`).join('')}</div><div class="sh-row"><input id="chatIn" class="lc-input grow" maxlength="140" placeholder="${esc(t('chatPh'))}"><button class="lc-btn primary" id="chatGo">${esc(t('send'))}</button></div>`, { tag: 'react' });
  const go = () => { const v = card.querySelector('#chatIn').value.trim(); if (v) send({ t: 'chat', text: v }); closeModal(); };
  card.querySelector('#chatGo').addEventListener('click', go);
  card.querySelector('#chatIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
}

async function share() {
  const url = inviteUrl();
  if (navigator.share) { try { await navigator.share({ title: t('gameName'), text: `${t('inviteMsg')} ${app.code}`, url }); return; } catch { /* cancelled */ } }
  copyLink();
}
async function copyLink() {
  try { await navigator.clipboard.writeText(inviteUrl()); toast(t('copied')); } catch { toast(inviteUrl()); }
}

function drawBtn() {
  if (!myTurn()) return;
  ui('tap');
  act('draw');
}

function oneBtn() {
  const pub = app.pub;
  const m = me();
  if (pub.uno && !pub.uno.called && (pub.uno.pid === m || (ed().teams && mateOf(m) === pub.uno.pid))) { act('uno'); sfx.one(); return; }
  app.unoArm = !app.unoArm;
  if (app.unoArm) toast(t('oneArmed'));
  renderDock();
  const btn = $('.lc-btn.one');
  ui('pop');
  move(btn, 'pop');
  if (app.unoArm) sparks(btn, { n: 16 });
}

document.addEventListener('click', (e) => {
  unlockAudio();
  const ctch = e.target.closest('[data-catch]');
  if (ctch) { e.stopPropagation(); act('catch', { pid: ctch.dataset.catch }); sfx.caught(); return; }
  const b = e.target.closest('[data-action], [data-emoji], [data-col], [data-kick], [data-react], [data-preset], [data-set], [data-m], [data-q], [data-ed], [data-rule], [data-opt], [data-st], [data-pile]');
  if (b?.dataset.emoji) { app.me.emoji = b.dataset.emoji; saveMe(); renderHome(); ui('tap'); return; }
  if (b?.dataset.col) { app.me.color = b.dataset.col; saveMe(); renderHome(); ui('tap'); return; }
  if (b?.dataset.kick) { if (isHost()) { app.host.act({ a: 'kick', pid: b.dataset.kick }); if (modalTag() === 'menu') closeModal(); } return; }
  if (b?.dataset.preset) { patch({ preset: b.dataset.preset }); return; }
  if (b?.dataset.ed) { patch({ ed: b.dataset.ed }); return; }
  if (b?.dataset.rule) {
    if (!isHost()) return;
    const k = b.dataset.rule;
    const r = app.pub.settings.rules;
    if (b.dataset.v != null) { const v = RULE_CHOICES[k] && typeof RULE_CHOICES[k][0] === 'number' ? Number(b.dataset.v) : b.dataset.v; patch({ rules: { [k]: v } }); } else patch({ rules: { [k]: !r[k] } });
    return;
  }
  if (b?.dataset.opt) {
    if (!isHost()) return;
    const k = b.dataset.opt;
    if (b.dataset.v != null) patch({ opt: { [k]: b.dataset.v } }); else patch({ opt: { [k]: !app.pub.settings.opt[k] } });
    return;
  }
  if (b?.dataset.set) { changeSetting(b); return; }
  if (b?.dataset.react) { send({ t: 'react', e: b.dataset.react }); if (!isHost()) onFx({ k: 'react', from: me(), e: b.dataset.react }); closeModal(); return; }
  if (b?.dataset.st) {
    const s = b.dataset.st;
    if (s === 'press') { act('press'); sfx.click(); return; }
    if (s === 'spin') { closeModal(); act('spin'); return; }
    if (s === 'tap') { act('tap'); sfx.pop(); b.disabled = true; return; }
    if (s === 'vote') { act('tap', { v: b.dataset.v }); return; }
    if (s === 'point') { act('tap', { v: b.dataset.v }); return; }
    return;
  }
  if (b?.dataset.pile != null && ed().dos) { dosPlace(Number(b.dataset.pile)); return; }
  if (b?.dataset.m) {
    switch (b.dataset.m) {
      case 'copy': copyLink(); return;
      case 'share': share(); return;
      case 'lang': toggleLang(); return;
      case 'rules': rulesSheet(); return;
      case 'leave': askLeave(); return;
      default: return;
    }
  }
  const a = b?.dataset.action;
  if (a) {
    switch (a) {
      case 'create': if (needName()) beginHost(null); return;
      case 'join': {
        if (app.role || !needName()) return;
        const code = $('#codeIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
        if (code.length !== 5) { toast(t('codeLen')); return; }
        beginJoin(code);
        return;
      }
      case 'avatar': $('#avPick').hidden = !$('#avPick').hidden; ui('tap'); return;
      case 'randname': app.me.name = randName(); $('#nameIn').value = app.me.name; saveMe(); ui('scribble'); return;
      case 'lang': toggleLang(); return;
      case 'resume': { const s = savedHost(); if (s) beginHost(s); return; }
      case 'forget': clearSavedHost(); renderHome(); return;
      case 'leave': askLeave(); return;
      case 'rules': rulesSheet(); return;
      case 'credits': credits(); return;
      case 'menu': openMenu(); return;
      case 'board': openBoard(); return;
      case 'invite': openInvite(); return;
      case 'custom': openCustom(); return;
      case 'editions': openEditions(); return;
      case 'togglecode': app.codeShown = !app.codeShown; if (app.pub) renderLobby(); return;
      case 'addbot': app.host?.act({ a: 'bot' }); ui('pop'); return;
      case 'add5': app.host?.act({ a: 'bots', n: 5 }); ui('pop'); return;
      case 'nobots': app.host?.act({ a: 'nobots' }); ui('tap'); return;
      case 'start': app.host?.act({ a: 'start' }); return;
      case 'tolobby': app.host?.act({ a: 'lobby' }); return;
      case 'again': app.resultsFor = 0; app.host?.act({ a: 'start' }); return;
      case 'next': app.resultsFor = 0; app.host?.act({ a: 'next' }); return;
      case 'reactmenu': reactMenu(); return;
      case 'drawbtn': drawBtn(); return;
      case 'pass': if (myTurn()) { act('pass'); ui('tap'); } return;
      case 'chal': act('chal'); return;
      case 'one': oneBtn(); return;
      case 'coinarm': app.coinArm = !app.coinArm; renderDock(); toast(t(app.coinArm ? 'coinArmed' : 'coinOff')); return;
      case 'coinmercy': act('coin'); return;
      case 'liar': act('liar'); return;
      case 'peek': if (app.priv.peek) modal(`<h2>${esc(t('peekHand', { a: nm(app.priv.peek.of) }))}</h2><div class="pay-list">${app.priv.peek.keys.map((k) => cardHtml(k, { mini: true })).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('ok'))}</button></div>`); return;
      case 'sort': app.sortBy = app.sortBy === 'color' ? 'value' : 'color'; store('l', 'ol-sort', app.sortBy); renderHand(); renderDock(); ui('rustle'); $$('#hand .hc').forEach((h, i) => move(h.firstElementChild, 'pop', { ms: 300, delay: i * 18 })); return;
      case 'dosgo': if (app.sel.length) { toast(t('dosPickPile')); $$('.pile.target').forEach((x) => move(x, 'pop')); } return;
      case 'dossend': dosSend(); return;
      case 'combogo': comboGo(); return;
      case 'comboall': comboAll(); return;
      case 'dosclear': app.sel = []; app.dosPlan = []; renderHand(); renderDock(); renderCenter(); return;
      default: return;
    }
  }
  const opp = e.target.closest('.opp');
  if (opp) { const p = P(opp.dataset.pid); if (p) toast(`${rawName(p)} · ${t('nCards', { n: p.n })}`); return; }
  const hc = e.target.closest('#hand .hc');
  if (hc) {
    const id = Number(hc.dataset.id);
    if (ed().dos) { if (myTurn()) dosToggle(id); else openCardPeek(hc); return; }
    playCard(id, hc.querySelector('.ocard'));
  }
});

$('#nameIn').addEventListener('change', saveMe);
$('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('[data-action="join"]').click(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && app.pub && app.pub.phase !== 'lobby') renderTable(); });

onLang(() => {
  applyStatic();
  renderHome();
  $$('[id]').forEach((el) => { el._h = null; });
  $$('.log-slip').forEach((el) => { el._h = null; });
  if (app.pub) {
    if (app.pub.log) app.lines = app.pub.log.map(describe).filter(Boolean).slice(-4);
    if (app.pub.phase === 'lobby') renderLobby(); else { renderTable(); if (app.resultsFor) renderResults(); }
  }
  const reopen = { menu: openMenu, rules: rulesSheet, board: openBoard, custom: openCustom, invite: openInvite, credits, editions: openEditions }[modalTag()];
  if (reopen) reopen();
  else if (app.pub && /^st:/.test(modalTag() || '')) { closeModal(); stagePrompts(); }
});

setInterval(() => {
  const p = app.pub;
  if (!p || p.phase !== 'play') return;
  if (p.uno || p.liar) {
    const age = performance.now() - app.recvAt;
    $$('.o-catch').forEach((el) => { if (p.uno && p.uno.left - age <= 0) el.remove(); });
    const lb = $('.liarbar');
    if (lb && p.liar && p.liar.left - age <= 0) lb.remove();
  }
}, 250);

applyStatic();
renderHome();
initPwa({ toast: (m) => toast(m) });
hit('visit');
const ownRoom = savedHost();
const roomParam = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
if (modes.boot()) app.role = 'client';
else if (ownRoom && ownRoom.code === roomParam && ownRoom.me?.key === app.me.key) beginHost(ownRoom);
else if (roomParam && store('l', 'ol-me')?.name && !params.has('nojoin')) setTimeout(() => { if (!app.role) beginJoin(roomParam); }, 50);
window.__ol = app;

initFeedback({ game: 'one-left' });
initVoice({ talkSelector: '.vt', me: () => app.me.key, enabled: () => !!app.pub && !!(app.host || app.client), players: () => app.pub?.players || [], toast: (m) => toast(m) });
initToy('one-left');
