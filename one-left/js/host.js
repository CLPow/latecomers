import { createHost } from './net.js';
import { newAvatar } from '../../shared/avatars.js';
import { createLocal, SEAT_COLORS } from '../../shared/modes.js';
import * as R from './rules.js';
import { botStep } from './bots.js';

const SAVE_KEY = 'ol-host';
const BOT_EMOJI = ['♠', '🐍', '🎩', '🦅', '🗡', '🦂', '🥃', '🕷'];
const BOT_COLORS = ['#8e1f23', '#8a5f16', '#17694c', '#1b4a82', '#74193f', '#0d5f62', '#96400d', '#5b2a6e'];

function ticker(fn) {
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 150);'], { type: 'text/javascript' })));
    w.onmessage = fn;
    return () => w.terminate();
  } catch {
    const id = setInterval(fn, 150);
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

const cleanEmoji = (e) => (typeof e === 'string' && e.length <= 8 && e.trim() ? e : '🃏');
const ids = (v, n = 60) => (Array.isArray(v) ? v.slice(0, n).map(Number).filter(Number.isFinite) : []);
const str = (v, n = 40) => (typeof v === 'string' ? v.slice(0, n) : undefined);

export function startHost({ code, me, resume, local = false, onUpdate, onReady, onError, onToast, onFx }) {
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
  let lastPubAt = 0;

  s.hostId = me.key;
  R.addPlayer(s, { id: me.key, name: me.name, emoji: me.emoji, color: me.color });
  if (resume && !local) for (const p of s.players) if (p.id !== me.key && !p.bot) R.setConnected(s, p.id, false);
  const addBot = () => {
    const n = s.players.filter((p) => p.bot).length + 1;
    R.addPlayer(s, { id: 'bot' + Math.random().toString(36).slice(2, 8), name: 'Bot ' + n, emoji: BOT_EMOJI[n % BOT_EMOJI.length], color: BOT_COLORS[n % BOT_COLORS.length], bot: true });
  };

  const pub = () => ({ code, ...R.publicView(s) });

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
      lastPubAt = Date.now();
      const p = mark(pub());
      net.broadcast({ t: 'state', seq, pub: p });
      for (const [pid, cid] of cidOf) {
        const v = R.privateView(s, pid);
        const h = JSON.stringify(v);
        if (lastPriv.get(pid) !== h) {
          lastPriv.set(pid, h);
          net.send(cid, { t: 'hand', ...v });
        }
      }
      onUpdate(p, R.privateView(s, eye));
      save();
    });
  }

  function sendFull(cid, pid) {
    net.send(cid, { t: 'state', seq, pub: mark(pub()) });
    const v = R.privateView(s, pid);
    lastPriv.set(pid, JSON.stringify(v));
    net.send(cid, { t: 'hand', ...v });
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
    if (s.phase !== 'play') return 'not-now';
    const now = Date.now();
    if (['draw', 'pass', 'chal'].includes(m.a) && m.ctx != null && Number(m.ctx) !== s.turnId) return 'stale';
    switch (m.a) {
      case 'play': return R.play(s, pid, { id: Number(m.id), ids: Array.isArray(m.ids) ? ids(m.ids, 200) : undefined, color: str(m.color, 2), target: str(m.target), targets: Array.isArray(m.targets) ? m.targets.slice(0, 2).map(String) : undefined, side: m.side === 'flex' ? 'flex' : undefined, claim: str(m.claim, 16), uno: !!m.uno, coin: m.coin === 'nomercy' ? 'nomercy' : undefined }, now);
      case 'dos': return R.dosPlay(s, pid, Array.isArray(m.plays) ? m.plays.slice(0, 12).map((p) => ({ p: Number(p.p), ids: ids(p.ids, 2), as: Array.isArray(p.as) ? p.as.slice(0, 2).map((x) => ({ c: str(x?.c, 2), n: Number(x?.n) || undefined })) : [], rn: Number(p.rn) || undefined })) : [], { uno: !!m.uno }, now);
      case 'draw': return R.draw(s, pid, now);
      case 'pass': return R.pass(s, pid, now);
      case 'chal': return R.challenge(s, pid, now);
      case 'uno': return R.callUno(s, pid, now);
      case 'catch': return R.catchUno(s, pid, String(m.pid || ''), now);
      case 'coin': return R.useCoin(s, pid, now);
      case 'liar': return R.liarCall(s, pid, now);
      case 'choose': return R.choose(s, pid, m.kind === 'cards' ? ids(m.v) : m.kind === 'rule' ? { id: Number.isInteger(m.v?.id) ? m.v.id : undefined, text: str(m.v?.text, 80), n: Number(m.v?.n) } : m.kind === 'number' ? Number(m.v) : str(m.v), now);
      case 'press': return R.pressAct(s, pid, now);
      case 'spin': return R.spin(s, pid, now);
      case 'tap': return R.tap(s, pid, str(m.v), now);
      case 'pass2': return R.passCards(s, pid, ids(m.ids), now);
      case 'lput': return R.lchalPut(s, pid, Number(m.id), Number(m.n), now);
      case 'lpick': return R.lchalPick(s, pid, Array.isArray(m.list) ? m.list.slice(0, 40).map(String) : [], now);
      default: return 'unknown';
    }
  }

  function hostAct(m) {
    switch (m.a) {
      case 'settings': {
        if (s.phase !== 'lobby') return 'not-now';
        R.sanitizeSettings(s.settings, m.patch || {});
        break;
      }
      case 'start': {
        const err = R.startGame(s, Math.random, Date.now(), true);
        if (err) onToast(err);
        flush();
        return err;
      }
      case 'next': {
        if (s.phase !== 'over') return 'not-now';
        const err = R.startGame(s, Math.random, Date.now(), !!s.result?.champion);
        if (err) onToast(err);
        flush();
        return err;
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
        R.addPlayer(s, { id, name: String(m.name || '').trim().slice(0, 20) || 'Player', emoji: newAvatar(s.players.map((p) => p.emoji)), color: SEAT_COLORS[s.pass.length % SEAT_COLORS.length] });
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
      case 'hurry': {
        const err = R.hurry(s, Date.now());
        if (err) return err;
        break;
      }
      case 'bot':
        if (s.phase === 'lobby' && R.seated(s).length < R.MAX_PLAYERS) addBot();
        break;
      case 'bots': {
        const n = Math.max(0, Math.min(R.MAX_PLAYERS - R.seated(s).length, Number(m.n) || 0));
        if (s.phase === 'lobby') for (let i = 0; i < n; i++) addBot();
        break;
      }
      case 'nobots':
        if (s.phase === 'lobby') for (const p of s.players.filter((x) => x.bot)) R.removePlayer(s, p.id);
        break;
      case 'lobby':
        R.backToLobby(s);
        break;
      default: {
        const err = act(eye, m);
        flush();
        return err;
      }
    }
    flush();
    return null;
  }

  const net = (local ? createLocal : createHost)(code, {
    onReady() { onReady(code); flush(); },
    onError(e) { onError(e); },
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
        const p = R.addPlayer(s, { id: key, name: String(m.name || '').trim().slice(0, 20) || 'Player', emoji: cleanEmoji(m.emoji), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#8a5f16' });
        net.send(cid, { t: 'welcome', id: key, code, spectator: p.spectator });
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
    const now = Date.now();
    if (s.pass && s.phase === 'play') {
      if (['pass', 'point', 'vote', 'lchal'].includes(s.stage)) { s.at = now; if (s.deadline) s.deadline = now + 60000; }
      if ((s.stage === 'race' || s.stage === 'duel') && now - s.at > 1400 && now >= (s.pend.goAt || 0)) for (const id of [...s.pass].sort(() => Math.random() - 0.5)) if (s.stage === 'race' || s.stage === 'duel') R.tap(s, id, undefined, now);
    }
    let changed = botStep(s, now);
    if (R.tick(s, now)) changed = true;
    if (s.phase === 'play' && (s.uno || s.liar || s.stage === 'duel') && now - lastPubAt > 900) changed = true;
    if (changed) flush();
  });

  if (local) s.pass ||= [me.key];

  return {
    look(pid) { eye = pid; flush(); },
    as: (pid, m) => act(pid, m),
    state: s,
    act: (m) => hostAct(m),
    react: (m) => fx(me.key, m),
    debug: () => net.debug(),
    destroy() {
      destroyed = true;
      removeEventListener('pagehide', flushSave);
      stopTick();
      net.destroy();
      clearSavedHost();
    },
  };
}
