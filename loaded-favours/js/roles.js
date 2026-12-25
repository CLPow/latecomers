export const ROLES = ['cashier', 'singer', 'dealer', 'fixer', 'doorman'];
export const ACTS = {
  wages: { gain: 1 },
  tips: { gain: 2, stop: 'cashier' },
  cashier: { role: 'cashier', gain: 3 },
  doorman: { role: 'doorman' },
  dealer: { role: 'dealer' },
  singer: { role: 'singer', aim: true, stop: 'dealer' },
  fixer: { role: 'fixer', aim: true, cost: 3, stop: 'doorman' },
  favour: { aim: true, cost: 7 },
};
export const ACT_IDS = Object.keys(ACTS);
export const FORCED = 10;
export const live = (cs) => cs.filter((c) => !c.up);
export const holds = (cs, role) => cs.some((c) => !c.up && c.r === role);
export function canAct(t, pid, k, to) {
  const a = Object.hasOwn(ACTS, k) && ACTS[k];
  if (!a) return 'bad';
  const coins = t.coins[pid];
  if (coins >= FORCED && k !== 'favour') return 'forced';
  if (a.cost && coins < a.cost) return 'coins';
  if (a.aim && (to === pid || !Object.hasOwn(t.cards, to) || !live(t.cards[to]).length)) return 'target';
  return null;
}
export function chance(t, me, pid, role) {
  const all = t.copies;
  const seen = Object.values(t.cards).flat().filter((c) => c.up && c.r === role).length + live(t.cards[me]).filter((c) => c.r === role).length;
  const left = Math.max(0, all - seen);
  const pool = t.copies * 5 - Object.values(t.cards).flat().filter((c) => c.up).length - live(t.cards[me]).length;
  let none = 1;
  const h = live(t.cards[pid]).length;
  for (let i = 0; i < h; i++) none *= Math.max(0, pool - left - i) / Math.max(1, pool - i);
  return 1 - none;
}
