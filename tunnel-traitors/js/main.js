import { getNick } from '../../shared/nick.js';
import { roomModes, coverUp } from '../../shared/modes.js';
import { covered } from '../../shared/manners.js';
import { initVoice, playClip } from '../../shared/voice.js';
import { setExit, exitRows, askLeave } from '../../shared/leave.js';
import { initToy, fxSettings } from '../../shared/fxmenu.js';
import { initFeedback } from '../../shared/feedback.js';
import { initHurry } from '../../shared/hurry.js';
import { bindPeek, peekOpen } from '../../shared/peek.js';
import { initHScroll } from '../../shared/hscroll.js';
import { initLobby } from '../../shared/lobby.js';
import { mountChat } from '../../shared/chat.js';
import { qrSvg } from '../../shared/qr.js';
import '../../shared/ff.js';
import { logo } from '../../shared/logos.js';
import { sheet, ui } from '../../shared/paper.js';
import * as J from '../../shared/juice.js';
import { ic } from '../../shared/icons.js';
import { AVATARS, avId, avSvg, newAvatar } from '../../shared/avatars.js';
import { setLang, onLang, applyI18n, t as st } from '../../shared/i18n.js';
import { t, getLang, cardName, cardRule, roleName, roleDesc, packName, packDesc, toolName, quickLines, botLine, botName } from './strings.js';
import { joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, savedHost, clearSavedHost } from './host.js';
import * as R from './rules.js';
import { Board, tileSvg, actionArt, ART, TOOL_ART, ROLE_ART, roleScene, deco, strip } from './board.js';
import { sfx, unlockAudio, center } from './fx.js';
import { setMood, setHeat, kickMusic } from './music.js';
import { initPwa, keepAwake } from './pwa.js';

const COLORS = ['#b5662a', '#9c2f2a', '#2f7a5c', '#2d5f97', '#6a4a8a', '#a8823a', '#2c7480', '#8a3a5e', '#5c6b34', '#7c7f86'];
const PRESETS = [
  { id: 'quick', icon: '⚡', patch: { packs: [], rounds: 1, turnSecs: 20, traitors: 0, hand: 0 } },
  { id: 'classic', icon: '⛏️', patch: { packs: [], rounds: 3, turnSecs: 0, traitors: 0, hand: 0 } },
  { id: 'big', icon: '👥', patch: { packs: ['crews', 'tricks'], rounds: 3, turnSecs: 0, traitors: 0, hand: 0 } },
  { id: 'chaos', icon: '🧨', patch: { packs: R.PACKS.map((p) => p.id), rounds: 3, turnSecs: 0, traitors: 0, hand: 0 } },
];
const TURN_LIST = [0, 15, 20, 30, 45, 60, 90];
const TR_LIST = Array.from({ length: 13 }, (_, i) => i);
const HAND_LIST = [0, 3, 4, 5, 6, 7];
const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const calm = () => document.body.classList.contains('q-low') || matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const saved = store('l', 'tt-me') || {};
  let key = store('s', 'tt-key');
  if (!key) { key = rid(); store('s', 'tt-key', key); }
  let tok = store('s', 'tt-tok');
  if (!tok) { tok = rid() + rid(); store('s', 'tt-tok', tok); }
  return {
    key, tok,
    name: getNick() || saved.name || '',
    avatar: saved.avatar || newAvatar(),
    color: saved.color || COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

const app = {
  me: loadMe(), role: null, code: null, pub: null, raw: null, priv: null, seq: -1, host: null, client: null,
  sel: null, recvAt: 0, welcomed: false, lastLog: 0, lastTickSec: -1, roleShownFor: -1, board: null,
  showRole: false, endShown: -1, inGame: false, retry: null, gameHit: -1, lastTurnNo: -1, claimOpen: null, voices: {},
  codeShown: true, resultsView: false,
};

const localize = (raw) => ({ ...raw, players: raw.players.map((p) => (p.bot ? { ...p, name: botName(p.name) } : p)) });

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'tunnel-traitors', kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

function say(msg) {
  let box = $('.lc-toasts');
  if (!box) { box = document.createElement('div'); box.className = 'lc-toasts'; document.body.append(box); }
  const d = document.createElement('div');
  d.className = 'lc-note';
  d.textContent = msg;
  box.append(deco(d));
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 260); }, 2800);
}

function toast(msg, kind = '') {
  say(t(msg));
  if (kind === 'bad') ui('error');
}

let cur = null;
function openSheet(html, { sticky = false, cls = '', onClose } = {}) {
  closeSheet();
  const s = sheet(html, { onClose: () => { if (cur === s) cur = null; onClose?.(); } });
  if (cls) s.el.classList.add(...cls.split(' '));
  deco(s.el);
  s.sticky = sticky;
  const back = s.el.parentElement;
  if (sticky) back.addEventListener('click', (e) => { if (e.target === back) e.stopImmediatePropagation(); }, true);
  cur = s;
  ui('rustle');
  return s;
}
function closeSheet() {
  if (!cur) return;
  const s = cur;
  cur = null;
  s.close();
}
const sheetOpen = () => !!cur;

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (cur) { if (!cur.sticky) closeSheet(); } else clearSel(); }
  if ((e.key === 'r' || e.key === 'R') && !e.repeat && !covered() && !/input|textarea/i.test(e.target.tagName)) rotateSel();
});

function ask(title, body, okLabel, danger = false) {
  return new Promise((resolve) => {
    let done = false;
    const s = openSheet(`<h3>${esc(title)}</h3><p>${body}</p><div class="tt-acts"><button class="lc-btn ghost" data-x="no">${esc(t('cancel'))}</button><button class="lc-btn ${danger ? 'danger' : 'primary'}" data-x="yes">${esc(okLabel)}</button></div>`, {
      onClose: () => { if (!done) resolve(false); },
    });
    s.el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { done = true; closeSheet(); resolve(b.dataset.x === 'yes'); }));
  });
}

function promptText(title, placeholder, maxlen = 140) {
  return new Promise((resolve) => {
    let done = false;
    const s = openSheet(`<h3>${esc(title)}</h3><input id="pIn" class="lc-input" maxlength="${maxlen}" placeholder="${esc(placeholder)}" autocomplete="off"><div class="tt-acts"><button class="lc-btn ghost" data-x="no">${esc(t('cancel'))}</button><button class="lc-btn primary" data-x="yes">${esc(t('send'))}</button></div>`, {
      onClose: () => { if (!done) resolve(null); },
    });
    const input = s.el.querySelector('#pIn');
    setTimeout(() => input.focus(), 50);
    const finish = (ok) => { done = true; const v = input.value.trim(); closeSheet(); resolve(ok && v ? v : null); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(true); });
    s.el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => finish(b.dataset.x === 'yes')));
  });
}

function show(screen) {
  for (const id of ['home', 'lobby', 'game']) {
    const el = document.getElementById(id);
    el.hidden = id !== screen;
  }
  if (screen !== 'game') { document.body.classList.remove('sh-my-turn', 'tt-over'); J.clearSlam(); }
  keepAwake(screen !== 'home');
  setMood(screen === 'game' ? 'play' : 'lobby');
}

const avatar = (p, extra = '') => `<span class="lc-avatar ${extra}" style="--c:${esc(p?.color || '#6b5a48')}">${avSvg(p?.avatar)}</span>`;
const P = (id) => app.pub?.players.find((p) => p.id === id);
const meP = () => P(app.me.key);
const isHost = () => app.role === 'host';
const myTurn = () => app.pub && app.pub.phase === 'play' && app.pub.turn === app.me.key;
const nm = (id) => { const p = P(id); return p ? p.name : t('someone'); };
const claimText = (c) => (P(c.pid)?.bot && c.says ? botLine(c.says, c.goal + 1, c.pid + c.goal) : c.text);

function langLabel() { return getLang() === 'zh' ? 'EN' : '中文'; }

function applyStatic() {
  applyI18n();
  deco($('#home'));
  $$('#lobby .sh-icon, #game .sh-icon, .sh-foot .lc-btn, #lobby [data-t], .tt-dock-btns .lc-btn').forEach(deco);
  $$('[data-langbtn]').forEach((b) => { b.textContent = langLabel(); });
  document.title = t('docTitle');
  $('#heroLogo').setAttribute('aria-label', t('gameName'));
  const hint = $('#installHint');
  if (hint && /iphone|ipad|ipod/i.test(navigator.userAgent)) { hint.textContent = t('iosHint'); $('#installBtn').textContent = t('install'); }
}

function renderHowto() {
  const steps = [ART.knife, ART.d, ART.mag, ART.gold];
  $('#howto').innerHTML = `<h2>${esc(t('howTitle'))}</h2><div class="tt-steps">${steps.map((a, i) => `<div class="tt-step"><span class="art">${a}</span><div><b>${esc(t('how' + (i + 1) + 't'))}</b><small>${esc(t('how' + (i + 1) + 's'))}</small></div></div>`).join('')}</div>`;
}

function renderHome() {
  $('#heroLogo').innerHTML = logo('tunnel-traitors');
  $('#nameIn').value = app.me.name;
  const av = $('#meAv');
  av.style.setProperty('--c', app.me.color);
  av.innerHTML = `${avSvg(app.me.avatar)}<i>${ic('rotate')}</i>`;
  const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code) $('#codeIn').value = code;
  const saved = savedHost();
  $('#resumeBox').hidden = !saved;
  if (saved) $('#resumeCode').textContent = saved.code;
  renderHowto();
}

function openAvatar() {
  openSheet(`<h3>${esc(t('avatarTitle'))}</h3><div class="tt-avgrid">${AVATARS.map((a) => `<button type="button" data-av="${a}" class="${a === avId(app.me.avatar) ? 'on' : ''}">${avSvg(a)}</button>`).join('')}</div><div class="sh-label">${esc(t('colourTitle'))}</div><div class="tt-colors">${COLORS.map((c) => `<button type="button" data-col="${c}" style="background:${c}" class="${c === app.me.color ? 'on' : ''}" aria-label="${c}"></button>`).join('')}</div><div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`);
}

function saveMe() {
  app.me.name = $('#nameIn').value.trim().slice(0, 20);
  store('l', 'tt-me', { name: app.me.name, avatar: app.me.avatar, color: app.me.color });
}

function needName() {
  saveMe();
  if (app.me.name) return true;
  toast('needName', 'bad');
  $('#nameIn').focus();
  J.move($('#nameIn'), 'wobble');
  return false;
}

function setUrl(code) {
  const u = new URL(location.href);
  if (code) u.searchParams.set('room', code);
  else u.searchParams.delete('room');
  u.searchParams.delete('bots');
  history.replaceState(null, '', u);
}

function resetRoomState() {
  app.met = new Set();
  app.seq = -1;
  app.pub = null;
  app.raw = null;
  app.priv = null;
  app.sel = null;
  app.lastLog = 0;
  app.roleShownFor = -1;
  app.endShown = -1;
  app.resultsView = false;
  app.claimOpen = null;
  app.lastTurnNo = -1;
  app.hurryNote = null;
  dropRoleCover();
}

const modes = roomModes({
  app,
  table: '#game',
  who: (p) => [p.await ? p.await.pid : p.turn],
  swap: (id) => {
    app.priv = null;
    app.sel = null;
    app.claimOpen = null;
    app.showRole = false;
    dropRoleCover();
    closeSheet();
    const k = `${app.pub.roundId}:${id}`;
    if (app.met.has(k)) return;
    app.met.add(k);
    setTimeout(() => { if (app.me.key === id && app.pub?.phase === 'play') showRoleCard(t('roleRound', { r: app.pub.round, n: app.pub.settings.rounds })); }, 350);
  },
  create: () => { if (needName()) beginHost(null, true); },
  join: beginJoin,
});

function beginHost(resume, pass) {
  const code = resume ? resume.code : randomCode();
  if (resume) app.me.key = resume.me.key;
  store('s', 'tt-key', app.me.key);
  app.role = 'host';
  modes.begin(pass || !!resume?.s?.pass);
  app.code = code;
  resetRoomState();
  setUrl(code);
  show('lobby');
  app.host = startHost({
    code,
    me: { ...app.me },
    resume,
    local: modes.on,
    bots: Math.min(40, parseInt(params.get('bots') || '0', 10) || 0),
    onUpdate: (pub, priv) => { const prev = app.pub; onPriv(priv); onPub(pub); modes.seen(pub, prev); },
    onFx,
    onReady: () => {},
    onError: () => { toast('netTrouble', 'bad'); },
    onReplaced: () => {
      app.host?.destroy(true);
      app.host = null;
      leaveRoom(true);
      toast('hostMoved', 'bad');
    },
  });
  hit('host', { room: code });
}

