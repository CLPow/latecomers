import { hit, run, initAudio, ui } from '../../shared/audio.js';

const CARD = ['card1', 'card2', 'card3', 'card4'];
const WOOD = ['wood1', 'wood2', 'wood3'];
initAudio({ game: 'black-ledger', keys: [CARD, WOOD, 'pageturn', 'scribble', 'stamp', 'waxseal', 'knock', 'latch', 'slamdoor', 'thud', 'subhit', 'slam', 'gavel', 'sting', 'reveal', 'drumroll', 'heart', 'turn', 'fan', 'swish', 'soft1', 'soft2', 'creak', 'glass', 'keyjing1', 'toll', 'clock', 'bigboom', 'win', 'lose', 'crowdwin', 'shuffle', 'deskbell', 'bottlesmash', 'whoosh'] });
export const sfx = {
  deal: () => { hit('shuffle', { vol: 0.55 }); hit('pageturn', { vol: 0.7, at: 0.7 }); },
  flip: () => { hit(CARD, { vol: 0.6 }); hit('swish', { vol: 0.3 }); },
  tap: () => hit(CARD, { vol: 0.24, rate: 1.2, cut: 0.12 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0 }),
  pick: (pan) => hit(WOOD, { vol: 0.5, pan }),
  prop: () => { hit('knock', { vol: 0.7, vary: 0 }); hit('scribble', { vol: 0.45, at: 0.2 }); },
  vote: () => hit('stamp', { vol: 0.5, vary: 0.05 }),
  votes: (n, ok) => { run(['stamp'], Math.min(9, n), 0.07, { vol: 0.42 }); hit(ok ? 'latch' : 'gavel', { vol: 0.8, at: 0.85, vary: 0 }); },
  go: () => { hit('creak', { vol: 0.5 }); hit('slamdoor', { vol: 0.55, at: 0.4 }); hit('keyjing1', { vol: 0.35, at: 0.1 }); },
  hand: () => hit('soft1', { vol: 0.6, vary: 0 }),
  good: (i) => { hit(CARD, { vol: 0.6 }); hit(WOOD, { vol: 0.45, at: 0.05, rate: 1 + i * 0.03 }); },
  bad: () => { hit('bottlesmash', { vol: 0.6, vary: 0 }); hit('subhit', { vol: 0.5 }); },
  roll: () => hit('drumroll', { vol: 0.32, cut: 1.35, vary: 0, duck: 1700, duckTo: 0.06 }),
  heart: () => hit('heart', { vol: 0.6, vary: 0 }),
  ok: () => { hit('stamp', { vol: 0.95, vary: 0 }); hit('reveal', { vol: 0.6, at: 0.1, vary: 0 }); hit('crowdwin', { vol: 0.25, at: 0.2 }); },
  lost: () => { hit('stamp', { vol: 0.95, vary: 0 }); hit('sting', { vol: 0.6, at: 0.1, vary: 0 }); hit('bigboom', { vol: 0.35, at: 0.05 }); },
  asks: () => { hit('deskbell', { vol: 0.45, vary: 0 }); hit('pageturn', { vol: 0.6, at: 0.25 }); },
  audit: () => { hit('scribble', { vol: 0.6 }); hit('waxseal', { vol: 0.75, at: 0.75, vary: 0 }); },
  hunts: () => { hit('toll', { vol: 0.65, vary: 0, duck: 2400, duckTo: 0.12 }); hit('heart', { vol: 0.5, at: 1.2 }); },
  hunt: () => { hit('knock', { vol: 0.9, vary: 0, duck: 4000, duckTo: 0.05 }); hit('heart', { vol: 0.7, at: 0.9, vary: 0 }); hit('drumroll', { vol: 0.3, at: 1.1, cut: 1.3, vary: 0 }); },
  talk: (pan) => hit('soft2', { vol: 0.3, pan }),
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  page: () => hit('pageturn', { vol: 0.6 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
