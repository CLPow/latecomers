import { getNick } from '../../shared/nick.js';
import { roomModes } from '../../shared/modes.js';
import { initVoice } from '../../shared/voice.js';
import { setExit, exitRows, askLeave } from '../../shared/leave.js';
import { initToy, fxSettings } from '../../shared/fxmenu.js';
import { initFeedback } from '../../shared/feedback.js';
import { logo } from '../../shared/logos.js';
import { t, getLang, toggleLang, onLang, applyI18n } from '../../shared/i18n.js';
import { note, ui } from '../../shared/paper.js';
import { ic } from '../../shared/icons.js';
import { AVATARS, avId, avSvg, newAvatar } from '../../shared/avatars.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, sparks, smoke, wave, stream, zap, shake, move, word, slam, clearSlam, fly, boom, glow, calmFx } from '../../shared/juice.js';
import { joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, savedHost, clearSavedHost } from './host.js';
import { GROUPS, G, cardInfo, HAND_MAX, PLAYS, setsToWin, bestCover, MAX_PLAYERS, vetoOn } from './rules.js';
import { RULES, gName, actName } from './strings.js';
import { esc, cardHtml, cardName, cardBack, tileHtml, building, actIcon, actColor } from './cards.js';
import { sfx, buzz, unlockAudio } from './fx.js';
import { initPwa, keepAwake } from './pwa.js';
import { initHurry } from '../../shared/hurry.js';
import { initHScroll } from '../../shared/hscroll.js';
import { openPeek, bindPeek } from '../../shared/peek.js';
import { initLobby } from '../../shared/lobby.js';
import { isDesk, onFormFactor } from '../../shared/ff.js';
import { mountChat } from '../../shared/chat.js';
import { qrSvg } from '../../shared/qr.js';

const COLORS = ['#9c2430', '#2a50ae', '#12806f', '#7040b4', '#b98a34', '#3f7f95', '#b8541c', '#6d727b'];
const NAMES_ZH = ['沈先生', '老K', '白手套', '黑桃', '夜莺', '九爷', '金牙', '顾太太', '银狐', '左轮', '阿鬼', '掌柜', '红姐', '算盘'];
const NAMES_EN = ['Sterling', 'Vesper', 'Marlowe', 'Ledger', 'Duchess', 'Knox', 'Raven', 'Cutler', 'Madam X', 'Fletcher', 'Ash', 'Silas'];
const PRESETS = [
  { id: 'quick', icon: 'bolt', patch: { timer: true, turnSecs: 30, reactSecs: 4 } },
  { id: 'classic', icon: 'house', patch: { timer: false, reactSecs: 6 } },
  { id: 'big', icon: 'people', patch: { timer: true, turnSecs: 45, reactSecs: 5 } },
  { id: 'chill', icon: 'moon', patch: { timer: false, reactSecs: 10 } },
];
const TURN_LIST = [20, 30, 45, 60, 90, 120, 180];
const REACT_LIST = [3, 4, 5, 6, 8, 10, 12];
const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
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
  const saved = store('l', 'dr-me') || {};
  let key = store('s', 'dr-key');
  if (!key) { key = rid(); store('s', 'dr-key', key); }
  let tok = store('s', 'dr-tok');
  if (!tok) { tok = rid() + rid(); store('s', 'dr-tok', tok); }
  return {
    key,
    tok,
    name: getNick() || saved.name || '',
    emoji: saved.emoji ? avId(saved.emoji) : newAvatar(),
    color: COLORS.includes(saved.color) ? saved.color : COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

const app = { me: loadMe(), role: null, code: null, pub: null, hand: [], seq: -1, host: null, client: null, welcomed: false, lastN: -1, inGame: false, shownWin: 0, recvAt: 0, modal: null, codeShown: true, seenHand: null, sets: new Map(), playFrom: null, lines: [], resultsFor: 0 };

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'deal-rush', kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

const toast = (msg) => note(msg);

function modal(html, { tag = null, lock = false, wide = false } = {}) {
  clearSlam();
  closeModal();
  const back = document.createElement('div');
  back.className = 'lc-sheet-back dr-sheet';
  back.innerHTML = `<div class="lc-sheet ${wide ? 'wide' : ''}">${html}</div>`;
  const at = Date.now();
  back.addEventListener('click', (e) => { if (e.target === back && !lock && Date.now() - at > 400) closeModal(); });
  back.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal()));
  document.body.appendChild(back);
  app.modal = { el: back, tag };
  ui('rustle');
  return back.firstElementChild;
}
function closeModal() {
  if (!app.modal) return;
  app.modal.el.remove();
  app.modal = null;
}
const modalTag = () => app.modal?.tag || null;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && app.modal && !['pay', 'discard'].includes(modalTag()) && !(modes.on && modalTag()?.startsWith('react:'))) closeModal(); });

function show(screen) {
  for (const id of ['home', 'lobby', 'table']) {
    const el = document.getElementById(id);
    el.hidden = id !== screen;
  }
  if (screen !== 'table') { keepAwake(false); document.body.classList.remove('sh-my-turn'); clearSlam(); setMood('lobby'); setHeat(0); }
}

const P = (id) => app.pub?.players.find((p) => p.id === id);
const isHost = () => app.role === 'host';
const myTurn = () => app.pub && app.pub.phase === 'play' && app.pub.turn === app.me.key;
const canPlay = () => myTurn() && app.pub.stage === 'act';
function rawName(p) {
  if (!p) return '?';
  const m = p.bot && /^Bot (\d+)$/.exec(p.name || '');
  return m ? t('botName', { n: m[1] }) : p.name || '?';
}
const nm = (id) => (id === app.me.key && !modes.on ? t('you') : rawName(P(id)));
const av = (p, cls = '') => `<span class="lc-avatar ${cls}" style="--c:${esc(p?.color || '#6d727b')}">${avSvg(p?.emoji)}</span>`;
const goal = () => setsToWin(app.pub.phase === 'lobby' ? Math.max(2, seatedN()) : app.pub.order.length);
const seatedN = () => app.pub.players.filter((x) => !x.spectator).length;

function gCount(p, g) { return p.table.filter((e) => e.g === g).length; }
function gComplete(p, g) { const l = p.table.filter((e) => e.g === g); return l.length >= G[g].size && l.some((e) => !cardInfo(e.k).any); }
function rentFor(p, g) {
  const c = Math.min(gCount(p, g), G[g].size);
  if (!c) return 0;
  let r = G[g].rent[c - 1];
  if (gComplete(p, g)) { const u = p.ups[g]; if (u?.sky != null) r += 3; if (u?.term != null) r += 4; }
  return r;
}
const lockedIds = (p) => new Set(p.table.filter((e) => gComplete(p, e.g)).map((e) => e.id));

function setHtml(el, html) {
  if (!el || el._h === html) return false;
  el._h = html;
  el.innerHTML = html;
  return true;
}

function applyStatic() {
  applyI18n();
  $$('[data-langbtn]').forEach((b) => { b.textContent = getLang() === 'zh' ? 'EN' : '中文'; });
  $$('.bi[data-ic]').forEach((b) => { if (!b.firstChild) b.innerHTML = ic(b.dataset.ic); });
  $('#heroLogo').setAttribute('aria-label', t('gameName'));
  if (!app.pub || app.pub.phase === 'lobby') document.title = t('docTitle');
}

const randName = () => {
  const list = getLang() === 'en' ? NAMES_EN : NAMES_ZH;
  return list[Math.floor(Math.random() * list.length)] + (10 + Math.floor(Math.random() * 90));
};

function renderHow() {
  const art = [
    `<div class="hw-art">${actIcon('house')}</div>`,
    `<div class="hw-art fan3">${cardHtml('p:me:2', { mini: true })}${cardHtml('m5', { mini: true })}${cardHtml('veto', { mini: true })}</div>`,
    `<div class="hw-art">${actIcon('swipe')}</div>`,
    `<div class="hw-art row3" style="--g:${G.ea.color}">${building('ea', 0)}${building('ea', 1)}${building('ea', 2)}</div>`,
  ];
  setHtml($('#howto'), `<h2>${esc(t('howTitle'))}</h2><ol class="how-steps">${[1, 2, 3, 4].map((i) => `<li>${art[i - 1]}<div><b>${esc(t('how' + i))}</b><p>${esc(t('how' + i + 'd'))}</p></div></li>`).join('')}</ol>`);
}

function renderHome() {
  if (!$('#heroLogo').firstChild) $('#heroLogo').innerHTML = logo('deal-rush');
  if (!app.me.name) { app.me.name = randName(); store('l', 'dr-me', { name: app.me.name, emoji: app.me.emoji, color: app.me.color }); }
  $('#nameIn').value = app.me.name;
  const ma = $('#meAv');
  ma.innerHTML = avSvg(app.me.emoji);
  ma.style.setProperty('--c', app.me.color);
  setHtml($('#avPick'), `<div class="sh-label">${esc(t('pickToken'))}</div><div class="pick-row">${AVATARS.map((e, i) => `<button type="button" data-emoji="${e}" class="${e === app.me.emoji ? 'on' : ''}" aria-label="${esc(t('pickToken'))} ${i + 1}">${avSvg(e)}</button>`).join('')}</div><div class="sh-label">${esc(t('pickColor'))}</div><div class="pick-row colors">${COLORS.map((c) => `<button type="button" data-col="${c}" style="background:${c}" class="${c === app.me.color ? 'on' : ''}" aria-label="${c}"></button>`).join('')}</div>`);
  const code = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code && !$('#codeIn').value) $('#codeIn').value = code;
  const saved = savedHost();
  $('#resumeBox').hidden = !saved;
  if (saved) $('#resumeCode').textContent = saved.code;
  setHtml($('#homeFacts'), [['people', t('factPlayers')], ['clock', t('factTime')], ['mic', t('factVoice')]].map(([i, x]) => `<span>${ic(i)}${esc(x)}</span>`).join(''));
  renderHow();
}

function saveMe() {
  app.me.name = $('#nameIn').value.trim().slice(0, 20);
  store('l', 'dr-me', { name: app.me.name, emoji: app.me.emoji, color: app.me.color });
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
  app.sets = new Map();
  app.lines = [];
  app.resultsFor = 0;
  app.lobbyIds = null;
  app.asked = null;
  closeModal();
}

const modes = roomModes({
  app,
  table: '#table',
  who: (p) => (p.phase !== 'play' ? [] : p.stage === 'react' ? p.ask || [] : p.stage === 'pay' ? Object.keys(p.pending?.debts || {}) : [p.turn]),
  swap: () => { app.seenHand = null; closeModal(); },
  create: () => { if (needName()) beginHost(null, true); },
  join: beginJoin,
});

function beginHost(resume, pass) {
  const code = resume ? resume.code : randomCode();
  if (resume) app.me.key = resume.me.key;
  store('s', 'dr-key', app.me.key);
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
    onUpdate: (pub, mine) => { const prev = app.pub; app.hand = mine.hand; onPub(pub); modes.seen(pub, prev); },
    onFx,
    onReady: () => {},
    onError: () => toast(t('cantReach')),
    onToast: () => toast(t('need2')),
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
        if (m.spectator) toast(t('spectate'));
      } else if (m.t === 'state') {
        if (m.seq < app.seq && m.seq > 2) return;
        app.seq = m.seq;
        onPub(m.pub);
      } else if (m.t === 'hand') {
        app.hand = m.hand || [];
        if (app.pub && app.pub.phase !== 'lobby') { renderHand(); stagePrompts(); }
      } else if (m.t === 'fx') { if (m.k !== 'react' || m.from !== app.me.key) onFx(m); }
      else if (m.t === 'rejoin') join();
      else if (m.t === 'kicked') { toast(t('kicked')); leaveRoom(true); }
      else if (m.t === 'taken') { toast(t('seatTaken')); leaveRoom(true); }
      else if (m.t === 'err') { app.waiting = null; errToast(m.err); if (m.a === 'pay' || m.a === 'discard') setTimeout(() => { if (app.pub) stagePrompts(); }, 60); }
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
  const k = 'err_' + e;
  const s = t(k);
  if (s !== k) { toast(s); sfx.bad(); }
}

