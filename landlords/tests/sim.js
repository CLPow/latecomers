import { newState, addPlayer, startGame, act, tick, netWorth, actCtx, StaleAction } from '../js/rules.js';
import { botStep } from '../js/bot.js';
import { PACKS, HOUSE_RULES } from '../js/packs.js';

const games = Number(process.argv[2] || 40);
const packArg = process.argv[3] || 'mixed';
const MODES = ['classic', 'time', 'property', 'rounds'];
const ALL = Object.fromEntries(PACKS.map((p) => [p.id, true]));
const ALL_HOUSE = Object.fromEntries(HOUSE_RULES.map((h) => [h.id, true]));
const randomPacks = () => Object.fromEntries(PACKS.map((p) => [p.id, Math.random() < 0.5]));
const randomHouse = () => Object.fromEntries(HOUSE_RULES.map((h) => [h.id, Math.random() < 0.5]));

let totalTurns = 0;
const errors = {};
const seen = {};
const bump = (k) => { seen[k] = (seen[k] || 0) + 1; };

for (let g = 0; g < games; g++) {
  const players = 2 + (g % 31);
  const mode = MODES[g % 4];
  const all = packArg === 'all' || (packArg === 'mixed' && g % 2 === 0);
  const none = packArg === 'none';
  const packs = none ? {} : all ? ALL : randomPacks();
  const house = none ? {} : all ? ALL_HOUSE : randomHouse();
  const s = newState({ mode, minutes: 20, rounds: 10, packs, house });
  for (let i = 0; i < players; i++) addPlayer(s, { name: 'Bot', emoji: '🤖', bot: true });
  let now = 0;
  startGame(s, [], now);
  let steps = 0;
  let lastTurn = -1;
  let turnAt = 0;
  while (s.phase === 'playing' && steps < 200000) {
    now += 300;
    const ev = [];
    tick(s, now, ev);
    const step = botStep(s, now, false);
    if (step) {
      try {
        act(s, step.pid, step.a, ev, now);
      } catch (e) {
        const k = `${step.a.t}: ${e.message}`;
        errors[k] = (errors[k] || 0) + 1;
      }
    }
    for (const e of ev) {
      if (e.k === 'dice' && e.sp != null) bump('speed:' + e.sp);
      if (['market', 'caught', 'falseAccuse', 'tycoon', 'zone', 'terminal'].includes(e.k)) bump(e.k + (e.kind ? ':' + e.kind : ''));
      if (e.k === 'build' && e.h === 6) bump('skyscraper');
      if (e.k === 'move' && e.fly) bump('teleport');
    }
    steps++;
    if (s.turnId !== lastTurn) { lastTurn = s.turnId; turnAt = now; }
    else if (s.phase === 'playing' && now - turnAt > 180000) throw new Error(`stuck turn: stage=${s.stage} game ${g}`);
    const cash = s.players.reduce((a, p) => a + p.cash, 0);
    if (s.players.some((p) => p.cash < 0)) throw new Error('negative cash ' + JSON.stringify(s.players.map((p) => p.cash)));
    if (s.props.some((pr) => pr && pr.o && s.players.find((p) => p.id === pr.o).bankrupt)) throw new Error('bankrupt owner');
    if (s.pot < 0) throw new Error('negative pot');
    if (!Number.isFinite(cash)) throw new Error('nan cash');
    if ((s.market || []).length > 12) throw new Error('market grew unbounded');
    if (s.props.some((pr) => pr && (pr.h < 0 || pr.h > 6))) throw new Error('bad building level');
  }
  if (s.phase !== 'over') throw new Error(`game ${g} never ended (round ${s.round})`);
  totalTurns += s.turnId;
  const w = s.players.find((p) => p.id === s.winner);
  const on = Object.keys(packs).filter((k) => packs[k]).join('+') || 'none';
  console.log(`game ${g}: ${mode.padEnd(8)} ${String(players).padStart(2)}p packs=${on.padEnd(36)} reason=${s.endReason}, round=${s.round}, turns=${s.turnId}, phase=${s.phase}, winner=${w ? w.name + ' ' + netWorth(s, w) : '-'}, state=${JSON.stringify(s).length}B`);
}
console.log('ok, total turns', totalTurns);
console.log('pack features seen:', JSON.stringify(seen));
console.log('rejected bot actions:', Object.keys(errors).length ? JSON.stringify(errors) : 'none');

