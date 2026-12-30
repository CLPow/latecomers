import * as R from '../js/rules.js';
import { SCALES, HOTS } from '../js/scales.js';
let fails = 0;
let checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
SCALES.forEach((c) => {
  ok(c.l.en && c.r.en && c.l.zh && c.r.zh && c.ex.length === 5, `scale ${c.id}`);
  c.ex.forEach((e) => { ok(e.at >= 0 && e.at <= 100 && e.en && e.zh, `ex ${c.id} ${e.en}`); ok(R.badClue(e.en, c.id, 1) === null, `clue ${c.l.en}: ${e.en}`); ok(R.badClue(e.zh, c.id, 1) === null || e.zh === '一', `clue ${c.l.zh}: ${e.zh}`); });
});
HOTS.forEach((h) => ok(h.q.en && h.q.zh && h.l.en && h.l.zh && h.r.en && h.r.zh, `hot ${h.id}`));
ok(R.points(4) === 4 && R.points(4.1) === 3 && R.points(10) === 3 && R.points(18) === 2 && R.points(18.1) === 0, 'points');
ok(R.badClue('about 70%', 0, 1) === 'clue-number' && R.badClue('so freezing cold', 0, 1) === 'clue-word' && R.badClue('', 0, 1) === null, 'lint');

const seat = (n, patch = {}, bots = 0) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i >= n - bots }); R.sanitizeSettings(s.settings, patch); return s; };
const play = (s, now, max = 6000) => {
  let seen = -1; let reveals = 0;
  for (let i = 0; i < max && s.phase === 'play'; i++) {
    now += 200;
    for (const p of s.players.filter((x) => !x.bot && x.on)) {
      const { job } = R.privateView(s, p.id);
      if (job) R.act(s, p.id, { a: 'clue', job: job.i, text: 'purple elephant' }, now);
      R.act(s, p.id, { a: 'lock', v: 50 }, now); R.act(s, p.id, { a: 'call', v: 1 }, now); R.act(s, p.id, { a: 'ready' }, now);
    }
    if (s.stage === 'reveal' && s.turn !== seen) { seen = s.turn; reveals++; }
    R.tick(s, now);
    if (s.stage === 'reveal' && s.turn !== seen) { seen = s.turn; reveals++; }
  }
  return reveals;
};
for (let g = 0; g < 10; g++) for (const leave of [true, false]) {
  const s = seat(4, { mode: 'teams', rounds: 4 });
  R.startGame(s, 1e6);
  const side = 1 - R.P(s, 'h').team;
  for (const p of s.players.filter((x) => x.team === side)) { if (leave) R.removePlayer(s, p.id, 1e6); else { p.on = false; p.offAt = 1e6; } }
  play(s, 1e6);
  ok(s.phase === 'over', `an empty team stops the game, ${leave ? 'left' : 'dropped'}`);
}
{
  const s = seat(4, { mode: 'teams', rounds: 4 }); s.extra = 2; R.startGame(s, 1e6);
  ok(R.publicView(s, 1e6).total === 4, 'tie-break rounds carried over');
  const { op } = s.jobs[0]; R.act(s, op, { a: 'clue', job: 0, text: 'purple elephant' }, 1e6); R.removePlayer(s, op, 1e6);
  ok(s.phase === 'play' && R.guessers(s).length === 1, 'team still guesses after its operator leaves');
  const c = seat(3, { mode: 'coop', rounds: 4 }); R.startGame(c, 1e6); const n = play(c, 1e6);
  ok(n === 4 && c.result.rounds === 4, `rounds counted ${c.result?.rounds} of ${n}`);
}

