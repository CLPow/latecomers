import { createLocal, askName, joinTag, screenUrl } from '../../shared/modes.js';
import { avSvg } from '../../shared/avatars.js';
import { initVoice } from '../../shared/voice.js';
import { initToy } from '../../shared/fxmenu.js';
import { initFeedback } from '../../shared/feedback.js';
import { hurryDeadline } from '../../shared/hurry.js';
import { newState, addPlayer, removePlayer, startGame, act, tick, endNow, P, MAX_PLAYERS, StaleAction, TURN_ACTS, actCtx } from './rules.js';
import { botStep, BOT_NAMES } from './bot.js';
import { createHost, joinHost, randomCode, RELAY_URL } from './net.js';
import * as ui from './ui.js';
import { PACKS, HOUSE_RULES } from './packs.js';
import { t } from '../../shared/i18n.js';
import { botNames, trErr } from './strings.js';
import { newAvatar } from '../../shared/avatars.js';

const app = { role: null, code: null, me: null, hostPid: null, offset: 0, state: null, net: null, conns: {}, keys: {} };
const params = new URLSearchParams(location.search);

function hit(kind, extra = {}) {
  if (params.has('nohit')) return;
  try {
    fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: 'landlords', kind, wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {});
  } catch { /* offline */ }
}

if (params.has('debug')) window.__ll = app;

function clientKey() {
  let k = null;
  try { k = sessionStorage.getItem('landlords-key'); } catch { /* storage unavailable */ }
  if (!k) {
    k = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { sessionStorage.setItem('landlords-key', k); } catch { /* storage unavailable */ }
  }
  return k;
}

function errText(e) {
  const ty = e && e.type;
  if (ty === 'peer-unavailable') return t('errNotFound');
  if (ty === 'network') return t('errNetwork');
  return (e && e.message) || t('errConn');
}

function useKey(k) {
  try { if (k) sessionStorage.setItem('landlords-key', k); } catch { /* storage unavailable */ }
}

/* ---------- host ---------- */

const SYNC_MS = 4000;

function ticker(fn) {
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 250);'], { type: 'text/javascript' })));
    w.onmessage = fn;
  } catch {
    setInterval(fn, 250);
  }
}

const SAVE_KEY = 'landlords-host';
const TAB_KEY = 'landlords-tab';

function savedHost() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && raw.s && Date.now() - raw.at < 3 * 3600e3) return raw;
  } catch { /* storage unavailable */ }
  return null;
}

function clearSavedHost() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
}

let saveAt = 0;
let left = false;
const screens = new Set();
let local = false;
let whoBar = null;
function takeSeat(id) {
  if (app.me === id) return;
  app.me = id;
  ui.pushUpdate(JSON.parse(JSON.stringify(app.state)), []);
  drawWho();
}
function drawWho() {
  const s = app.state;
  if (!local || !s) return;
  if (!whoBar) {
    whoBar = document.createElement('div');
    whoBar.className = 'md-who';
    whoBar.addEventListener('click', (e) => { const b = e.target.closest('[data-seat]'); if (b) takeSeat(b.dataset.seat); });
    document.body.appendChild(whoBar);
  }
  const seats = s.players.filter((p) => s.pass.includes(p.id) && !p.bankrupt);
  whoBar.hidden = s.phase !== 'playing' || !(s.stage === 'auction' || s.trades.some((x) => s.pass.includes(x.to))) || seats.length < 2;
  if (!whoBar.hidden) whoBar.innerHTML = seats.map((p) => `<button type="button" data-seat="${p.id}" class="${p.id === app.me ? 'on' : ''}"><span class="lc-avatar" style="--c:${p.color}">${avSvg(p.emoji)}</span>${ui.escName(p.name)}</button>`).join('');
}
let heldTurn = null;
function passStep() {
  const s = app.state;
  if (!local || !s || s.phase !== 'playing') return;
  drawWho();
  const cp = s.players[s.turn];
  const key = `${s.turnId}:${cp.id}`;
  if (s.stage === 'auction' || !s.pass.includes(cp.id) || ui.offerOpen() || (ui.isBusy() && !document.hidden)) return;
  if (heldTurn === key && (app.me === cp.id || !whoBar.hidden)) return;
  heldTurn = key;
  if (app.me === cp.id) return;
  takeSeat(cp.id);
  ui.toast(t('pp_turn', { name: cp.name }));
}

