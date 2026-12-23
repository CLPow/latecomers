import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const WOOD = ['wood1', 'wood2', 'wood3'];
const CHIP = ['chip1', 'chip2', 'chip3', 'stack1', 'stack2'];
initAudio({ game: 'deal-rush', keys: [DEAL, SLAP, WOOD, CHIP, 'coins1', 'coins2', 'register', 'woosh2', 'slide', 'gavel', 'buzzer', 'hammer', 'turn', 'set', 'glitter', 'win', 'crowdwin', 'lose', 'tick', 'slam', 'woosh1'] });

export const sfx = {
  tap: () => ui('tap'),
  deal: () => run(DEAL, 5, 0.07, { vol: 0.42 }),
  draw: () => run(DEAL, 2, 0.09, { vol: 0.5 }),
  place: () => { hit(SLAP, { vol: 0.7 }); hit(WOOD, { vol: 0.35 }); },
  coin: () => { hit(['coins1', 'coins2'], { vol: 0.5 }); hit(SLAP, { vol: 0.3 }); },
  rent: () => { hit('register', { vol: 0.6, duck: 800 }); hit('coins1', { vol: 0.5, at: 0.35 }); },
  pay: () => run(CHIP, 4, 0.08, { vol: 0.45 }),
  steal: () => { hit('woosh2', { vol: 0.65 }); hit('slide', { vol: 0.35, rate: 1.5, cut: 0.7, at: 0.04 }); hit(SLAP, { vol: 0.6, at: 0.34 }); },
  veto: () => { hit('gavel', { vol: 0.8, duck: 700 }); hit('buzzer', { vol: 0.35, at: 0.08 }); },
  build: () => run(['hammer'], 3, 0.13, { vol: 0.6 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  set: () => { hit('set', { vol: 0.85, vary: 0, duck: 1700, duckTo: 0.25 }); hit('glitter', { vol: 0.4, at: 0.3 }); },
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  bad: () => ui('error'),
  tick: () => hit('tick', { vol: 0.35, rate: 1.2 }),
  pop: () => ui('pop'),
  sheet: () => ui('rustle'),
  slam: () => { hit('slam', { vol: 0.8 }); hit('woosh1', { vol: 0.35 }); },
};

export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
