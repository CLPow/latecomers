import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const SOFT = ['soft1', 'soft2', 'soft3'];
initAudio({ game: 'one-left', keys: [DEAL, SLAP, SOFT, 'magic', 'glitter', 'slide', 'buzzer', 'woosh1', 'woosh2', 'slam', 'boing', 'thud', 'call', 'bell', 'sting', 'riffle', 'deep', 'press', 'boomtoy', 'tick', 'turn', 'win', 'crowdwin', 'lose'] });

export const sfx = {
  tap: () => ui('tap'),
  deal: () => run(DEAL, 5, 0.07, { vol: 0.42 }),
  play: () => { hit(SLAP, { vol: 0.75 }); hit(SOFT, { vol: 0.3 }); },
  draw: () => hit(DEAL, { vol: 0.55 }),
  wild: () => { hit('magic', { vol: 0.6, vary: 0 }); hit('glitter', { vol: 0.4, at: 0.12 }); },
  skip: () => { hit('slide', { vol: 0.4, rate: 1.7, cut: 0.6 }); hit('buzzer', { vol: 0.25, at: 0.1 }); },
  rev: () => { hit('woosh1', { vol: 0.5 }); hit('woosh2', { vol: 0.5, at: 0.16, rate: 0.8 }); },
  stack: (n = 2) => { hit('slam', { vol: Math.min(1, 0.5 + n * 0.04), rate: Math.max(0.7, 1.1 - n * 0.025) }); hit('boing', { vol: 0.35, rate: 1 + n * 0.02, at: 0.05 }); },
  take: () => { run(DEAL, 4, 0.06, { vol: 0.5, climb: -0.05 }); hit('thud', { vol: 0.5, at: 0.24 }); },
  one: () => { hit('call', { vol: 0.8, vary: 0, duck: 900 }); hit('bell', { vol: 0.35, at: 0.1 }); },
  caught: () => { hit('buzzer', { vol: 0.45, rate: 0.7 }); hit('sting', { vol: 0.7, vary: 0, duck: 1300 }); },
  flip: () => { hit('riffle', { vol: 0.5 }); hit('deep', { vol: 0.5, duck: 1400 }); },
  click: () => hit('press', { vol: 0.5 }),
  boom: () => { hit('boomtoy', { vol: 0.9, duck: 1500, duckTo: 0.25 }); run(DEAL, 5, 0.07, { vol: 0.4, at: 0.2 }); },
  tick: () => hit('tick', { vol: 0.35, rate: 1.2 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  bad: () => ui('error'),
  pop: () => ui('pop'),
  sheet: () => ui('rustle'),
  slam: () => { hit('slam', { vol: 0.8 }); hit('woosh1', { vol: 0.35 }); },
};

export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
