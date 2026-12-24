import * as X from '../js/box.js';

const runs = Number(process.argv[2] || 6);
const only = process.argv[3] || '';
let seed = 777;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
Math.random = rng;
let fails = 0;
const sizes = [2, 3, 6, 9, 12, 16, 24, 32, 40];
const report = [];

for (const gid of X.GAME_ORDER) {
  if (only && gid !== only) continue;
  const G = X.GAMES[gid];
  for (const n of sizes) {
    if (n < G.min) continue;
    for (const mode of X.MODES) {
      let totalMin = 0;
      const wins = {};
      for (let r = 0; r < runs; r++) {
        const B = X.newBox('b0');
        B.mode = mode;
        B.lang = r % 2 ? 'en' : 'zh';
        for (let i = 0; i < n; i++) X.addPlayer(B, { id: 'b' + i, name: 'Bot ' + i, bot: true });
        if (mode === 'hybrid') B.players.forEach((p, i) => { p.where = i % 2 ? 'here' : 'away'; });
        B.pickedGame = gid;
        if (gid === 'undercover') B.gset.undercover.blanks = r % 3;
        if (gid === 'undercover' && mode === 'offline' && r % 2) B.gset.undercover.pointVote = true;
        if (gid === 'wolf') B.gset.wolf.sheriff = r % 2 === 1;
        if (gid === 'wolf') B.gset.wolf.win = r % 3 === 2 ? 'all' : 'side';
        if (gid === 'wolf') B.gset.wolf.phoneVote = r % 4 === 3;
        let t = 1e9;
        const t0 = t;
        const err = X.startGame(B, t, rng);
        if (err) { console.log('start failed', gid, n, mode, err); fails++; continue; }
        let steps = 0;
        let leftOne = false;
        while (B.phase === 'play' && steps++ < 200000) {
          t += 250;
          if (gid === 'undercover' && B.g.phase === 'point') X.act(B, 'b0', { a: 'point', ids: [B.g.alive[Math.floor(rng() * B.g.alive.length)]] }, t, rng);
          if (gid === 'draw' && B.g.phase === 'draw') X.GAMES.draw.botInk(B, B.g, t, rng);
          if (gid === 'meld' && B.g.phase === 'groups' && B.g.groups.length > 1 && rng() < 0.01) X.act(B, 'b0', { a: 'merge', from: B.g.groups[1].key, into: B.g.groups[0].key }, t, rng);
          if (!leftOne && n > 8 && steps === 400 && r === 0) { X.removePlayer(B, 'b' + (n - 1), t); leftOne = true; }
          X.tick(B, t, rng);
          JSON.stringify(X.publicView(B));
          for (const p of B.players) JSON.stringify(X.privateView(B, p.id));
        }
        if (B.phase !== 'done') { console.log('stalled', gid, n, mode, B.g?.phase, steps); fails++; continue; }
        const res = B.result;
        if (!res || !res.pts) { console.log('no result', gid, n, mode); fails++; continue; }
        const key = res.win || (res.winners && res.winners.length ? 'some' : 'none');
        wins[key] = (wins[key] || 0) + 1;
        totalMin += (t - t0) / 60000;
        if (gid === 'undercover' || gid === 'bomb') {
          if (B.penalty && res.losers.length) {
            const pe = X.startPenalty(B, t, rng);
            if (pe) { console.log('penalty failed', pe); fails++; continue; }
            let k = 0;
            while (B.phase === 'play' && k++ < 20000) { t += 250; X.tick(B, t, rng); }
            if (B.phase !== 'done') { console.log('penalty stalled', B.g?.phase); fails++; }
          }
        }
      }
      report.push(`${gid.padEnd(10)} n=${String(n).padStart(2)} ${mode.padEnd(7)} avg ${(totalMin / runs).toFixed(1)} min  ${JSON.stringify(wins)}`);
    }
  }
}
function box(gid, n, set = {}, mode = 'online') {
  const B = X.newBox('p0');
  B.mode = mode;
  for (let i = 0; i < n; i++) X.addPlayer(B, { id: 'p' + i, name: 'P' + i });
  B.pickedGame = gid;
  Object.assign(B.gset[gid], set);
  const err = X.startGame(B, 1e9, rng);
  if (err) throw new Error(err);
  return B;
}
const ok = (cond, what) => { if (!cond) { console.log('check failed:', what); fails++; } };