function saveHost(force) {
  const now = Date.now();
  if (left || app.role !== 'host' || !app.state || (!force && now - saveAt < 1500)) return;
  saveAt = now;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ code: app.code, s: app.state, keys: app.keys, me: app.me, hk: clientKey(), seq, at: now })); } catch { /* quota */ }
}

const markTab = (role, code) => { try { sessionStorage.setItem(TAB_KEY, `${role}:${code}`); } catch { /* storage unavailable */ } };
const tabRole = (code) => { try { return (sessionStorage.getItem(TAB_KEY) || '').split(':' + code)[0]; } catch { return ''; } };
window.addEventListener('pagehide', () => saveHost(true));

let pendingEv = null;
let lastLogSent = 0;
let seq = 0;
let sentAt = 0;

function commit(ev) {
  if (pendingEv) {
    pendingEv.push(...ev);
    return;
  }
  pendingEv = [...ev];
  queueMicrotask(flush);
}

function flush() {
  const ev = pendingEv;
  pendingEv = null;
  const full = JSON.parse(JSON.stringify(app.state));
  const lg = full.log.filter((l) => l.id > lastLogSent);
  lastLogSent = full.logId;
  const slim = { ...full, log: null, decks: null, cheat: null, cheated: false };
  seq++;
  sentAt = Date.now();
  app.net.broadcast({ t: 'state', seq, s: slim, lg, ev, now: Date.now() });
  ui.pushUpdate(full, ev);
  saveHost();
}

function sendFullState(id, everywhere = false) {
  const full = JSON.parse(JSON.stringify(app.state));
  app.net.send(id, { t: 'state', seq, s: { ...full, decks: null, cheat: null, cheated: false }, ev: [], now: Date.now() }, everywhere);
}

function relay(msg) {
  app.net.broadcast(msg);
  if (msg.t === 'chat') ui.addChat(msg.pid, msg.text);
  if (msg.t === 'emote') ui.showEmote(msg.pid, msg.e);
}

function runAct(pid, a, connId = null) {
  const ev = [];
  try {
    act(app.state, pid, a, ev, Date.now());
  } catch (e) {
    if (e instanceof StaleAction) {
      if (connId) sendFullState(connId);
      return;
    }
    if (connId) app.net.send(connId, { t: 'error', msg: e.message });
    else if (pid === app.me) ui.toast(trErr(e.message), 'bad');
    return;
  }
  commit(ev);
}

function addBot() {
  const s = app.state;
  if (s.phase !== 'lobby' || s.players.length >= MAX_PLAYERS) return;
  const used = new Set(s.players.map((p) => p.name));
  const name = (botNames() || BOT_NAMES).find((n) => !used.has(n)) || BOT_NAMES.find((n) => !used.has(n)) || 'Bot';
  addPlayer(s, { name, emoji: newAvatar(s.players.map((p) => p.emoji)), bot: true });
}

function nameOf(s, p, name) {
  const base = String(name || '').trim().slice(0, 16);
  if (!base || base === p.name) return p.name;
  let nm = base;
  let k = 2;
  while (s.players.some((x) => x !== p && x.name === nm)) nm = `${base} ${k++}`;
  return nm;
}

function handleHostMsg(id, msg) {
  const s = app.state;
  if (!msg || typeof msg !== 'object') return;
  switch (msg.t) {
    case 'screen':
      if (!screens.has(id)) ui.toast(t('md_on'), 'good');
      screens.add(id);
      app.net.send(id, { t: 'welcome', you: null, host: app.hostPid, code: app.code }, true);
      sendFullState(id, true);
      break;
    case 'join': {
      const key = String(msg.key || '').slice(0, 64);
      if (key.length < 8) return;
      let p = Object.hasOwn(app.keys, key) ? P(s, app.keys[key]) : null;
      if (p) {
        const back = !p.connected;
        p.connected = true;
        if (msg.name && String(msg.name).trim() !== p.name.replace(/ \d+$/, '')) p.name = nameOf(s, p, msg.name);
        if (back && s.phase === 'playing' && s.players[s.turn].id === p.id && !s.settings.turnSeconds && s.stage !== 'auction' && s.hurried !== s.turnId) s.turnEnds = 0;
      } else if (s.phase === 'lobby' || s.phase === 'playing') {
        if (s.players.length >= MAX_PLAYERS) {
          app.net.send(id, { t: 'welcome', you: null, full: true }, true);
          return;
        }
        p = addPlayer(s, { name: msg.name, emoji: String(msg.emoji || '💎').slice(0, 8) });
        app.keys[key] = p.id;
        if (s.phase === 'playing') p.cash = s.settings.startCash;
      }
      app.conns[id] = p ? p.id : null;
      app.net.send(id, { t: 'welcome', you: p ? p.id : null, host: app.hostPid, code: app.code }, true);
      sendFullState(id, true);
      commit([]);
      break;
    }
    case 'act': {
      const pid = app.conns[id];
      if (pid && msg.a && typeof msg.a === 'object') runAct(pid, msg.a, id);
      break;
    }
    case 'chat': {
      if (!(id in app.conns)) return;
      const text = String(msg.text || '').trim().slice(0, 140);
      if (text) relay({ t: 'chat', pid: app.conns[id], text });
      break;
    }
    case 'emote': {
      const pid = app.conns[id];
      const e = String(msg.e || '').slice(0, 4);
      if (pid && e) relay({ t: 'emote', pid, e });
      break;
    }
    default:
      break;
  }
}

