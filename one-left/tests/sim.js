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
  for (const opt of optSets) for (const preset of ['official', 'house']) variants.push({ ed: e.id, opt, preset });
}
variants.push({ ed: 'classic', opt: {}, preset: 'house', rules: { untilEnd: true, deflect: true, draw: 'match', robo: true, noFinishAction: true, drawPlay: true } });
variants.push({ ed: 'classic', opt: {}, preset: 'house', rules: { lastStanding: true, stack: 'any', force: true, mercy: true } });
variants.push({ ed: 'flip', opt: {}, preset: 'house', rules: { stack: 'same', sevenO: true, jumpIn: 'all', wd4Any: true } });

for (const v of variants) {
  const key = `${v.ed}${Object.keys(v.opt).length ? JSON.stringify(v.opt) : ''}/${v.preset}${v.rules ? '+' : ''}`;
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
