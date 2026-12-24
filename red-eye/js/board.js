export const N = 52;
export const TURN_IN = 50;
export const HOME = 56;
export const TRACK = (() => {
  const top = [[4, 5], [3, 5], [2, 5], [1, 5], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [1, 9], [2, 9], [3, 9], [4, 9]];
  const turn = ([r, c]) => [c, 14 - r];
  const out = [];
  let a = top;
  for (let i = 0; i < 4; i++) { out.push(...a); a = a.map(turn); }
  return out;
})();
export const base = (c) => (8 + 13 * c) % N;
export const idx = (c, p) => (base(c) + p) % N;
export const tint = (i) => (i + 2) % 4;
const spin = ([r, c], k) => { for (let i = 0; i < k; i++) [r, c] = [c, 14 - r]; return [r, c]; };
export const PAD = [[1.35, 11.65], [1.35, 13.05], [2.75, 11.65], [2.75, 13.05]];
export function xy(c, p, i = 0) {
  if (p < 0) return spin(PAD[i], c);
  if (p <= TURN_IN) return TRACK[idx(c, p)];
  if (p < HOME) return spin([p - TURN_IN, 7], c);
  return spin([6.35 + (i > 1 ? 0.55 : 0), 6.45 + (i % 2) * 1.1], c);
}
export const PRESETS = {
  redeye: { planes: 2, launch: [5, 6], jump: true, fly: true, bounce: true, safe: false, hitRoll: false, sixes: 'end', weather: true },
  classic: { planes: 4, launch: [6], jump: true, fly: true, bounce: true, safe: false, hitRoll: false, sixes: 'home', weather: false },
  ludo: { planes: 4, launch: [6], jump: false, fly: false, bounce: false, safe: true, hitRoll: true, sixes: 'end', weather: false },
};
export const WEATHER = ['tailwind', 'fog', 'clear', 'priority', 'calm'];
export function rulesOf(settings, weather) {
  const r = { ...PRESETS[settings.preset], leap: 4, hits: true };
  if (weather === 'tailwind') r.leap = 8;
  if (weather === 'fog') r.fly = false;
  if (weather === 'clear') r.launch = [4, 5, 6];
  if (weather === 'priority') r.hitRoll = true;
  if (weather === 'calm') r.hits = false;
  return r;
}
export const isSafe = (c, p) => { if (p > TURN_IN) return true; const i = idx(c, p); return [0, 1, 2, 3].some((k) => i === base(k) || i === idx(k, 8)); };

function hitsAt(R, colors, planes, me, p) {
  if (!R.hits || p > TURN_IN) return [];
  const i = idx(colors[me], p);
  if (R.safe && isSafe(colors[me], p)) return [];
  const out = [];
  planes.forEach((row, k) => {
    if (k === me) return;
    const at = row.map((q, j) => [q, j]).filter(([q]) => q >= 0 && q <= TURN_IN && idx(colors[k], q) === i);
    if (R.safe && at.length > 1) return;
    at.forEach(([, j]) => out.push([k, j]));
  });
  return out;
}
export function route(R, colors, planes, me, j, roll) {
  const from = planes[me][j];
  if (from >= HOME) return null;
  const legs = [];
  const gone = new Set();
  const land = (k, to, extra = []) => {
    const hits = [...extra, ...hitsAt(R, colors, planes, me, to)].filter(([a, b]) => !gone.has(a + ':' + b));
    hits.forEach(([a, b]) => gone.add(a + ':' + b));
    legs.push({ k, to, hits });
  };
  if (from < 0) {
    if (!R.launch.includes(roll)) return null;
    land('launch', 0);
    return legs;
  }
  let p = from + roll;
  if (p > HOME) { if (!R.bounce) return null; p = 2 * HOME - p; legs.push({ k: 'hop', to: HOME, hits: [] }); land('bounce', p); return legs; }
  land('hop', p);
  const own = (q) => q >= 2 && q <= TURN_IN && q % 4 === 2;
  const fly = () => {
    const opp = colors.indexOf((colors[me] + 2) % 4);
    const under = opp >= 0 && R.hits ? planes[opp].map((q, i) => [q, i]).filter(([q]) => q === 54).map(([, i]) => [opp, i]) : [];
    p = 30;
    land('fly', p, under);
  };
  const jump = () => { const to = Math.min(TURN_IN, p + R.leap); if (to !== p) { p = to; land('jump', p); return true; } return false; };
  if (R.fly && p === 18) { fly(); if (R.jump) jump(); } else if (R.jump && own(p)) { if (jump() && R.fly && p === 18) fly(); }
  return legs;
}
export const travel = (legs) => legs.reduce((n, l) => n + ({ launch: 700, fly: 2100, jump: 430, bounce: 500 }[l.k] || 0) + (l.hits.length ? 650 : 0), 0);
