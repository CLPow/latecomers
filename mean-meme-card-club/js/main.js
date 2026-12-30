import { getNick } from '../../shared/nick.js';
import { roomModes, coverUp } from '../../shared/modes.js';
import { initVoice } from '../../shared/voice.js';
import { setExit, exitRows, askLeave } from '../../shared/leave.js';
import { initToy, fxSettings } from '../../shared/fxmenu.js';
import { initFeedback } from '../../shared/feedback.js';
import { logo } from '../../shared/logos.js';
import { note, sheet } from '../../shared/paper.js';
import * as J from '../../shared/juice.js';
import { ic } from '../../shared/icons.js';
import { AVATARS, avSvg } from '../../shared/avatars.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, savedHost, clearSavedHost } from './host.js';
import { catalogue, loadDataset, presetPacks } from './cards.js';
import { sfx, buzz, calm, floatSticker } from './fx.js';
import { initPwa, keepAwake } from './pwa.js';
import { initHurry } from '../../shared/hurry.js';
import { initHScroll } from '../../shared/hscroll.js';
import { bindPeek } from '../../shared/peek.js';
import { initLobby } from '../../shared/lobby.js';
import { isPhone } from '../../shared/ff.js';
import { mountChat } from '../../shared/chat.js';
import { qrSvg } from '../../shared/qr.js';
import { t, tx, getLang, toggleLang, onLang } from './i18n.js';
import { renderPacksSheet } from './packsui.js';

