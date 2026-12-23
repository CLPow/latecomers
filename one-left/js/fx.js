import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const SOFT = ['soft1', 'soft2', 'soft3'];
const DROP = ['chip1', 'chip2', 'chip3'];
initAudio({ game: 'one-left', keys: [DEAL, SLAP, SOFT, DROP, 'magic', 'slide', 'buzzer', 'woosh1', 'woosh2', 'whoosh', 'slam', 'subhit', 'thud', 'call', 'heart', 'toll', 'bell', 'sting', 'riffle', 'deep', 'press', 'clank', 'ratchet', 'boomtoy', 'metal', 'reveal', 'tick', 'turn', 'win', 'crowdwin', 'lose'] });

export const sfx = {
  tap: () => ui('tap'),
  deal: () => run(DEAL, 5, 0.07, { vol: 0.42 }),
  play: () => { hit(SLAP, { vol: 0.8, rate: 0.94 }); hit(SOFT, { vol: 0.3 }); },
  draw: () => hit(DEAL, { vol: 0.55 }),
  wild: () => { hit('reveal', { vol: 0.5, vary: 0 }); hit('magic', { vol: 0.4, at: 0.08, vary: 0 }); },
  skip: () => { hit('slide', { vol: 0.5, cut: 0.6 }); hit('metal', { vol: 0.35, at: 0.12, rate: 0.85 }); },
  rev: () => { hit('whoosh', { vol: 0.55 }); hit('woosh2', { vol: 0.4, at: 0.2, rate: 0.8 }); },
  stack: (n = 2) => { hit('slam', { vol: Math.min(1, 0.55 + n * 0.04), rate: Math.max(0.68, 1.02 - n * 0.025), duck: 700 }); if (n >= 4) hit('subhit', { vol: Math.min(0.9, 0.3 + n * 0.05), at: 0.04, vary: 0 }); },
  take: () => { run(DEAL, 4, 0.07, { vol: 0.5, climb: -0.05 }); hit('thud', { vol: 0.6, at: 0.26, rate: 0.9 }); },
  one: () => { hit('call', { vol: 0.75, vary: 0, duck: 1400 }); run('heart', 3, 0.62, { vol: 0.9, at: 0.1 }); },
  caught: () => { hit('buzzer', { vol: 0.35, rate: 0.7 }); hit('sting', { vol: 0.75, vary: 0, duck: 1300 }); },
  flip: () => { hit('riffle', { vol: 0.5, rate: 0.9 }); hit('subhit', { vol: 0.7, at: 0.1, vary: 0, duck: 1600 }); },
  click: () => { hit('press', { vol: 0.5 }); hit('clank', { vol: 0.35, at: 0.05 }); },
  boom: () => { hit('boomtoy', { vol: 0.9, duck: 1500, duckTo: 0.25 }); hit('ratchet', { vol: 0.35, at: 0.1 }); run(DEAL, 5, 0.07, { vol: 0.4, at: 0.2 }); },
  dead: () => { hit('subhit', { vol: 0.8, vary: 0 }); hit('toll', { vol: 0.8, at: 0.12, vary: 0, duck: 2600, duckTo: 0.2 }); },
  coin: () => hit(DROP, { vol: 0.5 }),
  tick: () => hit('tick', { vol: 0.4 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  bad: () => ui('error'),
  pop: () => ui('pop'),
  sheet: () => ui('rustle'),
  slam: () => { hit('slam', { vol: 0.85, rate: 0.95 }); hit('whoosh', { vol: 0.35 }); },
};

export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
