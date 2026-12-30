import { getNick, setNick } from '../../shared/nick.js';
import { SPACES, GROUPS, FORTUNE, TREASURY, JAIL, PARKING, START, JAIL_FINE, PASS_START } from './board.js';
import {
  P, calcRent, buildError, sellError, mortgageError, unmortgageError, unmortgageCost, netWorth, MAX_PLAYERS, ownable,
  unownedCount, metricOf, terminalError, zoneError, buildCost, marketMult, bestTeleport, actCtx,
} from './rules.js';
import * as fx from './fx.js';
import * as J from '../../shared/juice.js';
import { ic } from '../../shared/icons.js';
import { initPwa, keepAwake } from './pwa.js';
import { setMood, setHeat, kickMusic } from './music.js';
import {
  PACKS, HOUSE_RULES, packOn, houseOn, activePacks, PARK_COST, FACTORY_COST, UNZONE_COST, TERMINAL_COST, SKIM_AMT, SWIPE_AMT,
} from './packs.js';
import { t, getLang, toggleLang, onLang, applyI18n } from '../../shared/i18n.js';
import { sheet as openSheetRaw, ui as paper } from '../../shared/paper.js';
import { logo } from '../../shared/logos.js';
import { homeModes, passButton } from '../../shared/modes.js';
import { initHurry } from '../../shared/hurry.js';
import { rich } from '../../shared/perf.js';
import { setExit, exitRows, askLeave } from '../../shared/leave.js';
import { fxSettings } from '../../shared/fxmenu.js';
import { isPhone as ffPhone, onFormFactor } from '../../shared/ff.js';
import { initLobby } from '../../shared/lobby.js';
import { qrSvg } from '../../shared/qr.js';
import { sendChat, onChat, chatPops } from '../../shared/chat.js';
import {
  spName, groupName, cardText, trLog, localPlayers, trErr, modeName, modeIcon, modeDesc, modeLine, packName, packDesc, houseName, houseDesc,
  marketText, marketShort, randomName, winLabel, whyText,
} from './strings.js';
import { AVATARS, avId, avSvg, newAvatar } from '../../shared/avatars.js';
import { leaveTo, covered } from '../../shared/manners.js';
import { la, ART, seal, cityMap } from './art.js';

const gsap = window.gsap;
const $ = (sel, root = document) => root.querySelector(sel);
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GFX = {
  '🎲': 'dice', '🏠': 'house', '📲': 'phone', '👥': 'people', '⏱️': 'clock', '⏱': 'clock', '⏰': 'clock', '⏳': 'hourglass', '🎙️': 'mic', '🤖': 'robot', '👑': 'crown', '🔁': 'rotate', '🔨': '#gavel',
  '🤝': 'swap', '🚨': 'warn', '🙊': '#hush', '🤫': '#hush', '🎩': '#hat', '🚌': '#bus', '🎰': '#gold', '🚔': '#cuffs', '🎨': 'crown', '🏺': '#gold', '🍀': 'eye', '🏦': '#vault', '🔒': '#bars', '🗝️': '#key', '💸': 'skull', '💵': 'coin', '🎮': 'play',
  '📈': 'up', '📉': 'warn', '🌧️': 'warn', '🐂': 'up', '🔌': 'bolt', '🏛️': '#Zurich', '🏆': 'trophy', '🌪️': 'fire', '⚡': 'bolt', '🎉': 'people', '⚙️': 'gear', '📜': 'book', '📰': 'book', '🧩': 'cards', '🃏': 'cards', '✈️': '#plane', '✈': '#plane',
  '🏁': 'flag', '🚪': 'door', '🌐': 'globe', '🔗': 'share', '💬': 'chat', '✅': 'check', '❌': 'x', '↩️': 'swap', '🗺️': 'globe', '✨': 'target', '✕': 'x', '👁': 'eye', '＋': 'plus', '－': 'minus', '⤢': 'expand', '🎯': 'target', '☰': 'menu', '⇄': 'swap', '☀️': 'sun',
  '🏙️': '@sky', '🏨': '@hotel', '🌳': '@park', '🏭': '@factory', '🛫': '@terminal', '🧹': 'x',
};
const GFX_RE = new RegExp(Object.keys(GFX).sort((a, b) => b.length - a.length).join('|'));
const RAW = '.ll-av, .te, .owner-emo, .tflag, .cicon, .speed-emo, .emotes, .bubble, .fl.chat, .bc-icon, .deed-ic, .fx-deed, .bc-who, .nm, .lc-chat-emo, .pl-stage > :not(.pl-preview), .pl-tabs, .pl-chatbox, input, svg';
const gfx = (k) => (k[0] === '@' ? `<i class="art mini">${ART[k.slice(1)]}</i>` : k[0] === '#' ? la(k.slice(1)) : ic(k));
function deco(root) {
  if (!root) return root;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hits = [];
  while (w.nextNode()) if (GFX_RE.test(w.currentNode.data) && !w.currentNode.parentElement.closest(RAW)) hits.push(w.currentNode);
  hits.forEach((n) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = esc(n.data).replace(new RegExp(GFX_RE.source, 'g'), (m) => gfx(GFX[m]));
    n.replaceWith(tpl.content);
  });
  return root;
}
function sheet(html, opts) {
  const sh = openSheetRaw(html, opts);
  deco(sh.el);
  return sh;
}
const isLow = () => document.body.classList.contains('q-low') || reduceMQ.matches;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function btn(label, cls, onClick, disabled = false, title = '') {
  const b = deco(el('button', 'lc-btn ' + (cls || ''), label));
  b.type = 'button';
  b.disabled = !!disabled;
  if (disabled) b.dataset.off = '1';
  if (title) b.title = title;
  b.addEventListener('click', () => {
    paper('tap');
    const group = b.closest('.actions, .deed-actions');
    const btns = group ? [...group.querySelectorAll('button')] : [];
    btns.forEach((x) => { x.disabled = true; });
    onClick();
    if (group) {
      setTimeout(() => {
        if (!group.isConnected) return;
        btns.forEach((x) => { if (x.isConnected && !x.dataset.off) x.disabled = false; });
      }, 4000);
    }
  });
  return b;
}

const load = (k) => { try { return localStorage.getItem('landlords-' + k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('landlords-' + k, v); } catch { /* storage unavailable */ } };

const EMOTES = ['👑', '💀', '🔥', '🥃', '🗡', '🎭', '🐍', '💎', '🕯', '🔔'];
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const DIE_ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };

let H = null;
let latest = null;
let latestRaw = null;
let busyAt = 0;
const queue = [];
let busy = false;
let speed = 1;
let inGame = false;
let gameOverShown = false;

const cells = [];
const tokens = {};
const shownPos = {};
const rows = {};
const cashShown = {};
let propShown = [];
let lastLogId = 0;
const seenTrades = new Set();
let spaceModal = null;
let chosenEmoji = null;

const me = () => (latest ? P(latest, H.me()) : null);
const pl = (id) => (latest ? P(latest, id) : null);
const avHtml = (p, cls = '') => `<span class="ll-av ${cls}" style="--c:${p ? p.color : '#5b6675'}">${avSvg(p ? p.emoji : '👁')}</span>`;
function putAv(b, emoji, color) {
  const id = avId(emoji);
  if (b.dataset.av !== id) { b.dataset.av = id; b.innerHTML = avSvg(id); }
  if (color) b.style.setProperty('--c', color);
}

export function initUI(handlers) {
  H = handlers;
  buildHome();
  buildBoard();
  buildScene();
  buildDice();
  setupCamera();
  setupSide();
  setupLobbyControls();
  setupPhone();
  setupGlobal();
  initPwa({ toast });

  const wake = () => { fx.unlockAudio(); kickMusic(); };
  document.addEventListener('pointerdown', wake, true);
  document.addEventListener('keydown', wake, true);
  setInterval(ambientTick, 9000);
  setInterval(frame, 250);
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select, button, a')) return;
    if (covered() || $('#side').classList.contains('open')) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      const b = $('#actions .primary:not(:disabled)') || $('#buyBox .primary:not(:disabled)');
      if (b) { e.preventDefault(); b.click(); }
    }
  });
  onChat((m) => {
    if (m.x) addChat(m.from, m.x);
    else if (m.e && inGame) showEmote(m.from, m.e);
  });
  onLang(relang);
  relang();
}

function relang() {
  applyI18n();
  ['#home', '#lobby', '.sh-tools', '.tabbar', '.me-bar', '.decks'].forEach((q) => document.querySelectorAll(q).forEach(deco));
  document.title = t('docTitle');
  const lbl = getLang() === 'zh' ? 'EN' : '中文';
  ['#homeLang', '#lobbyLang'].forEach((s) => { const b = $(s); if (b) b.textContent = lbl; });
  $('#heroLogo').setAttribute('aria-label', t('gameName'));
  $('#nameIn').placeholder = t('namePh');
  renderHow();
  renderResume();
  cells.forEach((c, i) => fillCell(c, i));
  if (latestRaw) latest = localPlayers(latestRaw);
  if (latest) {
    if (latest.phase === 'lobby') renderLobby(latest);
    else {
      $('#feed').innerHTML = '';
      lastLogId = 0;
      Object.values(rows).forEach((r) => { $('.chips', r).dataset.sig = ''; });
      if (latest.phase !== 'lobby') render(latest);
      $('#actions').dataset.key = '';
      $('#buyBox').dataset.key = '';
      if (aucUI) { aucUI = null; $('#auctionBox').innerHTML = ''; }
      renderActions(latest);
      renderCenter(latest);
      if (gameOverShown) renderResults(latest);
    }
  }
  if (customSheet) fillCustom();
  updateBadge();
}

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => { s.classList.toggle('active', s.id === id); s.hidden = s.id !== id; });
  if (id !== 'lobby') chatPops(id !== 'game');
  document.body.dataset.screen = id;
}

export function setHomeStatus(text, kind = '') {
  const s = $('#homeStatus');
  s.textContent = text;
  s.className = 'll-status ' + kind;
  document.querySelectorAll('#createBtn, #joinBtn').forEach((b) => { b.disabled = kind === 'busy'; });
}

export const toast = (msg, kind) => { deco(fx.toast(msg, kind)); };
export const escName = (n) => esc(n);
export const isBusy = () => busy || queue.length > 0;

/* ---------- global ---------- */

function setupGlobal() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (!a) return;
    const k = a.dataset.act;
    if (k === 'lang') { paper('tap'); toggleLang(); }
    else if (k === 'rules') openRules();
    else if (k === 'credits') openCredits();
    else if (k === 'menu') openMenu();
  });
}

/* ---------- home ---------- */

function buildHome() {
  $('#heroLogo').innerHTML = logo('landlords');
  chosenEmoji = load('emoji');
  if (!AVATARS.includes(chosenEmoji)) chosenEmoji = newAvatar();
  putAv($('#meAv'), chosenEmoji, '#3066bd');
  $('#meAv').onclick = openTokenPicker;
  const nameIn = $('#nameIn');
  nameIn.value = getNick() || load('name') || '';
  $('#randName').onclick = () => { paper('pop'); nameIn.value = randomName(); };
  const codeIn = $('#codeIn');
  const q = new URLSearchParams(location.search).get('room');
  if (q) {
    codeIn.value = q.toUpperCase().slice(0, 5);
    $('#joinBtn').classList.add('primary');
    $('#createBtn').classList.remove('primary');
  }
  codeIn.addEventListener('input', () => { codeIn.value = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  const go = (fn) => {
    fx.unlockAudio();
    let name = nameIn.value.trim();
    if (!name) { name = randomName(); nameIn.value = name; }
    save('name', name);
    setNick(name);
    save('emoji', chosenEmoji);
    fn(name, chosenEmoji);
  };
  $('#createBtn').onclick = () => { paper('stamp'); go((name, emoji) => H.onCreate({ name, emoji })); };
  homeModes({ onPass: () => { paper('stamp'); go((name, emoji) => H.onPass({ name, emoji })); }, onScreen: (code) => { fx.unlockAudio(); H.onJoin({ code, screen: true }); } });
  passButton($('#addBotBtn'), () => H.addSeat());
  $('#joinBtn').onclick = () => go((name, emoji) => {
    const code = codeIn.value.trim();
    if (code.length !== 5) { fx.nudge(codeIn); codeIn.focus(); paper('error'); return; }
    paper('stamp');
    H.onJoin({ code, name, emoji });
  });
  $('#homeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (document.activeElement) document.activeElement.blur();
    (codeIn.value.length === 5 ? $('#joinBtn') : $('#createBtn')).click();
  });
  $('#resumeBtn').onclick = () => {
    if (H.savedHost()) { fx.unlockAudio(); H.resumeHost(); return; }
    const r = lastRoom(); if (r) { H.useKey(r.key); codeIn.value = r.code; $('#joinBtn').click(); } };
  $('#forgetBtn').onclick = () => { save('last', ''); H.forget(); renderResume(); };
  if (!isLow()) {
    gsap.from('#heroLogo', { y: 46, opacity: 0, duration: 1.1, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.from('.sh-home-card', { y: 30, opacity: 0, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.from('.how-step', { y: 40, opacity: 0, duration: 0.4, delay: 0.15, stagger: 0.07, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
}

function openTokenPicker() {
  paper('rustle');
  const sh = sheet(`<h2>${esc(t('pickToken'))}</h2><div class="token-grid">${AVATARS.map((e) => `<button type="button" class="ll-av ${e === chosenEmoji ? 'sel' : ''}" data-emo="${e}">${avSvg(e)}</button>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`);
  sh.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-emo]');
    if (!b) return;
    chosenEmoji = b.dataset.emo;
    save('emoji', chosenEmoji);
    putAv($('#meAv'), chosenEmoji);
    sh.el.querySelectorAll('[data-emo]').forEach((x) => x.classList.toggle('sel', x === b));
    paper('pop');
    if (!isLow()) gsap.fromTo(b, { scale: 1.25 }, { scale: 1, duration: 0.38, ease: 'power3.out' });
  });
}

function lastRoom() {
  try {
    const r = JSON.parse(load('last') || 'null');
    if (r && r.code && Date.now() - r.at < 3 * 3600e3) return r;
  } catch { /* bad json */ }
  return null;
}
export function rememberRoom(code, key) { save('last', JSON.stringify({ code, key, at: Date.now() })); }

export function rejoinNow() { $('#joinBtn').click(); }

function renderResume() {
  const mine = H.savedHost();
  const r = mine || lastRoom();
  const box = $('#resumeBox');
  box.hidden = !r || (!mine && new URLSearchParams(location.search).has('room'));
  if (r) $('#resumeTxt').textContent = t('resumeTxt', { code: r.code });
}

function renderHow() {
  const steps = [[la('key'), 'how1t', 'how1'], [ic('dice'), 'how2t', 'how2'], [`<i class="art">${ART.house}${ART.sky}${ART.hotel}</i>`, 'how3t', 'how3'], [la('gavel'), 'how4t', 'how4']];
  $('#howCard').innerHTML = `<h2>${esc(t('howTitle'))}</h2><div class="how-steps">${steps.map(([art, tt, tx]) => `<div class="how-step"><span class="how-ic">${art}</span><div><b>${esc(t(tt))}</b><p>${esc(t(tx))}</p></div></div>`).join('')}</div>`;
}

function openCredits() {
  paper('rustle');
  sheet(`<h2>${esc(t('credits'))}</h2><p>${esc(t('creditsTxt'))}</p><p class="sh-fine">${esc(t('privacyTxt'))}</p><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

/* ---------- lobby ---------- */

const PRESETS = [
  { id: 'quick', icon: '⚡', patch: { mode: 'rounds', rounds: 5, startCash: 1500, turnSeconds: 30, packs: { turbo: true } } },
  { id: 'classic', icon: '👑', patch: { mode: 'classic', startCash: 1500, turnSeconds: 0, packs: {} } },
  { id: 'party', icon: '🎉', patch: { mode: 'time', minutes: 30, startCash: 2000, turnSeconds: 0, packs: { turbo: true, market: true, zoning: true } } },
  { id: 'chaos', icon: '🌪️', patch: { mode: 'time', minutes: 20, startCash: 1500, turnSeconds: 0, packs: Object.fromEntries(PACKS.map((p) => [p.id, true])), house: { doubleStart: true, starterDeeds: true } } },
];
const normPacks = (o) => PACKS.map((p) => (o && o[p.id] ? 1 : 0)).join('');

function presetOf(st) {
  const hit = PRESETS.find((pr) => {
    const x = pr.patch;
    if (x.mode !== st.mode || x.startCash !== st.startCash || x.turnSeconds !== st.turnSeconds) return false;
    if (x.mode === 'time' && x.minutes !== st.minutes) return false;
    if (x.mode === 'rounds' && x.rounds !== st.rounds) return false;
    return normPacks(x.packs) === normPacks(st.packs);
  });
  return hit ? hit.id : 'custom';
}

function applyPreset(id) {
  const pr = PRESETS.find((x) => x.id === id);
  if (!pr || !H.isHost()) return;
  const patch = { ...pr.patch, packs: Object.fromEntries(PACKS.map((p) => [p.id, !!pr.patch.packs[p.id]])) };
  if (pr.patch.house) patch.house = Object.fromEntries(HOUSE_RULES.map((h) => [h.id, !!pr.patch.house[h.id]]));
  H.setSettings(patch);
}

let codeShown = true;
function setupLobbyControls() {
  $('#topCode').onclick = () => { codeShown = !codeShown; paper('tap'); if (latest) renderLobby(latest); };
  $('#inviteBtn').onclick = openInvite;
  $('#addBotBtn').onclick = () => { paper('pop'); H.addBot(); };
  $('#startBtn').onclick = () => { paper('stamp'); H.start(); };
  $('#presets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-preset]');
    if (!b || !H.isHost()) return;
    paper('pop');
    if (b.dataset.preset === 'custom') openCustom();
    else applyPreset(b.dataset.preset);
  });
  $('#packChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pack]');
    if (!b || !H.isHost() || !latest) return;
    paper('tap');
    const cur = { ...(latest.settings.packs || {}) };
    cur[b.dataset.pack] = !cur[b.dataset.pack];
    H.setSettings({ packs: cur });
  });
  $('#lobbyPlayers').addEventListener('click', (e) => {
    const x = e.target.closest('[data-kick]');
    if (x && H.isHost()) { paper('peel'); H.kick(x.dataset.kick); }
  });
}

function openInvite() {
  paper('rustle');
  const url = inviteUrl();
  const msg = `${t('inviteMsg')} ${url}`;
  const sh = sheet(`<h2 class="inv-h">🔗 ${esc(t('invite'))}</h2><p class="sh-fine">${esc(t('inviteSub'))}</p><div class="inv-code">${esc(H.roomCode())}</div><div id="invQr" class="inv-qr"></div>
    <div class="sh-actions"><a class="lc-btn ll-wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-copy>${esc(t('copyLink'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-share>${esc(t('share'))}</button>` : ''}</div>
    <div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`);
  try { sh.el.querySelector('#invQr').innerHTML = qrSvg(url, { light: '#f6f3ea' }); } catch { /* qr failed */ }
  sh.el.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast(t('copied'), 'good'); } catch { toast(url); }
    paper('success');
  };
  const sb = sh.el.querySelector('[data-share]');
  if (sb) sb.onclick = () => navigator.share({ title: t('gameName'), text: t('inviteMsg'), url }).catch(() => {});
}

let customSheet = null;
function openCustom() {
  paper('rustle');
  customSheet = sheet(`<h2>⚙️ ${esc(t('customTitle'))}</h2><div class="sh-set" id="customSets"></div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { onClose: () => { customSheet = null; } });
  fillCustom();
  customSheet.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-set]');
    if (!b || !H.isHost() || !latest) return;
    const st = latest.settings;
    const k = b.dataset.set;
    paper('tap');
    const step = (list, cur) => list[Math.max(0, Math.min(list.length - 1, Math.max(0, list.indexOf(cur)) + Number(b.dataset.d)))];
    if (k === 'mode') H.setSettings({ mode: b.dataset.v });
    else if (k === 'minutes') H.setSettings({ minutes: step(MINUTES, st.minutes) });
    else if (k === 'rounds') H.setSettings({ rounds: step(ROUNDS, st.rounds) });
    else if (k === 'startCash') H.setSettings({ startCash: step(CASHES, st.startCash) });
    else if (k === 'turnSeconds') H.setSettings({ turnSeconds: step(TIMERS, st.turnSeconds) });
    else if (k === 'pack') H.setSettings({ packs: { ...(st.packs || {}), [b.dataset.v]: !(st.packs || {})[b.dataset.v] } });
    else if (k === 'house') H.setSettings({ house: { ...(st.house || {}), [b.dataset.v]: !(st.house || {})[b.dataset.v] } });
  });
}
const MINUTES = [5, 10, 15, 20, 30, 45, 60];
const ROUNDS = [5, 10, 15, 20, 30];
const CASHES = [1000, 1500, 2000, 3000];
const TIMERS = [0, 20, 30, 45, 60, 90];

function fillCustom() {
  if (!customSheet || !latest) return;
  const st = latest.settings;
  const host = H.isHost();
  const ro = host ? '' : ' sh-ro';
  const row = (label, sub, ctl) => `<div class="sh-setrow${ro}"><span>${esc(label)}<small>${esc(sub)}</small></span>${ctl}</div>`;
  const stepper = (k, val) => `<div class="sh-step"><button data-set="${k}" data-d="-1">−</button><b>${esc(val)}</b><button data-set="${k}" data-d="1">+</button></div>`;
  const tog = (k, v, on) => `<button class="sh-tog ${on ? 'on' : ''}" data-set="${k}" data-v="${v}" aria-pressed="${!!on}"></button>`;
  let h = `<div class="${ro}"><div class="sh-setrow"><span>${esc(t('setMode'))}<small>${esc(modeDesc(st.mode))}</small></span></div><div class="sh-seg">${['classic', 'time', 'property', 'rounds'].map((m) => `<button data-set="mode" data-v="${m}" class="${st.mode === m ? 'on' : ''}">${modeIcon(m)} ${esc(modeName(m))}</button>`).join('')}</div></div>`;
  if (st.mode === 'time') h += row(t('setMinutes'), t('setMinutesSub'), stepper('minutes', t('minN', { n: st.minutes })));
  if (st.mode === 'rounds') h += row(t('setRounds'), t('setRoundsSub'), stepper('rounds', t('roundsN', { n: st.rounds })));
  h += row(t('setCash'), t('setCashSub'), stepper('startCash', money(st.startCash)));
  h += row(t('setTimer'), t('setTimerSub'), stepper('turnSeconds', st.turnSeconds ? t('secN', { n: st.turnSeconds }) : t('timerOff')));
  h += `<div class="ll-sub">${esc(t('packsTitle'))}</div>`;
  PACKS.forEach((p) => { h += row(`${p.icon} ${packName(p.id)}`, packDesc(p.id), tog('pack', p.id, (st.packs || {})[p.id])); });
  if ((st.packs || {}).house) {
    h += `<div class="ll-sub">🏠 ${esc(t('houseTitle'))}</div>`;
    HOUSE_RULES.forEach((r) => { h += row(houseName(r.id), houseDesc(r.id), tog('house', r.id, (st.house || {})[r.id])); });
  }
  $('#customSets', customSheet.el).innerHTML = h;
  deco(customSheet.el);
}

let lobbyShownOnce = false;
let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'landlords',
      name: () => t('gameName'),
      tagline: () => t('blurb'),
      code: () => H.roomCode() || '',
      link: () => inviteUrl(),
      shown: () => codeShown,
      toggleShown: () => { codeShown = !codeShown; if (latest) renderLobby(latest); },
      count: () => (latest ? latest.players.length : 0),
      min: () => 2,
      host: () => H.isHost(),
      me: () => H.me(),
      players: () => (latest ? latest.players : []),
      invite: () => openInvite(),
      preview: () => lobbyPreview(),
    });
  }
  return lobbyRef;
}