function restore(saved) {
  const now = Date.now();
  const s = saved.s;
  app.state = s;
  app.keys = saved.keys || {};
  seq = (saved.seq || 0) + 1000;
  lastLogSent = s.logId;
  const away = Math.max(0, now - (saved.at || now));
  if (s.turnEnds) s.turnEnds += away;
  if (s.endsAt) s.endsAt += away;
  if (s.auction) s.auction.ends += away;
  if (s.cheat) s.cheat.at += away;
  for (const p of s.players) if (!p.bot) p.connected = p.id === saved.me || !!s.pass?.includes(p.id);
  if (s.phase === 'playing' && s.stage !== 'auction') {
    const p = s.players[s.turn];
    if (!p.connected && !p.bot) s.turnEnds = now + 20000;
  }
  return P(s, saved.me);
}

function host({ name, emoji }, saved = null, pass = false) {
  left = false;
  local = pass || !!saved?.s.pass;
  document.body.classList.toggle('is-pass', local);
  const code = saved ? saved.code : randomCode();
  ui.setHomeStatus(t('opening'), 'busy');
  app.net = (local ? createLocal : createHost)(code, {
    onReady() {
      if (app.role) return;
      app.role = 'host';
      app.code = code;
      const p = saved ? restore(saved) : addPlayer(app.state = newState(), { name, emoji });
      app.me = p.id;
      app.hostPid = p.id;
      app.myName = p.name;
      if (local) app.state.pass ||= [p.id];
      markTab('host', code);
      if (!saved) hit('host', { name: p.name, room: code });
      history.replaceState(null, '', `?room=${code}`);
      const bots = saved ? 0 : Math.min(MAX_PLAYERS - 1, Number(params.get('bots')) || 0);
      for (let i = 0; i < bots; i++) addBot();
      commit([]);
      ticker(hostTick);
      window.addEventListener('beforeunload', (e) => {
        if (app.state.phase === 'over' || !Object.values(app.conns).some(Boolean)) return;
        e.preventDefault();
        e.returnValue = '';
      });
    },
    onError(e) {
      if (!app.role) ui.setHomeStatus(errText(e), 'bad');
      else ui.toast(t('relayDrop'), 'bad');
    },
    onData: handleHostMsg,
    onClose(id) {
      if (screens.delete(id)) return;
      const pid = app.conns[id];
      delete app.conns[id];
      const s = app.state;
      const p = pid ? P(s, pid) : null;
      if (!p) return;
      if (Object.values(app.conns).includes(pid)) return;
      if (s.phase === 'lobby') {
        removePlayer(s, pid);
        for (const k of Object.keys(app.keys)) if (app.keys[k] === pid) delete app.keys[k];
      } else {
        p.connected = false;
        if (s.phase === 'playing' && s.players[s.turn].id === pid) s.turnEnds = s.turnEnds ? Math.min(s.turnEnds, Date.now() + 12000) : Date.now() + 12000;
      }
      commit([]);
    },
  });
}

let lastBot = 0;
function hostTick() {
  const s = app.state;
  const now = Date.now();
  passStep();
  if (s && now - sentAt > SYNC_MS) {
    sentAt = now;
    app.net.broadcast({ t: 'sync', seq });
  }
  if (!s || s.phase !== 'playing') return;
  const ev = [];
  if (tick(s, now, ev)) commit(ev);
  if (now - lastBot > 650) {
    lastBot = now;
    const step = botStep(s, now, ui.isBusy() && !document.hidden);
    if (step) runAct(step.pid, step.a);
  }
}

/* ---------- client ---------- */

let lastSeq = -1;
let clientLog = [];
let lastAct = null;
let retryTimer = null;

