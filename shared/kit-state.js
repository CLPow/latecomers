export const MAX = 40;
const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
export const oneOf = (v, list, d) => (list.includes(v) ? v : d);
export const int = clampInt;

export function newState(hostId, settings, extra = {}) {
  return { hostId, phase: 'lobby', players: [], settings, round: 0, turnId: 0, n: 0, log: [], deadline: 0, dur: 0, ...extra };
}
export const P = (s, id) => s.players.find((p) => p.id === id);
export const seated = (s) => s.players.filter((p) => !p.spectator);
export const here = (p) => !!p && !p.spectator && (p.bot || p.on);
export const active = (s) => s.players.filter(here);

export function addPlayer(s, { id, name, emoji, color, bot = false }, { max = MAX, late = true } = {}) {
  const old = P(s, id);
  if (old) {
    Object.assign(old, { name: name || old.name, emoji: emoji || old.emoji, color: color || old.color, on: true, offAt: 0 });
    return old;
  }
  const full = seated(s).length >= max;
  const p = { id, name, emoji, color, bot, on: true, offAt: 0, spectator: full || (s.phase !== 'lobby' && !late), score: 0, wins: 0 };
  s.players.push(p);
  return p;
}
export function removePlayer(s, id) {
  const p = P(s, id);
  if (!p) return null;
  s.players = s.players.filter((x) => x.id !== id);
  return p;
}
export function setConnected(s, id, on) {
  const p = P(s, id);
  if (!p) return;
  p.on = on;
  p.offAt = on ? 0 : Date.now();
}
export function log(s, k, data = {}) {
  s.n++;
  s.log.push({ n: s.n, k, ...data });
  if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
}
export function shuffle(a, rnd = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function setStage(s, stage, now, ms = 0) {
  s.stage = stage;
  s.stageAt = now;
  s.turnId++;
  s.dur = ms;
  s.deadline = ms ? now + ms : 0;
}
export function hurryUp(s, now, ms = 20000) {
  if (s.phase !== 'play') return 'not-now';
  if (s.deadline && s.deadline - now <= ms) return null;
  s.dur = ms;
  s.deadline = now + ms;
  return null;
}
export const publicBase = (s, now = Date.now()) => ({
  phase: s.phase, stage: s.stage, round: s.round, turnId: s.turnId, hostId: s.hostId, settings: s.settings, log: s.log.slice(-14),
  left: s.deadline ? Math.max(0, s.deadline - now) : 0, dur: s.dur,
  players: s.players.map((p) => ({ id: p.id, name: p.name, emoji: p.emoji, color: p.color, bot: p.bot || undefined, on: p.on, spectator: p.spectator || undefined, score: p.score, wins: p.wins })),
});