const COLORS = ['#8f2a24', '#7d6a48', '#45604c', '#3f5a66', '#5a4c6e', '#7a4c32', '#6b6a3a', '#4a5570', '#4a4541', '#8a8074'];
const RED = '#c8362f';
const BONE = '#f3ead8';
const MARK = '<path d="M2 10.4C5.6 5.8 8.6 5.6 12 7.8c3.400-2.200 6.400-2 10 2.600-3.400 6.200-6.600 7.800-10 7.800S5.400 16.600 2 10.400z"/><path d="M2 10.400c4.200 1.500 7 1.600 10 1.600s5.800-.1 10-1.600"/><path d="M10.300 12v7.200l-1.900 3 3.600-1.800 3.600 1.800-1.900-3V12"/>';
const mark = (cls = 'mk-m') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${MARK}</svg>`;
const SEAL = `<svg class="seal" viewBox="0 0 64 64" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="32" cy="32" r="29" stroke-width="3"/><circle cx="32" cy="32" r="24.500" stroke-width="1"/><g transform="translate(13.500 12.500) scale(1.540)" stroke-width="1.500" stroke-linejoin="round">${MARK}</g></svg>`;
const NAMES_ZH = ['毒舌王', '阿明', '小美', '靓仔', '肥仔', '咸鱼', '奶茶', '榴莲', '拉茶', '大头', '阿杰', '小龙'];
const NAMES_EN = ['Ah Ming', 'Mei Mei', 'Leng Zai', 'Durian', 'Teh Tarik', 'Kopi', 'Milo', 'Roti', 'Cendol', 'Satay', 'Chaos', 'Gremlin'];
const PRESETS = [
  { id: 'quick', icon: 'bolt', patch: { goal: 5, hand: 7, submitSecs: 45, judgeSecs: 30 } },
  { id: 'classic', icon: 'cards', patch: { goal: 8, hand: 10, submitSecs: 0, judgeSecs: 0 } },
  { id: 'big', icon: 'people', patch: { goal: 4, hand: 8, submitSecs: 60, judgeSecs: 45 } },
];
const SEC_LIST = [0, 30, 45, 60, 90, 120, 180];
const STEP_LISTS = { goal: [3, 5, 8, 10, 15, 20, 0], hand: [7, 8, 10, 12, 15], submitSecs: SEC_LIST, judgeSecs: SEC_LIST, blanks: [0, 10, 25, 50, 100] };
const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
  const saved = store('l', 'mmcc-me') || {};
  let key = store('s', 'mmcc-key');
  if (!key) { key = rid(); store('s', 'mmcc-key', key); }
  let tok = store('s', 'mmcc-tok');
  if (!tok) { tok = rid() + rid(); store('s', 'mmcc-tok', tok); }
  return {
    key,
    tok,
    name: getNick() || saved.name || '',
    avatar: saved.avatar || AVATARS[Math.floor(Math.random() * AVATARS.length)],
    color: COLORS.includes(saved.color) ? saved.color : COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

const app = {
  me: loadMe(),
  role: null,
  code: null,
  pub: null,
  hand: [],
  seq: -1,
  host: null,
  client: null,
  sel: [],
  texts: {},
  recvAt: 0,
  welcomed: false,
  retry: null,
  lastTickSec: -1,
  codeShown: true,
  sheet: null,
  custom: null,
  playFrom: null,
};

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'mean-meme-card-club', kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

function toast(msg, kind = '') {
  note(tx(msg), kind === 'bad' ? 4500 : 2800);
  const last = document.querySelector('.lc-toasts')?.lastElementChild;
  if (last && kind) last.classList.add(kind);
}

function openSheet(html, { cls = '', onClose } = {}) {
  closeSheet();
  const s = sheet(`<div class="mm-sheet ${cls}">${html}</div>`, {
    onClose: () => {
      if (app.sheet === s) app.sheet = null;
      if (app.custom === s) app.custom = null;
      if (onClose) onClose();
    },
  });
  app.sheet = s;
  return s;
}
function closeSheet() {
  if (app.sheet) { const s = app.sheet; app.sheet = null; s.close(); }
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

function ask(title, body, okLabel, danger = false) {
  return new Promise((resolve) => {
    let done = false;
    const s = openSheet(`<h2>${esc(title)}</h2><p>${body}</p><div class="sh-actions"><button class="lc-btn ghost" data-x="no">${t('cancel')}</button><button class="lc-btn ${danger ? 'danger' : 'primary'}" data-x="yes">${esc(okLabel)}</button></div>`, { onClose: () => { if (!done) resolve(false); } });
    s.el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { done = true; closeSheet(); resolve(b.dataset.x === 'yes'); }));
  });
}

function prompt(title, placeholder, maxlen = 120) {
  return new Promise((resolve) => {
    let done = false;
    const s = openSheet(`<h2>${esc(title)}</h2><input id="pIn" class="lc-input" maxlength="${maxlen}" placeholder="${esc(placeholder)}" autocomplete="off"><div class="sh-actions"><button class="lc-btn ghost" data-x="no">${t('cancel')}</button><button class="lc-btn primary" data-x="yes">${t('ok')}</button></div>`, { onClose: () => { if (!done) resolve(null); } });
    const input = s.el.querySelector('#pIn');
    setTimeout(() => input.focus(), 50);
    const finish = (ok) => { done = true; const v = input.value.trim(); closeSheet(); resolve(ok && v ? v : null); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(true); });
    s.el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.x === 'yes')));
  });
}

function show(screen) {
  for (const id of ['home', 'lobby', 'table']) {
    const el = document.getElementById(id);
    if (el.hidden === (id !== screen)) continue;
    el.hidden = id !== screen;
    if (!el.hidden && !calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  }
  document.body.classList.toggle('in-table', screen === 'table');
  if (screen !== 'table') document.body.classList.remove('sh-my-turn');
  keepAwake(screen !== 'home');
}

const avatar = (p, cls = '') => `<span class="av ${cls}" style="--c:${esc(p?.color || '#4a4541')}">${avSvg(p?.avatar)}</span>`;

function applyStatic() {
  $$('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  $$('[data-t-ph]').forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  $$('[data-t-title]').forEach((el) => { el.title = t(el.dataset.tTitle); el.setAttribute('aria-label', t(el.dataset.tTitle)); });
  $$('[data-t-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.tAria)));
  $$('[data-ic]').forEach((el) => { if (!el.firstElementChild) el.innerHTML = ic(el.dataset.ic); });
  $$('[data-action="lang"]').forEach((b) => { b.textContent = t('langBtn'); });
  $('.sh-back').innerHTML = `${ic('play')}<span>${esc(t('back'))}</span>`;
  $('#addBotBtn').innerHTML = ic('robot') + esc(t('addBot'));
  $('#installBtn').innerHTML = ic('phone') + esc(t('install'));
  $('#sideChatH').innerHTML = ic('chat') + esc(t('chatSide'));
  $('#heroLogo').setAttribute('aria-label', t('gameName'));
  document.title = getLang() === 'zh' ? '毒舌卡牌 Mean Meme Card Club' : 'Mean Meme Card Club 毒舌卡牌';
}

function blackHtml(text, answers = null) {
  let i = 0;
  const parts = esc(text).split(/_+/);
  if (!answers) return parts.join('<span class="blank"></span>');
  let out = parts[0];
  for (let k = 1; k < parts.length; k++) {
    const a = answers[i++];
    out += (a ? `<span class="fill">${esc(String(a).replace(/[.。]$/, ''))}</span>` : '<span class="blank"></span>') + parts[k];
  }
  while (i < answers.length) out += ` <span class="fill">${esc(answers[i++])}</span>`;
  return out;
}
const hallHtml = (text) => esc(text).replace(/\[\[(.*?)\]\]/g, '<span class="fill">$1</span>');
const packName = (n) => String(n || '').replace(/^CAH:?\s*/i, '');

const P = (id) => app.pub?.players.find((p) => p.id === id);
const meP = () => P(app.me.key);
const isHost = () => app.role === 'host';
const amJudge = () => app.pub && app.pub.judge === app.me.key;
const canSubmit = () => {
  const p = app.pub;
  const me = meP();
  return p && p.phase === 'submit' && me && !me.spectator && !amJudge() && !me.sub && !veiled();
};

function renderHowto() {
  setHtml($('#howto'), `<h2>${esc(t('howTo'))}</h2><ol class="how-steps">${[0, 1, 2, 3].map((i) => `<li><span class="hs-art">${i + 1}</span><span><b>${esc(t('ht' + (i + 1)))}</b><small>${esc(t('hs' + (i + 1)))}</small></span></li>`).join('')}</ol>`);
}

function randName() {
  const list = getLang() === 'en' ? NAMES_EN : NAMES_ZH;
  return list[Math.floor(Math.random() * list.length)] + (10 + Math.floor(Math.random() * 90));
}

function renderHome() {
  if (!$('#heroLogo').firstChild) $('#heroLogo').innerHTML = logo('mean-meme-card-club');
  if (!app.me.name) { app.me.name = randName(); saveMe(true); }
  $('#nameIn').value = app.me.name;
  renderMe();
  const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code) $('#codeIn').value = code;
  const saved = savedHost();
  $('#resumeBox').hidden = !saved;
  if (saved) $('#resumeCode').textContent = saved.code;
  setHtml($('#homeFacts'), [['people', 'factPlayers'], ['clock', 'factTime'], ['mic', 'factVoice']].map(([i, k]) => `<span>${ic(i)}${esc(t(k))}</span>`).join(''));
  renderHowto();
}

function renderMe() {
  $('#meAv').innerHTML = avatar(app.me) + ic('pencil');
}

function saveMe(keep) {
  if (!keep) app.me.name = $('#nameIn').value.trim().slice(0, 20);
  store('l', 'mmcc-me', { name: app.me.name, avatar: app.me.avatar, color: app.me.color });
}

function needName() {
  saveMe();
  if (app.me.name) return true;
  toast(t('needName'), 'bad');
  $('#nameIn').focus();
  J.move($('#nameIn'), 'hit');
  return false;
}

function openFace() {
  const s = openSheet(`<h2>${esc(t('faceTitle'))}</h2><div class="face-now">${avatar(app.me)}</div><div class="faces">${AVATARS.map((a) => `<button data-av="${a}" class="${a === app.me.avatar ? 'on' : ''}" aria-label="${a}">${avSvg(a)}</button>`).join('')}</div>
    <h3 class="sect">${esc(t('colorTitle'))}</h3><div class="colors">${COLORS.map((c, i) => `<button data-col="${c}" style="--c:${c}" class="${c === app.me.color ? 'on' : ''}" aria-label="${esc(t('colorTitle'))} ${i + 1}"></button>`).join('')}</div>
    <div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`);
  s.el.addEventListener('click', (e) => {
    const av = e.target.closest('[data-av]');
    const col = e.target.closest('[data-col]');
    if (!av && !col) return;
    if (av) app.me.avatar = av.dataset.av;
    if (col) app.me.color = col.dataset.col;
    s.el.querySelectorAll('[data-av]').forEach((b) => b.classList.toggle('on', b.dataset.av === app.me.avatar));
    s.el.querySelectorAll('[data-col]').forEach((b) => b.classList.toggle('on', b.dataset.col === app.me.color));
    if (av) sfx.pop(); else sfx.select();
    saveMe();
    renderMe();
    const now = s.el.querySelector('.face-now');
    now.innerHTML = avatar(app.me);
    J.move(now.firstElementChild, 'pop');
  });
}

function setUrl(code) {
  const u = new URL(location.href);
  if (code) u.searchParams.set('room', code);
  else u.searchParams.delete('room');
  u.searchParams.delete('bots');
  history.replaceState(null, '', u);
}

const modes = roomModes({
  app,
  table: '#table',
  who: (p) => (p.phase === 'judge' ? [p.judge] : p.phase === 'submit' ? p.players.filter((x) => !x.bot && !x.spectator && !x.sub && x.id !== p.judge).map((x) => x.id) : []),
  swap: () => { app.held = app.pub.roundId; dropHandCover(); app.sel = []; app.hand = []; closeSheet(); },
  create: () => { if (needName()) beginHost(null, true); },
  join: beginJoin,
});

const veiled = () => modes.on && app.held !== app.pub?.roundId;
let handCover = null;
function dropHandCover() { handCover?.remove(); handCover = null; }
function passHand() {
  const p = app.pub;
  const me = meP();
  if (p.phase !== 'submit' || !veiled() || !me || me.spectator || me.sub || amJudge()) { dropHandCover(); return; }
  if (handCover) return;
  handCover = coverUp(document.body, { name: me.name, avatar: avatar(me), onTake: () => { app.held = app.pub.roundId; dropHandCover(); closeSheet(); renderTable(app.pub); } });
}

function beginHost(resume, pass) {
  const code = resume ? resume.code : randomCode();
  if (resume) app.me.key = resume.me.key;
  store('s', 'mmcc-key', app.me.key);
  app.role = 'host';
  modes.begin(pass || !!resume?.s?.pass);
  app.code = code;
  app.seq = -1;
  app.pub = null;
  setUrl(code);
  show('lobby');
  app.host = startHost({
    code,
    me: { ...app.me },
    resume,
    local: modes.on,
    zh: getLang() === 'zh',
    bots: Math.min(60, parseInt(params.get('bots') || '0', 10) || 0),
    onUpdate: (pub, hand) => { const prev = app.pub; onHand(hand); onPub(pub); modes.seen(pub, prev); },
    onFx,
    onReady: () => {},
    onError: () => toast(t('netTrouble'), 'bad'),
    onReplaced: () => { app.host = null; toast(t('hostMoved'), 'bad'); leaveRoom(true); },
    onToast: (m, k, v) => toast(tx(m, v), k),
  });
  hit('host', { room: code });
}

function beginJoin(code, screen = false) {
  modes.watch(screen, code);
  app.role = 'client';
  app.code = code;
  app.seq = -1;
  app.pub = null;
  app.welcomed = false;
  store('s', 'mmcc-seat', { code });
  setUrl(code);
  toast(t('joining', { code }));
  const join = () => app.client && app.client.send(modes.joinMsg({ t: 'join', key: app.me.key, tok: app.me.tok, name: app.me.name, avatar: app.me.avatar, color: app.me.color }));
  app.client = joinHost(code, {
    onOpen: () => join(),
    onData: (m) => {
      if (!m || !app.client) return;
      if (m.t === 'welcome') {
        app.seq = -1;
        if (!app.welcomed) { toast(t('youIn'), 'good'); hit('join', { room: code }); }
        app.welcomed = true;
        if (m.spectator) toast(t('fullSpectate'));
      } else if (m.t === 'state') {
        if (m.seq < app.seq && m.seq > 2) return;
        app.seq = m.seq;
        onPub(m.pub);
      } else if (m.t === 'hand') {
        onHand(m.cards);
        renderTable(app.pub);
      } else if (m.t === 'fx') {
        onFx(m);
      } else if (m.t === 'rejoin') {
        join();
      } else if (m.t === 'kicked') {
        toast(t('kicked'), 'bad');
        leaveRoom(true);
      } else if (m.t === 'taken') {
        toast(t('seatTaken'), 'bad');
        leaveRoom(true);
      } else if (m.t === 'err') {
        if (m.err === 'reveal-first') toast(t('flipFirst'));
      }
    },
    onClose: () => { if (app.welcomed) toast(t('reconnecting')); },
    onError: (e) => {
      toast(e.type === 'peer-unavailable' ? t('noRoom', { code }) : t('noConnect'), 'bad');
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
  store('s', 'mmcc-seat', null);
  modes.end();
  dropHandCover();
  app.role = null;
  app.pub = null;
  app.hand = [];
  app.sel = [];
  setUrl(null);
  closeSheet();
  J.clearSlam();
  setMood('lobby');
  renderHome();
  show('home');
}

function send(m) {
  if (app.role === 'host') {
    if (m.t === 'act') return app.host.act(m);
    return app.host.react(m);
  }
  if (app.client) app.client.send(m);
  return null;
}

function act(a, extra = {}) {
  const p = app.pub;
  const m = { t: 'act', a, ctx: p.roundId + ':' + p.phase, ...extra };
  const res = send(m);
  if (app.role === 'client' && a === 'submit') {
    clearTimeout(app.retry);
    let n = 0;
    const again = () => {
      const me = meP();
      if (!app.client || !app.pub || app.pub.roundId + ':' + app.pub.phase !== m.ctx || me?.sub || n++ >= 3) return;
      app.client.send(m);
      app.retry = setTimeout(again, 3000);
    };
    app.retry = setTimeout(again, 3000);
  }
  if (res === 'reveal-first') toast(t('flipFirst'));
  return res;
}

function onHand(cards) {
  const ids = new Set(cards.map((c) => c.c));
  app.sel = app.sel.filter((c) => ids.has(c));
  app.hand = cards;
}

function onPub(pub) {
  const prev = app.pub;
  for (const x of pub.players) { const m = x.bot && /^Bot (\d+)$/.exec(x.name); if (m) x.name = t('botN', { n: m[1] }); }
  app.pub = pub;
  app.recvAt = performance.now();
  passHand();
  const me = pub.players.find((p) => p.id === app.me.key);
  if (pub.phase === 'lobby') app.inGame = false;
  else if (!app.inGame) {
    app.inGame = true;
  }
  if (pub.phase === 'lobby') {
    J.clearSlam();
    setMood('lobby');
    show('lobby');
    renderLobby();
    if (prev && prev.phase === 'lobby' && pub.players.length < prev.players.length) sfx.leave();
    return;
  }
  if (app.custom) closeSheet();
  show('table');
  const newRound = !prev || prev.roundId !== pub.roundId;
  const live = !!prev && prev.phase !== 'lobby';
  const same = live && !newRound;
  const from = snapshot();
  if (newRound) { app.sel = []; app.texts = {}; }
  if (live) {
    const known = new Set(prev.players.map((x) => x.id));
    for (const x of pub.players) {
      if (known.has(x.id) || x.id === app.me.key || x.rando) continue;
      toast(t(x.spectator ? 'joinedSpec' : 'joinedClub', { who: x.name }), 'good');
      sfx.pop();
    }
    if (pub.players.length < prev.players.length) sfx.leave();
  }
  setMood(pub.phase === 'over' ? 'victory' : pub.phase === 'judge' ? 'tension' : 'play');
  setHeat(heatOf(pub));
  const won = (pub.phase === 'result' || pub.phase === 'over') && !!pub.winner && (!prev || newRound || (prev.phase !== 'result' && prev.phase !== 'over'));
  const toOver = pub.phase === 'over' && (!prev || prev.phase !== 'over');
  renderTable(prev, won);
  if (newRound && pub.phase === 'submit') fxRound(prev, from);
  if (same && prev.phase === 'submit' && pub.phase === 'submit') fxSubmits(prev, pub, from);
  if (same && prev.phase === 'submit' && pub.phase === 'judge') fxFlipTime(pub, from);
  if (same && prev.phase === 'judge' && pub.phase === 'judge') {
    if (pub.reveal > prev.reveal) fxReveal(prev.reveal, pub.reveal);
    if (pub.focus !== prev.focus && pub.focus >= 0) fxFocus(pub.focus);
  }
  if (won && !toOver) fxWinner(pub, prev);
  if (toOver) fxOver(pub);
  if (live && (pub.phase === 'wait' && prev.phase !== 'wait' || (newRound && pub.note && prev.phase !== 'result'))) { sfx.skip(); if (pub.note) toast(tx(pub.note)); }
  if (me && me.spectator && newRound && prev) toast(t('spectating'));
}

function heatOf(p) {
  const goal = p.settings.goal;
  const near = goal ? Math.max(0, ...p.players.map((x) => x.score)) / goal : 0;
  const n = p.players.filter((x) => x.on && !x.spectator && x.id !== p.judge).length || 1;
  const phase = p.phase === 'submit' ? p.subCount / n : p.phase === 'judge' ? 0.5 + 0.5 * (p.reveal / Math.max(1, p.subs.length)) : 0.4;
  return Math.min(1, phase * 0.6 + near * 0.4);
}

function ctr(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } : null;
}
const seatOf = (pid) => document.querySelector(`.sb[data-pid="${pid}"]`);
const topMid = () => ({ x: innerWidth / 2, y: -60, w: 60 });
function seatC(pid) {
  const c = ctr(seatOf(pid)?.querySelector('.av'));
  if (!c) return topMid();
  return { ...c, x: Math.max(20, Math.min(innerWidth - 20, c.x)) };
}
function snapshot() {
  return { pile: ctr($('#pile')), judge: app.pub && ctr(document.querySelector('.sb.judge .av')) };
}
const cardBack = (w) => `<div class="fbk" style="width:${w}px">${mark()}</div>`;

function fxRound(prev, from) {
  const p = app.pub;
  const mine = amJudge();
  const j = P(p.judge);
  if (mine) buzz(30);
  J.slam(mine ? t('tc_youJudge') : t('round', { n: p.round }), { sub: mine ? t('round', { n: p.round }) : t('tc_play', { judge: j ? j.name : t('theJudge') }), art: mine ? mark() : avatar(j), color: mine ? RED : BONE, ms: 1500, rays: false });
  if (mine) sfx.judge();
  const card = $('#blackCard');
  J.move(card, 'drop', { ms: 720, delay: 1150 });
  setTimeout(() => {
    if (!card?.isConnected) return;
    sfx.prompt();
    J.smoke(card, { n: 10, color: '#2b2826', size: 60, speed: 4 });
    J.shake(0.4, $('#board'));
  }, J.calmFx() ? 0 : 1560);
  if (j && from.judge && prev?.judge !== p.judge) J.fly(`<div class="tok">${ic('crown')}</div>`, from.judge, seatC(p.judge), { dur: 620, delay: 200, arc: 70, trail: BONE, onLand: () => J.move(seatOf(p.judge), 'pop') });
  if (canSubmit()) {
    setTimeout(sfx.deal, 1250);
    $$('#hand .mm-white').slice(0, 12).forEach((c, i) => J.move(c, 'drop', { ms: 460, delay: 1300 + i * 55 }));
  }
}

function fxSubmits(prev, pub) {
  const was = new Map(prev.players.map((x) => [x.id, x.sub]));
  const fresh = pub.players.filter((x) => x.sub && was.get(x.id) === false);
  const pile = $('#pile');
  const to = ctr(pile) || ctr($('#board'));
  if (!fresh.length || !to) return;
  const w = Math.min(84, pile?.offsetWidth || 84);
  fresh.slice(0, 8).forEach((x, i) => {
    const own = x.id === app.me.key ? app.playFrom : null;
    app.playFrom = own ? null : app.playFrom;
    const land = () => {
      if (own) { sfx.land(); J.shake(0.25); J.wave(to, { color: BONE, size: 130, width: 5 }); } else sfx.submitted();
      J.smoke(to, { n: own ? 8 : 3, color: '#2b2826', size: 38, speed: 3 });
      J.move($('#pile'), 'thud', { ms: 240 });
    };
    if (own) own.forEach((o, k) => J.fly(`<div class="duo">${o.html}${cardBack(o.w)}</div>`, o, to, { dur: 460, delay: k * 70, from: 1, scale: w / o.w, flip: 180, arc: 40, cls: 'flipper', trail: BONE, onLand: k ? undefined : land }));
    else J.fly(cardBack(w), seatC(x.id), to, { dur: 440, delay: i * 60, from: 0.4, scale: 1, spin: 24, arc: 50, trail: '', onLand: land });
    J.move(seatOf(x.id), 'pop');
  });
}

function fxFlipTime(pub, from) {
  const mine = amJudge();
  sfx.drumroll();
  J.slam(t('tc_flip'), { sub: mine ? t('turn_judge') : t('tc_flipSub', { n: pub.subs.length }), art: mark(), color: mine ? RED : BONE, ms: 1300, rays: false });
  if (mine) buzz([60, 40, 60]);
  const src = from.pile || ctr($('#board'));
  const cards = $$('.mm-sub');
  setTimeout(() => sfx.spread(cards.length), 1300);
  cards.slice(0, 16).forEach((el, i) => {
    const c = ctr(el);
    if (!c || !src || c.y > innerHeight + 80) return;
    el.style.visibility = 'hidden';
    const land = () => { el.style.visibility = ''; J.move(el, 'thud', { ms: 220 }); };
    J.fly(cardBack(Math.min(c.w, el.offsetHeight / 1.32)), src, c, { dur: 380, delay: 1250 + i * 90, from: 0.5, scale: 1, spin: 30, arc: 36, onLand: land });
    setTimeout(() => { el.style.visibility = ''; }, 3000);
  });
}

function fxReveal(a, b) {
  for (let i = a; i < b; i++) {
    const el = document.querySelector(`.mm-sub[data-sub="${i}"]`);
    const d = (i - a) * Math.min(260, 3200 / (b - a));
    if (!calm()) {
      el?.animate([{ transform: 'perspective(900px) rotateY(-92deg) scale(1.05)', filter: 'brightness(.25)' }, { transform: 'perspective(900px) rotateY(14deg) scale(1.04)', filter: 'brightness(.7)', offset: 0.6 }, { transform: 'none', filter: 'none' }], { duration: b - a > 1 ? 620 : 1050, delay: d, easing: 'cubic-bezier(.3,0,.15,1)', fill: 'backwards' });
      el?.querySelectorAll('.tx').forEach((x) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, delay: d + (b - a > 1 ? 380 : 720), fill: 'backwards' }));
    }
    if (i - a < 14) setTimeout(sfx.flip, d + 60);
  }
  const last = document.querySelector(`.mm-sub[data-sub="${b - 1}"]`);
  if (last && b - a === 1) inView(last);
  if (b - a === 1) { setTimeout(sfx.hush, 700); if (b % 3 === 0) setTimeout(sfx.laugh, 1500); }
}

function inView(el) {
  const box = $('#subsArea');
  const r = el.getBoundingClientRect();
  const q = box.getBoundingClientRect();
  if (r.top < q.top || r.bottom > q.bottom || r.left < q.left || r.right > q.right) el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
}

function fxFocus(i) {
  const el = document.querySelector(`.mm-sub[data-sub="${i}"]`);
  sfx.select();
  J.move(el, 'pop', { ms: 260 });
  J.move($('#blackCard'), 'pop', { ms: 260 });
  if (el && !amJudge()) inView(el);
}

function fxWinner(p, prev) {
  const card = document.querySelector('.mm-sub.win');
  const w = P(p.winner.pid);
  const mine = p.winner.pid === app.me.key;
  if (!card) return;
  card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const c = ctr(card);
  const crown = card.querySelector('.crown');
  const top = ctr(crown) || c;
  if (crown) crown.style.visibility = 'hidden';
  sfx.hush();
  const land = () => {
    if (crown) { crown.style.visibility = ''; J.move(crown, 'thud'); }
    sfx.crown();
    J.move(card, 'thud', { ms: 420 });
    J.shake(0.7);
    J.burst(top, { n: 26, colors: [RED, '#7a1a15'], kinds: ['ember', 'shard'], speed: 10 });
    if (w && p.phase === 'result') {
      J.word({ x: c.x, y: c.y - card.offsetHeight * 0.3 }, '+1', { color: RED, size: 72, ms: 1500 });
      setTimeout(() => point(p.winner.pid, top), 420);
    }
    if (mine) {
      buzz([30, 50, 30]);
      sfx.win();
      setTimeout(() => { if (app.pub?.phase === 'result') { J.slam(t('youWonBig'), { sub: '+1', art: avatar(w), color: RED, ms: 1500, rays: false }); } }, 1300);
    }
  };
  setTimeout(() => { if (card.isConnected) J.fly(`<div class="crown-big">${SEAL}</div>`, { x: top.x, y: top.y - 30 }, top, { dur: 260, from: 3.4, scale: 0.66, arc: 0, onLand: land }); else land(); }, calm() ? 0 : 1000);
}

function point(pid, at) {
  const row = seatOf(pid);
  if (!row) return;
  J.stream(at, seatC(pid), { n: 6, kind: 'ember', color: RED, dur: 520, gap: 45, arc: 70, onHit: (i, last) => {
    if (!last) return;
    sfx.point();
    J.move(row, 'pop');
    J.move(row.querySelector('.sc'), 'thud');
  } });
}

function fxOver(p) {
  const champ = P(p.podium[0]);
  const mine = champ?.id === app.me.key;
  sfx.fanfare();
  J.slam(champ ? champ.name : t('ph_over'), { sub: t('champ'), art: champ ? avatar(champ) : mark(), color: RED, ms: 2300, rays: false });
  setTimeout(() => {
    if (app.pub?.phase !== 'over') return;
    J.burst($('#results .p1 .av'), { n: 30, colors: [RED, '#7a1a15'], kinds: ['ember', 'shard'], speed: 11 });
    sfx.land();
    if (mine) buzz([30, 50, 30, 50, 80]);
  }, 2700);
}

function onFx(m) {
  const p = P(m.from);
  if (!p) return;
  const row = seatOf(m.from);
  const visible = row && row.offsetParent ? row.querySelector('.av') : null;
  if (m.k === 'react') { sfx.pop(); floatSticker(m.e, p.name, visible); J.move(visible, 'thud'); return; }
  if (m.k === 'chat') {
    sfx.chat();
    const b = document.createElement('div');
    b.className = 'bubble';
    b.innerHTML = `<b>${esc(p.name)}</b>`;
    b.appendChild(document.createTextNode(m.text));
    const r = visible ? visible.getBoundingClientRect() : null;
    const existing = $$('.bubble').length;
    b.style.left = Math.max(8, Math.min(innerWidth - 250, r ? r.left + 10 : 16)) + 'px';
    b.style.top = (r ? r.bottom + 6 : 110) + existing * 58 + 'px';
    document.body.appendChild(b);
    setTimeout(() => { b.style.opacity = 0; }, 4400);
    setTimeout(() => b.remove(), 4800);
  }
}


function setHtml(el, html) {
  if (el._h === html) return false;
  el._h = html;
  el.innerHTML = html;
  return true;
}

function presetOf(s) {
  const hit = PRESETS.find((pr) => Object.entries(pr.patch).every(([k, v]) => s[k] === v));
  return hit ? hit.id : 'custom';
}

function renderLobby() {
  const p = app.pub;
  if (!p) return;
  if (!$('#lobbyLogo').firstChild) $('#lobbyLogo').innerHTML = logo('mean-meme-card-club');
  $('#topCode').innerHTML = `<span class="${app.codeShown ? '' : 'blur'}">${esc(p.code)}</span>${ic('eye')}`;
  $$('.host-only').forEach((e) => { e.hidden = !isHost(); });
  const n = p.players.filter((x) => !x.spectator).length;
  $('#lobbyCount').textContent = `${n}/50`;
  const want = Math.min(50, Math.max(6, n + 2));
  const empties = Math.max(0, want - p.players.length);
  setHtml($('#lobbyPlayers'), p.players.map((x) => `<div class="sh-seat lp ${x.id === app.me.key ? 'me' : ''} ${x.on || x.bot ? '' : 'off'}" data-pid="${esc(x.id)}">
      ${avatar(x)}<span class="nm">${esc(x.name)}</span><span class="tg">${x.id === p.hostId ? ic('crown') : ''}${x.bot ? ic('robot') : ''}${x.spectator ? ic('eye') : ''}</span>
      ${isHost() && x.id !== app.me.key && !x.rando ? `<button class="x" data-kick="${esc(x.id)}" aria-label="${esc(t('remove'))}">${ic('x')}</button>` : ''}</div>`).join('')
    + Array.from({ length: empties }, () => `<div class="sh-seat empty"><span class="av none">${ic('plus')}</span><span class="nm">${esc(t('emptySeat'))}</span></div>`).join(''));

  const s = p.settings;
  const cur = presetOf(s);
  const ro = isHost() ? '' : 'ro';
  setHtml($('#presetPanel'), `<div class="sh-head"><h2>${esc(t('roomStyle'))}</h2>${isHost() ? `<button class="lc-btn small ghost" data-action="rules">${ic('question')}${esc(t('howTo'))}</button>` : `<span class="sh-count">${esc(t('hostOnly'))}</span>`}</div>
    <div class="sh-presets">${PRESETS.map((pr) => `<button class="sh-pre ${cur === pr.id ? 'on' : ''} ${ro}" data-preset="${pr.id}"><span class="ic">${ic(pr.icon)}</span><b>${esc(t('pre_' + pr.id))}</b><small>${esc(t('pre_' + pr.id + '_d'))}</small></button>`).join('')}
      <button class="sh-pre custom ${cur === 'custom' ? 'on' : ''}" data-action="custom"><span class="ic">${ic('gear')}</span><b>${esc(t('pre_custom'))}</b><small>${esc(t(cur === 'custom' ? 'pre_custom_on' : 'pre_custom_d'))}</small></button></div>
    <div class="sh-chips">${[['rando', 'robot', s.rando, t('chipRando')], ['blanks', 'pencil', s.blanks, t('chipBlanks') + (s.blanks ? ` ×${s.blanks}` : '')], ['swaps', 'swap', s.swaps, t('chipSwaps')], ['crude', 'fire', s.crude, t('chipCrude')]].map(([k, i, on, l]) => `<button class="lc-chip ${on ? 'on' : ''} ${ro}" data-chip="${k}">${ic(i)}${esc(l)}</button>`).join('')}</div>`);
  const chips = p.packNames.map((nm) => `<span>${esc(packName(nm))}</span>`).join('') + (p.packCount > p.packNames.length ? `<span>${esc(t('morePacks', { n: p.packCount - p.packNames.length }))}</span>` : '');
  setHtml($('#deckPanel'), `<div class="deckrow">${mark()}<div><h3>${esc(t('deck'))} · ${esc(t('deckPacks', { n: p.packCount }))}</h3><div class="packchips">${chips}</div>
    ${isHost() ? `<button class="lc-btn small" data-action="packs">${ic('cards')}${esc(t('choosePacks'))}</button>` : ''}${p.mixed ? `<p class="warn">${esc(t('mixedWarn'))}</p>` : ''}</div></div>`);

  const active = p.players.filter((x) => x.on && !x.spectator).length;
  const short = Math.max(0, 3 - active);
  const sb = $('#startBtn');
  if (!sb.dataset.busy) { setHtml(sb, `${ic('play')}${esc(t('start'))}`); sb.disabled = short > 0; }
  $('#startWhy').textContent = !isHost() ? t('waitHost') : short > 0 ? t('needMore', { n: short }) : t('readyGo', { n: active });
  if (app.custom) refreshCustom();
  lobbyUi().update();
}

let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'mean-meme-card-club',
      name: () => t('gameName'),
      tagline: () => t('tagline'),
      code: () => app.code || app.pub?.code || '',
      link: () => inviteUrl(),
      shown: () => app.codeShown,
      toggleShown: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
      count: () => (app.pub?.players || []).filter((x) => x.on && !x.spectator).length,
      min: () => 3,
      host: () => isHost(),
      me: () => app.me.key,
      players: () => (app.pub?.players || []).filter((x) => !x.spectator),
      invite: () => openInvite(),
      previewFrom: '#howto',
    });
  }
  return lobbyRef;
}

function setRows() {
  const s = app.pub.settings;
  const secFmt = (v) => (v ? (v >= 60 ? t('mins', { n: v / 60 }) : t('secs', { n: v })) : t('off'));
  const rows = [
    { k: 'goal', fmt: (v) => (v || t('endless')) },
    { k: 'hand' },
    { k: 'submitSecs', l: 's_sub', fmt: secFmt },
    { k: 'judgeSecs', l: 's_judge', fmt: secFmt },
    { k: 'blanks', fmt: (v) => (v || t('none')) },
    { k: 'rando', tog: true },
    { k: 'swaps', tog: true },
    { k: 'crude', tog: true },
  ];
  const html = rows.map((r) => {
    const lk = r.l || 's_' + r.k;
    const v = s[r.k];
    const ctl = r.tog
      ? `<button class="sh-tog ${v ? 'on' : ''}" data-set="${r.k}" aria-pressed="${!!v}" aria-label="${esc(t(lk))}"></button>`
      : `<div class="sh-step"><button data-set="${r.k}" data-d="-1" aria-label="−">−</button><b>${esc(r.fmt ? r.fmt(v) : v)}</b><button data-set="${r.k}" data-d="1" aria-label="+">+</button></div>`;
    return `<div class="sh-setrow"><span>${t(lk)}<small>${t(lk + '_d')}</small></span>${ctl}</div>`;
  }).join('');
  const ids = app.pub.packIds;
  const zhOnly = ids.length && ids.every((id) => id.startsWith('zh'));
  const sOnly = ids.join() === 's';
  const deck = `<div class="sh-setrow"><span>${t('s_deck')}<small>${t('s_deck_d')} · ${t('deckPacks', { n: app.pub.packCount })}</small></span></div>
    <div class="sh-row"><div class="sh-seg grow"><button data-deck="zh" class="${zhOnly ? 'on' : ''}">${t('dk_zh')}</button><button data-deck="s" class="${sOnly ? 'on' : ''}">${t('dk_s')}</button></div><button class="lc-btn small" data-action="packs">${t('choosePacks')}</button></div>`;
  return `<div class="sh-set">${html}${deck}</div>`;
}

function openCustom() {
  if (!app.pub) return;
  app.custom = openSheet(`<h2>${ic('gear')}${esc(t('customTitle'))}</h2><div id="customSets" class="${isHost() ? '' : 'sh-ro'}">${setRows()}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`);
}
function refreshCustom() {
  const box = document.getElementById('customSets');
  if (box && app.pub) setHtml(box, setRows());
}

function changeSetting(el) {
  if (!isHost()) return;
  const s = app.pub.settings;
  const k = el.dataset.set;
  let v;
  if (el.classList.contains('sh-tog')) v = !s[k];
  else {
    const list = STEP_LISTS[k];
    const i = Math.max(0, list.indexOf(s[k]));
    v = list[Math.max(0, Math.min(list.length - 1, i + Number(el.dataset.d)))];
  }
  sfx.select();
  app.host.act({ a: 'settings', patch: { [k]: v } });
}

function inviteUrl() {
  return location.origin + location.pathname + '?room=' + app.code;
}

function openInvite() {
  const url = inviteUrl();
  const msg = `${t('invMsg')} ${app.code} ${url}`;
  const s = openSheet(`<h2>${ic('share')}${esc(t('invTitle'))}</h2><div class="inv"><div class="inv-code">${esc(app.code)}</div><div class="qr">${qrSvg(url)}</div></div>
    <div class="sh-actions"><a class="lc-btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-x="copy">${ic('copy')}${esc(t('copyLink'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-x="share">${ic('share')}${esc(t('share'))}</button>` : ''}<button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`);
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    if (b.dataset.x === 'copy') copyInvite();
    if (b.dataset.x === 'share') navigator.share({ title: t('gameName'), text: msg, url }).catch(() => {});
  });
}

