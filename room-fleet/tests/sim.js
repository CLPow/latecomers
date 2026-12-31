import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';

const human = (R, s, p, pub, pv, now) => {
  const r = Math.random();
  if (!pv.ships) return;
  if (pub.stage === 'place') {
    if (r < 0.02) R.act(s, p.id, { a: 'ready' }, now);
    else if (r < 0.05) R.act(s, p.id, { a: 'shuffle' }, now);
    else if (r < 0.1) R.act(s, p.id, { a: 'place', ships: pub.fleet.map(() => [Math.floor(Math.random() * 14) - 1, Math.floor(Math.random() * 14) - 1, r < 0.07]) }, now);
    else if (r < 0.11) R.act(s, p.id, { a: 'place', ships: [null, 'x'] }, now);
  }
  if (pub.stage === 'aim') {
    if (r < 0.04) { const l = R.targets(s, p.id); R.act(s, p.id, { a: 'fire', c: r < 0.03 ? l[Math.floor(Math.random() * l.length)] : Math.floor(Math.random() * pub.sea.length) }, now); }
    else if (r < 0.06) R.act(s, p.id, { a: 'aim', c: Math.floor(Math.random() * pub.sea.length) }, now);
    else if (r < 0.07) R.act(s, p.id, { a: 'fire', c: ['x', -1, 9999, null][Math.floor(Math.random() * 4)] }, now);
  }
};
const seen = new WeakMap();
const probe = (ok, s, pub, pv, p) => {
  if (pub.phase !== 'play') return;
  const flat = JSON.stringify({ ...pub, log: 0, settings: 0 });
  ok(!/"(fleets|aims|lock|mines)":|"h":\[/.test(flat), 'secrets leak');
  ok(pub.no <= pub.limit, 'too many rounds');
  for (const id of Object.keys(s.fleets)) {
    const cells = s.fleets[id].flatMap((q) => R.cellsOf(s.size, q));
    ok(new Set(cells).size === cells.length && s.fleets[id].every((q) => R.fits(s.size, q)), 'own ships overlap');
    s.fleets[id].forEach((q) => R.cellsOf(s.size, q).forEach((c, i) => ok(s.sea[c] == null || !P(s, id) || q.h[i] === 1, 'a shelled part still floats')));
  }
  if (pub.stage === 'aim' && s.aims[p.id] != null && !pv.ghost) ok(s.sea[s.aims[p.id]] == null, 'aimed at a shelled square');
  if (pub.stage === 'salvo' && seen.get(s) !== pub.no) {
    seen.set(s, pub.no);
    const want = {};
    const add = (id, n) => { want[id] = (want[id] || 0) + n; };
    pub.salvo.shots.forEach((x) => { if (x.mine) x.mine.forEach((g) => add(g, x.ids.length * 2)); else { ok(pub.sea[x.c] === x.q, 'square and shot differ'); if (x.q) x.ids.forEach((id) => add(id, x.q)); } });
    pub.salvo.sunk.forEach((x) => x.by.forEach((id) => add(id, 2)));
    ok(JSON.stringify(Object.entries(want).sort()) === JSON.stringify(Object.entries(pub.salvo.gain).sort()), 'points do not add up');
  }
};
const P = R.P;
const run = runKit(R, { modes: { normal: {}, timed: { timer: 20 }, nomines: { mines: false } }, sizes: (process.argv[3] || '2,3,5,12,24,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe });

for (const n of [2, 3, 5, 12, 13, 24, 40]) {
  let rounds = 0; let first = 0; let best = 0; let alive = 0; let half = 0; const G = 30;
  for (let g = 0; g < G; g++) {
    const s = R.newGame('h');
    for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'b' + i, name: 'x', emoji: 'x', color: '#000000', bot: true });
    let now = 1;
    R.startGame(s, now);
    let out = 0; let mid = 0;
    while (s.phase === 'play') { now += 300; R.tick(s, now); const f = R.floating(s).length; if (!out && f < n) out = s.no; if (!mid && f <= n / 2) mid = s.no; }
    rounds += s.result.rounds; first += out || s.result.rounds + 1; half += mid || s.result.rounds + 1; best += Math.max(...s.players.map((p) => p.score)); alive += Object.keys(s.result.float).length;
  }
  console.log(`n${n}`.padEnd(5), 'rounds', (rounds / G).toFixed(1), 'first out in round', (first / G).toFixed(1), 'half out', (half / G).toFixed(1), 'top score', (best / G).toFixed(1), 'still afloat', (alive / G).toFixed(1));
}
const s = R.newGame('h');
R.addPlayer(s, { id: 'h', name: 'x', emoji: 'x', color: '#000000' });
for (let i = 0; i < 2; i++) R.addPlayer(s, { id: 'bot' + i, name: 'x', emoji: 'x', color: '#000000', bot: true });
R.startGame(s, 1);
R.addPlayer(s, { id: 'new', name: 'N', emoji: 'x', color: '#000000' });
run.ok(s.players.length === 3 && s.fleets.new, 'newcomer takes a bot seat');
run.ok(R.act(s, 'new', { a: 'fire', c: 0 }, 2) !== null, 'no firing while placing');
run.done();
