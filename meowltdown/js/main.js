import { getNick } from '../../shared/nick.js';
import { initFeedback } from '../../shared/feedback.js';
import { initHurry } from '../../shared/hurry.js';
import { openPeek, bindPeek } from '../../shared/peek.js';
import { initHScroll } from '../../shared/hscroll.js';
import { initLobby } from '../../shared/lobby.js';
import { mountChat } from '../../shared/chat.js';
import { qrSvg } from '../../shared/qr.js';
import { deskZoom } from '../../shared/ff.js';
import { roomModes } from '../../shared/modes.js';
import { t, getLang, toggleLang, onLang, applyI18n } from '../../shared/i18n.js';
import { note, ui } from '../../shared/paper.js';
import * as J from '../../shared/juice.js';
import { ic } from '../../shared/icons.js';
import { logo } from '../../shared/logos.js';
import './strings.js';
import { joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, savedHost, clearSavedHost } from './host.js';
import { CARDS, PACKS, HOUSE, PLAYABLE, TARGETED } from './packs.js';
import { catPic, catAt, cardArt, BACK, STARE, COATS, LOOKS } from './avatars.js';
import * as F from './fx.js';
import { setMood, setDanger, kickMusic, duck, duckHard } from './music.js';
import { initPwa, keepAwake } from './pwa.js';
import * as V from './voice.js';
import { setExit, exitRows, askLeave } from '../../shared/leave.js';
import { initToy, fxSettings } from '../../shared/fxmenu.js';

const { sfx } = F;
const COLORS = ['#a8323a', '#2f5f96', '#b98b2e', '#2f7d58', '#b5602a', '#6a4a94', '#7c2036', '#2f7f7a', '#80573a', '#5b6472'];
const OLD_COLORS = ['#ff4f7b', '#3f8cff', '#ffcf3f', '#2ecf8f', '#ff9340', '#8a63ff', '#f43f5e', '#36d6c3', '#c98a52', '#7a86b8'];
const ORDER = ['coolant', 'hiss', 'nap', 'overload', 'target', 'peek', 'recal', 'scramble', 'bribe', 'reverse', 'bottom', 'contain', 'cat1', 'cat2', 'cat3', 'cat4', 'cat5', 'meltdown'];
const FN = { meltdown: 'boom', critical: 'crit', coolant: 'cool', hiss: 'hiss', overload: 'zap', target: 'zap', bribe: 'gold', peek: 'scan', recal: 'scan', scramble: 'mix', reverse: 'mix', nap: 'skip', bottom: 'skip', contain: 'skip' };
const FCOL = { boom: '#e0402c', crit: '#a06ad8', cool: '#7cc4d8', hiss: '#e0604a', zap: '#e8943c', gold: '#d8b25a', scan: '#9db8d8', mix: '#6fb8a0', skip: '#8fa7b8', cat: '#8fcf5c' };
const BADGE = { boom: 'warn', crit: 'skull', cool: 'shield', hiss: 'x', zap: 'bolt', gold: 'gift', scan: 'eye', mix: 'swap', skip: 'skip', cat: 'heart' };
const CLAW = '<svg class="claw" viewBox="0 0 120 120" aria-hidden="true"><path d="M30 8q26 46 14 102Q22 62 30 8z"/><path d="M60 4q26 50 12 110Q50 62 60 4z"/><path d="M90 10q22 42 10 94Q80 60 90 10z"/></svg>';
const REACTOR = `<svg viewBox="0 0 200 204" aria-hidden="true"><defs><linearGradient id="rcV" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#4a534b"/><stop offset=".4" stop-color="#20261f"/><stop offset="1" stop-color="#0a0d0a"/></linearGradient><linearGradient id="rcS" x1="0" x2="1"><stop offset="0" stop-color="#0a0d0a"/><stop offset=".3" stop-color="#2f372f"/><stop offset="1" stop-color="#050705"/></linearGradient><pattern id="rcZ" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0h9v18H0z" fill="#c9962e"/><path d="M9 0h9v18H9z" fill="#0b0c09"/></pattern><radialGradient id="rcH"><stop offset="0" style="stop-color:color-mix(in srgb,var(--heat) 45%,#fff)"/><stop offset=".4" style="stop-color:var(--heat)"/><stop offset="1" stop-color="#050705"/></radialGradient></defs>
<path d="M3 112v24a97 66 0 0 0 194 0v-24z" fill="url(#rcS)" stroke="#5b665b"/><path d="M4 124a96 66 0 0 0 192 0v11a96 66 0 0 1-192 0z" fill="url(#rcZ)" opacity=".8"/>
<ellipse cx="100" cy="110" rx="97" ry="70" fill="url(#rcV)" stroke="#6b776a" stroke-width="1.2"/><ellipse cx="100" cy="110" rx="90" ry="64" fill="none" stroke="#0a0d0a" stroke-width="1.5"/>
<g>${[12, 164].map((x) => `<rect x="${x}" y="40" width="24" height="70" rx="4" fill="#10140f" stroke="#6b776a"/><rect x="${x + 6}" y="50" width="12" height="50" rx="2" style="fill:var(--heat)"/><path d="M${x + 9} 54v42" stroke="#fff" stroke-width="2" opacity=".55"/><path d="M${x} 47h24M${x} 103h24" stroke="#6b776a"/>`).join('')}</g>
<ellipse cx="100" cy="112" rx="73" ry="51" fill="#0b0e0b" stroke="#6b776a"/><ellipse cx="100" cy="110" rx="68" ry="47" fill="none" style="stroke:var(--heat)" stroke-width="1.6" stroke-dasharray="14 7"/><g fill="#7f8c7e">${[[33, 82], [62, 61], [138, 61], [167, 82], [33, 140], [62, 160], [138, 160], [167, 140]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3"/>`).join('')}</g>
<ellipse cx="100" cy="110" rx="56" ry="38" fill="#030403"/><ellipse cx="100" cy="114" rx="50" ry="32" fill="url(#rcH)"/></svg>`;
const GAUGE = `<svg viewBox="0 0 120 92" aria-hidden="true"><path d="M3 88V60a57 57 0 0 1 114 0v28z" fill="#0d100d" stroke="#6b776a" stroke-width="1.4"/><path d="M8 84V60a52 52 0 0 1 104 0v24z" fill="none" stroke="#6b776a" stroke-width=".7" opacity=".6"/><g fill="none" stroke-width="7">${['#6fae48', '#a9b547', '#e0b040', '#e0782c', '#d8362a'].map((c, i) => { const p = (a, r0) => { const r = ((180 + a) * Math.PI) / 180; return `${(60 + r0 * Math.cos(r)).toFixed(1)} ${(66 + r0 * Math.sin(r)).toFixed(1)}`; }; return `<path d="M${p(i * 36 + 1.5, 43)}A43 43 0 0 1 ${p(i * 36 + 34.5, 43)}" stroke="${c}"/><path d="M${p(i * 36 + 18, 36)}L${p(i * 36 + 18, 31)}" stroke="#9aa69a" stroke-width="1.2"/>`; }).join('')}</g><g class="ndl"><path d="M57.500 66L60 25l2.500 41z" fill="#f2ead2"/></g><circle cx="60" cy="66" r="6" fill="#2a312a" stroke="#9aa69a"/></svg>`;
const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const coarse = matchMedia('(pointer: coarse)').matches;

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
  const saved = store('l', 'mow-me') || {};
  let key = store('s', 'mow-key');
  if (!key) { key = rid(); store('s', 'mow-key', key); }
  let tok = store('s', 'mow-tok');
  if (!tok) { tok = rid() + rid(); store('s', 'mow-tok', tok); }
  return {
    key,
    tok,
    name: getNick() || saved.name || '',
    avatar: saved.avatar || catAt(Math.floor(Math.random() * COATS * LOOKS)),
    color: COLORS.includes(saved.color) ? saved.color : COLORS[OLD_COLORS.indexOf(saved.color)] || COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

const app = {
  me: loadMe(),
  role: null,
  code: null,
  pub: null,
  mine: { cards: [], priv: null, top: null },
  seq: -1,
  host: null,
  client: null,
  sel: [],
  recvAt: 0,
  welcomed: false,
  lastN: -1,
  lastPriv: 0,
  queue: [],
  busy: false,
  playAnim: false,
  playFrom: null,
  limbo: new Set(),
  inGame: false,
  shownWin: 0,
  lastSec: -1,
  logs: [],
  buildTab: 'cat',
  codeShown: true,
  turnKey: '',
};

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'meowltdown', kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

const toast = (msg, kind = '') => note(msg, kind === 'bad' ? 4200 : 2800);

let modalState = null;
function modal(html, { tag = null, lock = false, wide = false, cls = '', still = false, onClose } = {}) {
  closeModal();
  const back = document.createElement('div');
  back.className = 'lc-sheet-back';
  back.innerHTML = `<div class="lc-sheet mow-sheet ${wide ? 'wide' : ''} ${cls}">${html}</div>`;
  const at = Date.now();
  back.addEventListener('click', (e) => { if (e.target === back && !lock && Date.now() - at > 400) closeModal(); });
  if (still) back.firstElementChild.style.animation = 'none';
  document.body.appendChild(back);
  modalState = { back, tag, onClose };
  return back.firstElementChild;
}
function closeModal() {
  if (!modalState) return;
  const { back, onClose } = modalState;
  modalState = null;
  back.remove();
  if (onClose) onClose();
}
const modalTag = () => modalState?.tag || null;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalState && !modalState.tag?.includes(':')) closeModal(); });

function ask(title, body, okLabel, danger = false) {
  return new Promise((resolve) => {
    let done = false;
    const card = modal(`<h2>${esc(title)}</h2><p class="sh-fine left">${body}</p><div class="sh-actions"><button class="lc-btn ghost" data-x="no">${esc(t('cancel'))}</button><button class="lc-btn ${danger ? 'danger' : 'primary'}" data-x="yes">${esc(okLabel)}</button></div>`, {
      onClose: () => { if (!done) resolve(false); },
    });
    card.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { done = true; closeModal(); resolve(b.dataset.x === 'yes'); }));
  });
}

function show(screen) {
  for (const id of ['home', 'lobby', 'table']) {
    const el = document.getElementById(id);
    const on = id === screen;
    if (el.hidden === !on) continue;
    el.hidden = !on;
    if (on && !F.calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  }
  document.body.classList.toggle('in-table', screen === 'table');
  if (screen !== 'table') { keepAwake(false); hideBomb(true); document.body.classList.remove('sh-my-turn'); }
}

const P = (id) => app.pub?.players.find((p) => p.id === id);
const isHost = () => app.role === 'host';
const myTurn = () => app.pub && app.pub.phase === 'play' && app.pub.turn === app.me.key && app.pub.stage === 'act';
const amIn = () => { const p = P(app.me.key); return p && !p.out && !p.spectator && app.pub.order.includes(p.id); };
function dispName(p) {
  if (!p) return t('someone');
  const m = p.bot && /^Bot (\d+)$/.exec(p.name);
  return m ? t('botN', { n: m[1] }) : p.name;
}
const nameOf = (id) => (id === app.me.key ? t('you') : dispName(P(id)));
const cname = (k) => (CARDS[k] ? t('c_' + k) : k);
const fnOf = (k) => FN[k] || 'cat';

function cardHtml(k, { id = null, cls = '' } = {}) {
  if (!k) return `<div class="card back ${cls}"><div class="face">${BACK}</div></div>`;
  const f = fnOf(k);
  return `<div class="card f-${f} k-${k} ${cls}" ${id != null ? `data-card="${id}"` : ''} data-k="${k}">
    <div class="face">${cardArt(k)}<i class="bdg">${ic(BADGE[f])}</i></div>
    <div class="nm">${esc(cname(k))}</div>
    <div class="rl">${esc(t('r_' + k))}</div>
  </div>`;
}

function avatarHtml(p, mood = 'normal', cls = '') {
  if (!p) return '';
  return `<span class="cat-sticker ${cls}" style="--c:${esc(p.color)}">${catPic(p.avatar, mood)}</span>`;
}

function renderHome() {
  applyI18n();
  document.title = `${t('gameName')} · Meow-ltdown`;
  $$('[data-t-aria]').forEach((b) => b.setAttribute('aria-label', t(b.dataset.tAria)));
  $('.sh-back').innerHTML = `${ic('play')}<span>${esc(t('back'))}</span>`;
  $('#heroLogo').innerHTML = logo('meowltdown');
  $('#heroLogo').setAttribute('aria-label', t('gameName'));
  $('#brandIc').innerHTML = logo('meowltdown');
  $$('[data-action="lang"]').forEach((b) => { b.textContent = getLang() === 'zh' ? 'EN' : '中文'; });
  if (document.activeElement !== $('#nameIn')) $('#nameIn').value = app.me.name;
  renderMe();
  $('#installBtn').innerHTML = ic('phone') + esc(t('install'));
  $('#addBotBtn').innerHTML = ic('robot') + esc(t('addBot'));
  $('#homeFacts').innerHTML = [['people', 'players240'], ['clock', 'mins'], ['mic', 'voiceChip']].map(([i, k]) => `<span>${ic(i)}${esc(t(k))}</span>`).join('');
  const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code && !$('#codeIn').value) $('#codeIn').value = code;
  const saved = savedHost();
  $('#resumeBox').hidden = !saved;
  if (saved) $('#resumeTxt').textContent = t('resumeTxt', { code: saved.code });
  const steps = [['nap', 'how1'], ['peek', 'how2'], ['meltdown', 'how3'], ['hiss', 'how4']];
  setHtml($('#howto'), `<h2>${esc(t('howTitle'))}</h2><ol class="how-steps">${steps.map(([k, s], i) => `<li><span class="hs-art f-${fnOf(k)}">${i === 0 ? catPic(app.me.avatar, 'happy') : cardArt(k)}</span><span><b>${esc(t(s + 't'))}</b><small>${esc(t(s + 'd'))}</small></span></li>`).join('')}</ol>`);
}

function meFig(mood = 'happy') {
  return `<span class="me-fig" style="--c:${esc(app.me.color)}">${catPic(app.me.avatar, mood)}</span>`;
}

function renderMe() {
  $('#mePreview').innerHTML = meFig() + ic('pencil');
}

function renderBuilder() {
  const box = document.getElementById('build');
  if (!box) return;
  const tab = app.buildTab;
  const sw = (attr, on, x, y, label) => `<button type="button" ${attr} class="sw ${on ? 'on' : ''}" style="--a:${x};--b:${y}" aria-label="${esc(label)}"></button>`;
  const rows = {
    cat: () => Array.from({ length: COATS * LOOKS }, (_, n) => { const k = `${Math.floor(n / LOOKS)}-${n % LOOKS}`; return `<button type="button" data-cat="${k}" class="gr ${k === app.me.avatar ? 'on' : ''}" aria-label="${esc(t('tab_cat'))} ${n + 1}">${catPic(k)}</button>`; }),
    colour: () => COLORS.map((c, i) => sw(`data-col="${c}"`, c === app.me.color, c, `color-mix(in srgb, ${c} 45%, #050706)`, `${t('tab_colour')} ${i + 1}`)),
  };
  box.innerHTML = `<div class="build-show">${meFig()}</div>
    <div class="sh-seg">${Object.keys(rows).map((k) => `<button type="button" data-btab="${k}" class="${tab === k ? 'on' : ''}">${esc(t('tab_' + k))}</button>`).join('')}</div>
    <div class="build-row ${tab}">${rows[tab]().join('')}</div>`;
}