function copyInvite() {
  const url = inviteUrl();
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
    () => toast(t('copied'), 'good'),
    () => openSheet(`<h2>${t('invTitle')}</h2><input class="lc-input" value="${esc(url)}" readonly onclick="this.select()"><div class="sh-actions"><button class="lc-btn primary" data-close>${t('close')}</button></div>`),
  );
}

async function openPacks() {
  if (!isHost()) return;
  const sh = openSheet(`<h2>${ic('cards')}${esc(t('packsTitle'))}</h2><p class="center">${t('packsLoading')}</p>`, { cls: 'wide packs' });
  let ds = null;
  let offline = false;
  try { ds = await loadDataset(); } catch { offline = true; }
  if (app.sheet !== sh) return;
  renderPacksSheet(sh.el.querySelector('.mm-sheet'), {
    cat: catalogue(ds),
    selected: app.pub.packIds,
    offline,
    onSave: (ids) => { app.host.act({ a: 'settings', patch: { packs: ids } }); closeSheet(); toast(t('packsUpdated'), 'good'); },
    onCancel: closeSheet,
  });
}

function lenCls(text) {
  const n = String(text || '').length;
  return n > 230 ? 'len-xl' : n > 120 ? 'len-l' : n > 70 ? 'len-m' : '';
}

