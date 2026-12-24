import * as R from '../js/rules.js';
import { legal, think, TIER } from '../js/combos.js';
const N = Number(process.argv[2]) || 300;
const greedy = (L, h, last) => { const l = legal(L, h, last).sort((a, b) => TIER(a) - TIER(b) || (last ? 0 : b.n - a.n) || a.v - b.v); return l[0]?.cards || null; };
const run = (A, B) => { let win = 0, dbl = 0, last4 = 0, turns = 0;
  for (let g = 0; g < N; g++) {
    const s = R.newGame('h'); for (let i = 0; i < 4; i++) R.addPlayer(s, { id: 'p' + i, name: 'P', emoji: 'x', color: '#000000' });
    s.hostId = 'p0'; R.sanitizeSettings(s.settings, { mode: 'quick', autopass: false }); let now = 1; R.startGame(s, now); R.act(s, 'p0', { a: 'begin' }, now); const t = s.tables[0];
    while (t.stage === 'play') { turns++; now += 10; const id = t.turn; const i = t.seats.indexOf(id); const mt = t.seats[(i + 2) % 4]; const f = t.seats.filter((x) => x !== id && x !== mt).map((x) => t.hands[x].length).filter(Boolean); const ctx = { mate: t.hands[mt].length, mateOut: !t.hands[mt].length, foes: f.length ? f : [27], byMate: t.last?.pid === mt }; const c = (i % 2 ? B : A)(t.L, t.hands[id], t.last, ctx); if (c) { if (R.act(s, id, { a: 'play', cards: c }, now)) throw new Error('refused'); } else if (R.act(s, id, { a: 'pass' }, now)) throw new Error('pass'); }
    if (t.res.w === 0) win++; if (t.res.up === 3) dbl++; if (t.res.up === 1) last4++; }
  return `${(win / N * 100).toFixed(0)}% wins, 1-2 finishes ${(dbl / N * 100).toFixed(0)}%, 1-4 ${(last4 / N * 100).toFixed(0)}%, ${Math.round(turns / N)} turns`; };
const solo = (L, h, last, c) => think(L, h, last, { ...c, byMate: false, mate: 27 });
console.log('bot vs greedy ', run(think, greedy)); console.log('bot vs no-team', run(think, solo)); console.log('bot vs bot    ', run(think, think));