function openBuilder() {
  modal(`<h2>${esc(t('buildTitle'))}</h2><div class="build" id="build"></div><div class="sh-actions"><button class="lc-btn ghost" data-action="randcat">${ic('dice')}${esc(t('randCat'))}</button><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { tag: 'builder' });
  renderBuilder();
}

function saveMe() {
  app.me.name = $('#nameIn').value.trim().slice(0, 20);
  store('l', 'mow-me', { name: app.me.name, avatar: app.me.avatar, color: app.me.color });
}

function needName() {
  saveMe();
  if (app.me.name) return true;
  toast(t('needName'), 'bad');
  $('#nameIn').focus();
  J.move($('#nameIn'), 'hit');
  ui('error');
  return false;
}

function setUrl(code) {
  const u = new URL(location.href);
  if (code) u.searchParams.set('room', code);
  else u.searchParams.delete('room');
  u.searchParams.delete('bots');
  history.replaceState(null, '', u);
}

function resetView() {
  app.seq = -1;
  app.pub = null;
  app.lastN = -1;
  app.queue = [];
  app.sel = [];
  app.shownWin = 0;
  app.logs = [];
  app.turnKey = '';
}

const modes = roomModes({
  app,
  table: '#table',
  who: (p) => [p.who || p.turn],
  swap: () => { app.mine = { cards: [], priv: null, top: null }; app.lastPriv = 0; app.sel = []; closeModal(); },
  create: () => { if (needName()) beginHost(null, true); },
  join: beginJoin,
});

function beginHost(resume, pass) {
  const code = resume ? resume.code : randomCode();
  if (resume) app.me.key = resume.me.key;
  store('s', 'mow-key', app.me.key);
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
    bots: Math.min(39, parseInt(params.get('bots') || '0', 10) || 0),
    onUpdate: (pub, mine) => { const prev = app.pub; onMine(mine); onPub(pub); modes.seen(pub, prev); },
    onFx,
    onReady: () => {},
    onError: () => toast(t('netTrouble'), 'bad'),
    onToast: () => {},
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
  store('s', 'mow-seat', { code });
  setUrl(code);
  toast(t('joining', { code }));
  const join = () => app.client && app.client.send(modes.joinMsg({ t: 'join', key: app.me.key, tok: app.me.tok, name: app.me.name, avatar: app.me.avatar, color: app.me.color }));
  app.client = joinHost(code, {
    onOpen: () => join(),
    onData: (m) => {
      if (!m || !app.client) return;
      if (m.t === 'welcome' && (m.taken || m.kicked)) {
        toast(t(m.taken ? 'seatTaken' : 'kicked'), 'bad');
        leaveRoom(true);
      } else if (m.t === 'welcome') {
        if (!app.welcomed) { toast(t('joined')); hit('join', { room: code }); }
        app.welcomed = true;
        app.seq = -1;
        if (m.spectator) toast(t('watching'));
      } else if (m.t === 'state') {
        if (m.seq < app.seq && m.seq > 2) return;
        app.seq = m.seq;
        onPub(m.pub);
      } else if (m.t === 'hand') {
        onMine(m);
        if (app.pub) renderTable();
      } else if (m.t === 'fx') onFx(m);
      else if (m.t === 'vo') V.handle(m);
      else if (m.t === 'rejoin') join();
      else if (m.t === 'kicked') { toast(t('kicked'), 'bad'); leaveRoom(true); }
      else if (m.t === 'sync') { if (m.seq !== app.seq) join(); }
      else if (m.t === 'err') { app.resend = null; errToast(m.err); }
    },
    onClose: () => { if (app.welcomed) toast(t('reconnecting')); },
    onError: (e) => {
      toast(e.type === 'peer-unavailable' ? t('noRoom', { code }) : t('noConnect'), 'bad');
      leaveRoom(true);
    },
  });
}

function leaveRoom(silent) {
  V.leaveCall(true);
  V.stopPTT();
  if (app.host) { app.host.destroy(); app.host = null; }
  if (app.client) {
    if (!silent) app.client.send({ t: 'leave' });
    const c = app.client;
    app.client = null;
    setTimeout(() => c.destroy(), 150);
  }
  store('s', 'mow-seat', null);
  modes.end();
  app.role = null;
  document.body.classList.remove('is-host');
  app.limbo.clear();
  J.clearSlam();
  resetView();
  setUrl(null);
  closeModal();
  F.geiger(0);
  setMood('lobby');
  renderHome();
  show('home');
}

function errToast(e) {
  const k = 'e_' + e;
  const s = t(k);
  if (s !== k) toast(s, 'bad');
}

function send(m) {
  if (app.role === 'host') return m.t === 'act' ? app.host.act(m) : app.host.react(m);
  if (app.client) app.client.send(m);
  return null;
}

function act(a, extra = {}) {
  if (!app.pub) return null;
  const m = { t: 'act', a, ctx: app.pub.turnId, ...extra };
  const res = send(m);
  if (res) errToast(res);
  if (app.role === 'client') {
    let n = 0;
    app.resend = m;
    const again = () => {
      if (app.resend !== m || !app.client || !app.pub || app.pub.turnId !== m.ctx || n++ >= 3) return;
      app.client.send(m);
      setTimeout(again, 2200);
    };
    setTimeout(again, 2200);
  }
  return res;
}

function onMine(m) {
  const prev = app.mine;
  app.mine = { cards: m.cards || [], priv: m.priv || null, top: m.top || null };
  const ids = new Set(app.mine.cards.map((c) => c.i));
  app.sel = app.sel.filter((i) => ids.has(i));
  const pv = app.mine.priv;
  if (pv && pv.n !== app.lastPriv) {
    const first = app.lastPriv === 0 && prev.cards.length === 0;
    app.lastPriv = pv.n;
    if (!first) enqueue(() => privShow(pv), 'priv');
  }
}

function danger() {
  const p = app.pub;
  if (!p || p.phase !== 'play' || !p.deck) return 0;
  const alive = p.order.filter((id) => !P(id)?.out).length;
  const b = p.bombs ?? Math.max(0, alive - 1);
  return Math.min(1, b / p.deck);
}

function onPub(pub) {
  const prev = app.pub;
  app.pub = pub;
  app.recvAt = performance.now();
  if (pub.hurried && (pub.who || pub.turn) === app.me.key && app.hurryNote !== pub.turnId) { app.hurryNote = pub.turnId; toast(t('hurry_you'), 'bad'); J.move($('#nowLine'), 'hit'); sfx.tick(); }
  if (pub.phase === 'lobby') {
    app.inGame = false;
    app.lastN = -1;
    app.logs = [];
    app.queue = [];
    app.limbo.clear();
    hideBomb(true);
    show('lobby');
    renderLobby();
    if (prev && prev.phase === 'lobby' && pub.players.length < prev.players.length) sfx.leave();
    setMood('lobby');
    return;
  }
  if (!app.inGame) {
    app.inGame = true;
  }
  show('table');
  keepAwake(pub.phase !== 'over');
  if (prev && prev.phase !== 'lobby') {
    const known = new Set(prev.players.map((x) => x.id));
    for (const x of pub.players) if (!known.has(x.id) && x.id !== app.me.key) { toast(t(x.spectator ? 'joinedSpec' : 'joinedP', { name: dispName(x) })); sfx.pop(); }
  }
  const fresh = app.lastN < 0;
  if (!fresh) for (const e of pub.log) if (e.n > app.lastN) { if (e.k === 'boom' || e.k === 'left') app.limbo.add(e.by); enqueue((fast) => animate(e, fast), e.k, e); }
  const cut = document.hidden ? app.queue.length : app.queue.length > 10 ? app.queue.length - 3 : 0;
  if (cut) app.queue = app.queue.filter((q, i) => {
    if (!q.e || i >= cut) return true;
    logEv(q.e);
    if (q.e.k === 'boom' || q.e.k === 'left') app.limbo.delete(q.e.by);
    return false;
  });
  if (fresh) app.logs = pub.log.slice(-12);
  if (pub.log.length) app.lastN = Math.max(app.lastN, pub.log[pub.log.length - 1].n);
  if (fresh && pub.log.length && pub.log[0].k === 'deal' && pub.log.length < 3) enqueue(() => animate(pub.log[0]), 'deal');
  renderTable();
  if (!app.busy) syncBomb();
  if (pub.phase === 'over') setMood('victory');
  else { setMood(pub.bomb ? 'tension' : 'play'); setDanger(danger(), pub.deck); }
  if (pub.phase === 'over' && app.shownWin !== pub.round && !app.queue.length && !app.busy) showResults();
}

function enqueue(fn, tag, e) {
  app.queue.push({ fn, tag, e });
  if (!app.busy) pump();
}

async function pump() {
  app.busy = true;
  await null;
  while (app.queue.length) {
    const { fn } = app.queue.shift();
    try { await Promise.race([fn(app.queue.length > 3), wait(8000)]); } catch (e) { console.error(e); }
    app.playAnim = false;
  }
  app.busy = false;
  app.limbo.clear();
  syncBomb();
  renderTable();
  if (app.pub && app.pub.phase === 'over' && app.shownWin !== app.pub.round) showResults();
}

const seatBox = (pid) => document.querySelector(`.seat[data-pid="${pid}"]`);
function seatEl(pid) {
  if (pid === app.me.key && amIn()) return $('#hand');
  return seatBox(pid)?.querySelector('.ava, .rip') || $('#deck');
}

function rectOf(el) {
  if (!el) return { x: innerWidth / 2, y: innerHeight / 2, w: 100 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
}
const seatC = (pid) => rectOf(seatBox(pid) || $('#deck'));

function cardW() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-w')) || 96;
}

function flyCard(k, from, to, { dur = 0.4, flip = false, scale0 = 0.5, scale1 = 1, arc = 60, spin = 0, delay = 0, trail = '', cls = '', onLand } = {}) {
  const a = typeof from.x === 'number' ? from : rectOf(from);
  const b = typeof to.x === 'number' ? to : rectOf(to);
  const turn = flip && k;
  const html = turn ? `<div class="duo">${cardHtml(null)}${cardHtml(k)}</div>` : cardHtml(k, { cls });
  return J.fly(html, a, b, { dur: dur * 1000, delay: delay * 1000, from: scale0, scale: scale1, arc, spin, flip: turn ? 180 : 0, trail, cls: turn ? 'flipper' : '', onLand });
}

function stamp(parent, text, cls = '') {
  if (!parent) return;
  const st = document.createElement('div');
  st.className = 'stamp ' + cls;
  st.textContent = text;
  parent.appendChild(st);
  J.move(st, 'thud');
}

const pulse = (el) => J.move(el, 'pop');

function seatWord(pid, text, color) {
  const c = seatC(pid);
  J.word({ x: c.x, y: c.y - 24 }, text, { color, size: 38 });
}

const pendingC = () => rectOf($('#pendingSlot').firstElementChild || $('#pendingSlot'));
const coreC = () => rectOf($('#deck'));

function logText(e) {
  const by = nameOf(e.by);
  switch (e.k) {
    case 'deal': return t('l_deal', { n: e.cnt, deck: e.deck });
    case 'play': {
      const what = e.type === 'single' ? cname(e.kinds[0]) : t('combo_' + e.type);
      let s = t('l_play', { by, what });
      if (e.target) s += t('l_on', { to: nameOf(e.target) });
      if (e.name) s += t('l_asks', { card: cname(e.name) });
      return s;
    }
    case 'hiss': return t(e.cancel ? 'l_hissBlock' : 'l_hissBack', { by });
    case 'cancelled': return t('l_cancel', { by, what: e.card ? cname(e.card) : t('combo_' + e.type) });
    case 'nap': return t('l_nap', { by });
    case 'overload': return t(e.carry ? 'l_overCarry' : 'l_over', { by, to: nameOf(e.to), n: e.cnt, carry: e.carry });
    case 'reverse': return t('l_reverse', { by });
    case 'peek': return t(e.alter ? 'l_recal' : 'l_peek', { by });
    case 'alter': return t('l_alter', { by });
    case 'scramble': return t('l_scramble', { by });
    case 'steal':
      if (!e.ok) return t('l_stealNone', { to: nameOf(e.to), from: nameOf(e.from) });
      if (e.type === 'bribe') return t('l_bribe', { from: nameOf(e.from), to: nameOf(e.to) });
      if (e.type === 'triple') return t('l_triple', { from: nameOf(e.from), to: nameOf(e.to), card: cname(e.card) });
      return t('l_steal', { from: nameOf(e.from), to: nameOf(e.to) });
    case 'salvage': return t('l_salvage', { by, card: cname(e.card) });
    case 'draw': return t(e.bottom ? 'l_drawBottom' : 'l_draw', { by });
    case 'meltdown': return t(e.held ? 'l_meltHeld' : 'l_melt', { by });
    case 'critical': return t('l_crit', { by });
    case 'critflip': return t('l_critflip', { by });
    case 'cool': return t('l_cool', { by });
    case 'place': return e.crit ? t('l_placeCrit', { by, pos: (e.pos ?? 0) + 1 }) : t('l_place', { by });
    case 'hold': return t('l_hold', { by });
    case 'boom': return t('l_boom', { by });
    case 'bury': return t('l_bury', { by });
    case 'vent': return t('l_vent', { n: e.cnt });
    case 'sudden': return t('l_sudden');
    case 'empty': return t('l_empty');
    case 'left': return t('l_left', { by });
    case 'win': return t('l_win', { by });
    case 'enter': return t('l_enter', { a: nameOf(e.pid) });
    default: return '';
  }
}

const LOG_TONE = { hiss: 'hiss', cancelled: 'hiss', meltdown: 'bad', boom: 'bad', critical: 'bad', critflip: 'bad', cool: 'good', steal: 'good', overload: 'bad', win: 'good', hold: 'bad' };
function logEv(e) {
  if (e.n != null && app.logs.some((x) => x.n === e.n)) { renderTicker(true); return; }
  app.logs.push(e);
  if (app.logs.length > 40) app.logs.shift();
  renderTicker(true);
}

function renderTicker(fresh = false) {
  const box = $('#ticker');
  const last = app.logs.filter((e) => logText(e)).slice(-1);
  box.innerHTML = last.map((e) => `<div class="tk ${LOG_TONE[e.k] || ''}">${esc(logText(e))}</div>`).join('');
  renderSideLog();
  if (fresh) J.move(box.lastElementChild, 'pop', { ms: 260 });
}

function renderSideLog() {
  const box = document.getElementById('sideLog');
  if (!box || !box.offsetParent) return;
  const list = [...app.logs].reverse().filter((e) => logText(e));
  setHtml(box, list.map((e) => `<div class="tk ${LOG_TONE[e.k] || ''}">${esc(logText(e))}</div>`).join('') || `<p class="sh-fine">${esc(t('logEmpty'))}</p>`);
}

function sideTitles() {
  $('#sideLogH').innerHTML = `${ic('book')}${esc(t('logTitle'))}`;
  $('#sideChatH').innerHTML = `${ic('chat')}${esc(t('ch_title'))}`;
}

function renderPending() {
  const p = app.pub;
  const slot = $('#pendingSlot');
  if (!p || !p.pending || slot.querySelector('.card')) return;
  slot.innerHTML = p.pending.kinds.map((k) => cardHtml(k)).join('');
}
const clearPending = () => { $('#pendingSlot').textContent = ''; };

async function toDiscard() {
  const slot = $('#pendingSlot');
  const cards = [...slot.querySelectorAll('.card')];
  slot.querySelectorAll('.stamp, .claw').forEach((s) => s.remove());
  if (!cards.length) return;
  const d = rectOf($('#discardPile'));
  await Promise.all(cards.map((c, i) => {
    const r = rectOf(c);
    c.style.visibility = 'hidden';
    return flyCard(c.dataset.k, r, d, { dur: 0.24, scale0: 1, scale1: 0.6, arc: 30, spin: (Math.random() - 0.5) * 40, delay: i * 0.03 });
  }));
  clearPending();
  renderDiscard();
  sfx.card();
  J.move($('#discardPile'), 'thud', { ms: 260 });
}

async function riffle() {
  sfx.shuffle();
  const c = coreC();
  const n = F.calm() ? 0 : 8;
  J.move($('#deck'), 'spin', { ms: 620 });
  J.wave(c, { color: FCOL.mix, size: 190 });
  if (n) {
    await Promise.all(Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const p = { x: c.x + Math.cos(a) * 130, y: c.y + Math.sin(a) * 92 };
      return flyCard(null, c, p, { dur: 0.26, scale0: 0.4, scale1: 0.55, arc: 24, spin: 200, delay: i * 0.018 }).then(() => flyCard(null, p, c, { dur: 0.26, scale0: 0.55, scale1: 0.35, arc: 24, spin: -200 }));
    }));
  } else await wait(120);
  J.move($('#deck'), 'thud');
  J.burst(coreC(), { n: 16, colors: [FCOL.mix, '#d9e6cf', '#e8b04a'], speed: 8 });
}

function cast(k, at) {
  const c = FCOL[fnOf(k)];
  J.burst(at, { n: 18, colors: [c, '#d9e6cf', '#e8b04a'], speed: 9 });
  J.wave(at, { color: c, size: 150 });
  J.shake(0.18);
}

async function launch(pid) {
  const p = P(pid);
  const box = seatBox(pid);
  if (!p || !box) return;
  const fig = box.querySelector('.ava');
  if (!fig) return;
  const r = rectOf(fig);
  sfx.out();
  J.smoke(r, { n: 12, color: '#232a24', size: 44, speed: 3 });
  J.burst(r, { n: 14, colors: ['#e8502e', '#e8943c'], kinds: ['ember'], speed: 5 });
  const cat = fig.querySelector('.cat');
  if (cat && !F.calm()) await cat.animate([{ filter: 'none', transform: 'none' }, { filter: 'grayscale(.4) brightness(1.5)', transform: 'rotate(-7deg) scale(1.1)', offset: 0.3 }, { filter: 'grayscale(1) brightness(.62)', transform: 'none' }], { duration: 620, easing: 'ease-in' }).finished.catch(() => {});
  app.limbo.delete(pid);
  renderSeats();
}

const hero = { res: null, skip: false };
function heroWait(ms) {
  if (hero.skip) return Promise.resolve();
  return new Promise((r) => {
    const done = () => { clearTimeout(id); hero.res = null; r(); };
    const id = setTimeout(done, ms);
    hero.res = done;
  });
}
function skipHero() {
  hero.skip = true;
  if (hero.res) hero.res();
}

async function animate(e, fast) {
  const sp = fast ? 0.5 : 1;
  const by = e.by;
  logEv(e);
  switch (e.k) {
    case 'deal': {
      J.slam(t('tc_deal'), { sub: t('tc_dealSub', { n: e.cnt, deck: e.deck }), art: logo('meowltdown'), color: '#8fcf5c', ms: 1150 });
      sfx.rumble(0.8);
      sfx.deal();
      const ids = app.pub.order.slice(0, 40);
      const laps = ids.length <= 6 ? 3 : ids.length <= 14 ? 2 : 1;
      const gap = Math.min(0.06, 0.9 / (ids.length * laps));
      const from = coreC();
      J.wave(from, { color: '#8fcf5c', size: 260, width: 26 });
      J.move($('#deck'), 'thud', { ms: 520 });
      for (let l = 0; l < laps; l++) {
        ids.forEach((pid, i) => {
          const el = seatEl(pid);
          flyCard(null, from, rectOf(el), { dur: 0.36, delay: 0.15 + (l * ids.length + i) * gap, scale0: 0.5, scale1: 0.36, arc: 50, spin: 180, onLand: l === laps - 1 && pid !== app.me.key ? () => pulse(el) : undefined });
        });
      }
      await wait(1250);
      break;
    }
    case 'play': {
      app.playAnim = true;
      const src = rectOf(seatEl(by));
      const own = by === app.me.key ? app.playFrom : null;
      app.playFrom = null;
      const n = e.kinds.length;
      const w = cardW();
      const base = rectOf($('#pendingSlot'));
      pulse(seatEl(by) === $('#hand') ? null : seatEl(by));
      await Promise.all(e.kinds.map((k, i) => flyCard(k, own?.[i] || src, { x: base.x + (i - (n - 1) / 2) * w * 0.56, y: base.y }, { dur: 0.34 * sp, flip: by !== app.me.key, scale0: own ? 1 : 0.5, scale1: 1.05, arc: 70, delay: i * 0.045, trail: FCOL[fnOf(k)], onLand: i ? sfx.card : sfx.play })));
      renderPending();
      const c = pendingC();
      J.move($('#pendingSlot'), 'thud', { ms: 320 });
      cast(e.kinds[0], c);
      if (n > 1) J.word({ x: c.x, y: c.y - w }, t('cw_' + e.type), { color: '#e8943c', size: 36 });
      if (e.target) {
        const ts = seatBox(e.target);
        if (ts) {
          ts.classList.add('target');
          setTimeout(() => ts.classList.remove('target'), 1400);
          J.stream(c, seatC(e.target), { n: 5, kind: 'star', color: FCOL[fnOf(e.kinds[0])], dur: 380, gap: 35, arc: 50, onHit: (i, last) => { if (last) J.move(ts, 'wobble'); } });
        }
        if (e.target === app.me.key) F.buzz(40);
      }
      app.playAnim = false;
      renderDock();
      break;
    }
    case 'hiss': {
      const slot = $('#pendingSlot');
      const c = pendingC();
      sfx.hiss(e.depth);
      pulse(seatEl(by) === $('#hand') ? null : seatEl(by));
      await flyCard('hiss', rectOf(seatEl(by)), c, { dur: 0.26 * sp, flip: by !== app.me.key, scale0: 0.6, scale1: 1.15, arc: 40, spin: -12, trail: FCOL.hiss });
      sfx.stamp();
      J.shake(0.55);
      J.wave(c, { color: '#e0483c', size: 220, width: 22 });
      J.sparks(c, { n: 24, color: '#f08a7a', speed: 17 });
      J.burst(c, { n: 20, colors: ['#e0483c', '#d9e6cf'], kinds: ['shard', 'ember'], speed: 11 });
      slot.querySelectorAll('.stamp, .claw').forEach((s) => s.remove());
      slot.querySelectorAll('.card').forEach((x) => { x.classList.toggle('no', e.cancel); J.move(x, 'hit'); });
      if (e.cancel) slot.insertAdjacentHTML('beforeend', CLAW);
      stamp(slot, e.cancel ? t(e.depth > 1 ? 'st_blockAgain' : 'st_block') : t('st_back'), e.cancel ? '' : 'blue');
      if (by === app.me.key) F.buzz(40);
      await wait(260 * sp);
      break;
    }
    case 'cancelled': {
      const cards = [...$('#pendingSlot').querySelectorAll('.card, .stamp, .claw')];
      const c = pendingC();
      sfx.fizzle();
      if (cards.length && !F.calm()) {
        await Promise.all(cards.map((x, i) => x.animate([{ translate: '0 0', rotate: '0deg', scale: 1, opacity: 1 }, { translate: `${(i % 2 ? 1 : -1) * 34}px -34px`, rotate: `${(i % 2 ? 1 : -1) * 16}deg`, offset: 0.3, opacity: 1 }, { translate: `${(i % 2 ? 1 : -1) * 90}px 210px`, rotate: `${(i % 2 ? 1 : -1) * 90}deg`, scale: 0.4, opacity: 0 }], { duration: 420 * sp, easing: 'ease-in', fill: 'forwards' }).finished));
      }
      J.smoke(c, { n: 10, color: '#4a544b' });
      clearPending();
      break;
    }
    case 'nap':
      await toDiscard();
      sfx.nap();
      J.move(seatBox(by), 'wobble', { ms: 700 });
      seatWord(by, t('w_nap'), '#8fa7b8');
      J.smoke(seatC(by), { n: 5, color: '#5d6b72', size: 26 });
      await wait(260 * sp);
      break;
    case 'overload': {
      await toDiscard();
      sfx.zap();
      J.zap(seatC(by), seatC(e.to));
      J.shake(0.4);
      const ts = seatBox(e.to);
      J.move(ts, 'hit');
      J.glow(ts?.querySelector('.plate'), { color: '#e8b04a' });
      seatWord(e.to, `×${e.cnt}`, '#e8943c');
      if (e.to === app.me.key) F.buzz([40, 40, 80]);
      await wait(340 * sp);
      break;
    }
    case 'reverse': {
      await toDiscard();
      sfx.reverse();
      $('#arena').classList.toggle('rev', e.dir < 0);
      const c = coreC();
      J.wave(c, { color: FCOL.mix, size: 300, width: 22 });
      J.wave(c, { color: '#d9e6cf', size: 210, delay: 120 });
      J.move($('#deck'), 'spin', { ms: 520 });
      await wait(320 * sp);
      break;
    }
    case 'peek':
      await toDiscard();
      sfx.peek();
      J.glow($('#deck'), { color: '#9db8d8' });
      J.fly(`<div class="tok">${ic('eye')}</div>`, coreC(), seatC(by), { dur: 460, trail: '#9db8d8', onLand: () => { J.move(seatBox(by), 'pop'); J.burst(seatC(by), { n: 10, colors: ['#9db8d8', '#d9e6cf'], kinds: ['star'], speed: 6 }); } });
      await wait(240 * sp);
      break;
    case 'alter':
      sfx.shuffle();
      J.move($('#deck'), 'wobble');
      J.burst(coreC(), { n: 12, colors: ['#9db8d8', '#d9e6cf'], speed: 7 });
      await wait(220 * sp);
      break;
    case 'scramble':
      await toDiscard();
      await riffle();
      break;
    case 'steal': {
      await toDiscard();
      const a = seatC(e.from);
      const b = rectOf(seatEl(e.to));
      if (e.ok) {
        sfx.steal();
        J.move(seatBox(e.from), 'hit');
        J.sparks(a, { n: 12, color: '#f08a7a', dir: Math.atan2(b.y - a.y, b.x - a.x), cone: 1.2 });
        await flyCard(e.card || null, a, b, { dur: 0.46 * sp, spin: 360, scale0: 0.5, scale1: 0.6, arc: 110, trail: '#e0483c' });
        sfx.catch();
        J.burst(b, { n: 14, colors: ['#e0483c', '#e8b04a', '#d9e6cf'], kinds: ['star', 'ember'], speed: 8 });
        J.move(seatBox(e.to), 'pop');
      } else {
        sfx.fizzle();
        J.move(seatBox(e.from), 'wobble');
        J.word(a, t('nothing'), { color: '#9aa39a', size: 30 });
      }
      break;
    }
    case 'salvage': {
      clearPending();
      sfx.steal();
      const b = rectOf(seatEl(by));
      J.glow($('#discardPile'), { color: '#8fcf5c' });
      await flyCard(e.card, rectOf($('#discardPile')), b, { dur: 0.46 * sp, scale0: 0.6, scale1: 0.8, arc: 110, trail: '#8fcf5c' });
      sfx.catch();
      J.burst(b, { n: 14, colors: ['#8fcf5c', '#d9e6cf'], kinds: ['star'], speed: 8 });
      break;
    }
    case 'draw': {
      clearPending();
      const mine = by === app.me.key;
      const d = danger();
      await suspense(d, fast);
      sfx.draw();
      const from = e.bottom ? { x: coreC().x, y: coreC().y + 40 } : coreC();
      J.wave(from, { color: '#8fcf5c', size: 90, width: 9 });
      await flyCard(null, from, rectOf(seatEl(by)), { dur: 0.36 * sp, scale0: 0.5, scale1: mine ? 0.95 : 0.42, arc: 60 });
      sfx.catch();
      if (!mine) J.move(seatBox(by), 'pop', { ms: 300 });
      if (d >= 0.3) J.burst(rectOf(seatEl(by)), { n: 14, colors: ['#8fcf5c', '#d9e6cf'], speed: 7 });
      break;
    }
    case 'meltdown': await meltdownSeq(e, sp); break;
    case 'critical': await meltdownSeq({ ...e, crit: true }, sp); break;
    case 'critflip': await critFlipSeq(e, sp); break;
    case 'cool': await coolSeq(e, sp); break;
    case 'place': await placeSeq(e, sp); break;
    case 'hold':
      sfx.riser();
      bombTitle(t('bs_hold'), t('bs_holdSub', { name: nameOf(by) }));
      J.move($('#bsCard'), 'wobble');
      await heroWait(700 * sp);
      hideBomb();
      break;
    case 'boom': await boomSeq(e, sp); break;
    case 'bury': {
      await toDiscard();
      const c = coreC();
      sfx.draw();
      await flyCard(null, c, { x: c.x, y: c.y - 110 }, { dur: 0.22 * sp, scale0: 0.4, scale1: 0.6, arc: 0 });
      await flyCard(null, { x: c.x, y: c.y - 110 }, c, { dur: 0.22 * sp, scale0: 0.6, scale1: 0.35, arc: 0, spin: 180 });
      sfx.slot();
      J.move($('#deck'), 'thud');
      J.smoke(c, { n: 6, size: 24 });
      break;
    }
    case 'vent':
      sfx.alarm();
      toast(t('l_vent', { n: e.cnt }));
      J.smoke(coreC(), { n: 22, size: 60, speed: 7 });
      J.shake(0.5);
      await riffle();
      break;
    case 'sudden':
      sfx.klaxon();
      J.shake(0.7);
      J.flash('#b3261a', 0.35);
      J.slam(t('tc_sudden'), { sub: t('tc_suddenSub'), art: ic('hourglass'), color: '#e0402c', ms: 1200 });
      await wait(900);
      break;
    case 'empty':
      sfx.fizzle();
      J.move($('#deck'), 'wobble');
      J.smoke(coreC(), { n: 8, size: 26 });
      break;
    case 'left': {
      sfx.leave();
      const p = P(by);
      const a = seatC(by);
      if (p) J.fly(`<div style="width:80px">${catPic(p.avatar, 'happy')}</div>`, a, { x: a.x < innerWidth / 2 ? -90 : innerWidth + 90, y: a.y }, { dur: 650, arc: 70 });
      app.limbo.delete(by);
      renderSeats();
      break;
    }
    case 'win':
      hideBomb();
      await wait(350);
      break;
    default: break;
  }
}

async function suspense(d, fast) {
  if (d < 0.2 || fast || F.calm()) return;
  sfx.heart(d);
  const deck = $('#deck');
  const c = coreC();
  sfx.rumble(d);
  J.shake(0.3 + d * 0.6, deck);
  J.smoke({ x: c.x, y: c.y - 20 }, { n: 4 + d * 10, color: d > 0.5 ? '#8a4a34' : '#7f9a6c', size: 26 });
  if (d >= 0.5) { J.shake(0.25); J.sparks(c, { n: 12, color: '#f0b44c' }); }
  await wait(260 + d * 260);
}

function bombUi(cls) {
  const st = $('#bombStage');
  clearTimeout(st._t);
  const was = st.hidden || st.classList.contains('gone');
  st.className = `bomb-stage ${cls}${was ? ' enter' : ''}`;
  st.hidden = false;
  return st;
}

function hideBomb(now = false) {
  const st = $('#bombStage');
  F.geiger(0);
  $('#bsCard').classList.remove('dread');
  if (st.hidden) return;
  clearTimeout(st._t);
  if (now || F.calm()) { st.hidden = true; return; }
  st.classList.add('gone');
  st._t = setTimeout(() => { st.hidden = true; }, 220);
}

function bombTitle(text, sub = '') {
  const el = $('#bsTitle');
  const wide = /[㐀-鿿]/.test(text) ? 1.9 : 1;
  el.classList.toggle('long', text.length * wide > 13);
  el.textContent = '';
  let i = 0;
  text.split(' ').forEach((w, k) => {
    if (k) el.append(' ');
    const s = document.createElement('span');
    s.style.cssText = 'display:inline-block;white-space:nowrap';
    [...w].forEach((ch) => { const b = document.createElement('b'); b.textContent = ch; b.style.setProperty('--i', i++); s.append(b); });
    el.append(s);
  });
  $('#bsSub').textContent = sub;
}

const involved = (pid) => pid === app.me.key || !coarse;

async function meltdownSeq(e, sp) {
  clearPending();
  hero.skip = false;
  const crit = !!e.crit;
  const holder = $('#bsCard');
  const deck = $('#deck');
  const d = Math.max(0.6, danger());
  duckHard(2400);
  J.shake(d, deck);
  await heroWait(120 * sp);
  holder.innerHTML = '';
  bombTitle('', '');
  $('#bsControls').innerHTML = '';
  $('#bsControls').dataset.key = '';
  $('#bsSkip').textContent = t('tapSkip');
  bombUi(`${crit ? 'crit' : 'melt'} hush`);
  const gaze = $('#bsEyes');
  if (!gaze.firstElementChild) gaze.innerHTML = STARE;
  sfx.eyes();
  if (F.calm()) gaze.style.opacity = 1;
  else gaze.animate([{ opacity: 0, transform: 'scaleY(.02)' }, { opacity: 0, transform: 'scaleY(.02)', offset: 0.2 }, { opacity: 1, transform: 'scaleY(.06)', offset: 0.3 }, { opacity: 1, transform: 'scaleY(.8)', offset: 0.48 }, { opacity: 1, transform: 'scaleY(.72)', offset: 0.8 }, { opacity: 1, transform: 'scaleY(1.12) scaleX(1.04)' }], { duration: 860 * sp, easing: 'ease-out', fill: 'forwards' });
  await heroWait(860 * sp);
  $('#bombStage').classList.remove('hush');
  if (F.calm()) gaze.style.opacity = 0;
  else gaze.animate([{ opacity: 1, transform: 'scale(1.04)' }, { opacity: 0, transform: 'scale(2.4)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
  holder.innerHTML = cardHtml(crit ? 'critical' : 'meltdown', { cls: 'big' });
  holder.firstElementChild.animate([{ scale: 2.1, opacity: 0 }, { scale: 0.96, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' });
  const c = rectOf(holder);
  const tone = crit ? '#a06ad8' : '#e8502e';
  sfx.alarm();
  J.flash(crit ? '#8a5cc0' : '#e0402c', 0.55, 420);
  J.wave(c, { color: '#ffe0b8', size: 520, width: 20, life: 34 });
  J.wave(c, { color: tone, size: 360, width: 40, delay: 70 });
  J.sparks(c, { n: 40, color: '#f0b44c', speed: 21 });
  J.burst(c, { n: 26, colors: [tone, '#4a1a12', '#1a1d1a'], kinds: ['shard'], speed: 14 });
  J.shake(0.9, $('.bs-in'));
  F.buzz(e.by === app.me.key ? [80, 40, 160] : 20);
  const who = nameOf(e.by);
  if (crit) bombTitle(t('bs_crit'), t('bs_critSub', { name: who }));
  else bombTitle(t('bs_melt'), e.held ? t('bs_meltHeld', { name: who }) : e.cool ? t('bs_meltSub', { name: who }) : t('bs_meltNoCool', { name: who }));
  holder.classList.add('dread');
  F.geiger(e.cool ? 9 : 20);
  await heroWait(1000 * sp);
  $('#bsSkip').textContent = '';
}

async function critFlipSeq(e, sp) {
  await meltdownSeq({ ...e, crit: true }, sp * 0.8);
  bombTitle(t('bs_crit'), t('bs_flipSub', { name: nameOf(e.by) }));
}

async function coolSeq(e, sp) {
  const holder = $('#bsCard');
  hero.skip = false;
  bombUi('melt');
  if (!holder.querySelector('.card')) holder.innerHTML = cardHtml('meltdown', { cls: 'big' });
  const c = rectOf(holder);
  $('#bsControls').innerHTML = '';
  $('#bsControls').dataset.key = '';
  sfx.card();
  await flyCard('coolant', rectOf(seatEl(e.by)), c, { dur: 0.38 * sp, scale0: 0.6, scale1: 1.5, arc: 120, spin: 360, trail: '#9fd6e6' });
  holder.classList.remove('dread');
  sfx.freeze();
  F.geiger(0);
  bombUi('cooled');
  holder.querySelector('.card')?.classList.add('frozen');
  J.move(holder.querySelector('.card'), 'thud');
  J.flash('#9fd6e6', 0.55);
  J.wave(c, { color: '#eaf6fa', size: 330, width: 34 });
  J.wave(c, { color: '#5fb4cc', size: 230, width: 20, delay: 80 });
  J.smoke(c, { n: 20, color: '#c4dbe2', size: 70, speed: 7 });
  J.burst(c, { n: 40, colors: ['#eaf6fa', '#bfe6ef', '#5fb4cc'], kinds: ['shard', 'star', 'shard'], speed: 13, size: 13, life: 90, gravity: 0.12 });
  J.shake(0.5, $('.bs-in'));
  stamp(holder, t('st_neutral'), 'blue big');
  bombTitle(t('bs_cool'), t('bs_coolSub', { name: nameOf(e.by) }));
  F.buzz(20);
  await heroWait(850 * sp);
}

async function placeSeq(e, sp) {
  const holder = $('#bsCard');
  $('#bsControls').innerHTML = '';
  const from = rectOf(holder);
  holder.innerHTML = '';
  sfx.card();
  hideBomb();
  await flyCard(e.crit ? 'critical' : null, from, coreC(), { dur: 0.44 * sp, scale0: 1.5, scale1: 0.4, arc: 90, spin: 360, trail: e.crit ? '#a06ad8' : '#9fd6e6' });
  sfx.slot();
  J.move($('#deck'), 'thud');
  J.wave(coreC(), { color: e.crit ? '#a06ad8' : '#9fd6e6', size: 150 });
  J.shake(0.25);
  await wait(100);
}

async function boomSeq(e, sp) {
  hero.skip = false;
  bombUi(e.crit ? 'crit' : 'melt');
  $('#bsControls').innerHTML = '';
  $('#bsControls').dataset.key = '';
  $('#bsSkip').textContent = t('tapSkip');
  const holder = $('#bsCard');
  if (!holder.querySelector('.card')) holder.innerHTML = cardHtml(e.crit ? 'critical' : 'meltdown', { cls: 'big' });
  holder.classList.remove('dread');
  const card = holder.querySelector('.card');
  const c = rectOf(holder);
  F.geiger(26);
  duckHard(1600);
  if (!F.calm()) card.animate([{ scale: 1 }, { scale: 1.12, offset: 0.3 }, { scale: 1.02, offset: 0.5 }, { scale: 1.42, filter: 'brightness(2.4)' }], { duration: 340 * sp, easing: 'ease-in', fill: 'forwards' });
  await heroWait(330 * sp);
  F.geiger(0);
  holder.innerHTML = '';
  sfx.boom(!!e.crit, involved(e.by));
  J.boom(c, { color: e.crit ? '#a06ad8' : '#e8502e', power: 1.35 });
  J.shake(1, $('.bs-in'));
  F.buzz([160, 60, 240]);
  bombTitle(t(e.by === app.me.key ? 'bs_boomYou' : 'bs_boom', { name: nameOf(e.by) }), e.by === app.me.key ? t('bs_boomYouSub') : '');
  await heroWait(850 * sp);
  hideBomb();
  launch(e.by);
  if (e.by === app.me.key) setTimeout(sfx.lose, 500);
  await wait(600 * sp);
}

function syncBomb() {
  const p = app.pub;
  if (!p || p.phase !== 'play') { hideBomb(); return; }
  const b = p.bomb;
  const mine = b && b.pid === app.me.key;
  const ctl = $('#bsControls');
  const st = $('#bombStage');
  if (!b || !['defuse', 'doom', 'place'].includes(p.stage)) {
    if (!st.hidden && p.stage !== 'after') hideBomb();
    return;
  }
  if (p.stage === 'place') F.geiger(0);
  if (st.hidden || st.classList.contains('gone')) {
    const cooled = p.stage === 'place' && !b.crit;
    bombUi(b.crit ? 'crit' : cooled ? 'cooled' : 'melt');
    $('#bsCard').classList.toggle('dread', !cooled);
    $('#bsCard').innerHTML = cardHtml(b.crit ? 'critical' : 'meltdown', { cls: 'big' + (cooled ? ' frozen' : '') });
    bombTitle(b.crit ? t('bs_crit') : cooled ? t('bs_cool') : t('bs_melt'), '');
    $('#bsSkip').textContent = '';
    ctl.dataset.key = '';
  }
  const key = `${p.turnId}:${mine}:${getLang()}`;
  if (ctl.dataset.key === key) return;
  ctl.dataset.key = key;
  if (p.stage === 'defuse' && mine) {
    const has = app.mine.cards.some((c) => c.k === 'coolant');
    const streak = p.settings.house.streak && has;
    ctl.innerHTML = has
      ? `<div class="sh-actions"><button class="lc-btn big cool-btn" data-action="cool">${ic('shield')}${esc(t('useCool'))}</button>${streak ? `<button class="lc-btn big" data-action="hold">${ic('fire')}${esc(t('holdIt'))}</button>` : ''}</div><div class="bs-hint">${esc(t('coolAuto'))}</div>`
      : `<div class="bs-hint">${esc(t('noCool'))}</div>`;
    if (has) J.move(ctl.querySelector('.lc-btn'), 'pop');
  } else if (p.stage === 'place' && mine) {
    const n = p.deck;
    ctl.innerHTML = `<div class="place-ui">
      <div class="place-quick"><button class="lc-btn small ghost" data-pos="0">${esc(t('posTop'))}</button><button class="lc-btn small ghost" data-pos="1">${esc(t('pos2'))}</button><button class="lc-btn small ghost" data-pos="2">${esc(t('pos3'))}</button><button class="lc-btn small ghost" data-pos="${n}">${esc(t('posBottom'))}</button><button class="lc-btn small ghost" data-pos="rand">${ic('dice')}${esc(t('posRand'))}</button></div>
      <div class="slot-in" style="--n:${n + 1}"><input id="placeIn" type="range" min="0" max="${n}" value="${Math.floor(n / 2)}" aria-label="${esc(t('placeHide'))}"></div>
      <div class="place-val" id="placeVal"></div>
      <button class="lc-btn big ${b.crit ? 'crit-btn' : 'cool-btn'}" data-action="place">${esc(t(b.crit ? 'placeCrit' : 'placeHide'))}</button></div>`;
    const upd = () => { const v = +$('#placeIn').value; $('#placeVal').textContent = v === 0 ? t('posTopTxt') : v >= n ? t('posBottomTxt') : t('posNth', { n: v + 1, of: n }); };
    $('#placeIn').addEventListener('input', () => { upd(); sfx.click(); });
    upd();
  } else if (p.stage === 'place') {
    ctl.innerHTML = `<div class="bs-hint">${esc(t('hiding', { name: nameOf(b.pid) }))}</div>`;
  } else if (p.stage === 'defuse') {
    ctl.innerHTML = `<div class="bs-hint">${esc(t('reaching', { name: nameOf(b.pid) }))}</div>`;
  } else ctl.innerHTML = '';
}

async function privShow(pv) {
  if (pv.k === 'peek') {
    sfx.peek();
    const card = modal(`<h2>${ic('eye')}${esc(t('peekTitle'))}</h2><p class="sh-fine left">${esc(t('peekSub'))}</p>
      <div class="peek-row">${pv.cards.map((k, i) => `<div class="slot">${cardHtml(k)}<span>${esc(i === 0 ? t('nextDraw') : '#' + (i + 1))}</span></div>`).join('') || `<p>${esc(t('emptyReactor'))}</p>`}</div>
      <div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('gotIt'))}</button></div>`);
    card.querySelectorAll('.card').forEach((x, i) => { J.move(x, 'flip', { delay: 120 + i * 130 }); setTimeout(sfx.flip, 120 + i * 130); });
    if (pv.cards.some((k) => k === 'meltdown' || k === 'critical')) {
      setTimeout(() => {
        const bad = card.querySelector('.k-meltdown, .k-critical');
        if (!bad?.isConnected) return;
        sfx.alarm();
        J.move(bad, 'wobble');
        J.sparks(bad, { n: 18, color: '#f0b44c' });
      }, 620);
    }
    return;
  }
  if (pv.k === 'drew') { sfx.safe(); return; }
  if (pv.k === 'got') { toast(t('youGot', { card: cname(pv.cards[0]) })); sfx.select(); }
  if (pv.k === 'lost') { toast(t('youLost', { card: cname(pv.cards[0]) }), 'bad'); J.move($('#hand'), 'hit'); }
}

function openAlter() {
  const p = app.pub;
  const pv = app.mine.priv;
  if (!pv || pv.k !== 'alter') return;
  const order = pv.cards.map((_, i) => i);
  const draw = (moved = -1) => {
    const card = modal(`<h2>${ic('swap')}${esc(t('c_recal'))}</h2><p class="sh-fine left">${esc(t('alterSub'))}</p>
      <div class="peek-row">${order.map((i, pos) => `<div class="slot">${cardHtml(pv.cards[i])}<div class="arrows"><button class="sh-icon l" data-mv="${pos}:-1" aria-label="${esc(t('mvLeft'))}" ${pos === 0 ? 'disabled' : ''}>${ic('play', 'fill')}</button><button class="sh-icon" data-mv="${pos}:1" aria-label="${esc(t('mvRight'))}" ${pos === order.length - 1 ? 'disabled' : ''}>${ic('play', 'fill')}</button></div></div>`).join('')}</div>
      <div class="sh-actions"><button class="lc-btn primary" data-x="ok">${esc(t('lockIn'))}</button></div>`, { lock: true, tag: 'alter:' + p.turnId, still: moved >= 0 });
    if (moved >= 0) J.move(card.querySelectorAll('.card')[moved], 'pop');
    card.querySelectorAll('[data-mv]').forEach((b) => b.addEventListener('click', () => {
      const [pos, d] = b.dataset.mv.split(':').map(Number);
      [order[pos], order[pos + d]] = [order[pos + d], order[pos]];
      sfx.slot();
      draw(pos + d);
    }));
    card.querySelector('[data-x="ok"]').addEventListener('click', () => { closeModal(); act('alter', { order }); });
  };
  draw();
}

function openSalvage() {
  const p = app.pub;
  const kinds = p.discardKinds.filter((k) => k !== 'meltdown' && k !== 'critical');
  const card = modal(`<h2>${ic('gift')}${esc(t('salvTitle'))}</h2><p class="sh-fine left">${esc(t('salvSub'))}</p><div class="name-grid gap">${kinds.map((k) => `<button data-salv="${k}">${cardHtml(k)}</button>`).join('')}</div>`, { lock: true, wide: true, tag: 'salvage:' + p.turnId });
  card.querySelectorAll('[data-salv]').forEach((b) => b.addEventListener('click', () => { closeModal(); act('salvage', { k: b.dataset.salv }); }));
}

function openBury() {
  const p = app.pub;
  const n = Math.max(0, p.deck - 1);
  const card = modal(`<h2>${ic('up')}${esc(t('c_contain'))}</h2><p class="sh-fine left">${esc(t('x_contain'))}</p>
    <div class="place-ui"><div class="slot-in" style="--n:${n + 1}"><input id="buryIn" type="range" min="0" max="${n}" value="${Math.floor(n / 2)}" aria-label="${esc(t('buryIt'))}"></div><div class="place-val" id="buryVal"></div></div>
    <div class="sh-actions"><button class="lc-btn primary" data-x="ok">${esc(t('buryIt'))}</button></div>`, { lock: true, tag: 'bury:' + p.turnId });
  const upd = () => { card.querySelector('#buryVal').textContent = t('posNth', { n: +card.querySelector('#buryIn').value + 1, of: n + 1 }); };
  card.querySelector('#buryIn').addEventListener('input', () => { upd(); sfx.click(); });
  upd();
  card.querySelector('[data-x="ok"]').addEventListener('click', () => { const v = +card.querySelector('#buryIn').value; closeModal(); act('bury', { pos: v }); });
}

function stageModals() {
  const p = app.pub;
  if (!p || p.phase !== 'play') return;
  const tag = modalTag();
  const meWho = p.who === app.me.key;
  if (meWho && p.stage === 'alter' && tag !== 'alter:' + p.turnId) openAlter();
  else if (meWho && p.stage === 'salvage' && tag !== 'salvage:' + p.turnId) openSalvage();
  else if (meWho && p.stage === 'bury' && tag !== 'bury:' + p.turnId) openBury();
  else if (tag && /^(alter|salvage|bury):/.test(tag) && !tag.endsWith(':' + p.turnId)) closeModal();
}

const PRESETS = [
  { id: 'quick', icon: 'bolt', patch: { packs: { chaos: false, mega: false, party: true }, house: { timer: true, streak: false, sudden: false, double: false, nohiss: false }, hand: 5, reactSecs: 2, turnSecs: 20 } },
  { id: 'classic', icon: 'cards', patch: { packs: { chaos: false, mega: false, party: true }, house: { timer: false, streak: false, sudden: false, double: false, nohiss: false }, hand: 7, reactSecs: 3, turnSecs: 30 } },
  { id: 'chaos', icon: 'skull', patch: { packs: { chaos: true, mega: true, party: true }, house: { timer: false, streak: true, sudden: true, double: false, nohiss: false }, hand: 7, reactSecs: 3, turnSecs: 30, suddenMins: 8 } },
];

function presetNow(st) {
  const found = PRESETS.find((pr) => Object.entries(pr.patch).every(([k, v]) => (typeof v === 'object' ? Object.entries(v).every(([a, b]) => !!st[k][a] === b) : st[k] === v)));
  return found ? found.id : 'custom';
}

function renderLobby() {
  const p = app.pub;
  if (!p) return;
  renderHome();
  const seated = p.players.filter((x) => !x.spectator);
  const n = seated.length;
  $('#lobbyCount').textContent = `${n}/40`;
  const want = Math.max(4, Math.min(40, n + 2));
  const empties = Math.max(0, want - p.players.length);
  setHtml($('#lobbyPlayers'), p.players.map((x) => `<div class="sh-seat ${x.id === app.me.key ? 'me' : ''} ${!x.on && !x.bot ? 'off' : ''}" data-pid="${esc(x.id)}">
      ${avatarHtml(x, 'normal')}<span class="nm">${esc(dispName(x))}</span>
      <span class="tg">${x.id === p.hostId ? ic('crown') : ''}${x.bot ? ic('robot') : ''}${x.spectator ? ic('eye') : ''}${x.wins ? `${ic('trophy')}${x.wins}` : ''}</span>
      ${isHost() && x.id !== app.me.key ? `<button class="x" data-kick="${esc(x.id)}" aria-label="${esc(t('remove'))}">${ic('x')}</button>` : ''}</div>`).join('')
    + Array.from({ length: empties }, () => `<div class="sh-seat empty"><span class="cat-sticker ghost">${ic('plus')}</span><span class="nm">${esc(t('emptySeat'))}</span></div>`).join(''));
  const st = p.settings;
  const cur = presetNow(st);
  const host = isHost();
  const plan = p.plan;
  const chips = [
    ['voice', 'mic', st.voice !== false, t('chipVoice')],
    ['chaos', 'rotate', st.packs.chaos, t('pk_chaos')],
    ['mega', 'bomb', st.packs.mega, t('pk_mega')],
    ['timer', 'clock', st.house.timer, t('h_timer')],
  ];
  setHtml($('#setPanel'), `<div class="sh-head"><h2>${esc(t('pl_tab_setup'))}</h2><button class="lc-btn small ghost" data-action="rules">${ic('question')}${esc(t('howTo'))}</button></div>
    <div class="sh-presets">${PRESETS.map((pr) => `<button class="sh-pre ${cur === pr.id ? 'on' : ''} ${host ? '' : 'ro'}" data-preset="${pr.id}"><span class="ic">${ic(pr.icon)}</span><b>${esc(t('pre_' + pr.id))}</b><small>${esc(t('pre_' + pr.id + 'd'))}</small></button>`).join('')}<button class="sh-pre custom ${cur === 'custom' ? 'on' : ''}" data-action="custom"><span class="ic">${ic('gear')}</span><b>${esc(t('pre_custom'))}</b><small>${esc(t(cur === 'custom' ? 'pre_customOn' : 'pre_customd'))}</small></button></div>
    <div class="sh-chips">${chips.map(([k, icon, on, label]) => `<button class="lc-chip ${on ? 'on' : ''} ${host ? '' : 'sh-ro'}" data-chip="${k}">${ic(icon)}${esc(label)}</button>`).join('')}</div>
    <div class="lineup">
      <span class="melt">${ic('bomb')}${esc(t('lu_melt', { n: plan.melt }))}</span>${plan.crit ? `<span class="crit">${ic('skull')}${esc(t('lu_crit'))}</span>` : ''}
      <span class="cool">${ic('shield')}${esc(t('lu_cool', { n: plan.coolDeck }))}</span>
      <span>${ic('cards')}${esc(t('lu_copies', { n: plan.copies }))}</span>
      <span>${ic('hand')}${esc(t('lu_hand', { n: st.hand }))}</span>
    </div>
    ${n > plan.maxPlayers ? `<p class="warn">${esc(t('needParty'))}</p>` : ''}${n > 15 && st.packs.party ? `<p class="sh-fine left">${esc(t('bigRoom'))}</p>` : ''}`);
  const sb = $('#startBtn');
  setHtml(sb, `${ic('bolt')}${esc(t('start'))}`);
  const why = n < 2 ? t('needMore', { n: 2 - n }) : n > plan.maxPlayers ? t('needParty') : '';
  sb.disabled = !!why;
  $('#startWhy').textContent = host ? why || t('readyGo', { n }) : t('waitHost');
  if (modalTag() === 'custom') refreshCustom();
  lobbyUi().update();
}

let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'meowltdown',
      name: () => t('gameName'),
      tagline: () => t('blurb'),
      code: () => app.pub?.code || app.code || '',
      link: () => inviteUrl(),
      shown: () => app.codeShown,
      toggleShown: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
      count: () => (app.pub?.players || []).filter((x) => !x.spectator).length,
      min: () => 2,
      host: () => isHost(),
      me: () => app.me.key,
      players: () => app.pub?.players || [],
      invite: () => openInvite(),
      previewFrom: '#howto',
    });
  }
  return lobbyRef;
}

function setHtml(el, html) {
  const key = html.replace(/_\d+([")])/g, '$1');
  if (el._h === key) return false;
  el._h = key;
  el.innerHTML = html;
  return true;
}

function customRows() {
  const st = app.pub.settings;
  const rows = [
    { k: 'hand', type: 'step', list: [4, 5, 6, 7, 8, 9], val: st.hand, fmt: (v) => t('nCards', { n: v }) },
    { k: 'reactSecs', type: 'step', list: [2, 3, 4, 5, 6], val: st.reactSecs, fmt: (v) => t('nSec', { n: v }) },
    { k: 'turnSecs', type: 'step', list: [15, 20, 30, 45, 60, 90], val: st.turnSecs, fmt: (v) => t('nSec', { n: v }) },
  ];
  const packs = PACKS.map((x) => ({ k: 'pk:' + x.id, type: 'tog', val: !!st.packs[x.id], label: t('pk_' + x.id), sub: t('pkd_' + x.id) }));
  const house = HOUSE.map((x) => ({ k: 'h:' + x.id, type: 'tog', val: !!st.house[x.id], label: t('h_' + x.id), sub: t('hd_' + x.id) }));
  if (st.house.sudden) house.push({ k: 'suddenMins', type: 'step', list: [3, 5, 8, 10, 15, 20], val: st.suddenMins, fmt: (v) => t('nMin', { n: v }) });
  return { rows, packs, house, voice: { k: 'voice', type: 'tog', val: st.voice !== false, label: t('chipVoice'), sub: t('voiceSub') } };
}

function setRow(r) {
  const label = r.label || t('s_' + r.k);
  const sub = r.sub || t('sd_' + r.k);
  const ro = isHost() ? '' : 'sh-ro';
  const ctl = r.type === 'step'
    ? `<div class="sh-step ${ro}"><button data-set="${r.k}" data-d="-1" aria-label="−">−</button><b>${esc(r.fmt(r.val))}</b><button data-set="${r.k}" data-d="1" aria-label="+">+</button></div>`
    : `<button class="sh-tog ${r.val ? 'on' : ''} ${ro}" data-set="${r.k}" aria-pressed="${r.val}" aria-label="${esc(label)}"></button>`;
  return `<div class="sh-setrow"><span>${esc(label)}<small>${esc(sub)}</small></span>${ctl}</div>`;
}

function customHtml() {
  const c = customRows();
  return `<div class="sh-set">${c.rows.map(setRow).join('')}</div><h3 class="sect">${esc(t('packs'))}</h3><div class="sh-set">${c.packs.map(setRow).join('')}</div><h3 class="sect">${esc(t('houseRules'))}</h3><div class="sh-set">${c.house.map(setRow).join('')}${setRow(c.voice)}</div>`;
}

function openCustom() {
  modal(`<h2>${ic('gear')}${esc(t('pre_custom'))}</h2><div id="customSets">${customHtml()}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { tag: 'custom', wide: true });
}
function refreshCustom() {
  const box = document.getElementById('customSets');
  if (box) setHtml(box, customHtml());
}