function beginJoin(code, screen = false) {
  modes.watch(screen, code);
  app.role = 'client';
  app.code = code;
  resetRoomState();
  app.welcomed = false;
  store('s', 'tt-seat', { code });
  setUrl(code);
  toast(t('joining', { code }));
  const join = () => app.client && app.client.send(modes.joinMsg({ t: 'join', key: app.me.key, tok: app.me.tok, name: app.me.name, avatar: app.me.avatar, color: app.me.color }));
  app.rejoin = join;
  app.client = joinHost(code, {
    onOpen: () => join(),
    onData: (m) => {
      if (!m || !app.client) return;
      if (m.t === 'welcome') {
        if (!app.welcomed) { toast('joined'); ui('success'); hit('join', { room: code }); }
        app.welcomed = true;
        app.seq = -1;
        if (m.spectator) toast('spectate');
        else if (m.wait) toast('waitRound');
      } else if (m.t === 'state') {
        if (m.seq < app.seq && m.seq > 2) return;
        app.seq = m.seq;
        onPub(m.pub);
      } else if (m.t === 'priv') {
        onPriv(m.priv);
        if (app.pub && app.pub.phase !== 'lobby') { renderGame(); maybeShowRole(); maybeClaim(); }
      } else if (m.t === 'fx') {
        onFx(m);
      } else if (m.t === 'rejoin') {
        join();
      } else if (m.t === 'kicked') {
        toast('kicked', 'bad');
        leaveRoom(true);
      } else if (m.t === 'taken' || m.t === 'closed') {
        toast(m.t === 'taken' ? 'seatTaken' : 'mineClosed', 'bad');
        leaveRoom(true);
      } else if (m.t === 'err') {
        if (app.pub?.await?.pid === app.me.key) app.claimOpen = null;
        errToast(m.err);
      }
    },
    onClose: () => { if (app.welcomed) toast('hiccup'); },
    onError: (e) => {
      toast(e.type === 'peer-unavailable' ? t('notFound', { code }) : t('cantConnect'), 'bad');
      leaveRoom(true);
    },
  });
}

const ERRS = { 'tools-broken': 'err_tools', illegal: 'err_illegal', 'bad-target': 'err_target', 'not-your-turn': 'err_turn', 'claim-first': 'err_claim', 'say-something': 'err_say', 'pick-verdict': 'err_verdict' };
function errToast(err) {
  if (ERRS[err]) toast(ERRS[err], 'bad');
}

function leaveRoom(silent) {
  if (app.host) { app.host.destroy(); app.host = null; }
  if (app.client) {
    if (!silent) app.client.send({ t: 'leave' });
    const c = app.client;
    app.client = null;
    setTimeout(() => c.destroy(), 150);
  }
  store('s', 'tt-seat', null);
  modes.end();
  app.role = null;
  resetRoomState();
  setUrl(null);
  closeSheet();
  $('#results').hidden = true;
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

function playCard(extra) {
  const p = app.pub;
  const m = { t: 'act', a: 'play', ctx: p.roundId + ':' + p.turnNo, ...extra };
  const src = document.querySelector(`#hand .tcard[data-id="${extra.id}"]`);
  app.src = src ? { at: performance.now(), rect: app.dropRect || src.getBoundingClientRect(), html: src.outerHTML } : null;
  app.dropRect = null;
  const res = send(m);
  if (res) { errToast(res); J.move(src, 'wobble'); return; }
  clearSel();
  if (app.role === 'client') {
    clearTimeout(app.retry);
    let n = 0;
    const sentAt = app.pub.log.length ? app.pub.log[app.pub.log.length - 1].i : 0;
    const again = () => {
      if (!app.client || !app.pub || app.pub.roundId + ':' + app.pub.turnNo !== m.ctx || n++ >= 3) return;
      if (app.pub.await || app.pub.log.some((e) => e.i > sentAt && e.pid === app.me.key)) return;
      app.client.send(m);
      app.retry = setTimeout(again, 2500);
    };
    app.retry = setTimeout(again, 2500);
  }
}

function onPriv(priv) {
  const prev = app.priv;
  app.priv = priv;
  if (app.sel && !priv.hand.some((c) => c.id === app.sel.id)) app.sel = null;
  if (prev && priv.rid === prev.rid && priv.role !== prev.role && priv.role) {
    sfx.reveal();
    showRoleCard(t('roleSwapped'));
  }
  if (prev && priv.rid === prev.rid) {
    for (const [pid, role] of Object.entries(priv.intel)) {
      if (prev.intel[pid] !== role) {
        openSheet(`<div class="tt-rolewrap tt-intel role-${role}"><h3>${esc(t('intelTitle'))}</h3><p>${esc(t('intelBody', { name: nm(pid) }))}</p><div class="tt-rolecard on"><div class="flip"><div class="face back"></div><div class="face front">${roleScene(role)}<div class="rname">${esc(roleName(role))}</div></div></div></div><div class="rtell"><p class="rdesc">${esc(roleDesc(role))}</p></div><div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('intelOk'))}</button></div></div>`, { cls: 'tt-rolesheet' }).el.parentElement.classList.add('tt-roleback', 'lit', role === 'traitor' ? 'evil' : 'good');
      }
    }
    for (const gi of Object.keys(priv.peeks)) if (prev.peeks[gi] === undefined) { sfx.scan(); app.board?.scan(gi); }
  }
}

function onPub(raw) {
  const prev = app.pub;
  app.raw = raw;
  const pub = localize(raw);
  app.pub = pub;
  app.recvAt = performance.now();
  if (pub.hurried && (pub.await ? pub.await.pid : pub.turn) === app.me.key && app.hurryNote !== pub.hurried) { app.hurryNote = pub.hurried; say(st('hurry_you')); ui('error'); }
  if (pub.phase !== 'play') dropRoleCover();
  else if (prev && prev.phase === 'end' && cur && cur.el.classList.contains('tt-resultsheet')) closeSheet();
  if (pub.phase === 'lobby') {
    app.inGame = false;
    app.resultsView = false;
    $('#results').hidden = true;
    document.body.classList.remove('tt-over');
    if (cur && cur.el.classList.contains('tt-resultsheet')) closeSheet();
    show('lobby');
    renderLobby();
    return;
  }
  app.inGame = true;
  const firstView = !prev || prev.phase === 'lobby';
  show('game');
  if (firstView) {
    app.lastLog = pub.log.length ? pub.log[pub.log.length - 1].i : 0;
    sideLog(null);
    pub.log.slice(-40).forEach((e) => { const line = logLine(e); if (line) sideLog(e.a, line); });
  }
  if (prev && prev.phase === 'over' && pub.phase === 'play') { app.resultsView = false; $('#results').hidden = true; document.body.classList.remove('tt-over'); }
  if (prev && prev.phase !== 'lobby') {
    const known = new Set(prev.players.map((x) => x.id));
    for (const x of pub.players) {
      if (known.has(x.id) || x.id === app.me.key) continue;
      toast(t(x.spectator ? 'watching' : 'joinedMine', { who: x.name }));
    }
  }
  renderGame();
  const fresh = pub.log.filter((e) => e.i > app.lastLog);
  if (fresh.length) app.lastLog = fresh[fresh.length - 1].i;
  if (fresh.length > 12) fresh.splice(0, fresh.length - 12);
  fresh.forEach((e) => { if (e.a === 'place') { const el = app.board.tileAt(e.x, e.y); if (el) app.board.hold(el); } });
  fresh.forEach((e, i) => setTimeout(() => animateLog(e), i * 120));
  if (pub.phase === 'play' && pub.turn === app.me.key && app.lastTurnNo !== pub.turnNo) {
    sfx.turn();
    if (!sheetOpen()) callTurn();
    try { navigator.vibrate?.([20, 40, 20]); } catch { /* not supported */ }
  }
  if (app.lastTurnNo !== pub.turnNo) requestAnimationFrame(() => $('#players .pl.turn')?.scrollIntoView({ block: 'nearest' }));
  app.lastTurnNo = pub.turnNo;
  maybeShowRole();
  maybeClaim();
  if ((pub.phase === 'end' || pub.phase === 'over') && app.endShown !== pub.roundId) {
    app.endShown = pub.roundId;
    const goldHit = fresh.some((e) => e.a === 'reveal' && e.gold);
    setTimeout(() => roundOver(), goldHit ? 2300 : 700);
  }
  const nearGold = pub.phase === 'play' && (pub.goals.some((g) => g.open) || pub.deck < pub.order.length);
  setMood(pub.phase === 'play' ? (nearGold ? 'tension' : 'play') : pub.phase === 'over' ? 'victory' : 'play');
  setHeat(pub.phase === 'play' ? heatOf(pub) : 0);
}

function heatOf(pub) {
  const gx = Math.max(1, ...pub.goals.map((g) => g.x));
  const far = Math.max(0, ...pub.board.map(([k]) => Number(k.split(',')[0]))) / gx;
  const dry = pub.deck < pub.order.length * 2 ? 1 - pub.deck / Math.max(1, pub.order.length * 2) : 0;
  return Math.min(1, Math.max(dry, (far - 0.35) * 1.2, 0));
}

let roleCover = null;
function dropRoleCover() { roleCover?.remove(); roleCover = null; }
const veiled = () => modes.on && app.pub?.phase === 'play' && !app.met.has(`${app.pub.roundId}:${app.me.key}`);
function passRole() {
  const pub = app.pub;
  const k = `${pub.roundId}:${app.me.key}`;
  const p = P(app.me.key);
  if (roleCover || !p || (pub.await ? pub.await.pid : pub.turn) !== p.id || !veiled()) return;
  app.showRole = false;
  roleCover = coverUp(document.body, { name: p.name, avatar: avatar(p), onTake: () => { app.met.add(k); dropRoleCover(); renderGame(); showRoleCard(t('roleRound', { r: app.pub.round, n: app.pub.settings.rounds })); } });
}

function maybeShowRole() {
  const pub = app.pub;
  if (modes.on) {
    if (pub?.phase === 'play' && app.priv?.rid === pub.roundId && app.priv.role) passRole();
    return;
  }
  if (!pub || pub.phase !== 'play' || app.roleShownFor === pub.roundId || !app.priv || app.priv.rid !== pub.roundId || !app.priv.role) return;
  app.roleShownFor = pub.roundId;
  app.met.add(`${pub.roundId}:${app.me.key}`);
  setTimeout(() => showRoleCard(t('roleRound', { r: pub.round, n: pub.settings.rounds })), 350);
}

function maybeClaim() {
  const pub = app.pub;
  if (!pub || pub.phase !== 'play' || !pub.await || pub.await.pid !== app.me.key) return;
  if (cur || app.claimOpen === pub.roundId + ':' + pub.turnNo) return;
  if (!app.priv || app.priv.rid !== pub.roundId || app.priv.peeks[pub.await.goal] === undefined) return;
  openClaim();
}

function openClaim() {
  const pub = app.pub;
  const a = pub.await;
  app.claimOpen = pub.roundId + ':' + pub.turnNo;
  const gi = a.goal;
  const n = gi + 1;
  const saw = app.priv?.peeks?.[gi];
  const st = { says: null, voice: null, rec: null, sent: false };
  const s = openSheet(`<div class="tt-claim">
      <div class="head"><div class="tile-s">${tileSvg(saw ? 'gold' : 'rockL')}</div>
        <div><h3>${esc(t('claimTitle', { n }))}</h3><p>${esc(t('claimSaw'))} <span class="saw">${esc(saw ? t('cbGold') : t('cbRock'))}</span></p><p class="req">${esc(t('claimHint'))}</p></div></div>
      <div class="sh-seg"><button data-says="gold">${esc(t('claimGold'))}</button><button data-says="rock">${esc(t('claimRock'))}</button></div>
      <div class="quick" id="cQuick"></div>
      <div class="inrow"><input id="cText" class="lc-input" maxlength="160" placeholder="${esc(t('claimPh'))}" autocomplete="off"><button class="lc-btn ghost mic" id="cMic" type="button">${ic('mic')}</button></div>
      <div class="vrow" id="cVoice" hidden><button class="lc-btn small ghost" id="cPlay" type="button">${esc(t('claimPlay'))}</button><span id="cVLen"></span><button class="lc-btn small danger" id="cDel" type="button">${esc(t('claimDel'))}</button></div>
      <p class="req">${esc(t('claimReq'))} <span id="cLeft"></span></p>
      <div class="tt-acts"><button class="lc-btn primary big" id="cSend" disabled>${esc(t('claimSend'))}</button></div>
    </div>`, { sticky: true, cls: 'tt-claimsheet', onClose: () => { if (!st.sent) app.claimOpen = null; } });
  const card = s.el;
  const text = card.querySelector('#cText');
  const sendBtn = card.querySelector('#cSend');
  const mic = card.querySelector('#cMic');
  const ok = () => { sendBtn.disabled = !st.says || (text.value.trim().length < 2 && !st.voice); };
  const quick = () => {
    card.querySelector('#cQuick').innerHTML = st.says ? quickLines(st.says, n).map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('') : '';
  };
  card.querySelectorAll('[data-says]').forEach((b) => b.addEventListener('click', () => {
    st.says = b.dataset.says;
    card.querySelectorAll('[data-says]').forEach((x) => x.classList.toggle('on', x === b));
    sfx.select();
    quick();
    ok();
  }));
  card.querySelector('#cQuick').addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]');
    if (!q) return;
    text.value = q.dataset.q;
    ok();
  });
  text.addEventListener('input', ok);
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !sendBtn.disabled) sendBtn.click(); });
  const stopRec = () => { if (st.rec && st.rec.state === 'recording') st.rec.stop(); };
  mic.addEventListener('click', async () => {
    if (st.rec && st.rec.state === 'recording') { stopRec(); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('voiceNo', 'bad'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('micBlocked', 'bad'); return; }
    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find((x) => MediaRecorder.isTypeSupported?.(x)) || '';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 });
    const chunks = [];
    const t0 = Date.now();
    st.rec = rec;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const tick = setInterval(() => { mic.textContent = `${Math.ceil((Date.now() - t0) / 1000)}`; }, 250);
    const cap = setTimeout(stopRec, 12000);
    rec.onstop = () => {
      clearInterval(tick);
      clearTimeout(cap);
      stream.getTracks().forEach((x) => x.stop());
      mic.innerHTML = ic('mic');
      mic.classList.remove('rec');
      const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
      const fr = new FileReader();
      fr.onload = () => {
        st.voice = String(fr.result);
        if (st.voice.length > 215000) { st.voice = null; toast('voiceLong', 'bad'); }
        card.querySelector('#cVoice').hidden = !st.voice;
        card.querySelector('#cVLen').textContent = st.voice ? t('claimVoiceLen', { s: ((Date.now() - t0) / 1000).toFixed(1) }) : '';
        ok();
      };
      fr.readAsDataURL(blob);
    };
    rec.start();
    mic.classList.add('rec');
    sfx.click();
  });
  card.querySelector('#cPlay').addEventListener('click', () => { if (st.voice) playClip(st.voice, 15000); });
  card.querySelector('#cDel').addEventListener('click', () => { st.voice = null; card.querySelector('#cVoice').hidden = true; ok(); });
  const left = setInterval(() => {
    if (!document.body.contains(card) || !app.pub?.await || app.pub.await.pid !== app.me.key) {
      clearInterval(left);
      stopRec();
      if (!st.sent && cur === s) closeSheet();
      return;
    }
    const rem = Math.max(0, app.pub.left - (performance.now() - app.recvAt));
    const el = card.querySelector('#cLeft');
    if (el) el.textContent = rem ? t('claimLeft', { s: Math.ceil(rem / 1000) }) : '';
  }, 300);
  sendBtn.addEventListener('click', () => {
    if (sendBtn.disabled) return;
    st.sent = true;
    clearInterval(left);
    stopRec();
    const p = app.pub;
    const m = { t: 'act', a: 'claim', ctx: p.roundId + ':' + p.turnNo, says: st.says, text: text.value.trim(), voice: st.voice || undefined };
    closeSheet();
    ui('stamp');
    const res = send(m);
    if (res) { toast('err_claimFail', 'bad'); app.claimOpen = null; return; }
    if (app.role === 'client') {
      let n2 = 0;
      const again = () => { if (!app.client || !app.pub?.await || app.pub.await.pid !== app.me.key || app.pub.roundId + ':' + app.pub.turnNo !== m.ctx) return; if (n2++ >= 3) { app.claimOpen = null; return; } app.client.send(m); setTimeout(again, 3000); };
      setTimeout(again, 3000);
    }
  });
  if (window.matchMedia('(pointer: fine)').matches) setTimeout(() => text.focus(), 150);
}