function nowLine() {
  const p = app.pub;
  const j = P(p.judge);
  const me = meP();
  const jn = j ? `<b>${esc(j.name)}</b>` : esc(t('theJudge'));
  if (p.phase === 'wait') return esc(tx(p.note || 'Waiting for more players…'));
  if (me?.spectator && p.phase !== 'result' && p.phase !== 'over') return p.phase === 'submit' ? t('now_spec_sub', { judge: jn }) : t('now_spec_judge', { judge: jn });
  if (p.phase === 'submit') {
    if (amJudge()) return t('now_judge_wait');
    if (me?.sub) return t('now_locked');
    return p.black?.pick > 1 ? t('now_pickN', { n: p.black.pick, judge: jn }) : t('now_pick1', { judge: jn });
  }
  if (p.phase === 'judge') {
    if (amJudge()) return p.reveal < p.subs.length ? t('now_flip') : t('now_choose');
    return t('now_reading', { judge: jn });
  }
  if (p.phase === 'result') {
    const w = P(p.winner?.pid);
    return w ? t('now_won', { who: `<b>${esc(w.name)}</b>` }) + (p.note ? ` ${esc(tx(p.note))}` : '') : esc(tx(p.note));
  }
  const w = P(p.podium?.[0]);
  return w ? t('now_gameWon', { who: `<b>${esc(w.name)}</b>` }) : t('ph_over');
}

