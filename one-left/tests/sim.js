import * as R from '../js/rules.js';
import { botStep } from '../js/bots.js';
import { EDITIONS, OPT_CHOICES } from '../js/deck.js';

const runs = Number(process.argv[2] || 6);
const sizes = (process.argv[3] || '2,3,4,6,10,20,40').split(',').map(Number);
const only = process.argv[4] ? process.argv[4].split(',') : null;
let seed = 777;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
Math.random = rng;
let fails = 0;
const stats = {};
const kinds = {};

function count(s) {
  let n = s.deck.length + s.disc.length + s.aside.length + Object.values(s.hands).reduce((a, h) => a + h.length, 0);
  if (s.pile) n += s.pile.ids.length;
  if (s.piles) n += s.piles.reduce((a, p) => a + p.length, 0);
  if (s.row) n += s.row.length;
  return n;
}

const variants = [];
for (const e of EDITIONS) {
  if (only && !only.includes(e.id)) continue;
  const optSets = [{}];
  if (e.id === 'launcher') optSets.push({ gen: 'g1' }, { gen: 'g2', temper: 'savage' });
  if (e.id === 'dos') optSets.push({ mode: 'row' });
  if (e.id === 'spin') optSets.push({ wheel: '2005' });
  if (e.id === 'merciless') optSets.push({ exp: true });
  if (e.id === 'classic') optSets.push({ swap: true, events: true });
  for (const opt of optSets) for (const preset of ['official', 'house']) {
    variants.push({ ed: e.id, opt, preset });
    if (!e.dos && !e.liars) variants.push({ ed: e.id, opt, preset, rules: { multi: preset === 'official' }, tag: preset === 'official' ? '+combo' : '-combo' });
  }
}
variants.push({ ed: 'classic', opt: {}, preset: 'house', rules: { untilEnd: true, deflect: true, draw: 'match', robo: true, noFinishAction: true, drawPlay: true } });
variants.push({ ed: 'classic', opt: {}, preset: 'house', rules: { lastStanding: true, stack: 'any', force: true, mercy: true } });
variants.push({ ed: 'flip', opt: {}, preset: 'house', rules: { stack: 'same', sevenO: true, wd4Any: true } });

