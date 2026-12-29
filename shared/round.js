import { P, seated, active, here, log, setStage, MAX } from './kit-state.js';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const pickOf = (a) => a[Math.floor(Math.random() * a.length)];

export function open(s) {
  s.players = s.players.filter((p) => p.bot || p.on);
  s.players.forEach((p) => { p.spectator = false; p.score = 0; });
  seated(s).slice(MAX).forEach((p) => { p.spectator = true; });
  s.phase = 'play';
  s.round = (s.round || 0) + 1;
  s.log = [];
  s.result = null;
  s.ready = {};
  s.botAt = {};
}
export function close(s, now, result, winners) {
  s.phase = 'over';
  s.stage = 'over';
  s.deadline = 0;
  s.turnId++;
  s.result = result;
  const top = Math.max(...seated(s).map((p) => p.score));
  (winners || seated(s).filter((p) => p.score === top)).forEach((p) => { p.wins++; });
  log(s, 'over', { at: now });
}
export function lobby(s) {
  s.phase = 'lobby';
  s.log = [];
  s.deadline = 0;
  s.players.forEach((p) => { p.spectator = false; });
}
export function planBots(s, now, ids, lo, hi) {
  s.botAt = {};
  for (const id of ids) if (P(s, id)?.bot) s.botAt[id] = now + rnd(lo, hi);
}
export const botsDue = (s, now, ids) => ids.filter((id) => P(s, id)?.bot && now >= (s.botAt[id] || 0));
export function show(s, name, now, min, max) {
  s.ready = {};
  setStage(s, name, now, max);
  s.showMin = now + min;
}
export function showDone(s, now) {
  const folk = active(s).filter((p) => !p.bot);
  return now >= s.deadline || (now >= s.showMin && folk.length > 0 && folk.every((p) => s.ready[p.id]));
}
export const best = (s, stats, f, min = 1) => {
  const list = Object.entries(stats).filter(([id]) => P(s, id)).map(([id, x]) => [id, f(x) || 0]).filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1]);
  return list[0]?.[0] || null;
};
export { here };
