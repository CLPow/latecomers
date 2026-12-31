import { createHost } from './net.js';
import { newAvatar } from './avatars.js';
import { takeBot, tableOf } from './tables.js';

const BOT_COLORS = ['#8e1f23', '#8a5f16', '#17694c', '#1b4a82', '#74193f', '#0d5f62', '#96400d', '#5b2a6e'];
const SEAT_COLORS = ['#1b4a82', '#8e1f23', '#17694c', '#8a5f16', '#5b2a6e', '#0d5f62', '#96400d', '#4a4f58'];
const cleanEmoji = (e) => (typeof e === 'string' && e.length <= 8 && e.trim() ? e : '♠');

function ticker(fn) {
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 200);'], { type: 'text/javascript' })));
    w.onmessage = fn;
    return () => w.terminate();
  } catch {
    const id = setInterval(fn, 200);
    return () => clearInterval(id);
  }
}

export const hostStore = (prefix) => ({
  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(`${prefix}-host`) || 'null');
      if (raw && Date.now() - raw.at < 3 * 3600 * 1000) return raw;
    } catch { /* storage unavailable */ }
    return null;
  },
  save(v) { try { localStorage.setItem(`${prefix}-host`, JSON.stringify(v)); } catch { /* quota */ } },
  clear() { try { localStorage.removeItem(`${prefix}-host`); } catch { /* storage unavailable */ } },
});