function lobbyPreview() {
  if (!latest) return '';
  const st = latest.settings;
  const cur = presetOf(st);
  const pr = PRESETS.find((x) => x.id === cur);
  const packs = st.packs || {};
  const on = PACKS.filter((p) => packs[p.id]);
  const facts = [modeLine(st), `💵 ${money(st.startCash)}`, `⏳ ${st.turnSeconds ? t('secN', { n: st.turnSeconds }) : t('timerOff')}`];
  const how = $('#howCard .how-steps');
  return `<div class="ll-pv">
    <div class="ll-pv-mode"><span class="ic">${pr ? pr.icon : '⚙️'}</span><div><small>${esc(t('thisGame'))}</small><b>${esc(pr ? t('pre_' + pr.id) : t('pre_custom'))}</b><p>${esc(pr ? t('pre_' + pr.id + 'D') : modeDesc(st.mode))}</p></div></div>
    <div class="ll-pv-facts">${facts.map((x) => `<span>${esc(x)}</span>`).join('')}${on.map((p) => `<span class="pk">${p.icon} ${esc(packName(p.id))}</span>`).join('')}</div>
  </div>${how ? `<h3>${esc(t('howTitle'))}</h3><div class="how-steps">${how.innerHTML}</div>` : ''}`;
}

function inviteUrl() {
  return `${location.origin}${location.pathname}?room=${H.roomCode()}`;
}