function changeSetting(el) {
  if (!isHost()) return;
  const st = app.pub.settings;
  const k = el.dataset.set;
  let patch;
  if (k.startsWith('pk:')) patch = { packs: { [k.slice(3)]: !st.packs[k.slice(3)] } };
  else if (k.startsWith('h:')) patch = { house: { [k.slice(2)]: !st.house[k.slice(2)] } };
  else if (k === 'voice') patch = { voice: st.voice === false };
  else {
    const c = customRows();
    const row = c.rows.concat(c.house).find((r) => r.k === k);
    if (!row) return;
    const i = Math.max(0, row.list.indexOf(st[k]));
    patch = { [k]: row.list[Math.max(0, Math.min(row.list.length - 1, i + Number(el.dataset.d)))] };
  }
  ui('tap');
  app.host.act({ a: 'settings', patch });
}

function inviteUrl() {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('room', app.code);
  return u.toString();
}

function openInvite() {
  const url = inviteUrl();
  const msg = `${t('inviteMsg', { code: app.code })} ${url}`;
  const card = modal(`<h2>${ic('share')}${esc(t('invite'))}</h2><div class="inv-code lc-code">${esc(app.code)}</div><div id="invQr" class="qr"></div>
    <div class="sh-actions"><a class="lc-btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-action="copy">${esc(t('copyLink'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-action="share">${esc(t('share'))}</button>` : ''}</div>
    <div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`);
  try { card.querySelector('#invQr').innerHTML = qrSvg(url); } catch { /* qr failed */ }
}

function copyInvite() {
  const url = inviteUrl();
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast(t('copied')), () => toast(url));
}

const SEATW = [118, 104, 90, 78, 68, 58, 50, 44];

function layoutSeats() {
  const p = app.pub;
  const arena = $('#arena');
  const W = arena.clientWidth;
  const H = arena.clientHeight;
  const ids = p.order.length ? p.order : p.players.filter((x) => !x.spectator).map((x) => x.id);
  const n = ids.length;
  const meIdx = Math.max(0, ids.indexOf(app.me.key));
  const box = $('#seats');
  const land = document.documentElement.classList.contains('ff-land');
  const key = `${W}x${H}|${ids.join()}|${meIdx}|${land}`;
  if (app.seatKey === key) return app.seatPos;
  app.seatKey = key;
  box.className = `seats${land ? ' chip' : ''}`;
  app.seatPos = land ? chipSeats(ids, meIdx, W, H, box) : ringSeats(ids, meIdx, W, H, box);
  return app.seatPos;
}

function placeCore(x, y, rs, col) {
  const a = $('#arena');
  a.style.setProperty('--rs', `${Math.round(rs)}px`);
  const core = $('#core');
  core.classList.toggle('col', col);
  core.style.left = `${x}px`;
  core.style.top = `${y}px`;
  const slot = $('#pendingSlot');
  slot.style.left = `${x}px`;
  slot.style.top = `${y}px`;
}

function placeFelt(l, t0, r, b) {
  const f = $('#felt');
  f.style.left = `${l}px`;
  f.style.top = `${t0}px`;
  f.style.width = `${r - l}px`;
  f.style.height = `${b - t0}px`;
}

function ringSeats(ids, meIdx, W, H, box) {
  const n = ids.length;
  const desk = !document.documentElement.classList.contains('ff-phone');
  const z = desk ? deskZoom() : 1;
  const foot = desk ? 16 : 38;
  const col = W < 560;
  let sw = 44;
  let sh = 50;
  let hw = 0;
  let hh = 0;
  let crowded = true;
  for (const w0 of SEATW) {
    if (!desk && w0 > 96) continue;
    sw = w0 * z;
    sh = sw * (w0 >= 66 ? 1.16 : 1.1);
    hh = (H - 6 - foot - sh) / 2;
    hw = Math.min((W - sw) / 2 - 6, hh * 1.9 + 190 * z);
    const room = 4 * (hw + hh) * 0.86;
    if (room >= n * (sw + 6) && W - sw * 2 >= (col ? 178 : 330 * z) && H - foot - sh * 2 >= (col ? 150 : 120)) { crowded = false; break; }
  }
  const bare = !desk && crowded && (sw + 4) * (sh + 2) * n > (W * H - 130 * 120) * 0.52;
  if (bare) return bareSeats(ids, meIdx, W, H, box);
  box.classList.remove('bare');
  box.classList.toggle('small', sw / z < 66);
  box.style.setProperty('--sw', `${sw}px`);
  box.style.setProperty('--sh', `${sh}px`);
  box.style.setProperty('--fs', `${Math.max(10, Math.min(17 * z, sw * 0.15))}px`);
  const cx = W / 2;
  const cy = 6 + sh / 2 + hh;
  const inner = crowded ? sh * 0.9 : 0;
  const cw = (hw - inner) * 2 - sw - 12;
  const ch = (hh - inner) * 2 - sh - 8;
  const rs = col ? Math.max(H < 270 ? 62 : 70, Math.min(150, cw / 1.62, ch / 1.52)) : Math.max(80, Math.min(230 * z, cw / 2.75, ch));
  placeCore(cx, cy, rs, col);
  const coreW = rs * (col ? 1.6 : 2.7);
  const coreH = rs * (col ? 1.5 : 1.02);
  placeFelt(cx - hw - sw * 0.1, cy - hh - sh * 0.02, cx + hw + sw * 0.1, cy + hh + sh * 0.24);
  const POW = 2 / 5;
  const STEPS = 720;
  const pts = [];
  let total = 0;
  for (let k = 0; k <= STEPS; k++) {
    const a = Math.PI / 2 + (k / STEPS) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const pt = { x: cx + Math.sign(c) * Math.abs(c) ** POW * hw, y: cy + Math.sign(s) * Math.abs(s) ** POW * hh };
    if (k) total += Math.hypot(pt.x - pts[k - 1].x, pt.y - pts[k - 1].y);
    pt.len = total;
    pts.push(pt);
  }
  const pos = ids.map((id, i) => {
    const want = (((i - meIdx + n) % n) / n) * total;
    let j = 0;
    while (j < STEPS - 1 && pts[j + 1].len <= want) j++;
    const a0 = pts[j];
    const a1 = pts[j + 1];
    const f = a1.len > a0.len ? Math.min(1, Math.max(0, (want - a0.len) / (a1.len - a0.len))) : 0;
    let x = a0.x + (a1.x - a0.x) * f;
    let y = a0.y + (a1.y - a0.y) * f;
    if (inner && i % 2) {
      const dx = cx - x;
      const dy = cy - y;
      const d = Math.hypot(dx, dy) || 1;
      x += (dx / d) * inner;
      y += (dy / d) * inner;
    }
    return { id, x, y };
  });
  relaxSeats(pos, { W, H, sw: sw + 4, sh: sh + 2, top: 2, bottom: foot - 6, core: { x: cx, y: cy, w: coreW, h: coreH }, pin: ids[meIdx] });
  return pos;
}

function bareSeats(ids, meIdx, W, H, box) {
  const n = ids.length;
  const rs = Math.max(62, Math.min(120, (H - 150) / 1.3));
  const h = H - 34;
  const cx = W / 2;
  const cy = 4 + h / 2;
  const slots = (d) => {
    const cols = Math.floor((W - 4) / (d + 8));
    const rows = Math.floor(h / (d + 4));
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = cx + (c - (cols - 1) / 2) * ((W - 8) / cols);
        const y = cy + (r - (rows - 1) / 2) * (h / rows);
        if (Math.abs(x - cx) < (rs * 1.6 + d) / 2 && Math.abs(y - cy) < (rs * 1.5 + d) / 2) continue;
        out.push({ x, y, edge: Math.min(c, cols - 1 - c, r, rows - 1 - r), a: (Math.atan2(cx - x, y - cy) + Math.PI * 2) % (Math.PI * 2) });
      }
    }
    return out;
  };
  const d = [44, 40, 36, 32, 28, 24].find((v) => slots(v).length >= n) || 20;
  const all = slots(d);
  const low = Math.max(...all.map((s) => s.y));
  const mine = all.filter((s) => s.y === low).sort((p, q) => Math.abs(p.x - cx) - Math.abs(q.x - cx))[0];
  const rest = all.filter((s) => s !== mine).sort((p, q) => p.edge - q.edge).slice(0, n - 1).sort((p, q) => p.a - q.a);
  const seq = [mine, ...rest];
  box.classList.add('bare', 'small');
  box.style.setProperty('--sw', `${d}px`);
  box.style.setProperty('--sh', `${d}px`);
  placeCore(cx, cy, rs, true);
  placeFelt(4, 4, W - 4, H - 28);
  return ids.map((id, i) => ({ id, ...(seq[(i - meIdx + n) % n] || mine) }));
}

function chipSeats(ids, meIdx, W, H, box) {
  const n = ids.length;
  const cap = (r, d) => Math.floor((W - r * 2.7 - 54) / (d + 8)) * Math.floor((H - 22) / (d + 4));
  let rs = Math.max(56, Math.min(120, H - 26));
  while (rs > 60 && cap(rs, 28) < n) rs -= 4;
  const cw = rs * 2.7;
  placeFelt(4, 2, W - 4, H - 12);
  placeCore(26 + cw / 2, H / 2 - 5, rs, false);
  const x0 = cw + 40;
  const w0 = W - x0 - 22;
  const h0 = H - 26;
  const fits = (sw, sh, gx, gy) => Math.floor((w0 + gx) / (sw + gx)) * Math.floor((h0 + gy) / (sh + gy)) >= n;
  const wide = fits(148, 40, 8, 4);
  const big = wide || fits(116, 40, 8, 4);
  const tiny = !big && fits(88, 30, 6, 4);
  const dots = !big && !tiny;
  const ds = [40, 36, 32, 28, 26, 24].find((d) => fits(d, d, 8, 4)) || 22;
  box.classList.toggle('tiny', tiny);
  box.classList.toggle('dots', dots);
  const tcols = Math.ceil(n / Math.max(1, Math.floor((h0 + 4) / 34)));
  const sw = dots ? ds : tiny ? Math.max(88, Math.min(116, Math.floor((w0 - (tcols - 1) * 6) / tcols))) : wide ? 148 : 116;
  const sh = dots ? ds : tiny ? 30 : 40;
  const gx0 = dots ? 8 : tiny ? 6 : 8;
  box.style.setProperty('--sw', `${sw}px`);
  box.style.setProperty('--sh', `${sh}px`);
  const cols = Math.max(1, Math.min(n, Math.floor((w0 + gx0) / (sw + gx0))));
  const rows = Math.ceil(n / cols);
  const gx = Math.min(24, (w0 - cols * sw) / Math.max(1, cols - 1));
  const gy = Math.min(14, (h0 - rows * sh) / Math.max(1, rows - 1));
  const y0 = 7 + (h0 - rows * sh - (rows - 1) * gy) / 2;
  return ids.map((id, i) => {
    const k = (i - meIdx + n) % n;
    return { id, x: x0 + (k % cols) * (sw + gx) + sw / 2, y: y0 + Math.floor(k / cols) * (sh + gy) + sh / 2 };
  });
}

function relaxSeats(pos, { W, H, sw, sh, top, bottom, core, pin }) {
  const minX = sw / 2 + 2;
  const maxX = W - sw / 2 - 2;
  const minY = top + sh / 2;
  const maxY = H - bottom - sh / 2;
  for (let it = 0; it < 400; it++) {
    let moved = false;
    for (let i = 0; i < pos.length; i++) {
      const a = pos[i];
      for (let j = i + 1; j < pos.length; j++) {
        const b = pos[j];
        const ox = sw - Math.abs(a.x - b.x);
        const oy = sh - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const wa = a.id === pin ? 0 : b.id === pin ? 1 : 0.5;
        if (ox < oy) {
          const d = (a.x < b.x ? -1 : 1) * ox;
          a.x += d * wa;
          b.x -= d * (1 - wa);
        } else {
          const d = (a.y < b.y ? -1 : 1) * oy;
          a.y += d * wa;
          b.y -= d * (1 - wa);
        }
      }
    }
    for (const a of pos) {
      const ox = (core.w + sw) / 2 - Math.abs(a.x - core.x);
      const oy = (core.h + sh) / 2 - Math.abs(a.y - core.y);
      if (ox > 0 && oy > 0) {
        if (ox < oy) a.x += (a.x < core.x ? -1 : 1) * ox;
        else a.y += (a.y < core.y ? -1 : 1) * oy;
      }
      a.x = Math.min(maxX, Math.max(minX, a.x));
      a.y = Math.min(maxY, Math.max(minY, a.y));
    }
    if (!moved) break;
  }
}

function renderSeats() {
  const p = app.pub;
  const pos = layoutSeats();
  const box = $('#seats');
  const keep = new Set();
  const lang = getLang();
  const small = box.classList.contains('small') || box.classList.contains('chip');
  pos.forEach(({ id, x, y }) => {
    const pl = P(id);
    if (!pl) return;
    keep.add(id);
    let s = seatBox(id);
    if (!s) {
      s = document.createElement('div');
      s.className = 'seat';
      s.dataset.pid = id;
      box.appendChild(s);
    }
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.zIndex = Math.round(y);
    s.style.setProperty('--c', pl.color);
    const turn = p.phase === 'play' && p.turn === id;
    const out = pl.out && !app.limbo.has(id);
    s.classList.toggle('turn', turn);
    s.classList.toggle('me', id === app.me.key);
    s.classList.toggle('out', out);
    s.classList.toggle('off', !pl.on && !pl.bot);
    const mood = out ? 'dead' : p.bomb && p.bomb.pid === id ? 'scared' : p.winner === id ? 'happy' : 'normal';
    const sig = `${pl.avatar}|${mood}|${pl.cards}|${pl.name}|${turn ? p.turnsLeft : 0}|${lang}|${small}`;
    if (s._sig !== sig) {
      s._sig = sig;
      s.title = dispName(pl);
      s.innerHTML = `<i class="pad"></i><div class="ava">${catPic(pl.avatar, mood)}</div><i class="rip">${ic('skull')}</i>
        <div class="plate"><span class="nm">${esc(id === app.me.key ? t('you') : small && pl.bot && lang === 'zh' ? dispName(pl).replace('机器人 ', '机') : dispName(pl))}</span><span class="cc">${pl.cards}</span></div>${turn && p.turnsLeft > 1 ? `<span class="tl">×${p.turnsLeft}</span>` : ''}`;
    }
  });
  for (const s of [...box.children]) if (!keep.has(s.dataset.pid)) s.remove();
}

function renderDiscard() {
  const p = app.pub;
  const key = p.discard.slice(-3).join() + getLang();
  const box = $('#discardPile');
  if (box._k === key) return;
  box._k = key;
  box.innerHTML = p.discard.slice(-3).map((k, i, a) => cardHtml(k).replace('class="card', `style="--r:${(i - a.length + 1) * 9}deg" class="card`)).join('') || `<div class="disc-empty">${esc(t('discard'))}</div>`;
}