function send(m) {
  if (app.role === 'host') return m.t === 'act' ? app.host.act(m) : app.host.react(m);
  if (app.client) app.client.send(m);
  return null;
}

function act(a, extra = {}) {
  if (!app.pub) return null;
  const pd = app.pub.pending;
  const on = !pd?.id ? undefined : a === 'veto' ? vetoOn(pd, extra.for || app.me.key) : a === 'pay' ? pd.id : undefined;
  const m = { t: 'act', a, ctx: app.pub.turnId, lap: app.pub.lap, on, ...extra };
  const res = send(m);
  if (res) { errToast(res); if (a === 'pay' || a === 'discard') setTimeout(() => { if (app.pub) stagePrompts(); }, 60); }
  if (app.role === 'client') {
    let n = 0;
    app.waiting = m;
    const again = () => {
      if (!app.client || !app.pub || app.waiting !== m || app.pub.turnId !== m.ctx || n++ >= 2) return;
      app.client.send(m);
      setTimeout(again, 2500);
    };
    setTimeout(again, 2500);
  }
  return res;
}

function onFx(m) {
  if (m.k === 'react') { word(seatEl(m.from), m.e, { size: 58, ms: 1300, rise: 90 }); move(seatEl(m.from), 'pop'); ui('pop'); }
  if (m.k === 'chat') toast(`${nm(m.from)}: ${m.text}`);
}

function describe(e) {
  const c = (k) => (!k ? '' : cardInfo(k).type === 'wild' ? t(cardInfo(k).any ? 'wildAny' : 'wildTwo') : cardName(k));
  switch (e.k) {
    case 'place': return t('l_place', { a: nm(e.pid), c: c(e.card), g: gName(e.g) });
    case 'bank': return t('l_bank', { a: nm(e.pid), m: e.v });
    case 'rent': return (e.targets.length === 1 ? t('l_rentOne', { a: nm(e.pid), b: nm(e.targets[0]), g: gName(e.g), m: e.amount }) : t('l_rentAll', { a: nm(e.pid), g: gName(e.g), m: e.amount })) + (e.double ? t('l_double') : '');
    case 'action': return e.targets.length === 1 ? t('l_actionOn', { a: nm(e.pid), b: nm(e.targets[0]), n: actName(e.card) }) : t('l_action', { a: nm(e.pid), n: actName(e.card) });
    case 'veto': return t(e.blocked ? 'l_veto' : 'l_vetoBack', { a: nm(e.pid) });
    case 'paid': return t(e.amount < e.owed ? 'l_paidAll' : 'l_paid', { a: nm(e.pid), b: nm(e.to), m: e.amount });
    case 'broke': return t('l_broke', { a: nm(e.pid) });
    case 'took': return t('l_took', { a: nm(e.pid), b: nm(e.from), c: c(e.card) });
    case 'swapped': return t('l_swapped', { a: nm(e.pid), b: nm(e.with) });
    case 'takeover': return t('l_takeover', { a: nm(e.pid), b: nm(e.from), g: gName(e.g) });
    case 'blocked': return t('l_blocked');
    case 'upgrade': return t('l_upgrade', { a: nm(e.pid), n: actName(e.card), g: gName(e.g) });
    case 'payday': return t('l_payday', { a: nm(e.pid) });
    case 'timeout': return t('l_timeout', { a: nm(e.pid) });
    case 'hurry': return e.pid ? t('l_hurry', { a: nm(e.pid) }) : t('l_hurryAll');
    case 'reshuffle': return t('l_reshuffle');
    case 'move': return t('l_move', { a: nm(e.pid), g: gName(e.g) });
    case 'upsdrop': return t('l_upsdrop', { a: nm(e.pid), g: gName(e.g) });
    case 'enter': return t('l_enter', { a: nm(e.pid) });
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
  }
  if (app.modal && ['custom', 'invite'].includes(modalTag())) closeModal();
  show('table');
  keepAwake(pub.phase === 'play');
  const fresh = app.lastN < 0;
  const evs = fresh ? [] : pub.log.filter((e) => e.n > app.lastN);
  if (pub.log.length) app.lastN = Math.max(app.lastN, pub.log[pub.log.length - 1].n);
  if (fresh) app.lines = pub.log.map(describe).filter(Boolean).slice(-14);
  const before = new Map((prev?.players || []).map((p) => [p.id, p.sets.slice()]));
  const cam = rects(evs);
  mood(pub);
  renderTable();
  if (fresh && pub.phase === 'play' && pub.log.some((e) => e.k === 'start') && pub.log.length < 6) dealOut();
  const missed = document.hidden || evs.filter((e) => e.k === 'turn').length > 1 || evs.filter((e) => e.k !== 'broke').length > 12;
  playEvents(evs, cam, missed ? (document.hidden ? 0 : 3) : evs.length);
  if (prev && prev.phase !== 'lobby' && !missed) {
    for (const p of pub.players) {
      const was = before.get(p.id) || [];
      const fresh2 = p.sets.filter((g) => !was.includes(g));
      if (!fresh2.length) continue;
      fresh2.forEach((g, i) => setTimeout(() => setRise(p.id, g, p.sets.length), 640 + i * 260));
    }
  }
  stagePrompts();
  if (pub.phase === 'over' && app.shownWin !== pub.round) {
    app.shownWin = pub.round;
    setTimeout(() => { if (app.pub?.phase === 'over') winShow(); }, 1100);
    setTimeout(() => { if (app.pub?.phase === 'over') renderResults(); }, 2600);
  }
}

function mood(pub) {
  if (pub.phase === 'over') { setMood('victory'); setHeat(0); return; }
  const top = Math.max(0, ...pub.players.filter((p) => !p.spectator).map((p) => p.sets.length));
  const g = goal();
  setMood(top >= g - 1 && g > 1 ? 'tension' : 'play');
  setHeat(Math.min(1, top / g));
}

function inviteUrl() { return `${location.origin}${location.pathname}?room=${app.code}`; }

function curPreset(st) {
  const p = PRESETS.find((x) => x.patch.timer === st.timer && x.patch.reactSecs === st.reactSecs && (!st.timer || x.patch.turnSecs === st.turnSecs));
  return p ? p.id : 'custom';
}

function renderLobby() {
  const p = app.pub;
  applyStatic();
  $('#topCode').innerHTML = `<span class="${app.codeShown ? '' : 'blur'}">${esc(app.code || p.code)}</span>${ic('eye')}`;
  const seated = p.players.filter((x) => !x.spectator);
  const n = seated.length;
  $('#lobbyCount').textContent = `${n}/${MAX_PLAYERS}`;
  const want = Math.min(MAX_PLAYERS, Math.max(6, n + 2));
  const empties = Math.max(0, want - n);
  setHtml($('#lobbyPlayers'), seated.map((x) => `<div class="sh-seat vt ${x.id === app.me.key ? 'me' : ''} ${!x.on && !x.bot ? 'off' : ''}" data-pid="${esc(x.id)}">${av(x)}<span class="nm">${esc(rawName(x))}</span><span class="tg">${x.id === p.hostId ? ic('crown') : ''}${x.bot ? ic('robot') : ''}</span>${isHost() && x.id !== app.me.key ? `<button class="x" data-kick="${esc(x.id)}" aria-label="${esc(t('remove'))}">${ic('x')}</button>` : ''}</div>`).join('')
    + Array.from({ length: empties }, () => `<div class="sh-seat empty"><span class="lc-avatar ghost">${ic('plus')}</span><span class="nm">${esc(t('emptySeat'))}</span><span class="tg"></span></div>`).join(''));
  const st = p.settings;
  const cur = curPreset(st);
  const ro = isHost() ? '' : 'ro';
  setHtml($('#presets'), PRESETS.map((pr) => `<button class="sh-pre ${cur === pr.id ? 'on' : ''} ${ro}" data-preset="${pr.id}"><span class="ic">${ic(pr.icon)}</span><b>${esc(t('p_' + pr.id))}</b><small>${esc(t('p_' + pr.id + 'd'))}</small></button>`).join('')
    + `<button class="sh-pre custom ${cur === 'custom' ? 'on' : ''}" data-action="custom"><span class="ic">${ic('gear')}</span><b>${esc(t('custom'))}</b><small>${esc(t(cur === 'custom' ? 'customOn' : 'customSub'))}</small></button>`);
  setHtml($('#lobbyChips'), `<button class="lc-chip ${st.timer ? 'on' : ''} ${ro}" data-action="custom">${esc(st.timer ? t('chipTimer', { s: st.turnSecs }) : t('chipNoTimer'))}</button><button class="lc-chip ${ro}" data-action="custom">${esc(t('chipVeto', { s: st.reactSecs }))}</button><span class="lc-chip">${esc(t('chipDecks', { n: p.decks }))}</span><span class="lc-chip on">${esc(t('chipGoal', { n: goal() }))}</span>`);
  const short = Math.max(0, 2 - n);
  $('#startBtn').disabled = short > 0;
  $('#startWhy').textContent = short ? t('needMore', { n: short }) : t('readyGo', { n });
  lobbyUi().update();
  const ids = seated.map((x) => x.id);
  if (app.lobbyIds) {
    ids.filter((id) => !app.lobbyIds.includes(id)).slice(0, 5).forEach((id) => { const el = $(`#lobbyPlayers [data-pid="${CSS.escape(id)}"]`); if (el?.offsetParent) { move(el, 'drop'); burst(el, { n: 9, kinds: ['ember'], colors: GOLD, speed: 5, size: 9, life: 40 }); } });
    if (ids.length < app.lobbyIds.length) ui('peel');
  }
  app.lobbyIds = ids;
}

let lobbyRef = null;
function lobbyUi() {
  if (!lobbyRef) {
    lobbyRef = initLobby({
      root: '#lobby',
      game: 'deal-rush',
      name: () => t('gameName'),
      tagline: () => t('tagline'),
      code: () => app.code || app.pub?.code || '',
      link: () => inviteUrl(),
      shown: () => app.codeShown,
      toggleShown: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
      count: () => (app.pub ? seatedN() : 0),
      min: () => 2,
      host: () => isHost(),
      me: () => app.me.key,
      players: () => (app.pub?.players || []).filter((x) => !x.spectator),
      invite: () => openInvite(),
      preview: () => `<div class="lobby-fan pv-fan" aria-hidden="true">${['p:ea:2', 'm5', 'swipe', 'r:me:ce', 'w:oc:ea:4'].map((k, i) => `<div class="lf" style="--i:${i - 2}">${cardHtml(k)}</div>`).join('')}</div>${$('#howto').innerHTML}`,
    });
  }
  return lobbyRef;
}