const sizes = (process.argv[3] || '2,4,7,20,40').split(',').map(Number);
const games = Number(process.argv[2] || 3);
const sum = {};
for (const mode of R.MODES) for (const n of sizes) for (let g = 0; g < games; g++) for (const chaos of [0, 1]) {
  if (n < R.minPlayers({ mode })) continue;
  const s = R.newGame('h');
  let now = 1e6;
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i > 2 });
  R.sanitizeSettings(s.settings, { mode, rounds: R.ROUNDS[g % 5], timer: g % 2 ? 30 : 0, spicy: true });
  ok(R.startGame(s, now) === null, 'start');
  let steps = 0;
  let stale = 0;
  let last = -1;
  while (s.phase === 'play' && steps++ < 60000) {
    now += 200;
    for (const p of s.players.filter((x) => !x.bot && x.on && !x.spectator)) {
      const pv = R.privateView(s, p.id);
      const pub = R.publicView(s, now);
      if (pub.stage === 'guess' && pub.op !== p.id) ok(pv.target === undefined, 'target leaked');
      ok(!('target' in pub) && !JSON.stringify(pub.players).includes('target'), 'public target');
      if (pub.stage === 'guess') ok(!pub.dials, 'dials leaked');
      if (pv.static != null) ok(p.id === s.static, 'static leaked');
      if (Math.random() < 0.06) {
        if (pv.job) R.act(s, p.id, mode === 'hot' ? { a: 'clue', job: pv.job.i, v: Math.random() * 100 } : { a: Math.random() < 0.1 ? 'swap' : 'clue', job: pv.job.i, text: 'purple elephant' }, now);
        if (pub.wait.includes(p.id) && ['guess', 'talk'].includes(s.stage)) R.act(s, p.id, { a: 'lock', v: Math.random() * 100, who: 'p2' }, now);
        if (pub.wait.includes(p.id) && s.stage === 'call') R.act(s, p.id, { a: 'call', v: Math.random() - 0.5 }, now);
        if (s.stage === 'reveal') R.act(s, p.id, { a: 'ready' }, now);
      }
      if (s.phase !== 'play') break;
    }
    if (s.phase !== 'play') break;
    if (chaos && Math.random() < 0.004) {
      const q = s.players.filter((x) => x.id !== 'h' && !x.bot)[Math.floor(Math.random() * 2)];
      if (q) { if (Math.random() < 0.2 && s.players.length > 3) R.removePlayer(s, q.id, now); else { q.on = !q.on; q.offAt = q.on ? 0 : now; } }
    }
    if (chaos && Math.random() < 0.002) R.addPlayer(s, { id: 'late' + steps, name: 'L', emoji: 'x', color: '#000000', bot: true });
    if (chaos && Math.random() < 0.003) R.hurry(s, now);
    R.tick(s, now);
    if (s.turnId !== last) { last = s.turnId; stale = now; } else if (now - stale > 180000) { ok(false, `stuck ${mode} n${n} ${s.stage} wait ${R.waiting(s)}`); break; }
    if (s.phase === 'play' && s.stage === 'reveal' && !s.show.void) {
      const sm = Object.values(s.show.pts).every((x) => x >= 0 && x <= 5);
      ok(sm, 'points range ' + JSON.stringify(s.show.pts));
    }
  }
  ok(s.phase === 'over', `unfinished ${mode} n${n} step ${steps}`);
  ok(s.players.every((p) => Number.isFinite(p.score)), 'score nan');
  const k = (sum[mode] ||= { games: 0, secs: 0 });
  k.games++; k.secs += (now - 1e6) / 1000;
}
{
  const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
  const go = (n) => { const s = seat(n, { mode: 'all' }); R.startGame(s, 1e6); const { op } = s.jobs[s.turn]; return [s, op, s.players.map((p) => p.id).filter((id) => id !== op)]; };
  { let now = 1e6; const [s, op, [a, b]] = go(3); R.act(s, op, { a: 'clue', job: s.turn, text: 'purple elephant' }, now); drop(s, b, now); R.act(s, a, { a: 'lock', v: 50 }, now); now += 7000; R.tick(s, now); ok(s.stage === 'guess', 'a short drop keeps the guess'); now += 1200; R.tick(s, now); ok(s.stage === 'reveal' && !s.show.void, 'a long drop ends the guess'); }
  { let now = 1e6; const [s, op, [a]] = go(2); drop(s, a, now); R.act(s, op, { a: 'clue', job: s.turn, text: 'purple elephant' }, now); ok(s.stage === 'guess', 'a short drop does not void the clue'); now += 3000; R.tick(s, now); R.setConnected(s, a, true); R.act(s, a, { a: 'lock', v: 50 }, now); ok(s.stage === 'reveal' && !s.show.void, 'back in time to guess'); }
}
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(8), v.games, 'games, mean', Math.round(v.secs / v.games), 's simulated');
console.log('checks', checks, 'fails', fails);
process.exit(fails ? 1 : 0);