if (!only || only === 'undercover') {
  const B = box('undercover', 5, { style: 'turns' });
  for (let i = 0; i < 5; i++) X.act(B, 'p' + i, { a: 'ready' }, 1e9, rng);
  const first = B.g.turns.order[0];
  X.setConnected(B, first, false, 1e9 + 6000);
  X.tick(B, 1e9 + 8000, rng);
  ok(B.g.turns.i === 0, 'speaker reload keeps the turn');
  X.tick(B, 1e9 + 17000, rng);
  ok(B.g.turns.i === 1, 'absent speaker is skipped');
  while (B.g.phase === 'speak') X.act(B, B.g.turns.order[B.g.turns.i], { a: 'done' }, 1e9 + 17000, rng);
  for (let i = 1; i < 5; i++) X.setConnected(B, 'p' + i, false, 1e9 + 18000);
  X.act(B, 'p0', { a: 'vote', target: 'x' }, 1e9 + 18100, rng);
  X.tick(B, 1e9 + 18200, rng);
  ok(B.g.phase === 'vote', 'vote waits for a reconnect');
  X.tick(B, 1e9 + 29000, rng);
  ok(B.g.phase !== 'vote', 'vote closes without absent players');
  ok(!JSON.stringify(X.publicView(box('undercover', 4, { custom: { civ: 'zebra', uw: 'okapi' } })).g).includes('zebra'), 'custom words stay private');
}

if (!only || only === 'wolf') {
  let stuck = 0;
  for (let r = 0; r < runs * 40; r++) {
    const n = 6 + Math.floor(rng() * 12);
    const judge = r % 7 === 0;
    const B = box('wolf', judge ? n + 1 : n, { judge, sheriff: r % 2 === 1, win: r % 3 ? 'side' : 'all', phoneVote: r % 4 === 0 }, X.MODES[r % 3]);
    let t = 1e9;
    let steps = 0;
    while (B.phase === 'play' && steps++ < 60000) {
      t += 250;
      X.tick(B, t, rng);
      if (B.phase !== 'play') break;
      const g = B.g;
      const free = g.phys && (g.turns || g.phase === 'point' || g.phase === 's-point' || g.judge);
      if (free && steps % 20 === 0) X.act(B, 'p0', g.point ? { a: 'point', ids: rng() < 0.2 ? [] : [g.point.cands[Math.floor(rng() * g.point.cands.length)]], host: true } : { a: 'next', host: true }, t, rng);
      const x = g.ids[Math.floor(rng() * g.ids.length)];
      const y = g.alive[Math.floor(rng() * g.alive.length)];
      const a = ['vote', 'kill', 'check', 'guard', 'enlist', 'quit', 'shoot', 'badge', 'done', 'decoy', 'witch', 'ready'][Math.floor(rng() * 12)];
      if (rng() < 0.3) X.act(B, x, { a, target: rng() < 0.1 ? null : y, on: true, lock: rng() < 0.5, use: ['save', 'poison', 'none'][Math.floor(rng() * 3)] }, t, rng);
      if (rng() < 0.004) X.act(B, x, { a: 'explode' }, t, rng);
      if (rng() < 0.01 && x !== 'p0') X.setConnected(B, x, false, t);
      if (rng() < 0.01) X.setConnected(B, x, true, t);
      if (rng() < 0.002 && x !== 'p0') X.removePlayer(B, x, t);
      if (g.vote && !g.deadline && steps % 400 === 0) X.hurry(B, t);
      JSON.stringify(X.publicView(B));
    }
    if (B.phase !== 'done') { stuck++; console.log('wolf stuck', r, n, B.mode, B.g.phase, B.g.deadline); }
  }
  ok(!stuck, 'werewolf always finishes');
}

console.log(report.join('\n'));
console.log(`fails ${fails}`);
process.exit(fails ? 1 : 0);
