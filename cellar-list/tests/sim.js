import * as R from '../js/rules.js';
import { WORDS, THEMES } from '../js/words.js';
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; if (fails < 25) console.log('FAIL', m); } };
ok(WORDS.length > 700 && WORDS.every((w) => w.en && w.zh && w.th.length), 'words'); ok(new Set(WORDS.map((w) => w.zh)).size === WORDS.length, 'zh unique'); ok(THEMES.every((t) => t.words.length > 4 || t.quiet), 'themes');
const mk = (n, bots, patch) => { const s = R.newGame('h'); for (let i = 0; i < n; i++) R.addPlayer(s, { id: i ? 'p' + i : 'h', name: 'P' + i, emoji: 'x', color: '#000000', bot: i >= n - bots }); R.sanitizeSettings(s.settings, patch); return s; };
{
  const s = mk(4, 0, { lang: 'both', grid: 20 }); let now = 1e6; R.startGame(s, now); ok(s.stage === 'seat', 'seat'); ok(R.act(s, 'p1', { a: 'begin' }, now) === 'host-only', 'host only'); ok(R.act(s, 'h', { a: 'begin' }, now) === null, 'begin');
  const g = s.g, t = g.turn, w = R.writers(s, t)[0].id, gs = R.guessers(s, t)[0].id, ow = R.writers(s, 1 - t)[0].id;
  g.ids[0] = WORDS.findIndex((x) => x.en === 'shark'); g.open[0] = false;
  ok(R.clueIssue(s, 'sharks', 1) === 'on-board', 'plural'); ok(R.clueIssue(s, '大鲨', 1) === 'same-char', 'han char'); ok(R.clueIssue(s, 'two words', 1) === 'one-word', 'two words'); ok(R.clueIssue(s, '', 1) === 'empty', 'empty'); ok(R.clueIssue(s, 'zebrafishy', 0) === 'number', 'number');
  ok(R.privateView(s, gs).key === undefined && R.privateView(s, w).key.length === 20, 'key private'); ok(R.publicView(s, now).key === undefined && R.publicView(s, now).open.every((x) => x === null), 'key hidden');
  ok(R.act(s, gs, { a: 'clue', w: 'xx', n: 1 }, now) === 'not-writer', 'guesser cannot clue');
  ok(R.act(s, ow, { a: 'clue', w: 'qqq', n: 2 }, now) === null && s.stage === 'clue', 'prewrite');
  const mine = g.key.map((k, i) => (k === t ? i : -1)).filter((i) => i >= 0);
  ok(R.act(s, w, { a: 'clue', w: 'zzz', targets: mine.slice(0, 2) }, now) === null && s.stage === 'guess' && g.hist[0].n === 2, 'open'); ok(R.publicView(s, now).hist[0].targets === undefined, 'targets hidden');
  ok(R.act(s, w, { a: 'mark', i: 1 }, now) === 'writer-quiet', 'writer quiet'); ok(R.act(s, gs, { a: 'mark', i: -1 }, now) === 'one-first', 'one first');
  R.act(s, gs, { a: 'mark', i: mine[0], d: true }, now); now += 1600; R.tick(s, now); ok(R.privateView(s, gs).peek[0].ok === true && !R.privateView(s, R.guessers(s, 1 - t)[0].id).peek.length && g.extra[1 - t] === 1 && !g.open[mine[0]], 'decant');
  for (let k = 0; k < 3; k++) { R.act(s, gs, { a: 'mark', i: mine[k] }, now); now += 1600; R.tick(s, now); now += 4000; R.tick(s, now); }
  ok(g.turn === 1 - t && s.stage === 'clue' && g.autoAt, 'n plus one then other team, clue ready'); now += 4000; R.tick(s, now); ok(s.stage === 'guess' && g.hist.length === 2, 'auto open');
}
{
  const s = mk(5, 0, { mode: 'coop' }); let now = 1e6; R.startGame(s, now); R.act(s, 'h', { a: 'begin' }, now);
  const w = R.writers(s, 0)[0].id, gs = R.guessers(s, 0).map((p) => p.id), mine = s.g.key.map((k, i) => (k === 0 ? i : -1)).filter((i) => i >= 0);
  ok(R.act(s, w, { a: 'clue', w: 'zzz', targets: mine.slice(0, 2) }, now) === null, 'coop clue');
  R.act(s, gs[0], { a: 'mark', i: mine[0] }, now); R.act(s, gs[1], { a: 'mark', i: mine[0] }, now); R.act(s, gs[2], { a: 'mark', i: mine[1] }, now); ok(!s.g.lock, 'two of four is not enough');
  R.removePlayer(s, gs[3], now); now += 200; R.tick(s, now); now += 1600; R.tick(s, now); ok(s.g.open[mine[0]], 'two of three flips after a guesser leaves');
}
{
  const s = mk(4, 0, { mode: 'teams', games: 2 }); let now = 1e6; R.startGame(s, now); R.act(s, 'h', { a: 'begin' }, now);
  const t = s.g.turn, trap = s.g.key.indexOf(3); R.act(s, R.writers(s, t)[0].id, { a: 'clue', w: 'zzz', n: 1 }, now); R.act(s, R.guessers(s, t)[0].id, { a: 'mark', i: trap }, now);
  for (let i = 0; i < 60 && s.stage !== 'end'; i++) { now += 200; R.tick(s, now); }
  ['h', 'p1', 'p2'].forEach((id) => R.act(s, id, { a: 'ready' }, now)); now += 5000; R.tick(s, now); ok(s.stage === 'end' && R.publicView(s, now).ok.length === 3, 'waits for the fourth');
  R.hurry(s, now); now += 20100; R.tick(s, now); ok(s.stage === 'clue' && s.cellar === 2, 'hurry moves the end screen on');
}
const games = Number(process.argv[2]) || 6; const sum = {};
for (const mode of R.MODES) for (const grid of R.GRIDS) for (const lang of R.LANGS) for (const n of [2, 4, 6, 9, 40]) for (let q = 0; q < games; q++) {
  if (n < R.minPlayers({ mode })) continue;
  const chaos = q % 2, bots = chaos ? Math.floor(n / 2) : n;
  const s = mk(n, Math.min(n - 1, bots), { mode, grid, lang, timer: chaos ? 60 : 0, games: q % 3 === 2 ? 2 : 1 }); if (!chaos) s.players[0].bot = true;
  let now = 1e6; ok(R.startGame(s, now) === null, 'start'); ok(R.act(s, s.hostId, { a: 'begin' }, now) === null, 'begin ' + n); const t0 = now; let steps = 0, tick = 0, seen = s.turnId, at = now;
  while (s.phase === 'play' && steps++ < 40000) {
    now += 250; tick++;
    if (s.stage === 'seat') { R.act(s, s.hostId, { a: 'begin' }, now); continue; }
    const g = s.g; const sig = `${s.stage}:${g.hist.length}:${g.made}:${s.cellar}:${g.turn}`; if (sig !== seen) { seen = sig; at = now; } else if (now - at > 200000) { ok(false, `stuck ${mode} ${grid} ${n} ${s.stage}`); break; }
    const v = R.publicView(s, now); if (s.stage !== 'end') ok(!v.key && v.open.every((k, i) => (k === null) === !g.open[i]), 'leak'); ok(g.hist.every((h) => h.n >= 1 && h.w), 'clue');
    for (const p of s.players.filter((x) => !x.bot && x.on && !x.spectator)) {
      if (Math.random() > 0.12) continue;
      if (s.phase !== 'play') break;
      if (s.stage === 'end') R.act(s, p.id, { a: 'ready' }, now);
      else if (p.wr && s.stage !== 'end' && R.left(g, p.team) && !g.next[p.team] && Math.random() < 0.3) { const c = R.botClue(s, p.team); const e = R.act(s, p.id, { a: 'clue', ...c, theme: undefined }, now); ok(e === null || c.w === 'instinct' || c.w === '缘分', 'human clue ' + e + c.w); }
      else if (!p.wr && s.stage === 'guess' && p.team === g.turn) { const h = g.hist.at(-1); const shut = g.ids.map((_, i) => i).filter((i) => !g.open[i]); const i = g.made && Math.random() < 0.3 ? -1 : h.targets?.find((x) => !g.open[x]) ?? shut[Math.floor(Math.random() * shut.length)]; if (!g.votes[p.id]) ok(R.act(s, p.id, { a: 'mark', i, d: Math.random() < 0.05 && i >= 0 && g.decant[g.turn] }, now) === null, 'mark'); }
    }
    if (chaos && Math.random() < 0.003) { const x = s.players.find((p) => !p.bot && p.id !== 'h'); if (x) { if (Math.random() < 0.4) R.removePlayer(s, x.id, now); else { R.setConnected(s, x.id, !x.on); x.offAt = x.on ? 0 : now; } } }
    if (chaos && Math.random() < 0.002 && s.players.length < 42) R.addPlayer(s, { id: 'l' + steps, name: 'L', emoji: 'x', color: '#000000' });
    if (chaos && Math.random() < 0.002) R.hurry(s, now);
    if (s.phase === 'play') R.tick(s, now);
  }
  ok(s.log.every((e, i, a) => !i || e.n > a[i - 1].n), 'log numbers out of order');
  ok(s.phase === 'over' || s.phase === 'lobby', `unfinished ${mode} ${grid} ${n}`);
  if (!chaos && s.g) { const k = (sum[mode + ' ' + grid] ||= { g: 0, t: 0, turns: 0, trap: 0, win: 0, first: 0 }); k.g++; k.t += (now - t0) / 60000 / s.cellar; k.turns += s.g.hist.length; k.trap += s.g.how === 'trap'; k.win += s.g.win >= 0 ? 1 : 0; k.first += s.g.win === s.first; }
}
{
  const drop = (s, id, now) => { R.setConnected(s, id, false); R.P(s, id).offAt = now; };
  const go = () => { const s = mk(4, 0, { mode: 'coop' }); R.startGame(s, 1e6); R.act(s, 'h', { a: 'begin' }, 1e6); return [s, R.writers(s, 0)[0].id, R.guessers(s, 0).map((p) => p.id), s.g.key.map((k, i) => (k === 0 ? i : -1)).filter((i) => i >= 0)]; };
  { let now = 1e6; const [s, w] = go(); drop(s, w, now); now += 7000; R.tick(s, now); ok(s.stage === 'clue' && R.writers(s, 0).length === 1 && R.P(s, w).wr, 'a short drop keeps the writer'); now += 1200; R.tick(s, now); ok(R.writers(s, 0).length === 2, 'a long drop finds another writer'); }
  { let now = 1e6; const [s, w, gs, mine] = go(); R.act(s, w, { a: 'clue', w: 'zzz', targets: mine.slice(0, 2) }, now); drop(s, gs[1], now); drop(s, gs[2], now); R.act(s, gs[0], { a: 'mark', i: mine[0] }, now); for (let i = 0; i < 35; i++) { now += 200; R.tick(s, now); } ok(!s.g.open[mine[0]], 'a short drop keeps the vote open'); for (let i = 0; i < 20; i++) { now += 200; R.tick(s, now); } ok(s.g.open[mine[0]], 'a long drop lets the vote decide'); }
  { let now = 1e6; const [s, w, gs, mine] = go(); R.act(s, w, { a: 'clue', w: 'zzz', targets: mine.slice(0, 2) }, now); gs.forEach((id) => drop(s, id, now)); now += 7000; R.tick(s, now); ok(s.stage === 'guess', 'everyone dropping for a moment keeps the turn'); }
}
for (const [k, v] of Object.entries(sum)) console.log(k.padEnd(9), v.g, 'bot games', (v.t / v.g).toFixed(1), 'min', (v.turns / v.g).toFixed(1), 'clues, trap', Math.round((v.trap / v.g) * 100) + '%', 'won', Math.round((v.win / v.g) * 100) + '%', 'first team', Math.round((v.first / v.g) * 100) + '%');
console.log('checks', checks, 'fails', fails); process.exit(fails ? 1 : 0);
