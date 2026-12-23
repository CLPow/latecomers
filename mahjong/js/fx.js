import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const WOOD = ['wood1', 'wood2', 'wood3'];
const CHIP = ['chip1', 'chip2', 'chip3', 'stack1', 'stack2'];
const TILE = ['tile1', 'tile2', 'tile3'];
const DICE = ['dice1', 'dice2', 'dice3'];
const COIN = ['coins1', 'coins2'];
initAudio({ game: 'mahjong', keys: [WOOD, CHIP, TILE, DICE, COIN, 'magic', 'reveal', 'jackpot', 'place', 'tiles', 'whoosh', 'woosh2', 'thud', 'slam', 'subhit', 'bell', 'toll', 'clink', 'turn', 'stamp', 'gavel', 'win', 'crowdwin', 'lose', 'tick'] });

export const sfx = {
  tap: () => ui('tap'),
  lift: () => hit(TILE, { vol: 0.26, rate: 1.08 }),
  clack: () => { hit(TILE, { vol: 0.85, rate: 0.92 }); hit(WOOD, { vol: 0.5, rate: 0.85 }); },
  toss: () => hit('woosh2', { vol: 0.24, rate: 1.1 }),
  draw: () => { hit(TILE, { vol: 0.45 }); hit('place', { vol: 0.28 }); },
  brick: () => { hit(TILE, { vol: 0.65, rate: 0.78 }); hit('thud', { vol: 0.4, rate: 0.9 }); },
  dice: () => { hit(DICE, { vol: 0.65 }); hit(WOOD, { vol: 0.3, at: 0.08 }); },
  rackUp: (n) => run(TILE, Math.min(14, n), 0.032, { vol: 0.3, max: 14 }),
  grab: () => hit('woosh2', { vol: 0.45 }),
  ready: () => { hit('reveal', { vol: 0.55, duck: 900, vary: 0 }); hit(WOOD, { vol: 0.6, rate: 0.75 }); },
  fan: (i) => { hit('stamp', { vol: 0.7, rate: Math.min(1.12, 0.86 + i * 0.045), vary: 0 }); hit(TILE, { vol: 0.35, rate: 0.9 }); },
  turnTile: (i) => hit(TILE, { vol: 0.55, rate: Math.min(1.08, 0.84 + i * 0.016) }),
  react: () => hit('clink', { vol: 0.4 }),
  coin1: () => hit(CHIP, { vol: 0.35 }),
  jackpot: () => hit('jackpot', { vol: 0.65, vary: 0 }),
  shuffle: () => { hit('tiles', { vol: 0.65 }); run(TILE, 12, 0.09, { vol: 0.4, max: 12 }); },
  claim: () => { run(TILE, 3, 0.05, { vol: 0.8, rate: 0.92 }); hit('slam', { vol: 0.6, at: 0.1 }); },
  kong: () => { hit('slam', { vol: 0.85, rate: 0.85, duck: 1100 }); hit('subhit', { vol: 0.6, vary: 0 }); run(TILE, 4, 0.06, { vol: 0.8, at: 0.04, rate: 0.88 }); },
  flower: () => { hit('magic', { vol: 0.4 }); hit(TILE, { vol: 0.45 }); },
  bite: () => { hit('gavel', { vol: 0.5 }); run(COIN, 2, 0.14, { vol: 0.5, at: 0.1 }); },
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  stamp: () => hit('stamp', { vol: 0.8, rate: 0.92 }),
  win: () => { hit('subhit', { vol: 0.9, vary: 0, duck: 2200, duckTo: 0.2 }); hit('gavel', { vol: 0.6, at: 0.05 }); hit('win', { vol: 0.95, vary: 0, at: 0.25 }); },
  draw0: () => { hit('lose', { vol: 0.5, vary: 0 }); hit('toll', { vol: 0.35, at: 0.2, vary: 0 }); },
  bad: () => ui('error'),
  tick: () => hit('tick', { vol: 0.4 }),
  slam: () => { hit('slam', { vol: 0.85, rate: 0.95 }); hit('whoosh', { vol: 0.35 }); },
};

export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