function claimBubble(e) {
  if (app.resultsView || app.pub?.phase !== 'play') return;
  const g = app.pub?.goals?.[e.goal];
  const c = g && app.board ? app.board.screenOf(g.x, g.y) : null;
  const p = P(e.pid);
  if (!p) return;
  const b = document.createElement('div');
  b.className = 'tt-bubble ' + (e.auto ? 'silent' : e.says);
  const verdict = e.auto ? t('cbSilent') : e.says === 'gold' ? t('cbGold') : t('cbRock');
  const text = e.auto ? '' : claimText(e);
  b.innerHTML = `<div class="h">${avatar(p)}<b>${esc(p.name)}</b><span class="v">${esc(verdict)}</span><span class="n">${esc(t('cbVein', { n: e.goal + 1 }))}</span></div>${text ? `<div class="tx">“${esc(text)}”</div>` : ''}${e.voice ? `<button data-voice="${esc(e.pid)}:${e.goal}">${esc(t('cbPlay'))}</button>` : ''}`;
  deco(b);
  document.body.append(b);
  const w = b.offsetWidth, h = b.offsetHeight;
  const x = c ? Math.max(10, Math.min(innerWidth - w - 10, c.x - w - c.size * 0.6)) : (innerWidth - w) / 2;
  const y = c ? Math.max(70, Math.min(innerHeight - h - 180, c.y - h / 2)) : innerHeight * 0.3;
  b.style.left = x + 'px';
  b.style.top = y + 'px';
  if (c) {
    J.wave(c, { color: e.auto ? '#6b5a48' : e.says === 'gold' ? '#f0b44c' : '#8d949b', size: c.size * 1.2 });
    if (!e.auto) J.stream(b, c, { n: 5, kind: e.says === 'gold' ? 'coin' : 'shard', color: e.says === 'gold' ? '#d9a13f' : '#5d646b', size: 11, dur: 420, arc: 50 });
  }
  const life = e.voice ? 9000 : 6500;
  setTimeout(() => b.classList.add('out'), life);
  setTimeout(() => b.remove(), life + 500);
}

function playVoice(k) {
  const data = app.voices[k];
  if (!data) return;
  playClip(data, 15000, () => toast('tapVoice'));
}

function showRoleCard(sub) {
  const role = app.priv?.role;
  if (!role) return;
  const pub = app.pub;
  const inPlay = pub.rolesInPlay;
  const evil = role === 'traitor';
  const s = openSheet(`<div class="tt-rolewrap role-${role}">
      <p class="sh-fine">${esc(sub)}</p>
      <div class="tt-rolecard" id="roleCard"><div class="flip">
        <div class="face back"><i class="bk"></i><b>${esc(t('roleBack'))}</b></div>
        <div class="face front">${roleScene(role)}<div class="rname">${esc(roleName(role))}</div></div>
      </div></div>
      <div class="rtell"><p class="rdesc">${esc(roleDesc(role))}</p>
      <p class="sh-fine">${inPlay ? esc(t('roleHidden', { t: inPlay.traitors, n: pub.order.length })) : ''}</p></div>
      <div class="tt-acts"><button class="lc-btn primary big" data-close>${esc(t('roleGo'))}</button></div>
    </div>`, { cls: 'tt-rolesheet ' + (evil ? 'evil' : 'good') });
  s.el.parentElement.classList.add('tt-roleback', evil ? 'evil' : 'good');
  sfx.reveal();
  const rc = s.el.querySelector('#roleCard');
  setTimeout(() => {
    if (!rc.isConnected) return;
    rc.classList.add('on');
    s.el.parentElement.classList.add('lit');
    sfx.flip();
    setTimeout(() => {
      if (!rc.isConnected) return;
      const col = getComputedStyle(rc).getPropertyValue('--rc').trim() || '#e0893c';
      const r = rc.getBoundingClientRect();
      if (evil) {
        const at = { x: r.left + r.width * 0.54, y: r.top + r.height * 0.64 };
        sfx.stab();
        J.shake(0.5, rc);
        J.sparks(at, { n: 16, color: '#ff6a52', speed: 12 });
        J.burst(at, { n: 14, colors: ['#8f1710', '#3a0705'], kinds: ['shard'], speed: 9, size: 6, gravity: 0.5 });
        J.smoke(rc, { n: 12, color: '#4a0d0a', size: 90, speed: 5, life: 110 });
      } else {
        sfx.lantern();
        J.wave(rc, { color: col, size: 250, width: 12, life: 44 });
        J.burst({ x: r.left + r.width / 2, y: r.bottom }, { n: 26, colors: [col, '#ffd9a0'], kinds: ['ember'], speed: 6, size: 6, life: 120, gravity: -0.05, cone: Math.PI * 0.9 });
      }
    }, calm() ? 0 : evil ? 560 : 420);
  }, calm() ? 0 : 620);
}

