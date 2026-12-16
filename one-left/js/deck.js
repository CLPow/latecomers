export const LIGHT = ['r', 'y', 'g', 'b'];
export const DARK = ['p', 't', 'o', 'v'];
export const HEX = { r: '#e8453c', y: '#f5c02b', g: '#2fa84f', b: '#2f78d6', p: '#e7469a', t: '#16b3a6', o: '#f08a24', v: '#7b4fd6', w: '#2b2a4c' };

export const SYM = {
  skip: { t: 'act', pts: 20, ic: '⊘' },
  rev: { t: 'act', pts: 20, ic: '⇄' },
  d1: { t: 'act', pts: 10, d: 1, ic: '+1' },
  d2: { t: 'act', pts: 20, d: 2, ic: '+2' },
  d4: { t: 'act', pts: 20, d: 4, ic: '+4' },
  d5: { t: 'act', pts: 20, d: 5, ic: '+5' },
  skipall: { t: 'act', pts: 30, ic: '⊘⊘' },
  flip: { t: 'act', pts: 20, ic: '⟲' },
  discall: { t: 'act', pts: 30, ic: '⇊' },
  trade: { t: 'act', pts: 30, ic: '⇋', target: true },
  hit1: { t: 'act', pts: 20, d: 1, hit: true, ic: '✸1' },
  hit2: { t: 'act', pts: 20, d: 2, hit: true, ic: '✸2' },
  point: { t: 'act', pts: 20, ic: '☝' },
  dare: { t: 'act', pts: 20, ic: '★' },
  show: { t: 'act', pts: 20, ic: '⚡' },
  fd2: { t: 'act', pts: 20, d: 2, flex: true, ic: '+2' },
  frev: { t: 'act', pts: 20, flex: true, ic: '⇄' },
  fskip: { t: 'act', pts: 20, flex: true, ic: '⊘' },
  wild: { t: 'wild', pts: 50, ic: '◆' },
  wd4: { t: 'wild', pts: 50, d: 4, chal: true, ic: '+4' },
  wd2: { t: 'wild', pts: 50, d: 2, chal: true, ic: '+2' },
  wdc: { t: 'wild', pts: 60, chal: true, until: true, ic: '+?' },
  wswap: { t: 'wild', pts: 40, target: true, ic: '⇋' },
  wrd4: { t: 'wild', pts: 50, d: 4, ic: '⇄+4' },
  wd6: { t: 'wild', pts: 50, d: 6, ic: '+6' },
  wd10: { t: 'wild', pts: 50, d: 10, ic: '+10' },
  wroul: { t: 'wild', pts: 50, ic: '🎯', nocolor: true },
  wdiscall: { t: 'wild', pts: 50, ic: '⇊' },
  wrd8: { t: 'wild', pts: 50, d: 8, ic: '⇄+8' },
  wfinal: { t: 'wild', pts: 50, ic: '☠' },
  wsudden: { t: 'wild', pts: 50, ic: '⚠' },
  wallhit: { t: 'wild', pts: 50, ic: '✸✸' },
  whitfire: { t: 'wild', pts: 50, ic: '✸!' },
  watk: { t: 'wild', pts: 50, d: 2, hit: true, target: true, ic: '🎯✸' },
  wrev: { t: 'wild', pts: 50, ic: '⇄' },
  wskip: { t: 'wild', pts: 50, ic: '⊘' },
  wskip2: { t: 'wild', pts: 50, ic: '⊘2' },
  wd2a: { t: 'wild', pts: 50, d: 2, ic: '+2' },
  wd4a: { t: 'wild', pts: 50, d: 4, ic: '+4' },
  wtd2: { t: 'wild', pts: 50, target: true, ic: '🎯+2' },
  wfswap: { t: 'wild', pts: 50, target: true, ic: '⇋' },
  fwalld: { t: 'wild', pts: 50, flex: true, ic: '◆' },
  fwtd2: { t: 'wild', pts: 50, flex: true, ic: '◆' },
  fwd4: { t: 'wild', pts: 50, d: 4, chal: true, flex: true, ic: '+4' },
  wallflip: { t: 'wild', pts: 50, ic: '⟳' },
  wdos: { t: 'wild', pts: 20, ic: '2' },
  wnum: { t: 'num', pts: 40, ic: '#' },
  wplay2: { t: 'wild', pts: 50, ic: '×2' },
  wteam: { t: 'wild', pts: 50, ic: '🤝' },
  wtd4: { t: 'wild', pts: 50, ic: '+2+2' },
  wpile: { t: 'wild', pts: 50, ic: '▤' },
  wlink: { t: 'wild', pts: 50, ic: '🔗', target: true },
  down1: { t: 'wild', pts: 20, ic: '☔1' },
  down2: { t: 'wild', pts: 20, ic: '☔2' },
  item: { t: 'wild', pts: 50, ic: '❓', nocolor: true },
  wrule: { t: 'wild', pts: 50, ic: '✎' },
  wlchal: { t: 'wild', pts: 50, ic: '🕵' },
  wdare: { t: 'wild', pts: 50, ic: '★' },
  ohana: { t: 'wild', pts: 50, ic: '♥' },
  way: { t: 'wild', pts: 50, ic: '🛡', target: true },
};

