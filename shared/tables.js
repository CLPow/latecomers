import { P, seated } from './kit-state.js';

export function split(ids, size = 4) {
  const n = ids.length;
  if (n <= size) return [ids.slice()];
  const k = Math.ceil(n / size);
  const out = Array.from({ length: k }, () => []);
  ids.forEach((id, i) => out[i % k].push(id));
  return out;
}
export const tableOf = (s, pid) => s.tables?.find((t) => t.seats.includes(pid)) || null;
export const waitingRoom = (s) => seated(s).filter((p) => !p.bot && p.on && !tableOf(s, p.id));
export function say(t, k, data = {}) {
  t.n = (t.n || 0) + 1;
  (t.log ||= []).push({ ...data, n: t.n, k });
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
export function become(root, players, bot, id) {
  const mine = players.find((p) => p.id === id);
  const v = JSON.parse(JSON.stringify(root).replaceAll(`"${bot}"`, `"${id}"`));
  for (const k of Object.keys(root)) delete root[k];
  Object.assign(root, v);
  const at = root.players.findIndex((p) => p.id === id);
  const { name, emoji, avatar, color, where } = mine;
  Object.assign(root.players[at], { name, emoji, avatar, color, where, bot: false, on: true, offAt: 0, spectator: false, house: undefined, fill: undefined });
  root.players = root.players.filter((p, i) => p.id !== id || i === at);
  return root.players.find((p) => p.id === id);
}
export function takeBot(s, id, alive) {
  if (!s.tables?.length || tableOf(s, id)) return null;
  const bots = s.tables.filter((t) => t.stage !== 'done').flatMap((t) => (alive ? alive(t) : t.seats)).filter((x) => P(s, x)?.bot);
  if (!bots.length) return null;
  const people = (x) => s.tables.find((t) => t.seats.includes(x)).seats.filter((y) => !P(s, y)?.bot).length;
  return become(s, s.players, bots.sort((a, b) => people(b) - people(a))[0], id);
}
export function resumeTables(s, now) { for (const t of s.tables || []) { t.at = now; if (t.deadline) t.deadline = now + Math.max(8000, t.dur || 0); } }
export const tableClock = (t, now) => ({ since: t.at, left: t.deadline ? Math.max(0, t.deadline - now) : 0, dur: t.dur });
export const gone = (s, id) => { const p = P(s, id); return !p || (!p.bot && !p.on); };
export const away = (s, id, at, now, ms) => gone(s, id) && now - Math.max(at, P(s, id)?.offAt || 0) > ms;
export function waitKey(pub) {
  const list = pub.tables || (pub.all ? [pub.all] : []);
  const slow = (pub.wait || []).filter((id) => id !== pub.hostId && !pub.players.find((p) => p.id === id)?.bot);
  const T = list.filter((x) => (x.seats || x.crews.flat()).some((id) => slow.includes(id))).sort((a, b) => a.since - b.since)[0];
  return T ? `${T.id}:${T.tid}` : '';
}