function callTurn() {
  J.move($('.tt-game .sh-turn-strip'), 'pop');
  $$('#hand .tcard').forEach((x, i) => J.move(x, 'pop', { ms: 300, delay: i * 35 }));
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const isPhoneUi = () => window.matchMedia('(max-width: 820px), (orientation: landscape) and (max-height: 560px)').matches;

async function roundOver() {
  const pub = app.pub;
  const res = pub?.result;
  if (!res) return;
  if (res.roles) {
    const trs = pub.order.filter((id) => res.roles[id] === 'traitor').map(P).filter(Boolean);
    sfx.sting();
    app.board?.gutter(0.28, 2200);
    J.shake(0.6);
    trs.forEach((p, i) => setTimeout(() => {
      const row = rowCenter(p.id);
      if (!row) return;
      J.move(rowOf(p.id), 'hit');
      J.burst(row, { n: 12, colors: ['#8f1710', '#2a0c09'], kinds: ['shard'], size: 7 });
    }, 300 + i * 90));
    J.slam(trs.length ? t('revealTitle') : t('revealNone'), {
      color: '#c8362f', ms: 1500, sub: trs.length > 6 ? t('revealMore', { n: trs.length }) : trs.map((p) => p.name).join(', '),
      art: trs.length ? `<div class="tt-tr-list n${Math.min(6, trs.length)}">${trs.slice(0, 6).map((p) => `<span>${avatar(p)}<i>${ART.knife}</i></span>`).join('')}</div>` : ART.d,
    });
    await wait(1650);
  }
  if (!app.pub || app.pub.roundId !== pub.roundId) return;
  if (app.pub.phase === 'over') showFinal();
  else showResult();
}

function resultRows(res) {
  const pub = app.pub;
  return pub.order.map((id) => {
    const p = P(id);
    if (!p) return '';
    const role = res.roles?.[id];
    const got = res.pay[id] || 0;
    return `<div class="tt-rrow ${id === app.me.key ? 'me' : ''}">${avatar(p)}<div class="nm">${esc(p.name)}${role ? `<small class="role-${role}"><i class="tart">${ROLE_ART[role]}</i> ${esc(roleName(role))}</small>` : ''}</div><div class="got ${got ? 'yes' : ''}">${got ? '+' + got + ' 💰' : '—'}</div><div class="tot">${p.gold}</div></div>`;
  }).join('');
}

function whyLine(res) {
  const dig = res.side === 'dig';
  return res.why === 'gold' ? (dig ? t('whyGold', { name: nm(res.finder) }) : t('whyGoldBad')) : res.why === 'abandon' ? t('whyAbandon') : t('whyEmpty');
}

function showResult() {
  const pub = app.pub;
  const res = pub.result;
  if (!res || pub.phase !== 'end') return;
  const dig = res.side === 'dig';
  const thefts = (res.thefts || []).map((x) => `<li>${esc(t('theft', { by: nm(x.by), from: nm(x.from) }))}</li>`).join('');
  const s = openSheet(`<div class="tt-res-head ${dig ? 'dig' : 'trt'}"><h3>${esc(dig ? t('resDig') : t('resTrt'))}</h3><p>${esc(whyLine(res))}</p>
      ${res.crewsOk ? `<p class="sh-fine">${esc(t('crews', { a: t(res.crewsOk.a ? 'crewOk' : 'crewNo'), c: t(res.crewsOk.c ? 'crewOk' : 'crewNo') }))}</p>` : ''}
      ${res.roles ? '' : `<p class="sh-fine">${esc(t('revealHidden'))}</p>`}</div>
      <div class="tt-rlist"><div class="tt-rrow head"><span></span><span>${esc(t('colMiner'))}</span><span>${esc(t('colRound'))}</span><span>${esc(t('colTotal'))}</span></div>${resultRows(res)}</div>
      ${thefts ? `<ul class="tt-thefts">${thefts}</ul>` : ''}
      <p class="tt-next" id="nextIn">${esc(t('nextSoon'))}</p>
      <div class="tt-acts">${isHost() ? `<button class="lc-btn primary" data-action="next">${esc(t('nextNow'))}</button>` : ''}<button class="lc-btn ghost" data-close>${esc(t('seeBoard'))}</button></div>`, { cls: 'tt-resultsheet' });
  s.el.querySelectorAll('.tt-rrow:not(.head)').forEach((r, i) => { r.style.animationDelay = i * 35 + 'ms'; });
  const meGot = res.pay[app.me.key] || 0;
  if (dig) { sfx.gold(); J.burst(s.el, { n: 40, kinds: ['leaf', 'ember', 'star'], colors: ['#d9a13f', '#ffe39a'], speed: 15, size: 8, life: 90, cone: Math.PI }); } else { sfx.fail(); J.smoke(s.el, { n: 20, size: 110, color: '#5e0f0a', speed: 7, life: 90 }); }
  if (meGot) setTimeout(() => {
    const mine = s.el.querySelector('.tt-rrow.me .tot');
    if (!mine) return;
    J.stream({ x: innerWidth / 2, y: innerHeight * 0.2 }, mine, { n: Math.min(12, 3 + meGot * 2), onHit: () => { sfx.coin(); J.move(mine, 'pop', { ms: 200 }); } });
    J.word(mine, `+${meGot}`, { color: '#f0b44c', size: 38 });
  }, 500);
  updateResultTimer();
}

function showFinal() {
  const pub = app.pub;
  if (!pub || pub.phase !== 'over') return;
  app.resultsView = true;
  $$('.tt-bubble, .tt-chatb').forEach((x) => x.classList.add('out'));
  document.body.classList.add('tt-over');
  closeSheet();
  renderFinal();
  sfx.fanfare();
  setTimeout(() => {
    const top = $('#results .p1');
    if (!top || $('#results').hidden) return;
    J.move(top.querySelector('.lc-avatar'), 'thud');
    J.wave(top, { color: '#f0b44c', size: 260, width: 14 });
    J.toys(top, { n: isPhoneUi() ? 30 : 60 });
    J.fireworks(isPhoneUi() ? 2 : 4);
  }, 1650);
}

function heroLine(pod) {
  const tied = pod.filter((x) => x.gold === pod[0].gold).map((x) => P(x.id).name);
  if (tied.length < 2) return t('heroWin', { name: tied[0] });
  const sep = getLang() === 'zh' ? '、' : ', ';
  return t('heroTie', { name: tied.slice(0, 3).join(sep) + (tied.length > 3 ? ` +${tied.length - 3}` : '') });
}

function renderFinal() {
  const pub = app.pub;
  const res = pub.result;
  const pod = (pub.podium || []).filter((x) => P(x.id));
  const top = pod.slice(0, 3);
  const cell = (x, rank) => {
    if (!x) return '';
    const p = P(x.id);
    return `<div class="pd p${rank}">${rank === 1 ? `<span class="crown">${ic('crown')}</span>` : ''}${avatar(p)}<span class="nm">${esc(p.name)}</span><span class="g">${esc(t('goldN', { n: x.gold }))}</span><div class="blk">${rank}</div></div>`;
  };
  const win = top[0] ? P(top[0].id) : null;
  const list = pod.map((x, i) => {
    const p = P(x.id);
    const role = res?.roles?.[x.id];
    return `<div class="tt-rrow ${x.id === app.me.key ? 'me' : ''}" style="animation-delay:${i * 35}ms">${avatar(p)}<div class="nm">${i + 1}. ${esc(p.name)}${role ? `<small class="role-${role}"><i class="tart">${ROLE_ART[role]}</i> ${esc(roleName(role))}</small>` : ''}</div><div class="got ${res?.pay[x.id] ? 'yes' : ''}">${res?.pay[x.id] ? '+' + res.pay[x.id] : ''}</div><div class="tot">${x.gold}</div></div>`;
  }).join('');
  const html = `<div class="sh-results">
    <div class="lc-podium">${cell(top[1], 2)}${cell(top[0], 1)}${cell(top[2], 3)}</div>
    <div class="sh-hero"><h2>${esc(win ? heroLine(pod) : t('noScores'))}</h2>${win ? `<p>${esc(t(pub.settings.rounds === 1 ? 'heroSub1' : 'heroSub', { g: top[0].gold, r: pub.settings.rounds }))}</p>` : ''}${res ? `<p>${esc(res.side === 'dig' ? t('resDig') : t('resTrt'))} · ${esc(whyLine(res))}</p>` : ''}</div>
    <div class="lc-card sh-panel"><h3>${esc(t('resultsTitle'))}</h3><div class="tt-rlist">${list}</div>
      <div class="tt-hist">${(pub.hist || []).map((h) => `<span>${h.round}. ${h.side === 'dig' ? '💰 ' + esc(t('histDig')) : '🗡️ ' + esc(t('histTrt'))}</span>`).join('')}</div></div>
    <div class="sh-actions">${isHost() ? `<button class="lc-btn primary big" data-action="again">${esc(t('playAgain'))}</button><button class="lc-btn ghost big" data-action="tolobby">${esc(t('backLobby'))}</button>` : `<div class="sh-now idle">${esc(t('waitNext'))}</div>`}</div>
    <p class="sh-fine"><button class="sh-link" data-action="seeboard">${esc(t('seeBoard'))}</button></p>
  </div>`;
  const el = $('#results');
  el.hidden = false;
  if (setHtml(el, html)) deco(el);
}

function updateResultTimer() {
  const el = document.getElementById('nextIn');
  if (!el || !app.pub || app.pub.phase !== 'end') return;
  if (!app.pub.left) { el.textContent = t('previewFew'); return; }
  const rem = Math.max(0, app.pub.left - (performance.now() - app.recvAt));
  el.textContent = t('nextIn', { r: app.pub.round + 1, n: app.pub.settings.rounds, s: Math.ceil(rem / 1000) });
}

function logLine(e) {
  const who = esc(nm(e.pid));
  const tgt = e.target ? esc(nm(e.target)) : '';
  const tool = e.tool ? `${R.TOOL_ICON[e.tool]} ${esc(toolName(e.tool))}` : '';
  const n = e.goal + 1;
  switch (e.a) {
    case 'place': return t('l_place', { who, card: esc(cardName(e.k, R.CARDS)) });
    case 'discard': return t('l_discard', { who });
    case 'break': return t('l_break', { who, tgt, tool });
    case 'fix': return e.pid === e.target ? t('l_fixSelf', { who, tool }) : t('l_fix', { who, tgt, tool });
    case 'cave': return t('l_cave', { who });
    case 'dyn': return t('l_dyn', { who });
    case 'survey': return t('l_survey', { who, n });
    case 'claim': {
      if (e.auto) return t('l_claimSilent', { who, n });
      const txt = claimText(e);
      return t('l_claim', { who, n, v: e.says === 'gold' ? t('cbGold') : t('cbRock') }) + (txt ? ` · “${esc(txt)}”` : '') + (e.voice ? ' 🎙️' : '');
    }
    case 'reveal': return e.gold ? t('l_revealGold', { n }) : t('l_revealRock', { n });
    case 'pick': return t('l_pick', { who });
    case 'handsoff': return t('l_handsoff', { who, tgt });
    case 'shack': return t('l_shack', { who, tgt });
    case 'free': return t('l_free', { who, tgt });
    case 'interro': return t('l_interro', { who, tgt });
    case 'badge': return e.pid === e.target ? t('l_badgeSelf', { who }) : t('l_badge', { who, tgt });
    case 'hswap': return t('l_hswap', { who, tgt });
    case 'flood': return t('l_flood', { who });
    case 'pump': return t('l_pump', { who });
    case 'bats': return t('l_bats', { who, tgt });
    case 'round': return t('l_round', { r: e.round });
    case 'enter': return t('l_enter', { a: who });
    case 'end': return e.side === 'dig' ? t('l_endDig') : t('l_endTrt');
    default: return '';
  }
}

function feed(e) {
  const line = logLine(e);
  if (!line) return;
  const box = $('#feed');
  const d = document.createElement('div');
  d.className = 'fl ' + e.a;
  d.innerHTML = line;
  deco(d);
  box.append(d);
  while (box.children.length > 4) box.firstElementChild.remove();
  sideLog(e.a, line);
  setTimeout(() => d.classList.add('out'), 7000);
  setTimeout(() => d.remove(), 7600);
}

const sideLines = [];
function sideLog(cls, html) {
  if (cls === null) sideLines.length = 0;
  else { sideLines.push({ cls, html }); if (sideLines.length > 80) sideLines.shift(); }
  const box = $('#sideLog');
  if (!box) return;
  box.innerHTML = '';
  box.innerHTML = sideLines.length ? [...sideLines].reverse().map((l) => `<div class="fl ${esc(l.cls || '')}">${l.html}</div>`).join('') : `<p class="sh-fine">${esc(t('logEmpty'))}</p>`;
  deco(box);
}

function sideTitles() {
  $('#sideLogH').textContent = t('logTitle');
  $('#sideChatH').textContent = st('ch_title');
}

const rowOf = (pid) => document.querySelector(`.pl[data-pid="${CSS.escape(pid || '')}"]`);
const rowCenter = (pid) => {
  const row = rowOf(pid);
  if (!row || !row.offsetParent) return null;
  const c = center(row.querySelector('.lc-avatar') || row);
  return c.x > 0 && c.x < innerWidth && c.y > 0 && c.y < innerHeight ? c : null;
};
const seatOf = (pid) => {
  const row = rowCenter(pid);
  if (row) return row;
  if (pid === app.me.key) return center($('#roleChip').hidden ? $('#hand') : $('#roleChip'));
  const strip = $('#turnStrip');
  return strip.offsetParent ? center(strip) : { x: innerWidth / 2, y: 60 };
};

function stand(pid) {
  const row = rowCenter(pid);
  if (row) return row;
  const p = P(pid);
  const box = $('#board').getBoundingClientRect();
  const at = { x: box.left + box.width / 2, y: box.top + box.height * 0.36 };
  if (!p) return at;
  $('.fx-stand')?.remove();
  const d = document.createElement('div');
  d.className = 'fx-stand';
  d.innerHTML = `${avatar(p)}<b>${esc(p.name)}</b>`;
  d.style.left = at.x + 'px';
  d.style.top = at.y + 'px';
  document.body.append(d);
  d.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.1, offset: 0.12 }, { opacity: 1, scale: 1, offset: 0.85 }, { opacity: 0, scale: 0.8 }], { duration: 1500, easing: 'ease-out' }).onfinish = () => d.remove();
  return at;
}
const actChip = (k) => { const a = actionArt(k); return `<div class="fx-act ${a.tone}"><span>${a.icon}</span></div>`; };