function myTurn() {
  const p = app.pub;
  if (canSubmit()) return 'play';
  return amJudge() && p.phase === 'judge' ? 'judge' : '';
}

function renderNow() {
  const p = app.pub;
  const mine = myTurn();
  document.body.classList.toggle('sh-my-turn', !!mine);
  const el = $('#now');
  el.hidden = p.phase === 'over';
  const who = p.phase === 'result' ? P(p.winner?.pid) : P(p.judge);
  const left = p.players.filter((x) => x.on && !x.spectator && x.id !== p.judge && !x.sub).length;
  const line = nowLine();
  $('#phaseSub').innerHTML = document.documentElement.classList.contains('ff-land') && p.phase !== 'over' ? line : esc(`${p.settings.goal ? t('toGoal', { n: p.settings.goal }) : t('endlessSub')} · ${p.code}`);
  if (setHtml(el, `${who ? avatar(who, 's') : ''}<span class="txt">${line}</span>${p.phase === 'submit' && !mine && left ? `<i class="nx">${esc(t('turn_left', { n: left }))}</i>` : ''}`)) J.move(el, 'pop', { ms: 240 });
  el.classList.toggle('mine', !!mine);
}

function renderScoreboard() {
  const p = app.pub;
  const list = [...p.players].sort((a, b) => b.score - a.score || (a.spectator - b.spectator));
  const top = list[0]?.score || 0;
  const html = `<div class="sb-title"><b>${esc(t('scores'))}</b><span>${esc(t('nPlaying', { n: list.filter((x) => !x.spectator).length }))}</span></div><div class="sb-list">` + list.map((x) => {
    const judge = x.id === p.judge && p.phase !== 'over';
    const st = x.spectator ? t('st_spec') : !x.on ? t('st_away') : judge ? t('st_judge') : p.phase === 'submit' ? (x.sub ? t('st_played') : t('st_think')) : '';
    const done = p.phase === 'submit' && x.sub;
    return `<div class="sb ${judge ? 'judge' : ''} ${done ? 'done' : ''} ${x.on ? '' : 'off'} ${x.id === app.me.key ? 'me' : ''} ${x.score && x.score === top ? 'lead' : ''}" data-pid="${esc(x.id)}" title="${esc(x.name)}">
      <span class="fc">${avatar(x)}${judge ? `<i class="mk">${ic('crown')}</i>` : done ? `<i class="mk ok">${ic('check')}</i>` : ''}</span><div class="who"><div class="nm">${esc(x.id === app.me.key ? t('you') : x.name)}</div><div class="st">${esc(st)}</div></div><div class="sc">${x.score}</div></div>`;
  }).join('') + '</div>';
  const old = $('#scoreboard .sb-list')?.scrollLeft || 0;
  if (setHtml($('#scoreboard'), html)) $('#scoreboard .sb-list').scrollLeft = old;
}

function renderTable(prev, won = false) {
  const p = app.pub;
  if (!p || p.phase === 'lobby') return;
  const over = p.phase === 'over';
  $('#phaseTitle').textContent = over ? t('ph_over') : `${t('round', { n: p.round })} · ${t('ph_' + p.phase)}`;
  $('#table').dataset.ph = p.phase;
  $('#board').hidden = over;
  $('#results').hidden = !over;
  renderScoreboard();
  renderNow();
  renderStage(prev, won);
  renderHand();
  fitBlack();
  const area = $('#subsArea');
  if (!area._fit && area.querySelector('.spread')) { area._fit = true; fitText(area); }
}

