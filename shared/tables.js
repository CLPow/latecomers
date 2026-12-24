import { P, seated } from './kit-state.js';

export function split(ids, { size = 4, min = 3 } = {}) {
  const n = ids.length;
  if (n <= size) return [ids.slice()];
  let k = Math.ceil(n / size);
  while (k > 1 && Math.floor(n / k) < min) k--;
  const out = Array.from({ length: k }, () => []);
  ids.forEach((id, i) => out[i % k].push(id));
  return out.flatMap((t) => (t.length > size ? [t.slice(0, size)] : [t]));
}
export const tableOf = (s, pid) => s.tables?.find((t) => t.seats.includes(pid)) || null;
export const waitingRoom = (s) => seated(s).filter((p) => !p.bot && p.on && !tableOf(s, p.id));
export function say(t, k, data = {}) {
  t.n = (t.n || 0) + 1;
  (t.log ||= []).push({ n: t.n, k, ...data });
  if (t.log.length > 16) t.log.splice(0, t.log.length - 16);
}
export function stage(t, name, now, ms = 0) {
  t.stage = name;
  t.at = now;
  t.tid = (t.tid || 0) + 1;
  t.dur = ms;
  t.deadline = ms ? now + ms : 0;
}
export function swapSeat(s, t, from, to, keys) {
  t.seats = t.seats.map((id) => (id === from ? to : id));
  for (const k of keys) {
    if (Array.isArray(t[k])) t[k] = t[k].map((id) => (id === from ? to : id));
    else if (t[k] && typeof t[k] === 'object') { if (from in t[k]) { t[k][to] = t[k][from]; delete t[k][from]; } } else if (t[k] === from) t[k] = to;
  }
}
export function houseBot(s, like) {
  const used = s.players.filter((p) => p.bot).map((p) => Number(/\d+$/.exec(p.name)?.[0]));
  let n = 1;
  while (used.includes(n)) n++;
  const b = { id: 'bot' + Math.random().toString(36).slice(2, 8), name: 'Bot ' + n, emoji: like.emoji, color: '#4a4f58', bot: true, on: true, offAt: 0, spectator: false, score: like.score, wins: 0 };
  s.players.push(b);
  return b;
}
export function resumeTables(s, now) { for (const t of s.tables || []) { t.at = now; if (t.deadline) t.deadline = now + Math.max(8000, t.dur || 0); } }
export const tableClock = (t, now) => ({ left: t.deadline ? Math.max(0, t.deadline - now) : 0, dur: t.dur });
export const gone = (s, id) => { const p = P(s, id); return !p || (!p.bot && !p.on); };