function sendAct(a) {
  if (TURN_ACTS.includes(a.t) && app.state) a = { ...a, ctx: actCtx(app.state) };
  lastAct = { a, at: Date.now(), seq: lastSeq };
  app.net.send({ t: 'act', a });
  clearTimeout(retryTimer);
  if (!a.ctx || !TURN_ACTS.includes(a.t)) return;
  const sent = a.ctx;
  let tries = 0;
  const retry = () => {
    if (!app.state || actCtx(app.state) !== sent || !app.net) return;
    tries++;
    if (tries === 3 && app.net.failover) app.net.failover();
    else app.net.send({ t: 'act', a });
    if (tries < 6) retryTimer = setTimeout(retry, 3000);
  };
  retryTimer = setTimeout(retry, 2500);
}

function join({ code, name, emoji, screen = false }) {
  app.screen = screen;
  document.body.classList.toggle('is-screen', screen);
  ui.setHomeStatus(t('connecting', { code }), 'busy');
  app.code = code;
  let lost = false;
  const sendJoin = () => app.net.send(screen ? { t: 'screen' } : { t: 'join', key: clientKey(), name, emoji });
  app.net = joinHost(code, {
    onOpen() {
      if (lost) { lost = false; ui.toast(t('reconnected'), 'good'); }
      sendJoin();
    },
    onData(msg) {
      if (!msg || typeof msg !== 'object') return;
      switch (msg.t) {
        case 'welcome':
          if (msg.full) {
            app.net.destroy();
            ui.toast(t('roomFull'), 'bad');
            ui.setHomeStatus(t('roomFull'), 'bad');
            break;
          }
          lastSeq = -1;
          app.role = 'client';
          app.me = msg.you;
          app.hostPid = msg.host;
          if (!app.joinedHit) {
            app.joinedHit = true;
            hit('join', { name, room: code });
          }
          history.replaceState(null, '', `?room=${code}`);
          if (screen) { screenUrl(); joinTag('#lobby', code); joinTag('#game', code); } else { ui.rememberRoom(code, clientKey()); markTab('guest', code); }
          if (!msg.you && !screen) ui.toast(t('spectateNow'));
          if (app.state) ui.pushUpdate(app.state, []);
          break;
        case 'rejoin':
          sendJoin();
          if (lastAct && lastAct.seq === lastSeq && Date.now() - lastAct.at < 10000) setTimeout(() => app.net.send({ t: 'act', a: lastAct.a }), 400);
          break;
        case 'sync':
          if (msg.seq !== lastSeq) sendJoin();
          break;
        case 'state': {
          if (typeof msg.seq === 'number') {
            if (msg.seq < lastSeq) break;
            lastSeq = msg.seq;
          }
          if (msg.s.phase === 'lobby') clientLog = [];
          if (Array.isArray(msg.s.log)) clientLog = msg.s.log.slice(-60);
          else if (Array.isArray(msg.lg)) {
            const top = clientLog.length ? clientLog[clientLog.length - 1].id : 0;
            clientLog = clientLog.concat(msg.lg.filter((l) => l.id > top)).slice(-60);
          }
          msg.s.log = clientLog;
          app.offset = msg.now - Date.now();
          app.state = msg.s;
          if (app.role) ui.pushUpdate(msg.s, msg.ev || []);
          break;
        }
        case 'chat': ui.addChat(msg.pid, msg.text); break;
        case 'emote': ui.showEmote(msg.pid, msg.e); break;
        case 'error': {
          const m = msg.msg === 'roomFull' ? t('roomFull') : trErr(msg.msg);
          ui.toast(m, 'bad');
          if (!app.role) ui.setHomeStatus(m, 'bad');
          break;
        }
        default: break;
      }
    },
    onClose() {
      if (!app.role || lost) return;
      lost = true;
      ui.toast(t('connLost'), 'bad');
    },
    onError(e) {
      if (app.role) return;
      app.net.destroy();
      ui.setHomeStatus(errText(e), 'bad');
    },
  });
}

/* ---------- wire up ---------- */