function openInvite() {
  const url = inviteUrl();
  const msg = `${t('inviteMsg')} ${app.code} ${url}`;
  modal(`<h2>${esc(t('invite'))}</h2><div class="inv-code">${esc(app.code)}</div><div class="qr">${qrSvg(url)}</div><div class="sh-actions"><a class="lc-btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-m="copy">${esc(t('copyLink'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-m="share">${esc(t('share'))}</button>` : ''}</div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('close'))}</button></div>`, { tag: 'invite' });
}

function customRows() {
  const st = app.pub.settings;
  const n = Math.max(2, seatedN());
  const ro = isHost() ? '' : 'ro';
  return `<div class="sh-setrow"><span>${esc(t('s_timer'))}<small>${esc(t('s_timerd'))}</small></span><button class="sh-tog ${st.timer ? 'on' : ''} ${ro}" data-set="timer" aria-pressed="${st.timer}"></button></div>
    ${st.timer ? `<div class="sh-setrow"><span>${esc(t('s_turn'))}<small>${esc(t('s_turnd'))}</small></span><div class="sh-step ${ro}"><button data-set="turnSecs" data-d="-1">−</button><b>${esc(t('secs', { n: st.turnSecs }))}</b><button data-set="turnSecs" data-d="1">+</button></div></div>` : ''}
    <div class="sh-setrow"><span>${esc(t('s_react'))}<small>${esc(t('s_reactd'))}</small></span><div class="sh-step ${ro}"><button data-set="reactSecs" data-d="-1">−</button><b>${esc(t('secs', { n: st.reactSecs }))}</b><button data-set="reactSecs" data-d="1">+</button></div></div>
    <h3 class="set-h">${esc(t('s_info'))}</h3>
    <div class="sh-setrow"><span>${esc(t('s_goal'))}<small>${esc(t('s_goald'))}</small></span><b class="set-val">${esc(t('chipGoal', { n: setsToWin(n) }))}</b></div>
    <div class="sh-setrow"><span>${esc(t('s_decks'))}<small>${esc(t('s_decksd'))}</small></span><b class="set-val">${esc(t('chipDecks', { n: app.pub.decks }))}</b></div>
    <div class="sh-setrow"><span>${esc(t('s_plays'))}</span><b class="set-val">${esc(t('nPlays', { n: PLAYS }))}</b></div>
    <div class="sh-setrow"><span>${esc(t('s_hand'))}</span><b class="set-val">${esc(t('nCards', { n: HAND_MAX }))}</b></div>`;
}
function openCustom() {
  modal(`<h2>${esc(t('customTitle'))}</h2><div class="sh-set" id="customSets">${customRows()}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('done'))}</button></div>`, { tag: 'custom' });
}
function refreshCustom() {
  if (modalTag() !== 'custom') return;
  const box = document.getElementById('customSets');
  if (box) setHtml(box, customRows());
}
function changeSetting(el) {
  if (!isHost()) return;
  const st = app.pub.settings;
  const k = el.dataset.set;
  let patch;
  if (k === 'timer') patch = { timer: !st.timer };
  else {
    const list = k === 'turnSecs' ? TURN_LIST : REACT_LIST;
    let i = list.indexOf(st[k]);
    if (i < 0) i = list.findIndex((v) => v > st[k]) - (Number(el.dataset.d) > 0 ? 1 : 0);
    patch = { [k]: list[Math.max(0, Math.min(list.length - 1, i + Number(el.dataset.d)))] };
  }
  ui('tap');
  app.host.act({ a: 'settings', patch });
}

function groupPips(p) {
  return GROUPS.filter((g) => gCount(p, g.id)).map((g) => {
    const c = Math.min(gCount(p, g.id), g.size);
    const full = gComplete(p, g.id);
    const u = p.ups[g.id] || {};
    return `<span class="pg ${full ? 'full' : ''}" data-g="${g.id}" style="--g:${g.color}" title="${esc(gName(g.id))} ${c}/${g.size}">${full ? ic('lock') : ''}${u.sky != null ? '<i class="up"></i>' : ''}${u.term != null ? '<i class="up"></i>' : ''}${Array.from({ length: g.size }, (_, i) => `<i class="${g.size - i <= c ? '' : 'e'}"></i>`).join('')}</span>`;
  }).join('');
}

function oppHtml(p, pub) {
  const turn = pub.turn === p.id && pub.phase === 'play';
  const pd = pub.pending;
  const hitMe = pub.stage === 'react' && pd && pd.targets.includes(p.id) && pd.chain[p.id] % 2 === 0;
  const win = pub.phase === 'over' && pub.winner === p.id;
  const close = pub.phase === 'play' && p.sets.length === goal() - 1;
  return `<button class="oboard vt ${turn ? 'turn' : ''} ${p.on || p.bot ? '' : 'off'} ${hitMe ? 'hit' : ''} ${win ? 'win' : ''}" data-pid="${esc(p.id)}">
    <span class="ob-head">${av(p, 'sm')}<b class="nm">${esc(rawName(p))}</b></span>
    <span class="ob-stats"><span class="ob-sets ${close ? 'hot' : ''}" title="${esc(t('oppSets'))}">${ic('lock')}${p.sets.length}/${goal()}</span><span class="ob-bank" title="${esc(t('oppBank'))}">${ic('coin')}${p.worth}M</span><span class="ob-hand" title="${esc(t('oppHand'))}">${ic('cards')}${p.hand}</span></span>
    <span class="ob-groups">${groupPips(p) || `<em>${esc(t('noCities'))}</em>`}</span>
  </button>`;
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
  const n = list.length;
  box.classList.toggle('grid', isDesk() && n > 6);
  box.classList.toggle('few', n <= 3);
  if (!isDesk()) initHScroll(box)?.update();
  const cur = box.querySelector('.oboard.turn');
  if (!cur || isDesk() || performance.now() - (box._scrollAt || 0) < 600) return;
  const r = cur.getBoundingClientRect();
  const br = box.getBoundingClientRect();
  if (r.left >= br.left && r.right <= br.right && r.top >= br.top && r.bottom <= br.bottom) return;
  box._scrollAt = performance.now();
  box.scrollTo({ left: cur.offsetLeft - br.width / 2 + r.width / 2, top: cur.offsetTop - br.height / 2 + r.height / 2, behavior: calmFx() ? 'auto' : 'smooth' });
}

function colsHtml(p, { movable = false } = {}) {
  return GROUPS.filter((g) => gCount(p, g.id)).map((g) => {
    const cards = p.table.filter((e) => e.g === g.id);
    const full = gComplete(p, g.id);
    const u = p.ups[g.id] || {};
    const c = Math.min(cards.length, g.size);
    const ups = [['sky', u.sky], ['term', u.term]].filter((x) => x[1] != null).map(([k]) => `<div class="tile up" title="${esc(actName(k))}">${building(k)}<span>${esc(actName(k))}</span></div>`).join('');
    return `<div class="gcol ${full ? 'full' : ''}" data-g="${g.id}" style="--g:${g.color}">
      <div class="gc-head"><b>${esc(gName(g.id))}</b><span class="gc-n">${full ? ic('lock') : ''}${c}/${g.size}</span><span class="gc-rent" title="${esc(t('t_rent'))}">${ic('coin')}${rentFor(p, g.id)}M</span></div>
      <div class="lots">${cards.map((e) => tileHtml(e, g.id, { movable })).join('')}${Array.from({ length: g.size - c }, () => '<i class="lot"></i>').join('')}${ups}</div>
    </div>`;
  }).join('');
}

function vaultHtml(p, id = '') {
  const n = Math.min(10, Math.ceil(p.worth / 2));
  return `<${id ? 'button' : 'div'} class="vault" ${id ? `id="${id}" data-action="mybank"` : ''}><span class="v-coins">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span><span class="v-body"><span class="v-dial">${actIcon('veto')}</span></span><span class="v-amt"><small>${esc(t('bank'))}</small><b>${p.worth}M</b></span></${id ? 'button' : 'div'}>`;
}

function mineHtml(p) {
  const cols = colsHtml(p, { movable: canPlay() });
  const g = goal();
  return `<div class="myboard vt" data-pid="${esc(p.id)}">
    <div class="mb-sets ${g > 4 ? 'many' : ''}" title="${esc(t('setsOf', { n: p.sets.length, g }))}">${Array.from({ length: g }, (_, i) => `<i class="${i < p.sets.length ? 'on' : ''}">${ic('lock')}</i>`).join('')}<b>${esc(t('setsOf', { n: p.sets.length, g }))}</b></div>
    <div class="cols">${cols || `<p class="empty-note">${esc(t('emptyTable'))}</p>`}</div>${vaultHtml(p, 'myBank')}
  </div>`;
}

function nowText(pub) {
  const me = app.me.key;
  const pd = pub.pending;
  if (pub.phase === 'over') return [t('now_over'), false];
  if (P(me)?.spectator) return [t('watching'), false];
  const tn = nm(pub.turn);
  if (pub.stage === 'act') return pub.turn === me ? [PLAYS - pub.plays > 0 ? t('now_act', { n: PLAYS - pub.plays }) : t('now_actDone'), true] : [t('now_wait', { name: tn }), false];
  if (pub.stage === 'react') return pd && pd.targets.includes(me) && pd.chain[me] % 2 === 0 ? [t('now_reactMe'), true] : [t('now_react'), false];
  if (pub.stage === 'pay') return pd?.debts?.[me] != null ? [t('now_payMe'), true] : [t('now_pay', { n: Object.keys(pd?.debts || {}).length }), false];
  if (pub.stage === 'discard') return pub.turn === me ? [t('now_discardMe', { n: HAND_MAX }), true] : [t('now_discard', { name: tn }), false];
  return ['', false];
}

function renderTable() {
  const pub = app.pub;
  if (!pub || pub.phase === 'lobby') return;
  const me = P(app.me.key);
  const over = pub.phase === 'over';
  const tp = P(pub.turn);
  setHtml($('#phaseTitle'), esc(over ? t('now_over') : myTurn() ? t('turnYou') : t('turnOf', { name: rawName(tp) })));
  setHtml($('#phaseSub'), esc(t('goalSub', { n: goal() })));
  document.body.classList.toggle('sh-my-turn', canPlay());
  const [nt, urgent] = nowText(pub);
  const nl = $('#nowLine');
  const next = pub.order[(pub.order.indexOf(pub.turn) + 1) % pub.order.length];
  setHtml(nl, `${canPlay() ? `<span class="plays">${Array.from({ length: PLAYS }, (_, i) => `<i class="${i < PLAYS - pub.plays ? 'on' : ''}"></i>`).join('')}</span>` : ''}<b>${esc(nt)}</b>${over || !tp ? '' : next === app.me.key ? `<small class="me">${esc(t('turnNextYou'))}</small>` : `<small>${esc(t('now_next', { name: nm(next) }))}</small>`}`);
  nl.classList.toggle('mine', urgent);
  const opps = pub.order.filter((id) => id !== app.me.key).map(P).filter(Boolean);
  renderOpps(opps, pub);
  $('#deckCount').textContent = pub.deck;
  setHtml($('#deckCard'), cardBack());
  setHtml($('#discPile'), `${pub.discardTop ? cardHtml(pub.discardTop) : '<div class="card slot"></div>'}<small>${esc(t('discardPile'))}</small>`);
  setHtml($('#mine'), me && !me.spectator ? mineHtml(me) : `<p class="empty-note">${esc(t('watching'))}</p>`);
  const logBox = placeLog();
  setHtml(logBox, logHtml());
  logBox.parentElement.scrollTop = logBox.parentElement.scrollHeight;
  const showRes = over && app.resultsFor === pub.round;
  $('#game').hidden = showRes;
  $('#results').hidden = !showRes;
  $('#dock').hidden = showRes || !me;
  $('#dock').classList.toggle('watch', !!me?.spectator);
  renderHand();
  fitMine();
  const ttl = `${myTurn() && pub.phase === 'play' ? '● ' : ''}${t('gameName')}`;
  if (document.title !== ttl) document.title = ttl;
  timerTick();
}

function renderHand() {
  const pub = app.pub;
  if (!pub) return;
  const ok = canPlay();
  const hand = $('#hand');
  const ids = app.hand.map((c) => c.id);
  const html = app.hand.map((c, i) => `<div class="hc" data-id="${c.id}" style="--hz:${i}">${cardHtml(c.k, { id: c.id, cls: ok ? 'can' : '' })}</div>`).join('') || `<p class="empty-note">${esc(t('noHand'))}</p>`;
  const changed = setHtml(hand, html);
  hand.classList.toggle('idle', !ok);
  $('#endBtn').hidden = !ok;
  $('#endBtn').textContent = t('endTurn');
  $('#endBtn').classList.toggle('primary', pub.plays >= PLAYS);
  const meP = P(app.me.key);
  const over = app.hand.length > HAND_MAX;
  setHtml($('#dockInfo'), meP ? `<span class="me-chip vt ${over ? 'full' : ''}" data-pid="${esc(meP.id)}">${av(meP, 'sm')}<span class="o-body"><b class="nm">${esc(rawName(meP))}</b><small>${esc(t('handCount', { n: app.hand.length }))}/${HAND_MAX}</small></span></span>` : '');
  if (changed) layoutFan();
  const seen = app.seenHand;
  app.seenHand = new Set(ids);
  if (!seen || !changed || calmFx()) return;
  const deck = $('#deckCard').getBoundingClientRect();
  let k = 0;
  for (const id of ids) {
    if (seen.has(id)) continue;
    const slot = hand.querySelector(`.hc[data-id="${id}"] .card`);
    if (!slot) continue;
    const r = slot.getBoundingClientRect();
    const dx = deck.left + deck.width / 2 - (r.left + r.width / 2);
    const dy = deck.top + deck.height / 2 - (r.top + r.height / 2);
    slot.animate([{ transform: `translate(${dx}px, ${dy}px) perspective(700px) rotateY(180deg) scale(.6)`, opacity: 0.3 }, { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 40}px) perspective(700px) rotateY(40deg) scale(1.12)`, opacity: 1, offset: 0.65 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: k * 90, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' });
    if (k === 0) setTimeout(() => sfx.draw(), 40);
    k++;
  }
}