const HEAT = ['#8fcf5c', '#b9c24a', '#e8b03a', '#e8782c', '#e0382a'];
function renderReactor() {
  const p = app.pub;
  const st = $('#deck .rc-stack');
  if (!$('#deck > svg')) $('#deck .rc-glow').insertAdjacentHTML('afterend', REACTOR);
  const n = p.deck ? Math.min(7, 1 + Math.ceil(p.deck / 5)) : 0;
  if (st._n !== n) { st._n = n; st.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--k:${i}">${i === n - 1 ? BACK : ''}</i>`).join(''); }
  $('#deckCount').textContent = p.deck;
}

function renderMeter() {
  const p = app.pub;
  const d = danger();
  const pct = Math.round(d * 100);
  const tier = d > 0.6 || (p.deck <= 3 && p.deck > 0) ? 4 : d > 0.35 ? 3 : d > 0.2 ? 2 : d > 0.1 ? 1 : 0;
  const m = $('#meter');
  if (!m.firstElementChild) m.innerHTML = `${GAUGE}<b></b><small></small>`;
  m.style.setProperty('--d', d.toFixed(3));
  m.style.setProperty('--gc', HEAT[tier]);
  m.querySelector('b').textContent = `${pct}%`;
  m.querySelector('small').textContent = t('odds');
  m.title = t('odds');
  if (m._tier != null && tier > m._tier) { pulse(m); J.wave($('#deck'), { color: HEAT[tier], size: 150 }); sfx.geiger(3); }
  m._tier = tier;
  $('#deck').style.setProperty('--heat', HEAT[tier]);
  $('#deck').classList.toggle('hot', tier >= 3);
  $('#arena').dataset.tier = tier;
  $('#table').dataset.tier = tier;
  $('#arena').classList.toggle('hot', tier === 3);
  $('#arena').classList.toggle('crit', tier === 4);
}

function nowText() {
  const p = app.pub;
  const me = app.me.key;
  if (p.phase === 'over') return [t('now_over', { name: nameOf(p.winner) }), ''];
  if (!amIn() && p.stage === 'act') return [t(P(me)?.out ? 'now_out' : 'now_spec', { name: nameOf(p.turn) }), 'idle'];
  switch (p.stage) {
    case 'deal': return [t('now_deal'), 'idle'];
    case 'act':
      if (p.turn === me) return [p.turnsLeft > 1 ? t('now_mineN', { n: p.turnsLeft }) : t('now_mine'), ''];
      return [t('now_wait', { name: nameOf(p.turn) }), 'idle'];
    case 'react': {
      const pd = p.pending;
      const has = amIn() && app.mine.cards.some((c) => c.k === 'hiss') && !p.settings.house.nohiss;
      const what = pd ? (pd.type === 'single' ? cname(pd.k) : t('combo_' + pd.type)) : '';
      if (has) return [t(pd && pd.hiss % 2 ? 'now_hissBack' : 'now_hiss', { name: nameOf(pd?.by), what }), ''];
      return [t('now_played', { name: nameOf(pd?.by), what }), 'idle'];
    }
    case 'defuse': return [t('now_defuse', { name: nameOf(p.bomb?.pid) }), ''];
    case 'doom': return [t('now_doom', { name: nameOf(p.bomb?.pid) }), ''];
    case 'place': return [t('hiding', { name: nameOf(p.bomb?.pid) }), 'idle'];
    case 'give': return p.who === me ? [t('now_give', { name: nameOf(p.giveTo) }), ''] : [t('now_giving', { name: nameOf(p.who), to: nameOf(p.giveTo) }), 'idle'];
    case 'alter': return [t('now_alter', { name: nameOf(p.who) }), 'idle'];
    case 'salvage': return [t('now_salvage', { name: nameOf(p.who) }), 'idle'];
    case 'bury': return [t('now_bury', { name: nameOf(p.who) }), 'idle'];
    case 'after': return [t('now_after'), 'idle'];
    default: return ['', 'idle'];
  }
}

function localClassify(ids) {
  const cards = ids.map((i) => app.mine.cards.find((c) => c.i === i)).filter(Boolean);
  const kinds = cards.map((c) => c.k);
  if (!cards.length || kinds.some((k) => k === 'meltdown' || k === 'critical')) return null;
  if (cards.length === 1) return PLAYABLE.has(kinds[0]) && kinds[0] !== 'hiss' ? { type: 'single', k: kinds[0] } : null;
  const same = kinds.every((k) => k === kinds[0]);
  if (same && cards.length === 2) return { type: 'pair' };
  if (same && cards.length === 3) return { type: 'triple' };
  if (cards.length === 5 && new Set(kinds).size === 5) return { type: 'five' };
  return null;
}

function renderDock() {
  const p = app.pub;
  if (!p) return;
  const box = $('#dockActions');
  let html = '';
  const hb = $('#hissBar');
  let hiss = false;
  if (p.phase === 'over') html = '';
  else if (!amIn()) {
    const me = P(app.me.key);
    html = `<span class="dock-note">${ic(me && me.out ? 'skull' : 'eye')}${esc(t(me && me.out ? 'dock_out' : 'dock_spec'))}</span>`;
  } else if (p.stage === 'give' && p.who === app.me.key) {
    const c = app.mine.cards.find((x) => x.i === app.sel[0]);
    html = `<button class="lc-btn primary" data-action="give" ${c ? '' : 'disabled'}>${ic('gift')}${esc(c ? t('giveX', { card: cname(c.k) }) : t('tapGive'))}</button>`;
  } else {
    hiss = p.stage === 'react' && !!p.pending && !p.settings.house.nohiss && !app.playAnim && app.mine.cards.some((c) => c.k === 'hiss');
    if (myTurn()) {
      const c = localClassify(app.sel);
      const label = !app.sel.length ? t('tapCard') : c ? (c.type === 'single' ? t('playX', { card: cname(c.k) }) : t('playX', { card: t('combo_' + c.type) })) : t('badPlay');
      html += `<button class="lc-btn play-btn" data-action="play" ${c ? '' : 'disabled'}>${esc(label)}</button>`;
      html += `<button class="lc-btn primary draw-btn" data-action="draw">${ic('cards')}${esc(t('draw'))}</button>`;
    }
  }
  setHtml(box, html);
  const hsig = hiss ? `${p.turnId}|${p.pending.hiss}|${getLang()}` : '';
  if (hb._sig !== hsig) {
    hb._sig = hsig;
    hb.hidden = !hiss;
    if (hiss) {
      hb.innerHTML = `<button class="hiss-btn" data-action="hiss">${cardArt('hiss')}<b>${esc(t(p.pending.hiss % 2 ? 'hissUnblock' : 'hissBtn'))}</b><span class="hb-bar"><i id="hissFill"></i></span></button>`;
      J.move(hb.firstElementChild, 'pop', { ms: 260 });
      F.buzz(30);
    }
  }
}

function renderSelInfo() {
  const box = $('#selInfo');
  const c = app.sel.length === 1 ? app.mine.cards.find((x) => x.i === app.sel[0]) : null;
  const on = !!c && app.pub.phase === 'play' && app.pub.stage !== 'react';
  const sig = on ? `${c.k}|${getLang()}` : '';
  if (box._sig === sig) return;
  box._sig = sig;
  box.hidden = !on;
  if (on) { box.innerHTML = `<b class="f-${fnOf(c.k)}">${esc(cname(c.k))}</b> ${esc(t('x_' + c.k))}`; J.move(box, 'pop', { ms: 240 }); }
}

function renderHand() {
  const p = app.pub;
  const box = $('#hand');
  const giving = p.stage === 'give' && p.who === app.me.key;
  const cards = [...app.mine.cards].sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || a.i - b.i);
  const n = cards.length;
  const W = box.clientWidth || innerWidth;
  const cw = cardW();
  const raw = n > 1 ? ((W - 30 - cw) / (n - 1) - cw) / (2 * cw) : 0;
  const ov = n > 1 ? Math.min(0.02, Math.max(-0.06, raw)) : 0;
  const crowded = raw < -0.06;
  const hs = initHScroll(box);
  box.style.setProperty('--ov', ov);
  const sig = cards.map((c) => c.i).join(',') + '|' + crowded + '|' + app.sel.join(',') + '|' + giving + '|' + myTurn() + '|' + (p.stage === 'react') + '|' + getLang() + '|' + W;
  if (box._sig === sig) return;
  box._sig = sig;
  const n0 = box._ids?.size || 0;
  const have = new Map([...box.querySelectorAll(':scope > .card')].map((el) => [Number(el.dataset.card), el]));
  const keep = new Set();
  cards.forEach((c, idx) => {
    const sel = app.sel.includes(c.i);
    const d = n > 1 ? (idx - (n - 1) / 2) / ((n - 1) / 2) : 0;
    const flat = crowded || document.documentElement.classList.contains('ff-land');
    const rot = flat ? 0 : d * Math.min(8, n * 1.2);
    const lift = flat ? 0 : d * d * Math.min(12, n * 1.5);
    const dim = !giving && !myTurn() && !(c.k === 'hiss' && p.stage === 'react');
    let el = have.get(c.i);
    if (!el || el.dataset.lang !== getLang()) {
      const tp = document.createElement('template');
      tp.innerHTML = cardHtml(c.k, { id: c.i }).trim();
      const fresh = tp.content.firstElementChild;
      fresh.dataset.lang = getLang();
      if (el) el.replaceWith(fresh);
      el = fresh;
    }
    keep.add(el);
    el.classList.toggle('sel', sel);
    el.classList.toggle('pick', giving);
    el.classList.toggle('dim', dim);
    el.style.setProperty('--rot', `${rot}deg`);
    el.style.setProperty('--lift', `${lift}px`);
    if (box.children[idx] !== el) box.insertBefore(el, box.children[idx] || null);
  });
  for (const el of [...box.children]) if (!keep.has(el)) el.remove();
  const known = box._ids;
  box._ids = new Set(cards.map((c) => c.i));
  if (known) {
    for (const c of cards) {
      if (known.has(c.i) || !n0) continue;
      const el = box.querySelector(`.card[data-card="${c.i}"]`);
      J.move(el, 'drop', { ms: 420, delay: 300 });
    }
  }
  hs.update();
  if (app.sel.length) hs.reveal(box.querySelector(`.card[data-card="${app.sel[app.sel.length - 1]}"]`));
}