function blackCard(text, answers, pick = 1) {
  return `<div class="mm-black ${lenCls(text + (answers || []).join(' '))}" id="blackCard"><div class="tx">${blackHtml(text, answers)}</div><div class="brand">${pick > 1 ? `<span class="pick">${esc(t('pickN', { n: pick }))}</span>` : ''}<span>${mark()}</span></div></div>`;
}

const whiteCard = (text, { cls = '', attr = '', n = 0 } = {}) => `<div class="mm-white ${lenCls(text)} ${cls}" ${attr}><div class="tx">${esc(text)}</div>${mark('mk-w')}${n ? `<span class="slot-n">${n}</span>` : ''}</div>`;
function subFace(sub) {
  return sub.cards.map((c, i) => whiteCard(c, { n: sub.cards.length > 1 ? i + 1 : 0 })).join('');
}

function fitText(root) {
  const cards = [...root.querySelectorAll('.mm-white .tx')];
  cards.forEach((x) => { x.style.fontSize = ''; });
  for (let k = 0; k < 9; k++) {
    const big = cards.filter((x) => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1);
    if (!big.length) break;
    const sizes = big.map((x) => parseFloat(getComputedStyle(x).fontSize));
    big.forEach((x, i) => { x.style.fontSize = `${Math.max(11.5, sizes[i] * 0.93)}px`; });
  }
  cards.forEach((x) => { x.style.overflowWrap = x.scrollWidth > x.clientWidth + 1 ? 'anywhere' : ''; });
}


function fitBlack() {
  const card = $('#blackCard');
  const tx = card?.querySelector('.tx');
  if (!tx || !isPhone() || !card.offsetParent) return;
  tx.style.fontSize = '';
  for (let k = 0; k < 12 && card.scrollHeight > card.clientHeight + 1; k++) tx.style.fontSize = `${Math.max(12, parseFloat(getComputedStyle(tx).fontSize) * .94)}px`;
}

function renderStage(prev, won) {
  const p = app.pub;
  const top = $('#stageTop');
  const area = $('#subsArea');
  const bar = $('#stageBar');
  const board = $('#board');
  board.className = `toy-table stage ph-${p.phase}`;
  if (p.phase === 'wait') {
    setHtml(top, blackCard(tx(p.note || 'Waiting for more players…'), null));
    setHtml(area, '');
    setHtml(bar, isHost() ? `<button class="lc-btn" data-action="addbot">${ic('robot')}${esc(t('addBot'))}</button><button class="lc-btn ghost" data-action="tolobby">${esc(t('backLobby'))}</button>` : '');
    return;
  }
  if (p.phase === 'over') { renderOver(); return; }
  if (!p.black) return;

  if (p.phase === 'submit') {
    const mine = app.sel.map((c) => app.hand.find((h) => h.c === c)).filter(Boolean);
    const answers = canSubmit() && mine.length ? mine.map((h) => (h.blank ? app.texts[h.c] || '…' : h.t)) : null;
    setHtml(top, blackCard(p.black.text, answers, p.black.pick));
    const subs = p.players.filter((x) => x.on && !x.spectator && x.id !== p.judge);
    const k = Math.min(p.subCount, 8);
    setHtml(area, `<div class="drop" id="dropZone"><div class="pile" id="pile">${Array.from({ length: k }, (_, i) => `<div class="fbk" style="--k:${i}">${mark()}</div>`).join('')}</div>
      <div class="cnt"><b>${p.subCount}</b> / ${subs.length}</div>${canSubmit() ? `<p>${esc(t('dropHint'))}</p>` : ''}</div>`);
    setHtml(bar, '');
    return;
  }

  const n = p.subs.length;
  const shown = p.phase === 'judge' ? (p.focus >= 0 ? p.focus : p.reveal - 1) : p.winner ? p.winner.idx : -1;
  const sub = shown >= 0 ? p.subs[shown] : null;
  setHtml(top, blackCard(p.black.text, sub ? sub.cards : null, p.black.pick));
  const judge = amJudge() && p.phase === 'judge';
  const items = p.subs.map((s, i) => {
    if (!s) {
      const next = judge && i === p.reveal;
      return `<div class="mm-sub ${next ? 'next' : ''}" data-sub="${i}" ${next ? 'data-reveal="1"' : ''}><div class="fbk">${mark()}</div><span class="num">${i + 1}</span></div>`;
    }
    const win = p.winner && p.winner.idx === i;
    const owner = s.pid ? P(s.pid) : null;
    const cls = [judge && p.reveal >= n ? 'can' : '', p.phase === 'judge' && p.focus === i ? 'focus' : '', p.phase === 'judge' && p.focus < 0 && i === shown ? 'read' : '', win ? 'win' : '', p.winner && !win ? 'lose' : ''].join(' ');
    return `<div class="mm-sub ${cls} ${s.cards.length > 1 ? 'multi' : ''}" data-sub="${i}"><div class="face">${subFace(s)}</div><span class="num">${i + 1}</span>${win ? `<span class="crown">${SEAL}</span>` : ''}${owner ? `<div class="own">${avatar(owner, 's')}<span>${esc(owner.name)}</span></div>` : s.pid ? `<div class="own"><span>${esc(t('leftPlayer'))}</span></div>` : ''}</div>`;
  }).join('');
  if (setHtml(area, `<div class="spread ${n <= 4 ? 'few' : ''}">${items}</div>`)) area._fit = false;
  let b = '';
  if (judge) b = p.reveal < n ? `<button class="lc-btn big primary" data-action="revealNext">${ic('eye')}${esc(t('flipOne'))}</button><button class="lc-btn ghost" data-action="revealAll">${esc(t('flipAll'))}</button>` : `<button class="lc-btn big primary" data-action="crown" ${p.focus >= 0 ? '' : 'disabled'}>${ic('check')}${esc(t('crown'))}</button>`;
  else if (p.phase === 'result' && isHost()) b = `<button class="lc-btn big" data-action="next">${ic('play')}${esc(t('nextRound'))}</button>`;
  setHtml(bar, b);
}

function renderOver() {
  const p = app.pub;
  const pod = p.podium.map((id) => P(id)).filter(Boolean);
  const champ = pod[0];
  const best = champ ? p.hall.find((h) => h.pid === champ.id) : null;
  const ranked = [...p.players].filter((x) => !x.spectator).sort((a, b) => b.score - a.score);
  const podium = [[pod[1], 2], [pod[0], 1], [pod[2], 3]].filter(([x]) => x).map(([x, k]) => `<div class="pd p${k}">${k === 1 ? `<span class="crown">${ic('crown')}</span>` : ''}${avatar(x)}<span class="nm">${esc(x.name)}</span><div class="blk">${k}<small>${esc(t('ptsN', { n: x.score }))}</small></div></div>`).join('');
  setHtml($('#results'), `<div class="res-top"><h2 class="res-h">${esc(champ ? t('now_gameWonP', { who: champ.name }) : t('ph_over'))}</h2><div class="lc-podium">${podium}</div>
    <div class="sh-actions res-act">${isHost() ? `<button class="lc-btn big primary" data-action="again">${ic('rotate')}${esc(t('playAgain'))}</button><button class="lc-btn big ghost" data-action="tolobby">${esc(t('backLobby'))}</button>` : `<p>${esc(t('waitNew'))}</p>`}</div></div>
    <div class="res-side">${best ? `<div class="mm-black ${lenCls(best.text)}"><small>${esc(t('bestCard'))}</small><div class="tx">${hallHtml(best.text)}</div></div>` : ''}
    <div class="lc-card res-list"><h3>${esc(t('points'))}</h3>${ranked.map((x, i) => scoreRow(x, i)).join('')}</div></div>
    ${p.hall.length ? `<section class="res-hall"><h3>${esc(t('hall'))}</h3><div class="hall">${p.hall.map(hallItem).join('')}</div></section>` : ''}`);
}

function scoreRow(x, i, tag = '') {
  return `<div class="rl-row ${i === 0 && x.score ? 'win' : ''}"><b>${i + 1}</b>${avatar(x, 's')}<span class="nm">${esc(x.name)}${tag}</span><span class="tot">${x.score}</span></div>`;
}

function hallItem(h) {
  const o = P(h.pid);
  return `<div class="hi"><div>${hallHtml(h.text)}</div><div class="by">${o ? avatar(o, 's') + esc(o.name) : esc(t('someoneLeft'))} · ${esc(t('roundN', { n: h.round }))}</div></div>`;
}

function fitHand(el = $('#hand')) {
  const hs = initHScroll(el);
  el.classList.remove('lc-hscroll');
  requestAnimationFrame(() => hs?.update());
}
addEventListener('resize', () => fitHand());

