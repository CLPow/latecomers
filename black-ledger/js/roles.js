export const GOOD = ['runner', 'bookkeeper', 'lookout'];
export const BAD = ['mole', 'cleaner', 'double'];
export const ROLES = ['runner', 'bookkeeper', 'lookout', 'mole', 'cleaner', 'double'];
export const isBad = (r) => BAD.includes(r);
const MOLES = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4 };
const CREW = { 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5], 11: [3, 4, 4, 5, 5], 12: [4, 4, 5, 5, 6] };
const PART = [0.2, 0.25, 0.25, 0.3, 0.3];
export const moleCount = (n, preset) => (MOLES[n] || Math.round(n * 0.34)) - (preset === 'short' && n >= 7 ? 1 : 0);
export const crewSize = (n, j) => (CREW[n] ? CREW[n][j] : Math.round(n * PART[j]));
export const needOf = (n, j) => (n <= 12 ? (n >= 7 && j === 3 ? 2 : 1) : Math.max(1, Math.round(crewSize(n, j) / (n > 30 ? 2.4 : 2.9)) + (j === 3 ? 1 : 0)));
export const TRIES = 5;
export const jobsIn = (preset) => (preset === 'short' ? 3 : 5);
export const jobOf = (preset, i) => (preset === 'short' ? [0, 0, 1][i] : i);
export const toWin = (preset) => (preset === 'short' ? 2 : 3);
export function cast(n, preset) {
  const m = moleCount(n, preset);
  const full = preset === 'full' && n >= 7;
  const bad = [...(preset === 'plain' ? [] : ['cleaner']), ...(full ? ['double'] : [])];
  const good = [...(preset === 'plain' ? [] : ['bookkeeper']), ...(full ? ['lookout'] : [])];
  while (bad.length < m) bad.push('mole');
  while (good.length < n - m) good.push('runner');
  return [...good, ...bad];
}
export function knows(t, me) {
  const r = t.role[me];
  const out = {};
  if (isBad(r) || r === 'bookkeeper') t.seats.forEach((id) => { if (id !== me && isBad(t.role[id])) out[id] = 'mole'; });
  if (r === 'lookout') t.seats.forEach((id) => { if (t.role[id] === 'bookkeeper' || t.role[id] === 'double') out[id] = 'maybe'; });
  return out;
}