function animateLog(e) {
  feed(e);
  const b = app.board;
  if (!b) return;
  const at = (x, y) => b.screenOf(x, y);
  const mine = e.pid === app.me.key && app.src && performance.now() - app.src.at < 5000 ? app.src : null;
  const from = mine ? mine.rect : e.pid ? seatOf(e.pid) : null;
  if (mine && e.a !== 'claim' && e.a !== 'reveal') app.src = null;
  const send = (k, to, onLand, opt = {}) => {
    sfx.throwCard();
    J.fly(actChip(k), from, to, { dur: 340, spin: 14, flip: 360, scale: 0.9, onLand, ...opt });
  };
  const deck = center($('#phaseSub'));
  switch (e.a) {
    case 'place': {
      b.ensureVisible(e.x, e.y);
      const c = at(e.x, e.y);
      const el = b.tileAt(e.x, e.y);
      if (!c || !el) { if (el) el.style.visibility = ''; sfx.dig(); break; }
      const land = () => { sfx.dig(); b.slam(e.x, e.y); J.shake(0.24); };
      if (calm()) { el.style.visibility = ''; sfx.dig(); break; }
      sfx.throwCard();
      const s = Math.round(c.size);
      J.fly(`<div class="fx-tile" style="width:${s}px;height:${s}px">${el.innerHTML}</div>`, from, c, { dur: mine ? 260 : 360, from: mine ? 1.2 : 0.4, scale: 1, spin: mine ? 0 : 8, flip: mine ? 0 : 360, arc: 90, onLand: land });
      setTimeout(() => { el.style.visibility = ''; }, 900);
      break;
    }
    case 'discard':
      sfx.throwCard();
      J.fly('<div class="fx-back"></div>', from, deck, { dur: 420, spin: -300, scale: 0.35, onLand: () => { sfx.select(); J.move($('#phaseSub'), 'pop'); } });
      break;
    case 'break': {
      const to = stand(e.target);
      send(e.k || 'brk-' + e.tool, to, () => {
        if (e.tool === 'l') sfx.shatter(); else sfx.smash();
        J.shake(e.target === app.me.key ? 0.6 : 0.3);
        if (e.target === app.me.key) { J.flash('#7a120c', 0.45); b.gutter(0.45, 1000); }
        J.move(rowOf(e.target), 'hit');
        J.sparks(to, { n: 26, color: e.tool === 'l' ? '#ffb45e' : '#dfe6ea', speed: 15 });
        J.burst(to, { n: 20, kinds: ['shard'], colors: e.tool === 'l' ? ['#e9d2a8', '#b98a52', '#5a4028'] : ['#a9b2b8', '#6d4526', '#3a2413'], speed: 13, size: 8, gravity: 0.5 });
        J.smoke(to, { n: 8, color: '#3a2f27', size: 40 });
        J.wave(to, { color: '#c8362f', size: 120, width: 9 });
        J.word(to, t('fxBroken', { tool: toolName(e.tool) }), { color: '#e8604e', size: 28 });
      });
      break;
    }
    case 'fix': {
      const to = stand(e.target);
      send(e.k || 'fix-' + e.tool, to, () => {
        sfx.fix();
        J.move(rowOf(e.target), 'pop');
        J.wave(to, { color: '#c9a06a', size: 130, width: 9 });
        J.burst(to, { n: 18, kinds: ['ember'], colors: ['#ffb45e', '#e0893c'], speed: 8, size: 7 });
        J.word(to, t('fxFixed', { tool: toolName(e.tool) }), { color: '#d9c39a', size: 28 });
      });
      break;
    }
    case 'cave': {
      const c = at(e.x, e.y);
      if (!c) { sfx.rumble(); break; }
      send('cave', c, () => {
        sfx.rumble();
        b.crack(e.x, e.y, true);
        J.shake(1);
        b.gutter(0.3, 1500);
        J.burst({ x: c.x, y: c.y - c.size * 2.4 }, { n: 34, kinds: ['shard'], colors: ['#4c4238', '#2a231d', '#17130f', '#6b5a48'], speed: 4, gravity: 0.85, size: 17, life: 74, floor: c.y + c.size * 0.4 });
        J.burst(c, { n: 18, kinds: ['shard'], colors: ['#6d4526', '#3a2413'], speed: 13, size: 10, gravity: 0.6, delay: 120 });
        J.smoke(c, { n: 26, color: '#6b5a48', size: 80, speed: 7, life: 110 });
        setTimeout(() => J.smoke(c, { n: 14, color: '#3a3029', size: 120, speed: 5, life: 130 }), 180);
        J.word(c, strip(t('fxCave')), { color: '#e0893c', size: 44, ms: 1500, rise: 20 });
      }, { dur: 260 });
      break;
    }
    case 'dyn': {
      const c = at(e.x, e.y);
      if (!c) { sfx.boom(); break; }
      send('dyn', c, () => {
        sfx.boom();
        b.crack(e.x, e.y, true);
        J.boom(c, { color: '#ff7a2c', power: 1.4 });
        b.gutter(0.35, 1800);
        J.slam(strip(t('fxBoom')), { art: ART.dyn, color: '#ff7a1c', ms: 900, sub: nm(e.pid) });
      }, { dur: 300, spin: 540, flip: 0 });
      break;
    }
    case 'flood': case 'pump': {
      const c = at(e.x, e.y);
      if (!c) { sfx.splash(); break; }
      send(e.a, c, () => {
        sfx.splash();
        J.wave(c, { color: '#6fa9bd', size: c.size * 1.6, squash: 0.6, width: 10 });
        J.burst(c, { n: 24, kinds: ['ember'], colors: ['#3f7f96', '#a9d6e4'], speed: 10, size: 7, gravity: 0.7, cone: Math.PI });
      });
      break;
    }
    case 'survey': {
      const g = app.pub.goals[e.goal];
      const c = g && at(g.x, g.y);
      if (!c) break;
      send('survey', c, () => {
        sfx.scan();
        b.scan(e.goal);
        J.wave(c, { color: '#a9cfe6', size: c.size * 1.7, width: 8 });
        J.wave(c, { color: '#4b86cc', size: c.size * 1.2, width: 8, delay: 160 });
        J.word({ x: c.x, y: c.y - c.size * 0.6 }, t('fxScan'), { color: '#a9cfe6', size: 28 });
      });
      break;
    }
    case 'claim': sfx.claim(); claimBubble(e); break;
    case 'reveal': {
      const g = app.pub.goals[e.goal];
      const c = g && at(g.x, g.y);
      if (e.gold) {
        sfx.gold();
        if (c) {
          b.flare(g.x, g.y);
          J.flash('#ffdf9a', 0.6, 520);
          J.shake(0.5);
          J.wave(c, { color: '#fff1d0', size: 420, width: 20, life: 52 });
          J.sparks(c, { n: 60, color: '#ffd27a', speed: 24, life: 46 });
          J.burst(c, { n: 60, kinds: ['leaf', 'ember', 'shard'], colors: ['#d9a13f', '#ffe39a', '#a8690f'], speed: 19, cone: Math.PI * 0.9, size: 10, life: 110 });
          for (let k = 1; k < 4; k++) setTimeout(() => J.burst(c, { n: 22, kinds: ['ember'], colors: ['#ffcf6b', '#fff1d0'], speed: 12, size: 9, life: 110, gravity: -0.02 }), k * 200);
        }
        J.slam(strip(t('goldTitle')), { sub: t('goldSub', { name: P(e.pid)?.name || t('someone') }), art: ART.gold, color: '#f0b44c', ms: 1300 });
      } else {
        sfx.rock();
        if (!c) break;
        J.shake(0.35);
        b.crack(g.x, g.y);
        J.smoke(c, { n: 16, color: '#5d646b', size: 46 });
        J.burst(c, { n: 16, kinds: ['shard'], colors: ['#474a4f', '#24262a', '#6d757c'], speed: 9, size: 10, gravity: 0.5 });
        J.word({ x: c.x, y: c.y - 20 }, strip(t('rockFloat')), { color: '#a9b2b8', size: 34 });
      }
      break;
    }
    case 'bats': {
      const to = stand(e.target);
      sfx.bats();
      for (let k = 0; k < 6; k++) J.fly(`<div class="fx-bat">${ART.bat}</div>`, from, { x: to.x + (k % 3 - 1) * 34, y: to.y + (k % 2 ? 22 : -18) }, { dur: 420 + k * 40, delay: k * 45, arc: 60 + k * 26 });
      setTimeout(() => {
        J.move(rowOf(e.target), 'wobble');
        J.fly('<div class="fx-back"></div>', to, { x: to.x + 60, y: innerHeight + 80 }, { dur: 620, spin: 540, arc: 120 });
        J.burst(to, { n: 12, colors: ['#1a1512', '#5e0f0a'], kinds: ['shard'], size: 8 });
      }, 480);
      break;
    }
    case 'shack': case 'free': {
      const to = stand(e.target);
      send(e.a, to, () => {
        sfx.chain();
        J.move(rowOf(e.target), e.a === 'shack' ? 'thud' : 'pop');
        J.wave(to, { color: e.a === 'shack' ? '#8d949b' : '#e0893c', size: 130, width: 10 });
        J.burst(to, { n: 16, kinds: e.a === 'shack' ? ['band'] : ['shard', 'band'], colors: ['#8d949b', '#4b5157'], speed: 9 });
        J.word(to, t(e.a === 'shack' ? 'fxLocked' : 'fxFree'), { color: e.a === 'shack' ? '#b9c0c6' : '#e0893c', size: 32 });
        if (e.a === 'shack') J.shake(0.3);
      });
      break;
    }
    case 'hswap': {
      const to = stand(e.target);
      sfx.deal();
      for (let k = 0; k < 4; k++) {
        J.fly('<div class="fx-back"></div>', from, to, { dur: 460, delay: k * 60, spin: 200, arc: 120 });
        J.fly('<div class="fx-back"></div>', to, from, { dur: 460, delay: k * 60, spin: -200, arc: -90 });
      }
      break;
    }
    case 'pick': case 'handsoff': case 'interro': case 'badge': {
      const to = stand(e.target || e.pid);
      send(e.k || e.a, to, () => {
        if (e.a === 'pick') sfx.coin(); else if (e.a === 'interro') sfx.scan(); else sfx.flip();
        J.move(rowOf(e.target || e.pid), 'pop');
        J.wave(to, { color: '#b9a37c', size: 120, width: 8 });
        J.sparks(to, { n: 14, color: '#ffd9a0' });
        if (e.a === 'interro' || e.a === 'badge') b.gutter(0.5, 800);
      });
      break;
    }
    case 'round':
      sfx.deal();
      $$('#hand .tcard').forEach((c, i) => J.fly('<div class="fx-back"></div>', deck, c, { dur: 380, delay: i * 60, spin: 180 }));
      J.slam(t('round', { r: e.round, n: app.pub.settings.rounds }), { art: ART.l, color: '#e0893c', ms: 700, rays: false });
      break;
    default: break;
  }
}

function onFx(m) {
  const p = P(m.from);
  if (!p) return;
  if (m.k === 'voice') {
    const k = m.from + ':' + m.goal;
    app.voices[k] = m.data;
    const keys = Object.keys(app.voices);
    if (keys.length > 30) delete app.voices[keys[0]];
    if (m.from !== app.me.key) setTimeout(() => playVoice(k), 400);
    return;
  }
  const c = rowCenter(m.from) || { x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight - 160 };
  if (m.k === 'react') { sfx.pop(); J.word(c, m.e, { size: 46, rise: 110 }); J.move(rowOf(m.from)?.querySelector('.lc-avatar'), 'pop'); return; }
  if (m.k === 'chat') {
    sfx.chat();
    const b = document.createElement('div');
    b.className = 'tt-chatb';
    b.innerHTML = `<b>${esc(p.name)}</b>`;
    b.appendChild(document.createTextNode(m.text));
    const row = rowOf(m.from);
    const r = row && row.offsetParent ? row.getBoundingClientRect() : null;
    const n = $$('.tt-chatb').length;
    b.style.left = Math.min(innerWidth - 250, r ? r.right + 10 : 16) + 'px';
    b.style.top = (r ? r.top : 90 + n * 56) + 'px';
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 5000);
  }
}

function setHtml(el, html) {
  if (el._h === html) return false;
  el._h = html;
  el.innerHTML = html;
  return true;
}

const seatedN = (p) => p.players.filter((x) => !x.spectator).length;
const fmtTurn = (v) => (v ? (v >= 60 ? t('mins', { n: v / 60 }) : t('secs', { n: v })) : t('off'));
const fmtAuto = (v) => (v ? String(v) : t('auto'));

function presetOf(set) {
  const hit = PRESETS.find((pr) => Object.entries(pr.patch).every(([k, v]) => (Array.isArray(v) ? v.join(',') === (set[k] || []).join(',') : set[k] === v)));
  return hit ? hit.id : 'custom';
}

function previewLine(p) {
  const n = seatedN(p);
  if (n < 3) return t('previewFew');
  const tc = p.settings.traitors ? Math.min(n - 1, p.settings.traitors) : R.traitorCount(n);
  const tr = p.settings.traitors ? `${tc}` : `${Math.max(0, tc - 1)}–${tc}`;
  const gc = R.goalCount(n);
  return t('preview', { n, tr, gc, gold: gc === 7 ? 2 : 1, hand: R.handSize(n, p.settings.hand) });
}

function renderLobby() {
  const p = app.pub;
  if (!p) return;
  const host = isHost();
  $$('.host-only').forEach((e) => { e.hidden = !host; });
  setHtml($('#topCode'), `<span class="${app.codeShown ? '' : 'blur'}">${esc(p.code || app.code)}</span> 👁`) && deco($('#topCode'));
  const n = seatedN(p);
  $('#playerCount').textContent = `${n}/${R.MAX_SEATS}`;
  const want = Math.min(R.MAX_SEATS, Math.max(6, n + 2));
  const empties = Math.max(0, want - p.players.length);
  const seats = p.players.map((x) => `<div class="sh-seat ${x.id === app.me.key ? 'me' : ''} ${x.on || x.bot ? '' : 'off'}" data-pid="${esc(x.id)}">${avatar(x, 'tt-seat-av')}<span class="nm">${esc(x.name)}${x.id === app.me.key ? ` (${esc(t('you'))})` : ''}</span><span class="tg">${x.id === p.hostId ? '👑' : ''}${x.bot ? '🤖' : ''}${x.spectator ? '👀' : ''}</span>${host && x.id !== app.me.key ? `<button class="x" data-kick="${esc(x.id)}" aria-label="${esc(t('remove'))}">${ic('x')}</button>` : ''}</div>`).join('')
    + Array.from({ length: empties }, () => `<div class="sh-seat empty"><span class="lc-avatar tt-seat-av" style="--c:transparent">${ic('plus')}</span><span class="nm">${esc(t('emptySeat'))}</span><span class="tg"></span></div>`).join('');
  if (setHtml($('#lobbyPlayers'), seats)) deco($('#lobbyPlayers'));
  const s = p.settings;
  const curP = presetOf(s);
  const ro = host ? '' : 'sh-ro';
  const drew = setHtml($('#setPanel'), `<div class="tt-set-head"><h2>${esc(t('presets'))}</h2><button class="lc-btn small ghost" data-action="rules">${esc(t('rulesLink'))}</button></div>
    <div class="sh-presets">${PRESETS.map((pr) => `<button class="sh-pre ${curP === pr.id ? 'on' : ''} ${ro}" data-preset="${pr.id}"><span class="ic">${pr.icon}</span><b>${esc(t('pre_' + pr.id))}</b><small>${esc(t('pre_' + pr.id + '_d'))}</small></button>`).join('')}<button class="sh-pre custom ${curP === 'custom' ? 'on' : ''}" data-action="custom"><span class="ic">⚙️</span><b>${esc(t('custom'))}</b><small>${esc(curP === 'custom' ? t('customOn') : t('customSub'))}</small></button></div>
    <div class="tt-sub">${esc(t('packsTitle'))}</div>
    <div class="sh-chips ${host ? '' : 'ro'}">${R.PACKS.map((pk) => `<button class="lc-chip ${s.packs.includes(pk.id) ? 'on' : ''}" data-pack="${pk.id}" title="${esc(packDesc(pk.id))}">${pk.icon} ${esc(packName(pk.id))}</button>`).join('')}</div>
    <p class="tt-preview">${esc(previewLine(p))}</p>
    <p class="sh-fine">${esc(host ? t('joinMid') : t('onlyHost'))}</p>`);
  if (drew) deco($('#setPanel'));
  const sb = $('#startBtn');
  if (!sb.dataset.busy) { sb.textContent = t('start'); deco(sb); }
  sb.disabled = n < 3;
  $('#startWhy').textContent = host ? (n < 3 ? t('needMore', { n: 3 - n }) : t('readyGo', { n })) : t('waitHost');
  refreshCustom();
  lobbyUi().update();
}

let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'tunnel-traitors',
      name: () => t('gameName'),
      tagline: () => t('tagline'),
      code: () => app.pub?.code || app.code || '',
      link: () => inviteUrl(),
      shown: () => app.codeShown,
      toggleShown: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
      count: () => (app.pub ? seatedN(app.pub) : 0),
      min: () => 3,
      host: () => isHost(),
      me: () => app.me.key,
      players: () => app.pub?.players || [],
      invite: () => openInvite(),
      previewFrom: '#howto',
    });
  }
  return lobbyRef;
}

function customRows() {
  const s = app.pub.settings;
  const step = (k, label, sub, val) => `<div class="sh-setrow"><span>${esc(label)}<small>${esc(sub)}</small></span><div class="sh-step"><button data-set="${k}" data-d="-1">−</button><b>${esc(val)}</b><button data-set="${k}" data-d="1">+</button></div></div>`;
  const tog = (attr, label, sub, on) => `<div class="sh-setrow"><span>${esc(label)}<small>${esc(sub)}</small></span><button class="sh-tog ${on ? 'on' : ''}" ${attr} aria-pressed="${on}"></button></div>`;
  return step('rounds', t('s_rounds'), t('s_rounds_d'), s.rounds)
    + step('turnSecs', t('s_turn'), t('s_turn_d'), fmtTurn(s.turnSecs))
    + step('traitors', t('s_traitors'), t('s_traitors_d'), fmtAuto(s.traitors))
    + step('hand', t('s_hand'), t('s_hand_d'), fmtAuto(s.hand))
    + tog('data-tog="revealRoles"', t('s_reveal'), t('s_reveal_d'), s.revealRoles)
    + `<div class="tt-sub">${esc(t('packsTitle'))}</div>`
    + R.PACKS.map((pk) => tog(`data-pack="${pk.id}"`, `${pk.icon} ${packName(pk.id)}`, packDesc(pk.id), s.packs.includes(pk.id))).join('');
}