function phaseHead() {
  const p = app.pub;
  if (p.phase === 'over') return [t('ph_over'), t('ph_round', { n: p.round })];
  const alive = p.order.filter((id) => !P(id)?.out).length;
  const title = p.stage === 'act' ? (p.turn === app.me.key ? t('ph_yours') : t('ph_turn', { name: nameOf(p.turn) })) : t('ph_' + (p.stage || 'deal'));
  return [title, t('ph_sub', { n: p.round, alive, deck: p.deck })];
}

function nextUp() {
  const p = app.pub;
  const ids = p.order;
  let i = ids.indexOf(p.turn);
  for (let k = 0; k < ids.length; k++) { i = (i + p.dir + ids.length) % ids.length; if (!P(ids[i])?.out) return ids[i]; }
  return null;
}

function renderNow() {
  const p = app.pub;
  const nl = $('#nowLine');
  nl.hidden = p.phase === 'over';
  const [now] = nowText();
  const mine = p.stage === 'act' && p.turn === app.me.key && amIn();
  const who = P(p.stage === 'react' ? p.pending?.by : p.bomb?.pid || p.who || p.turn);
  const next = p.stage === 'act' ? nextUp() : null;
  const nx = next && next !== p.turn ? `<i class="nx ${next === app.me.key ? 'me' : ''}">${esc(next === app.me.key ? t('turnNextYou') : t('turnNext', { name: nameOf(next) }))}</i>` : '';
  if (!setHtml(nl, `${who ? avatarHtml(who, 'normal', 'mini') : ''}<span class="txt">${esc(now)}</span>${mine && document.documentElement.classList.contains('ff-phone') ? '' : nx}`)) return;
  nl.classList.toggle('mine', mine);
  J.move(nl, 'pop', { ms: 240 });
}

