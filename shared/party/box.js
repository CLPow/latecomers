import { cleanText, clampInt, whereOf, applyFx, MAX_PLAYERS } from './core.js';
import { HURRY_MS } from '../hurry.js';
import { become } from '../tables.js';
import { GAME } from './game.js';

export { MAX_PLAYERS };
export const rules = () => GAME.rules;
export const MODES = ['online', 'offline', 'hybrid'];

export function newBox(hostId) {
  return {
    hostId,
    phase: 'lobby',
    mode: 'online',
    lang: 'auto',
    players: [],
    roomMic: null,
    gset: rules().defaults(),
    game: null,
    g: null,
    result: null,
    played: 0,
    fx: {},
    seq: 0,
  };
}

export const P = (B, id) => B.players.find((p) => p.id === id);
export const seated = (B) => B.players.filter((p) => !p.spectator);

export function addPlayer(B, { id, name, emoji, color, bot }, now = Date.now()) {
  let p = P(B, id);
  if (p) {
    p.on = true;
    if (name) p.name = name;
    if (emoji) p.emoji = emoji;
    if (color) p.color = color;
    return p;
  }
  const spectator = B.phase !== 'lobby' || seated(B).length >= MAX_PLAYERS;
  let nm = name || 'Player';
  let k = 2;
  while (B.players.some((x) => x.name === nm)) nm = `${name} ${k++}`;
  p = { id, name: nm, emoji: emoji || '🙂', color: color || '#a3322b', bot: !!bot, on: true, spectator, score: B.bank?.[id] || 0, where: B.mode === 'offline' ? 'here' : 'away' };
  if (B.bank) delete B.bank[id];
  B.players.push(p);
  return spectator && !bot && B.phase === 'play' ? enter(B, p, now) : p;
}

function enter(B, p, now) {
  const G = rules();
  if (B.g.over || B.g.phase === 'over') return p;
  const bot = B.g.ids.find((x) => x !== B.hostId && P(B, x)?.bot && (!B.g.alive || B.g.alive.includes(x)));
  if (bot) {
    const q = become(B, B.players, bot, p.id);
    q.score = p.score;
    return q;
  }
  if (G.enter && B.g.ids.length < MAX_PLAYERS && !G.enter(B, B.g, p.id, now)) p.spectator = false;
  return p;
}

export function parkPlayer(B, id) {
  const p = P(B, id);
  if (p?.score) (B.bank ||= {})[id] = p.score;
  removePlayer(B, id);
}

export function removePlayer(B, id, now = Date.now()) {
  const was = P(B, id);
  if (!was) return;
  B.players = B.players.filter((p) => p.id !== id);
  if (B.roomMic === id) B.roomMic = null;
  delete B.fx[id];
  if (B.phase === 'play' && B.g && B.g.ids.includes(id)) {
    rules().leave(B, B.g, id, now);
    settle(B);
  }
}

export function setConnected(B, id, on, now = Date.now()) {
  const p = P(B, id);
  if (!p) return;
  p.on = on;
  if (!on) p.offAt = now;
}

export function shown(B, id) {
  const p = P(B, id);
  if (!p) return null;
  const f = B.fx[id];
  return { name: f?.name || p.name, emoji: f?.emoji || p.emoji, badge: f?.badge || null };
}

export function setSettings(B, patch) {
  if (!patch || typeof patch !== 'object') return 'bad';
  if (MODES.includes(patch.mode)) {
    B.mode = patch.mode;
    if (B.mode !== 'hybrid') B.roomMic = null;
  }
  if (['auto', 'zh', 'en', 'both'].includes(patch.lang)) B.lang = patch.lang;
  if (patch.set && typeof patch.set === 'object') B.gset = rules().settle({ ...B.gset, ...patch.set });
  return null;
}

export function setWhere(B, id, where) {
  const p = P(B, id);
  if (!p || !['here', 'away'].includes(where)) return 'bad';
  p.where = where;
  if (where === 'away' && B.roomMic === id) B.roomMic = null;
  return null;
}

export function setRoomMic(B, id, on) {
  if (B.mode !== 'hybrid') return 'not-now';
  if (on) {
    const p = P(B, id);
    if (!p) return 'bad';
    p.where = 'here';
    B.roomMic = id;
  } else if (B.roomMic === id) B.roomMic = null;
  return null;
}

function expireFx(B) {
  for (const [id, f] of Object.entries(B.fx)) if (f.until <= B.played) delete B.fx[id];
}