function renderHand() {
  const p = app.pub;
  const handEl = $('#hand');
  const me = meP();
  const can = canSubmit();
  const over = p.phase === 'over';
  $('#handDock').hidden = over;
  handEl.hidden = !me || me.spectator || p.phase !== 'submit' || amJudge() || veiled();
  handEl.classList.toggle('locked', !can);
  const ids = app.hand.map((h) => h.c).join(',');
  if (handEl._ids !== ids) {
    const old = new Set((handEl._ids || '').split(',').filter(Boolean));
    const first = !old.size;
    handEl._ids = ids;
    handEl.innerHTML = app.hand.map((h) => (h.blank
      ? `<div class="mm-white blank-card" data-card="${h.c}"><div class="tx">${ic('pencil')}<span class="bl">${esc(t('blankCard'))}</span></div></div>`
      : whiteCard(h.t, { attr: `data-card="${h.c}"` }))).join('');
    handEl._fit = false;
    if (!first) $$('#hand .mm-white').filter((c) => !old.has(c.dataset.card)).forEach((c, i) => J.move(c, 'drop', { ms: 440, delay: 350 + i * 60 }));
  }
  if (!handEl.hidden && !handEl._fit) { handEl._fit = true; fitText(handEl); }
  fitHand(handEl);
  $$('#hand .mm-white').forEach((el) => {
    const i = app.sel.indexOf(Number(el.dataset.card));
    el.classList.toggle('sel', i >= 0);
    const bl = el.querySelector('.bl');
    if (bl) {
      const typed = app.texts[Number(el.dataset.card)];
      bl.textContent = typed && i >= 0 ? typed : t('blankCard');
    }
    let n = el.querySelector('.slot-n');
    if (i >= 0 && p.black?.pick > 1) {
      if (!n) { n = document.createElement('span'); n.className = 'slot-n'; el.appendChild(n); }
      n.textContent = i + 1;
    } else if (n) n.remove();
  });
  let bar = '';
  if (can) {
    const pick = p.black?.pick || 1;
    const ready = app.sel.length === pick;
    bar = ready
      ? `<button class="lc-btn primary" data-action="play">${ic('up')}${esc(t(pick > 1 ? 'playThese' : 'playThis'))}</button><button class="lc-btn ghost" data-action="clearsel">${esc(t('undo'))}</button>`
      : `<span class="hint">${esc(pick > 1 ? t('chooseMore', { n: pick - app.sel.length }) : t('dragHint'))}</span>`;
    if (p.settings.swaps && me.score >= 1 && !ready) bar += `<button class="lc-btn ghost small" data-action="swap">${ic('swap')}${esc(t('swapBtn'))}</button>`;
  } else if (me && !me.spectator && amJudge() && p.phase === 'submit') bar = `<span class="hint">${esc(t('judgeRest'))}</span>`;
  else if (me?.sub && p.phase === 'submit') bar = `<span class="hint">${esc(t('lockedWait'))}</span>`;
  if (setHtml($('#handBar'), bar)) J.move($('#handBar [data-action="play"]'), 'pop', { ms: 260 });
}

async function choose(c, viaDrag = false) {
  if (!canSubmit()) return;
  const p = app.pub;
  const i = app.sel.indexOf(c);
  if (i >= 0) {
    app.sel.splice(i, 1);
    sfx.deselect();
    renderTable(app.pub);
    return;
  }
  const h = app.hand.find((x) => x.c === c);
  if (!h) return;
  if (h.blank) {
    const typed = await prompt(t('writeOwn'), t('writePh'), 120);
    if (!typed) return;
    app.texts[c] = typed;
  }
  if (app.sel.length >= p.black.pick) app.sel.shift();
  app.sel.push(c);
  sfx.select();
  buzz(10);
  renderTable(app.pub);
  if (viaDrag && p.black.pick === 1) playSelected();
}

function playSelected() {
  const p = app.pub;
  if (!canSubmit() || app.sel.length !== p.black.pick) return;
  const ids = [...app.sel];
  const texts = {};
  for (const c of ids) if (c < 0) texts[c] = app.texts[c] || '';
  app.playFrom = ids.map((c) => {
    const el = document.querySelector(`#hand .mm-white[data-card="${c}"]`);
    const at = ctr(el) || { x: innerWidth / 2, y: innerHeight - 100, w: 120 };
    const g = el?.cloneNode(true);
    if (g) { g.classList.remove('sel'); g.style.width = `${at.w}px`; g.style.height = `${el.offsetHeight}px`; }
    return { ...at, html: g ? g.outerHTML : cardBack(at.w) };
  });
  sfx.play();
  buzz(25);
  app.sel = [];
  act('submit', { ids, texts });
}

let drag = null;
let suppressClickUntil = 0;
function setupDrag() {
  const hand = $('#hand');
  hand.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.mm-white');
    if (!card || !canSubmit() || e.button > 0) return;
    drag = { card, x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dy > -14 || Math.abs(dx) > Math.abs(dy)) {
        if (Math.abs(dx) > 14) drag = null;
        return;
      }
      drag.on = true;
      const r = drag.card.getBoundingClientRect();
      const ghost = drag.card.cloneNode(true);
      ghost.classList.remove('sel');
      ghost.style.width = r.width + 'px';
      ghost.style.height = r.height + 'px';
      drag.ox = e.clientX - r.left;
      drag.oy = e.clientY - r.top;
      drag.ghost = ghost;
      drag.card.style.opacity = '0.3';
      $('#dragLayer').appendChild(ghost);
      try { drag.card.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      sfx.select();
    }
    drag.ghost.style.left = e.clientX - drag.ox + 'px';
    drag.ghost.style.top = e.clientY - drag.oy + 'px';
    const dz = $('#dropZone');
    const zone = dz && dz.offsetParent ? dz : $('#blackCard');
    const over = zone && hitTest(zone, e.clientX, e.clientY, 60);
    if (zone) zone.classList.toggle('hot', !!over);
    drag.over = over;
  }, { passive: true });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    d.card.style.opacity = '';
    $('#dropZone')?.classList.remove('hot');
    $('#blackCard')?.classList.remove('hot');
    suppressClickUntil = performance.now() + 300;
    const g = d.ghost.getBoundingClientRect();
    d.ghost.remove();
    if (!d.over) J.fly(d.card.outerHTML.replace('style="', `style="width:${g.width}px;height:${g.height}px;`), { x: g.left + g.width / 2, y: g.top + g.height / 2 }, ctr(d.card), { dur: 240, arc: 0, from: 1, scale: 1 });
    if (d.over) choose(Number(d.card.dataset.card), true);
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