const NUM_RE = /^\d+$/;
export function parse(key) {
  const [c, s, x = ''] = String(key).split(':');
  const num = NUM_RE.test(s);
  const meta = num ? { t: 'num', pts: Number(s) } : SYM[s] || { t: 'act', pts: 20 };
  return { c, s, x, num, n: num ? Number(s) : null, ...meta, wild: c === 'w' };
}

export const ITEMS = ['mushroom', 'banana', 'shell', 'lightning', 'bomb'];
export const itemOf = (id) => ITEMS[(id * 7 + 3) % ITEMS.length];

const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const each = (cols, f) => cols.flatMap((c) => f(c));
const nums = (c, list) => list.flatMap(([n, k]) => rep(k, () => `${c}:${n}`));

function classic({ swap = false, events = false } = {}) {
  const out = each(LIGHT, (c) => [
    ...nums(c, [[0, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2]]),
    ...rep(2, () => `${c}:d2`), ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:skip`),
  ]);
  out.push(...rep(4, () => 'w:wild'), ...rep(4, () => 'w:wd4'));
  if (swap) out.push('w:wswap');
  if (events) out.push('w:ohana', 'w:way', 'w:way');
  return out;
}

function flipPairs(rng) {
  const light = each(LIGHT, (c) => [
    ...nums(c, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, 2])),
    ...rep(2, () => `${c}:d1`), ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:skip`), ...rep(2, () => `${c}:flip`),
  ]).concat(rep(4, () => 'w:wild'), rep(4, () => 'w:wd2'));
  const dark = each(DARK, (c) => [
    ...nums(c, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, 2])),
    ...rep(2, () => `${c}:d5`), ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:skipall`), ...rep(2, () => `${c}:flip`),
  ]).concat(rep(4, () => 'w:wild'), rep(4, () => 'w:wdc'));
  shuffle(dark, rng);
  return light.map((k, i) => `${k}|${dark[i]}`);
}

function merciless({ exp = false } = {}) {
  const out = each(LIGHT, (c) => [
    ...nums(c, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, 2])),
    ...rep(3, () => `${c}:skip`), ...rep(3, () => `${c}:rev`), ...rep(3, () => `${c}:d2`), ...rep(3, () => `${c}:discall`),
    ...rep(2, () => `${c}:d4`), ...rep(2, () => `${c}:skipall`),
    ...(exp ? rep(2, () => `${c}:10`) : []),
  ]);
  out.push(...rep(8, () => 'w:wrd4'), ...rep(4, () => 'w:wd6'), ...rep(4, () => 'w:wd10'), ...rep(8, () => 'w:wroul'));
  if (exp) out.push(...rep(4, () => 'w:wdiscall'), ...rep(6, () => 'w:wrd8'), ...rep(4, () => 'w:wfinal'), ...rep(2, () => 'w:wsudden'));
  return out;
}

function launcher({ gen = 'g3' } = {}) {
  const n19 = (c) => nums(c, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, 2]));
  if (gen === 'g1') {
    return each(LIGHT, (c) => [...n19(c), ...rep(2, () => `${c}:hit2`), ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:skip`), `${c}:discall`, `${c}:trade`])
      .concat(rep(4, () => 'w:wild'), rep(2, () => 'w:wallhit'), rep(2, () => 'w:whitfire'));
  }
  if (gen === 'g2') {
    return each(LIGHT, (c) => [...n19(c), ...rep(2, () => `${c}:hit2`), ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:skip`), ...rep(2, () => `${c}:discall`)])
      .concat(rep(4, () => 'w:wild'), rep(4, () => 'w:watk'));
  }
  return each(LIGHT, (c) => [...n19(c), `${c}:rev`, ...rep(2, () => `${c}:skip`), ...rep(2, () => `${c}:discall`), `${c}:hit1`, ...rep(2, () => `${c}:hit2`)])
    .concat(rep(4, () => 'w:wild'), rep(4, () => 'w:watk'));
}

function allwild() {
  return [...rep(26, () => 'w:wild'), ...rep(12, () => 'w:wrev'), ...rep(12, () => 'w:wskip'), ...rep(8, () => 'w:wskip2'), ...rep(12, () => 'w:wd2a'), ...rep(12, () => 'w:wd4a'), ...rep(12, () => 'w:wtd2'), ...rep(18, () => 'w:wfswap')];
}

function flex() {
  const out = [];
  LIGHT.forEach((c, ci) => {
    for (let n = 1; n <= 8; n++) out.push(`${c}:${n}`, n % 2 === 0 ? `${c}:${n}:f` : `${c}:${n}`);
    const others = LIGHT.filter((x) => x !== c);
    ['fd2', 'frev', 'fskip'].forEach((s, si) => { out.push(`${c}:${s}:${others[(ci + si) % 3]}`, `${c}:${s}:${others[(ci + si + 1) % 3]}`); });
  });
  out.push(...rep(4, () => 'w:fwalld'), ...rep(4, () => 'w:fwtd2'), ...rep(4, () => 'w:fwd4'), ...rep(4, () => 'w:wallflip'));
  return out;
}

function dos({ mode = 'two' } = {}) {
  const base = (c) => nums(c, [[1, 3], [3, 3], [4, 3], [5, 3], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2]]);
  if (mode === 'row') return each(LIGHT, (c) => [...base(c), `${c}:wnum`, `${c}:wnum`]).concat(rep(12, () => 'w:wdos'));
  return each(LIGHT, (c) => [...base(c), `${c}:d2`, `${c}:rev`, `${c}:skip`]).concat(rep(8, () => 'w:wdos'), rep(4, () => 'w:wplay2'));
}

function spin({ wheel = '2024' } = {}) {
  const seen = new Set();
  return classic().map((k) => {
    const p = parse(k);
    if (p.num && p.n >= 1 && p.n <= 5 && !seen.has(k)) { seen.add(k); return k + ':s'; }
    if (k === 'w:wild' && wheel === '2024') return k + ':s';
    return k;
  });
}

function dare() {
  return each(LIGHT, (c) => [
    ...nums(c, [[0, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2]]),
    ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:skip`), ...rep(2, () => `${c}:dare`),
  ]).concat(rep(8, () => 'w:wdare'));
}