function renderLobby(s) {
  if (inGame || gameOverShown) resetGame();
  showScreen('lobby');
  chatPops(true);
  document.body.classList.remove('sh-my-turn');
  if (!lobbyShownOnce) {
    lobbyShownOnce = true;
    if (!isLow()) gsap.from('#lobby .lc-card', { y: 24, opacity: 0, stagger: 0.08, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
  const host = H.isHost();
  $('#topCode').innerHTML = `<span class="${codeShown ? '' : 'blur'}">${esc(H.roomCode() || '')}</span> 👁`;
  const n = s.players.length;
  const want = Math.min(MAX_PLAYERS, Math.max(6, n + 2));
  const seats = s.players.map((p) => `<div class="sh-seat ${p.id === H.me() ? 'me' : ''} ${!p.connected && !p.bot ? 'off' : ''}" data-pid="${esc(p.id)}">${avHtml(p)}<span class="nm">${esc(p.name)}</span><span class="tg">${p.id === H.hostPid() ? '👑' : ''}${p.bot ? '🤖' : ''}${p.id === H.me() ? esc(t('you')) : ''}</span>${host && p.bot ? `<button class="x" data-kick="${p.id}" aria-label="${esc(t('remove'))}">✕</button>` : ''}</div>`).join('')
    + Array.from({ length: Math.max(0, want - n) }, () => `<div class="sh-seat empty"><span class="ll-av ghost">＋</span><span class="nm">${esc(t('emptySeat'))}</span><span class="tg"></span></div>`).join('');
  const box = $('#lobbyPlayers');
  if (box.dataset.sig !== seats) {
    box.dataset.sig = seats;
    box.innerHTML = seats;
  }
  $('#lobbyCount').textContent = `${n}/${MAX_PLAYERS}`;
  $('#addBotBtn').hidden = !host;
  $('#addBotBtn').disabled = n >= MAX_PLAYERS;
  const st = s.settings;
  const cur = presetOf(st);
  $('#presets').innerHTML = PRESETS.map((pr) => `<button type="button" class="sh-pre ${cur === pr.id ? 'on' : ''} ${host ? '' : 'ro'}" data-preset="${pr.id}"><span class="ic">${pr.icon}</span><b>${esc(t('pre_' + pr.id))}</b><small>${esc(t('pre_' + pr.id + 'D'))}</small></button>`).join('')
    + `<button type="button" class="sh-pre custom ${cur === 'custom' ? 'on' : ''}" data-preset="custom"><span class="ic">⚙️</span><b>${esc(t('pre_custom'))}</b><small>${esc(cur === 'custom' ? t('pre_customOn') : t('pre_customD'))}</small></button>`;
  const packs = st.packs || {};
  $('#packChips').innerHTML = PACKS.map((p) => `<button type="button" class="lc-chip ${packs[p.id] ? 'on' : ''} ${host ? '' : 'sh-ro'}" data-pack="${p.id}" title="${esc(packDesc(p.id))}">${p.icon} ${esc(packName(p.id))}</button>`).join('');
  const houseOnList = packs.house ? HOUSE_RULES.filter((r) => (st.house || {})[r.id]).map((r) => houseName(r.id)) : [];
  $('#setSummary').innerHTML = [modeLine(st), `💵 ${t('setCash')} ${money(st.startCash)}`, `⏳ ${st.turnSeconds ? t('secN', { n: st.turnSeconds }) : t('timerOff')}`, ...(houseOnList.length ? [`🏠 ${houseOnList.join(' · ')}`] : [])].map((x) => `<span>${esc(x)}</span>`).join('');
  const sb = $('#startBtn');
  sb.hidden = !host;
  sb.disabled = n < 2;
  ['#topCode', '#lobbyPlayers', '#presets', '#packChips', '#setSummary'].forEach((q) => deco($(q)));
  $('#startWhy').textContent = !host ? t('waitHost') : n < 2 ? t('needMore', { n: 2 - n }) : t('readyGo', { n });
  fillCustom();
  lobbyUi().update();
  deco($('.pl-preview'));
}

/* ---------- board ---------- */

function coord(i) {
  const side = Math.floor(i / 16);
  const pos = i % 16;
  if (side === 0) return [17, 17 - pos];
  if (side === 1) return [17 - pos, 1];
  if (side === 2) return [1, 1 + pos];
  return [1 + pos, 17];
}

const towers = [];

function buildScene() {
  const sky = el('div', 'skyline');
  GROUPS.forEach((g, gi) => {
    const tw = el('div', 'tower');
    tw.style.setProperty('--g', g.color);
    tw.style.height = `${44 + ((gi * 37) % 5) * 8}px`;
    const flag = el('div', 'tflag');
    flag.hidden = true;
    tw.append(el('i', 'twin'), flag);
    sky.append(tw);
    towers[gi] = { t: tw, flag, key: '' };
  });
  $('.skyline-wrap').append(sky);
  $('#logo').innerHTML = `<div class="cl-name"></div><div class="cl-pot">${la('gold')}<small data-t="jackpot"></small><b id="potCenter">$0</b></div>`;
  $('.scene').innerHTML = cityMap();
}

function renderSkyline(s) {
  $('#logo .cl-name').textContent = t('gameName');
  GROUPS.forEach((g, gi) => {
    const tw = towers[gi];
    if (!tw) return;
    const ids = SPACES.filter((sp) => sp.type === 'city' && sp.group === gi).map((sp) => sp.i);
    const owners = new Set(ids.map((i) => s.props[i] && s.props[i].o));
    const owner = owners.size === 1 ? [...owners][0] : null;
    const dev = ids.reduce((a, i) => a + ((s.props[i] && s.props[i].h) || 0), 0) / ids.length;
    const owned = ids.filter((i) => s.props[i] && s.props[i].o).length / ids.length;
    const p = owner ? pl(owner) : null;
    const key = `${owner}|${dev}|${owned}`;
    if (tw.key === key) return;
    const first = !tw.key;
    tw.key = key;
    const base = 44 + ((gi * 37) % 5) * 8;
    const h = base + owned * 26 + dev * 18;
    if (first || isLow()) gsap.set(tw.t, { height: h });
    else gsap.to(tw.t, { height: h, duration: 0.38, ease: 'power3.out' });
    tw.t.classList.toggle('lit', owned > 0);
    tw.flag.hidden = !p;
    if (p) {
      putAv(tw.flag, p.emoji, p.color);
    }
  });
}

const spaceArt = (sp) => ({ fortune: ic('eye'), treasury: la('vault'), start: ic('flag'), jail: la('bars'), gotojail: la('cuffs'), parking: la('gold'), airport: la('plane'), utility: la(sp.name === 'Solar Grid' ? 'solar' : 'water'), tax: la(sp.name === 'Income Tax' ? 'bill' : 'gem') }[sp.type] || la(sp.name));

function fillCell(cell, i) {
  const sp = SPACES[i];
  const txt = $('.txt', cell);
  const corner = i % 16 === 0;
  txt.innerHTML = '';
  if (sp.type === 'city') {
    const name = spName(i);
    const long = getLang() === 'zh' ? name.length > 4 : name.split(' ').some((w) => w.length > 8);
    const pic = el('div', 'cicon');
    pic.innerHTML = la(sp.name);
    txt.append(pic, el('div', 'name' + (long ? ' long' : ''), name), el('div', 'price', money(sp.price)));
  } else if (corner) {
    const face = el('div', 'corner-icon');
    face.innerHTML = spaceArt(sp);
    txt.append(face, el('div', 'name', spName(i)));
    const sub = el('div', 'sub', sp.type === 'parking' ? money(Math.max(0, potShown)) : t('corner_' + sp.type, { m: money(PASS_START) }));
    if (sp.type === 'parking') sub.id = 'potLabel';
    txt.append(sub);
  } else {
    const price = sp.price ? money(sp.price) : sp.amount ? t('payX', { m: money(sp.amount) }) : '';
    const box = el('div', 'icon');
    box.innerHTML = spaceArt(sp);
    txt.append(box, el('div', 'name', spName(i)), el('div', 'price', price));
  }
  const ms = $('.mstamp', cell);
  if (ms) ms.textContent = t('mortgagedStamp');
}

function buildBoard() {
  const board = $('#board');
  SPACES.forEach((sp, i) => {
    const [r, c] = coord(i);
    const side = Math.floor(i / 16);
    const corner = i % 16 === 0;
    const cell = el('div', `cell s${side} t-${sp.type}${corner ? ' corner' : ''}`);
    cell.style.gridArea = `${r} / ${c}`;
    const inner = el('div', 'inner');
    if (sp.type === 'city') {
      const band = el('div', 'band');
      band.style.setProperty('--g', GROUPS[sp.group].color);
      band.append(el('div', 'houses'));
      inner.append(band);
    }
    inner.append(el('div', 'txt'));
    if (ownable(i)) {
      const owner = el('div', 'owner');
      owner.append(el('span', 'owner-emo'));
      inner.append(owner, el('div', 'mstamp'));
    }
    cell.append(inner);
    fillCell(cell, i);
    cell.addEventListener('click', () => {
      if (cam.dragged) return;
      if (warpPick(i)) return;
      openSpace(i);
    });
    board.append(cell);
    cells[i] = cell;
  });
}

const SPEED_FACE_SLOT = { 1: 1, 2: 2, 3: 3, bus: 4, tycoon: 5 };

function fillDie(d, turbo = false) {
  for (let f = 1; f <= 6; f++) {
    d.append(el('div', `core f${f}`));
    const face = el('div', `face f${f}`);
    if (turbo && f > 3) {
      const sp = el('span', 'speed-emo');
      sp.innerHTML = la(f === 4 ? 'bus' : 'hat');
      face.append(sp);
    }
    else for (let k = 0; k < 9; k++) face.append(el('span', PIPS[f].includes(k) ? 'pip' : 'pip off'));
    d.append(face);
  }
  gsap.set(d, { rotationX: 0, rotationY: 0 });
  return d;
}

function buildDice() {
  fillDie($('#die1'));
  fillDie($('#die2'));
  fillDie($('#die3'), true);
}

function cellCenter(i) {
  const c = cells[i];
  return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2];
}

/* ---------- camera ---------- */

const cam = { s: 1, x: 0, y: 0, fit: 1, follow: true, dragged: false };

const zoomOk = typeof CSS !== 'undefined' && CSS.supports('zoom', '2');
function applyCam() {
  const st = $('#stage');
  if (zoomOk) {
    const z = String(cam.s);
    if (st.style.zoom !== z) st.style.zoom = z;
    st.style.transform = `translate(${cam.x / cam.s}px, ${cam.y / cam.s}px)`;
  } else {
    st.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.s})`;
  }
  const vp = $('#viewport');
  const fitted = isPhone() && cam.s <= cam.fit * 1.02;
  if (vp.classList.contains('fitted') !== fitted) vp.classList.toggle('fitted', fitted);
  if (fitted) {
    vp.style.setProperty('--ctop', `${Math.round(cam.y + 92 * cam.s)}px`);
    vp.style.setProperty('--cleft', `${Math.round(cam.x + 92 * cam.s)}px`);
    vp.style.setProperty('--csize', `${Math.round(816 * cam.s)}px`);
  }
  if (!isPhone() && cam.fit && cam.s <= cam.fit * 1.02) {
    vp.style.setProperty('--ctop', `${Math.round(cam.y + 92 * cam.s)}px`);
    vp.style.setProperty('--cbot', `${Math.round((boxes ? boxes.v.height : vp.clientHeight) - cam.y - 908 * cam.s)}px`);
    vp.classList.add('whole');
  } else if (vp.classList.contains('whole')) {
    vp.classList.remove('whole');
  }
}

let hud = null;
function hudSpace() {
  if (!isPhone()) return { top: 0, bottom: 14, left: 0, right: 56 };
  if (hud) return hud;
  const v = $('#viewport').getBoundingClientRect();
  if (isLand()) {
    const left = Math.round($('.tabbar').getBoundingClientRect().right - v.left) + 8;
    const size = Math.min(v.height - 8, v.width - left - 270);
    hud = { top: 4, bottom: 4, left, right: v.width - left - size };
  } else {
    hud = { top: 2, bottom: Math.round(v.bottom - $('#dock').getBoundingClientRect().top) + 4, left: 0, right: 0 };
  }
  return hud;
}

const maxZoom = () => Math.max(cam.fit * 4, 1.2);

function closeZoom() {
  if (isLand()) return Math.max(cam.fit * 2.2, 0.85);
  if (isPhone()) return cam.fit * 2.4;
  return cam.fit;
}

let boxes = null;
function measureCam() {
  if (boxes) return boxes;
  applyCam();
  const v = $('#viewport').getBoundingClientRect();
  const b = $('#board').getBoundingClientRect();
  const m = { v, l: (b.left - v.left - cam.x) / cam.s, t: (b.top - v.top - cam.y) / cam.s, w: b.width / cam.s, h: b.height / cam.s };
  if (v.width && b.width) boxes = m;
  return m;
}

function clampCam() {
  const m = measureCam();
  const { v } = m;
  const b = { left: v.left + cam.x + m.l * cam.s, top: v.top + cam.y + m.t * cam.s, width: m.w * cam.s, height: m.h * cam.s };
  b.right = b.left + b.width;
  b.bottom = b.top + b.height;
  if (cam.s <= cam.fit * 1.02) {
    const hs = hudSpace();
    cam.x += v.left + hs.left + (v.width - hs.left - hs.right) / 2 - (b.left + b.width / 2);
    cam.y += v.top + hs.top + (v.height - hs.top - hs.bottom) / 2 - (b.top + b.height / 2);
    return;
  }
  if (isPhone()) {
    const hs = hudSpace();
    const L = v.left + hs.left;
    const R = v.right - hs.right;
    const T = v.top + hs.top;
    const B = v.bottom - hs.bottom;
    const px = (R - L) * 0.2;
    const py = (B - T) * 0.2;
    if (b.left > L + px) cam.x -= b.left - L - px;
    else if (b.right < R - px) cam.x += R - px - b.right;
    if (b.top > T + py) cam.y -= b.top - T - py;
    else if (b.bottom < B - py) cam.y += B - py - b.bottom;
    return;
  }
  const mx = v.width * 0.2;
  const my = v.height * 0.16;
  if (b.width < v.width - 2 * mx) cam.x += v.left + v.width / 2 - (b.left + b.width / 2);
  else if (b.left > v.left + mx) cam.x -= b.left - (v.left + mx);
  else if (b.right < v.right - mx) cam.x += v.right - mx - b.right;
  if (b.height < v.height - 2 * my) cam.y += v.top + v.height / 2 - (b.top + b.height / 2);
  else if (b.top > v.top + my) cam.y -= b.top - (v.top + my);
  else if (b.bottom < v.bottom - my) cam.y += v.bottom - my - b.bottom;
}

function fitCam(keepZoom = false, whole = false) {
  boxes = null;
  hud = null;
  if (isPhone() && zoomOk && !$('#stage').style.zoom) {
    const hs = hudSpace();
    cam.fit = Math.min(winW - hs.left - hs.right, winH - hs.top - hs.bottom) / 1040;
    $('#stage').style.zoom = String(closeZoom());
    cam.fit = 1;
  }
  const r = $('#viewport').getBoundingClientRect();
  if (!r.width) return;
  const ratio = cam.fit ? cam.s / cam.fit : 1;
  const hs = hudSpace();
  if (isPhone()) {
    const g = $('#game').style;
    g.setProperty('--lb', `${Math.round(r.right - hs.right + 10)}px`);
    g.setProperty('--ob', `${Math.round(innerHeight - r.bottom + hs.bottom)}px`);
    g.setProperty('--ot', `${Math.round(r.top + 2)}px`);
  }
  const availH = r.height - hs.top - hs.bottom;
  const availW = r.width - hs.left - hs.right;
  cam.fit = Math.min(availW, availH) / (isPhone() ? 1040 : 1062);
  cam.s = cam.fit;
  cam.x = hs.left + (availW - 1000 * cam.s) / 2;
  cam.y = hs.top + (availH - 1000 * cam.s) / 2;
  cam.s = whole ? cam.fit : keepZoom ? cam.fit * Math.max(1, ratio) : cam.fit;
  clampCam();
  applyCam();
}

function zoomAt(px, py, factor) {
  const ns = Math.max(cam.fit, Math.min(maxZoom(), cam.s * factor));
  const k = ns / cam.s;
  cam.x = px - (px - cam.x) * k;
  cam.y = py - (py - cam.y) * k;
  cam.s = ns;
  clampCam();
  applyCam();
}

let probe = null;
function screenOf(bx, by) {
  if (!probe) {
    probe = el('div', 'probe');
    $('#board').append(probe);
  }
  probe.style.transform = `translate(${bx}px, ${by}px)`;
  const r = probe.getBoundingClientRect();
  return { x: r.left, y: r.top };
}

function panTo(bx, by, dur = 0.45) {
  if (!cam.follow || cam.s <= cam.fit * 1.05) return;
  const r = $('#viewport').getBoundingClientRect();
  const pt = screenOf(bx, by);
  const hs = hudSpace();
  const target = { x: cam.x + (r.left + hs.left + (r.width - hs.left - hs.right) / 2 - pt.x), y: cam.y + (r.top + hs.top + (r.height - hs.top - hs.bottom) / 2 - pt.y) };
  if (isLow()) { cam.x = target.x; cam.y = target.y; clampCam(); applyCam(); return; }
  gsap.to(cam, {
    x: target.x, y: target.y, duration: Math.min(dur, 0.38), ease: 'power2.out', overwrite: true,
    onUpdate() { clampCam(); applyCam(); },
  });
}

function setupCamera() {
  const vp = $('#viewport');
  const pts = new Map();
  let start = null;
  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = vp.getBoundingClientRect();
    gsap.killTweensOf(cam);
    zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
  }, { passive: false });
  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, input, .g-dock, .sh-now, .market-bar, .cam-ctrls')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cam.dragged = false;
    start = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, s: cam.s, d: 0 };
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      start.d = Math.hypot(a.x - b.x, a.y - b.y);
      start.mx = (a.x + b.x) / 2;
      start.my = (a.y + b.y) / 2;
    }
  });
  window.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = vp.getBoundingClientRect();
    if (pts.size >= 2 && start.d) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const target = Math.max(cam.fit, Math.min(maxZoom(), start.s * (d / start.d)));
      zoomAt(start.mx - r.left, start.my - r.top, target / cam.s);
      cam.dragged = true;
      return;
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) cam.dragged = true;
    if (cam.dragged) {
      gsap.killTweensOf(cam);
      cam.x = start.cx + dx;
      cam.y = start.cy + dy;
      clampCam();
      applyCam();
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (!pts.size) {
      start = null;
      setTimeout(() => { cam.dragged = false; }, 0);
    } else {
      const [a] = [...pts.values()];
      start = { x: a.x, y: a.y, cx: cam.x, cy: cam.y, s: cam.s, d: 0 };
    }
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  const zc = (f) => () => {
    const r = vp.getBoundingClientRect();
    gsap.killTweensOf(cam);
    paper('tap');
    zoomAt(r.width / 2, r.height / 2, f);
  };
  $('#zoomIn').onclick = zc(1.3);
  $('#zoomOut').onclick = zc(1 / 1.3);
  $('#zoomFit').onclick = () => {
    gsap.killTweensOf(cam);
    paper('tap');
    if (!isPhone() || cam.s > cam.fit * 1.05) { fitCam(false, true); return; }
    cam.s = closeZoom();
    const on = cam.follow;
    cam.follow = true;
    followActive(0);
    cam.follow = on;
    clampCam();
    applyCam();
  };
  $('#followBtn').onclick = (e) => {
    cam.follow = !cam.follow;
    e.currentTarget.classList.toggle('on', cam.follow);
    toast(cam.follow ? t('camFollow') : t('camStay'));
  };
  window.addEventListener('resize', () => { if (inGame) { fitCam(true); layoutTokens(0); followActive(0); } });
  if (typeof ResizeObserver !== 'undefined') {
    let lastH = 0;
    let lastW = 0;
    new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (!inGame || !width || (Math.abs(width - lastW) < 2 && Math.abs(height - lastH) < 2)) return;
      lastW = width;
      lastH = height;
      fitCam(true);
      followActive(0);
    }).observe(vp);
  }
}

/* ---------- tokens ---------- */

function ensureToken(p) {
  let tk = tokens[p.id];
  if (!tk) {
    tk = el('div', 'token');
    tk.append(el('span', 'te'), el('span', 'bars'));
    $('#tokens').append(tk);
    tokens[p.id] = tk;
    shownPos[p.id] = p.pos;
    const [x, y] = cellCenter(p.pos);
    gsap.set(tk, { x, y });
    if (!isLow()) gsap.from(tk, { scale: 0, duration: 0.38, ease: 'power3.out', delay: Math.random() * 0.3 });
  }
  putAv($('.te', tk), p.emoji);
  tk.style.setProperty('--c', p.color);
  return tk;
}

function layoutTokens(dur = 0.3, skip = null) {
  if (!latest) return;
  const groups = {};
  latest.players.forEach((p) => {
    if (!tokens[p.id] || p.bankrupt) return;
    const pos = shownPos[p.id];
    (groups[pos] = groups[pos] || []).push(p.id);
  });
  for (const pos of Object.keys(groups)) {
    const ids = groups[pos];
    const c = cells[pos];
    const [cx, cy] = cellCenter(pos);
    const n = ids.length;
    const cols = Math.ceil(Math.sqrt(n));
    const rws = Math.ceil(n / cols);
    const sx = cols > 1 ? Math.min(20, (c.offsetWidth - 26) / (cols - 1)) : 0;
    const sy = rws > 1 ? Math.min(20, (c.offsetHeight - 26) / (rws - 1)) : 0;
    ids.forEach((id, k) => {
      if (id === skip) return;
      const x = cx + ((k % cols) - (cols - 1) / 2) * sx;
      const y = cy + (Math.floor(k / cols) - (rws - 1) / 2) * sy;
      if (!dur || isLow()) gsap.set(tokens[id], { x, y });
      else gsap.to(tokens[id], { x, y, duration: dur, ease: 'power2.out', overwrite: 'auto' });
    });
  }
}

function syncTokens(s) {
  s.players.forEach((p) => {
    if (p.bankrupt) {
      if (tokens[p.id]) { tokens[p.id].remove(); delete tokens[p.id]; }
      return;
    }
    const tk = ensureToken(p);
    shownPos[p.id] = p.pos;
    tk.classList.toggle('jailed', p.inJail);
    tk.classList.toggle('active', s.phase === 'playing' && s.players[s.turn].id === p.id);
    tk.classList.toggle('mine', p.id === H.me());
  });
  layoutTokens(0.3);
}

/* ---------- update queue ---------- */

export function pushUpdate(s0, ev) {
  const s = localPlayers(s0);
  if (s.phase === 'playing' && (gameOverShown || (inGame && latest && s.turnId < latest.turnId))) resetGame();
  latestRaw = s0;
  latest = s;
  if (s.phase === 'lobby') { renderLobby(s); return; }
  queue.push({ s: s0, ev });
  if (!busy) run();
}

async function run() {
  busy = true;
  busyAt = Date.now();
  renderActions(latest);
  while (queue.length) {
    const { s: raw, ev } = queue.shift();
    const s = localPlayers(raw);
    speed = queue.length > 4 ? 4 : queue.length > 1 ? 2 : 1;
    if (!inGame) enterGame(s);
    for (const e of ev) {
      if (document.hidden) break;
      try { await Promise.race([animate(e, s), fx.wait(6000)]); } catch (err) { console.error(err); }
    }
    try { render(s); } catch (err) { console.error(err); }
  }
  busy = false;
  if (latest && latest.phase !== 'lobby') { renderActions(latest); renderNow(latest); renderPicking(latest); }
}

function enterGame(s) {
  inGame = true;
  keepAwake(true);
  showScreen('game');
  document.body.classList.add('ingame');
  fitCam();
  requestAnimationFrame(() => followActive(0));
  s.players.forEach((p) => { if (!p.bankrupt) ensureToken(p); });
  layoutTokens(0);
  if (!isLow()) gsap.from('.cell', { y: 26, opacity: 0, duration: 0.5, stagger: { each: 0.009, from: 'start' }, ease: 'power3.out', clearProps: 'transform,opacity' });
}

function resetGame() {
  inGame = false;
  gameOverShown = false;
  queue.length = 0;
  Object.keys(tokens).forEach((id) => { tokens[id].remove(); delete tokens[id]; });
  Object.keys(rows).forEach((id) => { rows[id].remove(); delete rows[id]; });
  Object.keys(cashShown).forEach((id) => delete cashShown[id]);
  propShown = [];
  lastLogId = 0;
  potShown = -1;
  lastUnowned = null;
  calledTurn = -1;
  cheatTurn = -1;
  Object.values(tradeModals).forEach((sh) => sh.close());
  seenTrades.clear();
  document.querySelectorAll('.back-res').forEach((x) => x.remove());
  $('#feed').innerHTML = '';
  $('#players').dataset.order = '';
  $('#actions').dataset.key = '';
  $('#buyBox').dataset.key = '';
  $('#buyBox').innerHTML = '';
  $('#auctionBox').innerHTML = '';
  aucUI = null;
  towers.forEach((tw) => { tw.key = ''; });
  cells.forEach((c) => {
    c.classList.remove('owned', 'mortgaged', 'boom', 'crash', 'factory');
    const h = $('.houses', c);
    if (h) h.innerHTML = '';
    c.querySelectorAll('.zbadge, .tbadge').forEach((b) => b.remove());
  });
  document.body.classList.remove('ingame', 'sh-my-turn');
  keepAwake(false);
}

function render(s) {
  renderCells(s);
  syncTokens(s);
  renderPlayers(s);
  renderMe(s);
  renderCenter(s);
  renderFeed(s);
  renderTrades(s);
  if (spaceModal) fillSpace(spaceModal.body, spaceModal.i, s);
  if (s.phase === 'over') showGameOver(s);
}

const sleep = (ms) => fx.wait(ms / speed);

/* ---------- turn cues ---------- */

function callout(title, opts = {}) {
  if (speed >= 4) return;
  J.slam(title, { ms: Math.round(1250 / Math.min(speed, 2)), ...opts });
}
const towersRow = () => `<div class="ll-row">${ART.hotel}${ART.sky}${ART.hotel}</div>`;
function cine(html, ms, cls = '') {
  if (isLow()) return null;
  const d = el('div', `cin ${cls}`);
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = html;
  document.body.append(d);
  setTimeout(() => d.classList.add('out'), ms);
  setTimeout(() => d.remove(), ms + 320);
  return d;
}
const edge = (color, ms = 900) => cine(`<i class="edge" style="--e:${color}"></i>`, ms);
const strip = (x) => x.replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').trim();

let calledTurn = -1;
function callTurn(p) {
  const v = $('#viewport').getBoundingClientRect();
  edge('rgba(207, 161, 87, .5)');
  J.word({ x: v.left + v.width / 2, y: v.top + v.height * (isPhone() ? 0.42 : 0.6) }, t('yourTurn'), { color: '#f6e3b0', size: isPhone() ? 42 : 66, ms: 950, rise: 20 });
  const tk = tokens[p.id];
  if (tk) {
    J.wave(tk, { color: '#e6bd74', size: 120, width: 14 });
    J.wave(tk, { color: p.color, size: 80, width: 10, delay: 110 });
  }
}

function renderTurnCues(s) {
  const strip = $('#turnStrip');
  const p = me();
  if (s.phase !== 'playing') {
    strip.hidden = true;
    document.body.classList.remove('sh-my-turn');
    return;
  }
  const c = s.players[s.turn];
  const mine = !!p && c.id === p.id;
  document.body.classList.toggle('sh-my-turn', mine);
  let next = null;
  for (let k = 1; k < s.players.length; k++) {
    const q = s.players[(s.turn + k) % s.players.length];
    if (!q.bankrupt) { next = q; break; }
  }
  const nextMe = next && p && next.id === p.id && !mine;
  strip.hidden = false;
  strip.className = 'sh-turn-strip' + (mine ? ' mine' : nextMe ? ' soon' : '');
  const html = mine
    ? `<b>${esc(t('yourTurn'))}</b>`
    : `<span class="tw">${avHtml(c, 'sm')} <b>${esc(t('turnOf', { name: c.name }))}</b></span>${next && next.id !== c.id ? `<span class="tn">${nextMe ? `${ic('bolt')} ${esc(t('nextYou'))}` : esc(t('nextIs', { name: next.name }))}</span>` : ''}`;
  if (strip.dataset.h !== html) { strip.dataset.h = html; strip.innerHTML = html; }
}

function renderNow(s) {
  const box = $('#nowLine');
  if (!s || s.phase !== 'playing') { box.hidden = true; return; }
  const c = s.players[s.turn];
  const p = me();
  const mine = !!p && c.id === p.id;
  box.hidden = (s.stage === 'buy' && s.pending != null) || (s.stage === 'auction' && !!s.auction);
  let txt = '';
  let idle = !mine;
  if (s.stage === 'auction' && s.auction) {
    txt = t('nowAuction', { sp: spName(s.auction.sp) });
    idle = !p || p.bankrupt;
  } else if (mine) {
    if (s.stage === 'roll') txt = p.inJail ? t('nowJail') : t('nowRoll');
    else if (s.stage === 'buy' && s.pending != null) txt = t(houseOn(s, 'noAuction') ? 'nowBuyOnly' : 'nowBuy', { sp: spName(s.pending), m: money(SPACES[s.pending].price) });
    else if (s.stage === 'end') txt = t('nowEnd');
    else if (s.stage === 'bus') txt = t('nowBus');
    else if (s.stage === 'teleport') txt = t('nowWarp');
    else txt = t('nowMoving');
  } else if (!p) txt = t('nowSpectate', { name: c.name });
  else if (p.bankrupt) txt = t('nowOut');
  else txt = t('verb_' + (s.stage || 'roll'), { name: c.name });
  box.classList.toggle('idle', idle);
  if (box.dataset.tx !== txt) {
    box.dataset.tx = txt;
    box.textContent = txt;
    deco(box);
    if (!idle && !isLow()) gsap.fromTo(box, { y: -8, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.22, ease: 'power3.out' });
  }
}

/* ---------- phone layout ---------- */

const isPhone = () => ffPhone();
let winW = innerWidth;
let winH = innerHeight;
addEventListener('resize', () => { winW = innerWidth; winH = innerHeight; boxes = null; hud = null; }, { capture: true, passive: true });
const isLand = () => ffPhone() && winW > winH && winH <= 600;
let layoutKey = '';
let sheetTab = null;
let unread = 0;

function applyLayout() {
  const phone = isPhone();
  layoutKey = `${phone}|${isLand()}`;
  document.body.classList.toggle('phone', phone);
  document.body.classList.toggle('land', isLand());
  const dice = $('#diceArea');
  if (phone) $('#dockDice').append(dice);
  else $('#logo').after(dice);
  if (phone && !isLand()) $('#viewport').append($('#dockDice'));
  else $('#actions').before($('#dockDice'));
  const talk = ['.side-chat', '#emotes', '#feed', '#chatForm'].map((q) => $(q));
  (phone ? $('#side') : $('#sideR')).append(...talk);
  if (!phone) closeSheet();
  if (inGame) {
    fitCam();
    layoutTokens(0);
    followActive(0);
  }
}

function followActive(dur = 0.5) {
  if (!latest || latest.phase !== 'playing') return;
  const c = latest.players[latest.turn];
  const tk = c && tokens[c.id];
  if (tk) panTo(gsap.getProperty(tk, 'x'), gsap.getProperty(tk, 'y'), dur);
}

function openSheet(tab) {
  const side = $('#side');
  if (side.classList.contains('open') && sheetTab === tab) { closeSheet(); return; }
  sheetTab = tab;
  side.dataset.tab = tab;
  $('.sheet-title', side).textContent = t(tab === 'chat' ? 'chatLog' : 'landlords');
  side.classList.add('open');
  $('#sheetBackdrop').classList.add('show');
  document.querySelectorAll('.tabbar .tab').forEach((b) => b.classList.toggle('on', b.id === tab + 'Tab'));
  if (tab === 'chat') {
    unread = 0;
    updateBadge();
    const feed = $('#feed');
    feed.scrollTop = feed.scrollHeight;
  }
  paper('rustle');
}

function closeSheet() {
  const side = $('#side');
  if (!side.classList.contains('open')) return;
  side.classList.remove('open');
  $('#sheetBackdrop').classList.remove('show');
  document.querySelectorAll('.tabbar .tab').forEach((b) => b.classList.remove('on'));
  if (document.activeElement && document.activeElement.id === 'chatIn') document.activeElement.blur();
  sheetTab = null;
}

function updateBadge() {
  const b = $('#chatBadge');
  b.hidden = unread === 0;
  b.textContent = unread > 9 ? '9+' : String(unread);
}

function setupPhone() {
  $('#playersTab').onclick = () => openSheet('players');
  $('#chatTab').onclick = () => openSheet('chat');
  $('#tradeTab').append(Object.assign(el('i', 'badge'), { id: 'tradeBadge', hidden: true }));
  $('#tradeTab').onclick = () => { closeSheet(); if (!openOffer()) openTrade(); };
  $('#scoreBtn').onclick = () => { if (isPhone()) openSheet('players'); else openScore(); };
  $('#sheetClose').onclick = closeSheet;
  $('#sheetClose').setAttribute('aria-label', t('close'));
  $('#sheetBackdrop').onclick = closeSheet;
  $('#chatIn').addEventListener('focus', () => {
    if (isPhone()) setTimeout(() => { $('#feed').scrollTop = $('#feed').scrollHeight; }, 300);
  });
  onFormFactor(applyLayout);
  addEventListener('resize', () => { if (`${isPhone()}|${isLand()}` !== layoutKey) applyLayout(); }, { passive: true });
  applyLayout();
}

function openScore() {
  if (!latest) return;
  paper('rustle');
  const s = latest;
  const list = [...s.players].sort((a, b) => (a.bankrupt - b.bankrupt) || netWorth(s, b) - netWorth(s, a));
  sheet(`<h2>🏆 ${esc(t('scoreboard'))}</h2><div class="score-list">${list.map((p, k) => `<div class="score-row ${p.id === H.me() ? 'me' : ''} ${p.bankrupt ? 'out' : ''}"><span class="rk">${k + 1}</span>${avHtml(p, 'sm')}<span class="nm">${esc(p.name)}</span><span class="v">${p.bankrupt ? esc(t('bankruptTag')) : `${money(p.cash)} <small>· ${esc(t('worthShort'))} ${money(netWorth(s, p))}</small>`}</span></div>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

/* ---------- animations ---------- */

async function animate(e, s) {
  switch (e.k) {
    case 'start':
      fx.sfx.fanfare();
      callout(t('gameOn'), { sub: `${strip(modeLine(s.settings))} · ${t('nLandlords', { n: s.players.length })}`, art: towersRow(), color: '#c8362f' });
      await sleep(500);
      break;
    case 'turn': return animTurn(e);
    case 'hurry': {
      const p = pl(e.pid);
      if (!p) break;
      toast(e.pid === H.me() ? t('hurry_you') : t('hurry_sent', { name: p.name }));
      J.move(rows[e.pid], 'hit');
      if (e.pid === H.me()) {
        J.shake(0.4);
        if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
      }
      break;
    }
    case 'round':
      if (e.r > 1) {
        fx.sfx.whoosh();
        J.word(fx.center($('#center')), t('roundN', { n: e.r }), { color: '#7fa8d8', size: isPhone() ? 34 : 48, ms: 900 });
      }
      break;
    case 'dice': return animDice(e);
    case 'move': return animMove(e);
    case 'land': {
      const c = cells[e.sp];
      const g = SPACES[e.sp].group;
      c.classList.remove('flash');
      void c.offsetWidth;
      c.classList.add('flash');
      J.wave(c, { color: g != null ? GROUPS[g].color : '#f0e2c0', size: 90, width: 14, life: 26 });
      J.smoke(c, { n: 7, size: 24, speed: 3 });
      break;
    }
    case 'pay': return animPay(e);
    case 'buy':
    case 'sold': return animSold(e);
    case 'card': return animCard(e);
    case 'jail': return animJail(e);
    case 'free': {
      const tk = tokens[e.pid];
      if (tk) {
        tk.classList.remove('jailed');
        J.burst(tk, { n: 18, colors: ['#8f99a6', '#c9d0d8', '#5d6672'], kinds: ['shard'], speed: 10 });
        J.wave(tk, { color: '#e6bd74', size: 110 });
        J.word(tk, t('freeWord'), { color: '#6fcf9e', size: 32 });
        J.move(tk, 'spin');
        fx.sfx.magic();
      }
      await sleep(260);
      break;
    }
    case 'build':
    case 'sell':
      if (e.k === 'build') await dropBuilding(e);
      else {
        const c = cells[e.sp];
        setHouses(e.sp, e.h);
        fx.sfx.rubble();
        J.smoke(c, { n: 8, size: 26 });
        J.burst(c, { n: 9, kinds: ['shard'], colors: ['#8a97a8', '#cfd6df', '#c8362f'], speed: 7 });
        await sleep(110);
      }
      if (propShown[e.sp]) propShown[e.sp].h = e.h;
      break;
    case 'mortgage': {
      const c = cells[e.sp];
      c.classList.toggle('mortgaged', e.m);
      if (propShown[e.sp]) propShown[e.sp].m = e.m;
      if (e.m) {
        J.move($('.mstamp', c), 'thud');
        J.smoke(c, { n: 5, size: 20, color: '#5b6675' });
        paper('stamp');
      } else {
        J.glow(c);
        J.sparks(c, { n: 12 });
        fx.sfx.settle();
      }
      await sleep(180);
      break;
    }
    case 'liquidate': {
      const tk = tokens[e.pid];
      if (tk) J.word(tk, t('soldAssets', { m: money(e.amt) }), { color: '#e0a24a', size: 22 });
      break;
    }
    case 'monopoly': {
      const p = pl(e.pid);
      const g = GROUPS[e.g];
      fx.sfx.set();
      SPACES.filter((x) => x.group === e.g && x.type === 'city').forEach(({ i }, k) => {
        J.move(cells[i], 'pop', { ms: 460, delay: k * 90 });
        setTimeout(() => {
          J.burst(cells[i], { n: 14, colors: [g.color, '#e6bd74', '#f0e2c0'], kinds: ['ember'], speed: 9 });
          J.glow(cells[i], { color: g.color });
        }, k * 90);
      });
      if (towers[e.g]) J.glow(towers[e.g].t, { color: g.color });
      callout(t('monoTitle', { name: p ? p.name : '?', g: groupName(e.g) }), { sub: t('monoSub'), art: towersRow(), color: g.color });
      await sleep(700);
      break;
    }
    case 'bankrupt': return animBankrupt(e);
    case 'tradeOffer': {
      const a = anchor(e.from);
      const b = anchor(e.to);
      if (a && b) J.fly(`<div class="fx-letter">${ic('swap')}</div>`, a, b, { dur: 420, onLand: () => { J.wave(b, { size: 60 }); if (e.to === H.me()) fx.sfx.turn(); } });
      fx.sfx.chat();
      break;
    }
    case 'trade': return animTrade(e);
    case 'tradeNo':
      if (rows[e.to] && !e.cancelled) J.move($('.ll-av', rows[e.to]), 'hit');
      if (e.from === H.me() && !e.cancelled) {
        fx.sfx.wrong();
        toast(t('tradeDeclined', { name: pl(e.to)?.name || '?' }) + (e.why ? ` (${trErr(e.why)})` : ''), 'bad');
      }
      break;
    case 'bid': {
      const box = $('#auctionBox .auc-bid');
      const from = anchor(e.pid);
      const land = () => {
        fx.sfx.bid();
        J.sparks(box, { n: 10, color: '#e6bd74' });
        J.move(box, 'pop', { ms: 260 });
      };
      if (box && from) J.fly('<div class="fx-chip"></div>', from, box, { dur: 300, spin: 360, onLand: land });
      else land();
      break;
    }
    case 'auction':
      fx.sfx.gavel();
      J.move(cells[e.sp], 'pop');
      break;
    case 'clock': {
      const label = e.left >= 60000 ? t('minsLeft', { n: e.left / 60000 }) : t('secsLeft', { n: e.left / 1000 });
      fx.sfx.turn();
      callout(label, { sub: t('clockSub'), art: ic('clock'), color: '#e0564b' });
      await sleep(300);
      break;
    }
    case 'market': return animMarket(e);
    case 'caught': {
      const tk = tokens[e.pid];
      fx.sfx.siren();
      fx.sfx.jail();
      J.flash('#c8362f', 0.4);
      J.shake(0.6);
      if (tk) {
        J.zap(anchor(e.by), tk, { color: '#c8362f' });
        J.burst(tk, { n: 24, colors: ['#c8362f', '#7fa8d8', '#f0e2c0'], kinds: ['ember'] });
      }
      callout(strip(t('caughtTitle')), { sub: t(e.kind === 'skim' ? 'caughtSkim' : 'caughtSwipe', { a: pl(e.by)?.name || '?', b: pl(e.pid)?.name || '?' }), art: avHtml(pl(e.pid)), color: '#e0564b' });
      await sleep(700);
      break;
    }
    case 'falseAccuse':
      fx.sfx.wrong();
      callout(strip(t('wrongTitle')), { sub: t('wrongSub', { a: pl(e.pid)?.name || '?', b: pl(e.target)?.name || '?' }), art: avHtml(pl(e.pid)), color: '#d08a3e', rays: false });
      await sleep(500);
      break;
    case 'tycoon': {
      const tk = tokens[e.pid];
      if (tk) {
        J.word(tk, strip(t('tycoonMove')), { color: '#a08cd0', size: 32 });
        J.sparks(tk, { n: 20, color: '#b7a6dc' });
        J.move(tk, 'spin');
      }
      fx.sfx.magic();
      await sleep(320);
      break;
    }
    case 'zone':
      if (e.z) await dropToy(e.sp, e.z === 'park' ? 'park' : 'factory', () => setZone(e.sp, e.z, true));
      else {
        setZone(e.sp, e.z);
        fx.sfx.rubble();
        J.smoke(cells[e.sp], { n: 12, color: '#4a5361' });
      }
      if (propShown[e.sp]) propShown[e.sp].z = e.z;
      break;
    case 'terminal':
      if (e.on) await dropToy(e.sp, 'terminal', () => setTerminal(e.sp, true, true));
      else { setTerminal(e.sp, false); fx.sfx.rubble(); J.smoke(cells[e.sp], { n: 8 }); }
      if (propShown[e.sp]) propShown[e.sp].t = e.on;
      break;
    case 'win': {
      const p = pl(e.pid);
      fx.sfx.fanfare();
      J.win(tokens[e.pid] || null, p ? p.color : '#e6bd74');
      callout(t('end_' + (s.endReason || 'last')), { sub: `${p?.name || ''} ${t('winsWord')}`, art: p ? avHtml(p) : ic('trophy'), color: '#e6b45c' });
      await sleep(1000);
      break;
    }
    default:
      break;
  }
  return undefined;
}

function dropToy(i, kind, onLand, big = false) {
  const c = fx.center(cells[i]);
  if (isLow() || !c || speed >= 4) { onLand(); return sleep(80); }
  const w = big ? 118 : 76;
  const land = () => {
    onLand();
    J.smoke(c, { n: big ? 18 : 10, size: big ? 44 : 28, speed: big ? 5 : 3.4, color: '#6a7484' });
    J.wave(c, { color: '#f0e2c0', size: big ? 190 : 110, width: big ? 22 : 14, squash: 0.6 });
    J.burst(c, { n: big ? 22 : 9, kinds: ['shard'], colors: ['#e6bd74', '#f0e2c0', '#8a97a8'], speed: big ? 11 : 7 });
    J.move(cells[i], 'thud', { ms: 340 });
    J.shake(big ? 0.6 : 0.22);
  };
  J.fly(`<div class="fx-bld" style="--w:${w}px;--h:${w * 1.15}px">${ART[kind]}</div>`, { x: c.x, y: Math.max(-60, c.y - 330) }, c, { dur: 300 / Math.min(speed, 2), arc: 0, from: 1.5, scale: 0.45, onLand: land });
  return sleep(340);
}

async function dropBuilding(e) {
  const big = e.h >= 5;
  await dropToy(e.sp, e.h === 6 ? 'sky' : e.h === 5 ? 'hotel' : 'house', () => {
    setHouses(e.sp, e.h);
    J.move($('.houses', cells[e.sp])?.lastChild, 'thud', { ms: 360 });
    if (big) fx.sfx.tower(); else fx.sfx.build();
    if (big) J.word(cells[e.sp], t(e.h === 6 ? 'skyscraper' : 'hotel') + '!', { color: e.h === 6 ? '#7fa8d8' : '#e0564b', size: 38 });
  }, big);
}

async function animTrade(e) {
  const a = pl(e.from);
  const b = pl(e.to);
  const ca = anchor(e.from);
  const cb = anchor(e.to);
  const mid = fx.center($('#center')) || {};
  if (ca && cb) {
    const deed = (side, p) => (side && side.props && side.props.length ? deedMini(side.props[0]) : `<div class="fx-tok">${avHtml(p)}</div>`);
    const tr = e.t || {};
    fx.sfx.whoosh();
    J.fly(deed(tr.give, a), ca, cb, { dur: 520, scale: 0.4, trail: '#e6bd74', onLand: () => J.burst(cb, { n: 12 }) });
    J.fly(deed(tr.get, b), cb, ca, { dur: 520, scale: 0.4, trail: '#7fa8d8', onLand: () => J.burst(ca, { n: 12 }) });
    if (tr.give?.cash) fx.coins(ca, cb, 5);
    if (tr.get?.cash) fx.coins(cb, ca, 5);
  }
  await sleep(420);
  fx.sfx.sold();
  J.wave(mid, { size: 180 });
  J.word(mid, strip(t('dealTitle')), { color: '#6fcf9e', size: isPhone() ? 44 : 62 });
  await sleep(260);
}

async function animMarket(e) {
  const good = ['boom', 'bull', 'tourism', 'stimulus'].includes(e.kind);
  if (good) fx.sfx.set(); else fx.sfx.fail();
  const tone = good ? '#6fcf9e' : '#e0564b';
  let k = 0;
  SPACES.forEach((sp) => {
    const on = e.group != null ? sp.type === 'city' && sp.group === e.group : e.kind === 'tourism' ? sp.type === 'airport' : e.kind === 'blackout' ? sp.type === 'utility' : ownable(sp.i);
    if (!on) return;
    J.move(cells[sp.i], good ? 'pop' : 'hit', { delay: k * 14 });
    if (e.group != null || k % 6 === 0) J.burst(cells[sp.i], { n: 7, colors: [tone, '#f0e2c0'], kinds: good ? ['star'] : ['shard'], delay: k * 14, speed: 6 });
    k++;
  });
  if (e.kind === 'blackout') J.flash('#02040a', 0.6, 500);
  if (!good) J.shake(0.4);
  callout(t('breaking'), { sub: strip(marketText(e.kind, e.group)), art: ic(good ? 'up' : e.kind === 'blackout' ? 'bolt' : 'warn'), color: tone, ms: 1300 });
  await sleep(900);
}

async function animTurn(e) {
  const p = pl(e.pid);
  if (!p) return;
  Object.entries(tokens).forEach(([id, tk]) => tk.classList.toggle('active', id === e.pid));
  const tk = tokens[e.pid];
  if (tk) {
    panTo(gsap.getProperty(tk, 'x'), gsap.getProperty(tk, 'y'), 0.38);
    J.move($('.te', tk), 'pop');
  }
  const r = rows[e.pid];
  if (r && !isPhone()) {
    r.scrollIntoView({ block: 'nearest' });
    J.move($('.ll-av', r), 'pop');
  }
  if (e.pid === H.me() && latest && latest.turnId !== calledTurn) {
    calledTurn = latest.turnId;
    fx.sfx.turn();
    if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
    callTurn(p);
  }
  await sleep(120);
}

async function animDice(e) {
  const [a, b] = e.d;
  const area = $('#diceArea');
  const set = [[$('#die1'), a], [$('#die2'), b]];
  if (e.sp != null) set.push([$('#die3'), SPEED_FACE_SLOT[e.sp]]);
  const settle = () => set.forEach(([d, v]) => { const [rx, ry] = DIE_ROT[v]; gsap.set(d, { rotationX: rx, rotationY: ry }); });
  const triple = typeof e.sp === 'number' && a === b && b === e.sp;
  const label = e.sp === 'bus' ? t('busFace') : e.sp === 'tycoon' ? `${a + b} + 🎩` : typeof e.sp === 'number' ? String(a + b + e.sp) : String(a + b);
  if (isLow() || speed >= 4) {
    settle();
    fx.sfx.dice();
    J.word(area, strip(label) || String(a + b), { size: 40 });
    await sleep(140);
    return;
  }
  const v = $('#viewport').getBoundingClientRect();
  const hs = hudSpace();
  const to = { x: v.left + hs.left + (v.width - hs.left - hs.right) / 2, y: v.top + (v.height - hs.bottom) * (isLand() ? 0.56 : 0.5) };
  const from = (isPhone() ? null : anchorRow(e.pid)) || anchor(e.pid) || to;
  const stage = el('div', 'dice-throw');
  $('#fxLayer').append(stage);
  area.style.opacity = 0;
  const size = parseFloat(getComputedStyle(stage).getPropertyValue('--d')) || Math.max(74, Math.min(118, Math.min(innerWidth, innerHeight) * 0.13));
  const gap = size * 1.45;
  const dur = 0.6 / Math.min(speed, 2);
  fx.sfx.shake();
  const tl = gsap.timeline();
  set.forEach(([, val], k) => {
    const [rx, ry] = DIE_ROT[val];
    const sh = el('div', 'fly-sh');
    const box = el('div', 'fly-die die-wrap');
    const tiltBox = el('div', 'die-tilt');
    const d = fillDie(el('div', `die${k === 2 ? ' speed' : ''}`), k === 2);
    tiltBox.append(d);
    box.append(tiltBox);
    stage.append(sh, box);
    const x = to.x + (k - (set.length - 1) / 2) * gap;
    const y = to.y + (k % 2 ? size * 0.16 : -size * 0.08);
    const at = k * 0.05;
    tl.fromTo([box, sh], { x: from.x }, { x, duration: dur, ease: 'power1.out' }, at)
      .fromTo(sh, { y: from.y, scale: 0.4, opacity: 0.2 }, { y, scale: 1, opacity: 1, duration: dur * 0.62, ease: 'power1.in' }, at)
      .fromTo(box, { y: from.y, scale: 0.45 }, { y: Math.min(from.y, y) - size * 1.5, scale: 1.45, duration: dur * 0.34, ease: 'power2.out' }, at)
      .to(box, { y, scale: 1, duration: dur * 0.28, ease: 'power2.in' }, at + dur * 0.34)
      .to(box, { y: y - size * 0.42, duration: dur * 0.19, ease: 'power1.out', yoyo: true, repeat: 1 }, at + dur * 0.62)
      .fromTo(d, { rotationX: rx - 540 - k * 90, rotationY: ry + 450 + k * 180 }, { rotationX: rx, rotationY: ry, duration: dur * 0.98, ease: 'power1.out' }, at)
      .call(() => {
        J.smoke({ x, y: y + size * 0.5 }, { n: 6, size: 24, speed: 4 });
        J.wave({ x, y: y + size * 0.45 }, { size: size * 1.15, width: 12, squash: 0.45, life: 24 });
        if (!k) { fx.sfx.dice(); J.shake(0.28); }
      }, null, at + dur * 0.62);
  });
  await tl.then();
  settle();
  const sum = el('div', `dice-sum${a === b ? ' dbl' : ''}`, a === b ? strip(triple ? t('triples') : t('doubles')) : label);
  deco(sum);
  stage.append(sum);
  gsap.set(sum, { x: to.x + (isLand() ? gap * (set.length / 2 + 0.35) : 0), y: to.y + (isLand() ? 0 : size * 1.25), xPercent: -50, yPercent: -50 });
  gsap.fromTo(sum, { scale: 0.2 }, { scale: 1, duration: 0.22, ease: 'power3.out' });
  if (triple) {
    fx.sfx.jackpot();
    J.burst(to, { n: 40, kinds: ['coin', 'shard'], speed: 15 });
    callout(t('triples'), { sub: t('triplesSub'), art: ic('bolt'), color: '#e6b45c' });
  } else if (a === b) {
    fx.sfx.settle();
    J.burst(to, { n: 26, kinds: ['ember'], speed: 11 });
    set.forEach((_, k) => J.move(stage.querySelectorAll('.fly-die')[k], 'hit'));
  } else paper('pop');
  gsap.to(stage, { opacity: 0, duration: 0.18, delay: 0.5 / speed, onComplete: () => { stage.remove(); area.style.opacity = ''; } });
  await sleep(triple ? 700 : 300);
}

const anchorRow = (id) => {
  const c = rows[id] && fx.center($('.ll-av', rows[id]));
  return c && c.x ? c : null;
};

async function animMove(e) {
  const tk = tokens[e.pid];
  if (!tk || !e.path.length) return;
  const last = e.path[e.path.length - 1];
  if (e.fly || isLow()) {
    const [x, y] = cellCenter(last);
    if (e.fly && !isLow()) {
      const sx = gsap.getProperty(tk, 'x');
      const sy = gsap.getProperty(tk, 'y');
      fx.sfx.whoosh();
      panTo(x, y, 0.38);
      tk.classList.add('moving');
      J.smoke(tk, { n: 8, size: 26 });
      await gsap.timeline()
        .to(tk, { x, duration: 0.62 / speed, ease: 'power1.inOut' }, 0)
        .to(tk, { y: Math.min(sy, y) - 150, scale: 1.9, duration: 0.31 / speed, ease: 'power2.out' }, 0)
        .to(tk, { y, scale: 1, duration: 0.31 / speed, ease: 'power2.in' }, 0.31 / speed)
        .fromTo(tk, { rotation: 0 }, { rotation: 360, duration: 0.62 / speed, ease: 'none' }, 0)
        .then();
      gsap.set(tk, { rotation: 0, scale: 1 });
      tk.classList.remove('moving');
    } else {
      gsap.set(tk, { x, y });
      panTo(x, y, 0);
    }
    shownPos[e.pid] = last;
    fx.sfx.land();
    J.shake(0.3);
    J.move($('.te', tk), 'thud');
    layoutTokens(0.2);
    await sleep(100);
    return;
  }
  tk.classList.add('moving');
  const per = (e.path.length > 14 ? 0.09 : e.path.length > 7 ? 0.12 : 0.16) / speed;
  const tl = gsap.timeline();
  let py = gsap.getProperty(tk, 'y');
  e.path.forEach((i, k) => {
    const [x, y] = cellCenter(i);
    const at = k * per;
    tl.to(tk, { x, duration: per, ease: 'none' }, at);
    tl.to(tk, { y: Math.min(py, y) - 26, scale: 1.28, duration: per / 2, ease: 'power1.out' }, at);
    tl.to(tk, { y, scale: 1, duration: per / 2, ease: 'power1.in' }, at + per / 2);
    tl.call(() => {
      fx.sfx.hop(k);
      press(cells[i]);
      if (speed < 2) J.smoke(cells[i], { n: 3, size: 12, speed: 1.8, life: 24 });
    }, null, at + per * 0.96);
    tl.call(() => {
      panTo(x, y, per * 3);
      if (i === START && e.path.length > 1) {
        J.burst(cells[START], { n: 20, colors: ['#e6bd74', '#d8a94f'], kinds: ['coin', 'ember'], speed: 10 });
        J.wave(cells[START], { color: '#6fcf9e', size: 120 });
      }
    }, null, at);
    py = y;
  });
  await tl.then();
  tk.classList.remove('moving');
  shownPos[e.pid] = last;
  fx.sfx.land();
  J.move($('.te', tk), 'thud');
  layoutTokens(0.22);
  await sleep(120);
}

function press(c) {
  if (!isLow()) c.animate([{ translate: '0 0' }, { translate: '0 5px', offset: 0.3 }, { translate: '0 0' }], { duration: 200, easing: 'ease-out' });
}

function anchor(id) {
  if (id === 'bank') return fx.center($('#logo .cl-name'));
  if (id === 'pot') return fx.center(cells[PARKING]);
  if (tokens[id]) return fx.center(tokens[id]);
  const r = rows[id];
  return r ? fx.center($('.ll-av', r)) : fx.center($('#logo'));
}

function bumpCash(pid, delta) {
  if (cashShown[pid] == null) return;
  animateCash(pid, cashShown[pid] + delta);
}

function animateCash(pid, to) {
  const r = rows[pid];
  const from = cashShown[pid] ?? to;
  cashShown[pid] = to;
  const targets = [r ? $('.pcash', r) : null, pid === H.me() ? $('#meBar .me-cash') : null, pid === H.me() ? $('#meMini .mm-cash') : null].filter(Boolean);
  if (isLow()) targets.forEach((x) => { x.textContent = money(to); });
  else {
    const o = { v: from };
    gsap.to(o, { v: to, duration: 0.38, ease: 'power2.out', onUpdate() { targets.forEach((x) => { x.textContent = money(o.v); }); } });
  }
  targets.forEach((x) => {
    x.classList.remove('up', 'down');
    void x.offsetWidth;
    x.classList.add(to >= from ? 'up' : 'down');
  });
}

async function animPay(e) {
  if (e.quiet) {
    if (e.from !== 'bank' && e.from !== 'pot') bumpCash(e.from, -e.amt);
    if (e.to !== 'bank' && e.to !== 'pot') bumpCash(e.to, e.amt);
    if (e.to === 'pot') setPot(potShown + e.amt);
    return;
  }
  const a = anchor(e.from);
  const b = anchor(e.to);
  const person = (x) => x !== 'bank' && x !== 'pot';
  const rent = !!e.why && e.why.startsWith('Rent');
  const big = e.amt >= 300;
  const n = Math.max(3, Math.min(16, Math.round(e.amt / 45)));
  const face = rows[e.to] ? $('.ll-av', rows[e.to]) : null;
  if (person(e.from)) {
    bumpCash(e.from, -e.amt);
    if (a) J.word(a, `−${money(e.amt)}`, { color: '#e0564b', size: big ? 38 : 26, ms: 900 });
    J.move(tokens[e.from], big ? 'hit' : 'pop', { ms: 300 });
  }
  if (rent && big && a) {
    J.shake(0.45);
    J.burst(a, { n: 16, kinds: ['coin'], colors: ['#d8a94f'], speed: 11 });
  }
  if (rent && e.amt >= 150 && speed < 4) {
    if (e.from === H.me()) { edge('rgba(176, 24, 20, .8)'); fx.sfx.heart(); }
    else if (e.to === H.me()) edge('rgba(207, 161, 87, .7)');
  }
  if (e.jackpot) {
    fx.sfx.jackpot();
    J.burst(cells[PARKING], { n: 60, kinds: ['coin', 'ember'], colors: ['#d8a94f', '#e6bd74'], speed: 17, cone: Math.PI * 1.2, size: 15, life: 90 });
    J.wave(cells[PARKING], { color: '#e6bd74', size: 260, width: 30 });
    callout(strip(t('jackpotWin', { m: money(e.amt) })), { sub: pl(e.to)?.name || '', art: la('gold'), color: '#e6b45c', ms: 1300 });
    J.fireworks(3);
  }
  if (e.why === 'Passed START') J.word(cells[START], t('passStart', { m: money(e.amt) }), { color: '#6fcf9e', size: 28 });
  if (rent && a) J.word({ x: a.x, y: a.y - 44 }, whyText(e.why), { color: '#7fa8d8', size: 22, ms: 1000, rise: 30, tilt: 0 });
  const flight = fx.coins(a, b, e.jackpot ? 20 : n, (i, end) => {
    if (face && (i % 3 === 0 || end)) J.move(face, 'pop', { ms: 200 });
    if (end && e.to === 'pot') J.move($('.cl-pot'), 'pop');
    if (end && b) J.sparks(b, { n: 10 });
  });
  await Promise.race([flight, fx.wait(620 / speed)]);
  if (person(e.to)) {
    bumpCash(e.to, e.amt);
    if (b) J.word(b, `+${money(e.amt)}`, { color: '#6fcf9e', size: big ? 38 : 26, ms: 900 });
  }
  if (e.to === 'pot' || e.from === 'pot') setPot(e.to === 'pot' ? (potShown + e.amt) : 0);
  await sleep(e.jackpot ? 700 : 80);
}

function deedMini(i) {
  const sp = SPACES[i];
  return `<div class="fx-deed" style="--g:${sp.type === 'city' ? GROUPS[sp.group].color : '#2f5d94'}"><i></i>${spaceArt(sp)}<b>${esc(spName(i))}</b></div>`;
}

async function animSold(e) {
  const p = pl(e.pid);
  const i = e.sp;
  if (e.free) {
    paper('pop');
    setOwner(i, { o: e.pid, h: 0, m: false }, true);
    J.burst(cells[i], { n: 8, colors: [p ? p.color : '#e6bd74', '#f0e2c0'] });
    await sleep(70);
    return;
  }
  const card = e.k === 'sold' ? $('#auctionBox .auction') : $('#buyBox .deed');
  const c = fx.center(cells[i]);
  if (e.k === 'sold') fx.sfx.sold(); else fx.sfx.buy();
  if (card) {
    const st = el('div', `sold${p ? '' : ' no'}`, p ? '' : t('noSale'));
    if (p) st.innerHTML = seal(p.emoji, esc(t('soldStamp')));
    card.append(st);
    if (!isLow()) st.animate([{ scale: 3.2, opacity: 0 }, { scale: 0.94, opacity: 1, offset: 0.7 }, { scale: 1 }], { duration: 280, easing: 'cubic-bezier(.6,0,1,.7)' });
    setTimeout(() => {
      J.wave(card, { color: '#c8362f', size: 260, width: 26 });
      J.smoke(card, { n: 10, size: 34 });
      if (p) J.burst(card, { n: 22, colors: [p.color, '#e6bd74', '#f0e2c0'], speed: 12 });
      J.shake(0.35);
    }, 140);
    await sleep(p ? 560 : 800);
  }
  if (!p) return;
  const from = card ? fx.center(card) : anchor(e.pid);
  if (card) card.style.visibility = 'hidden';
  const land = () => {
    setOwner(i, { o: e.pid, h: 0, m: false }, true);
    fx.sfx.settle();
    J.move(cells[i], 'thud', { ms: 320 });
    J.wave(c, { color: p.color, size: 100 });
    J.burst(c, { n: 14, colors: [p.color, '#e6bd74'], kinds: ['ember'], speed: 8 });
  };
  if (isLow() || speed >= 4) land();
  else await J.fly(deedMini(i), from, c, { dur: 380 / speed, spin: 360, from: 1.4, scale: 0.3, trail: p.color, onLand: land });
  await sleep(80);
}

async function animCard(e) {
  const p = pl(e.pid);
  const box = $('#cardBox');
  const deckIdx = e.deck === 'fortune' ? 'fortune' : 'treasury';
  const def = (e.deck === 'fortune' ? FORTUNE : TREASURY)[e.idx];
  const city = def.a === 'goto' && def.to ? SPACES[def.to].name : null;
  const icon = city ? la(city) : { goto: ic('flag'), nearest: la(def.kind === 'airport' ? 'plane' : 'solar'), back: ic('swap'), jail: la('cuffs'), jailcard: la('key'), collect: la('gold'), pay: la('bill'), repairs: la('hammer'), payEach: ic('people'), each: ic('people') }[def.a] || la('vault');
  const bad = ['pay', 'jail', 'repairs', 'payEach', 'back'].includes(def.a);
  box.innerHTML = '';
  const card = el('div', `bigcard ${deckIdx}${bad ? ' bad' : ''}`);
  card.innerHTML = `<div class="bc-face bc-back"><div class="bc-logo">${e.deck === 'fortune' ? ic('eye') : la('vault')}</div><div class="bc-deck">${esc(t(deckIdx))}</div></div>
    <div class="bc-face bc-front"><div class="bc-title">${esc(t(deckIdx))}</div><div class="bc-icon">${icon}</div><div class="bc-text">${esc(cardText(e.deck, e.idx))}</div><div class="bc-who">${p ? `${avHtml(p, 'sm')} ${esc(p.name)}` : ''}</div></div>`;
  box.append(card);
  card.addEventListener('click', () => { card._skip = true; });
  fx.sfx.card();
  J.move($(`.deck.${e.deck}`), 'pop');
  if (isLow()) {
    gsap.set(card, { rotationY: 180 });
    await sleep(1500);
  } else {
    const deck = $(`.deck.${e.deck}`);
    const dc = fx.center(deck);
    const bc = fx.center(box);
    const dx = dc ? dc.x - bc.x : 0;
    const dy = dc ? dc.y - bc.y : -200;
    const tl = gsap.timeline();
    tl.fromTo(card, { x: dx, y: dy, scale: 0.3, rotation: -8, rotationY: 0 }, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.38 / speed, ease: 'power3.out' })
      .to(card, { rotationY: 180, duration: 0.38 / speed, ease: 'power3.out' });
    await tl.then();
    if (bad) {
      J.shake(0.3);
      J.smoke(card, { n: 16, size: 60, color: '#4a5361', speed: 7 });
    } else {
      J.burst(card, { n: isPhone() ? 12 : 26, kinds: ['ember', 'coin'], speed: 13 });
      J.wave(card, { color: '#e6bd74', size: 280, width: 24 });
      fx.sfx.settle();
    }
    for (let k = 0; k < 16 && !card._skip; k++) await sleep(100);
    await gsap.to(card, { y: -80, opacity: 0, scale: 0.85, rotation: 6, duration: 0.22 / speed, ease: 'power2.in' }).then();
  }
  box.innerHTML = '';
}

async function animJail(e) {
  const tk = tokens[e.pid];
  if (!tk) return;
  const [x, y] = cellCenter(JAIL);
  fx.sfx.siren();
  J.flash('#7e93b8', 0.35, 320);
  panTo(x, y, 0.38);
  if (isLow()) gsap.set(tk, { x, y });
  else {
    const sy = gsap.getProperty(tk, 'y');
    tk.classList.add('moving');
    fx.sfx.whoosh();
    await gsap.timeline()
      .to(tk, { x, duration: 0.56 / speed, ease: 'power1.inOut' }, 0)
      .to(tk, { y: Math.min(sy, y) - 140, scale: 1.8, duration: 0.28 / speed, ease: 'power2.out' }, 0)
      .to(tk, { y, scale: 1, duration: 0.28 / speed, ease: 'power2.in' }, 0.28 / speed)
      .fromTo(tk, { rotation: 0 }, { rotation: 360, duration: 0.56 / speed, ease: 'none' }, 0)
      .then();
    gsap.set(tk, { rotation: 0, scale: 1 });
    tk.classList.remove('moving');
  }
  shownPos[e.pid] = JAIL;
  const c = fx.center(tk);
  const slamShut = () => {
    tk.classList.add('jailed');
    fx.sfx.jail();
    J.shake(0.75);
    J.smoke(c, { n: 14, size: 36, speed: 5 });
    J.sparks(c, { n: 22, color: '#dfe6ee', speed: 15 });
    J.wave(c, { color: '#8f99a6', size: 190, width: 24 });
    if (speed < 4) cine(`<div class="cbars">${Array.from({ length: isPhone() && !isLand() ? 6 : 11 }, (_, i) => `<i style="--i:${i % 4}"></i>`).join('')}</div><i class="crail" style="top:12%"></i><i class="crail" style="top:84%"></i>`, 1250);
  };
  if (isLow() || speed >= 4) slamShut();
  else J.fly(`<div class="fx-cage">${ART.cage}</div>`, { x: c.x, y: c.y - 360 }, c, { dur: 240, arc: 0, from: 1.6, scale: 0.7, onLand: slamShut });
  layoutTokens(0.22);
  await sleep(240);
  callout(strip(t('toJail')), { sub: pl(e.pid)?.name || '', color: '#a9b6c6', rays: false, ms: 1100 });
  await sleep(420);
}

async function animBankrupt(e) {
  const p = pl(e.pid);
  const tk = tokens[e.pid];
  const at = fx.center(tk) || fx.center($('#center'));
  delete tokens[e.pid];
  const drop = () => { if (tk) tk.remove(); };
  if (!p) { drop(); return; }
  const sub = `${p.name} · ${e.to && pl(e.to) ? t('bankruptTo', { name: pl(e.to).name }) : t('bankruptBank')}`;
  const long = !isLow() && speed < 4;
  if (long) {
    fx.sfx.fall();
    cine(`<div class="fall-w l"><i></i></div><div class="fall-w r"><i></i></div><div class="fall-p">${avSvg(p.emoji)}</div><div class="fall-t"><b>${esc(t('bankruptStamp'))}</b><small>${esc(sub)}</small></div>`, 2350, 'fall');
    await fx.wait(1150);
    drop();
    fx.sfx.wreck();
    J.flash('#dfe9fb', 0.5, 420);
    J.shake(1);
    if (e.pid === H.me() && navigator.vibrate) navigator.vibrate([300, 80, 120]);
    await fx.wait(1450);
  } else {
    fx.sfx.wreck();
    J.boom(at, { color: '#8fa8cc' });
    drop();
    callout(t('bankruptStamp'), { sub, art: avHtml(p), color: '#8fa8cc', rays: false, ms: 1300 });
  }
  const lots = propShown.map((x, i) => (x && x.o === e.pid ? i : -1)).filter((i) => i >= 0);
  lots.slice(0, 14).forEach((i, k) => setTimeout(() => {
    J.move(cells[i], 'hit');
    J.smoke(cells[i], { n: 6, size: 28, color: '#4a5361' });
    J.burst(cells[i], { n: 8, kinds: ['shard'], colors: [p.color, '#8a97a8', '#3c4552'], speed: 8 });
    if (k % 3 === 0) fx.sfx.rubble();
  }, 60 + k * 45));
  await sleep(500);
}

/* ---------- cells ---------- */

function setOwner(i, pr, animate) {
  const c = cells[i];
  const o = $('.owner', c);
  const p = pr.o ? pl(pr.o) : null;
  propShown[i] = { ...(propShown[i] || { h: 0, m: false }), o: pr.o };
  c.classList.toggle('owned', !!p);
  c.style.setProperty('--oc', p ? p.color : 'transparent');
  if (p) {
    o.style.setProperty('--c', p.color);
    putAv($('.owner-emo', o), p.emoji);
    if (animate) J.move($('.owner-emo', o), 'thud');
  }
}

function setHouses(i, h) {
  const box = $('.houses', cells[i]);
  if (!box) return;
  const kinds = h === 6 ? ['sky'] : h === 5 ? ['hotel'] : Array.from({ length: h }, () => 'house');
  box.innerHTML = kinds.map((k) => `<span class="bld ${k}">${ART[k]}</span>`).join('');
}

function renderCells(s) {
  s.props.forEach((pr, i) => {
    if (!pr) return;
    const prev = propShown[i];
    if (!prev || prev.o !== pr.o) {
      if (pr.o) setOwner(i, pr, !!prev);
      else {
        cells[i].classList.remove('owned');
        propShown[i] = { o: null, h: 0, m: false };
      }
    }
    if (!prev || prev.h !== pr.h) setHouses(i, pr.h);
    if (!prev || prev.z !== pr.z) setZone(i, pr.z, !!prev);
    if (!prev || prev.t !== pr.t) setTerminal(i, pr.t, !!prev);
    cells[i].classList.toggle('mortgaged', pr.m);
    const local = (s.market || []).filter((e) => e.target !== 'all');
    const mm = local.length ? marketMult({ ...s, market: local }, i) : 1;
    cells[i].classList.toggle('boom', mm > 1.001);
    cells[i].classList.toggle('crash', mm < 0.999);
    propShown[i] = { o: pr.o, h: pr.h, m: pr.m, z: pr.z, t: pr.t };
  });
  renderPicking(s);
  setPot(s.pot);
  renderSkyline(s);
}

function renderPicking(s) {
  const p = me();
  document.body.classList.toggle('picking', s.phase === 'playing' && s.stage === 'teleport' && !!p && s.players[s.turn].id === p.id && !busy);
}

function badge(i, cls) {
  let b = $('.' + cls, cells[i]);
  if (!b) {
    b = el('div', cls);
    $('.inner', cells[i]).append(b);
  }
  return b;
}

function setZone(i, z, animate) {
  const b = badge(i, 'zbadge');
  b.innerHTML = z ? ART[z] || '' : '';
  b.hidden = !z;
  cells[i].classList.toggle('factory', z === 'factory');
  if (!animate || !z) return;
  J.move(b, 'thud');
  if (z === 'park') {
    fx.sfx.settle();
    J.burst(cells[i], { n: 16, colors: ['#2f8560', '#6fcf9e', '#e6bd74'], kinds: ['ember'], speed: 7 });
  } else {
    fx.sfx.build();
    J.smoke(cells[i], { n: 16, color: '#3c4552', size: 40, rise: -0.12 });
  }
}

function setTerminal(i, on, animate) {
  const b = badge(i, 'tbadge');
  b.innerHTML = on ? ART.terminal : '';
  b.hidden = !on;
  if (animate && on) {
    J.move(b, 'thud');
    fx.sfx.build();
  }
}

function warpPick(i) {
  const s = latest;
  const p = me();
  if (!s || !p || s.phase !== 'playing' || s.stage !== 'teleport' || s.players[s.turn].id !== p.id) return false;
  paper('stamp');
  document.body.classList.remove('picking');
  H.send({ t: 'teleport', sp: i });
  return true;
}

let cheatTurn = -1;
function openCheat(s) {
  const p = me();
  if (!p) return;
  paper('rustle');
  const others = s.players.filter((q) => !q.bankrupt && q.id !== p.id);
  const sh = sheet(`<h2>🃏 ${esc(t('cheatTitle'))}</h2><p class="sh-fine">${esc(t('cheatSub'))}</p>
    <button class="lc-btn primary wide" data-skim>💵 ${esc(t('skimBtn', { m: money(SKIM_AMT) }))}</button>
    <div class="ll-sub">${esc(t('swipeFrom', { m: money(SWIPE_AMT) }))}</div>
    <div class="pick-row">${others.map((q) => `<button class="pick-p" data-q="${q.id}">${avHtml(q)}<span>${esc(q.name)}</span></button>`).join('')}</div>
    <div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`);
  const go = (a, msg) => {
    cheatTurn = s.turnId;
    H.send(a);
    sh.close();
    toast(msg, 'good');
    $('#actions').dataset.key = '';
    renderActions(latest);
  };
  sh.el.querySelector('[data-skim]').onclick = () => go({ t: 'cheat', kind: 'skim' }, t('skimmed'));
  sh.el.querySelectorAll('[data-q]').forEach((b) => {
    b.onclick = () => go({ t: 'cheat', kind: 'swipe', target: b.dataset.q }, t('swiped', { name: P(s, b.dataset.q)?.name || '?' }));
  });
}

function openAccuse(s) {
  const p = me();
  if (!p) return;
  paper('rustle');
  const cands = [s.players[s.turn], s.prevPid ? P(s, s.prevPid) : null].filter((q, k, arr) => q && !q.bankrupt && q.id !== p.id && arr.indexOf(q) === k);
  const sh = sheet(`<h2>🚨 ${esc(t('accuseTitle'))}</h2><p class="sh-fine">${esc(t('accuseSub'))}</p>
    <div class="pick-row">${cands.map((q) => `<button class="pick-p" data-q="${q.id}">${avHtml(q)}<span>${esc(q.name)}</span></button>`).join('') || `<p>${esc(t('nobodyAccuse'))}</p>`}</div>
    <div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`);
  sh.el.querySelectorAll('[data-q]').forEach((b) => {
    b.onclick = () => { paper('stamp'); H.send({ t: 'accuse', target: b.dataset.q, at: Date.now() + H.offset() }); sh.close(); };
  });
}

let potShown = -1;
function setPot(v) {
  if (v === potShown) return;
  const from = Math.max(0, potShown);
  potShown = v;
  const lbls = [$('#potLabel'), $('#potCenter')].filter(Boolean);
  if (isLow()) lbls.forEach((l) => { l.textContent = money(v); });
  else {
    const o = { v: from };
    gsap.to(o, { v, duration: 0.38, onUpdate() { lbls.forEach((l) => { l.textContent = money(o.v); }); } });
    J.move($('.txt', cells[PARKING]), 'pop', { ms: 300 });
  }
}

/* ---------- sidebar ---------- */

function setupSide() {
  const em = $('#emotes');
  EMOTES.forEach((e) => {
    const b = el('button', 'emote');
    b.innerHTML = avSvg(e);
    b.setAttribute('aria-label', e);
    b.type = 'button';
    b.onclick = () => {
      if (b.dataset.cool) return;
      b.dataset.cool = '1';
      setTimeout(() => { delete b.dataset.cool; }, 700);
      H.emote(e);
    };
    em.append(b);
  });
  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#chatIn');
    const tx = inp.value.trim();
    if (tx && sendChat(tx)) inp.value = '';
  });
  $('#tradeBtn').onclick = () => openTrade();
  $('#accuseBtn').onclick = () => { paper('tap'); if (latest) openAccuse(latest); };
}

function renderPlayers(s) {
  const list = $('#players');
  const order = s.players.map((p) => p.id).join(',');
  s.players.forEach((p) => {
    let r = rows[p.id];
    if (!r) {
      r = el('div', 'prow');
      r.dataset.pid = p.id;
      r.innerHTML = '<span class="ll-av"></span><div class="pinfo"><div class="pname"><span class="nm"></span><span class="badges"></span></div><div class="chips"></div></div><div class="pcash"></div>';
      r.addEventListener('click', (ev) => {
        if (ev.target.closest('.chip')) return;
        const tk = tokens[p.id];
        if (tk) {
          panTo(gsap.getProperty(tk, 'x'), gsap.getProperty(tk, 'y'), 0.38);
          J.move($('.te', tk), 'spin');
          J.wave(tk, { color: p.color, size: 110 });
        }
      });
      rows[p.id] = r;
      cashShown[p.id] = p.cash;
      $('.pcash', r).textContent = money(p.cash);
      list.append(r);
    }
    const av = $('.ll-av', r);
    putAv(av, p.emoji, p.color);
    $('.nm', r).textContent = p.name;
    const badges = [];
    if (p.id === H.hostPid()) badges.push('crown');
    if (p.bot) badges.push('robot');
    if (p.inJail) badges.push('lock');
    if (p.jailCards) badges.push('door');
    if (!p.connected && !p.bot) badges.push('hourglass');
    const bs = badges.join();
    if (r.dataset.badges !== bs) { r.dataset.badges = bs; $('.badges', r).innerHTML = badges.map((x) => ic(x)).join(' '); }
    r.classList.toggle('turn', s.phase === 'playing' && s.players[s.turn].id === p.id);
    r.classList.toggle('me', p.id === H.me());
    r.classList.toggle('out', p.bankrupt);
    if (cashShown[p.id] !== p.cash) animateCash(p.id, p.cash);
    const owned = [];
    s.props.forEach((pr, i) => { if (pr && pr.o === p.id) owned.push(i); });
    const sig = owned.map((i) => `${i}:${s.props[i].h}:${s.props[i].m ? 1 : 0}`).join(',');
    const chips = $('.chips', r);
    if (chips.dataset.sig !== sig) {
      chips.dataset.sig = sig;
      chips.innerHTML = '';
      owned.forEach((i) => chips.append(chipEl(i, s.props[i])));
    }
  });
  if (list.dataset.order !== order) {
    list.dataset.order = order;
    s.players.forEach((p) => list.append(rows[p.id]));
  }
  $('#aliveCount').textContent = `${s.players.filter((p) => !p.bankrupt).length} / ${s.players.length}`;
}

function chipEl(i, pr) {
  const sp = SPACES[i];
  const c = el('span', 'chip' + (pr && pr.m ? ' m' : ''));
  if (sp.type === 'city') c.style.background = GROUPS[sp.group].color;
  else c.innerHTML = spaceArt(sp);
  if (pr && pr.h) c.dataset.h = pr.h >= 5 ? 'H' : String(pr.h);
  c.title = spName(i);
  c.addEventListener('click', () => openSpace(i));
  return c;
}

function renderMe(s) {
  const p = me();
  const bar = $('#meBar');
  const mini = $('#meMini');
  if (!p) {
    putAv($('.me-avatar', bar), '👁', '#5b6675');
    $('.me-name', bar).textContent = t('spectating');
    $('.me-cash', bar).textContent = '';
    $('.me-worth', bar).textContent = '';
    $('#tradeBtn').disabled = true;
    mini.innerHTML = `${avHtml(null, 'sm')}<span class="mm-cash">${esc(t('spectating'))}</span>`;
    return;
  }
  const av = $('.me-avatar', bar);
  putAv(av, p.emoji, p.color);
  $('.me-name', bar).textContent = p.name + (p.bankrupt ? ` · ${t('bankruptTag')}` : '');
  if ($('.me-cash', bar).dataset.init !== p.id) {
    $('.me-cash', bar).dataset.init = p.id;
    $('.me-cash', bar).textContent = money(p.cash);
  }
  if (mini.dataset.init !== p.id) {
    mini.dataset.init = p.id;
    mini.innerHTML = `${avHtml(p, 'sm')}<span class="mm-cash">${money(p.cash)}</span>`;
  }
  $('.me-worth', bar).textContent = t('netWorth', { m: money(netWorth(s, p)) });
  $('#tradeBtn').disabled = p.bankrupt || s.phase !== 'playing';
  $('#tradeTab').disabled = p.bankrupt || s.phase !== 'playing';
}

function renderFeed(s) {
  const feed = $('#feed');
  const fresh = s.log.filter((l) => l.id > lastLogId);
  if (!fresh.length) return;
  lastLogId = fresh[fresh.length - 1].id;
  const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40;
  fresh.slice(-30).forEach((l) => {
    const line = el('div', 'fl');
    const p = l.pid ? P(s, l.pid) : null;
    if (p) {
      const dot = el('span', 'dot');
      dot.style.background = p.color;
      line.append(dot);
    }
    line.append(document.createTextNode(trLog(l.t, s)));
    feed.append(deco(line));
  });
  while (feed.childElementCount > 150) feed.firstChild.remove();
  if (atBottom) feed.scrollTop = feed.scrollHeight;
}

export function addChat(pid, text) {
  const p = pl(pid);
  const feed = $('#feed');
  const line = el('div', 'fl chat');
  const who = el('b', '', `${p ? p.name : t('spectator')}: `);
  if (p) who.style.color = `color-mix(in srgb, ${p.color} 45%, #fff)`;
  line.append(who, document.createTextNode(text));
  feed.append(line);
  feed.scrollTop = feed.scrollHeight;
  if (!inGame) return;
  fx.sfx.chat();
  if (isPhone() && sheetTab !== 'chat' && pid !== H.me()) {
    unread++;
    updateBadge();
    toast(`${p ? p.name : t('spectator')}: ${text.length > 60 ? text.slice(0, 60) + '…' : text}`);
  }
  const tk = tokens[pid];
  if (tk && inGame) {
    const c = fx.center(tk);
    const bub = el('div', 'bubble', text.length > 40 ? text.slice(0, 40) + '…' : text);
    $('#fxLayer').append(bub);
    gsap.set(bub, { x: c.x, y: c.y - 26, xPercent: -50, yPercent: -100 });
    gsap.timeline({ onComplete: () => bub.remove() })
      .from(bub, { scale: 0, duration: 0.22, ease: 'power3.out' })
      .to(bub, { opacity: 0, duration: 0.3 }, 3);
  }
}

export function showEmote(pid, e) {
  const tk = tokens[pid];
  const r = rows[pid];
  [tk, r ? $('.ll-av', r) : null].forEach((src, k) => {
    const c = fx.center(src);
    if (!c || (k === 0 && !inGame) || !c.x) return;
    const n = isLow() ? 1 : 3;
    for (let m = 0; m < n; m++) {
      const d = el('div', 'emote-float', AVATARS.includes(e) ? '' : e);
      if (AVATARS.includes(e)) d.innerHTML = avSvg(e);
      $('#fxLayer').append(d);
      gsap.set(d, { x: c.x + (Math.random() - 0.5) * 30, y: c.y, xPercent: -50, yPercent: -50 });
      gsap.timeline({ delay: m * 0.12, onComplete: () => d.remove() })
        .from(d, { scale: 0, duration: 0.22, ease: 'power3.out' })
        .to(d, { y: c.y - 100 - Math.random() * 30, rotation: (Math.random() - 0.5) * 40, duration: 1.2, ease: 'power1.out' }, 0)
        .to(d, { opacity: 0, duration: 0.3 }, 0.9);
    }
  });
  paper('pop');
}

/* ---------- center & HUD ---------- */

function renderCenter(s) {
  const c = s.players[s.turn];
  const p = me();
  if (c) {
    const mine = p && c.id === p.id;
    $('#phaseTitle').textContent = s.phase === 'over' ? t('gameOver') : isLand() ? `${t('roundN', { n: s.round })} · ${mine ? t('yourTurnShort') : t('turnOf', { name: c.name })}` : t('roundN', { n: s.round });
  }
  if (s.settings.mode === 'property') {
    const left = unownedCount(s);
    if (lastUnowned != null && left < lastUnowned && s.phase === 'playing') {
      const mark = [10, 5, 3, 1].find((m) => left <= m && lastUnowned > m);
      if (mark) callout(strip(t('propsLeft', { n: left })), { sub: t('propsLeftSub'), art: ART.sky, color: '#7fa8d8' });
    }
    lastUnowned = left;
  }
  const mb = $('#marketBar');
  const fx2 = (s.market || []).filter((e) => e.kind !== 'stimulus' && e.kind !== 'proptax');
  mb.hidden = !packOn(s, 'market') || !fx2.length || s.phase !== 'playing';
  const mtxt = fx2.map((e) => `${marketShort(e)} (${e.until - s.round + 1})`).join(' · ');
  if (mb.dataset.tx !== mtxt) { mb.dataset.tx = mtxt; mb.textContent = mtxt; deco(mb); }
  $('.dice-area .speed-wrap').hidden = !packOn(s, 'turbo');
  const canAccuse = packOn(s, 'cheats') && s.phase === 'playing' && p && !p.bankrupt && !(s.accused || {})[`${s.turnId}:${p.id}`]
    && (s.players[s.turn].id !== p.id || (s.prevPid && s.prevPid !== p.id));
  $('#accuseBtn').hidden = !canAccuse;
  renderTurnCues(s);
  renderNow(s);
  renderBuy(s);
  renderAuction(s);
}

function renderActions(s, force = false) {
  const box = $('#actions');
  const hold = busy && !force;
  if (!s || s.phase === 'lobby') return;
  const c = s.players[s.turn];
  const p = me();
  const mine = s.phase === 'playing' && c && p && c.id === p.id;
  const key = [getLang(), s.phase, s.turnId, s.stage, mine, hold, p && p.inJail, p && p.jailCards, p && p.cash >= JAIL_FINE, (s.choices || []).join(','), cheatTurn === s.turnId].join('|');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.innerHTML = '';
  if (s.phase !== 'playing') return;
  if (!mine) return;
  if (hold) return;
  if (s.stage === 'roll') {
    box.append(btn(`🎲 ${t('roll')}`, 'primary big', () => H.send({ t: 'roll' })));
    if (p.inJail) {
      box.append(btn(t('payBail', { m: money(JAIL_FINE) }), '', () => H.send({ t: 'payJail' }), p.cash < JAIL_FINE));
      if (p.jailCards) box.append(btn(`🗝️ ${t('useCard')}`, '', () => H.send({ t: 'useCard' })));
    }
  } else if (s.stage === 'end') {
    box.append(btn(t('endTurn'), 'primary big', () => H.send({ t: 'end' })));
  } else if (s.stage === 'bus') {
    const best = Math.max(...s.choices);
    s.choices.forEach((n) => {
      const b = btn(`🚌 ${t('moveN', { n })}`, n === best ? 'primary' : '', () => H.send({ t: 'busPick', n }));
      const dest = cells[(p.pos + n) % SPACES.length];
      b.addEventListener('mouseenter', () => dest.classList.add('preview'));
      b.addEventListener('mouseleave', () => dest.classList.remove('preview'));
      b.addEventListener('click', () => dest.classList.remove('preview'));
      box.append(b);
    });
  } else if (s.stage === 'teleport') {
    box.append(btn(`✨ ${t('bestPick')}`, 'primary', () => H.send({ t: 'teleport', sp: bestTeleport(s, p) })));
  }
  if (packOn(s, 'cheats') && ['roll', 'end', 'buy'].includes(s.stage) && cheatTurn !== s.turnId) {
    const cb = deco(el('button', 'lc-btn ghost cheat-btn', '🃏'));
    cb.type = 'button';
    cb.title = t('cheat');
    cb.onclick = () => openCheat(latest);
    box.append(cb);
  }
  if (!isLow()) [...box.children].forEach((ch, k) => gsap.from(ch, { y: 18, opacity: 0, scale: 0.85, delay: k * 0.05, duration: 0.22, ease: 'power3.out', clearProps: 'transform,opacity' }));
}

function deedEl(s, i, compact = false) {
  const sp = SPACES[i];
  const pr = s.props[i];
  const d = el('div', 'deed' + (compact ? ' compact' : ''));
  d.style.setProperty('--g', sp.type === 'city' ? GROUPS[sp.group].color : sp.type === 'airport' ? '#2f5d94' : '#a87a2c');
  const head = el('div', `deed-head${sp.type === 'city' && [1, 5, 10, 11].includes(sp.group) ? ' ink' : ''}`);
  head.append(
    el('div', 'deed-kicker', sp.type === 'city' ? groupName(sp.group) : t(sp.type === 'airport' ? 'airport' : 'utility')),
    ...(compact || isLand() ? [] : [Object.assign(el('div', 'deed-ic'), { innerHTML: spaceArt(sp) })]),
    el('div', 'deed-name', spName(i)),
  );
  d.append(head);
  const body = el('div', 'deed-body');
  const row = (a, b, hl = false) => {
    const r = el('div', 'drow' + (hl ? ' hl' : ''));
    r.append(el('span', '', a), el('span', '', b));
    body.append(r);
  };
  row(t('price'), money(sp.price));
  if (!compact) {
    if (sp.type === 'city') {
      const full = pr && pr.o && pr.h === 0 && SPACES.filter((x) => x.group === sp.group && x.type === 'city').every((x) => s.props[x.i].o === pr.o);
      row(t('rent'), money(sp.rent[0]), pr && pr.o && pr.h === 0 && !full);
      row(t('fullSet'), money(sp.rent[0] * 2), full);
      [1, 2, 3, 4].forEach((k) => row(t('housesN', { n: k }), money(sp.rent[k]), pr && pr.h === k));
      row(t('hotel'), money(sp.rent[5]), pr && pr.h === 5);
      if (packOn(s, 'sky')) row(`🏙️ ${t('skyscraper')}`, money(sp.rent[6]), pr && pr.h === 6);
      row(t('houseCost'), money(sp.houseCost));
      if (packOn(s, 'sky')) row(t('skyCost'), money(buildCost(i, 6)));
    } else if (sp.type === 'airport') {
      [1, 2, 3, 4].forEach((n) => row(t('airportsN', { n }), money(25 * 2 ** (n - 1))));
      if (packOn(s, 'sky')) row(`🛫 ${t('terminal')} (${money(TERMINAL_COST)})`, t('rentX2'), pr && pr.t);
    } else {
      row(t('util1'), t('util1v'));
      row(t('util2'), t('util2v'));
    }
    row(t('mortgage'), money(sp.price / 2));
  }
  d.append(body);
  return deco(d);
}

function renderBuy(s) {
  const box = $('#buyBox');
  if (s.phase !== 'playing' || s.stage !== 'buy' || s.pending == null) {
    if (box.dataset.key) {
      box.dataset.key = '';
      const kids = [...box.children];
      if (isLow()) kids.forEach((k) => k.remove());
      else gsap.to(kids, { scale: 0.8, opacity: 0, duration: 0.12, onComplete: () => kids.forEach((k) => k.remove()) });
    }
    return;
  }
  const c = s.players[s.turn];
  const key = `${s.turnId}:${s.pending}:${getLang()}:${c.id === H.me() && c.cash >= SPACES[s.pending].price}`;
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.innerHTML = '';
  const sp = SPACES[s.pending];
  const d = deedEl(s, s.pending, c.id !== H.me());
  const acts = el('div', 'deed-actions');
  if (c.id === H.me()) {
    acts.append(
      btn(t('buyFor', { m: money(sp.price) }), 'primary', () => H.send({ t: 'buy' }), c.cash < sp.price, c.cash < sp.price ? t('notEnough') : ''),
      btn(houseOn(s, 'noAuction') ? t('leaveIt') : `🔨 ${t('toAuction')}`, '', () => H.send({ t: 'decline' })),
    );
  } else acts.append(el('div', 'waiting', t('verb_buy', { name: c.name })));
  d.append(acts);
  box.append(d);
  paper('rustle');
  if (!isLow()) gsap.fromTo(d, { rotationY: -90, scale: 0.6, opacity: 0 }, { rotationY: 0, scale: 1, opacity: 1, duration: 0.38, ease: 'power3.out' });
}

let aucUI = null;
function renderAuction(s) {
  const box = $('#auctionBox');
  if (s.phase !== 'playing' || s.stage !== 'auction' || !s.auction) {
    if (aucUI) { aucUI = null; box.innerHTML = ''; }
    return;
  }
  const a = s.auction;
  const ctx = actCtx(s);
  const key = `${ctx}:${a.sp}`;
  if (!aucUI || aucUI.key !== key) {
    box.innerHTML = '';
    const wrap = el('div', 'auction');
    const head = el('div', 'auc-head');
    const timer = el('div', 'sh-timer');
    timer.innerHTML = '<i></i><b></b>';
    head.append(el('div', 'auc-title', t('auction')), timer);
    const bid = el('div', 'auc-bid', '$0');
    const who = el('div', 'auc-who', t('noBids'));
    const btns = el('div', 'auc-btns');
    const custom = el('div', 'auc-custom');
    const inp = el('input', 'lc-input');
    inp.type = 'number';
    inp.min = '1';
    inp.placeholder = t('amount');
    const cb = el('button', 'lc-btn small', t('bid'));
    cb.type = 'button';
    cb.onclick = () => { const v = Math.floor(Number(inp.value)); if (v > 0) { paper('tap'); H.send({ t: 'bid', amt: v, ctx }); inp.value = ''; } };
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') cb.click(); });
    custom.append(inp, cb);
    wrap.append(head, deedEl(s, a.sp, true), bid, who, btns, custom);
    box.append(wrap);
    aucUI = { key, wrap, bid, who, btns, custom, lastBid: -1, timer };
    if (!isLow()) gsap.fromTo(wrap, { y: -90, scale: 0.6, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.36, ease: 'power3.out' });
  }
  const u = aucUI;
  if (u.lastBid !== a.bid) {
    u.lastBid = a.bid;
    u.bid.textContent = money(a.bid);
    if (!isLow()) gsap.fromTo(u.bid, { scale: 1.4 }, { scale: 1, duration: 0.22, ease: 'power3.out' });
  }
  const bidder = a.bidder ? P(s, a.bidder) : null;
  u.who.innerHTML = bidder ? `${avHtml(bidder, 'sm')} ${esc(t('leads', { name: bidder.name }))}` : esc(t('noBids'));
  const p = me();
  const canBid = p && !p.bankrupt && a.bidder !== p.id;
  const sig = [a.bid, canBid, p && p.cash, getLang()].join('|');
  if (u.btns.dataset.sig !== sig) {
    u.btns.dataset.sig = sig;
    u.btns.innerHTML = '';
    if (p && !p.bankrupt) {
      [10, 50, 100].forEach((inc) => {
        const amt = a.bid + inc;
        const b = el('button', 'lc-btn bidb', money(amt));
        b.append(el('small', '', `+${inc}`));
        b.type = 'button';
        b.disabled = !canBid || amt > p.cash;
        b.onclick = () => { paper('tap'); H.send({ t: 'bid', amt, ctx }); };
        u.btns.append(b);
      });
    } else u.btns.append(el('div', 'waiting', t('watching')));
    u.custom.hidden = !canBid;
  }
}

/* ---------- frame loop (timers) ---------- */

let lastTickSec = -1;
let lastUnowned = null;
const TOTAL_PROPS = SPACES.filter((_, i) => ownable(i)).length;

function modeBarText(s, now) {
  const st = s.settings;
  if (st.mode === 'time') {
    const left = Math.max(0, Math.ceil((s.endsAt - now) / 1000));
    return t('subTime', { clock: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` });
  }
  if (st.mode === 'property') return t('subProperty', { a: TOTAL_PROPS - unownedCount(s), b: TOTAL_PROPS });
  if (st.mode === 'rounds') return t('subRounds', { a: Math.min(s.round, st.rounds), b: st.rounds });
  return t('subClassic');
}

function moodFor(s) {
  if (!s || s.phase === 'lobby') return 'lobby';
  if (s.phase === 'over') return 'victory';
  const now = Date.now() + H.offset();
  const mine = s.players[s.turn] && s.players[s.turn].id === H.me();
  if (s.stage === 'auction' || (s.endsAt && s.endsAt - now < 60000) || (mine && s.turnEnds && s.turnEnds - now < 10000)) return 'tension';
  return 'play';
}

function heatOf(s) {
  if (!s || s.phase !== 'playing') return 0;
  const st = s.settings;
  const n = s.players.length;
  const out = s.players.filter((p) => p.bankrupt).length;
  const p = me();
  const end = st.mode === 'rounds' ? s.round / st.rounds : st.mode === 'time' && s.endsAt ? 1 - (s.endsAt - Date.now() - H.offset()) / (st.minutes * 60000) : st.mode === 'property' ? 1 - unownedCount(s) / TOTAL_PROPS : out / Math.max(1, n - 1);
  const poor = p && !p.bankrupt && s.round > 2 && p.cash < 200 ? 0.6 : 0;
  return Math.max(poor, Math.max(0, end - 0.35) * 1.4);
}

const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

function ambientTick() {
  if (!inGame || !rich() || document.hidden || !latest || latest.phase !== 'playing') return;
  if (Math.random() < 0.6) flyPlane();
}

function flyPlane() {
  const ports = SPACES.filter((sp) => sp.type === 'airport').map((sp) => sp.i);
  const a = ports[Math.floor(Math.random() * ports.length)];
  const rest = ports.filter((x) => x !== a);
  const b = rest[Math.floor(Math.random() * rest.length)];
  const [x1, y1] = cellCenter(a);
  const [x2, y2] = cellCenter(b);
  const plane = el('div', 'plane');
  plane.innerHTML = ART.plane;
  $('#ambient').append(plane);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90;
  gsap.set(plane, { x: x1, y: y1, rotation: ang, opacity: 0 });
  gsap.timeline({ onComplete: () => plane.remove() })
    .to(plane, { opacity: 1, duration: 0.4 })
    .to(plane, { x: x2, y: y2, duration: 5, ease: 'sine.inOut' }, 0)
    .to(plane, { opacity: 0, duration: 0.4 }, 4.6);
}

let hurryUI = null;

function frame() {
  const s = latest;
  setMood(moodFor(s));
  setHeat(heatOf(s));
  if (!s || s.phase !== 'playing') { $('#timer').hidden = true; return; }
  const now = Date.now() + H.offset();
  if (busy && Date.now() - busyAt > 3500 && s.players[s.turn].id === H.me()) {
    if (s.stage === 'buy') renderBuy(s);
    else if (['roll', 'end', 'bus', 'teleport'].includes(s.stage)) renderActions(s, true);
  }
  const sub = modeBarText(s, now);
  const ps = $('#phaseSub');
  if (ps.dataset.tx !== sub) { ps.dataset.tx = sub; ps.textContent = sub; deco(ps); }
  const tm = $('#timer');
  const cp = s.players[s.turn];
  if (H.isHost()) {
    if (!hurryUI) hurryUI = initHurry({ mount: tm.parentNode, before: tm, onHurry: () => H.hurry() });
    const can = s.stage !== 'auction' && !s.turnEnds && cp && !cp.bot && cp.connected && cp.id !== H.me();
    hurryUI.update(can ? `${s.turnId}:${s.stage}` : null, cp ? cp.name : '');
  }
  const showBar = s.settings.turnSeconds || s.hurried === s.turnId || (cp && !cp.connected && !cp.bot);
  if ((!s.turnEnds || !showBar) && s.stage !== 'auction') {
    tm.hidden = true;
  } else {
  const total = (s.settings.turnSeconds || (s.hurried === s.turnId ? 20 : 12)) * 1000;
  const rem = s.stage === 'auction' ? total : Math.max(0, s.turnEnds - now);
  const frac = Math.max(0, Math.min(1, rem / total));
  tm.hidden = s.stage === 'auction';
  $('i', tm).style.transform = `scaleX(${frac})`;
  $('b', tm).textContent = String(Math.ceil(rem / 1000));
  tm.classList.toggle('warn', rem < 10000);
  const mine = s.players[s.turn].id === H.me();
  const sec = Math.ceil(rem / 1000);
  if (mine && rem < 6000 && rem > 0 && sec !== lastTickSec && !busy && s.stage !== 'auction') {
    lastTickSec = sec;
    fx.sfx.tick();
    J.move(tm, 'pop', { ms: 260 });
  }
  }
  if (aucUI && s.auction) {
    const ar = Math.max(0, s.auction.ends - now);
    $('i', aucUI.timer).style.transform = `scaleX(${Math.min(1, ar / 10000)})`;
    $('b', aucUI.timer).textContent = String(Math.ceil(ar / 1000));
    aucUI.timer.classList.toggle('warn', ar < 3000);
  }
}

/* ---------- menu & sheets ---------- */

function openMenu() {
  paper('rustle');
  const s = latest;
  const playing = s && s.phase === 'playing';
  const sh = sheet(`<h2>${esc(t('menu'))}</h2>
    <div class="sh-set">
      <div class="sh-setrow"><span>🌐 ${esc(t('language'))}</span><div class="sh-seg ll-seg-sm"><button data-lang="zh" class="${getLang() === 'zh' ? 'on' : ''}">中文</button><button data-lang="en" class="${getLang() === 'en' ? 'on' : ''}">English</button></div></div>
      ${fxSettings()}
    </div>
    <div class="sh-actions">
      <button class="lc-btn ghost" data-m="rules">📜 ${esc(t('howToPlay'))}</button>
    </div>
    <div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>${H.roomCode() ? exitRows() : ''}`);
  menuSheet = sh;
  sh.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang],[data-q],[data-m]');
    if (!b) return;
    paper('tap');
    if (b.dataset.lang) {
      sh.close();
      if (b.dataset.lang !== getLang()) toggleLang();
      openMenu();
    } else if (b.dataset.m === 'rules') { sh.close(); openRules(); }
  });
}

let menuSheet = null;
setExit(() => ({
  rename: latest ? (n) => { menuSheet?.close(); H.rename(n); } : null,
  host: H.isHost(),
  others: latest?.players?.some((p) => p.id !== H.me?.() && !p.bot),
  leave: () => { save('last', ''); H.forget(); leaveTo(location.pathname); },
  end: H.isHost() && latest?.phase === 'playing' ? () => { menuSheet?.close(); H.endGame(); } : null,
  endBody: latest ? esc(t('endSub', { rule: t('endRule_' + (latest.settings.mode || 'classic')) })) : '',
}));

function openSpace(i) {
  if (!latest) return;
  paper('rustle');
  const sh = sheet('<div class="space-modal"></div><div class="sh-actions"><button class="lc-btn primary" data-close></button></div>', { onClose: () => { if (spaceModal && spaceModal.sh === sh) spaceModal = null; } });
  $('[data-close]', sh.el).textContent = t('close');
  const body = $('.space-modal', sh.el);
  spaceModal = { i, body, sh };
  fillSpace(body, i, latest);
}

function fillSpace(body, i, s) {
  body.innerHTML = '';
  requestAnimationFrame(() => deco(body));
  const sp = SPACES[i];
  if (!ownable(i)) {
    const card = el('div', 'info-card t-' + sp.type);
    const icon = el('div', 'info-icon');
    icon.innerHTML = spaceArt(sp);
    card.append(icon, el('div', 'info-name', spName(i)), el('div', 'info-text', t('info_' + sp.type, { m: money(PASS_START), f: money(JAIL_FINE) })));
    if (sp.type === 'tax') card.append(el('div', 'info-amt', money(sp.amount)));
    if (sp.type === 'parking') card.append(el('div', 'info-amt', t('jackpotIs', { m: money(s.pot) })));
    body.append(card);
    return;
  }
  const pr = s.props[i];
  body.append(deedEl(s, i));
  const info = el('div', 'space-owner');
  const owner = pr.o ? P(s, pr.o) : null;
  if (owner) {
    info.innerHTML = `${avHtml(owner, 'sm')} ${esc(t('ownedBy', { name: owner.name }))}${pr.m ? ` · ${esc(t('mortgagedTag'))}` : ''}`;
    if (!pr.m) info.append(el('div', 'rent-now', t('rentNow', { v: sp.type === 'utility' ? t(calcRent(s, i, 1) >= 10 ? 'util2v' : 'util1v') : money(calcRent(s, i)) })));
    const notes = [];
    if (pr.z === 'park') notes.push(`🌳 ${t('notePark')}`);
    if (pr.z === 'factory') notes.push(`🏭 ${t('noteFactory')}`);
    if (pr.t) notes.push(`🛫 ${t('noteTerminal')}`);
    const mm = marketMult(s, i);
    if (Math.abs(mm - 1) > 0.001) notes.push(`📰 ${t('noteMarket', { x: +mm.toFixed(2) })}`);
    if (notes.length) info.append(el('div', 'hint', notes.join(' · ')));
  } else info.textContent = t('forSale');
  body.append(info);
  const myId = H.me();
  if (owner && owner.id === myId && s.phase === 'playing' && !owner.bankrupt) {
    const acts = el('div', 'manage');
    const mk = (label, ty, err) => {
      const b = el('button', 'lc-btn small' + (ty === 'build' ? ' primary' : ' ghost'), label);
      b.type = 'button';
      b.disabled = !!err;
      if (err) b.title = trErr(err);
      b.onclick = () => { paper('tap'); H.send({ t: ty, sp: i }); };
      acts.append(b);
    };
    if (sp.type === 'city') {
      const next = pr.h + 1;
      mk(`${next === 6 ? `🏙️ ${t('skyscraper')}` : next === 5 ? `🏨 ${t('hotel')}` : `🏠 ${t('house')}`} (${money(buildCost(i, Math.min(next, 6)))})`, 'build', buildError(s, myId, i));
      mk(t('sellBld', { m: money(buildCost(i, Math.max(pr.h, 1)) / 2) }), 'sell', sellError(s, myId, i));
    }
    if (sp.type === 'airport' && packOn(s, 'sky')) {
      const tb = el('button', 'lc-btn small ghost', pr.t ? t('sellTerminal', { m: money(TERMINAL_COST / 2) }) : `🛫 ${t('terminal')} (${money(TERMINAL_COST)})`);
      tb.type = 'button';
      const terr = terminalError(s, myId, i, !pr.t);
      tb.disabled = !!terr;
      if (terr) tb.title = trErr(terr);
      tb.onclick = () => { paper('tap'); H.send({ t: 'terminal', sp: i, on: !pr.t }); };
      acts.append(tb);
    }
    if (pr.m) mk(t('unmortgageBtn', { m: money(unmortgageCost(i)) }), 'unmortgage', unmortgageError(s, myId, i));
    else mk(t('mortgageBtn', { m: money(sp.price / 2) }), 'mortgage', mortgageError(s, myId, i));
    body.append(acts);
    const err = sp.type === 'city' ? buildError(s, myId, i) : null;
    if (err && err !== 'Not enough cash' && err !== 'Already has a hotel' && err !== 'Already has a skyscraper') body.append(el('div', 'hint', trErr(err)));
  }
  const meP = myId ? P(s, myId) : null;
  if (sp.type === 'city' && packOn(s, 'zoning') && s.phase === 'playing' && meP && !meP.bankrupt) {
    const z = el('div', 'manage');
    const mz = (label, kind) => {
      const err = zoneError(s, myId, i, kind);
      const b = el('button', 'lc-btn small ghost', label);
      b.type = 'button';
      b.disabled = !!err;
      if (err) b.title = trErr(err);
      b.onclick = () => { paper('tap'); H.send({ t: 'zone', sp: i, kind }); };
      z.append(b);
    };
    if (pr.o === myId && !pr.z) mz(`🌳 ${t('park')} (${money(PARK_COST)})`, 'park');
    if (pr.o === myId && pr.z === 'factory') mz(`🧹 ${t('clearFactory')} (${money(UNZONE_COST)})`, 'clear');
    if (pr.o && pr.o !== myId && !pr.z) mz(`🏭 ${t('factory')} (${money(FACTORY_COST)})`, 'factory');
    if (z.childElementCount) {
      body.append(z);
      const zerr = zoneError(s, myId, i, pr.o === myId ? (pr.z === 'factory' ? 'clear' : 'park') : 'factory');
      if (zerr && zerr !== 'Not enough cash') body.append(el('div', 'hint', trErr(zerr)));
    }
  }
}

function openRules() {
  paper('rustle');
  const on = latest && latest.phase !== 'lobby' ? activePacks(latest.settings) : [];
  const items = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10'].map((k) => {
    const [, icon, text] = /^(\S+)\s([\s\S]+)$/.exec(t(k, { m: money(PASS_START), f: money(JAIL_FINE) }));
    return `<li><span class="li-ic">${icon}</span><span>${text}</span></li>`;
  }).join('');
  const packs = PACKS.map((p) => `<li><span class="li-ic">${p.icon}</span><span><b>${esc(packName(p.id))}</b>${on.some((x) => x.id === p.id) ? ` <span class="lc-chip on mini">${esc(t('onNow'))}</span>` : ''}<br>${esc(packDesc(p.id))}</span></li>`).join('');
  sheet(`<div class="rules"><h2>📜 ${esc(t('howToPlay'))}</h2><ul>${items}</ul><h3>🧩 ${esc(t('packsTitle'))}</h3><ul>${packs}</ul><p class="sh-fine">${esc(t('rulesTips'))}</p></div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('gotIt'))}</button></div>`);
}

/* ---------- trading ---------- */

function tradable(s, pid) {
  const out = [];
  s.props.forEach((pr, i) => {
    if (!pr || pr.o !== pid) return;
    const sp = SPACES[i];
    if (sp.type === 'city' && SPACES.some((x) => x.group === sp.group && x.type === 'city' && s.props[x.i].h > 0)) return;
    out.push(i);
  });
  return out;
}

function tchip(i, m) {
  const sp = SPACES[i];
  const sw = sp.type === 'city' ? `<span class="tsw" style="background:${GROUPS[sp.group].color}"></span>` : `<span class="tsw">${spaceArt(sp)}</span>`;
  return `<span class="tchip${m ? ' m' : ''}" data-i="${i}">${sw}<span>${esc(spName(i))}</span></span>`;
}

function openTrade(toPid = null, prefill = null) {
  const s = latest;
  const myId = H.me();
  const mine = me();
  if (!s || !mine || mine.bankrupt || s.phase !== 'playing') return;
  const others = s.players.filter((p) => !p.bankrupt && p.id !== myId);
  if (!others.length) return;
  paper('rustle');
  let target = toPid && others.some((p) => p.id === toPid) ? toPid : others[0].id;
  const give = new Set(prefill ? prefill.give.props : []);
  const get = new Set(prefill ? prefill.get.props : []);
  const cash = { give: prefill ? prefill.give.cash : 0, get: prefill ? prefill.get.cash : 0 };
  const sh = sheet(`<div class="trade"><h2>🤝 ${esc(t('makeDeal'))}</h2><div class="pick-row" id="trPick"></div><div class="trade-cols" id="trCols"></div></div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button><button class="lc-btn primary" id="trSend">${esc(t('sendOffer'))}</button></div>`);
  const root = sh.el;
  function draw() {
    const st = latest;
    const them = P(st, target);
    const meNow = P(st, myId);
    if (!them || !meNow) return;
    requestAnimationFrame(() => deco(root));
    $('#trPick', root).innerHTML = others.map((p) => `<button class="pick-p ${p.id === target ? 'sel' : ''}" data-q="${p.id}">${avHtml(p)}<span>${esc(p.name)}</span></button>`).join('');
    const mineT = tradable(st, myId);
    const theirsT = tradable(st, target);
    [...give].forEach((i) => { if (!mineT.includes(i)) give.delete(i); });
    [...get].forEach((i) => { if (!theirsT.includes(i)) get.delete(i); });
    cash.give = Math.min(cash.give, meNow.cash);
    cash.get = Math.min(cash.get, them.cash);
    const col = (side, title, list, set, max) => `<div class="trade-col"><div class="tc-title">${title}</div>
      <div class="tc-label">${esc(t('offerLbl'))}</div><div class="tc-offer">${[...set].map((i) => tchip(i, st.props[i].m)).join('') || `<div class="tc-empty">${esc(t('tapToAdd'))}</div>`}</div>
      <div class="tc-cash"><span>💵</span><input type="range" min="0" step="10" max="${max}" value="${cash[side]}" data-cash="${side}"><b>${money(cash[side])}</b></div>
      <div class="tc-label">${esc(t('available'))}</div><div class="tc-pool" data-side="${side}">${list.filter((i) => !set.has(i)).map((i) => tchip(i, st.props[i].m)).join('') || `<div class="tc-empty">${esc(t('noTradable'))}</div>`}</div></div>`;
    $('#trCols', root).innerHTML = col('give', esc(t('youGive')), mineT, give, meNow.cash) + '<div class="trade-arrows">⇄</div>' + col('get', `${avHtml(them, 'sm')} ${esc(t('theyGive', { name: them.name }))}`, theirsT, get, them.cash);
  }
  root.addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]');
    if (q) { target = q.dataset.q; get.clear(); cash.get = 0; paper('pop'); draw(); return; }
    const c = e.target.closest('.tchip[data-i]');
    if (c) {
      const i = Number(c.dataset.i);
      const side = c.closest('.trade-col').querySelector('[data-side]').dataset.side;
      const set = side === 'give' ? give : get;
      if (set.has(i)) set.delete(i); else set.add(i);
      paper('peel');
      draw();
    }
  });
  root.addEventListener('input', (e) => {
    const r = e.target.closest('[data-cash]');
    if (!r) return;
    cash[r.dataset.cash] = Number(r.value);
    r.nextElementSibling.textContent = money(Number(r.value));
  });
  draw();
  $('#trSend', root).onclick = () => {
    const offer = { t: 'propose', to: target, give: { cash: cash.give, props: [...give] }, get: { cash: cash.get, props: [...get] } };
    if (!offer.give.props.length && !offer.get.props.length && !offer.give.cash && !offer.get.cash) {
      fx.nudge($('#trSend', root));
      paper('error');
      return;
    }
    H.send(offer);
    paper('success');
    sh.close();
    toast(t('offerSent'), 'good');
  };
}

function sideSummary(side) {
  return `<div class="offer-side">${side.props.map((i) => tchip(i, false)).join('')}${side.cash ? `<div class="offer-cash">💵 ${money(side.cash)}</div>` : ''}${!side.props.length && !side.cash ? `<div class="tc-empty">${esc(t('nothing'))}</div>` : ''}</div>`;
}

const tradeModals = {};
export const offerOpen = () => Object.keys(tradeModals).length > 0;
const offersIn = (s) => (s && s.phase === 'playing' ? s.trades.filter((tr) => tr.to === H.me()) : []);
function openOffer(id = null) {
  const tr = offersIn(latest).find((x) => id == null || x.id === id);
  if (tr && !tradeModals[tr.id]) showIncoming(latest, tr);
  return !!tr;
}
function renderTrades(s) {
  const myId = H.me();
  const incoming = offersIn(s);
  for (const tr of incoming) {
    if (!seenTrades.has(tr.id)) {
      seenTrades.add(tr.id);
      showIncoming(s, tr);
    }
  }
  for (const id of Object.keys(tradeModals)) {
    if (!incoming.some((tr) => String(tr.id) === id)) {
      tradeModals[id].close();
      seenTrades.delete(Number(id));
    }
  }
  $('#tradeBadge').hidden = !incoming.length;
  $('#tradeBadge').textContent = String(incoming.length);
  const out = $('#myOffers');
  const mineOut = s.trades.filter((tr) => tr.from === myId);
  const sig = `${incoming.map((tr) => tr.id)}|${mineOut.map((tr) => tr.id)}|${getLang()}`;
  if (out.dataset.sig === sig) return;
  out.dataset.sig = sig;
  out.innerHTML = '';
  incoming.forEach((tr) => {
    const from = P(s, tr.from);
    const r = deco(el('div', 'offer-pill', `🤝 ${t('wantsTrade', { name: from ? from.name : '?' })}`));
    const v = el('button', 'lc-btn small', t('viewOffer'));
    v.type = 'button';
    v.onclick = () => { closeSheet(); openOffer(tr.id); };
    r.append(v);
    out.append(r);
  });
  mineOut.forEach((tr) => {
    const to = P(s, tr.to);
    const r = deco(el('div', 'offer-pill', `⏳ ${t('offerTo', { name: to ? to.name : '?' })}`));
    const x = el('button', 'lc-btn small ghost', t('cancel'));
    x.type = 'button';
    x.onclick = () => H.send({ t: 'tradeCancel', id: tr.id });
    r.append(x);
    out.append(r);
  });
}

function showIncoming(s, tr) {
  const from = P(s, tr.from);
  paper('peel');
  const sh = sheet(`<div class="incoming"><h2>${avHtml(from, 'sm')} ${esc(t('wantsTrade', { name: from.name }))}</h2><div class="trade-cols"><div class="trade-col"><div class="tc-title">${esc(t('youGet'))}</div>${sideSummary(tr.give)}</div><div class="trade-arrows">⇄</div><div class="trade-col"><div class="tc-title">${esc(t('youGive'))}</div>${sideSummary(tr.get)}</div></div></div>
    <div class="sh-actions"><button class="lc-btn primary" data-r="yes">✅ ${esc(t('accept'))}</button><button class="lc-btn ghost" data-r="no">❌ ${esc(t('decline'))}</button><button class="lc-btn ghost" data-r="counter">↩️ ${esc(t('counter'))}</button></div>`, { onClose: () => { if (tradeModals[tr.id] === sh) delete tradeModals[tr.id]; } });
  tradeModals[tr.id] = sh;
  sh.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    paper('tap');
    H.send({ t: 'tradeReply', id: tr.id, accept: b.dataset.r === 'yes' });
    sh.close();
    if (b.dataset.r === 'counter') setTimeout(() => openTrade(tr.from, { give: tr.get, get: tr.give }), 300);
  });
}

/* ---------- game over ---------- */

function showGameOver(s) {
  if (gameOverShown) return;
  gameOverShown = true;
  keepAwake(false);
  document.body.classList.remove('sh-my-turn');
  $('#turnStrip').hidden = true;
  setTimeout(() => { if (gameOverShown) renderResults(s, true); }, 300);
}

function renderResults(s, fresh = false) {
  if (!s || !s.ranking) return;
  showScreen('results');
  const winners = s.winners && s.winners.length ? s.winners : [{ key: 'worth', label: 'Richest landlord', pid: s.winner }];
  const key = winners[0].key;
  const ranked = s.ranking.map((id) => P(s, id)).filter(Boolean);
  $('#resTitle').textContent = t('resultTitle');
  $('#resSub').textContent = `${modeLine(s.settings)} · ${t('roundN', { n: Math.min(s.round, 999) })}`;
  const host = H.isHost();
  const top = ranked.slice(0, 3);
  const pod = top.length ? `<div class="lc-podium">${[top[1], top[0], top[2]].map((p, k) => (p ? `<div class="pd p${[2, 1, 3][k]}">${[2, 1, 3][k] === 1 ? `<span class="crown">${ic('crown')}</span>` : ''}${avHtml(p, 'lg')}<span class="nm">${esc(p.name)}</span><small>${money(metricOf(s, p, key))}</small><div class="blk">${[2, 1, 3][k]}</div></div>` : '')).join('')}</div>` : '';
  const heroes = winners.map((w) => {
    const p = P(s, w.pid);
    return p ? `<div class="hero-w">${avHtml(p, 'xl')}<div><div class="hw-l">${esc(winLabel(w.label))}</div><h2>${esc(p.name)}</h2><div class="hw-v">${money(metricOf(s, p, w.key))}</div></div></div>` : '';
  }).join('');
  const keys = new Set(winners.map((w) => w.key));
  const rowsH = ranked.map((p, k) => `<div class="go-row ${p.id === H.me() ? 'me' : ''} ${p.bankrupt ? 'out' : ''}"><span class="go-rank">${k + 1}</span>${avHtml(p, 'sm')}<span class="go-name">${esc(p.name)}</span>${p.bankrupt ? `<span class="num out">${esc(t('bankruptTag'))}</span><span class="num"></span><span class="num"></span>` : ['cash', 'property', 'worth'].map((c) => `<span class="num ${keys.has(c) ? 'key' : ''}">${money(metricOf(s, p, c))}</span>`).join('')}</div>`).join('');
  $('#resBody').innerHTML = `${pod}
    <div class="sh-hero"><div class="hero-ws">${heroes}</div><p class="sh-fine">${esc(t('rankedBy', { m: t('metric_' + key) }))}</p></div>
    <div class="lc-card go-table"><div class="go-row head"><span>#</span><span></span><span>${esc(t('landlord'))}</span><span class="num">${esc(t('cash'))}</span><span class="num">${esc(t('property'))}</span><span class="num">${esc(t('worth'))}</span></div>${rowsH}</div>
    <div class="sh-actions">
      ${host ? `<button class="lc-btn primary big" data-res="again">🔁 ${esc(t('playAgain'))}</button><button class="lc-btn big" data-res="lobby">🏠 ${esc(t('backLobby'))}</button>` : `<p class="sh-fine">${esc(t('waitHostNext'))}</p>`}
      <button class="lc-btn big ghost" data-res="board">🗺️ ${esc(t('viewBoard'))}</button>
    </div>`;
  deco($('#results'));
  $('#resBody').onclick = (e) => {
    const b = e.target.closest('[data-res]');
    if (!b) return;
    paper('tap');
    if (b.dataset.res === 'board') { showScreen('game'); fitCam(false, true); toastBack(); }
    else if (b.dataset.res === 'again') H.toLobby(true);
    else H.toLobby(false);
  };
  if (fresh) {
    const mine = winners.some((w) => w.pid === H.me());
    if (mine) fx.sfx.fanfare(); else fx.sfx.set();
    setTimeout(() => { J.wave($('#resBody .p1'), { color: '#e6bd74', size: 260, width: 26 }); J.burst($('#resBody .p1'), { n: isPhone() ? 30 : 64, kinds: ['coin', 'ember'], colors: ['#f6e3b0', '#e2c684', '#8f7a48'], speed: 15 }); J.fireworks(isPhone() ? 2 : 4); J.move($('#resBody .p1 .ll-av'), 'thud'); fx.sfx.land(); }, 1650);
    if (!isLow()) {
      gsap.from('#resBody .sh-hero', { y: 30, scale: 0.8, opacity: 0, duration: 0.38, delay: 0.3, ease: 'power3.out', clearProps: 'transform,opacity' });
      gsap.from('#resBody .go-row', { x: 24, opacity: 0, stagger: 0.03, duration: 0.22, delay: 0.5, clearProps: 'transform,opacity' });
    }
  }
}

function toastBack() {
  document.querySelectorAll('.back-res').forEach((x) => x.remove());
  const b = deco(el('button', 'lc-btn primary back-res', `🏆 ${t('backResults')}`));
  b.type = 'button';
  b.onclick = () => { b.remove(); if (latest) renderResults(latest); };
  document.body.append(b);
}