const logHtml = () => (isDesk() ? app.lines : app.lines.slice(-1)).map((l) => `<p>${esc(l)}</p>`).join('');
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
  d.innerHTML = cardHtml(k, { cls: 'big' });
  return d.firstElementChild;
}
function peekCard(el) {
  const c = fullCard(el);
  if (c) openPeek(c, { natural: true, cls: 'dr-peek', width: 10, maxH: 10 });
}
bindPeek(document.getElementById('table'), '[data-k]', { pick: fullCard, opts: () => ({ natural: true, cls: 'dr-peek', width: 10, maxH: 10 }) });

function fitMine() {
  const cols = $('#mine .cols');
  if (!cols || !cols.clientHeight) return;
  const board = cols.parentElement;
  const k = `${cols.clientWidth}x${cols.clientHeight}`;
  if (board._fit === k) return;
  board._fit = k;
  const max = isDesk() ? (innerHeight <= 760 ? 54 : 60) : Math.min(43, Math.floor(innerWidth / 8.5));
  const over = () => cols.scrollHeight > cols.clientHeight + 1 || cols.scrollWidth > cols.clientWidth + 1;
  let tw = max;
  for (; tw >= 12; tw -= tw > 30 ? 3 : 2) {
    board.style.setProperty('--tw', `${tw}px`);
    board.classList.toggle('tight', tw < 34);
    board.classList.toggle('tiny', tw < 20);
    if (!over()) break;
  }
  app.mineSmall = tw < 34;
}

function fitPay() {
  const list = $('.dr-sheet .pay-list');
  if (!list) return;
  for (let w = isDesk() ? 84 : 72; w >= 50; w -= 4) {
    list.style.setProperty('--mw', `${w}px`);
    if (list.scrollHeight <= list.clientHeight + 1) return;
  }
  list.style.setProperty('--mw', '60px');
}

let fitAt = '';
function refit() {
  const k = `${innerWidth}x${$('#table').clientHeight}x${$('#mat').clientHeight}`;
  if (k === fitAt || !app.pub || app.pub.phase === 'lobby') return;
  fitAt = k;
  layoutFan();
  fitMine();
  fitPay();
}
if (window.ResizeObserver) { const ro = new ResizeObserver(refit); ro.observe($('#table')); ro.observe($('#mat')); }

function layoutFan() {
  const hand = $('#hand');
  const hs = initHScroll(hand);
  const slots = [...hand.querySelectorAll('.hc')];
  const n = slots.length;
  if (!n) return;
  const mid = (n - 1) / 2;
  const w = slots[0].offsetWidth || 96;
  const h = slots[0].offsetHeight || 138;
  let spread = Math.min(4, 22 / Math.max(1, n));
  const room = hand.clientWidth - 28;
  let step = n > 1 ? Math.min(w + 4, (room - Math.sin(spread * mid * Math.PI / 180) * h * 2.6 - w) / (n - 1)) : 0;
  const scrolls = n > 1 && step < w * 0.62;
  if (scrolls) { step = w * 0.62; spread = 0; }
  hand.classList.toggle('scrolls', scrolls);
  slots.forEach((s, i) => {
    const d = i - mid;
    s.style.setProperty('--ml', i ? `${(step - w).toFixed(1)}px` : '0px');
    s.style.setProperty('--r', `${(d * spread).toFixed(2)}deg`);
    s.style.setProperty('--y', `${scrolls ? 0 : (Math.abs(d) * Math.abs(d) * 1.4 * spread / 5).toFixed(1)}px`);
  });
  hs?.update();
}
addEventListener('resize', refit);

let hurryUi = null;
function hurryTick() {
  const p = app.pub;
  if (!hurryUi) {
    const el = $('#timer');
    if (!el) return;
    hurryUi = initHurry({ mount: el.parentNode, before: el, onHurry: () => { if (isHost()) { app.host.act({ a: 'hurry' }); ui('tap'); } } });
  }
  const others = p?.stage === 'pay' ? Object.keys(p.pending?.debts || {}).filter((id) => id !== app.me.key) : [p?.turn].filter((id) => id && id !== app.me.key);
  const can = isHost() && p && p.phase === 'play' && !p.left && ['act', 'pay', 'discard'].includes(p.stage) && others.length > 0;
  if (!can) { hurryUi.update(null); return; }
  const who = others.map(nm).join(', ');
  hurryUi.update(`${p.turnId}:${p.stage}`, who);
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
  const warn = rem < 8000;
  el.classList.toggle('warn', warn);
  const sec = Math.ceil(rem / 1000);
  if (warn && sec > 0 && sec !== timerTick.s && nowText(p)[1]) { sfx.tick(); move(el, 'pop'); }
  timerTick.s = sec;
}
setInterval(timerTick, 500);

const GOLD = ['#e6bd74', '#e2c684', '#f6e3b0'];
const RED = '#e2564a';
const WARM = '#f7e6c4';
const COLD = '#b9c8e6';

let slamBusy = 0;
function say(title, { ms = 1100, now = false, ...o } = {}) {
  const at = performance.now();
  const hold = now ? 0 : Math.max(0, slamBusy - at);
  if (hold > 1700) return;
  slamBusy = at + hold + ms + 180;
  setTimeout(() => { if (app.pub && app.pub.phase !== 'lobby' && !app.modal) slam(title, { ms, ...o }); }, hold);
}