function turnFx() {
  const p = app.pub;
  const on = p.phase === 'play' && p.stage === 'act' && p.turn;
  const mine = on && p.turn === app.me.key;
  document.body.classList.toggle('sh-my-turn', !!mine);
  if (!on || app.busy) return;
  const key = `${p.round}:${p.turn}`;
  if (app.turnKey === key) return;
  app.turnKey = key;
  const s = seatBox(p.turn);
  J.move(s?.querySelector('.ava'), 'thud', { ms: 460 });
  if (mine) {
    sfx.turn();
    F.buzz([60, 40, 60]);
    J.slam(t('turnYou'), { sub: t('turnHint'), art: catPic(app.me.avatar, 'happy'), color: '#8fcf5c', ms: 720, rays: false });
    J.burst(s, { n: 20, colors: ['#e8b04a', '#d9e6cf'], kinds: ['star'], speed: 9 });
    $$('#hand .card').forEach((c, i) => J.move(c, 'pop', { ms: 300, delay: i * 28 }));
  } else {
    J.wave(s, { color: '#e8b04a', size: 90, width: 9 });
    if (nextUp() === app.me.key) { F.buzz(50); ui('tap'); }
  }
}



function renderTable() {
  renderSideLog();
  const p = app.pub;
  if (!p || p.phase === 'lobby') return;
  const over = p.phase === 'over' && app.shownWin === p.round;
  $('#arena').hidden = over;
  $('#handDock').hidden = over;
  $('#results').hidden = !over;
  const [pt, ps] = phaseHead();
  setHtml($('#phaseTitle'), esc(pt));
  setHtml($('#phaseSub'), esc(ps));
  renderNow();
  if (over) { document.body.classList.remove('sh-my-turn'); renderResults(); return; }
  renderReactor();
  renderSeats();
  $('#arena').classList.toggle('rev', p.dir < 0);
  renderMeter();
  const cm = $('#critMark');
  cm.hidden = p.crit < 0;
  if (p.crit >= 0) cm.textContent = p.crit === 0 ? t('critTop') : t('critPos', { n: p.crit + 1 });
  if (!app.busy) {
    if (p.stage === 'react') renderPending();
    else { renderDiscard(); clearPending(); }
  }
  turnFx();
  renderDock();
  renderSelInfo();
  renderVoice();
  renderHand();
  stageModals();
  if (!app.busy) syncBomb();
}