const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const HUMAN = {
  roll: (s, p) => (p.inJail && p.cash >= 50 && Math.random() < 0.5 ? { t: 'payJail' } : { t: 'roll' }),
  buy: (s, p) => (Math.random() < 0.6 ? { t: 'buy' } : { t: 'decline' }),
  bus: (s) => ({ t: 'busPick', n: s.choices[0] }),
  teleport: () => ({ t: 'teleport', sp: Math.floor(Math.random() * 64) }),
  end: () => ({ t: 'end' }),
};
const leftDuring = {};
for (let g = 0; g < games * 2; g++) {
  const s = newState({ mode: 'rounds', rounds: 12, turnSeconds: g % 3 ? 0 : 30, packs: g % 2 ? ALL : {}, house: {} });
  const n = 3 + (g % 6);
  for (let i = 0; i < n; i++) addPlayer(s, { name: 'P' + i, bot: i === n - 1 });
  let now = 0;
  startGame(s, [], now);
  let since = 0;
  let last = '';
  while (s.phase === 'playing') {
    now += 300;
    const ev = [];
    const cur = s.players[s.turn];
    if (Math.random() < 0.02) {
      const pool = s.players.filter((p) => !p.bot && p.connected);
      const p = Math.random() < 0.6 && !cur.bot && cur.connected ? cur : pool[Math.floor(Math.random() * pool.length)];
      if (p && pool.length > 1) {
        p.connected = false;
        const k = p === cur ? s.stage : 'away';
        leftDuring[k] = (leftDuring[k] || 0) + 1;
        if (p === cur) s.turnEnds = s.turnEnds ? Math.min(s.turnEnds, now + 12000) : now + 12000;
      }
    }
    tick(s, now, ev);
    if (s.phase !== 'playing') break;
    const c = s.players[s.turn];
    const others = s.players.filter((p) => !p.bankrupt && p !== c);
    try {
      if (s.stage === 'auction' && Math.random() < 0.2) {
        const p = others[Math.floor(Math.random() * others.length)];
        if (p.connected && p.cash > s.auction.bid + 10 && s.auction.bid < 300) act(s, p.id, { t: 'bid', amt: s.auction.bid + 10 }, ev, now);
      } else if (!c.bot && c.connected && Math.random() < 0.3 && s.stage !== 'auction') {
        if (others.length && Math.random() < 0.1) act(s, c.id, { t: 'propose', to: others[0].id, give: { cash: Math.min(c.cash, 20) }, get: { cash: 0, props: [] } }, ev, now);
        const ctx = actCtx(s);
        const a = { ...HUMAN[s.stage](s, c), ctx };
        act(s, c.id, a, ev, now);
        let stale = false;
        try { if (s.phase === 'playing') act(s, c.id, a, ev, now); else stale = true; } catch (e) { stale = e instanceof StaleAction; }
        assert(stale, `a repeated ${a.t} was accepted twice`);
      } else if (Math.random() < 0.05) {
        const tr = s.trades.find((t) => { const p = s.players.find((q) => q.id === t.to); return p.bot || p.connected; });
        if (tr) act(s, tr.to, { t: 'tradeReply', id: tr.id, accept: Math.random() < 0.5 }, ev, now);
      }
    } catch (e) {
      if (!/Not enough cash|3 open offers|trade is empty/.test(e.message)) throw e;
    }
    const step = s.phase === 'playing' && botStep(s, now, false);
    if (step) act(s, step.pid, step.a, ev, now);
    const key = `${s.turnId}:${s.stage}:${s.step}:${s.auction?.bid}`;
    if (key !== last) { last = key; since = now; }
    assert(now - since < 60000, `stuck with players away: ${s.stage}, connected=${s.players[s.turn].connected}`);
    assert(s.players.every((p) => p.cash >= 0), 'negative cash');
    assert(s.props.every((pr) => !pr || !pr.o || !s.players.find((p) => p.id === pr.o).bankrupt), 'bankrupt owner');
  }
}
console.log('players leaving mid-stage: ok', JSON.stringify(leftDuring));

const seatWins = {};
for (let g = 0; g < games * 5; g++) {
  const s = newState({ mode: 'classic' });
  for (let i = 0; i < 4; i++) addPlayer(s, { name: 'B' + i, bot: true });
  let now = 0;
  startGame(s, [], now);
  const order = s.players.map((p) => p.id);
  while (s.phase === 'playing') {
    now += 700;
    tick(s, now, []);
    const step = s.phase === 'playing' && botStep(s, now, false);
    if (step) act(s, step.pid, step.a, [], now);
  }
  const seat = order.indexOf(s.winner) + 1;
  const e = (seatWins[seat] = seatWins[seat] || { wins: 0, rounds: 0, minutes: 0 });
  e.wins++;
  e.rounds += s.round;
  e.minutes += now / 60000;
}
console.log('classic 4 bots, by turn order:', Object.entries(seatWins).map(([k, v]) => `seat ${k} ${(v.wins / (games * 5) * 100).toFixed(1)}% (avg ${Math.round(v.rounds / v.wins)} rounds, ${Math.round(v.minutes / v.wins)} min)`).join(', '));