function teams() {
  const seen = new Set();
  return classic().filter((k) => k !== 'w:wd4').map((k) => {
    const p = parse(k);
    if (p.num && [2, 5, 8].includes(p.n) && !seen.has(k)) { seen.add(k); return k + ':p'; }
    return k;
  }).concat(rep(4, () => 'w:wteam'), rep(4, () => 'w:wtd4'));
}

function party() {
  return each(LIGHT, (c) => [
    ...nums(c, [[0, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3]]),
    ...rep(2, () => `${c}:skip`), ...rep(2, () => `${c}:rev`), ...rep(2, () => `${c}:d2`), ...rep(2, () => `${c}:point`),
  ]).concat(rep(6, () => 'w:wild'), rep(6, () => 'w:wd4'), rep(4, () => 'w:wpile'), rep(4, () => 'w:wlink'));
}

const splash = () => classic().concat(rep(2, () => 'w:down1'), rep(2, () => 'w:down2'));
const kart = () => classic().filter((k) => k !== 'w:wild').concat(rep(8, () => 'w:item'));

function rulemaker() {
  const seen = new Set();
  return classic().map((k) => {
    const p = parse(k);
    if (p.num && p.n >= 1 && !seen.has(k)) { seen.add(k); return k + ':h'; }
    return k;
  }).concat(rep(4, () => 'w:wrule'));
}

function liars() {
  const seen = new Set();
  return classic().map((k) => {
    const p = parse(k);
    if (p.num && p.n === 0) return k;
    if (p.num && !seen.has(k)) { seen.add(k); return k; }
    return k + ':l';
  }).concat(rep(4, () => 'w:wlchal'));
}

function mini() {
  return each(LIGHT, (c) => [...nums(c, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, 1])), `${c}:d1`, `${c}:rev`, `${c}:skip`])
    .concat(rep(2, () => 'w:wild'), rep(2, () => 'w:wd2'));
}

const showdown = () => classic().concat(LIGHT.map((c) => `${c}:show`));