const SPARE = { b1: ['r:9', 'g:9', 'b:9'], b2: ['r:8', 'g:8', 'b:8'], b3: ['y:8', 'y:9', 'y:6'] };
function table(rules, hands, top, { ed = 'classic', n = 4 } = {}) {
  const s = R.newGame('b0');
  for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'b' + i, name: 'B' + i });
  R.sanitizeSettings(s.settings, { ed, preset: 'house' });
  if (rules) R.sanitizeSettings(s.settings, { rules });
  R.startGame(s, rng, 1e6);
  const free = Object.keys(s.cards).map(Number);
  const grab = (k) => { const i = free.findIndex((x) => R.face(s, x) === k); if (i < 0) throw new Error('no ' + k); return free.splice(i, 1)[0]; };
  s.disc = [grab(top)];
  s.order = Array.from({ length: n }, (_, i) => 'b' + i);
  for (const p of s.order) s.hands[p] = (hands[p] || SPARE[p]).map(grab);
  s.deck = free;
  Object.assign(s, { turn: 'b0', dir: 1, color: top.split(':')[0], stage: 'act', stack: null, drawn: null, plays: 0, pend: null, uno: null });
  return s;
}
let checks = 0;
const ok = (name, c) => { checks++; if (!c) { fails++; console.log('CHECK FAILED', name); } };
const H = ['r:1', 'b:3', 'g:4'];
if (!only) {
  for (const e of EDITIONS) for (const p of ['official', 'house']) {
    const st = R.newGame('x').settings;
    R.sanitizeSettings(st, { ed: e.id, preset: p });
    ok(`${e.id}/${p} 7-0 off`, st.rules.sevenO === false);
    ok(`${e.id}/${p} combo`, st.rules.multi === ((p === 'house' || e.id === 'party') && !e.dos && !e.liars));
  }
  const go = (s, o = {}) => R.play(s, 'b0', { id: s.hands.b0[0], ids: s.hands.b0.slice(0, o.k || 3), ...o }, 1e6, rng);
  let s = table(null, { b0: ['r:5', 'g:5', 'b:5', ...H] }, 'r:2');
  ok('number combo', !go(s) && s.color === 'b' && s.hands.b0.length === 3 && s.turn === 'b1');
  s = table(null, { b0: ['r:5', 'g:5', 'b:5', ...H], b1: ['r:2', 'g:2', 'b:9', 'y:9'] }, 'r:2');
  ok('same card out of turn refused', ['r:2', 'g:2'].every((k) => R.play(s, 'b1', { id: s.hands.b1.find((x) => R.face(s, x) === k) }, 1e6, rng) === 'not-your-turn') && s.hands.b1.length === 4 && s.turn === 'b0');
  s = table(null, { b0: ['g:5', 'r:5', 'b:5', ...H] }, 'r:2');
  ok('first card must be legal', go(s) === 'illegal' && s.hands.b0.length === 6);
  s = table(null, { b0: ['r:5', 'g:5', 'b:6', ...H] }, 'r:2');
  ok('mixed values refused', go(s) === 'bad-combo' && s.hands.b0.length === 6);
  ok('repeated id refused', R.play(s, 'b0', { id: s.hands.b0[0], ids: [s.hands.b0[0], s.hands.b0[0]] }, 1e6, rng) === 'bad-combo');
  s = table({ multi: false }, { b0: ['r:5', 'g:5', 'b:5', ...H] }, 'r:2');
  ok('rule off refuses', go(s) === 'bad-combo');
  s = table(null, { b0: ['r:d2', 'g:d2', 'b:d2', ...H], b1: ['y:d2', 'r:9', 'g:9'] }, 'r:2');
  ok('+2 x3', !go(s) && s.stack.amt === 6 && s.turn === 'b1' && s.color === 'b');
  s = table(null, { b0: ['w:wd4', 'w:wd4', ...H], b1: ['w:wd4', 'r:9', 'g:9'] }, 'y:2');
  ok('+4 x2', !go(s, { k: 2, color: 'g' }) && s.stack.amt === 8 && s.color === 'g' && !!s.stack.chal);
  s = table(null, { b0: ['r:d2', 'g:d2', 'b:d2', ...H] }, 'r:2');
  ok('+2 x3 taken', !go(s) && s.hands.b1.length === 9 && s.turn === 'b2');
  s = table(null, { b0: ['r:d2', 'g:d2'] }, 'r:2');
  ok('+2 x2 finish pays 4', !go(s, { k: 2 }) && s.phase === 'over' && s.hands.b1.length === 7);
  s = table(null, { b0: ['w:wild', 'w:wild', ...H] }, 'y:2');
  ok('wild x2', !go(s, { k: 2, color: 'g' }) && s.color === 'g' && s.turn === 'b1' && s.hands.b0.length === 3);
  s = table(null, { b0: ['w:wild', 'w:wd4', ...H] }, 'y:2');
  ok('different wilds refused', go(s, { k: 2, color: 'g' }) === 'bad-combo');
  s = table(null, { b0: ['r:skip', 'g:skip', ...H] }, 'r:2');
  ok('skip x2', !go(s, { k: 2 }) && s.turn === 'b3');
  s = table(null, { b0: ['r:skip', 'g:skip', 'b:skip', ...H] }, 'r:2');
  ok('skip x3 of 4 comes back', !go(s) && s.turn === 'b0');
  s = table(null, { b0: ['r:skip', 'g:skip', ...H] }, 'r:2', { n: 2 });
  ok('skip x2 heads-up', !go(s, { k: 2 }) && s.turn === 'b0');
  s = table(null, { b0: ['r:rev', 'g:rev', ...H] }, 'r:2');
  ok('reverse x2 cancels', !go(s, { k: 2 }) && s.dir === 1 && s.turn === 'b1');
  s = table(null, { b0: ['r:rev', 'g:rev', 'b:rev', ...H] }, 'r:2');
  ok('reverse x3', !go(s) && s.dir === -1 && s.turn === 'b3');
  s = table(null, { b0: ['r:5', 'g:5', 'r:1'] }, 'r:2');
  ok('one-card call after combo', !go(s, { k: 2, uno: true }) && s.uno?.pid === 'b0' && s.uno.called);
  s = table(null, { b0: ['r:5', 'g:5', 'b:5'] }, 'r:2');
  ok('combo wins', !go(s) && s.phase === 'over' && s.result.winner === 'b0');
  s = table({ noFinishAction: true }, { b0: ['r:skip', 'g:skip'] }, 'r:2');
  ok('no action finish', go(s, { k: 2 }) === 'bad-combo');
  s = table({ sevenO: true }, { b0: ['r:7', 'g:7', ...H], b2: ['y:1', 'y:2'] }, 'r:2');
  ok('7 swaps once', !go(s, { k: 2, target: 'b2' }) && s.hands.b0.length === 2 && s.hands.b2.length === 3);
  s = table(null, { b0: ['r:5', 'g:5', ...H] }, 'r:2');
  s.turn = 'b1';
  ok('not out of turn', go(s, { k: 2 }) === 'not-your-turn');
  const make = (ed, n, o = {}) => {
    const g = R.newGame('p0');
    for (let i = 0; i < n; i++) R.addPlayer(g, { id: 'p' + i, name: 'P' + i });
    R.sanitizeSettings(g.settings, { ed });
    R.sanitizeSettings(g.settings, o);
    R.startGame(g, rng, 1e6);
    return g;
  };
  const card = (g, k) => g.cards.push(k) - 1;
  const fill = (g, p, n) => { while (g.hands[p].length < n) g.hands[p].push(g.deck.pop()); g.deck.push(...g.hands[p].splice(n)); };
  const give = (g, p, k) => { const c = card(g, k); g.hands[p].push(c); return c; };
  const same = (g) => { const all = [...Object.values(g.hands).flat(), ...g.deck, ...g.disc, ...g.aside]; return new Set(all).size === all.length; };

  for (const gone of [1, 3]) {
    s = make('teams', 4);
    const pid = s.order[1];
    R.passCards(s, pid, [s.hands[pid][0]], 1e6, rng);
    R.removePlayer(s, s.order[gone]);
    R.tick(s, s.at + 26000, rng);
    ok(`teams pass survives a leaver ${gone}`, s.stage === 'act' && same(s));
  }

  s = table({ drawPlay: true }, { b0: ['b:5', ...H] }, 'r:2');
  s.deck = [];
  R.draw(s, 'b0', 1e6, rng);
  ok('empty deck passes the turn', s.turn === 'b1');

  s = make('classic', 4, { rules: { robo: true } });
  let a = s.turn;
  let b = R.nextOf(s, a);
  s.robo.at = 1;
  fill(s, b, s.R.limit);
  s.drawn = s.hands[a][0];
  const seq = [0.1, 0.4];
  R.pass(s, a, 1e6, () => seq.shift() ?? 0.4);
  ok('robo knock-out moves the turn on', s.dead.includes(b) && R.live(s, s.turn));

  s = make('liars', 4);
  a = s.turn;
  s.color = 'r';
  R.play(s, a, { id: give(s, a, 'r:5:l'), claim: 'r:5' }, 1e6, rng);
  b = s.turn;
  fill(s, b, s.R.limit);
  R.liarCall(s, b, 1e6 + 500, rng);
  R.tick(s, 1e6 + 650, rng);
  ok('liar call knock-out moves the turn on', s.dead.includes(b) && R.live(s, s.turn));

  for (const st of ['point', 'vote', 'lchal']) {
    s = make('classic', 4);
    const [w, x, y, z] = s.order;
    s.turn = w;
    s.stage = st;
    s.pend = { point: { picks: { [w]: x, [x]: w, [y]: w }, next: x }, vote: { pid: w, votes: { [x]: 'ok', [y]: 'ok' }, next: x }, lchal: { by: w, step: 'put', color: 'r', need: [x, y, z], puts: { [x]: { id: s.hands[x][0], claim: 'r:1' }, [y]: { id: s.hands[y][0], claim: 'r:1' } }, next: x } }[st];
    s.at = 1e6;
    R.removePlayer(s, z);
    R.tick(s, 1e6 + 150, rng);
    ok(`${st} ends when the last one leaves`, st === 'lchal' ? s.pend.step === 'pick' : s.stage === 'act');
  }

  s = make('liars', 3, { timer: true });
  a = s.turn;
  R.play(s, a, { id: give(s, a, 'w:wlchal'), color: 'r' }, 1e6, rng);
  const late = s.at + 20001;
  R.tick(s, late, rng);
  R.tick(s, late + 150, rng);
  ok('picker gets a full turn after the put timeout', s.stage === 'lchal' && s.pend.step === 'pick' && s.deadline - late >= 5000);

  s = make('classic', 4);
  a = s.order.find((x) => x !== s.turn);
  R.removePlayer(s, a);
  R.addPlayer(s, { id: a, name: 'back' });
  ok('rejoin takes the old seat once', s.order.length === 4 && s.dead.length === 0 && R.live(s, a) && !R.P(s, a).spectator);
  s.aside.push(...s.hands[a].splice(0));
  s.dead.push(a);
  R.removePlayer(s, a);
  R.addPlayer(s, { id: a, name: 'back' });
  ok('knocked out stays out after a rejoin', !R.live(s, a) && R.P(s, a).spectator);

  s = make('liars', 2);
  a = s.turn;
  b = R.nextOf(s, a);
  s.aside.push(...s.hands[a].splice(0));
  s.color = 'r';
  fill(s, b, s.R.limit);
  s.hands[b] = s.hands[b].map(() => card(s, 'b:1'));
  R.play(s, a, { id: give(s, a, 'r:d2:l'), claim: 'r:d2' }, 1e6, rng);
  if (s.phase === 'play') R.removePlayer(s, b);
  ok('last card wins when the rival goes', s.phase === 'over' && s.result.winner === a);

  s = make('liars', 4);
  const [w, x, y, z] = s.order;
  s.turn = w;
  s.stage = 'lchal';
  s.pend = { by: w, step: 'pick', color: 'r', need: [x, y, z], puts: Object.fromEntries([x, y, z].map((p) => [p, { id: s.hands[p][0], claim: 'r:1' }])), next: x };
  s.aside.push(...s.hands[z].splice(0));
  s.dead.push(z);
  R.lchalPick(s, w, [], 1e6, rng);
  ok('knocked-out player cannot win', s.phase === 'play' && same(s));

  s = make('teams', 4);
  R.addPlayer(s, { id: 'spec', name: 'S' });
  s.uno = { pid: s.order[1], at: 1e6, called: false };
  ok('spectators cannot catch', R.catchUno(s, 'spec', s.order[1], 1e6 + 100, rng) === 'not-now' && !!s.uno);

  s = make('party', 3);
  a = s.turn;
  s.pile = { color: 'r', ids: [card(s, 'r:2')] };
  const ctx = s.turnId;
  R.draw(s, a, 1e6, rng);
  ok('taking the pile renews the turn id', s.pile === null && s.turnId !== ctx);

  s = make('teams', 4);
  R.addPlayer(s, { id: 'q' });
  R.addPlayer(s, { id: 'z' });
  s.phase = 'over';
  R.setConnected(s, 'z', false);
  ok('teams bench a seated player', !R.startGame(s, rng, 1e6) && R.seated(s).length === 4);
  console.log(`checks ${checks}`);
}