function showResults() {
  const p = app.pub;
  app.shownWin = p.round;
  closeModal();
  const mine = p.winner === app.me.key;
  const w = P(p.winner);
  renderTable();
  sfx.win();
  J.slam(mine ? t('res_you') : t('res_win', { name: dispName(w) }), { art: w ? catPic(w.avatar) : '', color: '#8fcf5c', ms: 1200 });
  J.win();
  setTimeout(() => { if (app.pub?.phase === 'over') J.burst($('#results .p1 .fig'), { n: 40, colors: ['#e6bd74', '#f6e3b0'], kinds: ['leaf', 'ember'], speed: 14 }); }, 1900);
  if (mine) setTimeout(() => { if (app.pub?.phase === 'over') J.fireworks(5); }, 2500);
}

function renderResults() {
  const p = app.pub;
  const ranks = [...p.players].filter((x) => p.order.includes(x.id)).sort((a, b) => (a.place || 99) - (b.place || 99));
  const w = P(p.winner);
  const podium = `<div class="lc-podium">${[1, 0, 2].map((k) => { const x = ranks[k]; return x ? `<div class="pd p${k + 1}">${k ? '' : `<span class="crown">${ic('crown')}</span>`}${catPic(x.avatar, k ? 'normal' : 'happy', 'fig')}<span class="nm">${esc(dispName(x))}</span><div class="blk">${k + 1}</div></div>` : ''; }).join('')}</div>`;
  const html = `<div class="res-top"><h2 class="res-h">${esc(p.winner === app.me.key ? t('res_you') : t('res_win', { name: dispName(w) }))}</h2><p>${esc(t('res_sub', { n: p.round }))}</p>${podium}
    <div class="sh-actions res-act">${isHost() ? `<button class="lc-btn big primary" data-action="again">${ic('rotate')}${esc(t('again'))}</button><button class="lc-btn big ghost" data-action="tolobby">${esc(t('toLobby'))}</button>` : `<p>${esc(t('waitHost'))}</p>`}</div></div>
    <div class="lc-card res-list"><h3>${esc(t('res_list'))}</h3>${ranks.map((x) => `<div class="rl-row ${x.id === p.winner ? 'win' : ''}"><b>${x.place || '-'}</b>${avatarHtml(x, x.out ? 'dead' : 'happy', 'mini')}<span class="nm">${esc(dispName(x))}</span><span class="tot">${ic('trophy')}${x.wins}</span></div>`).join('')}</div>`;
  setHtml($('#results'), html);
}

function pickTarget(titleText, cb, { allowEmpty = false } = {}) {
  const p = app.pub;
  const others = p.order.map(P).filter((x) => x && !x.out && x.id !== app.me.key);
  const card = modal(`<h2>${ic('target')}${esc(titleText)}</h2><div class="target-grid">${others.map((x) => `<button data-tg="${esc(x.id)}" ${!allowEmpty && !x.cards ? 'disabled' : ''}>${avatarHtml(x, 'scared')}<b>${esc(dispName(x))}</b><small>${esc(t('nCards', { n: x.cards }))}</small></button>`).join('')}</div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('cancel'))}</button></div>`, { wide: others.length > 6 });
  card.querySelectorAll('[data-tg]').forEach((b) => b.addEventListener('click', () => { sfx.select(); closeModal(); cb(b.dataset.tg); }));
}

function pickName(cb) {
  const kinds = Object.keys(CARDS).filter((k) => k !== 'meltdown' && k !== 'critical' && (!CARDS[k].pack || app.pub.settings.packs[CARDS[k].pack]));
  const card = modal(`<h2>${esc(t('nameCard'))}</h2><div class="name-grid">${kinds.map((k) => `<button data-nm="${k}">${cardHtml(k)}</button>`).join('')}</div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('cancel'))}</button></div>`, { wide: true });
  card.querySelectorAll('[data-nm]').forEach((b) => b.addEventListener('click', () => { closeModal(); cb(b.dataset.nm); }));
}

function doPlay() {
  const c = localClassify(app.sel);
  if (!c || !myTurn()) return;
  const ids = [...app.sel];
  const go = (extra = {}) => {
    app.playFrom = ids.map((i) => { const el = $(`#hand .card[data-card="${i}"]`); return el ? rectOf(el) : null; });
    app.sel = [];
    act('play', { ids, ...extra });
  };
  if (c.type === 'pair') return pickTarget(t('pickSteal'), (tg) => go({ target: tg }));
  if (c.type === 'triple') return pickTarget(t('pickDemand'), (tg) => pickName((nm) => go({ target: tg, name: nm })));
  if (c.type === 'single' && TARGETED.has(c.k)) return pickTarget(t(c.k === 'target' ? 'pickOverload' : 'pickBribe'), (tg) => go({ target: tg }), { allowEmpty: c.k === 'target' });
  return go();
}

function rules() {
  const list = ['meltdown', 'coolant', 'hiss', 'nap', 'overload', 'peek', 'scramble', 'bribe', 'cat1', 'reverse', 'bottom', 'recal', 'target', 'critical', 'contain'];
  modal(`<div class="rules"><h2>${esc(t('rulesTitle'))}</h2>
    <p>${t('rules1')}</p><p>${t('rules2')}</p>
    <h3>${esc(t('rulesCombo'))}</h3><ul><li>${t('combo2')}</li><li>${t('combo3')}</li><li>${t('combo5')}</li></ul>
    <h3>${esc(t('rulesHiss'))}</h3><p>${t('rulesHissTxt')}</p>
    <h3>${esc(t('rulesCards'))}</h3><div class="cardlist">${list.map((k) => `<div class="cl-item">${cardHtml(k)}<small>${esc(t('x_' + k))}</small></div>`).join('')}</div>
    <div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('letsGo'))}</button></div></div>`, { wide: true });
}