function cine(html, ms, cls = '') {
  const d = document.createElement('div');
  d.className = `dfx ${cls}`;
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = html;
  document.body.append(d);
  setTimeout(() => d.classList.add('out'), ms);
  setTimeout(() => d.remove(), ms + 240);
  return d;
}
function sweep(el, delay = 0) {
  if (!el || calmFx()) return;
  setTimeout(() => {
    const r = el.isConnected && el.getBoundingClientRect();
    if (!r?.width) return;
    const d = document.createElement('div');
    d.className = 'sweep';
    d.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    d.innerHTML = '<i></i>';
    document.body.append(d);
    d.firstChild.animate([{ transform: 'translateX(-110%)' }, { transform: 'translateX(180%)' }], { duration: 620, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'both' }).onfinish = () => d.remove();
  }, delay);
}
function boltLock(el) {
  if (calmFx()) return;
  const r = rectOf(el);
  if (!r) return;
  const d = document.createElement('div');
  d.className = 'boltlock';
  d.style.left = `${r.left + r.width / 2}px`;
  d.style.top = `${r.top + r.height / 2}px`;
  d.innerHTML = ic('lock');
  document.body.append(d);
  d.animate([
    { transform: 'scale(2.6) rotate(-90deg)', opacity: 0 },
    { transform: 'scale(1) rotate(-90deg)', opacity: 1, offset: 0.2, easing: 'cubic-bezier(.3,0,.2,1)' },
    { transform: 'scale(1) rotate(0)', opacity: 1, offset: 0.42 },
    { transform: 'scale(1) rotate(0)', opacity: 1, offset: 0.8 },
    { transform: 'scale(.9)', opacity: 0 },
  ], { duration: 1050, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' }).onfinish = () => d.remove();
  setTimeout(() => { sparks(d, { n: 20, color: '#ffc56a', speed: 11 }); wave(d, { color: '#f6e3b0', size: 120, width: 12, life: 24 }); }, 210);
}
function slashes(at) {
  if (calmFx() || !at) return;
  const c = { x: at.left + at.width / 2, y: at.top + at.height / 2 };
  const len = Math.max(150, at.width * 1.5);
  [-20, 0, 20].forEach((o, i) => {
    const d = document.createElement('i');
    d.className = 'slash';
    d.style.cssText = `width:${len}px;left:${c.x - len / 2 + o * 0.6}px;top:${c.y + o}px`;
    document.body.append(d);
    d.animate([{ transform: 'rotate(-32deg) translateX(-40%) scaleX(0)', opacity: 1 }, { transform: 'rotate(-32deg) scaleX(1)', opacity: 1, offset: 0.35 }, { transform: 'rotate(-32deg) translateX(30%) scaleX(.2)', opacity: 0 }], { duration: 360, delay: i * 45, easing: 'ease-out', fill: 'both' }).onfinish = () => d.remove();
  });
}
function spotlight(from, to) {
  if (calmFx() || !from || !to) return;
  const a = rectOf(from);
  const b = rectOf(to);
  const d = cine('<i class="spot"></i>', 760);
  const p = (r) => `translate(${r.left + r.width / 2}px,${r.top + r.height / 2}px)`;
  d.firstChild.animate([{ transform: p(a), opacity: 0 }, { transform: p(a), opacity: 1, offset: 0.2 }, { transform: p(b), opacity: 1 }], { duration: 760, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
}
function vaultDoors(title, sub, ms = 900) {
  slamBusy = performance.now() + ms + 180;
  setTimeout(() => {
    if (!app.pub || app.pub.phase === 'lobby' || app.modal) return;
    clearSlam();
    cine(`<div class="vd l"></div><div class="vd r"></div><div class="vw">${actIcon('veto')}</div><div class="vt-t"><b>${esc(title)}</b><small>${esc(sub)}</small></div>`, ms);
    setTimeout(() => { shake(1); const c = { x: innerWidth / 2, y: innerHeight * 0.41 }; sparks(c, { n: 44, color: '#ffc56a', speed: 24, life: 34 }); smoke(c, { n: 12, color: '#6b6054', size: 70, speed: 7 }); }, 200);
  }, 0);
}

function turnCall() {
  sfx.turn();
  buzz([40, 40, 40]);
  glow($('#nowLine'), { color: '#e6bd74' });
  if (slamBusy > performance.now()) return;
  say(t('turnYou'), { color: '#e6bd74', ms: 560, rays: false, tone: 'light' });
}

function clampRect(r) {
  const w = Math.max(20, r.width);
  const h = Math.max(20, r.height);
  return { left: Math.max(-w / 2, Math.min(innerWidth - w / 2, r.left)), top: Math.max(-h / 2, Math.min(innerHeight - h / 2, r.top)), width: w, height: h };
}
const rectOf = (el) => (el ? clampRect(el.getBoundingClientRect ? el.getBoundingClientRect() : el) : null);
function boardEl(pid) { return pid === app.me.key ? $('#mine .cols') || $('#hand') : $(`#opps [data-pid="${CSS.escape(pid)}"]`); }
function seatEl(pid) { return pid === app.me.key ? $('.me-chip') || $('#hand') : boardEl(pid); }
function groupEl(pid, g) { return pid === app.me.key ? $(`#mine .gcol[data-g="${g}"]`) : $(`#opps [data-pid="${CSS.escape(pid)}"] .pg[data-g="${g}"]`); }
function bankEl(pid) { return pid === app.me.key ? $('#myBank') : $(`#opps [data-pid="${CSS.escape(pid)}"] .ob-bank`); }
const discEl = () => $('#discPile .card') || $('#discPile');
function spotEl(pid, g, k) {
  const box = groupEl(pid, g);
  if (!box) return null;
  if (pid === app.me.key) return [...box.querySelectorAll('.tile')].filter((x) => !k || x.dataset.k === k).pop() || box;
  return box.querySelector('i:not(.e):not(.up)') || box;
}
function srcOf(pid) {
  if (pid === app.me.key && app.playFrom && performance.now() - app.playFrom.at < 4000) { const r = app.playFrom.r; app.playFrom = null; return r; }
  return rectOf(seatEl(pid));
}

function rects(evs) {
  const cam = new Map();
  for (const e of evs) {
    if (e.k === 'took' || e.k === 'takeover') cam.set(e, [rectOf(spotEl(e.from, e.g, e.card) || boardEl(e.from))]);
    if (e.k === 'swapped') cam.set(e, [rectOf($(`#mine .tile[data-k="${CSS.escape(e.take)}"]`)), rectOf($(`#mine .tile[data-k="${CSS.escape(e.give)}"]`))]);
  }
  return cam;
}

function landCity(pid, g, k, power = 1) {
  const el = spotEl(pid, g, k);
  if (!el) return;
  el.style.visibility = '';
  const c = G[g].color;
  smoke(el, { n: 8, size: 26, speed: 3.4, color: '#5a5048' });
  sparks(el, { n: 10 * power, color: '#ffcf86', speed: 8 * power });
  burst(el, { n: 8 * power, kinds: ['ember'], colors: [c, '#f6e3b0'], speed: 5 * power, size: 9, life: 40 });
  wave(el, { color: c, size: 80 * power, width: 10, life: 24, squash: 0.45 });
  move(el, 'thud');
}

function setRise(pid, g, n) {
  const box = groupEl(pid, g);
  if (!box) return;
  const mine = pid === app.me.key;
  const c = G[g].color;
  const parts = mine ? [...box.querySelectorAll('.tile .bld')] : [box];
  sfx.build();
  if (!calmFx()) {
    parts.forEach((b, i) => b.animate([{ transform: 'translateY(24%) scaleY(.35)', filter: 'brightness(.4)' }, { transform: 'none', filter: 'brightness(2.1)', offset: 0.7 }, { transform: 'none', filter: 'brightness(1)' }], { duration: 760, delay: i * 90, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'backwards' }));
  }
  setTimeout(() => {
    const box = groupEl(pid, g) || boardEl(pid);
    sfx.set();
    wave(box, { color: '#e6bd74', size: mine ? 260 : 150, width: 22, life: 36 });
    wave(box, { color: c, size: mine ? 180 : 100, width: 14, delay: 90 });
    sweep(mine ? box : boardEl(pid));
    boltLock(box);
    sfx.lock();
    burst(box, { n: mine ? 24 : 12, kinds: ['ember'], colors: [c, '#e6bd74'], speed: mine ? 9 : 6, size: 11, life: 56 });
    shake(mine ? 0.5 : 0.25);
    glow(box, { color: '#e6bd74', ms: 1200 });
  }, 420);
  if (app.pub?.phase !== 'play') return;
  if (mine) {
    buzz([40, 30, 80]);
    say(t('tc_set'), { sub: t('setDoneToast', { n, g: goal() }), art: `<div class="row3" style="--g:${c}">${building(g, 0)}${building(g, 2)}${building(g, 1)}</div>`, color: '#e6bd74', ms: 1050 });
  } else setTimeout(() => { const r = rectOf(boardEl(pid)); if (r) word({ x: r.left + r.width / 2, y: r.top + r.height / 2 + 72 }, t('setDone'), { color: '#e6bd74', size: 32, rise: 12 }); }, 420);
}

function dealOut() {
  say(t('tc_start'), { sub: t('tc_startSub', { n: goal() }), art: `<div class="row3">${['ea', 'me', 'oc'].map((g, i) => `<span style="--g:${G[g].color}">${building(g, i)}</span>`).join('')}</div>`, color: '#e2c684', ms: 1050 });
  sfx.deal();
  const deck = rectOf($('#deckCard'));
  $$('#opps .oboard').slice(0, 10).forEach((el, i) => {
    const to = rectOf(el);
    if (to.left > innerWidth - 20 || to.top > innerHeight) return;
    for (let k = 0; k < 3; k++) fly(cardBack(), deck, to, { delay: i * 60 + k * 90, dur: 420, flip: 180, spin: 20 - k * 20, scale: 0.6, onLand: () => { if (k === 2) move(el, 'pop'); } });
  });
}

function winShow() {
  const pub = app.pub;
  const w = P(pub.winner);
  const won = pub.winner === app.me.key;
  const played = pub.order.includes(app.me.key);
  const c = w?.sets?.length ? G[w.sets[0]].color : '#e6bd74';
  say(won ? t('tc_winYou') : t('tc_win', { name: rawName(w) }), { sub: won || !played ? '' : t('tc_lose'), art: `<div class="row3">${(w?.sets || []).slice(0, 4).map((g, i) => `<span style="--g:${G[g].color}">${building(g, (i + 1) % 3)}</span>`).join('')}</div>`, color: won ? '#e6bd74' : '#9aa4b8', ms: 1250, now: true });
  const el = boardEl(pub.winner);
  if (won) sfx.win(); else if (played) sfx.lose(); else sfx.set();
  pub.order.filter((id) => id !== pub.winner).slice(0, 8).forEach((id) => stream(bankEl(id) || seatEl(id), bankEl(pub.winner) || el, { n: won ? 9 : 5, size: 17, dur: 720 }));
  wave(el, { color: '#e6bd74', size: 360, width: 34, life: 44 });
  wave(el, { color: c, size: 240, width: 24, delay: 160, life: 40 });
  sparks(el, { n: won ? 60 : 24, color: '#ffc56a', speed: 20, life: 40 });
  burst(el, { n: won ? 26 : 12, kinds: ['coin'], colors: GOLD, speed: 13, size: 13, life: 80, floor: innerHeight - 20 });
  if (won) shake(0.6);
}

function aim(pid, color = RED) {
  const el = seatEl(pid);
  move(el, 'hit');
  wave(el, { color, size: 110, width: 12, life: 26 });
}

function playedCard(e, k, from) {
  const c = actColor(k);
  fly(cardHtml(k), from, discEl(), { spin: 8, dur: 440, scale: 1.05, trail: '#f7e6c4', onLand: () => {
    move(discEl(), 'thud');
    sfx.deal();
    wave(discEl(), { color: c, size: 130, width: 14 });
    burst(discEl(), { n: 10, kinds: ['ember', 'ember'], colors: [c, '#f7e6c4'], speed: 7 });
  } });
  const src = seatEl(e.pid);
  setTimeout(() => (e.targets || []).slice(0, 12).forEach((x, i) => setTimeout(() => {
    if (['swipe', 'swap', 'takeover', 'debt'].includes(k)) zap(src, seatEl(x), { color: c, width: k === 'takeover' ? 11 : 7 });
    aim(x, c);
  }, i * 60)), 470);
}

function vetoSlam(e) {
  const el = seatEl(e.pid);
  const c = COLD;
  const foe = seatEl(e.pid === e.target ? e.by : e.target);
  const at = rectOf(el);
  const card = app.pub?.discardTop && app.pub.discardTop !== 'veto' ? app.pub.discardTop : 'veto';
  const mine = [e.pid, e.target, e.by].includes(app.me.key);
  const hitShield = () => {
    const el = seatEl(e.pid);
    sfx.veto();
    const title = t(e.blocked ? 'tc_veto' : 'tc_vetoBack');
    if (mine && !calmFx()) vaultDoors(title, nm(e.pid));
    else say(title, { sub: nm(e.pid), art: actIcon('veto'), color: c, ms: 850, now: true });
    shake(0.6);
    move(el, 'thud');
    wave(el, { color: WARM, size: 230, width: 26 });
    sparks(el, { n: 30, color: '#ffc56a', speed: 18 });
    burst(el, { n: 14, kinds: ['shard'], colors: ['#8b9097', '#5b6068', '#e2c684'], speed: 11, size: 12, gravity: 0.5 });
    fly(cardHtml(card), at, discEl(), { spin: 200, dur: 620, arc: 120, scale: 0.8 });
  };
  fly(cardHtml(card), foe, el, { dur: 340, arc: 30, scale: 1.15, spin: 12, onLand: hitShield });
}

function inView(el) {
  const s = el.closest('#opps');
  if (!s) return true;
  const a = el.getBoundingClientRect();
  const b = s.getBoundingClientRect();
  const x = a.left + a.width / 2;
  const y = a.top + a.height / 2;
  return x > b.left && x < b.right && y > b.top && y < b.bottom;
}

function payStream(e) {
  const from = bankEl(e.pid) || seatEl(e.pid);
  const to = bankEl(e.to) || seatEl(e.to);
  const big = e.amount >= 8;
  sfx.rent();
  move(seatEl(e.pid), 'hit');
  word(e.pid === app.me.key ? from : seatEl(e.pid), `-${e.amount}M`, { color: RED, size: 30 + Math.min(18, e.amount * 2) });
  let hits = 0;
  stream(from, to, { n: Math.min(24, 4 + e.amount * 2), size: 15 + Math.min(6, e.amount / 2), dur: 640, gap: 42, onHit: (i, last) => {
    const to = bankEl(e.to) || seatEl(e.to);
    if (hits++ % 4 === 0) { move(to, 'pop', { ms: 200 }); sparks(to, { n: 5, color: '#f6e3b0', speed: 7 }); }
    if (!last) return;
    sfx.coin();
    move(to, 'thud');
    word(to, `+${e.amount}M`, { color: '#9bd3a4', size: 32 + Math.min(20, e.amount * 2) });
    wave(to, { color: '#d8a94f', size: 110 + e.amount * 12, width: 14 });
    if (big) shake(0.35);
  } });
  (e.cards || []).filter((k) => ['prop', 'wild'].includes(cardInfo(k).type)).slice(0, 4).forEach((k, i) => fly(cardHtml(k), boardEl(e.pid), boardEl(e.to), { delay: 120 + i * 110, dur: 560, spin: 20, scale: 0.7 }));
}

function takeover(e, from) {
  const c = G[e.g].color;
  const to = groupEl(e.pid, e.g) || boardEl(e.pid);
  const vic = boardEl(e.from);
  say(t('tc_takeover'), { sub: t('l_takeover', { a: nm(e.pid), b: nm(e.from), g: gName(e.g) }), art: `<div class="row3" style="--g:${c}">${building(e.g, 0)}${building(e.g, 2)}${building(e.g, 1)}</div>`, color: '#d8413a', ms: 1200, now: true });
  sfx.takeover();
  shake(1);
  boom(from, { color: '#d8413a', power: 0.7 });
  move(vic, 'hit');
  slashes(from);
  const n = Math.min(4, e.num || 3);
  for (let i = 0; i < n; i++) {
    fly(`<span class="fbld" style="--g:${c}">${building(e.g, i)}</span>`, from, to, { delay: 260 + i * 170, dur: 620, spin: 20 - i * 14, arc: 150, trail: c, onLand: () => {
      const to = groupEl(e.pid, e.g) || boardEl(e.pid);
      sfx.place();
      move(to, 'thud', { ms: 260 });
      smoke(to, { n: 5, size: 26, color: '#4a4038' });
      burst(to, { n: 8, kinds: ['ember'], colors: [c, '#f7e6c4'], speed: 8 });
      if (i === n - 1) { sfx.set(); wave(to, { color: c, size: 240, width: 24 }); }
    } });
  }
  setTimeout(() => sfx.steal(), 240);
  if (e.from === app.me.key) buzz([80, 40, 80, 40, 120]);
}

function playEvents(evs, cam, live) {
  if (!evs.length) return;
  let delay = 0;
  const me = app.me.key;
  let line = false;
  const turnEv = evs.filter((e) => e.k === 'turn').pop();
  const shown = new Set(evs.slice(Math.max(0, evs.length - live)).filter((e) => e.k !== 'turn' || e === turnEv));
  for (const e of evs) {
    const show = shown.has(e);
    const d = describe(e);
    if (d) {
      line = true;
      app.lines.push(d);
      if (app.lines.length > 14) app.lines.shift();
      const involved = e.pid === me || e.to === me || e.from === me || e.with === me || (e.targets || []).includes(me);
      if (show && involved && e.pid !== me && ['took', 'swapped', 'broke', 'hurry'].includes(e.k)) toast(d);
    }
    if (!show) continue;
    const at = delay;
    const run = (f) => setTimeout(f, at);
    switch (e.k) {
      case 'turn':
        if (e.pid === me) run(turnCall);
        else run(() => {
          const seat = boardEl(e.pid);
          move(seat, 'pop');
          for (let i = 0; i < Math.min(3, e.drew); i++) fly(cardBack(), $('#deckCard'), seat, { delay: i * 90, dur: 400, spin: 14, flip: 180, scale: 0.5, onLand: () => { if (!i) { move(boardEl(e.pid), 'pop'); sfx.draw(); } } });
        });
        break;
      case 'place': {
        const from = srcOf(e.pid);
        const spot = spotEl(e.pid, e.g, e.card);
        if (spot && !calmFx()) spot.style.visibility = 'hidden';
        run(() => fly(cardHtml(e.card), from, spotEl(e.pid, e.g, e.card) || boardEl(e.pid), { spin: -6, scale: 0.6, from: 1, trail: G[e.g].color, onLand: () => { landCity(e.pid, e.g, e.card, e.pid === me ? 1.4 : 1); sfx.place(); } }));
        break;
      }
      case 'bank': {
        const from = srcOf(e.pid);
        run(() => fly(cardHtml(e.card), from, bankEl(e.pid), { spin: 14, scale: 0.35, from: 1, arc: 60, onLand: () => {
          const b = bankEl(e.pid);
          move(b, 'thud');
          sfx.coin();
          burst(b, { n: 4 + e.v, kinds: ['coin'], colors: GOLD, speed: 6, size: 10, life: 40, gravity: 0.5 });
          sparks(b, { n: 8 + e.v, color: '#ffcf86', speed: 9 });
          word(b, `+${e.v}M`, { color: '#9bd3a4', size: 28 + e.v * 2 });
        } }));
        break;
      }
      case 'rent': {
        const from = srcOf(e.pid);
        run(() => {
          const c = G[e.g].color;
          fly(app.pub.discardTop ? cardHtml(app.pub.discardTop) : cardBack(), from, discEl(), { spin: 8, dur: 440, scale: 1.05, trail: '#d8a94f', onLand: () => {
            move(discEl(), 'thud');
            ui('stamp');
            sparks(discEl(), { n: 14, color: '#ffc56a', speed: 11 });
            wave(discEl(), { color: '#d8a94f', size: 150, width: 16 });
            word(discEl(), `${e.amount}M`, { color: '#e6bd74', size: 40 + e.amount * 2 });
            if (e.double) { say(t('tc_double'), { sub: `${e.amount}M`, art: actIcon('double'), color: '#e6bd74', ms: 750 }); sfx.slam(); shake(0.4); }
          } });
          const g = groupEl(e.pid, e.g);
          glow(g, { color: c });
          move(g, 'pop');
          e.targets.slice(0, 14).forEach((x, i) => setTimeout(() => aim(x, '#e6bd74'), 480 + i * 50));
        });
        break;
      }
      case 'action': {
        const from = srcOf(e.pid);
        run(() => playedCard(e, e.card, from));
        break;
      }
      case 'payday': {
        const from = srcOf(e.pid);
        run(() => playedCard(e, 'payday', from));
        if (e.pid !== me) setTimeout(() => { for (let i = 0; i < Math.min(2, e.drew); i++) fly(cardBack(), $('#deckCard'), seatEl(e.pid), { delay: i * 100, dur: 400, flip: 180, scale: 0.5 }); }, at + 460);
        break;
      }
      case 'upgrade': {
        const from = srcOf(e.pid);
        run(() => fly(`<span class="fbld">${building(e.card)}</span>`, from, groupEl(e.pid, e.g), { spin: 0, arc: 150, dur: 560, onLand: () => {
          const to = groupEl(e.pid, e.g);
          sfx.build();
          move(to, 'thud');
          smoke(to, { n: 9, size: 34 });
          sparks(to, { n: 14, color: '#ffb45a' });
          wave(to, { color: '#f7e6c4', size: 170, width: 18 });
          word(to, `+${e.card === 'sky' ? 3 : 4}M`, { color: '#e6bd74', size: 42 });
          shake(0.3);
        } }));
        break;
      }
      case 'veto': run(() => vetoSlam(e)); delay += 260; break;
      case 'blocked':
        run(() => { const el = seatEl(e.pid); smoke(el, { n: 8, color: '#4a4640' }); word(el, t('tc_blocked'), { color: '#b5ada0', size: 30 }); });
        break;
      case 'paid': run(() => payStream(e)); delay += 160; break;
      case 'broke':
        run(() => { const el = seatEl(e.pid); sfx.bad(); if (!inView(el)) return; move(el, 'hit'); smoke(el, { n: 5 }); word(el, t('tc_broke'), { color: '#b5ada0', size: 32 }); });
        break;
      case 'took': {
        const from = cam?.get(e)?.[0] || rectOf(boardEl(e.from));
        const spot = spotEl(e.pid, e.g, e.card);
        if (spot && !calmFx()) spot.style.visibility = 'hidden';
        run(() => {
          const near = e.from === me || e.pid === me;
          sfx.steal();
          move(boardEl(e.from), 'hit');
          if (near) spotlight(from, boardEl(e.pid));
          slashes(from);
          smoke(from, { n: 10, size: 34, color: '#2b2a30' });
          burst(from, { n: 8, kinds: ['ember'], colors: [G[e.g].color, '#f7e6c4'], speed: 10, size: 7 });
          if (near) say(t(e.from === me ? 'tc_robbed' : 'tc_swiped'), { sub: d, art: `<div class="sl-card">${cardHtml(e.card)}</div>`, color: e.from === me ? RED : COLD, ms: 950, rays: false });
          word(boardEl(e.from), t('tc_swiped'), { color: '#b9c8e6', size: 40 });
          fly(cardHtml(e.card), from, spotEl(e.pid, e.g, e.card) || boardEl(e.pid), { spin: 28, flip: 360, dur: 640, arc: 170, scale: 0.65, trail: '#b9c8e6', onLand: () => { landCity(e.pid, e.g, e.card, 1.5); sfx.place(); } });
          if (e.from === me) { sfx.robbed(); shake(0.5); buzz([60, 40, 60]); }
        });
        delay += 240;
        break;
      }
      case 'swapped': {
        const [a, b] = cam?.get(e) || [];
        run(() => {
          const x = boardEl(e.pid);
          const y = boardEl(e.with);
          sfx.steal();
          slashes(a || rectOf(y));
          zap(x, y, { color: '#8fc4c8', width: 3 });
          fly(cardHtml(e.take), a || y, x, { spin: 24, flip: 360, dur: 640, arc: 150, scale: 0.7, trail: '#8fc4c8', onLand: () => { const at = boardEl(e.pid); move(at, 'pop'); sfx.place(); wave(at, { color: '#8fc4c8', size: 130 }); } });
          fly(cardHtml(e.give), b || x, y, { spin: -24, flip: -360, dur: 640, arc: 60, scale: 0.7, trail: '#e6bd74', onLand: () => { const at = boardEl(e.with); move(at, 'pop'); wave(at, { color: '#e6bd74', size: 130 }); } });
          word(seatEl(e.with), t('tc_swap'), { color: '#8fc4c8', size: 40 });
        });
        delay += 240;
        break;
      }
      case 'takeover': {
        const from = cam?.get(e)?.[0] || rectOf(boardEl(e.from));
        run(() => takeover(e, from));
        delay += 420;
        break;
      }
      case 'move': run(() => { const el = spotEl(e.pid, e.g, e.card); move(el, 'flip'); wave(el, { color: G[e.g].color, size: 90, width: 10 }); ui('pop'); }); break;
      case 'upsdrop':
        run(() => { const el = groupEl(e.pid, e.g) || boardEl(e.pid); sfx.slam(); smoke(el, { n: 14, size: 40, color: '#4a443d' }); burst(el, { n: 18, kinds: ['shard'], colors: ['#8f7a48', '#5b6470', '#f7e6c4'], speed: 8 }); move(el, 'hit'); });
        break;
      case 'discard':
        run(() => { for (let i = 0; i < Math.min(4, e.num); i++) fly(cardBack(), seatEl(e.pid), discEl(), { delay: i * 80, dur: 380, spin: 30, scale: 0.8, onLand: () => { if (!i) { move(discEl(), 'thud'); sfx.deal(); } } }); });
        break;
      case 'reshuffle':
        run(() => { sfx.deal(); for (let i = 0; i < 5; i++) fly(cardBack(), discEl(), $('#deckCard'), { delay: i * 60, dur: 420, spin: 180, flip: 180 }); setTimeout(() => move($('#deckCard'), 'spin'), 520); });
        break;
      case 'timeout': run(() => { word(seatEl(e.pid), t('tc_timeout'), { color: RED, size: 32 }); move(seatEl(e.pid), 'hit'); sfx.bad(); }); break;
      case 'hurry': run(() => { glow($('#timer'), { color: RED }); move($('#timer'), 'hit'); sfx.tick(); if (e.pid) aim(e.pid, '#e6bd74'); }); break;
      default: break;
    }
    delay = Math.min(1500, delay + 150);
  }
  if (line) { const box = placeLog(); setHtml(box, logHtml()); box.parentElement.scrollTop = box.parentElement.scrollHeight; }
}

function pickList(title, items, cb, { sub = '' } = {}) {
  const card = modal(`<h2>${esc(title)}</h2>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}<div class="pick-list">${items.map((it, i) => `<button class="pick ${it.disabled ? 'off' : ''}" data-i="${i}" ${it.disabled ? 'disabled' : ''}>${it.html}</button>`).join('')}</div><div class="sh-actions"><button class="lc-btn ghost" data-close>${esc(t('cancel'))}</button></div>`, { wide: items.length > 4 });
  card.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { const it = items[Number(b.dataset.i)]; closeModal(); ui('tap'); cb(it.v); }));
}

function targetTile(p, noteText) {
  return `<span class="tgt-board">${av(p, 'sm')}<span class="tgt-t"><b>${esc(rawName(p))}</b><small>${esc(noteText)}</small><span class="ob-groups">${groupPips(p)}</span></span></span>`;
}

function pickTarget(title, cb, filter = () => true, noteFn = (p) => t('targetNote', { m: p.worth, s: p.sets.length })) {
  const others = app.pub.order.filter((id) => id !== app.me.key).map(P).filter(Boolean);
  const items = others.map((p) => ({ v: p.id, html: targetTile(p, noteFn(p)), disabled: !filter(p) }));
  if (!items.some((x) => !x.disabled)) { toast(t('nobody')); sfx.bad(); return; }
  items.sort((a, b) => a.disabled - b.disabled);
  pickList(title, items, cb);
}

function pickCity(pid, title, cb) {
  const p = P(pid);
  const locked = lockedIds(p);
  const items = p.table.map((e) => ({ v: e.id, disabled: locked.has(e.id), html: `${cardHtml(e.k)}<small>${esc(locked.has(e.id) ? t('inSet') : gName(e.g))}</small>` }));
  pickList(title, items, cb);
}

function cardMenu(id, slotEl) {
  const pub = app.pub;
  const c = app.hand.find((x) => x.id === id);
  if (!c) return;
  const me = P(app.me.key);
  const i = cardInfo(c.k);
  const opts = [];
  const left = PLAYS - pub.plays;
  const go = (fn) => () => { if (slotEl?.isConnected) app.playFrom = { r: rectOf(slotEl), at: performance.now() }; fn(); };
  const cnt = (g) => ({ a: Math.min(gCount(me, g) + 1, G[g].size), b: G[g].size });
  if (i.type === 'prop') opts.push({ g: i.g, label: t('o_place', { g: gName(i.g), ...cnt(i.g) }), run: go(() => act('play', { id, g: i.g })) });
  if (i.type === 'wild') for (const g of i.gs) if (!i.any || gCount(me, g)) opts.push({ g: g, label: t('o_placeAs', { g: gName(g), ...cnt(g) }), run: go(() => act('play', { id, g })) });
  if (i.type === 'wild' && i.any && !opts.length) for (const g of GROUPS) opts.push({ g: g.id, label: t('o_placeAs', { g: gName(g.id), ...cnt(g.id) }), run: go(() => act('play', { id, g: g.id })) });
  if (i.type === 'rent') {
    const dbl = app.hand.find((x) => x.k === 'double');
    for (const g of i.gs) {
      const r = rentFor(me, g);
      if (!r) continue;
      const fire = (double) => (i.any ? pickTarget(t('whoPays', { m: r * (double ? 2 : 1) }), (tg) => go(() => act('play', { id, g, target: tg, double }))()) : go(() => act('play', { id, g, double }))());
      opts.push({ label: t('o_rent', { g: gName(g), m: r, who: t(i.any ? 'o_rentOne' : 'o_rentAll') }), run: () => fire(undefined) });
      if (dbl && left >= 2) opts.push({ label: t('o_rentDouble', { g: gName(g), m: r * 2 }), run: () => fire(dbl.id) });
    }
    if (!opts.length) opts.push({ label: t('o_noRent'), disabled: true });
  }
  if (i.type === 'action') {
    switch (c.k) {
      case 'payday': opts.push({ label: t('o_payday'), run: go(() => act('play', { id })) }); break;
      case 'house': opts.push({ label: t('o_house'), run: go(() => act('play', { id })) }); break;
      case 'debt': opts.push({ label: t('o_debt'), run: () => pickTarget(t('whoPays5'), (tg) => go(() => act('play', { id, target: tg }))()) }); break;
      case 'swipe': opts.push({ label: t('o_swipe'), run: () => pickTarget(t('swipeWho'), (tg) => pickCity(tg, t('whichCity'), (take) => go(() => act('play', { id, target: tg, take }))()), (p) => p.table.some((e) => !lockedIds(p).has(e.id))) }); break;
      case 'swap': opts.push({
        label: t('o_swap'), run: () => {
          const mineFree = me.table.filter((e) => !lockedIds(me).has(e.id));
          if (!mineFree.length) { toast(t('needLoose')); sfx.bad(); return; }
          pickTarget(t('swapWho'), (tg) => pickCity(tg, t('theirCity'), (take) => pickCity(app.me.key, t('yourCity'), (give) => go(() => act('play', { id, target: tg, take, give }))())), (p) => p.table.some((e) => !lockedIds(p).has(e.id)));
        },
      }); break;
      case 'takeover': opts.push({
        label: t('o_takeover'), run: () => pickTarget(t('takeWho'), (tg) => {
          const p = P(tg);
          pickList(t('whichSet'), p.sets.map((g) => ({ v: g, html: `<span class="sw" style="--g:${G[g].color}">${building(g, 2)}</span><span class="tgt-t"><b>${esc(gName(g))}</b><small>${esc(t('rentTag', { n: rentFor(p, g) }))}</small></span>` })), (g) => go(() => act('play', { id, target: tg, g }))());
        }, (p) => p.sets.length > 0, (p) => t('targetSets', { s: p.sets.length })),
      }); break;
      case 'sky':
      case 'term': {
        const ok = me.sets.filter((g) => !G[g].noUp && (c.k === 'sky' ? me.ups[g]?.sky == null : me.ups[g]?.sky != null && me.ups[g]?.term == null));
        for (const g of ok) opts.push({ label: t('o_build', { g: gName(g), n: c.k === 'sky' ? 3 : 4 }), run: go(() => act('play', { id, g })) });
        if (!ok.length) opts.push({ label: t(c.k === 'sky' ? 'o_needSet' : 'o_needSky'), disabled: true });
        break;
      }
      case 'veto': opts.push({ label: t('o_veto'), disabled: true }); break;
      case 'double': opts.push({ label: t('o_double'), disabled: true }); break;
      default: break;
    }
  }
  if (i.type !== 'prop' && i.type !== 'wild') opts.push({ label: t('o_bank', { m: i.v }), run: go(() => act('play', { id, as: 'bank' })), bank: true });
  const card = modal(`<div class="menu-card">${cardHtml(c.k, { cls: 'big' })}</div><div class="menu-opts">${opts.map((o, n) => `<button class="lc-btn wide ${o.disabled ? 'ghost' : o.bank ? 'ghost' : n === 0 ? 'primary' : ''}" data-o="${n}" ${o.disabled ? 'disabled' : ''}>${o.g ? `<span class="dot" style="--g:${G[o.g].color}"></span>` : ic(o.bank ? 'coin' : o.disabled ? 'lock' : i.type === 'rent' ? 'coin' : 'play')}<span>${esc(o.label)}</span></button>`).join('')}<button class="lc-btn ghost wide" data-close>${esc(t('cancel'))}</button></div>`, { tag: 'card:' + id });
  card.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => { const o = opts[Number(b.dataset.o)]; closeModal(); ui('tap'); o.run(); }));
}