for (const v of variants) {
  const key = `${v.ed}${Object.keys(v.opt).length ? JSON.stringify(v.opt) : ''}/${v.preset}${v.tag || (v.rules ? '+' : '')}`;
  let turns = 0;
  let games = 0;
  for (const n0 of sizes) {
    const n = v.ed === 'teams' ? Math.max(4, n0 + (n0 % 2)) : n0;
    for (let r = 0; r < runs; r++) {
      const s = R.newGame('b0');
      for (let i = 0; i < n; i++) R.addPlayer(s, { id: 'b' + i, name: 'Bot ' + i, bot: true });
      R.sanitizeSettings(s.settings, { ed: v.ed, preset: v.preset, opt: v.opt });
      if (v.rules) R.sanitizeSettings(s.settings, { rules: v.rules });
      if (r % 3 === 1) s.settings.scoring = true;
      let t = 1e6;
      const err = R.startGame(s, rng, t);
      if (err) { console.log('start err', key, n, err); fails++; continue; }
      const total = s.cards.length;
      let steps = 0;
      let bad = false;
      while (s.phase === 'play' && steps++ < 40000) {
        t += 400;
        if (!botStep(s, t, rng, true)) R.tick(s, t + 1e6, rng);
        const c = count(s);
        if (c !== total) { console.log('card leak', key, n, c, total, s.stage, s.log.slice(-4)); fails++; bad = true; break; }
        const ids = Object.values(s.hands).flat();
        if (new Set(ids).size !== ids.length) { console.log('dup card', key, n); fails++; bad = true; break; }
        if (s.phase === 'play' && s.stage === 'act' && !R.live(s, s.turn) && !s.liar) { console.log('dead turn', key, n, s.turn, s.log.slice(-3)); fails++; bad = true; break; }
        JSON.stringify(R.publicView(s, t));
      }
      if (bad) continue;
      if (s.phase !== 'over') { console.log('stalled', key, n, s.stage, s.pend && Object.keys(s.pend), steps, s.log.slice(-5)); fails++; continue; }
      if (!s.result || (!s.result.winner && !s.R.untilEnd && !s.R.lastStanding)) { console.log('no winner', key, n, s.log.slice(-3)); fails++; }
      turns += s.n;
      games++;
      for (const e of s.log) kinds[e.k] = (kinds[e.k] || 0) + 1;
    }
  }
  stats[key] = games ? Math.round(turns / games) : 0;
}
for (const [k, v] of Object.entries(stats)) console.log(k.padEnd(48), v);
console.log('events', Object.keys(kinds).sort().join(' '));
console.log(`fails ${fails}`);
process.exit(fails ? 1 : 0);
