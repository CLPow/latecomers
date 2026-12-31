import * as R from '../js/rules.js';
import { runKit } from '../../tools/sim-kit.js';
import { classify, deckFor, idOf, JOKER, sumOf } from '../js/sets.js';
import { findPlay } from '../js/bots.js';

let slow = 0;
let heavy = 0;
let ticks = 0;
let plays = 0;
let mixes = 0;
const late = [];
const note = (c, m) => { if (!c) late.push(m); };
const flat = (a) => a.flat().sort((x, y) => x - y).join();
const junk = [null, 5, 'x', {}, [], [[]], [[1, 2]], [['a', 1, 2]], [[0, 0, 0]], [[200, 201, 202]], [[1.5, 2, 3]], Array(99).fill([1, 2, 3])];
const human = (R, s, p, pub, pv, now, chaos) => {
  const t = pub.tables?.find((x) => x.seats.includes(p.id));
  if (!t || t.stage !== 'pick' || t.turn !== p.id || Math.random() > 0.06) return;
  const c = { sets: t.sets, rack: pv.rack, open: t.open.includes(p.id), need: R.needOf(s.settings), max: R.KIND[s.settings.length].max };
  if (chaos && Math.random() < 0.3) {
    const before = JSON.stringify(s.tables);
    const bad = Math.random() < 0.5 ? junk[Math.floor(Math.random() * junk.length)] : t.sets.slice(1).concat([pv.rack.slice(0, 3)]);
    const r = R.act(s, p.id, { a: 'play', sets: bad }, now);
    note(r !== null || JSON.stringify(s.tables) !== before, 'silent');
    if (r === null) return;
    note(JSON.stringify(s.tables) === before, 'a refused play changed the table');
  }
  const next = findPlay({ ...c, late: true });
  if (next) note(R.act(s, p.id, { a: 'play', sets: next }, now) === null, 'bot style play refused'); else R.act(s, p.id, { a: 'draw' }, now);
};
const probe = (ok, s, pub, pv, p) => {
  if (pub.stage !== 'tables' || p.id !== 'h') return;
  const { max } = R.KIND[s.settings.length];
  const all = flat([deckFor(max)]);
  for (const t of s.tables) {
    ok(flat([...t.sets, ...Object.values(t.rack), t.pool]) === all, 'tiles lost or copied');
    ok(t.sets.every((l) => classify(l, max)), 'broken set on the table');
    ok(Object.keys(t.rack).length === t.seats.length, 'racks do not match seats');
    if (t.stage === 'show' && t.last?.fresh.length && t.seen !== t.tid) { t.seen = t.tid; plays++; if (t.last.moved.length) mixes++; }
  }
  const raw = JSON.stringify(pub.tables);
  ok(!/"(rack|drew":\d|pool":\[)/.test(raw), 'secrets in public view');
};
const T0 = R.tick;
const timed = { ...R, tick: (s, now) => { const a = performance.now(); const r = T0(s, now); const d = performance.now() - a; slow = Math.max(slow, d); if (d > 30) heavy++; ticks++; return r; } };
const sizes = (process.argv[3] || '2,3,4,8,16,40').split(',').map(Number);
const run = runKit(timed, { modes: { quick: {}, 'quick cup': { seating: 'cup' }, 'quick timed': { timer: 60, opening: false }, full: { length: 'full' }, 'full cup': { length: 'full', seating: 'cup' } }, sizes, games: Number(process.argv[2] || 2), human, probe, stuckMs: 9e6, maxMin: 150 });
const { ok } = run;
const setup = (n, set = {}) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'cat', color: '#888' }); R.sanitizeSettings(s.settings, set); ok(!R.startGame(s, 1000), 'setup'); const t = s.tables[0]; t.turn = 0; return [s, t, t.seats[0]]; };
const I = idOf;
{
  const [s, t, a] = setup(2, { length: 'full' });
  t.sets = [[I(0, 1), I(0, 2), I(0, 3)]];
  t.rack[a] = [I(1, 9), I(2, 9), I(3, 9), I(1, 10), I(2, 10), I(3, 10), I(0, 4), JOKER];
  const old = t.sets[0];
  ok(R.act(s, a, { a: 'play', sets: [old, t.rack[a].slice(0, 3)] }, 2000), 'opened with 27');
  ok(R.act(s, a, { a: 'play', sets: [old.concat(I(0, 4)), t.rack[a].slice(0, 3), t.rack[a].slice(3, 6)] }, 2000), 'changed the table while opening');
  ok(!R.act(s, a, { a: 'play', sets: [old, t.rack[a].slice(3, 6)] }, 2000), 'refused a 30 opening');
  ok(t.stage === 'show' && t.open[a], 'opening not marked');
}
{
  const [s, t, a] = setup(2, { length: 'full' });
  t.open[a] = 1;
  t.sets = [[I(0, 4), JOKER, I(0, 6)]];
  t.rack[a] = [I(0, 5), I(1, 7), I(2, 7), I(3, 1)];
  ok(R.act(s, a, { a: 'play', sets: [[I(0, 4), I(0, 5), I(0, 6)]] }, 2000), 'joker went to the rack');
  ok(!R.act(s, a, { a: 'play', sets: [[I(0, 4), I(0, 5), I(0, 6)], [I(1, 7), I(2, 7), JOKER]] }, 2000), 'joker reuse refused');
}
{
  const [s, t, a] = setup(3);
  const [, b, c] = t.seats;
  Object.assign(t, { pool: [], sets: [] });
  t.seats.forEach((id, i) => { t.rack[id] = [I(i, 1 + i), I(i, 5 + i)]; t.open[id] = 1; });
  Object.assign(R.P(s, b), { on: false, offAt: 0 });
  let now = 2000;
  const upto = (id) => { for (let i = 0; i < 100 && !(t.stage === 'pick' && t.seats[t.turn] === id) && t.stage !== 'final'; i++) { now += 500; R.tick(s, now); } };
  R.act(s, a, { a: 'draw' }, now);
  upto(c);
  ok(t.stage === 'pick', 'ended before the last player had a turn');
  R.act(s, c, { a: 'draw' }, now);
  for (let i = 0; i < 40 && s.phase === 'play'; i++) { now += 500; R.tick(s, now); }
  ok(s.phase === 'over' && s.result.win.join() === a, 'lowest rack should win');
  ok(s.players.reduce((x, p) => x + p.score, 0) === 0, 'scores do not cancel out');
}
{
  const [s, t, a] = setup(4);
  const held = t.rack[a].slice();
  R.removePlayer(s, a, 2000);
  ok(t.seats.length === 4 && R.P(s, t.seats[0])?.bot && t.rack[t.seats[0]].join() === held.join(), 'leaver was not replaced');
}
{
  const s = R.newGame('h');
  for (let i = 0; i < 8; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'cat', color: '#888', bot: i > 1 });
  R.startGame(s, 1000);
  ok(s.tables.length === 2 && !s.tables.some((t) => t.seats.includes('h') && t.seats.includes('p1')), 'people not spread out');
  R.removePlayer(s, 'p1', 2000);
  ok(s.tables.length === 1 && s.tables[0].seats.includes('h') && s.players.length === 4, 'left waiting for a table of bots');
  R.removePlayer(s, s.tables[0].seats.find((x) => x !== 'h'), 2100);
  ok(s.tables.length === 1 && s.tables[0].seats.length === 4, 'last table changed size');
}
ok(sumOf([JOKER, I(1, 5)]) === 35, 'joker value');
ok(classify([I(0, 12), I(0, 13), I(0, 1)], 13) === null && classify([I(0, 9), I(0, 9, 1), I(1, 9)], 13) === null, 'bad sets accepted');
ok(!late.length, `${late.length} ${late[0]}`);
for (const [k, v] of Object.entries(run.sum)) if (!k.includes('cup')) { const l = v.x.flatMap((g) => g.tables); console.log(k.padEnd(18), 'turns', Math.round(l.reduce((a, t) => a + t.no, 0) / l.length), 'went out', `${l.filter((t) => t.how === 'out').length}/${l.length}`, 'most on table', Math.max(...l.map((t) => t.sets.flat().length)), 'sets', Math.max(...l.map((t) => t.sets.length)), 'biggest rack', Math.max(...l.flatMap((t) => Object.values(t.st).map((x) => x[2])))); }
console.log('plays', plays, 'with rearranging', mixes);
console.log('slowest tick', slow.toFixed(1), 'ms, over 30 ms:', heavy, 'of', ticks);
ok(heavy / ticks < 0.0002, 'ticks too slow');
run.done();
