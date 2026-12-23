import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const WOOD = ['wood1', 'wood2', 'wood3'];
const CHIP = ['chip1', 'chip2', 'chip3', 'stack1', 'stack2'];
const TILE = ['tile1', 'tile2', 'tile3'];
const DICE = ['dice1', 'dice2', 'dice3'];
initAudio({ game: 'mahjong', keys: [WOOD, CHIP, TILE, DICE, 'magic', 'jackpot', 'place', 'boing', 'swish', 'tiles', 'woosh2', 'thud', 'slam', 'bell', 'glitter', 'squeak', 'coins1', 'coins2', 'turn', 'stamp', 'gavel', 'win', 'crowdwin', 'lose', 'tick', 'woosh1'] });

export const sfx = {
  tap: () => ui('tap'),
  lift: () => hit(TILE, { vol: 0.28, rate: 1.25 }),
  clack: () => { hit(TILE, { vol: 0.8 }); hit(WOOD, { vol: 0.4 }); },
  toss: () => hit('swish', { vol: 0.3, rate: 1.2 }),
  draw: () => { hit(TILE, { vol: 0.45, rate: 1.12 }); hit('place', { vol: 0.25 }); },
  brick: () => { hit(TILE, { vol: 0.6, rate: 0.8 }); hit('thud', { vol: 0.25 }); },
  dice: () => hit(DICE, { vol: 0.6 }),
  rackUp: (n) => run(TILE, Math.min(14, n), 0.032, { vol: 0.3, rate: 1.15, max: 14 }),
  grab: () => hit('woosh2', { vol: 0.45 }),
  ready: () => { hit('magic', { vol: 0.5, duck: 700 }); hit(WOOD, { vol: 0.5, rate: 0.8 }); },
  fan: (i) => { hit('stamp', { vol: 0.65, rate: 1 + i * 0.07, vary: 0 }); hit(TILE, { vol: 0.4 }); },
  react: () => hit(['pop1', 'boing'], { vol: 0.4 }),
  coin1: () => hit(CHIP, { vol: 0.35 }),
  jackpot: () => hit('jackpot', { vol: 0.7, vary: 0 }),
  shuffle: () => { hit('tiles', { vol: 0.6 }); run(TILE, 12, 0.09, { vol: 0.4, max: 12 }); },
  claim: () => { run(TILE, 3, 0.05, { vol: 0.8 }); hit('thud', { vol: 0.6 }); },
  kong: () => { hit('slam', { vol: 0.7, duck: 900 }); run(TILE, 4, 0.06, { vol: 0.8, at: 0.04 }); hit('bell', { vol: 0.3, at: 0.2, rate: 0.8 }); },
  flower: () => { hit('glitter', { vol: 0.5 }); hit(TILE, { vol: 0.4 }); },
  bite: () => { hit('squeak', { vol: 0.35 }); run(['coins1', 'coins2'], 2, 0.14, { vol: 0.5, at: 0.05 }); },
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  stamp: () => hit('stamp', { vol: 0.75 }),
  win: () => { hit('gavel', { vol: 0.6 }); hit('win', { vol: 0.95, vary: 0, at: 0.08 }); hit('crowdwin', { vol: 0.45, at: 0.8 }); },
  draw0: () => hit('lose', { vol: 0.55, vary: 0 }),
  bad: () => ui('error'),
  tick: () => hit('tick', { vol: 0.35 }),
  slam: () => { hit('slam', { vol: 0.8 }); hit('woosh1', { vol: 0.35 }); },
};

export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