export function startHost(R, store, { code, me, resume, local = false, onUpdate, onReady, onError, onToast, onBlob }) {
  const s = resume ? resume.s : R.newGame(me.key);
  const pidOf = new Map();
  const cidOf = new Map();
  const lastPriv = new Map();
  const screens = new Set();
  const sent = new Set();
  const kicked = new Set(resume?.kicked || []);
  const tokOf = new Map(resume?.toks || []);
  let seq = resume ? (resume.seq || 0) + 1000 : 0;
  let queued = false;
  let saveAt = 0;
  let destroyed = false;

  s.hostId = me.key;
  R.addPlayer(s, { id: me.key, name: me.name, emoji: me.emoji, color: me.color });
  if (resume) {
    for (const p of s.players) if (p.id !== me.key && !p.bot && !local) R.setConnected(s, p.id, false);
    if (s.deadline) s.deadline = Date.now() + Math.max(8000, s.dur || 0);
    R.resumed?.(s, Date.now());
  }
  const addBot = () => {
    const used = s.players.filter((p) => p.bot).map((p) => Number(/\d+$/.exec(p.name)?.[0]));
    let n = 1;
    while (used.includes(n)) n++;
    R.addPlayer(s, { id: 'bot' + Math.random().toString(36).slice(2, 8), name: 'Bot ' + n, emoji: newAvatar(s.players.map((p) => p.emoji)), color: BOT_COLORS[n % BOT_COLORS.length], bot: true });
  };

  function save(force) {
    const now = Date.now();
    if (!force && now - saveAt < 1500) return;
    saveAt = now;
    store.save({ code, s, kicked: [...kicked], toks: [...tokOf], at: now, me, seq });
  }

  const pub = () => ({ code, screens: screens.size || undefined, pass: s.pass, ...R.publicView(s, Date.now()) });

  const blobs = () => (R.media ? Object.entries(R.media(s)) : []);
  function share() {
    const list = blobs();
    for (const [id, d] of list) if (!sent.has(id)) { sent.add(id); net.broadcast({ t: 'blob', id, d }); onBlob?.(id, d); }
    if (sent.size > list.length) { const now = new Set(list.map(([id]) => id)); for (const id of sent) if (!now.has(id)) sent.delete(id); }
  }
  const sendBlobs = (cid) => { for (const [id, d] of blobs()) net.send(cid, { t: 'blob', id, d }); };

  function flush() {
    if (queued || destroyed) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (destroyed) return;
      seq++;
      share();
      const p = pub();
      for (const [pid, cid] of cidOf) {
        const v = R.privateView(s, pid);
        const h = JSON.stringify(v);
        if (lastPriv.get(pid) !== h) { lastPriv.set(pid, h); net.send(cid, { t: 'priv', v }); }
      }
      net.broadcast({ t: 'state', seq, pub: p });
      onUpdate(p, R.privateView(s, me.key));
      save();
    });
  }

  function sendFull(cid, pid) {
    const v = R.privateView(s, pid);
    lastPriv.set(pid, JSON.stringify(v));
    net.send(cid, { t: 'priv', v });
    sendBlobs(cid);
    net.send(cid, { t: 'state', seq, pub: pub() });
  }

  function act(pid, m) {
    if (s.phase !== 'play') return 'not-now';
    if (m.ctx != null && Number(m.ctx) !== s.turnId) return 'stale';
    if (R.P(s, pid)?.spectator) return 'spectator';
    return R.act(s, pid, m, Date.now());
  }

  function hostAct(m) {
    let err = null;
    switch (m.a) {
      case 'settings': if (s.phase === 'play') return 'not-now'; R.sanitizeSettings(s.settings, m.patch || {}); break;
      case 'start': if (s.phase === 'play') return null; err = R.startGame(s, Date.now()); if (err) onToast(err); break;
      case 'rename': {
        const p = s.players.find((x) => x.id === me.key);
        const n = String(m.name || '').trim().slice(0, 20);
        if (p && n) p.name = me.name = n;
        break;
      }
      case 'kick': {
        if (m.pid === me.key) return null;
        const cid = cidOf.get(m.pid);
        kicked.add(m.pid);
        if (cid) { net.send(cid, { t: 'kicked' }); pidOf.delete(cid); }
        cidOf.delete(m.pid);
        R.removePlayer(s, m.pid, Date.now());
        if (s.pass) s.pass = s.pass.filter((id) => id !== m.pid);
        break;
      }
      case 'seat': {
        if (!local || s.phase !== 'lobby') return 'not-now';
        const id = 'seat' + Math.random().toString(36).slice(2, 10);
        R.addPlayer(s, { id, name: String(m.name || '').trim().slice(0, 20) || 'Player', emoji: newAvatar(s.players.map((p) => p.emoji)), color: SEAT_COLORS[s.pass.length % SEAT_COLORS.length] });
        s.pass.push(id);
        break;
      }
      case 'hurry': err = R.hurry(s, Date.now()); break;
      case 'bots': {
        const n = Math.max(0, Math.min(R.MAX_PLAYERS - s.players.filter((p) => !p.spectator).length, Number(m.n) || 0));
        if (s.phase === 'lobby') for (let i = 0; i < n; i++) addBot();
        break;
      }
      case 'nobots': if (s.phase === 'lobby') for (const p of s.players.filter((x) => x.bot)) R.removePlayer(s, p.id, Date.now()); break;
      case 'lobby': R.backToLobby(s); for (const p of s.players.filter((x) => !x.bot && !x.on)) R.removePlayer(s, p.id, Date.now()); break;
      default: err = act(me.key, m);
    }
    flush();
    return err;
  }

  const net = local ? { send() {}, broadcast() {}, destroy() {} } : createHost(code, {
    onReady() { onReady(code); flush(); },
    onError(e) { onError(e); },
    onClose(cid) {
      if (screens.delete(cid)) { flush(); return; }
      const pid = pidOf.get(cid);
      pidOf.delete(cid);
      if (!pid || cidOf.get(pid) !== cid) return;
      cidOf.delete(pid);
      if (s.phase === 'lobby') R.removePlayer(s, pid, Date.now());
      else R.setConnected(s, pid, false);
      flush();
    },
    onData(cid, m) {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'screen') {
        screens.add(cid);
        net.send(cid, { t: 'welcome', screen: 1, code });
        sendBlobs(cid);
        net.send(cid, { t: 'state', seq, pub: pub() });
        flush();
        return;
      }
      if (screens.has(cid)) return;
      if (m.t === 'join') {
        const key = String(m.key || '').replace(/[^a-z0-9]/gi, '').slice(0, 32);
        if (!key || key === me.key || key in Object.prototype || R.P(s, key)?.bot) return;
        if (kicked.has(key)) { net.send(cid, { t: 'kicked' }); return; }
        const tok = String(m.tok || '').slice(0, 40);
        const known = tokOf.get(key);
        if (known && known !== tok) { net.send(cid, { t: 'taken' }); return; }
        if (!known && tok) tokOf.set(key, tok);
        const old = cidOf.get(key);
        if (old && old !== cid) pidOf.delete(old);
        const prev = pidOf.get(cid);
        if (prev && prev !== key) cidOf.delete(prev);
        pidOf.set(cid, key);
        cidOf.set(key, cid);
        const fresh = s.phase === 'play' && !R.P(s, key);
        let p = R.addPlayer(s, { id: key, name: String(m.name || '').trim().slice(0, 20) || 'Player', emoji: cleanEmoji(m.emoji), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#8a5f16' });
        if (fresh && R.TAKES_BOTS && !p.spectator && s.stage !== 'bracket') p = takeBot(s, key, R.alive) || p;
        net.send(cid, { t: 'welcome', id: key, code, spectator: !!p.spectator, wait: fresh && R.TAKES_BOTS && !tableOf(s, key) ? 1 : undefined });
        sendFull(cid, key);
        flush();
        return;
      }
      const pid = pidOf.get(cid);
      if (!pid) { net.send(cid, { t: 'rejoin' }); return; }
      if (m.t === 'act') {
        const err = act(pid, m);
        if (err) net.send(cid, { t: 'err', a: m.a, err });
        flush();
      } else if (m.t === 'leave') {
        cidOf.delete(pid);
        pidOf.delete(cid);
        R.removePlayer(s, pid, Date.now());
        flush();
      }
    },
  });

  const flushSave = () => { if (!destroyed) save(true); };
  addEventListener('pagehide', flushSave);
  const stopTick = ticker(() => { if (!destroyed && R.tick(s, Date.now())) flush(); });

  if (local) { s.pass ||= [me.key]; queueMicrotask(() => { onReady(code); flush(); }); }

  return {
    state: s,
    act: hostAct,
    as(pid, m) { const err = act(pid, m); flush(); return err; },
    priv: (pid) => R.privateView(s, pid),
    destroy() {
      destroyed = true;
      removeEventListener('pagehide', flushSave);
      stopTick();
      net.destroy();
      store.clear();
    },
  };
}
