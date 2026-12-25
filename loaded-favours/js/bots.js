import { ACTS, live, holds, chance, FORCED, canAct } from './roles.js';

const R = Math.random;
export const nerve = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; return 0.15 + (h / 997) * 0.7; };
const rivals = (t, me) => t.seats.filter((id) => id !== me && live(t.cards[id]).length);
const threat = (t, id) => live(t.cards[id]).length * 3 + Math.min(t.coins[id], 10) * 0.45 + R() * 1.6;
const said = (t, id, role) => (t.said?.[id] || []).filter((r) => r === role).length;

export function pickAct(t, me) {
  const mine = t.cards[me];
  const coins = t.coins[me];
  const foes = rivals(t, me).sort((a, b) => threat(t, b) - threat(t, a));
  const top = foes[0];
  const rich = foes.slice().sort((a, b) => t.coins[b] - t.coins[a])[0];
  if (coins >= FORCED || (coins >= 7 && R() < 0.93)) return { k: 'favour', to: top };
  const n = nerve(me);
  const bluff = (role, w) => (holds(mine, role) ? w : R() < 0.35 + n * 0.5 ? w * n * 0.42 * (chance(t, me, top, role) > 0 ? 1 : 0.3) * (said(t, me, role) ? 1.4 : 1) : 0);
  const list = [
    ['cashier', bluff('cashier', 7)],
    ['fixer', coins >= 3 ? bluff('fixer', 8) : 0, top],
    ['singer', t.coins[rich] >= 2 ? bluff('singer', 6) : 0, rich],
    ['doorman', bluff('doorman', 4)],
    ['dealer', bluff('dealer', live(mine).length > 1 ? 2.5 : 3.2)],
    ['tips', 2.2],
    ['wages', 0.7],
  ].filter(([k, w, to]) => w > 0 && !canAct(t, me, k, to));
  let x = R() * list.reduce((a, b) => a + b[1], 0);
  for (const [k, w, to] of list) { x -= w; if (x <= 0) return { k, to }; }
  return { k: 'wages' };
}
export function doubt(t, me, pid, role, hurt) {
  const p = chance(t, me, pid, role);
  if (p <= 0.001) return R() < 0.96;
  const lives = live(t.cards[me]).length;
  const trust = p * 0.75 + Math.min(0.3, said(t, pid, role) * 0.07) + 0.12;
  const go = (hurt ? 0.52 : 0.3) + nerve(me) * 0.22 - (lives === 1 ? 0.12 : 0) + (t.marker?.[me] ? 0.06 : 0);
  return R() < Math.max(0, go - trust) * (hurt ? 2.1 : 1.6);
}
export function answer(t, me) {
  const a = t.act;
  const A = ACTS[a.k];
  const hit = a.to === me;
  if (t.stage === 'block') return doubt(t, me, t.block.pid, t.block.role, a.pid === me) ? 'call' : 'pass';
  if ((t.iou?.[me] || []).includes(a.pid) && (hit || (a.k === 'cashier' && R() < 0.2))) return 'iou';
  const mayStop = A.stop && (hit || !A.aim);
  if (mayStop && holds(t.cards[me], A.stop) && R() < (hit ? 0.97 : 0.75)) return 'block';
  if (A.role && !t.noCall && doubt(t, me, a.pid, A.role, hit)) return 'call';
  if (mayStop && R() < nerve(me) * (a.k === 'fixer' ? 0.85 : hit ? 0.35 : 0.1) && chance(t, me, a.pid, A.stop) > 0.05) return 'block';
  return 'pass';
}
const VALUE = { cashier: 3, fixer: 3.4, doorman: 2.8, singer: 2.4, dealer: 2 };
export const worst = (t, me) => { const c = t.cards[me]; return c.map((x, i) => i).filter((i) => !c[i].up).sort((a, b) => VALUE[c[a].r] - VALUE[c[b].r] + (c.filter((x) => !x.up && x.r === c[b].r).length - c.filter((x) => !x.up && x.r === c[a].r).length) * 2)[0]; };
export function keep(roles, n) {
  const idx = roles.map((r, i) => i).sort((a, b) => VALUE[roles[b]] - VALUE[roles[a]]);
  const out = [];
  for (const i of idx) if (out.length < n && !out.some((j) => roles[j] === roles[i])) out.push(i);
  for (const i of idx) if (out.length < n && !out.includes(i)) out.push(i);
  return out;
}
export const owesNow = (t, me) => live(t.cards[me]).length === 1 || R() < 0.55;
export function crowdAnswer(t, me) {
  const mine = Object.entries(t.picks).filter(([id, a]) => a.to === me && id !== me);
  for (const role of ['doorman', 'dealer']) if (mine.some(([, a]) => ACTS[a.k].stop === role) && (holds(t.cards[me], role) || R() < nerve(me) * 0.55)) return { a: 'block', role };
  const liars = Object.entries(t.picks).filter(([id, a]) => id !== me && ACTS[a.k].role && live(t.cards[id]).length);
  for (const [id, a] of liars.sort(() => R() - 0.5).slice(0, 5)) if (doubt(t, me, id, ACTS[a.k].role, a.to === me)) return { a: 'call', of: id };
  return { a: 'pass' };
}