function boardSheet(pid) {
  const p = P(pid);
  if (!p) return;
  const notes = p.bank.map((b) => cardHtml(b.k, { mini: true })).join('');
  const safety = GROUPS.filter((g) => gCount(p, g.id)).map((g) => `<li><span class="dot" style="--g:${g.color}"></span>${esc(gName(g.id))}: ${esc(gComplete(p, g.id) ? t('safeSet') : t('looseSet'))}</li>`).join('');
  modal(`<div class="bs-head">${av(p)}<div><h2>${esc(rawName(p))}</h2><p class="bs-stats">${ic('lock')}${esc(t('setsOf', { n: p.sets.length, g: goal() }))} ${ic('coin')}${p.worth}M ${ic('cards')}${p.hand}</p></div></div>
    <div class="cols sheetcols">${colsHtml(p, { movable: pid === app.me.key && canPlay() }) || `<p class="empty-note">${esc(t('noCities'))}</p>`}</div>
    ${notes ? `<h3 class="set-h">${esc(t('bank'))}</h3><div class="bs-bank">${notes}</div>` : ''}
    ${safety ? `<ul class="safety">${safety}</ul>` : ''}
    <div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`, { wide: true });
}

function stagePrompts() {
  const pub = app.pub;
  const pd = pub.pending;
  const tag = modalTag();
  if (pub.phase !== 'play') { if (tag && /^(react|pay|discard)/.test(tag)) closeModal(); return; }
  const me = app.me.key;
  if (pub.stage === 'react' && pd) {
    const vetoes = app.hand.filter((c) => c.k === 'veto').length;
    const imTarget = pd.targets.includes(me) && pd.chain[me] % 2 === 0;
    const counters = pd.by === me ? pd.targets.filter((x) => pd.chain[x] % 2 === 1) : [];
    const step = pd.id ?? pub.turnId;
    const ask = imTarget ? `${me}:${step}:${pd.chain[me]}` : `${me}:${step}:${counters}`;
    const key = `react:${ask}:${vetoes}`;
    if (tag === key) return;
    if (app.asked === ask && !tag?.startsWith('react:') && !(modes.on && pub.ask?.includes(me))) return;
    if (imTarget) {
      app.asked = ask;
      const who = nm(pd.by);
      const what = pd.a === 'rent' ? t('w_rent', { name: who, m: pd.amount }) : pd.a === 'charge' ? t('w_charge', { name: who, m: pd.amount }) : pd.a === 'swipe' ? t('w_swipe', { name: who, c: cardName(pd.take) }) : pd.a === 'swap' ? t('w_swap', { name: who, c: cardName(pd.take), g: cardName(pd.give) }) : t('w_takeover', { name: who, s: gName(pd.g) });
      const shown = pd.a === 'swipe' || pd.a === 'swap' ? cardHtml(pd.take) : pd.a === 'takeover' ? `<div class="row3" style="--g:${G[pd.g].color}">${building(pd.g, 1)}${building(pd.g, 2)}</div>` : pd.k ? cardHtml(pd.k) : `<span class="a-coin">${ic('coin')}</span>`;
      const card = modal(`<div class="alert-head"><span class="alert-ic hot">${ic('target')}</span><h2>${esc(pd.chain[me] ? t('vetoedBack') : t('incoming'))}</h2></div><div class="alert-body">${shown}<p>${esc(what)}</p></div><div class="menu-opts">${vetoes ? `<button class="lc-btn primary wide big" data-veto>${ic('lock')}${esc(t('vetoIt', { n: vetoes }))}</button>` : `<p class="muted">${esc(t('noVeto'))}</p>`}<button class="lc-btn ghost wide" data-close>${esc(t('letIt'))}</button></div>`, { tag: key, lock: modes.on });
      card.querySelector('[data-close]').addEventListener('click', () => { if (modes.on) act('allow'); });
      card.querySelector('[data-veto]')?.addEventListener('click', () => { closeModal(); act('veto'); });
      sfx.aimed();
      buzz(vetoes ? [60, 40, 60] : 40);
      return;
    }
    if (counters.length && vetoes) {
      app.asked = ask;
      const card = modal(`<div class="alert-head"><span class="alert-ic">${ic('shield')}</span><h2>${esc(t('vetoed'))}</h2></div><p>${esc(t('vetoedBy', { names: counters.map(nm).join(', ') }))}</p><div class="menu-opts">${counters.map((x) => `<button class="lc-btn primary wide" data-for="${esc(x)}">${ic('shield')}${esc(t('vetoFor', { name: nm(x) }))}</button>`).join('')}<button class="lc-btn ghost wide" data-close>${esc(t('accept'))}</button></div>`, { tag: key, lock: modes.on });
      card.querySelector('[data-close]')?.addEventListener('click', () => { if (modes.on) act('allow'); });
      card.querySelectorAll('[data-for]').forEach((b) => b.addEventListener('click', () => { closeModal(); act('veto', { for: b.dataset.for }); }));
      return;
    }
    if (tag?.startsWith('react:')) closeModal();
    return;
  }
  if (tag?.startsWith('react:')) closeModal();
  if (pub.stage === 'pay' && pd?.debts?.[me] != null) {
    if (modalTag() === 'pay') return;
    payModal(pd.debts[me], pd.by);
    return;
  }
  if (modalTag() === 'pay') closeModal();
  if (pub.stage === 'discard' && pub.turn === me && app.hand.length > HAND_MAX) {
    if (modalTag() === 'discard') return;
    discardModal(app.hand.length - HAND_MAX);
    return;
  }
  if (modalTag() === 'discard') closeModal();
}