function hitTest(el, x, y, pad = 0) {
  const r = el.getBoundingClientRect();
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

mountChat($('#tblChat'));

function openHall() {
  const h = app.pub?.hall || [];
  openSheet(`<h2>${ic('trophy')}${esc(t('hall'))}</h2>${h.length ? `<div class="hall">${h.map(hallItem).join('')}</div>` : `<p>${esc(t('hallEmpty'))}</p>`}<div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`, { cls: 'wide' });
}

function openRules() {
  openSheet(`<h2>${ic('question')}${esc(t('howTo'))}</h2><div class="rules">${t('rulesBody')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

function openCredits() {
  openSheet(`<h2>${esc(t('credits'))}</h2><div class="rules">${t('creditsBody')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

function openScores() {
  const p = app.pub;
  const list = [...p.players].filter((x) => !x.spectator).sort((a, b) => b.score - a.score);
  const s = openSheet(`<h2>${ic('trophy')}${esc(t('scores'))}</h2><div class="res-list">${list.map((x, i) => scoreRow(x, i, x.id === p.judge && p.phase !== 'over' ? ` · ${esc(t('st_judge'))}` : '')).join('')}</div>
    <div class="sh-actions">${p.hall.length ? `<button class="lc-btn ghost" data-x="hall">${esc(t('m_hall'))}</button>` : ''}<button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
  s.el.addEventListener('click', (e) => { if (e.target.closest('[data-x="hall"]')) openHall(); });
}

function openMenu() {
  const p = app.pub;
  const inGame = p && p.phase !== 'lobby';
  const others = p ? p.players.filter((x) => x.id !== app.me.key && !x.rando) : [];
  const hostBlock = isHost() && inGame ? `<h3 class="sect">${t('m_host')}</h3><div class="mlist">
      ${p.phase === 'result' || p.phase === 'wait' ? `<button class="lc-btn" data-m="next">${ic('play')}${t('h_next')}</button>` : ''}
      ${p.phase === 'submit' || p.phase === 'judge' ? `<button class="lc-btn" data-m="next">${ic('play')}${t(p.phase === 'judge' ? 'h_forceJ' : 'h_force')}</button>` : ''}
      <button class="lc-btn ghost" data-m="addbot">${ic('robot')}${t('addBot')}</button>
      <button class="lc-btn ghost" data-m="rando">${ic('dice')}${t('chipRando')} · ${t(p.settings.rando ? 'on' : 'off')}</button>
      <button class="lc-btn ghost" data-m="invite">${ic('share')}${t('invite')}</button></div>
    <h3 class="sect">${t('h_players')}</h3>${others.map((x) => `<div class="prow">${avatar(x, 's')}<span class="nm">${esc(x.name)}${x.on ? '' : ` <span>${t('away')}</span>`}</span><button class="lc-btn small ghost" data-kick="${esc(x.id)}">${t('remove')}</button></div>`).join('') || `<p>${t('nobody')}</p>`}` : '';
  const s = openSheet(`<h2>${ic('gear')}${esc(t('menu'))}</h2><div class="menu">
    <div class="sh-setrow"><span>${t('m_lang')}</span><button class="lc-btn small ghost" data-m="lang">${getLang() === 'zh' ? 'English' : '中文'}</button></div>
    ${fxSettings()}
    <div class="mlist">${inGame ? `<button class="lc-btn ghost" data-m="hall">${ic('trophy')}${t('m_hall')}</button>` : ''}<button class="lc-btn ghost" data-m="rules">${ic('question')}${t('m_rules')}</button></div>
    ${hostBlock}</div>
    <div class="sh-actions"><button class="lc-btn primary" data-close>${t('close')}</button></div>${exitRows()}`);
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const m = b.dataset.m;
    if (m === 'lang') { closeSheet(); toggleLang(); return; }
    if (m === 'hall') { openHall(); return; }
    if (m === 'rules') { openRules(); return; }
    if (m === 'invite') { openInvite(); return; }
    if (m === 'next') app.host.act({ a: 'next' });
    if (m === 'addbot') app.host.act({ a: 'bot' });
    if (m === 'rando') app.host.act({ a: 'settings', patch: { rando: !p.settings.rando } });
    closeSheet();
  });
}

setExit(() => ({ rename: app.pub && !app.display ? (n) => { app.me.name = n; closeSheet(); app.host?.act({ a: 'rename', name: n }); } : null, host: isHost(), others: app.pub?.players.some((p) => p.id !== app.me.key && !p.bot && !p.rando), leave: () => { closeSheet(); leaveRoom(false); }, end: isHost() && app.pub && app.pub.phase !== 'lobby' ? () => { closeSheet(); app.host.act({ a: 'lobby' }); } : null, endBody: t('endD') }));

let hurryUi = null;
function hurryLoop() {
  const p = app.pub;
  if (!hurryUi) {
    const el = $('#timer');
    if (!el) return;
    hurryUi = initHurry({ mount: el.parentNode, before: el, onHurry: () => { if (isHost()) { app.host.act({ a: 'hurry' }); sfx.pop(); } } });
  }
  const can = isHost() && p && !p.left && (p.phase === 'submit' || p.phase === 'judge') && !$('#table').hidden;
  if (!can) { hurryUi.update(null); return; }
  hurryUi.update(`${p.roundId}:${p.phase}:${p.subCount}:${p.reveal}`, p.phase === 'judge' ? (P(p.judge)?.name || '') : '');
}

function timerLoop() {
  hurryLoop();
  const p = app.pub;
  const el = $('#timer');
  if (!p || !p.left || !['submit', 'judge', 'result'].includes(p.phase) || $('#table').hidden) {
    el.hidden = true;
    return;
  }
  const rem = Math.max(0, p.left - (performance.now() - app.recvAt));
  const sec = Math.ceil(rem / 1000);
  el.hidden = false;
  $('#timerText').textContent = sec;
  const frac = p.dur ? Math.min(1, rem / p.dur) : 0;
  $('#timerBar').style.transform = `scaleX(${frac.toFixed(3)})`;
  const urgent = sec <= 10 && p.phase !== 'result' && (canSubmit() || (amJudge() && p.phase === 'judge'));
  el.classList.toggle('warn', sec <= 10 && p.phase !== 'result');
  if (urgent && sec !== app.lastTickSec && sec > 0) { app.lastTickSec = sec; sfx.tick(); J.move(el, 'pop', { ms: 260 }); }
}
setInterval(timerLoop, 250);

document.addEventListener('click', async (e) => {
  const kick = e.target.closest('[data-kick]');
  if (kick && isHost()) {
    const x = P(kick.dataset.kick);
    closeSheet();
    if (x && await ask(t('removeQ'), t('removeD', { name: esc(x.name) }), t('remove'), true)) app.host.act({ a: 'kick', pid: x.id });
    return;
  }
  const pre = e.target.closest('[data-preset]');
  if (pre && isHost()) { const pr = PRESETS.find((x) => x.id === pre.dataset.preset); app.host.act({ a: 'settings', patch: pr.patch }); sfx.pop(); return; }
  const chip = e.target.closest('[data-chip]');
  if (chip && isHost()) {
    const s = app.pub.settings;
    const k = chip.dataset.chip;
    app.host.act({ a: 'settings', patch: { [k]: k === 'blanks' ? (s.blanks ? 0 : 25) : !s[k] } });
    sfx.select();
    return;
  }
  const set = e.target.closest('#customSets [data-set]');
  if (set) { changeSetting(set); return; }
  const deck = e.target.closest('[data-deck]');
  if (deck && isHost()) { app.host.act({ a: 'settings', patch: { packs: presetPacks(catalogue(null), deck.dataset.deck) } }); sfx.pop(); return; }
  const react = e.target.closest('[data-react]');
  if (react) {
    send({ t: 'react', e: react.dataset.react });
    if (app.role === 'client') { sfx.pop(); floatSticker(react.dataset.react, app.me.name, react); }
    return;
  }
  const handCard = e.target.closest('#hand .mm-white');
  if (handCard) {
    if (performance.now() < suppressClickUntil) return;
    choose(Number(handCard.dataset.card));
    return;
  }
  const unsel = e.target.closest('[data-unsel]');
  if (unsel) { choose(Number(unsel.dataset.unsel)); return; }
  const sub = e.target.closest('.mm-sub');
  if (sub && amJudge() && app.pub.phase === 'judge') {
    const i = Number(sub.dataset.sub);
    if (sub.dataset.reveal) act('reveal');
    else if (app.pub.subs[i] && app.pub.reveal >= app.pub.subs.length) act('focus', { idx: i });
    else if (app.pub.subs[i]) toast(t('flipFirst'));
    return;
  }
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'lang': toggleLang(); break;
    case 'face': openFace(); break;
    case 'randname': app.me.name = randName(); $('#nameIn').value = app.me.name; saveMe(true); sfx.pop(); break;
    case 'create': if (needName()) beginHost(null); break;
    case 'join': {
      if (!needName()) return;
      const code = $('#codeIn').value.trim().toUpperCase();
      if (!/^[A-Z0-9]{5}$/.test(code)) { toast(t('badCode'), 'bad'); return; }
      beginJoin(code);
      break;
    }
    case 'resume': { const s = savedHost(); if (s) beginHost(s); break; }
    case 'forget': clearSavedHost(); $('#resumeBox').hidden = true; break;
    case 'rules': openRules(); break;
    case 'credits': openCredits(); break;
    case 'invite': openInvite(); break;
    case 'togglecode': app.codeShown = !app.codeShown; if (app.pub) renderLobby(); break;
    case 'custom': openCustom(); break;
    case 'packs': openPacks(); break;
    case 'start': {
      b.disabled = true;
      b.dataset.busy = '1';
      b.textContent = t('starting');
      b._h = null;
      const err = await app.host.act({ a: 'start' });
      delete b.dataset.busy;
      if (err) renderLobby();
      break;
    }
    case 'addbot': app.host.act({ a: 'bot' }); break;
    case 'tolobby': app.host.act({ a: 'lobby' }); break;
    case 'again': app.host.act({ a: 'lobby' }); app.host.act({ a: 'start' }); break;
    case 'play': playSelected(); break;
    case 'clearsel': app.sel = []; renderTable(app.pub); break;
    case 'swap':
      if (await ask(t('swapQ'), t('swapD'), t('swapOk'))) {
        $$('#hand .mm-white').slice(0, 10).forEach((c, i) => { const at = ctr(c); if (at) J.fly(cardBack(at.w), at, topMid(), { dur: 420, delay: i * 30, spin: 20, arc: 30 }); });
        sfx.swap();
        act('swap');
      }
      break;
    case 'revealNext': act('reveal'); break;
    case 'revealAll': act('revealAll'); break;
    case 'crown':
      if (app.pub.focus >= 0) act('pick', { idx: app.pub.focus });
      break;
    case 'next': app.host.act({ a: 'next' }); break;
    case 'scores': if (app.pub && app.pub.phase !== 'lobby') openScores(); break;
    case 'menu': openMenu(); break;
    default: break;
  }
});

$('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('[data-action="join"]').click(); });
$('#nameIn').addEventListener('change', () => saveMe());
window.addEventListener('beforeunload', (e) => {
  if (isHost() && app.pub && app.pub.players.some((p) => p.on && !p.bot && p.id !== app.me.key)) { e.preventDefault(); e.returnValue = ''; }
});

function rerender() {
  applyStatic();
  for (const sel of ['#presetPanel', '#deckPanel', '#scoreboard', '#stageTop', '#subsArea', '#stageBar', '#results', '#handBar', '#lobbyPlayers', '#now', '#startBtn']) { const el = $(sel); if (el) el._h = null; }
  $('#hand')._ids = null;
  renderHome();
  if (app.pub && app.pub.phase === 'lobby') renderLobby();
  else if (app.pub) renderTable(app.pub);
}
onLang(rerender);
let rzT = 0;
window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (app.pub && !$('#table').hidden) { $('#subsArea')._h = null; $('#hand')._fit = false; renderTable(app.pub); } }, 200); });
applyStatic();
initPwa({ toast });
setupDrag();
bindPeek(document.body, '#hand .mm-white, .mm-sub .face .mm-white', {
  pick: (el) => { const f = el.closest('.face'); return f ? [...f.querySelectorAll('.mm-white')] : el; },
  opts: () => ({ natural: true, cls: 'mm-peek', width: 1 }),
});
renderHome();
show('home');
hit('visit');

const seat = store('s', 'mmcc-seat');
const urlCode = (params.get('room') || '').toUpperCase();
const saved = savedHost();
if (modes.boot()) app.role = 'client';
else if (saved && urlCode === saved.code && saved.me?.key === app.me.key) {
  beginHost(saved);
} else if (seat && urlCode && seat.code === urlCode && app.me.name) {
  beginJoin(urlCode);
}

window.__mmcc = app;

initFeedback({ game: 'mean-meme-card-club' });
initVoice({ talkSelector: '.sb, .lp', me: () => app.me.key, enabled: () => !!app.pub && !!(app.host || app.client), players: () => app.pub?.players || [], toast });
initToy('mean-meme-card-club');
