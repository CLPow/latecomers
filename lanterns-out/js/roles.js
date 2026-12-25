export const TOWN = ['netmender', 'cook', 'ferryman', 'harbourmaster', 'postmaster', 'clerk', 'bellringer', 'lampkeeper', 'twin'];
export const LOST = ['debtor', 'fogbound'];
export const TIDE = ['tide', 'forger', 'siren', 'wrecker'];
export const ROLES = [...TOWN, ...LOST, ...TIDE];
export const isBad = (r) => TIDE.includes(r);
export const seemsBad = (r) => (isBad(r) && r !== 'wrecker') || r === 'debtor';
export const NEEDS = { netmender: 2, ferryman: 1, bellringer: 1, lampkeeper: 1, tide: 1, forger: 1, siren: 1 };
export const TELLS = ['netmender', 'cook', 'ferryman', 'harbourmaster', 'postmaster', 'lampkeeper', 'clerk'];
const FAKES = ['netmender', 'cook', 'ferryman', 'harbourmaster'];
const SETS = {
  first: ['netmender', 'cook', 'ferryman', 'harbourmaster', 'bellringer', 'lampkeeper', 'debtor', 'tide', 'forger', 'siren'],
  harbour: ROLES.filter((r) => r !== 'wrecker'),
  full: ROLES,
};
export const PRESETS = ['auto', 'first', 'harbour', 'full'];
export const presetFor = (n, p) => (p !== 'auto' ? p : n <= 7 ? 'first' : n <= 12 ? 'harbour' : 'full');
export const setOf = (n, p) => SETS[presetFor(n, p)];
export const helpersFor = (n) => (n < 10 ? 1 : n < 13 ? 2 : n < 20 ? 3 : Math.round(n * 0.19));
export const turnsFor = (n) => (n < 7 ? 0 : n < 15 ? 1 : 2);
export const drownFor = (alive) => (alive <= 13 ? 1 : Math.ceil(alive / 8));
export const ferryFor = (alive) => (alive > 16 ? 2 : 1);
const lostFor = (n, p) => (p === 'full' ? 2 : p === 'first' ? (n >= 6 ? 1 : 0) : n >= 9 ? 2 : 1);

const shuffled = (a, rnd) => { const l = a.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
export function cast(n, preset, rnd = Math.random) {
  const p = presetFor(n, preset);
  const set = SETS[p];
  const pool = set.filter(isBad).filter((r) => r !== 'tide');
  const bad = ['tide'];
  const help = shuffled(pool, rnd);
  for (let i = 0; bad.length < helpersFor(n) + 1; i++) bad.push(help[i % help.length]);
  const lost = shuffled(LOST.filter((r) => set.includes(r)), rnd).slice(0, lostFor(n, p));
  const want = n - bad.length - lost.length;
  const core = shuffled(['netmender', 'cook', 'ferryman'], rnd);
  const rest = shuffled(TOWN.filter((r) => set.includes(r) && !core.includes(r) && r !== 'twin' && (r !== 'postmaster' || n <= 14)), rnd);
  const town = [];
  if (set.includes('twin') && want >= 7 && rnd() < 0.6) town.push('twin', 'twin');
  const more = [...core.slice(0, 2), ...rest, core[2]];
  const extra = ['netmender', 'cook', 'ferryman', 'bellringer', 'lampkeeper', 'netmender'];
  for (let i = 0; town.length < want; i++) town.push(i < more.length ? more[i] : extra[(i - more.length) % extra.length]);
  return [...town, ...lost, ...bad];
}
export const fakeFor = (roles, rnd = Math.random) => { const l = FAKES.filter((r) => !roles.includes(r)); const from = l.length ? l : FAKES; return from[Math.floor(rnd() * from.length)]; };
