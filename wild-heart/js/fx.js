import { hit, run, initAudio, ui } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const CARD = ['card1', 'card2', 'card3', 'card4'];
initAudio({ game: 'wild-heart', keys: [DEAL, CARD, 'harpgliss', 'crackers', 'gong', 'waxseal', 'riffle', 'shuffle', 'fan', 'slide', 'slam', 'thud', 'subhit', 'bigboom', 'turn', 'heart', 'stamp', 'reveal', 'sparkle', 'success', 'knock', 'win', 'lose', 'crowdwin', 'sting', 'soft1', 'soft2', 'whoosh', 'clock', 'stack1', 'stack2'] });
export const sfx = {
  deal: () => { hit('riffle', { vol: 0.6 }); hit('shuffle', { vol: 0.5, at: 0.35 }); run(DEAL, 18, 0.055, { vol: 0.4, at: 0.6 }); },
  tap: () => hit(CARD, { vol: 0.22, rate: 1.25, cut: 0.12 }),
  sort: () => hit('fan', { vol: 0.5 }),
  card: (n, pan = 0) => { run(DEAL, n, 0.045, { vol: 0.5, pan }); hit('thud', { vol: 0.16 + n * 0.05, at: 0.06 + n * 0.03, rate: 1.1, pan }); },
  wild: () => { hit('harpgliss', { vol: 0.75, at: 0.22, vary: 0 }); hit('heart', { vol: 0.5, vary: 0 }); },
  bomb: (tier) => { hit('subhit', { vol: 0.55 + tier * 0.04, at: 0.28, vary: 0 }); hit('bigboom', { vol: Math.min(1, 0.45 + tier * 0.05), at: 0.28, vary: 0, duck: 900 + tier * 120, duckTo: 0.2 }); if (tier > 5) hit('crackers', { vol: 0.35 + tier * 0.04, at: 0.5, vary: 0 }); },
  king: () => { hit('gong', { vol: 1, at: 0.1, vary: 0, duck: 4200, duckTo: 0.05 }); hit('crackers', { vol: 0.8, at: 1, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 1.1 }); },
  pass: (pan) => hit(['soft1', 'soft2'], { vol: 0.45, pan }),
  turn: () => hit('turn', { vol: 0.6, vary: 0 }),
  last: () => hit('knock', { vol: 0.85, vary: 0, duck: 1100, duckTo: 0.25 }),
  clear: () => hit('fan', { vol: 0.3, rate: 0.85 }),
  out: (p) => { hit('success', { vol: p === 1 ? 0.8 : 0.5, rate: 1.1 - p * 0.1, vary: 0 }); if (p === 1) hit('gong', { vol: 0.35, vary: 0 }); },
  wind: () => { hit('whoosh', { vol: 0.7 }); hit('sparkle', { vol: 0.45, at: 0.2 }); },
  pay: () => { hit('slide', { vol: 0.7 }); hit('thud', { vol: 0.5, at: 0.5 }); },
  anti: () => { hit('gong', { vol: 0.8, vary: 0 }); hit('reveal', { vol: 0.5, at: 0.3 }); },
  step: (i) => hit('waxseal', { vol: 0.8, rate: 1 + i * 0.09, vary: 0 }),
  seat: () => hit('slide', { vol: 0.5 }),
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