export function startGame(B, now = Date.now(), rng = Math.random) {
  const G = rules();
  B.players.forEach((p) => { if (p.on || p.bot) p.spectator = false; });
  let ids = seated(B).filter((p) => p.on || p.bot).map((p) => p.id);
  if (ids.length > MAX_PLAYERS) ids = ids.slice(0, MAX_PLAYERS);
  if (ids.length < G.min) return 'need-' + G.min;
  B.players.forEach((p) => { if (!ids.includes(p.id)) p.spectator = true; });
  const set0 = { ...B.gset };
  if (G.hostJudge && G.hostJudge(set0)) { ids = ids.filter((x) => x !== B.hostId); if (ids.length < G.min) return 'need-' + (G.min + 1); B.players.forEach((p) => { if (p.id === B.hostId) p.spectator = true; }); }
  const g = G.start(B, set0, ids, now, rng);
  if (typeof g === 'string') return g;
  g.ids = g.ids || ids;
  g.born = now;
  B.game = G.id;
  B.g = g;
  B.result = null;
  B.phase = 'play';
  return null;
}

export function settle(B) {
  if (B.phase !== 'play' || !B.g || !B.g.over) return false;
  const o = B.g.over;
  for (const [id, pts] of Object.entries(o.pts || {})) {
    const p = P(B, id);
    if (p) p.score += pts;
  }
  B.played++;
  expireFx(B);
  B.result = { game: B.game, ...o };
  B.phase = 'done';
  return true;
}

export function backToLobby(B) {
  B.phase = 'lobby';
  B.game = null;
  B.g = null;
  B.result = null;
  B.players.forEach((p) => { p.spectator = false; });
  for (const p of B.players.filter((x) => !x.on && !x.bot)) parkPlayer(B, p.id);
}

export function resetScores(B) {
  B.players.forEach((p) => { p.score = 0; });
  B.bank = {};
  B.played = 0;
  B.fx = {};
}

const moveKey = (B) => (rules().moveKey ? `${B.g.born}:${rules().moveKey(B, B.g)}` : null);

export function act(B, pid, m, now = Date.now(), rng = Math.random) {
  if (B.phase !== 'play' || !B.g) return 'not-now';
  if (!B.g.ids.includes(pid) && !(m && m.host && pid === B.hostId)) return 'not-playing';
  if (m?.mk && m.mk !== moveKey(B)) return 'not-now';
  const err = rules().act(B, B.g, pid, m || {}, now, rng);
  if (!err) settle(B);
  return err;
}

export function handover(B, now = Date.now()) {
  if (B.phase === 'play' && B.g) rules().newHost?.(B, B.g, now);
}

export function hurry(B, now = Date.now()) {
  if (B.phase !== 'play' || !B.g) return 'not-now';
  const G = rules();
  if (!G.hurry) return 'not-now';
  const err = G.hurry(B, B.g, now, HURRY_MS);
  if (!err) settle(B);
  return err;
}

export function tick(B, now = Date.now(), rng = Math.random) {
  if (B.phase !== 'play' || !B.g) return false;
  const G = rules();
  let changed = G.tick(B, B.g, now, rng);
  if (G.bot(B, B.g, now, rng)) changed = true;
  if (settle(B)) changed = true;
  return changed;
}

export function publicView(B) {
  const G = rules();
  return {
    phase: B.phase,
    hostId: B.hostId,
    mode: B.mode,
    lang: B.lang,
    roomMic: B.roomMic,
    gset: B.phase === 'play' ? null : B.gset,
    players: B.players.map((p) => {
      const f = B.fx[p.id];
      return { id: p.id, name: f?.name || p.name, emoji: f?.emoji || p.emoji, badge: f?.badge || null, color: p.color, bot: p.bot, on: p.on, spectator: p.spectator, score: p.score, where: whereOf(B, p.id) };
    }),
    game: B.game,
    g: B.g ? { ids: B.g.ids, ...G.pub(B, B.g), hurryKey: G.hurryKey ? G.hurryKey(B, B.g) : null, moveKey: moveKey(B) } : null,
    result: B.result,
    played: B.played,
  };
}

export function privateView(B, pid) {
  if (B.phase !== 'play' || !B.g) return {};
  const G = rules();
  if (G.judgeView && B.g.judge && B.g.judge === pid) return G.judgeView(B, B.g);
  if (!B.g.ids.includes(pid)) return {};
  return G.priv(B, B.g, pid) || {};
}

export function cleanName(n) {
  return cleanText(n, 20) || 'Player';
}

export { clampInt, whereOf, applyFx };