function credits() {
  modal(`<h2>${esc(t('credits'))}</h2><div class="rules"><p>${t('credits1')}</p><p>${t('credits2')}</p><p class="sh-fine left">${t('credits3')}</p></div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

function openMenu() {
  const inGame = app.pub && app.pub.phase !== 'lobby';
  modal(`<h2>${ic('gear')}${esc(t('menu'))}</h2>
    <div class="sh-set">
      <div class="sh-setrow"><span>${esc(t('langLabel'))}</span><button class="lc-btn small ghost" data-m="lang">${ic('globe')}${getLang() === 'zh' ? 'English' : '中文'}</button></div>
      ${fxSettings()}
    </div>
    <div class="sh-actions">
      <button class="lc-btn ghost" data-action="rules">${ic('question')}${esc(t('howTo'))}</button>
      ${isHost() && inGame ? `<button class="lc-btn ghost" data-action="hostmenu">${ic('people')}${esc(t('players'))}</button>` : ''}
      <button class="lc-btn primary" data-close>${esc(t('close'))}</button>
    </div>${exitRows()}`, { tag: 'menu' });
}

setExit(() => ({ rename: app.pub && !app.display ? (n) => { app.me.name = n; closeModal(); app.host?.act({ a: 'rename', name: n }); } : null, host: isHost(), others: app.pub?.players.some((p) => p.id !== app.me.key && !p.bot), leave: () => { closeModal(); leaveRoom(false); }, end: isHost() && app.pub && app.pub.phase !== 'lobby' ? () => { closeModal(); app.host.act({ a: 'lobby' }); } : null }));

function hostMenu() {
  const p = app.pub;
  modal(`<h2>${ic('people')}${esc(t('players'))}</h2><div class="target-grid">${p.players.filter((x) => x.id !== app.me.key).map((x) => `<button data-kick="${esc(x.id)}">${avatarHtml(x)}<b>${esc(dispName(x))}</b><small>${esc(t('remove'))}</small></button>`).join('')}</div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`, { wide: true });
}

function openBoard() {
  const p = app.pub;
  if (!p) return;
  const list = [...p.players].filter((x) => !x.spectator || x.wins).sort((a, b) => b.wins - a.wins || (a.place || 99) - (b.place || 99));
  modal(`<h2>${ic('trophy')}${esc(t('board'))}</h2><div class="res-list">${list.map((x, i) => `<div class="rl-row ${x.out ? 'out' : ''}"><b>${i + 1}</b>${avatarHtml(x, x.out ? 'dead' : 'normal', 'mini')}<span class="nm">${esc(dispName(x))}</span><span class="pts">${ic('cards')}${x.cards}</span><span class="tot">${ic('trophy')}${x.wins}</span></div>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

function openLog() {
  const list = [...app.logs].reverse().filter((e) => logText(e));
  modal(`<h2>${ic('book')}${esc(t('logTitle'))}</h2><div class="log-list">${list.map((e) => `<div class="tk ${LOG_TONE[e.k] || ''}">${esc(logText(e))}</div>`).join('') || `<p class="sh-fine left">${esc(t('logEmpty'))}</p>`}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

function speak(pid, lv) {
  const a = document.querySelector(`.seat[data-pid="${pid}"] .ava`);
  if (!a) return;
  a.classList.toggle('talk', lv > 0.02);
  clearTimeout(a._talk);
  if (lv > 0.02) a._talk = setTimeout(() => a.classList.remove('talk'), 280);
}

function renderVoice() {
  if (!app.pub) return;
  const calls = V.inCallSet();
  $$('.seat').forEach((el) => {
    el.classList.toggle('incall', calls.has(el.dataset.pid));
    el.classList.toggle('vmuted', V.isBlocked(el.dataset.pid));
  });
}

function onFx(m) {
  const p = P(m.from);
  if (!p) return;
  const at = m.from === app.me.key && app.role === 'client' ? null : seatBox(m.from);
  if (m.k === 'react') { F.floatEmoji(m.e, dispName(p), at); J.move(at?.querySelector('.ava'), 'thud'); sfx.pop(); return; }
  if (m.k === 'chat') {
    sfx.chat();
    const b = document.createElement('div');
    b.className = 'bubble';
    b.innerHTML = `<b>${esc(dispName(p))}</b>`;
    b.appendChild(document.createTextNode(m.text));
    const r = rectOf(seatBox(m.from));
    b.style.left = Math.min(innerWidth - 230, Math.max(8, r.x - 40)) + 'px';
    b.style.top = Math.max(60, r.y - 90) + 'px';
    document.body.appendChild(b);
    setTimeout(() => { b.style.opacity = 0; }, 4500);
    setTimeout(() => b.remove(), 4900);
  }
}

let hurryBtn = null;
const HURRY_STAGES = ['act', 'place', 'bury', 'give', 'alter', 'salvage'];
function hurryTick(p) {
  const tm = $('#timer');
  if (!hurryBtn) hurryBtn = initHurry({ mount: tm.parentNode, before: tm, onHurry: () => { if (app.pub) app.host.act({ a: 'hurry', ctx: app.pub.turnId }); } });
  let key = null;
  let name = '';
  if (p && isHost() && p.phase === 'play' && !$('#table').hidden && !p.left && HURRY_STAGES.includes(p.stage)) {
    const who = P(p.who || p.turn);
    if (who && !who.bot && who.on !== false && who.id !== app.me.key) { key = `${p.turnId}`; name = dispName(who); }
  }
  hurryBtn.update(key, name);
}

function timerLoop() {
  const p = app.pub;
  const tm = $('#timer');
  hurryTick(p);
  if (!p || p.phase !== 'play' || $('#table').hidden) { if (!tm.hidden) tm.hidden = true; return; }
  const rem = Math.max(0, p.left - (performance.now() - app.recvAt));
  const frac = p.dur ? Math.min(1, rem / p.dur) : 0;
  const sec = Math.ceil(rem / 1000);
  const fill = document.getElementById('hissFill');
  if (fill && p.stage === 'react') fill.style.transform = `scaleX(${frac})`;
  const showT = !!(p.left > 0 && p.dur && ['act', 'give', 'alter', 'salvage', 'bury', 'defuse', 'place'].includes(p.stage));
  if (tm.hidden === showT) tm.hidden = !showT;
  if (showT) {
    tm.querySelector('i').style.transform = `scaleX(${frac})`;
    const s = String(sec);
    const b = tm.querySelector('b');
    if (b.textContent !== s) b.textContent = s;
    const urgent = sec <= 5 && (p.turn === app.me.key || p.who === app.me.key || p.bomb?.pid === app.me.key);
    tm.classList.toggle('warn', sec <= 5);
    if (urgent && sec !== app.lastSec && sec > 0) { app.lastSec = sec; sfx.tick(); J.move(tm, 'pop', { ms: 260 }); }
  }
  if (!$('#bombStage').hidden && p.dur && ['defuse', 'doom', 'place'].includes(p.stage)) $('#bsBar').style.transform = `scaleX(${frac})`;
}
setInterval(timerLoop, 100);

const PEEK = { vars: ['--card-w', '--rs'], cls: 'mow-peek' };
bindPeek($('#hand'), '.card', { opts: () => PEEK });
const topDiscard = () => { const c = $('#discardPile').querySelectorAll('.card'); const k = c[c.length - 1]?.dataset.k; if (!k) return null; const d = document.createElement('div'); d.innerHTML = cardHtml(k, { cls: 'big' }); return d.firstElementChild; };
const BIG_PEEK = { ...PEEK, natural: true, vars: [] };
bindPeek($('#discardPile'), '.card', { pick: topDiscard, opts: () => BIG_PEEK });
$('#discardPile').addEventListener('click', () => { const c = topDiscard(); if (c) openPeek(c, BIG_PEEK); });

function setAvatar(a) {
  app.me.avatar = a;
  meChanged();
}

function meChanged() {
  saveMe();
  renderHome();
  renderBuilder();
  J.move($('#build .me-fig') || $('#mePreview .me-fig'), 'thud');
}

const hold = (b) => { b.disabled = true; setTimeout(() => { b.disabled = false; }, 1500); };

const RAND = { zh: ['九命', '夜班', '半条命', '灰烬', '哑巴', '值班员', '黑炭', '尾七', '断电'], en: ['Ninth Life', 'Night Shift', 'Half-Life', 'Cinder', 'Soot', 'Warden', 'Static', 'Vesper'] };

document.addEventListener('click', async (e) => {
  kickMusic();
  if (!$('#bombStage').hidden && e.target.closest('#bombStage') && !e.target.closest('button, input')) { skipHero(); return; }
  if (e.target.closest('[data-close]')) { closeModal(); return; }
  const btab = e.target.closest('[data-btab]');
  if (btab) { app.buildTab = btab.dataset.btab; renderBuilder(); ui('tap'); return; }
  const cat = e.target.closest('[data-cat]');
  if (cat) { setAvatar(cat.dataset.cat); sfx.select(); return; }
  const col = e.target.closest('[data-col]');
  if (col) { app.me.color = col.dataset.col; meChanged(); sfx.select(); return; }
  const pre = e.target.closest('[data-preset]');
  if (pre) { if (isHost()) { const pr = PRESETS.find((x) => x.id === pre.dataset.preset); app.host.act({ a: 'settings', patch: pr.patch }); ui('stamp'); } return; }
  const chip = e.target.closest('[data-chip]');
  if (chip) {
    if (!isHost()) return;
    const k = chip.dataset.chip;
    const st = app.pub.settings;
    const patch = k === 'voice' ? { voice: st.voice === false } : k === 'timer' ? { house: { timer: !st.house.timer } } : { packs: { [k]: !st.packs[k] } };
    app.host.act({ a: 'settings', patch });
    ui('tap');
    return;
  }
  const set = e.target.closest('[data-set]');
  if (set) { changeSetting(set); return; }
  const mm = e.target.closest('[data-m]');
  if (mm && mm.dataset.m === 'lang') { toggleLang(); openMenu(); return; }
  const kick = e.target.closest('[data-kick]');
  if (kick && isHost()) {
    const x = P(kick.dataset.kick);
    closeModal();
    if (x && await ask(t('kickQ'), t('kickBody', { name: esc(dispName(x)) }), t('remove'), true)) app.host.act({ a: 'kick', pid: x.id });
    return;
  }
  const seatTap = e.target.closest('.seat');
  if (seatTap && seatTap.dataset.pid !== app.me.key && app.pub && app.pub.settings.voice !== false && !$('#table').hidden) {
    const x = P(seatTap.dataset.pid);
    if (x && !x.bot) {
      const m = V.isBlocked(x.id);
      if (await ask(t(m ? 'unmuteQ' : 'muteQ'), t(m ? 'unmuteBody' : 'muteBody', { name: esc(dispName(x)) }), t(m ? 'unmute' : 'mute'))) { V.toggleBlock(x.id); renderVoice(); }
      return;
    }
  }
  const react = e.target.closest('[data-react]');
  if (react) {
    send({ t: 'react', e: react.dataset.react });
    if (app.role === 'client') F.floatEmoji(react.dataset.react, app.me.name, react);
    pulse(react);
    return;
  }
  const pos = e.target.closest('[data-pos]');
  if (pos && $('#placeIn')) {
    const v = pos.dataset.pos === 'rand' ? Math.floor(Math.random() * (+$('#placeIn').max + 1)) : +pos.dataset.pos;
    $('#placeIn').value = v;
    $('#placeIn').dispatchEvent(new Event('input'));
    return;
  }
  const hc = e.target.closest('#hand .card');
  if (hc) {
    const id = Number(hc.dataset.card);
    const p = app.pub;
    if (p.stage === 'give' && p.who === app.me.key) { app.sel = [id]; sfx.select(); renderTable(); return; }
    if (hc.dataset.k === 'hiss' && p.stage === 'react' && p.pending && amIn() && !app.playAnim) { act('hiss', { ids: [id] }); return; }
    if (!myTurn() || hc.dataset.k === 'meltdown') { app.sel = app.sel.includes(id) ? [] : [id]; sfx.click(); J.move(hc, 'wobble', { ms: 300 }); renderSelInfo(); return; }
    if (app.sel.includes(id)) { app.sel = app.sel.filter((x) => x !== id); sfx.deselect(); }
    else { app.sel.push(id); sfx.select(); }
    renderTable();
    return;
  }
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'lang': toggleLang(); break;
    case 'builder': openBuilder(); sfx.pop(); break;
    case 'randcat': app.me.color = COLORS[Math.floor(Math.random() * COLORS.length)]; setAvatar(catAt(Math.floor(Math.random() * COATS * LOOKS))); sfx.safe(); break;
    case 'randname': { const list = RAND[getLang()]; $('#nameIn').value = list[Math.floor(Math.random() * list.length)] + Math.floor(Math.random() * 90 + 10); saveMe(); ui('tap'); break; }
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
    case 'credits': credits(); break;
    case 'rules': rules(); break;
    case 'invite': openInvite(); break;
    case 'custom': openCustom(); break;
    case 'togglecode': app.codeShown = !app.codeShown; if (app.pub) renderLobby(); break;
    case 'copy': copyInvite(); break;
    case 'share':
      if (navigator.share) navigator.share({ title: t('gameName'), text: t('inviteMsg', { code: app.code }), url: inviteUrl() }).catch(() => {});
      else copyInvite();
      break;
    case 'start': {
      const err = app.host.act({ a: 'start' });
      if (err) errToast(err);
      else ui('stamp');
      break;
    }
    case 'addbot': app.host.act({ a: 'bot' }); sfx.pop(); break;
    case 'again': closeModal(); app.host.act({ a: 'again' }); break;
    case 'tolobby': closeModal(); app.host.act({ a: 'lobby' }); break;
    case 'play': doPlay(); break;
    case 'draw': app.sel = []; hold(b); J.move($('#deck'), 'thud', { ms: 300 }); sfx.click(); act('draw'); break;
    case 'give': if (app.sel.length) { const id = app.sel[0]; app.sel = []; act('give', { ids: [id] }); } break;
    case 'hiss': hold(b); act('hiss'); break;
    case 'cool': hold(b); act('cool'); break;
    case 'hold': act('hold'); break;
    case 'place': hold(b); act('place', { pos: +$('#placeIn').value }); break;
    case 'menu': openMenu(); break;
    case 'board': openBoard(); break;
    case 'log': openLog(); break;
    case 'hostmenu': hostMenu(); break;
    case 'leave': askLeave(); break;
    default: break;
  }
});

$('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('[data-action="join"]').click(); });
$('#nameIn').addEventListener('change', saveMe);
window.addEventListener('beforeunload', (e) => {
  if (isHost() && app.pub && app.pub.players.some((p) => p.on && !p.bot && p.id !== app.me.key)) { e.preventDefault(); e.returnValue = ''; }
});
const relayout = () => { if (app.pub && app.pub.phase !== 'lobby') { $('#hand')._sig = null; renderTable(); } };
window.addEventListener('resize', relayout);
let arenaSize = '';
new ResizeObserver(() => {
  const a = $('#arena');
  const k = `${a.clientWidth}x${a.clientHeight}`;
  if (k === arenaSize || !a.clientWidth) return;
  arenaSize = k;
  requestAnimationFrame(relayout);
}).observe($('#arena'));
mountChat($('#sideChat'));
sideTitles();
window.addEventListener('orientationchange', () => setTimeout(relayout, 250));

onLang(() => {
  sideTitles();
  renderHome();
  if (!app.pub) return;
  if (app.pub.phase === 'lobby') renderLobby();
  else {
    $('#hand')._sig = null;
    $('#results')._h = null;
    $('#hissBar')._sig = null;
    $('#dockActions')._h = null;
    renderTicker();
    renderTable();
    syncBomb();
  }
  if (modalTag() === 'custom') refreshCustom();
});

initPwa({ toast });
V.initVoice({
  audioCtx: F.audioCtx,
  hold: F.holdAudio,
  duck,
  volume: F.getSfxVolume,
  sfx: { turn: () => sfx.turn(), click: () => sfx.click(), pop: () => sfx.pop() },
  players: () => app.pub?.players || [],
  me: () => app.me.key,
  enabled: () => !!app.pub && app.pub.settings.voice !== false,
  toast,
  onSpeaking: speak,
  onChange: renderVoice,
  onClip: (from) => toast(t('voiceClip', { name: nameOf(from) })),
});
initToy('meowltdown');
renderHome();
hit('visit');

const seat = store('s', 'mow-seat');
const urlCode = (params.get('room') || '').toUpperCase();
const saved = savedHost();
if (modes.boot()) app.role = 'client';
else if (saved && urlCode === saved.code && saved.me?.key === app.me.key) beginHost(saved);
else if (seat && urlCode && seat.code === urlCode && app.me.name) beginJoin(urlCode);
else if (params.has('bots') && params.has('autostart') && app.me.name) beginHost(null);

window.__mow = app;
initFeedback({ game: 'meowltdown' });
