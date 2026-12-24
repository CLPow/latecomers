import { hit, run, initAudio, ui } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const CARD = ['card1', 'card2', 'card3', 'card4'];
const CHIP = ['chip1', 'chip2', 'chip3'];
const KEYS = ['keyjing1', 'keyjing2'];
initAudio({ game: 'big-two', keys: [DEAL, CARD, CHIP, KEYS, 'knock', 'latch', 'slamdoor', 'riffle', 'shuffle', 'fan', 'slam', 'thud', 'subhit', 'turn', 'bell', 'heart', 'coins1', 'stack1', 'stack2', 'win', 'lose', 'crowdwin', 'sting', 'soft1', 'soft2', 'bigboom', 'clock', 'gavel', 'whoosh'] });
export const sfx = {
  shuffle: () => { hit('riffle', { vol: 0.6 }); hit('shuffle', { vol: 0.5, at: 0.35 }); },
  deal: (n) => run(DEAL, n, 0.05, { vol: 0.42, at: 0.5 }),
  tap: () => hit(CARD, { vol: 0.22, rate: 1.25, cut: 0.12 }),
  sort: () => hit('fan', { vol: 0.5 }),
  card: (n, pan = 0) => { run(DEAL, n, 0.05, { vol: 0.5, pan }); hit('thud', { vol: 0.16 + n * 0.05, at: 0.06 + n * 0.04, rate: 1.1, pan }); },
  five: (tier) => { run(DEAL, 5, 0.045, { vol: 0.5 }); hit('slam', { vol: 0.55 + tier * 0.07, at: 0.3 }); hit('subhit', { vol: 0.35 + tier * 0.09, at: 0.3, vary: 0 }); if (tier > 3) hit('bigboom', { vol: 0.5, at: 0.32 }); },
  two: (pan) => hit(KEYS, { vol: 0.6, at: 0.1, pan }),
  pass: (pan) => hit(['soft1', 'soft2'], { vol: 0.45, pan }),
  turn: () => { hit('turn', { vol: 0.6, vary: 0 }); },
  last: () => { hit('knock', { vol: 0.85, vary: 0, duck: 1100, duckTo: 0.25 }); },
  clear: () => hit('fan', { vol: 0.3, rate: 0.85 }),
  cut: () => { hit('whoosh', { vol: 0.6 }); hit('sting', { vol: 0.5, at: 0.2, vary: 0 }); },
  out: () => { hit(KEYS, { vol: 0.75, duck: 2600, duckTo: 0.1, vary: 0 }); hit('latch', { vol: 0.95, at: 0.5, vary: 0 }); hit('slamdoor', { vol: 0.8, at: 0.78, vary: 0 }); hit('subhit', { vol: 0.6, at: 0.8, vary: 0 }); },
  pay: (n) => { run(CHIP, Math.min(9, 2 + n / 6), 0.07, { vol: 0.5 }); hit(['stack1', 'stack2'], { vol: 0.5, at: 0.4 }); },
  rule: () => hit('gavel', { vol: 0.6, vary: 0 }),
  dragon: () => { hit('bigboom', { vol: 0.8 }); hit('bell', { vol: 0.6, at: 0.1, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 0.3 }); },
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