export const EDITIONS = [
  { id: 'classic', wave: 1, icon: '🎴', deck: (o) => classic(o), hand: 7, target: 500, opts: ['swap', 'events'] },
  { id: 'flip', wave: 1, icon: '🌗', deck: (o, rng) => flipPairs(rng), hand: 7, target: 500, flip: true },
  { id: 'merciless', wave: 1, icon: '💀', deck: (o) => merciless(o), hand: 7, target: 1000, opts: ['exp'] },
  { id: 'launcher', wave: 1, icon: '🚀', deck: (o) => launcher(o), hand: 7, target: 500, opts: ['gen', 'temper'], launcher: true },
  { id: 'allwild', wave: 1, icon: '🌈', deck: () => allwild(), hand: 7, target: 500, allWild: true },
  { id: 'flex', wave: 2, icon: '🔀', deck: () => flex(), hand: 7, target: 500, flex: true },
  { id: 'dos', wave: 2, icon: '✌️', deck: (o) => dos(o), hand: 7, target: 500, opts: ['mode'], dos: true },
  { id: 'spin', wave: 2, icon: '🎡', deck: (o) => spin(o),hand: 7, target: 500, opts: ['wheel'] },
  { id: 'dare', wave: 2, icon: '🎭', deck: () => dare(), hand: 7, target: 500, opts: ['list'] },
  { id: 'teams', wave: 2, icon: '🤝', deck: () => teams(), hand: 7, target: 500, teams: true },
  { id: 'party', wave: 2, icon: '🎉', deck: () => party(), hand: 7, target: 500 },
  { id: 'splash', wave: 3, icon: '☔', deck: () => splash(), hand: 7, target: 500 },
  { id: 'kart', wave: 3, icon: '🏎️', deck: () => kart(), hand: 7, target: 500 },
  { id: 'rulemaker', wave: 3, icon: '✍️', deck: () => rulemaker(), hand: 7, target: 500 },
  { id: 'liars', wave: 3, icon: '🤥', deck: () => liars(), hand: 7, target: 500, liars: true },
  { id: 'mini', wave: 3, icon: '🃏', deck: () => mini(), hand: 5, target: 250, size: 56 },
  { id: 'showdown', wave: 3, icon: '⚡', deck: () => showdown(), hand: 7, target: 500 },
];
export const ED = Object.fromEntries(EDITIONS.map((e) => [e.id, e]));

export const OPT_DEFAULTS = { swap: false, events: false, exp: false, gen: 'g3', temper: 'classic', mode: 'two', wheel: '2024', list: 'family' };
export const OPT_CHOICES = { gen: ['g3', 'g2', 'g1'], temper: ['tame', 'classic', 'savage'], mode: ['two', 'row'], wheel: ['2024', '2005'], list: ['family', 'showoff', 'daredevil'] };

const BASE = { stack: 'off', deflect: false, sevenO: false, jumpIn: 'off', draw: 'one', force: false, drawPlay: false, challenge: true, wd4Any: false, noFinishAction: false, penalty: 2, mercy: false, untilEnd: false, lastStanding: false, robo: false };
const OFFICIAL = {
  merciless: { stack: 'up', sevenO: true, draw: 'match', force: true, mercy: true },
  launcher: { stack: 'any' },
  party: { jumpIn: 'num' },
  liars: { sevenO: true },
  allwild: { challenge: false },
};
const HOUSE = {
  merciless: { stack: 'up', sevenO: true, draw: 'match', force: true, mercy: true, jumpIn: 'all' },
  launcher: { stack: 'any', jumpIn: 'all' },
  dos: { stack: 'off', jumpIn: 'off', sevenO: false },
  party: { jumpIn: 'num', stack: 'up', sevenO: true },
  allwild: { challenge: false, stack: 'up', jumpIn: 'off', sevenO: false },
  liars: { sevenO: true, stack: 'up' },
};
export function presetRules(ed, preset) {
  if (preset === 'house') return { ...BASE, stack: 'up', sevenO: true, jumpIn: 'all', ...(HOUSE[ed] || {}) };
  return { ...BASE, ...(OFFICIAL[ed] || {}) };
}
export const RULE_KEYS = Object.keys(BASE);
export const RULE_CHOICES = { stack: ['off', 'same', 'up', 'any'], jumpIn: ['off', 'num', 'all'], draw: ['one', 'match'], penalty: [2, 4] };

export function shuffle(a, rng = Math.random) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function deckSize(ed, opt) {
  const e = ED[ed];
  return e.flip ? 112 : e.deck(opt || OPT_DEFAULTS, Math.random).length;
}
export const decksFor = (ed, n, opt) => Math.max(1, Math.ceil((n * ED[ed].hand) / (deckSize(ed, opt) * 0.65)));