function payModal(owed, to) {
  const me = P(app.me.key);
  const items = [
    ...me.bank.map((b) => ({ id: b.id, k: b.k, v: cardInfo(b.k).v, where: t('bank') })),
    ...me.table.filter((e) => cardInfo(e.k).v > 0).map((e) => ({ id: e.id, k: e.k, v: cardInfo(e.k).v, where: gName(e.g) })),
    ...Object.values(me.ups).flatMap((u) => [['sky', u.sky], ['term', u.term]].filter((x) => x[1] != null)).map(([k, id]) => ({ id, k, v: cardInfo(k).v, where: t('payUp') })),
  ];
  const sel = new Set();
  const bankItems = items.filter((x) => x.where === t('bank'));
  const cover = bestCover(bankItems.map((x) => x.v), owed);
  if (cover) cover.forEach((i) => sel.add(bankItems[i].id));
  else for (const it of bankItems) sel.add(it.id);
  const total = items.reduce((a, x) => a + x.v, 0);
  const card = modal(`<div class="alert-head"><span class="alert-ic gold">${ic('coin')}</span><h2>${esc(t('payTitle', { name: nm(to), m: owed }))}</h2></div><p class="muted">${esc(t('payHint'))}</p><div class="pay-list">${items.map((it) => `<button class="pay-item" data-id="${it.id}">${cardHtml(it.k, { mini: true })}<small>${esc(it.where)}</small></button>`).join('')}</div><div class="pay-foot"><span id="paySum" class="muted"></span><button class="lc-btn primary" id="payGo">${esc(t('payGo'))}</button></div>`, { tag: 'pay', lock: true, wide: true });
  const upd = () => {
    let s2 = 0;
    card.querySelectorAll('.pay-item').forEach((b) => { const on = sel.has(Number(b.dataset.id)); b.classList.toggle('on', on); if (on) s2 += items.find((x) => x.id === Number(b.dataset.id)).v; });
    card.querySelector('#paySum').textContent = t('paySel', { a: s2, b: owed });
    card.querySelector('#payGo').disabled = !(s2 >= owed || s2 >= total);
  };
  card.querySelectorAll('.pay-item').forEach((b) => b.addEventListener('click', () => { const id = Number(b.dataset.id); if (sel.has(id)) sel.delete(id); else sel.add(id); ui('tap'); upd(); }));
  card.querySelector('#payGo').addEventListener('click', () => { closeModal(); act('pay', { ids: [...sel] }); });
  upd();
  fitPay();
}

