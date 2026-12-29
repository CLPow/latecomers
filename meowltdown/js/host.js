import { createHost } from './net.js';
import { createLocal, SEAT_COLORS } from '../../shared/modes.js';
import * as R from './rules.js';
import { HURRY_MS } from '../../shared/hurry.js';

const SAVE_KEY = 'mow-host';
const SYNC_MS = 4000;

function ticker(fn) {
  try {
    const src = 'setInterval(() => postMessage(0), 200);';
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = fn;
    return () => w.terminate();
  } catch {
    const id = setInterval(fn, 200);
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

const cleanAvatar = (a) => (/^\d{1,2}-\d{1,2}$/.test(String(a)) ? String(a) : '0-0');

export function startHost({ code, me, resume, local = false, bots = 0, onUpdate, onReady, onError, onToast, onFx }) {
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
  let sentAt = 0;
  let queued = false;
  let saveAt = 0;
  let destroyed = false;

  s.hostId = me.key;
  R.addPlayer(s, { id: me.key, name: me.name, avatar: me.avatar, color: me.color });
  if (resume) {
    const away = Math.max(0, Date.now() - (resume.at || Date.now()));
    if (s.deadline) s.deadline += away;
    s.startedAt += away;
  }
  if (resume && !local) for (const p of s.players) if (p.id !== me.key && !p.bot) { p.on = false; p.offAt = Date.now(); }
  const addBot = () => {
    const n = s.players.filter((p) => p.bot).length + 1;
    R.addPlayer(s, { id: 'bot' + Math.random().toString(36).slice(2, 8), name: 'Bot ' + n, avatar: `${n % 12}-${Math.floor(n / 12) % 4}`, color: ['#6b4a2c', '#38524a', '#3d4d5e', '#5a3a3a', '#4c4658'][n % 5], bot: true });
  };
  for (let i = 0; i < bots; i++) addBot();

  function pub() {
    const pd = s.pending;
    const plan = R.deckPlan(s.settings, Math.max(2, s.phase === 'lobby' ? R.seated(s).length : s.order.length));
    return {
      code,
      phase: s.phase,
      hostId: s.hostId,
      round: s.round,
      stage: s.stage,
      turnId: s.turnId,
      who: s.who,
      turn: s.turn,
      turnsLeft: s.turnsLeft,
      dir: s.dir,
      left: s.deadline ? Math.max(0, s.deadline - Date.now()) : 0,
      dur: s.dur,
      hurried: s.hurried === s.turnId,
      deck: s.deck.length,
      bombs: s.deck.filter((c) => c.k === 'meltdown' || c.k === 'critical').length,
      discard: s.discard.slice(-6).map((c) => c.k),
      discardKinds: [...new Set(s.discard.map((c) => c.k))],
      discardCount: s.discard.length,
      pending: pd ? { by: pd.by, type: pd.type, k: pd.k, kinds: pd.kinds, target: pd.target, name: pd.name, hiss: pd.hiss } : null,
      bomb: s.bomb ? { pid: s.bomb.pid, crit: !!s.bomb.crit, held: !!s.bomb.held, up: !!s.bomb.card.up } : null,
      giveTo: s.stage === 'give' ? s.giveTo : null,
      crit: R.critPos(s),
      log: s.log,
      order: s.order,
      players: s.players.map((p) => ({
        id: p.id, name: p.name, avatar: p.avatar, color: p.color, bot: !!p.bot, on: p.on, out: !!p.out, place: p.place, wins: p.wins,
        spectator: !!p.spectator, cards: (s.hands[p.id] || []).length,
      })),
      settings: s.settings,
      plan: { copies: plan.copies, melt: plan.melt, crit: plan.crit, coolDeck: plan.coolDeck, ok: plan.ok, maxPlayers: plan.maxPlayers },
      timer: R.houseOn(s, 'timer'),
      reactMs: R.reactMs(s),
      winner: s.winner,
      sudden: s.sudden,
    };
  }

  const privOf = (pid) => ({ cards: s.hands[pid] || [], priv: s.priv[pid] || null, top: s.bomb && s.bomb.pid === pid ? s.bomb.card.k : null });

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
      if (local) s.settings.house.nohiss = true;
      if (destroyed) return;
      seq++;
      sentAt = Date.now();
      const p = mark(pub());
      net.broadcast({ t: 'state', seq, pub: p });
      for (const [pid, cid] of cidOf) {
        const v = privOf(pid);
        const h = JSON.stringify(v);
        if (lastPriv.get(pid) !== h) {
          lastPriv.set(pid, h);
          net.send(cid, { t: 'hand', ...v });
        }
      }
      onUpdate(p, privOf(eye));
      save();
    });
  }

  function sendFull(cid, pid) {
    net.send(cid, { t: 'state', seq, pub: mark(pub()) });
    const v = privOf(pid);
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
    if (m.ctx !== s.turnId) return 'stale';
    const now = Date.now();
    const ids = Array.isArray(m.ids) ? m.ids.map(Number).slice(0, 5) : [];
    let err;
    switch (m.a) {
      case 'play': err = R.play(s, pid, ids, { target: m.target, name: m.name }, now); break;
      case 'draw': err = R.draw(s, pid, false, now); break;
      case 'hiss': err = R.hiss(s, pid, ids[0], now); break;
      case 'cool': err = R.cool(s, pid, now); break;
      case 'hold': err = R.hold(s, pid, now); break;
      case 'place': err = R.place(s, pid, m.pos, now); break;
      case 'bury': err = R.bury(s, pid, m.pos, now); break;
      case 'give': err = R.give(s, pid, ids[0], now); break;
      case 'alter': err = R.alter(s, pid, Array.isArray(m.order) ? m.order.map(Number) : null, now); break;
      case 'salvage': err = R.salvage(s, pid, String(m.k || ''), now); break;
      default: return 'unknown';
    }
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
        for (const k of ['chaos', 'mega', 'party']) if (k in (p.packs || {})) st.packs[k] = !!p.packs[k];
        for (const k of ['timer', 'streak', 'sudden', 'double', 'nohiss']) if (k in (p.house || {})) st.house[k] = !!p.house[k];
        if ('hand' in p) st.hand = num(p.hand, 4, 9, st.hand);
        if ('turnSecs' in p) st.turnSecs = num(p.turnSecs, 10, 120, st.turnSecs);
        if ('reactSecs' in p) st.reactSecs = num(p.reactSecs, 2, 8, st.reactSecs);
        if ('suddenMins' in p) st.suddenMins = num(p.suddenMins, 2, 30, st.suddenMins);
        if ('voice' in p) st.voice = !!p.voice;
        break;
      }
      case 'start': {
        if (s.phase !== 'lobby') return 'not-now';
        const err = R.startGame(s);
        if (err === 'need-2') onToast('You need at least 2 players. Add a bot or invite a friend.', 'bad');
        if (err === 'need-party') onToast('More than 5 players needs the Party Scaling pack.', 'bad');
        if (err === 'too-few') onToast('Not enough cards for this many players.', 'bad');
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
        R.addPlayer(s, { id, name: String(m.name || '').trim().slice(0, 20) || 'Player', avatar: `${(s.pass.length * 5) % 12}-${s.pass.length % 4}`, color: SEAT_COLORS[s.pass.length % SEAT_COLORS.length] });
        s.pass.push(id);
        break;
      }
      case 'kick': {
        if (s.pass) s.pass = s.pass.filter((id) => id !== m.pid);
        const cid = cidOf.get(m.pid);
        kicked.add(m.pid);
        if (cid) { net.send(cid, { t: 'kicked' }); pidOf.delete(cid); }
        R.removePlayer(s, m.pid);
        cidOf.delete(m.pid);
        break;
      }
      case 'bot':
        if (s.phase === 'lobby') addBot();
        break;
      case 'hurry': {
        const err = R.hurry(s, m.ctx, Date.now(), HURRY_MS);
        if (err) return err;
        break;
      }
      case 'lobby':
        R.backToLobby(s);
        break;
      case 'again':
        R.backToLobby(s);
        R.startGame(s);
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
    onData(cid, m, relayed) {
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
        if (!key || key === me.key || key in Object.prototype || R.P(s, key)?.bot) return;
        if (kicked.has(key)) { net.send(cid, { t: 'welcome', kicked: true }); return; }
        const tok = String(m.tok || '').slice(0, 40);
        const known = tokOf.get(key);
        if (known && known !== tok) { net.send(cid, { t: 'welcome', taken: true }); return; }
        if (!known && tok) tokOf.set(key, tok);
        const old = cidOf.get(key);
        if (old && old !== cid) pidOf.delete(old);
        pidOf.set(cid, key);
        cidOf.set(key, cid);
        const p = R.addPlayer(s, { id: key, name: String(m.name || '').trim().slice(0, 20) || 'Player', avatar: cleanAvatar(m.avatar), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#b98b2e' });
        net.send(cid, { t: 'welcome', id: key, code, spectator: p.spectator });
        sendFull(cid, key);
        flush();
        return;
      }
      const pid = pidOf.get(cid);
      if (!pid) { net.send(cid, { t: 'rejoin' }); return; }
      if (m.t === 'act') {
        const err = act(pid, m);
        if (err === 'stale') sendFull(cid, pid);
        else if (err) net.send(cid, { t: 'err', a: m.a, err });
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
    let changed = R.botStep(s, now);
    if (R.tick(s, now)) changed = true;
    if (changed) flush();
    else if (now - sentAt > SYNC_MS) {
      sentAt = now;
      net.broadcast({ t: 'sync', seq });
    }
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
