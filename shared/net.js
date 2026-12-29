import './keys.js';
import { bindVoice, unbindVoice, handle as handleVoice, validVoice, cleanVoice, voiceOn } from './voice.js';
import { RELAY_URL, RELAY_BASE } from './relay.js';
import { note, sheet } from './paper.js';
import { getLang, t as tr, addStrings } from './i18n.js';
import { ic } from './icons.js';
import * as seats from './seat.js';
import { bindChat, unbindChat, handleChat, validChat, cleanChat } from './chat.js';
import { VER, checkPeer } from './version.js';
import { SealedLink, canSeal } from './seal.js';
import { setNick } from './nick.js';
export { RELAY_URL, RELAY_BASE };
addStrings({
  zh: { nw_who: '你刚才在这里玩吗？', nw_whoB: '这几位玩家掉线了。选自己，就能拿回原来的座位和牌。', nw_new: '我是新来的', nw_ask: '正在问房主…', nw_no: '房主没有同意，你会以新玩家加入。', nw_isIt: '{a} 说自己就是掉线的 {b}', nw_isItB: '同意的话，{a} 会拿回 {b} 的座位和牌。', nw_yes: '对，让他回来', nw_nope: '不是', nw_lost: '你刚才离开了，欢迎回来。' },
  en: { nw_who: 'Were you already playing here?', nw_whoB: 'These players dropped out. Pick yourself to get your seat and cards back.', nw_new: 'No, I am new', nw_ask: 'Asking the host…', nw_no: 'The host said no, so you join as a new player.', nw_isIt: '{a} says they are {b}, who dropped out', nw_isItB: 'If you agree, {a} gets the seat and cards of {b}.', nw_yes: 'Yes, let them back in', nw_nope: 'No', nw_lost: 'Welcome back.' },
});
const safe = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const RELAY = RELAY_BASE;
const BROKERS = [
  ...(RELAY ? ['relay:' + RELAY] : []),
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
const PREFER_WAIT_MS = 4000;
const SILENT_MS = 10000;
const WAKE_MS = 3500;
const BEAT_MS = 3000;
const DEAF_MS = 5000;
const OPEN_MS = 6000;
const HOME_MS = 15000;
const SNAP_MS = 4000;
const SNAP_MAX = 900 * 1024;
const AWAY_MS = 3000;
let PREFIX = '';
let GAME = '';
let CID = '';

export function configureNet({ game, prefix, cid }) {
  GAME = game;
  PREFIX = prefix;
  CID = cid;
}
const zh = () => getLang() === 'zh';
const storeName = () => PREFIX.split('/')[0];
const saveKey = () => storeName() + '-host';
const q0 = new URLSearchParams(location.search);

export function hit(kind, extra = {}) {
  if (q0.has('nohit') || !GAME) return;
  try { fetch(RELAY + '/hit', { method: 'POST', body: JSON.stringify({ game: GAME, kind, wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
}

function rounds(onChange) {
  let phase = '';
  return (msg) => {
    const s = msg.pub || msg.s;
    if (msg.t !== 'state' || !s?.phase) return;
    const now = s.phase === 'lobby' ? 'lobby' : /^(over|done)$/.test(s.phase) ? 'over' : 'play';
    if (phase && now !== phase && now !== 'lobby') onChange(now === 'play' ? 'start' : 'finish', s);
    phase = now;
  };
}

let moving = false;
addEventListener('beforeunload', (e) => { if (moving) e.stopImmediatePropagation(); }, true);
function moveTo(code, save) {
  if (moving) return;
  moving = true;
  addEventListener('pagehide', () => {
    try { if (save) localStorage.setItem(saveKey(), save); else localStorage.removeItem(saveKey()); } catch { /* storage unavailable */ }
  });
  const u = new URL(location.href);
  if (code) u.searchParams.set('room', code); else u.searchParams.delete('room');
  setTimeout(() => { if (u.href === location.href) location.reload(); else location.replace(u); }, 60);
}
const session = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* storage unavailable */ } };
function stepDown(code) {
  session(storeName() + '-seat', JSON.stringify({ code }));
  session('landlords-tab', 'guest:' + code);
  moveTo(code, '');
}
function takeOver(raw, me) {
  const s = JSON.parse(raw);
  if (s.keys) {
    if (!s.keys[me.key]) return false;
    if (s.hk) s.keys[s.hk] = s.me;
    s.me = s.keys[me.key];
    session('landlords-tab', 'host:' + s.code);
  } else {
    if (s.me?.key && s.me.tok) s.toks = [...(s.toks || []).filter(([k]) => k !== s.me.key), [s.me.key, s.me.tok]];
    s.me = { key: me.key, tok: me.tok };
  }
  s.at = Date.now();
  const save = JSON.stringify(s);
  localStorage.setItem(saveKey(), save);
  moveTo(s.code, save);
  return true;
}
function showBackup(on) {
  if (document.body.classList.contains('lc-backup') === on) return;
  document.body.classList.toggle('lc-backup', on);
  if (on) note(zh() ? '正在使用备用线路，可能会慢一点。' : 'On the backup connection. It may be a little slower.', 3600);
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PING_MS = 4000;
const DEAD_MS = 14000;
const HOLD_MS = 20000;
const AGAIN_MS = 3000;
const WELCOME_MS = 9000;
const CONNECT_MS = 12000;

export const randomCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
let hostSecret = '';
function hostKey() {
  try { hostSecret = localStorage.getItem('lc-hk') || hostSecret; } catch { /* storage unavailable */ }
  if (!hostSecret) {
    hostSecret = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem('lc-hk', hostSecret); } catch { /* storage unavailable */ }
  }
  return hostSecret;
}
function onWake(fn) {
  const see = () => { if (!document.hidden) fn(); };
  document.addEventListener('visibilitychange', see);
  addEventListener('online', fn);
  navigator.connection?.addEventListener?.('change', fn);
  return () => { document.removeEventListener('visibilitychange', see); removeEventListener('online', fn); navigator.connection?.removeEventListener?.('change', fn); };
}
function every(ms, fn) {
  try {
    const src = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms});`], { type: 'text/javascript' }));
    const w = new Worker(src);
    URL.revokeObjectURL(src);
    w.onmessage = fn;
    return () => w.terminate();
  } catch {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }
}

function parse(buf) {
  try { return JSON.parse(typeof buf === 'string' ? buf : new TextDecoder().decode(buf)); } catch { return null; }
}

class RelayLink {
  constructor(url, { role, cid, code }) {
    this.url = `${url.replace(/^http/, 'ws')}/room/${GAME}/${code}?role=${role}${cid ? '&cid=' + cid : ''}${role === 'host' ? '&beat=3&hk=' + hostKey() : ''}`;
    this.role = role;
    this.handlers = {};
    this.connected = false;
    this.closed = false;
    this.tries = 0;
    this.timer = 0;
    this.askedAt = 0;
    this.pulseAt = Date.now();
    this.stopBeat = every(BEAT_MS, () => this.pulse());
    this.open();
  }

  pulse() {
    const now = Date.now();
    const late = now - this.pulseAt > BEAT_MS * 2.5;
    this.pulseAt = now;
    if (!this.connected) return;
    if (late) this.askedAt = 0;
    if (this.askedAt && now - this.askedAt > (this.ws.bufferedAmount ? DEAF_MS * 3 : DEAF_MS)) { this.drop(); return; }
    this.probe();
  }

  drop() {
    this.shed();
    this.connected = false;
    this.emit('offline');
    this.open();
  }

  shed() {
    clearTimeout(this.openTimer);
    const old = this.ws;
    if (!old) return;
    old.onopen = old.onmessage = old.onclose = null;
    try { old.close(); } catch { /* already closed */ }
  }

  wake() {
    if (this.closed) return;
    if (this.connected) {
      this.askedAt = 0;
      this.probe();
      const asked = this.askedAt;
      setTimeout(() => { if (this.connected && !this.closed && this.askedAt === asked) this.drop(); }, WAKE_MS - 500);
      return;
    }
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = 0;
    this.tries = 0;
    this.open();
  }

  on(ev, fn) {
    (this.handlers[ev] = this.handlers[ev] || []).push(fn);
    return this;
  }

  emit(ev, ...args) {
    (this.handlers[ev] || []).forEach((fn) => fn(...args));
  }

  open() {
    this.timer = 0;
    if (this.closed) return;
    let ws;
    try { ws = new WebSocket(this.url); } catch { this.later(); return; }
    this.ws = ws;
    this.openTimer = setTimeout(() => { this.shed(); loadMqtt(true); this.later(); }, OPEN_MS);
    ws.onopen = () => { clearTimeout(this.openTimer); this.connected = true; this.tries = 0; this.askedAt = 0; this.emit('connect'); };
    ws.onmessage = (e) => {
      this.askedAt = 0;
      this.heardAt = Date.now();
      if (e.data !== 'hb') this.emit('message', 'relay/up', e.data);
    };
    ws.onclose = (e) => {
      clearTimeout(this.openTimer);
      if ((e.code === 4000 || e.code === 4001) && this.role === 'host' && !this.closed) { this.end(true); this.emit('replaced', e.code === 4001); return; }
      if (!this.connected) loadMqtt(true);
      const was = this.connected;
      this.connected = false;
      if (was) this.emit('offline');
      this.later();
    };
    ws.onerror = () => {};
  }

  later() {
    if (this.closed) return;
    this.tries++;
    this.timer = setTimeout(() => this.open(), Math.min(4000, 800 * this.tries));
  }

  subscribe(topics, opts, cb) {
    if (cb) cb(null);
  }

  tell(obj) {
    if (!this.connected) return;
    try { this.ws.send(JSON.stringify(obj)); } catch { /* socket closing */ }
  }

  probe() {
    if (!this.connected) return;
    if (!this.askedAt) this.askedAt = Date.now();
    try { this.ws.send('hb'); } catch { /* socket closing */ }
  }

  publish(topic, payload) {
    if (!this.connected) return;
    let out = payload;
    if (this.role === 'host') {
      const to = topic.split('/to/')[1];
      out = JSON.stringify(to ? { to, d: payload } : { b: payload });
    }
    try { this.ws.send(out); } catch { /* socket closing */ }
  }

  end(force) {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timer);
    clearTimeout(this.openTimer);
    this.stopBeat();
    if (this.connected && this.role === 'client' && force === false) {
      try { this.ws.send(JSON.stringify({ quiet: 1 })); } catch { /* socket closing */ }
    }
    this.connected = false;
    try { this.ws && this.ws.close(1000); } catch { /* already closed */ }
  }
}

const MQTT_SRC = 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js';
const MQTT_SRI = 'sha384-u4uqeACkFcoKl57rBQJHVGDd1pqhW4w8X3WjTu1ZksPdxoLqdt34jpoNkJisE25W';
let mqttWait = null;
function loadMqtt(now = false) {
  if (window.mqtt) return Promise.resolve(window.mqtt);
  if (!mqttWait) {
    mqttWait = new Promise((resolve) => {
      const go = () => {
        const sc = document.createElement('script');
        sc.src = MQTT_SRC;
        sc.async = true;
        sc.crossOrigin = 'anonymous';
        sc.integrity = MQTT_SRI;
        sc.onload = () => resolve(window.mqtt || null);
        sc.onerror = () => { mqttWait = null; resolve(null); };
        document.head.appendChild(sc);
      };
      if (now || document.readyState === 'complete') setTimeout(go, now ? 0 : 1200);
      else addEventListener('load', () => setTimeout(go, 1200), { once: true });
    });
  }
  return mqttWait;
}

class LazyMqtt {
  constructor(url, opts) {
    this.handlers = [];
    this.real = null;
    this.dead = false;
    this.options = { hostname: url.split('/')[2] };
    loadMqtt().then((m) => {
      if (this.dead || !m) return;
      this.real = m.connect(url, { connectTimeout: 8000, reconnectPeriod: 3000, keepalive: 30, clean: true, ...opts });
      this.handlers.forEach(([ev, fn]) => this.real.on(ev, fn));
    });
  }

  get connected() { return !!(this.real && this.real.connected); }

  on(ev, fn) {
    if (this.real) this.real.on(ev, fn);
    else this.handlers.push([ev, fn]);
    return this;
  }

  subscribe(...a) { if (this.real) this.real.subscribe(...a); }

  publish(...a) { if (this.real) this.real.publish(...a); }

  end(...a) {
    this.dead = true;
    if (this.real) this.real.end(...a);
  }
}

function connect(url, opts) {
  if (url.startsWith('relay:')) return new RelayLink(url.slice(6), opts);
  const raw = window.mqtt ? window.mqtt.connect(url, { connectTimeout: 8000, reconnectPeriod: 3000, keepalive: 30, clean: true, clientId: opts.clientId }) : new LazyMqtt(url, { clientId: opts.clientId });
  return new SealedLink(raw, { ...opts, game: GAME });
}

let hosting = null;
let renamed = '';
let tellName = null;
export const canPass = () => !!hosting?.canPass();
export const passOn = () => hosting?.passOn();
export function rename(name) { renamed = name; setNick(name); tellName?.(); }

const USABLE = () => (canSeal() ? BROKERS : BROKERS.filter((u) => u.startsWith('relay:')));

export function createHost(code, h) {
  const base = PREFIX + code;
  const seen = new Map();
  const route = new Map();
  const heard = new Map();
  const done = new Map();
  let ready = false;
  let gone = false;
  const startedAt = Date.now();
  const chatOwner = new Map();
  const chatAt = new Map();
  let pubNow = null;
  let lastSeq = -1;
  let passed = false;
  let kept = false;
  const readSave = () => { try { return JSON.parse(localStorage.getItem(saveKey()) || 'null'); } catch { return null; } };
  const freshSave = () => { dispatchEvent(new Event('pagehide')); return readSave(); };
  const online = (p) => (p.on ?? p.connected) !== false;
  const absent = () => (pubNow && !/^(lobby|over|done)$/.test(pubNow.phase) ? (pubNow.players || []).filter((p) => !p.bot && !p.spectator && !p.left && !online(p)) : []);
  const known = (key) => { const s = readSave(); return s?.keys ? Object.hasOwn(s.keys, key) : (pubNow?.players || []).some((p) => p.id === key); };
  function grant(cid, id) {
    const s = freshSave();
    const key = s?.keys ? Object.keys(s.keys).find((k) => s.keys[k] === id) : id;
    const tok = (s?.toks || []).find(([k]) => k === key)?.[1] || '';
    if (key && absent().some((p) => p.id === id)) send(cid, { t: 'seat', key, tok });
    else send(cid, { t: 'whois', no: 1, seats: [] });
  }
  function whoIs(cid, m) {
    const gone = absent();
    if (!gone.length || m.fresh || m.display || !m.key || known(m.key)) return false;
    const twin = gone.find((p) => same(p.name, m.name));
    if (twin) grant(cid, twin.id);
    else send(cid, { t: 'whois', seats: gone.map((p) => ({ id: p.id, name: p.name })) });
    return true;
  }
  function claimSeat(cid, m) {
    const p = absent().find((x) => x.id === m.id);
    if (!p) { send(cid, { t: 'whois', no: 1, seats: [] }); return; }
    const a = safe(String(m.name || '?').slice(0, 20));
    const b = safe(p.name);
    let said = false;
    const s = sheet(`<div class="lc-leave"><span class="lv-ic">${ic('people')}</span><h2>${tr('nw_isIt', { a, b })}</h2><p>${tr('nw_isItB', { a, b })}</p><button type="button" class="lc-btn primary big wide" data-y>${tr('nw_yes')}</button><button type="button" class="lc-btn wide" data-n>${tr('nw_nope')}</button></div>`, { onClose: () => { if (!said) send(cid, { t: 'whois', no: 1, seats: [] }); } });
    s.el.querySelector('[data-y]').addEventListener('click', () => { said = true; s.close(); grant(cid, p.id); });
    s.el.querySelector('[data-n]').addEventListener('click', () => s.close());
  }

  const send = (cid, msg, everywhere = false) => {
    const payload = JSON.stringify(msg);
    const targets = everywhere ? [...(heard.get(cid) || [])] : [route.get(cid)];
    for (const c of targets) if (c && c.connected) c.publish(`${base}/to/${cid}`, payload, { qos: 0 });
  };

  const clients = USABLE().map((url, i) => {
    const c = connect(url, { clientId: `${CID}-host-${i}-${randomId()}`, role: 'host', code });
    c.upAt = 0;
    c.on('connect', () => {
      c.upAt = Date.now();
      c.subscribe(base + '/up', { qos: 0 }, (err) => {
        if (err) return;
        if (ready) {
          if (c instanceof RelayLink) for (const id of seen.keys()) if (route.get(id) === c) send(id, { t: 'rejoin' });
          return;
        }
        ready = true;
        h.onReady(code);
      });
    });
    c.on('message', (topic, payload) => {
      const env = parse(payload);
      if (!env || typeof env.cid !== 'string') return;
      const { cid } = env;
      if (env.bye) {
        if (route.get(cid) === c && seen.delete(cid)) h.onClose(cid);
        return;
      }
      route.set(cid, c);
      if (!heard.has(cid)) heard.set(cid, new Set());
      heard.get(cid).add(c);
      const known = seen.has(cid);
      seen.set(cid, Date.now());
      if (env.ping) {
        checkPeer(env.v);
        send(cid, known ? { t: 'pong', v: VER, ak: 1, sq: lastSeq } : { t: 'rejoin' });
        return;
      }
      if (!env.m) return;
      if (!known && env.m.t !== 'join') {
        send(cid, { t: 'rejoin' });
        return;
      }
      if (Number.isInteger(env.n)) {
        if (!done.has(cid)) done.set(cid, new Set());
        const had = done.get(cid);
        send(cid, { t: 'ak', n: env.n });
        if (had.has(env.n)) return;
        had.add(env.n);
        if (had.size > 200) had.delete(had.values().next().value);
      }
      if (env.m.t === 'leave') { if (seen.delete(cid)) h.onClose(cid); return; }
      if (env.m.t === 'mine') { claimSeat(cid, env.m); return; }
      if (env.m.t === 'join' && whoIs(cid, env.m)) return;
      if (env.m.t === 'vo') {
        if (!voiceOn() || !validVoice(env.m)) return;
        const out = cleanVoice(env.m);
        const raw = JSON.stringify(out);
        const used = new Set(route.values());
        const relayed = c instanceof RelayLink;
        for (const x of clients) if (x.connected && used.has(x) && !(relayed && x instanceof RelayLink)) x.publish(base + '/down', raw, { qos: 0 });
        handleVoice(out);
        return;
      }
      if (env.m.t === 'ch') {
        if (!validChat(env.m)) return;
        const owner = chatOwner.get(cid);
        if (owner && owner !== env.m.from) return;
        chatOwner.set(cid, env.m.from);
        const now = Date.now();
        if (now - (chatAt.get(cid) || 0) < 450) return;
        chatAt.set(cid, now);
        relayChat(cleanChat(env.m));
        return;
      }
      h.onData(cid, env.m, c instanceof RelayLink);
    });
    if (c instanceof RelayLink) c.on('replaced', (moved) => {
      destroy(true);
      if (moved) { h.onMoved?.(); note(zh() ? '你离开时，牌局交给了别的玩家。正在回到房间…' : 'Someone took over while you were away. Taking you back in…', 4000); stepDown(code); return; }
      if (h.onReplaced) { h.onReplaced(); return; }
      let save = null;
      try { save = localStorage.getItem(saveKey()); } catch { /* storage unavailable */ }
      moveTo(null, save);
    });
    return c;
  });

  function relayChat(out) {
    const raw = JSON.stringify(out);
    const used = new Set(route.values());
    for (const x of clients) if (x.connected && used.has(x)) x.publish(base + '/down', raw, { qos: 0 });
    handleChat(out);
  }
  bindChat((m) => { if (validChat(m)) relayChat(cleanChat(m)); });

  const failTimer = setTimeout(() => { if (!ready) h.onError({ type: 'network' }); }, CONNECT_MS);
  bindVoice((m) => {
    const payload = JSON.stringify(m);
    const used = new Set(route.values());
    for (const c of clients) if (c.connected && used.has(c)) c.publish(base + '/down', payload, { qos: 0 });
  });
  const relayLink = clients.find((c) => c instanceof RelayLink);
  let snapSent = '';
  let snapAt = 0;
  const snapshot = () => {
    if (gone || moving || !relayLink?.connected || !route.size) return;
    snapAt = Date.now();
    dispatchEvent(new Event('pagehide'));
    let raw = null;
    try { raw = localStorage.getItem(saveKey()); } catch { /* storage unavailable */ }
    if (!raw || raw === snapSent || raw.length > SNAP_MAX || JSON.parse(raw).code !== code) return;
    snapSent = raw;
    relayLink.tell({ snap: raw });
  };
  const onHide = () => { if (document.hidden) snapshot(); };
  document.addEventListener('visibilitychange', onHide);
  relayLink?.on('connect', () => { snapSent = ''; });
  const count = rounds((kind, s) => {
    const list = s.players || [];
    const own = list.find((p) => (s.hostId ? p.id === s.hostId : !p.bot));
    hit(kind, { room: code, players: list.filter((p) => !p.bot && !p.spectator).length });
    if (kind === 'start' && own && !own.spectator) hit('game', { room: code, name: own.name });
    if (own) setNick(own.name);
  });
  let sweptAt = Date.now();
  const unwake = onWake(() => clients.forEach((c) => c.wake?.()));
  const sweep = setInterval(() => {
    const now = Date.now();
    if (now - sweptAt > 12000) for (const cid of seen.keys()) seen.set(cid, now);
    sweptAt = now;
    if (now - snapAt > SNAP_MS) snapshot();
    if (!kept) { const s = readSave(); if (s?.code === code) { kept = true; seats.remember(code, { key: s.hk || s.me?.key, tok: s.me?.tok, name: s.me?.name }); } }
    if (relayLink) showBackup(ready && !relayLink.connected && now - startedAt > 8000);
    for (const [cid, at] of seen) {
      const via = route.get(cid);
      if (via && (!via.connected || now - via.upAt < DEAD_MS)) continue;
      if (now - at > DEAD_MS) {
        seen.delete(cid);
        h.onClose(cid);
      }
    }
  }, 3000);

  function destroy(keep) {
    if (gone) return;
    gone = true;
    if (hosting === self) hosting = null;
    if (!keep && !passed) relayLink?.tell({ snap: null });
    document.removeEventListener('visibilitychange', onHide);
    document.body.classList.remove('lc-backup');
    unbindVoice();
    unbindChat();
    unwake();
    clearTimeout(failTimer);
    clearInterval(sweep);
    clients.forEach((c) => c.end(true));
  }

  const self = hosting = {
    canPass: () => !!relayLink?.connected && (pubNow?.players || []).some((p) => !p.bot && !p.spectator && online(p) && p.id !== (pubNow.hostId || readSave()?.me?.key || readSave()?.me)),
    passOn() { snapSent = ''; snapshot(); if (snapSent) { passed = true; relayLink.tell({ handoff: 1 }); } },
  };

  return {
    send,
    debug: () => ({ seen: [...seen].map(([k, v]) => [k, Date.now() - v]), routes: [...route].map(([k, c]) => [k, c.idx ?? c.options?.hostname ?? (c.url || '').split('/')[2]]) }),
    broadcastLegacy(msg) {
      const payload = JSON.stringify(msg);
      const used = new Set(route.values());
      for (const c of clients) if (c.connected && used.has(c) && !(c instanceof RelayLink)) c.publish(base + '/down', payload, { qos: 0 });
    },
    broadcast(msg) {
      count(msg);
      if (msg.t === 'state') { pubNow = msg.pub || msg.s; if (typeof msg.seq === 'number') lastSeq = msg.seq; }
      const payload = JSON.stringify(msg);
      const used = new Set(route.values());
      for (const c of clients) if (c.connected && used.has(c)) c.publish(base + '/down', payload, { qos: 0 });
    },
    destroy: () => destroy(),
  };
}

const LOUD = new Set(['act', 'chat', 'emote']);

let joined = null;
export function joinHost(code, h) {
  if (seats.restore(code)) {
    setTimeout(() => seats.go(code), 30);
    return { send: () => false, voice() {}, failover() {}, destroy() {} };
  }
  joined?.destroy();
  let toldAt = 0;
  const base = PREFIX + code;
  const cid = randomId();
  const bad = new Map();
  let candidates = [];
  let live = new Set();
  let pending = new Map();
  let welcomes = new Map();
  let client = null;
  let gen = 0;
  let welcomeTimer = null;
  let preferTimer = null;
  let connectTimer = null;
  let destroyed = false;
  let failed = false;
  let everWelcomed = false;
  let lastHeard = 0;
  let refused = false;
  let shut = false;
  let me = null;
  let seat = false;
  let lostAt = 0;
  let told = 0;
  let epoch = 0;
  let asking = null;
  let isNew = false;
  let heardSeq = -1;
  let release = null;
  const seqs = new Map();
  const steady = (msg) => {
    if (typeof msg.seq !== 'number') return msg;
    const q = seqs.get(msg.t) || { epoch, top: -1, shift: 0 };
    seqs.set(msg.t, q);
    if (q.epoch !== epoch) {
      q.epoch = epoch;
      if (msg.seq + q.shift < q.top) q.shift = q.top + 1 - msg.seq;
    }
    const seq = msg.seq + q.shift;
    q.top = Math.max(q.top, seq);
    return q.shift ? { ...msg, seq } : msg;
  };
  const count = rounds((kind) => { if (kind === 'start' && seat) hit('game', { room: code, name: me?.name }); });
  const askWho = (msg) => {
    if (msg.no) { asking?.close(); isNew = true; note(tr('nw_no'), 4000); h.onOpen(); return; }
    if (asking || isNew) return;
    clearTimers();
    let picked = false;
    asking = sheet(`<div class="lc-leave"><span class="lv-ic">${ic('people')}</span><h2>${tr('nw_who')}</h2><p>${tr('nw_whoB')}</p><div class="lc-who">${msg.seats.map((x) => `<button type="button" class="lc-btn wide" data-id="${safe(x.id)}">${safe(x.name)}</button>`).join('')}</div><button type="button" class="lc-btn primary big wide" data-new>${tr('nw_new')}</button></div>`, { onClose: () => { asking = null; if (!picked && !destroyed) { isNew = true; h.onOpen(); } } });
    asking.el.querySelector('[data-new]').addEventListener('click', () => asking?.close());
    asking.el.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
      picked = true;
      asking.el.querySelector('p').textContent = tr('nw_ask');
      asking.el.querySelectorAll('[data-id]').forEach((x) => { x.disabled = true; });
      up({ m: { t: 'mine', id: b.dataset.id, name: me?.name } });
    }));
  };
  const takeSeat = (msg) => {
    if (destroyed) return;
    destroyed = true;
    seats.adopt(code, msg.key, msg.tok);
    note(tr('nw_lost'), 3000);
    seats.go(code);
  };
  const deliver = (msg) => {
    count(msg);
    if (msg.t === 'state' && typeof msg.seq === 'number') heardSeq = msg.seq;
    if (msg.t === 'kicked' || msg.t === 'taken') seats.forget(code);
    if (msg.t === 'welcome') { epoch++; seat = 'you' in msg ? !!msg.you : !msg.spectator && !msg.display; }
    h.onData(steady(msg));
    if (msg.t === 'welcome') {
      resend(true);
      if (me && !msg.display && !msg.kicked && !msg.taken && !msg.full) {
        seats.remember(code, me);
        release ||= seats.holdTab(code, me.key, () => { if (destroyed) return; destroyed = true; candidates.forEach((c) => c.end(false)); seats.elsewhere(code); });
      }
    }
  };

  const publish = (c, obj) => { if (c.connected) c.publish(base + '/up', JSON.stringify({ cid, ...obj }), { qos: 0 }); };
  const up = (obj) => {
    if (obj.ping) obj = { ...obj, v: VER };
    if (obj.m?.t === 'join' && renamed) obj.m.name = renamed;
    if (obj.m?.t === 'join' && isNew) obj.m.fresh = 1;
    if (obj.m?.t === 'join' && obj.m.key) { me = { key: obj.m.key, tok: obj.m.tok, name: obj.m.name }; setNick(obj.m.name); }
    if (client) publish(client, obj);
    else live.forEach((c) => publish(c, obj));
  };

  let acks = false;
  let moveNo = 0;
  let held = [];
  const resend = (all) => {
    const now = Date.now();
    held = held.filter((x) => now - x.at < HOLD_MS);
    if (!client?.connected) return;
    for (const x of held) if (all || now - x.sent > AGAIN_MS) { x.sent = now; publish(client, { m: x.m, n: x.n }); }
  };
  let home = null;
  let homeAt = Date.now();
  const dropHome = () => { if (home && home !== client) home.end(false); home = null; };
  const goHome = () => {
    const i = BROKERS.findIndex((u) => u.startsWith('relay:'));
    if (i < 0 || home || !client || client instanceof RelayLink || Date.now() - homeAt < HOME_MS) return;
    homeAt = Date.now();
    const g = gen;
    const c = home = connect(BROKERS[i], { role: 'client', cid, code });
    c.idx = i;
    const giveUp = setTimeout(() => { if (home === c) dropHome(); }, OPEN_MS);
    c.on('connect', () => { if (client === c) h.onOpen(); else publish(c, { ping: 1, v: VER }); });
    c.on('offline', () => { if (g === gen && c === client) h.onClose(); });
    c.on('message', (topic, payload) => {
      const msg = parse(payload);
      if (!msg || g !== gen) return;
      if (client === c) { receive(c, msg); return; }
      if (home !== c || (msg.t !== 'pong' && msg.t !== 'rejoin')) return;
      clearTimeout(giveUp);
      const old = client;
      home = null;
      client = c;
      candidates = [c];
      live = new Set([c]);
      lastHeard = Date.now();
      old.end(true);
      showBackup(false);
      h.onOpen();
    });
  };

  const clearTimers = () => {
    clearTimeout(welcomeTimer);
    clearTimeout(preferTimer);
    clearTimeout(connectTimer);
    welcomeTimer = null;
    preferTimer = null;
  };

  const fail = (type) => {
    if (destroyed || client || shut || asking) return;
    if (everWelcomed) {
      bad.clear();
      setTimeout(() => { if (!destroyed && !client) start(); }, 3000);
      return;
    }
    if (failed) return;
    failed = true;
    h.onError({ type });
  };

  const choose = (c) => {
    client = c;
    const viaRelay = c instanceof RelayLink;
    if (everWelcomed) hit('rejoin', { room: code });
    if (!viaRelay) hit('backup', { room: code });
    showBackup(!viaRelay);
    lostAt = 0;
    everWelcomed = true;
    lastHeard = Date.now();
    clearTimers();
    candidates.forEach((o) => { if (o !== c) o.end(o instanceof RelayLink ? false : true); });
    live = new Set([c]);
    publish(c, { ping: 1 });
  };

  function receive(c, msg) {
    if (c instanceof RelayLink && msg.t === 'takeover') { handOver(msg.snap); return; }
    if (c instanceof RelayLink && msg.t === 'closed') { closed(); return; }
    if (c instanceof RelayLink && msg.t === 'handoff') { handed(); return; }
    if (msg.t === 'whois') { askWho(msg); return; }
    if (msg.t === 'seat') { takeSeat(msg); return; }
    lastHeard = Date.now();
    if (msg.t === 'pong') { checkPeer(msg.v); acks = msg.ak === 1; if (heardSeq >= 0 && msg.sq > heardSeq) h.onOpen(); return; }
    if (msg.t === 'ak') { held = held.filter((x) => x.n !== msg.n); return; }
    if (msg.t === 'vo') { if (validVoice(msg)) handleVoice(msg); return; }
    if (msg.t === 'ch') { if (validChat(msg)) handleChat(msg); return; }
    deliver(msg);
  }
  function closed() {
    if (shut || !everWelcomed) return;
    shut = true;
    note(zh() ? '房主关闭了这个房间。' : 'The host closed this room.', 6000);
  }
  function handed() {
    if (destroyed || shut) return;
    note(zh() ? '房主先走了，牌局马上交给其他玩家继续。' : 'The host left. The game moves to another player in a moment.', 4000);
    lostAt = Date.now() - AWAY_MS;
    told = 1;
    h.onClose();
    start();
    setTimeout(claim, 600);
  }
  function handOver(raw) {
    if (destroyed || shut || !me || typeof raw !== 'string') return;
    try {
      if (!takeOver(raw, me)) return;
      destroyed = true;
      note(zh() ? '房主不在，现在由你来主持。' : 'The host is gone. You are hosting now.', 4000);
    } catch { /* unusable snapshot */ }
  }
  function claim() {
    if (client || shut || !lostAt || !seat || !me || document.hidden || Date.now() - lostAt < AWAY_MS) return;
    const link = candidates.find((c) => c instanceof RelayLink && c.connected);
    if (!link) return;
    if (!told) { told = 1; note(zh() ? '房主好像不在。再等一会儿，牌局会交给其他玩家继续。' : 'The host seems to be away. In a moment the game moves to another player.', 5000); }
    link.tell({ claim: hostKey() });
  }

  function start() {
    const g = ++gen;
    dropHome();
    homeAt = Date.now();
    candidates.forEach((c) => c.end(false));
    clearTimers();
    client = null;
    live = new Set();
    pending = new Map();
    welcomes = new Map();
    const all = BROKERS.map((_, i) => i).filter((i) => USABLE().includes(BROKERS[i]));
    let idxs = all.filter((i) => !((bad.get(i) || 0) > Date.now()));
    if (!idxs.length) {
      bad.clear();
      idxs = all;
    }
    candidates = idxs.map((i) => {
      const c = connect(BROKERS[i], {
        clientId: `${CID}-${cid}-${i}-${g}`,
        role: 'client',
        cid,
        code,
      });
      c.idx = i;
      c.on('connect', () => {
        if (g !== gen || (client && client !== c)) return;
        c.subscribe([base + '/down', `${base}/to/${cid}`], { qos: 0 }, (err) => {
          if (err || g !== gen || (client && client !== c)) return;
          live.add(c);
          h.onOpen();
          if (!client && !welcomeTimer) {
            welcomeTimer = setTimeout(() => {
              if (client || g !== gen) return;
              h.onOpen();
              welcomeTimer = setTimeout(() => fail('peer-unavailable'), WELCOME_MS);
            }, WELCOME_MS);
          }
        });
      });
      c.on('message', (topic, payload) => {
        if (g !== gen) return;
        const msg = parse(payload);
        if (!msg) return;
        if (c instanceof RelayLink && msg.t === 'takeover') { handOver(msg.snap); return; }
        if (c instanceof RelayLink && msg.t === 'closed') { closed(); return; }
        if (!client) {
          if (msg.t === 'whois') { askWho(msg); return; }
          if (msg.t === 'seat') { takeSeat(msg); return; }
          if (msg.t === 'rejoin') { h.onOpen(); return; }
          if (msg.t !== 'welcome') {
            if ((msg.t === 'taken' || msg.t === 'kicked') && !refused) { refused = true; h.onData(msg); return; }
            if (msg.t === 'state' && (!pending.has(c) || (msg.seq ?? 0) >= (pending.get(c).seq ?? 0))) pending.set(c, msg);
            return;
          }
          welcomes.set(c, msg);
          const settle = () => {
            if (client || g !== gen) return;
            const best = candidates.find((o) => welcomes.has(o));
            choose(best);
            deliver(welcomes.get(best));
            const st = pending.get(best);
            pending.clear();
            if (st) deliver(st);
          };
          if (c === candidates[0]) settle();
          else if (!preferTimer) preferTimer = setTimeout(settle, PREFER_WAIT_MS);
          return;
        }
        if (c === client) receive(c, msg);
      });
      c.on('offline', () => { if (g === gen && c === client) h.onClose(); });
      return c;
    });
    connectTimer = setTimeout(() => { if (g === gen && !live.size && !client) fail('network'); }, CONNECT_MS);
  }

  start();
  tellName = () => h.onOpen();
  const pinger = setInterval(() => up({ ping: 1 }), PING_MS);
  const sendVoice = (m) => {
    if (client instanceof RelayLink && client.connected) {
      try { client.ws.send(JSON.stringify({ vo: m })); } catch { /* socket closing */ }
      return;
    }
    up({ m });
  };
  bindVoice(sendVoice);
  bindChat((m) => up({ m }));
  const failover = () => {
    if (destroyed || !client || shut) return;
    if (!(client instanceof RelayLink)) bad.set(client.idx, Date.now() + 60000);
    lostAt = Date.now();
    h.onClose();
    start();
  };
  let wakeTimer = 0;
  const unwake = onWake(() => wake());
  const wake = () => {
    if (destroyed || !client) return;
    client.wake?.();
    clearTimeout(wakeTimer);
    const at = lastHeard = Math.max(lastHeard, Date.now() - SILENT_MS + WAKE_MS);
    up({ ping: 1 });
    if (client instanceof RelayLink) return;
    wakeTimer = setTimeout(() => {
      if (destroyed || !client || shut || lastHeard !== at) return;
      lostAt = Date.now();
      h.onClose();
      start();
    }, WAKE_MS);
  };
  let tickAt = Date.now();
  const watchdog = setInterval(() => {
    const late = Date.now() - tickAt > 12000;
    tickAt = Date.now();
    claim();
    resend(false);
    if (!shut && !document.hidden) goHome();
    if (client) { told = 0; if (client instanceof RelayLink && !shut && Date.now() - lastHeard > PING_MS * 1.5) client.probe?.(); }
    if (late) wake();
    else if (shut) return;
    else if (!destroyed && client && Date.now() - lastHeard > SILENT_MS) failover();
  }, 3000);

  const link = {
    send(m) {
      const ok = client ? client.connected : [...live].some((c) => c.connected);
      if (acks && m.t === 'act' && !m.retry) {
        const x = { m, n: ++moveNo, at: Date.now(), sent: Date.now() };
        held.push(x);
        up({ m, n: x.n });
        if (!ok) return true;
      } else up({ m });
      if (!ok && LOUD.has(m.t) && !m.retry && Date.now() - toldAt > 2500) {
        toldAt = Date.now();
        note(getLang() === 'zh' ? '正在重新连接。如果这一步没有生效，请再试一次。' : 'Reconnecting. If that did not go through, try again in a moment.', 3600);
      }
      return ok;
    },
    voice: sendVoice,
    failover,
    destroy() {
      if (joined !== link) return;
      joined = null;
      destroyed = true;
      tellName = null;
      release?.();
      asking?.close();
      document.body.classList.remove('lc-backup');
      unbindVoice();
      unbindChat();
      clearTimers();
      clearTimeout(wakeTimer);
      unwake();
      clearInterval(pinger);
      clearInterval(watchdog);
      up({ bye: true });
      dropHome();
      candidates.forEach((c) => c.end(false));
    },
  };
  joined = link;
  return link;
}