function openCustom() {
  openSheet(`<h3>⚙️ ${esc(t('custom'))}</h3><div class="sh-set tt-setlist ${isHost() ? '' : 'sh-ro'}" id="customSets">${customRows()}</div><div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { cls: 'tt-customsheet' });
}

function refreshCustom() {
  const box = document.getElementById('customSets');
  if (box && app.pub?.phase === 'lobby' && setHtml(box, customRows())) deco(box);
}

function changeSetting(k, d) {
  const s = app.pub.settings;
  const lists = { turnSecs: TURN_LIST, traitors: TR_LIST, hand: HAND_LIST };
  let v;
  if (k === 'rounds') v = Math.max(1, Math.min(5, s.rounds + d));
  else {
    const list = lists[k];
    const i = Math.max(0, list.indexOf(s[k]));
    v = list[Math.max(0, Math.min(list.length - 1, i + d))];
  }
  ui('tap');
  app.host.act({ a: 'settings', patch: { [k]: v } });
}

function inviteUrl() {
  return location.origin + location.pathname + '?room=' + app.code;
}

function openInvite() {
  const url = inviteUrl();
  const msg = `${t('inviteMsg')} ${app.code} ${url}`;
  const s = openSheet(`<div class="tt-inv"><h3>${esc(t('inviteTitle'))}</h3><div class="code">${esc(app.code)}</div><div class="tt-qr" id="invQr"></div>
    <div class="tt-acts"><a class="lc-btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-action="copy">${esc(t('copyLink'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-action="share">${esc(t('share'))}</button>` : ''}</div>
    <div class="tt-acts"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div></div>`);
  try { s.el.querySelector('#invQr').innerHTML = qrSvg(url, { dark: '#120b06' }); } catch { /* qr failed */ }
}

function copyInvite() {
  const url = inviteUrl();
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
    () => { toast('copied'); ui('success'); },
    () => openSheet(`<h3>${esc(t('inviteTitle'))}</h3><input class="lc-input" value="${esc(url)}" readonly onclick="this.select()"><div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`),
  );
}

function boardState() {
  return R.boardFromPub(app.pub);
}

function targetState() {
  const pub = app.pub;
  return {
    order: pub.order,
    players: pub.players,
    rolePool: [1],
    hands: Object.fromEntries(pub.players.map((p) => [p.id, new Array(p.cards).fill(0)])),
    intel: { [app.me.key]: app.priv?.intel || {} },
  };
}

function selectCard(id) {
  if (!app.priv) return;
  const c = app.priv.hand.find((x) => x.id === id);
  if (!c) return;
  if (app.sel && app.sel.id === id) {
    if (R.CARDS[c.k].type === 'path') rotateSel();
    else clearSel();
    return;
  }
  $$('#hand .tcard .art').forEach((a) => { a.style.transform = ''; });
  app.sel = { id, k: c.k, r: 0 };
  app.pending = null;
  sfx.select();
  updateSelection();
}

function rotateSel() {
  if (!app.sel || R.CARDS[app.sel.k].type !== 'path') return;
  app.sel.r = app.sel.r ? 0 : 1;
  sfx.rotate();
  if (app.pending) {
    const [px, py] = app.pending.split(',').map(Number);
    if (R.canPlace(boardState(), app.sel.k, app.sel.r, px, py)) setTimeout(() => { if (app.sel) { app.board.preview(app.sel.k, app.sel.r, px, py); markPending(); } }, 0);
    else app.pending = null;
  }
  const el = document.querySelector(`#hand .tcard[data-id="${app.sel.id}"] .art`);
  if (el) el.style.transform = app.sel.r ? 'rotate(180deg)' : '';
  updateSelection();
}

function clearSel() {
  app.sel = null;
  app.pending = null;
  $$('#hand .tcard .art').forEach((a) => { a.style.transform = ''; });
  updateSelection();
}

const nowIn = () => (app.nowLine ? `<span class="tt-nowin${app.nowMine ? ' mine' : ''}">${app.nowLine}</span>` : '');

const PHONE_MQ = '(max-width: 820px), (orientation: landscape) and (max-height: 560px)';
function placeDrawer() {
  const side = window.matchMedia(PHONE_MQ).matches && window.matchMedia('(orientation: portrait)').matches;
  $('#players').style.bottom = side ? $('#dock').offsetHeight + 'px' : '';
}

function updateSelection() {
  const want = drawSelection() || '';
  if (want === (app.pickFor || '')) return;
  app.pickFor = want;
  if (!window.matchMedia(PHONE_MQ).matches) return;
  placeDrawer();
  $('#players').classList.toggle('open', !!want);
  $('.pl.target')?.scrollIntoView({ block: 'nearest' });
}

function drawSelection() {
  const pub = app.pub;
  const sel = app.sel;
  const b = app.board;
  const info = $('#selInfo');
  $$('#hand .tcard').forEach((el) => el.classList.toggle('sel', !!sel && Number(el.dataset.id) === sel.id));
  if (sel) $('#hand')._hs?.reveal($(`#hand .tcard[data-id="${sel.id}"]`));
  $$('.pl').forEach((el) => el.classList.remove('target'));
  $('#rotBtn').hidden = true;
  $('#selfBtn').hidden = true;
  $('#discBtn').hidden = !sel || !myTurn();
  $('#cancelBtn').hidden = !sel;
  if (b) { b.highlight([]); if (!app.pending) b.preview(null); }
  deco(info);
  if (!sel || !pub || pub.phase !== 'play') { b?.focus(null); info.innerHTML = nowIn(); app.pending = null; b?.preview(null); return; }
  const c = R.CARDS[sel.k];
  const turn = myTurn();
  const head = `<b>${esc(cardName(sel.k, R.CARDS))}</b>`;
  if (c.type === 'path') {
    $('#rotBtn').hidden = false;
    const me = meP();
    if (!R.canDig(me)) {
      info.innerHTML = `${head}<span class="warn">${esc(t('sel_cantDig', { why: t(me.shack ? 'why_shack' : 'why_tools') }))}</span>`;
      return;
    }
    const cells = R.legalCells(boardState(), sel.k, sel.r);
    b.highlight(cells, turn ? 'place' : 'ghost');
    if (turn) b.focus(cells);
    if (app.pending && !cells.some(([cx, cy]) => cx + ',' + cy === app.pending)) { app.pending = null; b.preview(null); }
    info.innerHTML = `${head}<span>${esc(cells.length ? (turn ? t('sel_drag') : t('sel_spots', { n: cells.length })) : t('sel_none'))}</span>`;
    markPending();
    return;
  }
  const rule = `<span>${esc(cardRule(sel.k, R.CARDS))}</span>`;
  info.innerHTML = head + rule;
  const hint = (x) => { info.innerHTML = `${head}<span class="hint2">${esc(x)}</span>${rule}`; };
  if (!turn) return;
  if (c.target === 'self') { $('#selfBtn').hidden = false; return; }
  if (c.target === 'goal') {
    const gs = R.cellTargets({ goals: app.pub.goals.map((g) => ({ ...g, open: !!g.open })) }, 'survey');
    b.highlight([], 'act', gs);
    hint(t('sel_goal'));
    return;
  }
  if (c.target === 'cell') {
    const cells = R.cellTargets(boardState(), sel.k);
    b.highlight(cells, sel.k === 'pump' || sel.k === 'flood' ? 'water' : 'danger');
    b.focus(cells);
    hint(cells.length ? t('sel_cell') : t('sel_noCell'));
    markPending();
    return;
  }
  const ts = R.targets(targetState(), app.me.key, sel.k);
  ts.forEach((id) => rowOf(id)?.classList.add('target'));
  hint(ts.length ? t('sel_player') : t('sel_noPlayer'));
  return ts.length ? `${sel.id}:${pub.turnNo}` : '';
}

let suppressClick = 0;
function setupPeek() {
  bindPeek($('#hand'), '.tcard', { opts: () => ({ cls: 'tt-peek' }) });
  const board = $('#board');
  let at = null;
  board.addEventListener('pointerdown', (e) => { at = { x: e.clientX, y: e.clientY }; }, true);
  const tileAt = () => (at ? document.elementsFromPoint(at.x, at.y).find((x) => x.classList?.contains('tile') && !x.classList.contains('preview') && !x.classList.contains('tear')) : null);
  bindPeek(board, '*', { delay: 480, pick: tileAt, opts: () => ({ cls: 'tt-peek', width: Math.min(240, innerWidth * 0.6) }) });
}

function setupHandDrag() {
  setupPeek();
  const hand = $('#hand');
  let d = null;
  hand.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.tcard');
    if (!card || e.button > 0) return;
    d = { card, id: Number(card.dataset.id), x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, drop: null };
  });
  window.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.pid) return;
    if (peekOpen()) { d = null; return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 12 || Math.abs(dy) < Math.abs(dx) * 0.8) return;
      if (!myTurn()) { d = null; return; }
      if (!app.sel || app.sel.id !== d.id) selectCard(d.id);
      d.on = true;
      d.ghost = d.card.cloneNode(true);
      d.ghost.classList.add('drag-ghost');
      d.ghost.classList.remove('sel', 'new');
      d.ghost.removeAttribute('style');
      document.body.append(d.ghost);
      d.card.classList.add('lifted');
      ui('peel');
    }
    suppressClick = performance.now() + 400;
    const gw = d.ghost.offsetWidth, gh = d.ghost.offsetHeight;
    d.ghost.style.transform = `translate(${e.clientX - gw / 2}px, ${e.clientY - gh * 0.9}px) rotate(${Math.max(-12, Math.min(12, dx * 0.04))}deg)`;
    const under = document.elementFromPoint(e.clientX, e.clientY - gh * 0.45);
    const hl = under?.closest?.('#board .hl:not(.ghost)');
    const pl = under?.closest?.('.pl.target');
    const sel = app.sel;
    d.drop = null;
    $$('.pl.drop').forEach((x) => x.classList.remove('drop'));
    if (hl && !hl.dataset.goal) {
      d.drop = { x: Number(hl.dataset.x), y: Number(hl.dataset.y) };
      if (R.CARDS[sel.k].type === 'path') app.board.preview(sel.k, sel.r, d.drop.x, d.drop.y);
    } else if (hl && hl.dataset.goal) {
      d.drop = { goal: Number(hl.dataset.goal) };
    } else if (pl) {
      d.drop = { pid: pl.dataset.pid };
      pl.classList.add('drop');
    } else app.board?.preview(null);
    d.ghost.classList.toggle('over', !!d.drop);
  });
  const end = (e) => {
    if (d && e.type === 'pointercancel' && e.pointerId === d.pid) d.drop = null;
    if (!d || e.pointerId !== d.pid) return;
    const c = d;
    d = null;
    if (!c.on) return;
    c.card.classList.remove('lifted');
    $$('.pl.drop').forEach((x) => x.classList.remove('drop'));
    app.dropRect = c.drop ? c.ghost.getBoundingClientRect() : null;
    c.ghost.remove();
    if (c.drop && app.sel) {
      if (c.drop.pid) onPlayerTap(c.drop.pid);
      else if (c.drop.goal !== undefined) onGoal(c.drop.goal);
      else onCell(c.drop.x, c.drop.y, 'drop');
      return;
    }
    app.board?.preview(null);
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

async function onPlayerTap(pid) {
  const sel = app.sel;
  if (!sel || !myTurn()) return false;
  const c = R.CARDS[sel.k];
  if (c.type !== 'act' || c.target !== 'player') return false;
  if (!R.targets(targetState(), app.me.key, sel.k).includes(pid)) { toast('notTarget', 'bad'); return true; }
  let tool;
  if (c.fix && c.fix.length > 1) {
    const p = P(pid);
    const opts = [...c.fix].filter((x) => p.tools[x]);
    if (opts.length > 1) {
      tool = await new Promise((resolve) => {
        let done = false;
        const s = openSheet(`<h3>${esc(t('fixWhich'))}</h3><div class="tt-acts">${opts.map((x) => `<button class="lc-btn primary" data-tool="${x}"><i class="tart">${TOOL_ART[x]}</i> ${esc(toolName(x))}</button>`).join('')}</div>`, { onClose: () => { if (!done) resolve(null); } });
        s.el.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => { done = true; closeSheet(); resolve(b.dataset.tool); }));
      });
      if (!tool) return true;
    }
  }
  if (sel.k === 'hswap' && !(await ask(t('swapQ'), esc(t('swapBody', { name: nm(pid) })), t('swapOk')))) return true;
  $('#players').classList.remove('open');
  playCard({ id: sel.id, target: pid, tool });
  return true;
}

function onCell(x, y, type) {
  if (peekOpen()) return;
  const sel = app.sel;
  if (!sel || !myTurn()) return;
  const c = R.CARDS[sel.k];
  const at = x + ',' + y;
  if (type !== 'mouse' && type !== 'drop' && app.pending !== at) {
    app.pending = at;
    sfx.select();
    if (c.type === 'path') app.board.preview(sel.k, sel.r, x, y);
    markPending();
    return;
  }
  app.pending = null;
  app.board.preview(null);
  if (c.type === 'path') playCard({ id: sel.id, x, y, r: sel.r });
  else if (c.target === 'cell') playCard({ id: sel.id, x, y });
}

