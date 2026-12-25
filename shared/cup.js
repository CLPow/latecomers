import { P, seated, shuffle, setStage } from './kit-state.js';
import { split, houseBot } from './tables.js';

export const FORMATS = ['boards', 'cup', 'all'];
const BREAK = 11000;
export const formatOf = (s, n = seated(s).length) => (n > 4 ? s.settings.seating : 'boards');

export function cupStart(s) { s.cup = { round: 1, hist: [], next: null, bets: {}, champ: null, at: 0 }; }
export function cupClose(s, now, results, size = 4) {
  const c = s.cup;
  c.hist.push(results.map((r) => ({ ids: r.ids.slice(), win: r.win.slice() })));
  const on = results.flatMap((r) => r.win).filter((id) => P(s, id));
  if (results.length < 2 || on.length < 2) { c.champ = on; return false; }
  const teams = results.map((r) => r.win.filter((id) => P(s, id))).filter((w) => w.length);
  const per = Math.max(...teams.map((w) => w.length));
  c.next = split(shuffle(teams), size / per).map((g) => g.flat());
  c.round++;
  c.at = now + BREAK;
  setStage(s, 'bracket', now);
  return true;
}
export function cupOpen(s) {
  const g = s.cup.next.map((x) => x.filter((id) => P(s, id))).filter((x) => x.length);
  s.cup.next = null;
  return g;
}
export function cupLeave(s, id) {
  const g = s.cup?.next?.find((x) => x.includes(id));
  const p = P(s, id);
  if (!g || !p) return;
  g[g.indexOf(id)] = houseBot(s, p).id;
}
export const cupAlive = (s) => new Set(s.cup?.next?.flat() || []);
export function cupBack(s, pid, id) {
  const on = cupAlive(s);
  if (s.stage !== 'bracket' || on.has(pid) || !on.has(id)) return 'not-now';
  s.cup.bets[pid] = id;
  return null;
}
export const cupFans = (s) => Object.entries(s.cup?.bets || {}).filter(([k, v]) => s.cup.champ?.includes(v) && P(s, k)).map(([k]) => k);
export const cupHurry = (s, now) => { s.cup.at = Math.min(s.cup.at, now + 1200); };
export const cupView = (s, now) => (s.cup ? { round: s.cup.round, hist: s.cup.hist, next: s.cup.next, bets: s.cup.bets, champ: s.cup.champ, left: s.stage === 'bracket' ? Math.max(0, s.cup.at - now) : 0 } : undefined);