ui.initUI({
  onCreate: host,
  onPass: (o) => host(o, null, true),
  addSeat() {
    askName((name) => {
      const s = app.state;
      if (!local || s.phase !== 'lobby' || s.players.length >= MAX_PLAYERS) return;
      s.pass.push(addPlayer(s, { name, emoji: newAvatar(s.players.map((p) => p.emoji)) }).id);
      commit([]);
    });
  },
  onJoin: join,
  savedHost,
  useKey,
  resumeHost() { const s = savedHost(); if (s) host({}, s); },
  forget() {
    left = true;
    clearSavedHost();
    try { sessionStorage.removeItem(TAB_KEY); } catch { /* storage unavailable */ }
  },
  send(a) {
    if (app.role === 'host') runAct(app.me, a);
    else if (app.net) sendAct(a);
  },
  chat(text) {
    if (app.role === 'host') relay({ t: 'chat', pid: app.me, text: text.slice(0, 140) });
    else if (app.net) app.net.send({ t: 'chat', text });
  },
  emote(e) {
    if (app.role === 'host') relay({ t: 'emote', pid: app.me, e });
    else if (app.net) app.net.send({ t: 'emote', e });
  },
  me: () => app.me,
  hostPid: () => app.hostPid,
  isHost: () => app.role === 'host',
  roomCode: () => app.code,
  offset: () => (app.role === 'host' ? 0 : app.offset),
  hurry() {
    const s = app.state;
    if (app.role !== 'host' || !s || s.phase !== 'playing' || s.stage === 'auction' || s.turnEnds) return;
    const p = s.players[s.turn];
    if (!p || p.bot) return;
    s.turnEnds = hurryDeadline(Date.now());
    s.hurried = s.turnId;
    commit([{ k: 'hurry', pid: p.id }]);
  },
  setSettings(o) {
    if (app.role !== 'host' || app.state.phase !== 'lobby') return;
    const st = app.state.settings;
    const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, !!(obj && obj[k])]));
    if (o.packs) o.packs = pick(o.packs, PACKS.map((p) => p.id));
    if (o.house) o.house = pick(o.house, HOUSE_RULES.map((h) => h.id));
    for (const k of ['startCash', 'turnSeconds', 'mode', 'minutes', 'rounds', 'packs', 'house']) if (k in o) st[k] = o[k];
    commit([]);
  },
  rename(name) {
    if (app.role !== 'host') return;
    const p = P(app.state, app.me);
    p.name = app.myName = nameOf(app.state, p, name);
    commit([]);
  },
  addBot() {
    if (app.role !== 'host') return;
    addBot();
    commit([]);
  },
  kick(pid) {
    if (app.role !== 'host' || app.state.phase !== 'lobby') return;
    const p = P(app.state, pid);
    if (!p || (!p.bot && !(local && pid !== app.hostPid))) return;
    if (local) app.state.pass = app.state.pass.filter((id) => id !== pid);
    removePlayer(app.state, pid);
    commit([]);
  },
  toLobby(again) {
    if (app.role !== 'host' || app.state.phase !== 'over') return;
    const old = app.state;
    const s = newState(old.settings);
    s.nextId = old.nextId;
    if (old.pass) { s.pass = old.pass; heldTurn = null; }
    s.players = old.players.filter((p) => p.bot || p.connected).map((p) => ({
      ...p, cash: 0, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, bankrupt: false,
    }));
    app.state = s;
    lastLogSent = 0;
    commit([]);
    const waiting = Object.keys(app.conns).filter((id) => !app.conns[id] || !P(s, app.conns[id]));
    waiting.forEach((id) => app.net.send(id, { t: 'rejoin' }));
    if (again && s.players.length + waiting.length >= 2) setTimeout(() => { if (app.state === s) this.start(); }, waiting.length ? 1500 : 400);
  },
  endGame() {
    if (app.role !== 'host') return;
    const ev = [];
    try {
      endNow(app.state, ev);
    } catch (e) {
      ui.toast(trErr(e.message), 'bad');
      return;
    }
    commit(ev);
  },
  start() {
    if (app.role !== 'host' || app.state.phase !== 'lobby') return;
    const ev = [];
    try {
      startGame(app.state, ev, Date.now());
    } catch (e) {
      ui.toast(trErr(e.message), 'bad');
      return;
    }
    commit(ev);
  },
});

hit('visit');

initFeedback({ game: 'landlords' });
initVoice({ talkSelector: '.prow', me: () => app.me, enabled: () => !!app.state && !!app.net, players: () => app.state?.players || [], toast: ui.toast });
initToy('landlords', { low: ['lite'] });

const back = (params.get('room') || '').toUpperCase();
if (back && params.has('screen')) join({ code: back, screen: true });
else if (back) {
  const role = tabRole(back);
  if (role === 'host' && savedHost()?.code === back) host({}, savedHost());
  else if (role === 'guest') ui.rejoinNow();
}
