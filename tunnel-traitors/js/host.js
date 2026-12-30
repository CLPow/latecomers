import { newAvatar } from '../../shared/avatars.js';
import { createHost } from './net.js';
import { createLocal, SEAT_COLORS } from '../../shared/modes.js';
import * as R from './rules.js';
import { HURRY_MS } from '../../shared/hurry.js';

const SAVE_KEY = 'tt-host';

function ticker(fn, ms) {
  try {
    const src = `setInterval(() => postMessage(0), ${ms});`;
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = fn;
    return () => w.terminate();
  } catch {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }
}

export function savedHost() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && Date.now() - raw.at < 3 * 3600 * 1000) return raw;
  } catch { /* storage unavailable */ }
  return null;
}

export function clearSavedHost() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
}

let botNo = 0;
const BOT_NAMES = ['Rusty', 'Pebble', 'Gravel', 'Flint', 'Cobble', 'Shale', 'Nugget', 'Dusty', 'Clank', 'Boulder', 'Ember', 'Quartz', 'Tinker', 'Grit', 'Slate', 'Mica'];
const BOT_COLORS = ['#6b5a48', '#5d646b', '#5a4a3a', '#4a5560', '#6a5440'];

export function startHost({ code, me, resume, local = false, bots = 0, onUpdate, onFx, onReady, onError, onReplaced }) {
  const s = resume ? resume.s : R.newGame(me.key);
  const pidOf = new Map();
  const cidOf = new Map();
  const lastPriv = new Map();
  const lastFx = new Map();
  const screens = new Set();
  let eye = me.key;
  const mark = (p) => { if (screens.size) p.screens = screens.size; if (s.pass) p.pass = s.pass; return p; };
  const kicked = new Set(resume?.kicked || []);
  const tokOf = new Map(resume?.toks || []);
  let seq = resume ? (resume.seq || 0) + 1000 : 0;
  let queued = false;
  let saveAt = 0;
  let destroyed = false;

  s.hostId = me.key;
  R.addPlayer(s, { id: me.key, name: me.name, avatar: me.avatar, color: me.color });
  if (resume && !local) for (const p of s.players) if (p.id !== me.key && !p.bot) p.on = false;
  if (resume) R.resumeClock(s);
  const addBot = () => {
    const n = s.players.filter((p) => p.bot).length;
    R.addPlayer(s, { id: 'bot' + (botNo++) + Math.random().toString(36).slice(2, 6), name: BOT_NAMES[n % BOT_NAMES.length] + (n >= BOT_NAMES.length ? ' ' + (Math.floor(n / BOT_NAMES.length) + 1) : ''), avatar: newAvatar(s.players.map((p) => p.avatar)), color: BOT_COLORS[n % BOT_COLORS.length], bot: true });
  };
  for (let i = 0; i < bots; i++) addBot();

  function save() {
    const now = Date.now();
    if (now - saveAt < 1500) return;
    saveAt = now;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ code, s, kicked: [...kicked], toks: [...tokOf], at: now, me, seq })); } catch { /* quota */ }
  }

  function flush() {
    if (queued || destroyed) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (destroyed) return;
      seq++;
      const p = R.publicState(s);
      p.code = code;
    mark(p);
      net.broadcast({ t: 'state', seq, pub: p });
      for (const [pid, cid] of cidOf) {
        const pr = R.privateState(s, pid);
        const j = JSON.stringify(pr);
        if (lastPriv.get(pid) !== j) {
          lastPriv.set(pid, j);
          net.send(cid, { t: 'priv', priv: pr });
        }
      }
      onUpdate(p, R.privateState(s, eye));
      save();
    });
  }

  function sendFull(cid, pid) {
    const p = R.publicState(s);
    p.code = code;
    mark(p);
    net.send(cid, { t: 'state', seq, pub: p });
    const pr = R.privateState(s, pid);
    lastPriv.set(pid, JSON.stringify(pr));
    net.send(cid, { t: 'priv', priv: pr });
  }

  function fx(pid, m) {
    const now = Date.now();
    if (now - (lastFx.get(pid) || 0) < 350) return;
    lastFx.set(pid, now);
    let out = null;
    if (m.t === 'react' && typeof m.e === 'string' && m.e.length <= 8) out = { t: 'fx', k: 'react', from: pid, e: m.e };
    if (m.t === 'chat' && typeof m.text === 'string' && m.text.trim()) out = { t: 'fx', k: 'chat', from: pid, text: m.text.trim().slice(0, 140) };
    if (!out) return;
    net.broadcast(out);
    onFx(out);
  }

  function act(pid, m) {
    if (m.a !== 'play' && m.a !== 'claim') return 'unknown';
    if (m.ctx !== s.roundId + ':' + s.turnNo) return 'stale';
    if (m.a === 'claim') {
      const voice = typeof m.voice === 'string' && /^data:audio\/[\w.+-]+(;[\w=.+-]+)*;base64,[A-Za-z0-9+/=]+$/.test(m.voice) && m.voice.length < 220000 ? m.voice : null;
      const goal = s.await?.goal;
      const err = R.claim(s, pid, { says: m.says, text: m.text, voice: !!voice });
      if (err) return err;
      if (voice) {
        const out = { t: 'fx', k: 'voice', from: pid, goal, data: voice };
        net.broadcast(out);
        onFx(out);
      }
      flush();
      return null;
    }
    const err = R.play(s, pid, m);
    if (!err) flush();
    return err;
  }

  function hostAct(m) {
    switch (m.a) {
      case 'settings': {
        if (s.phase !== 'lobby') return 'not-now';
        const st = s.settings;
        const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : d);
        const p = m.patch || {};
        if (Array.isArray(p.packs)) st.packs = R.PACKS.map((x) => x.id).filter((id) => p.packs.includes(id));
        if ('rounds' in p) st.rounds = num(p.rounds, 1, 5, st.rounds);
        if ('turnSecs' in p) st.turnSecs = num(p.turnSecs, 0, 300, st.turnSecs);
        if ('traitors' in p) st.traitors = num(p.traitors, 0, 16, st.traitors);
        if ('hand' in p) st.hand = num(p.hand, 0, 8, st.hand);
        if ('revealRoles' in p) st.revealRoles = !!p.revealRoles;
        break;
      }
      case 'start': {
        const n = s.players.filter((p) => !p.spectator).length;
        if (n < 3) return 'too-few';
        R.startGame(s);
        break;
      }
      case 'rename': {
        const p = s.players.find((x) => x.id === me.key);
        const n = String(m.name || '').trim().slice(0, 20);
        if (p && n) p.name = me.name = n;
        break;
      }
      case 'seat': {
        if (!local || s.phase !== 'lobby') return 'not-now';
        const id = 'seat' + Math.random().toString(36).slice(2, 10);
        R.addPlayer(s, { id, name: String(m.name || '').trim().slice(0, 20) || 'Player', avatar: newAvatar(s.players.map((p) => p.avatar)), color: SEAT_COLORS[s.pass.length % SEAT_COLORS.length] });
        s.pass.push(id);
        break;
      }
      case 'kick': {
        if (s.pass) s.pass = s.pass.filter((id) => id !== m.pid);
        const cid = cidOf.get(m.pid);
        kicked.add(m.pid);
        if (cid) net.send(cid, { t: 'kicked' });
        R.removePlayer(s, m.pid);
        cidOf.delete(m.pid);
        break;
      }
      case 'bot':
        addBot();
        break;
      case 'next':
        if (s.phase !== 'end') return 'not-now';
        if (s.players.filter((p) => !p.spectator).length < 3) return 'too-few';
        R.startRound(s);
        break;
      case 'skip':
        if (s.phase === 'play') R.autoMove(s, s.turn);
        break;
      case 'hurry': {
        const err = R.hurry(s, String(m.k || ''), Date.now(), HURRY_MS);
        if (err) return err;
        break;
      }
      case 'lobby':
        R.backToLobby(s);
        break;
      default:
        return act(eye, m);
    }
    flush();
    return null;
  }

  const net = (local ? createLocal : createHost)(code, {
    onReady() {
      onReady(code);
      flush();
    },
    onError(e) { onError(e); },
    onReplaced() { onReplaced?.(); },
    onClose(cid) {
      if (screens.delete(cid)) { flush(); return; }
      const pid = pidOf.get(cid);
      pidOf.delete(cid);
      if (!pid || cidOf.get(pid) !== cid) return;
      cidOf.delete(pid);
      if (s.phase === 'lobby') R.removePlayer(s, pid);
      else R.setConnected(s, pid, false);
      flush();
    },
    onData(cid, m) {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'screen') {
        screens.add(cid);
        net.send(cid, { t: 'welcome', id: '', code, screen: 1 });
        sendFull(cid, '#screen');
        flush();
        return;
      }
      if (screens.has(cid)) return;
      if (m.t === 'join') {
        const key = String(m.key || '').replace(/[^a-z0-9]/gi, '').slice(0, 32);
        if (!key || key === me.key || key in Object.prototype || s.players.some((p) => p.bot && p.id === key)) return;
        if (kicked.has(key)) { net.send(cid, { t: 'kicked' }); return; }
        const tok = String(m.tok || '').slice(0, 40);
        const known = tokOf.get(key);
        if (known && known !== tok) { net.send(cid, { t: 'taken' }); return; }
        if (!known && tok) tokOf.set(key, tok);
        const old = cidOf.get(key);
        if (old && old !== cid) pidOf.delete(old);
        pidOf.set(cid, key);
        cidOf.set(key, cid);
        const p = R.addPlayer(s, { id: key, name: String(m.name || '').trim().slice(0, 20) || 'Miner', avatar: String(m.avatar || '⛏️').slice(0, 8), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#f5a524' });
        net.send(cid, { t: 'welcome', id: key, code, spectator: p.spectator, wait: p.wait });
        sendFull(cid, key);
        flush();
        return;
      }
      const pid = pidOf.get(cid);
      if (!pid) { net.send(cid, { t: 'rejoin' }); return; }
      if (m.t === 'act') {
        const err = act(pid, m);
        if (err === 'stale') sendFull(cid, pid);
        else if (err) net.send(cid, { t: 'err', err });
        return;
      }
      if (m.t === 'react' || m.t === 'chat') { fx(pid, m); return; }
      if (m.t === 'leave') {
        cidOf.delete(pid);
        pidOf.delete(cid);
        R.removePlayer(s, pid);
        flush();
      }
    },
  });

  const flushSave = () => { if (!destroyed) { saveAt = 0; save(); } };
  addEventListener('pagehide', flushSave);

  const stopTick = ticker(() => {
    let changed = R.botStep(s);
    if (R.tick(s)) changed = true;
    if (changed) flush();
  }, 250);

  if (local) s.pass ||= [me.key];

  return {
    look(pid) { eye = pid; flush(); },
    as: (pid, m) => act(pid, m),
    state: s,
    act: (m) => hostAct(m),
    react: (m) => fx(me.key, m),
    debug: () => net.debug(),
    destroy(keepSave = false) {
      if (!keepSave) net.broadcast({ t: 'closed' });
      destroyed = true;
      removeEventListener('pagehide', flushSave);
      stopTick();
      net.destroy();
      if (!keepSave) clearSavedHost();
    },
  };
}
