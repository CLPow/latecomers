import * as Room from '../js/room.js';

let seed = 77;
const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
let fails = 0;
const fail = (...a) => { fails++; if (fails < 20) console.log('FAIL', ...a); };
for (const n of [5, 6, 9, 16, 23, 40]) {
  const S = Room.newRoom('h');
  for (let i = 0; i < n; i++) Room.addPlayer(S, { id: 'p' + i, name: 'P' + i, bot: true });
  Object.assign(S.settings, { rs: ['my4', 'hk', 'tw'][n % 3], seating: 'cup', length: 'timer' });
  let now = 1e9;
  if (Room.startGame(S, rng, now)) { fail(n, 'start'); continue; }
  const rounds = [];
  let stage = '';
  let steps = 0;
  while (S.phase === 'play' && steps++ < 60000) {
    now += 2500;
    if (S.stage !== stage) {
      stage = S.stage;
      if (stage === 'tables') { rounds.push(S.tables.map((T) => T.n)); if (new Set(S.tables.flatMap((T) => T.seats)).size !== S.tables.reduce((a, T) => a + T.n, 0)) fail(n, 'seat twice'); }
    }
    Room.step(S, now, rng, true);
    const pub = JSON.stringify(Room.publicView(S, now));
    if (/"hands"|"wall"/.test(pub)) fail(n, 'leak');
  }
  if (S.phase !== 'over') fail(n, 'stalled', S.stage);
  if (S.winners?.length !== 1) fail(n, 'champion', S.winners);
  if (rounds.at(-1)?.length !== 1) fail(n, 'final not one table', rounds.at(-1));
  console.log(`cup n=${n}: rounds ${rounds.map((r) => r.join('+')).join(' > ')}, champion ${S.winners}`);
}
console.log(fails, 'fails');
process.exit(fails ? 1 : 0);