function discardModal(n) {
  const sel = new Set();
  const card = modal(`<h2>${esc(t('discTitle'))}</h2><p class="muted">${esc(t('discHint', { max: HAND_MAX, n }))}</p><div class="pay-list">${app.hand.map((c) => `<button class="pay-item" data-id="${c.id}">${cardHtml(c.k, { mini: true })}</button>`).join('')}</div><div class="pay-foot"><span></span><button class="lc-btn primary" id="discGo" disabled>${esc(t('discGo'))}</button></div>`, { tag: 'discard', lock: true, wide: true });
  const upd = () => { card.querySelectorAll('.pay-item').forEach((b) => b.classList.toggle('on', sel.has(Number(b.dataset.id)))); card.querySelector('#discGo').disabled = sel.size !== n; };
  card.querySelectorAll('.pay-item').forEach((b) => b.addEventListener('click', () => { const id = Number(b.dataset.id); if (sel.has(id)) sel.delete(id); else if (sel.size < n) sel.add(id); ui('tap'); upd(); }));
  card.querySelector('#discGo').addEventListener('click', () => { closeModal(); act('discard', { ids: [...sel] }); });
  fitPay();
}

function ranking() {
  const pub = app.pub;
  return pub.order.map(P).filter(Boolean).sort((a, b) => (b.id === pub.winner) - (a.id === pub.winner) || b.sets.length - a.sets.length || b.worth - a.worth);
}

function renderResults() {
  const pub = app.pub;
  if (!pub || pub.phase !== 'over') return;
  if (modalTag() !== null && modalTag() !== 'menu') closeModal();
  app.resultsFor = pub.round;
  const w = P(pub.winner);
  const rk = ranking();
  const pod = [rk[1], rk[0], rk[2]];
  const places = [2, 1, 3];
  setHtml($('#results'), `
    <div class="lc-podium">${pod.map((p, i) => (p ? `<div class="pd p${places[i]}">${places[i] === 1 ? `<span class="crown">${ic('crown', 'fill')}</span>` : ''}${av(p)}<span class="nm">${esc(rawName(p))}</span><div class="blk">${places[i]}</div></div>` : '')).join('')}</div>
    <div class="sh-hero"><h2>${esc(pub.winner === app.me.key ? t('tc_winYou') : t('tc_win', { name: rawName(w) }))}</h2>
      <p>${esc(t('winsWith'))} ${w ? w.sets.map((g) => `<span class="set-stk" style="--g:${G[g].color}"><i class="dot"></i>${esc(gName(g))}</span>`).join('') : ''}</p></div>
    <div class="lc-card res-list"><h3>${esc(t('ptsTitle'))}</h3>
      <div class="res-row hd"><span></span><span></span><span>${esc(t('colSets'))}</span><span>${esc(t('colBank'))}</span><span>${esc(t('colWins'))}</span></div>
      ${rk.map((p, i) => `<div class="res-row ${p.id === pub.winner ? 'win' : ''} ${p.id === app.me.key ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span>${ic('lock')}${p.sets.length}</span><span>${p.worth}M</span><span>${ic('trophy')}${p.wins}</span></div>`).join('')}
    </div>
    <div class="sh-actions">${isHost() ? `<button class="lc-btn big primary" data-action="again">${esc(t('again'))}</button><button class="lc-btn big ghost" data-action="tolobby">${esc(t('toLobby'))}</button>` : `<p class="muted">${esc(t('waitNext'))}</p>`}</div>`);
  renderTable();
  $('#stage').scrollTop = 0;
  setTimeout(() => { burst($('.lc-podium .crown'), { n: 22, kinds: ['coin'], colors: GOLD, speed: 9 }); sfx.coin(); }, 700);
}

function openBoard() {
  if (!app.pub || app.pub.phase === 'lobby') return;
  const rk = ranking();
  modal(`<h2>${esc(t('boardTitle'))}</h2><div class="res-list"><div class="res-row hd"><span></span><span></span><span>${esc(t('colSets'))}</span><span>${esc(t('colBank'))}</span><span>${esc(t('colWins'))}</span></div>${rk.map((p, i) => `<div class="res-row ${p.id === app.me.key ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span>${ic('lock')}${p.sets.length}/${goal()}</span><span>${p.worth}M</span><span>${ic('trophy')}${p.wins}</span></div>`).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`, { tag: 'board' });
}

function rules() {
  modal(`<h2>${esc(t('rules'))}</h2><div class="rules">${RULES[getLang()]({ goal: app.pub ? goal() : 3, plays: PLAYS, hand: HAND_MAX })}</div><div class="rules-cards">${['p:se:2', 'm2', 'r:si:se', 'debt', 'veto'].map((k) => cardHtml(k, { cls: 'big' })).join('')}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('ok'))}</button></div>`, { wide: true, tag: 'rules' });
}

function credits() {
  modal(`<h2>${esc(t('credits'))}</h2><p>${esc(t('creditsBody'))}</p><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('ok'))}</button></div>`, { tag: 'credits' });
}

function openMenu() {
  const pub = app.pub;
  const others = isHost() && pub ? pub.players.filter((p) => p.id !== app.me.key) : [];
  modal(`<h2>${esc(t('menu'))}</h2>
    <div class="sh-set">
      <div class="sh-setrow"><span>${esc(t('lang'))}</span><button class="lc-btn small ghost" data-m="lang">${getLang() === 'zh' ? 'English' : '中文'}</button></div>
      ${fxSettings()}
    </div>
    ${isHost() && pub && pub.phase !== 'lobby' ? `<h3 class="set-h">${esc(t('hostTools'))}</h3><div class="kick-list">${others.map((p) => `<div class="kick-row">${av(p, 'xs')}<span>${esc(rawName(p))}${p.on || p.bot ? '' : ` <small class="muted">(${esc(t('offline'))})</small>`}</span><button class="lc-btn small ghost" data-kick="${esc(p.id)}">${esc(t('remove'))}</button></div>`).join('') || `<p class="muted">${esc(t('nobodyElse'))}</p>`}</div>` : ''}
    <div class="sh-actions"><button class="lc-btn ghost" data-m="rules">${esc(t('rules'))}</button><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>${exitRows()}`, { tag: 'menu' });
}

setExit(() => ({ rename: app.pub && !app.display ? (n) => { app.me.name = n; closeModal(); app.host?.act({ a: 'rename', name: n }); } : null, host: isHost(), others: app.pub?.players.some((p) => p.id !== app.me.key && !p.bot), leave: () => { closeModal(); leaveRoom(false); }, end: isHost() && app.pub && app.pub.phase !== 'lobby' ? () => { closeModal(); app.host?.act({ a: 'lobby' }); } : null }));

function reactMenu() {
  const card = modal(`<h2>${esc(t('react'))}</h2><div class="react-row">${['😂', '😱', '🤑', '😤', '🙏', '🔥', '👏', '💀'].map((e) => `<button class="sh-icon" data-react="${e}">${e}</button>`).join('')}</div><div class="sh-row"><input id="chatIn" class="lc-input grow" maxlength="140" placeholder="${esc(t('chatPh'))}"><button class="lc-btn primary" id="chatGo">${esc(t('send'))}</button></div>`, { tag: 'react' });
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

document.addEventListener('click', (e) => {
  unlockAudio();
  const b = e.target.closest('[data-action], [data-emoji], [data-col], [data-kick], [data-react], [data-preset], [data-set], [data-m], [data-q]');
  if (b?.dataset.emoji) { app.me.emoji = b.dataset.emoji; saveMe(); renderHome(); ui('tap'); return; }
  if (b?.dataset.col) { app.me.color = b.dataset.col; saveMe(); renderHome(); ui('tap'); return; }
  if (b?.dataset.kick) { if (isHost()) { app.host.act({ a: 'kick', pid: b.dataset.kick }); if (modalTag() === 'menu') closeModal(); } return; }
  if (b?.dataset.preset) { if (isHost()) { const pr = PRESETS.find((x) => x.id === b.dataset.preset); app.host.act({ a: 'settings', patch: pr.patch }); ui('stamp'); } return; }
  if (b?.dataset.set) { changeSetting(b); return; }
  if (b?.dataset.react) { send({ t: 'react', e: b.dataset.react }); if (!isHost()) onFx({ k: 'react', from: app.me.key, e: b.dataset.react }); closeModal(); return; }
  if (b?.dataset.m) {
    switch (b.dataset.m) {
      case 'copy': copyLink(); return;
      case 'share': share(); return;
      case 'lang': toggleLang(); return;
      case 'rules': rules(); return;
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
      case 'rules': rules(); return;
      case 'credits': credits(); return;
      case 'menu': openMenu(); return;
      case 'board': openBoard(); return;
      case 'mybank': boardSheet(app.me.key); return;
      case 'invite': openInvite(); return;
      case 'custom': openCustom(); return;
      case 'togglecode': app.codeShown = !app.codeShown; if (app.pub) renderLobby(); return;
      case 'addbot': app.host?.act({ a: 'bot' }); ui('pop'); return;
      case 'start': app.host?.act({ a: 'start' }); return;
      case 'tolobby': app.host?.act({ a: 'lobby' }); return;
      case 'again': app.resultsFor = 0; app.host?.act({ a: 'again' }); return;
      case 'reactmenu': reactMenu(); return;
      case 'end': if (myTurn()) { act('end'); ui('tap'); } return;
      default: return;
    }
  }
  const opp = e.target.closest('.oboard');
  if (opp) { boardSheet(opp.dataset.pid); return; }
  const hc = e.target.closest('#hand .hc');
  if (hc) {
    if (!canPlay()) { move(hc.firstElementChild, 'hit'); peekCard(hc.querySelector('.card')); return; }
    ui('tap');
    cardMenu(Number(hc.dataset.id), hc.querySelector('.card'));
    return;
  }
  const mv = e.target.closest('.sheetcols .movable') || (!app.mineSmall && e.target.closest('#mine .movable'));
  if (mv && canPlay()) {
    const i = cardInfo(mv.dataset.k);
    pickList(t('moveTo'), i.gs.map((g) => ({ v: g, html: `<span class="sw" style="--g:${G[g].color}">${building(g, 2)}</span><b>${esc(gName(g))}</b>` })), (g) => act('move', { id: Number(mv.dataset.cid), g }));
    return;
  }
  if (app.mineSmall && e.target.closest('#mine .cols')) boardSheet(app.me.key);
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
    if (app.pub.log) app.lines = app.pub.log.map(describe).filter(Boolean).slice(-14);
    if (app.pub.phase === 'lobby') renderLobby(); else { renderTable(); if (app.resultsFor) renderResults(); }
  }
  const reopen = { menu: openMenu, rules, board: openBoard, custom: openCustom, invite: openInvite, credits }[modalTag()];
  if (reopen) reopen();
  else if (/^card:/.test(modalTag() || '')) cardMenu(Number(modalTag().slice(5)));
  else if (app.pub && /^(react:|pay$|discard$)/.test(modalTag() || '')) { closeModal(); app.asked = null; stagePrompts(); }
});

applyStatic();
renderHome();
initPwa({ toast: (m) => toast(m) });
hit('visit');
const ownRoom = savedHost();
const roomParam = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
if (modes.boot()) app.role = 'client';
else if (ownRoom && ownRoom.code === roomParam && ownRoom.me?.key === app.me.key) beginHost(ownRoom);
else if (roomParam && store('l', 'dr-me')?.name && !params.has('nojoin')) setTimeout(() => { if (!app.role) beginJoin(roomParam); }, 50);
window.__dr = app;

initFeedback({ game: 'deal-rush' });
initVoice({ talkSelector: '.vt', me: () => app.me.key, enabled: () => !!app.pub && !!(app.host || app.client), players: () => app.pub?.players || [], toast: (m) => toast(m) });
initToy('deal-rush');