function markPending() {
  $$('#board .hl').forEach((h) => h.classList.toggle('pending', app.pending === h.dataset.x + ',' + h.dataset.y));
  $('#selInfo .hint3')?.remove();
  if (app.pending) $('#selInfo b')?.insertAdjacentHTML('afterend', `<span class="hint2 hint3">${esc(t('sel_confirm'))}</span>`);
}

function onHover(cell) {
  const sel = app.sel;
  if (!sel || !myTurn() || R.CARDS[sel.k].type !== 'path' || !cell) { if (!app.pending) app.board?.preview(null); return; }
  app.board.preview(sel.k, sel.r, cell[0], cell[1]);
}

function onGoal(gi) {
  if (peekOpen()) return;
  const sel = app.sel;
  if (!sel || !myTurn() || sel.k !== 'survey') return;
  playCard({ id: sel.id, goal: gi });
}

function toolBadges(p) {
  const tl = Object.keys(R.TOOLS).map((k) => `<span class="tool ${p.tools?.[k] ? 'broken' : ''}" title="${esc(toolName(k))}${p.tools?.[k] ? ' · ' + esc(t('broken')) : ''}">${TOOL_ART[k]}</span>`).join('');
  return `${tl}${p.shack ? `<span class="tool broken" title="${esc(t('shackled'))}">${ic('lock')}</span>` : ''}${p.pick ? `<span class="tool pick" title="${esc(t('pickReady'))}">${ic('hand')}${p.pick > 1 ? p.pick : ''}</span>` : ''}`;
}

function upcoming(k) {
  const pub = app.pub;
  if (!pub || pub.phase !== 'play') return [];
  const order = pub.order.filter((id) => { const p = P(id); return p && !p.wait && !p.spectator; });
  const i = order.indexOf(pub.turn);
  if (i < 0) return [];
  const out = [];
  for (let j = 1; j <= Math.min(k, order.length - 1); j++) out.push(order[(i + j) % order.length]);
  return out;
}

function renderPlayers() {
  const pub = app.pub;
  const order = pub.order.length ? pub.order : pub.players.map((p) => p.id);
  const rest = pub.players.filter((p) => !order.includes(p.id));
  const intel = app.priv?.intel || {};
  const roles = pub.result?.roles;
  const nextId = upcoming(1)[0];
  const rows = [...order.map(P).filter(Boolean), ...rest].map((p) => {
    const turn = pub.phase === 'play' && pub.turn === p.id;
    const state = pub.phase !== 'play' ? '' : pub.await?.pid === p.id ? `<span class="pst">${esc(t('pst_report'))}</span>` : turn ? `<span class="pst">${esc(t(p.bot ? 'pst_think' : 'pst_dig'))}</span>` : p.id === nextId ? `<span class="pst next">${esc(t('pst_next'))}</span>` : '';
    const known = roles?.[p.id] || intel[p.id] || (p.id === app.me.key && app.showRole ? app.priv?.role : null);
    const lies = (pub.claims || []).filter((c) => c.pid === p.id && c.lie).length;
    const truths = (pub.claims || []).filter((c) => c.pid === p.id && c.lie === false).length;
    return `<div class="pl ${turn ? 'turn' : ''} ${p.id === app.me.key ? 'me' : ''} ${p.on || p.bot ? '' : 'off'} ${p.wait || p.spectator ? 'wait' : ''}" data-pid="${esc(p.id)}">
      ${avatar(p)}
      <div style="min-width:0"><div class="pn">${esc(p.name)}${p.id === pub.hostId ? ` ${ic('crown')}` : ''}${p.bot ? ` <small>${esc(t('bot'))}</small>` : ''}${known ? ` <span class="rk role-${known}" title="${esc(roleName(known))}">${ROLE_ART[known]}</span>` : ''}${lies ? ` <span class="badge" title="${esc(t('liar'))}">${ic('warn')}${lies > 1 ? lies : ''}</span>` : ''}${truths ? ` <span class="badge" title="${esc(t('honest'))}">${ic('check')}${truths > 1 ? truths : ''}</span>` : ''}${state}</div>
        <div class="ps">${p.spectator ? `<small>${esc(t('pst_watch'))}</small>` : p.wait ? `<small>${esc(t('pst_wait'))}</small>` : `${toolBadges(p)}<span class="cards" title="${esc(t('cardsInHand', { n: p.cards }))}">${ic('cards')} ${p.cards}</span>`}</div></div>
      <div class="goldc" title="${esc(t('goldCount', { n: p.gold }))}">${p.gold}</div>
    </div>`;
  }).join('');
  if (setHtml($('#players'), rows)) { deco($('#players')); updateSelection(); }
}

function renderHand() {
  const priv = app.priv;
  const hand = priv && priv.rid === app.pub.roundId ? priv.hand : [];
  const me = meP();
  const veil = veiled();
  const ids = (veil ? '' : hand.map((c) => c.id).join(',')) + ':' + app.pub.phase + ':' + getLang();
  const el = $('#hand');
  el.classList.toggle('my-turn', myTurn());
  if (el._ids === ids) return;
  const prevIds = new Set((el._ids || '').split(':')[0].split(',').filter(Boolean).map(Number));
  const hadAny = prevIds.size > 0;
  el._ids = ids;
  if (!me || me.spectator || me.wait) {
    el.innerHTML = `<p class="empty">${esc(t(me?.spectator ? 'handWatch' : 'handWait'))}</p>`;
    return;
  }
  if (veil || !hand.length) {
    el.innerHTML = `<p class="empty">${!veil && app.pub.phase === 'play' ? esc(t('handEmpty')) : ''}</p>`;
    return;
  }
  const mid = (hand.length - 1) / 2;
  el.innerHTML = hand.map((c, i) => {
    const d = R.CARDS[c.k];
    const o = i - mid;
    const fresh = hadAny && !prevIds.has(c.id) ? ' new' : '';
    const st = `style="--rot:${Math.max(-6, Math.min(6, o * 2)).toFixed(1)}deg;--dy:${Math.min(8, o * o * 1.4).toFixed(1)}px;--i:${i}"`;
    const name = esc(cardName(c.k, R.CARDS));
    const rule = esc(cardRule(c.k, R.CARDS));
    if (d.type === 'path') return `<button class="tcard path ${d.dead ? 'dead' : ''}${fresh}" data-id="${c.id}" ${st} title="${rule}"><span class="art">${tileSvg(c.k, 0)}</span><span class="cn">${name}</span><span class="cr">${rule}</span></button>`;
    const a = actionArt(c.k);
    return `<button class="tcard ${a.tone}${fresh}" data-id="${c.id}" ${st} title="${rule}"><span class="art"><span class="ai">${a.icon}</span></span><span class="cn">${name}</span><span class="cr">${rule}</span></button>`;
  }).join('');
  if (app.sel && app.sel.r) { const a = el.querySelector(`.tcard[data-id="${app.sel.id}"] .art`); if (a) a.style.transform = 'rotate(180deg)'; }
  fitHand();
  updateSelection();
}

function fitHand() {
  const el = $('#hand');
  const hs = initHScroll(el);
  const cards = el.querySelectorAll('.tcard');
  const n = cards.length;
  if (n > 1) {
    const w = cards[0].offsetWidth;
    const avail = el.clientWidth - 30;
    const step = Math.max(w * 0.88, Math.min(w - 6, (avail - w) / (n - 1)));
    el.style.setProperty('--ml', `${(step - w).toFixed(1)}px`);
  }
  hs.update();
}
addEventListener('resize', () => { if (app.pub && app.pub.phase !== 'lobby') fitHand(); });

function renderRoleChip() {
  const role = app.priv?.role;
  const chip = $('#roleChip');
  const me = meP();
  if (!role || !me || me.spectator || me.wait || app.pub.phase === 'lobby' || veiled()) { chip.hidden = true; return; }
  chip.hidden = false;
  if (app.showRole) {
    chip.className = 'tt-role shown role-' + role;
    chip.innerHTML = `<i class="tart">${ROLE_ART[role]}</i> ${esc(roleName(role))} <small>${esc(t('tapHide'))}</small>`;
  } else {
    chip.className = 'tt-role';
    chip.innerHTML = `${ic('eye')} ${esc(t('yourRole'))} <small>${esc(t('tapPeek'))}</small>`;
  }
}

function renderStatus() {
  const pub = app.pub;
  const now = $('#now');
  const strip = $('#turnStrip');
  let line = '';
  let mine = false;
  let who = null;
  const me = meP();
  if (pub.phase === 'play' && pub.await) {
    who = P(pub.await.pid);
    mine = pub.await.pid === app.me.key;
    line = esc(mine ? t('now_report', { n: pub.await.goal + 1 }) : t('now_reportOther', { name: who?.name || '?', n: pub.await.goal + 1 }));
  } else if (pub.phase === 'play') {
    who = P(pub.turn);
    if (pub.turn === app.me.key) {
      mine = true;
      line = esc(R.canDig(me) ? t('now_myTurn') : me.shack ? t('now_myTurnShack') : t('now_myTurnBroken'));
    } else if (who) line = esc(me?.spectator ? t('now_watch') : me?.wait ? t('now_next') : t(who.bot ? 'now_waitBot' : 'now_wait', { name: who.name }));
  } else if (pub.phase === 'end') line = `${esc(t('now_end'))} <button class="sh-link" data-action="result">${esc(t('seeResults'))}</button>`;
  else if (pub.phase === 'over') line = `${esc(t('now_over'))} <button class="sh-link" data-action="final">${esc(t('finalResults'))}</button>`;
  if (setHtml(now, line)) deco(now);
  now.classList.toggle('idle', !mine);
  app.nowLine = line;
  app.nowMine = mine;
  if (!app.sel && setHtml($('#selInfo'), nowIn())) deco($('#selInfo'));
  document.body.classList.toggle('sh-my-turn', mine && !calm());
  if (pub.phase === 'play' && who) {
    const next = upcoming(1)[0];
    strip.hidden = false;
    strip.className = 'sh-turn-strip' + (mine ? ' mine' : '');
    setHtml(strip, mine ? `<span>${esc(t('turnYou'))}</span>` : `<span class="tw">${avatar(who)}${esc(t('turnOf', { name: who.name }))}</span>${next ? `<span>${esc(next === app.me.key ? t('nextYou') : t('nextUp', { name: P(next)?.name || '?' }))}</span>` : ''}`);
  } else strip.hidden = true;
  const ttl = mine ? `● ${t('turnYou')} ${t('docTitle')}` : t('docTitle');
  if (document.title !== ttl) document.title = ttl;
  const hand = $('#handWrap');
  const wait = pub.phase === 'play' && !mine && who ? t('now_wait', { name: who.name }) : '';
  if (hand.dataset.wait !== wait) hand.dataset.wait = wait;
}

function renderGame() {
  const pub = app.pub;
  if (!pub || pub.phase === 'lobby') return;
  if (!app.board) app.board = new Board($('#board'), { onCell, onGoal, onHover });
  $('#phaseTitle').textContent = t('round', { r: pub.round, n: pub.settings.rounds });
  setHtml($('#phaseSub'), `${ic('cards')} ${esc(t('deckLeft', { n: pub.deck }))} · ${esc(t('roomSub', { code: pub.code || app.code }))}`);
  $('#phaseSub').title = t('deckTitle', { n: pub.deck });
  const lit = new Set([...R.reach(boardState())].map((id) => id.split('#')[0]));
  app.board.render(pub, app.priv, { lit, claims: pub.claims || [] });
  renderPlayers();
  renderHand();
  renderRoleChip();
  renderStatus();
  if (app.sel) updateSelection();
  if (pub.phase === 'over' && app.resultsView) renderFinal();
}

let hurryBtn = null;
function hurryTick(p) {
  const el = $('#timer');
  if (!hurryBtn) hurryBtn = initHurry({ mount: el.parentNode, before: el, onHurry: () => { if (app.pub?.hkey) app.host.act({ a: 'hurry', k: app.pub.hkey }); } });
  let key = null;
  let name = '';
  if (p && isHost() && p.phase === 'play' && p.hkey && !$('#game').hidden) {
    const who = P(p.await ? p.await.pid : p.turn);
    if (who && !who.bot && who.on !== false && who.id !== app.me.key) { key = p.hkey; name = who.name; }
  }
  hurryBtn.update(key, name);
}

let oddSince = 0;
function checkHand(p) {
  const mine = p && app.client && p.phase === 'play' && p.order.includes(app.me.key) && meP();
  if (!mine || (app.priv?.rid === p.roundId && app.priv.hand.length === mine.cards)) { oddSince = 0; return; }
  if (!oddSince) oddSince = Date.now();
  else if (Date.now() - oddSince > 3000) { oddSince = Date.now(); app.rejoin(); }
}

function timerLoop() {
  const p = app.pub;
  const el = $('#timer');
  hurryTick(p);
  maybeClaim();
  checkHand(p);
  if ($('#game').hidden) document.body.classList.remove('sh-my-turn');
  if (!p || !p.left || p.phase !== 'play' || $('#game').hidden) { el.hidden = true; updateResultTimer(); return; }
  if (p.await && p.await.pid !== app.me.key && !p.settings.turnSecs) { el.hidden = true; return; }
  const rem = Math.max(0, p.left - (performance.now() - app.recvAt));
  const sec = Math.ceil(rem / 1000);
  el.hidden = false;
  el.querySelector('b').textContent = sec;
  el.querySelector('i').style.transform = `scaleX(${p.dur ? Math.min(1, rem / p.dur).toFixed(3) : 0})`;
  const urgent = sec <= 8 && (myTurn() || p.await?.pid === app.me.key);
  el.classList.toggle('warn', sec <= 8);
  if (urgent && sec !== app.lastTickSec && sec > 0) { app.lastTickSec = sec; sfx.tick(); J.move(el, 'pop', { ms: 260 }); }
}
setInterval(timerLoop, 250);

function openScore() {
  const pub = app.pub;
  if (!pub) return;
  const list = pub.players.filter((p) => !p.spectator).slice().sort((a, b) => b.gold - a.gold);
  const any = list.some((p) => p.gold);
  openSheet(`<h3>🏆 ${esc(t('scoreboard'))}</h3>${any ? '' : `<p class="sh-fine">${esc(t('noScores'))}</p>`}<div class="tt-score">${list.map((p, i) => `<div class="row"><span class="rk">${i === 0 && p.gold ? ic('crown') : i + 1}</span>${avatar(p)}<b>${esc(p.name)}</b><span class="sc">${p.gold} 💰</span></div>`).join('')}</div>
    ${(pub.hist || []).length ? `<div class="tt-hist">${pub.hist.map((h) => `<span>${h.round}. ${h.side === 'dig' ? '💰 ' + esc(t('histDig')) : '🗡️ ' + esc(t('histTrt'))}</span>`).join('')}</div>` : ''}
    <div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`);
}

function menuHtml() {
  const p = app.pub;
  const others = p ? p.players.filter((x) => x.id !== app.me.key) : [];
  const host = isHost() && p;
  return `<div class="tt-menu"><h3>${esc(t('menu'))}</h3>
    <div class="sh-set">
      <div class="sh-setrow"><span>${esc(t('menuLang'))}</span><div class="sh-seg"><button data-m="zh" class="${getLang() === 'zh' ? 'on' : ''}">中文</button><button data-m="en" class="${getLang() === 'en' ? 'on' : ''}">English</button></div></div>
      ${fxSettings()}
    </div>
    ${host && p.phase !== 'lobby' ? `<div class="tt-h">${esc(t('hostTools'))}</div><div class="tt-hbtns">
      ${p.phase === 'end' ? `<button class="lc-btn small primary" data-h="next">${esc(t('h_next'))}</button>` : ''}
      ${p.phase === 'play' && p.turn !== app.me.key ? `<button class="lc-btn small ghost" data-h="skip">${esc(t('h_skip'))}</button>` : ''}
      <button class="lc-btn small ghost" data-h="addbot">${esc(t('h_bot'))}</button>
      <button class="lc-btn small ghost" data-action="invite">🔗 ${esc(t('invite'))}</button></div>
      <div class="tt-plist">${others.map((x) => `<div class="row">${avatar(x)}<span>${esc(x.name)}${x.on || x.bot ? '' : ` · ${esc(t('away'))}`}</span><button class="lc-btn small ghost" data-kick="${esc(x.id)}">${esc(t('kickBtn'))}</button></div>`).join('') || `<p class="sh-fine">${esc(t('nobody'))}</p>`}</div>` : ''}
    <div class="tt-acts"><button class="lc-btn ghost" data-action="rules">${esc(t('menuRules'))}</button></div>
    <div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>${exitRows()}</div>`;
}

setExit(() => ({ rename: app.pub && !app.display ? (n) => { app.me.name = n; closeSheet(); app.host?.act({ a: 'rename', name: n }); } : null, host: isHost(), others: app.pub?.players.some((p) => p.id !== app.me.key && !p.bot), leave: () => { closeSheet(); leaveRoom(false); }, end: isHost() && app.pub && app.pub.phase !== 'lobby' ? () => { closeSheet(); app.host.act({ a: 'lobby' }); } : null }));

function openMenu() {
  const s = openSheet(menuHtml(), { cls: 'tt-menusheet' });
  s.el.addEventListener('click', (e) => {
    const m = e.target.closest('[data-m]')?.dataset.m;
    const h = e.target.closest('[data-h]')?.dataset.h;
    if (m === 'zh' || m === 'en') setLang(m);
    else if (h === 'next') { closeSheet(); if (app.host.act({ a: 'next' }) === 'too-few') toast('err_few', 'bad'); return; }
    else if (h === 'skip') { closeSheet(); app.host.act({ a: 'skip' }); return; }
    else if (h === 'addbot') { app.host.act({ a: 'bot' }); toast(t('h_bot')); }
    else return;
    ui('tap');
    if (cur === s) { s.el.innerHTML = menuHtml(); deco(s.el); }
  });
}

function rulesSheet() {
  const pk = R.PACKS.map((p) => `<li><span class="li-ic">${p.icon}</span><span><b>${esc(packName(p.id))}</b><br>${esc(packDesc(p.id))}</span></li>`).join('');
  openSheet(`<div class="tt-rules"><h3>${esc(t('rulesTitle'))}</h3>
    <p>${t('rules1')}</p>
    <h4>${esc(t('rulesTurn'))}</h4><ol><li>${t('rulesT1')}</li><li>${t('rulesT2')}</li><li>${t('rulesT3')}</li></ol>
    <h4>${esc(t('rulesSurvey'))}</h4><p>${t('rulesS1')}</p><p>${t('rulesS2')}</p><p>${t('rulesS3')}</p>
    <h4>${esc(t('rulesBig'))}</h4><p>${t('rulesB1')}</p>
    <h4>${esc(t('rulesPacks'))}</h4><ul>${pk}</ul>
    <div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('gotIt'))}</button></div></div>`);
}

function creditsSheet() {
  openSheet(`<div class="tt-rules"><h3>${esc(t('creditsTitle'))}</h3><p>${t('credits1')}</p><p>${t('credits2')}</p><p class="sh-fine">${esc(t('credits3'))}</p><div class="tt-acts"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div></div>`);
}

document.addEventListener('click', async (e) => {
  unlockAudio();
  kickMusic();
  if (e.target.closest('.lc-sheet [data-close]')) { closeSheet(); return; }
  const av = e.target.closest('[data-av]');
  if (av) {
    app.me.avatar = av.dataset.av;
    saveMe();
    $$('[data-av]').forEach((b) => b.classList.toggle('on', b === av));
    renderHome();
    sfx.pop();
    return;
  }
  const col = e.target.closest('[data-col]');
  if (col) {
    app.me.color = col.dataset.col;
    saveMe();
    $$('[data-col]').forEach((b) => b.classList.toggle('on', b === col));
    renderHome();
    sfx.select();
    return;
  }
  const pre = e.target.closest('[data-preset]');
  if (pre && isHost()) {
    const pr = PRESETS.find((x) => x.id === pre.dataset.preset);
    if (pr) { ui('stamp'); app.host.act({ a: 'settings', patch: pr.patch }); }
    return;
  }
  const pack = e.target.closest('[data-pack]');
  if (pack && isHost() && app.pub?.phase === 'lobby') {
    const s = new Set(app.pub.settings.packs);
    if (s.has(pack.dataset.pack)) s.delete(pack.dataset.pack); else s.add(pack.dataset.pack);
    ui('tap');
    app.host.act({ a: 'settings', patch: { packs: [...s] } });
    return;
  }
  const st = e.target.closest('[data-set]');
  if (st && isHost() && app.pub?.phase === 'lobby') { changeSetting(st.dataset.set, Number(st.dataset.d)); return; }
  const tg = e.target.closest('[data-tog]');
  if (tg && isHost() && app.pub?.phase === 'lobby') { ui('tap'); app.host.act({ a: 'settings', patch: { [tg.dataset.tog]: !app.pub.settings[tg.dataset.tog] } }); return; }
  const kick = e.target.closest('[data-kick]');
  if (kick && isHost()) {
    const x = P(kick.dataset.kick);
    closeSheet();
    if (x && await ask(t('removeQ'), esc(t('removeBody', { name: x.name })), t('remove'), true)) app.host.act({ a: 'kick', pid: x.id });
    return;
  }
  const vb = e.target.closest('[data-voice]');
  if (vb) { playVoice(vb.dataset.voice); return; }
  const react = e.target.closest('[data-react]');
  if (react) {
    send({ t: 'react', e: react.dataset.react });
    if (app.role === 'client') { const c = center(react); J.word(c, react.dataset.react, { size: 46, rise: 110 }); }
    return;
  }
  const handCard = e.target.closest('#hand .tcard');
  if (handCard) { if (performance.now() > suppressClick) selectCard(Number(handCard.dataset.id)); return; }
  const pl = e.target.closest('.pl');
  if (pl && await onPlayerTap(pl.dataset.pid)) return;
  const b = e.target.closest('[data-action]');
  if (!b) {
    if (!e.target.closest('#players') && window.matchMedia('(max-width: 820px), (orientation: landscape) and (max-height: 560px)').matches && !e.target.closest('.tt-dock')) $('#players').classList.remove('open');
    return;
  }
  switch (b.dataset.action) {
    case 'lang': setLang(getLang() === 'zh' ? 'en' : 'zh'); break;
    case 'avatar': openAvatar(); break;
    case 'create': if (needName()) beginHost(null); break;
    case 'join': {
      if (!needName()) return;
      const code = $('#codeIn').value.trim().toUpperCase();
      if (!/^[A-Z0-9]{5}$/.test(code)) { toast('badCode', 'bad'); return; }
      beginJoin(code);
      break;
    }
    case 'resume': { const s = savedHost(); if (s) beginHost(s); break; }
    case 'forget': clearSavedHost(); $('#resumeBox').hidden = true; break;
    case 'credits': creditsSheet(); break;
    case 'rules': rulesSheet(); break;
    case 'invite': openInvite(); break;
    case 'custom': openCustom(); break;
    case 'togglecode': app.codeShown = !app.codeShown; if (app.pub) renderLobby(); break;
    case 'copy': copyInvite(); break;
    case 'share':
      if (navigator.share) navigator.share({ title: t('gameName'), text: `${t('inviteMsg')} ${app.code}`, url: inviteUrl() }).catch(() => {});
      else copyInvite();
      break;
    case 'start': {
      b.disabled = true;
      b.dataset.busy = '1';
      b.textContent = t('dealing');
      deco(b);
      ui('stamp');
      const err = await app.host.act({ a: 'start' });
      delete b.dataset.busy;
      if (err) { renderLobby(); toast('err_few', 'bad'); }
      break;
    }
    case 'addbot': app.host.act({ a: 'bot' }); break;
    case 'next': if (app.host.act({ a: 'next' }) === 'too-few') toast('err_few', 'bad'); else closeSheet(); break;
    case 'again': app.host.act({ a: 'lobby' }); app.host.act({ a: 'start' }); break;
    case 'tolobby': app.host.act({ a: 'lobby' }); break;
    case 'seeboard': app.resultsView = false; $('#results').hidden = true; document.body.classList.remove('tt-over'); app.board?.fit(true, null, true); break;
    case 'result': showResult(); break;
    case 'final': showFinal(); break;
    case 'board': openScore(); break;
    case 'menu': openMenu(); break;
    case 'chat': promptText(t('chatTitle'), t('chatPh')).then((v) => { if (v) send({ t: 'chat', text: v }); }); break;
    case 'role': app.showRole = !app.showRole; ui('peel'); renderRoleChip(); $('#players')._h = ''; renderPlayers(); break;
    case 'rotate': rotateSel(); break;
    case 'cancel': clearSel(); break;
    case 'playself': if (app.sel && myTurn()) playCard({ id: app.sel.id }); break;
    case 'discard': if (app.sel && myTurn()) playCard({ id: app.sel.id, discard: true }); break;
    case 'fit': app.board?.toggleFit(); break;
    case 'zin': app.board?.zoom(1.25); break;
    case 'zout': app.board?.zoom(0.8); break;
    case 'players': placeDrawer(); $('#players').classList.toggle('open'); break;
    case 'leave': askLeave(); break;
    default: break;
  }
});

$('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.querySelector('[data-action="join"]').click(); });
$('#nameIn').addEventListener('change', saveMe);
window.addEventListener('beforeunload', (e) => {
  if (isHost() && app.pub && app.pub.players.some((p) => p.on && !p.bot && p.id !== app.me.key)) { e.preventDefault(); e.returnValue = ''; }
});
window.addEventListener('resize', () => { placeDrawer(); if (app.board && app.pub && app.pub.phase !== 'lobby' && Date.now() - app.board.lastUser > 3000) app.board.fit(false, null, app.board.wide); });

onLang(() => {
  applyStatic();
  sideTitles();
  renderHome();
  if (app.raw) {
    app.pub = localize(app.raw);
    if (app.pub.phase === 'lobby') renderLobby();
    else renderGame();
  }
  if (cur && cur.el.classList.contains('tt-menusheet')) { cur.el.innerHTML = menuHtml(); deco(cur.el); }
  else if (cur && cur.el.classList.contains('tt-customsheet')) openCustom();
});

applyStatic();
initPwa({ toast });
applyStatic();
setupHandDrag();
renderHome();
mountChat($('#sideChat'));
sideTitles();
sideLog(null);
hit('visit');

const seat = store('s', 'tt-seat');
const urlCode = (params.get('room') || '').toUpperCase();
const saved = savedHost();
if (modes.boot()) app.role = 'client';
else if (saved && urlCode === saved.code && saved.me?.key === app.me.key) beginHost(saved);
else if (seat && urlCode && seat.code === urlCode && app.me.name) beginJoin(urlCode);

window.__tt = app;

initFeedback({ game: 'tunnel-traitors' });
initVoice({ talkSelector: '.pl', me: () => app.me.key, enabled: () => !!app.pub && !!(app.host || app.client), players: () => app.pub?.players || [], toast });
initToy('tunnel-traitors', { low: ['lite'] });
