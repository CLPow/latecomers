import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const WOOD = ['wood1', 'wood2', 'wood3'];
const CHIP = ['chip1', 'chip2', 'chip3', 'stack1', 'stack2'];
initAudio({ game: 'deal-rush', keys: [DEAL, SLAP, WOOD, CHIP, 'coins1', 'coins2', 'register', 'slide', 'gavel', 'buzzer', 'hammer', 'turn', 'set', 'win', 'lose', 'tick', 'slam', 'whoosh', 'heart', 'toll', 'subhit', 'metal', 'clank', 'ratchet', 'sting', 'stamp', 'thud'] });

export const sfx = {
  tap: () => ui('tap'),
  deal: () => run(DEAL, 5, 0.08, { vol: 0.42 }),
  draw: () => run(DEAL, 2, 0.1, { vol: 0.5 }),
  place: () => { hit(SLAP, { vol: 0.7 }); hit('thud', { vol: 0.42 }); },
  coin: () => { hit('metal', { vol: 0.34, rate: 0.9 }); hit(['coins1', 'coins2'], { vol: 0.42, at: 0.05 }); },
  rent: () => { hit('stamp', { vol: 0.6 }); hit('register', { vol: 0.5, at: 0.08, duck: 800 }); hit('coins1', { vol: 0.45, at: 0.38 }); },
  pay: () => run(CHIP, 4, 0.09, { vol: 0.45 }),
  aimed: () => run('heart', 2, 0.52, { vol: 0.85 }),
  steal: () => { hit('whoosh', { vol: 0.7 }); hit('slide', { vol: 0.4, cut: 0.7, at: 0.06 }); hit(SLAP, { vol: 0.6, at: 0.5 }); },
  robbed: () => { hit('sting', { vol: 0.6, vary: 0, duck: 1200, duckTo: 0.25 }); hit('heart', { vol: 0.8, at: 0.5 }); },
  takeover: () => { hit('subhit', { vol: 0.9, vary: 0, duck: 2200, duckTo: 0.15 }); hit('slam', { vol: 0.8 }); hit('toll', { vol: 0.45, vary: 0, at: 0.25 }); },
  veto: () => { hit('slam', { vol: 1, rate: 0.85, duck: 1400, duckTo: 0.15 }); hit('subhit', { vol: 0.6, vary: 0 }); hit('ratchet', { vol: 0.4, at: 0.1, cut: 0.45 }); hit('clank', { vol: 0.7, rate: 0.85, at: 0.42 }); },
  build: () => { hit('hammer', { vol: 0.5, rate: 0.9 }); hit('thud', { vol: 0.5, at: 0.16 }); },
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  lock: () => { hit('clank', { vol: 0.75, rate: 0.8 }); hit('thud', { vol: 0.6, at: 0.02 }); },
  set: () => { hit('set', { vol: 0.8, vary: 0, duck: 1700, duckTo: 0.25 }); },
  win: () => { hit('subhit', { vol: 0.7, vary: 0 }); hit('win', { vol: 0.95, vary: 0, duck: 3000, duckTo: 0.1 }); hit('coins2', { vol: 0.4, at: 0.6 }); },
  lose: () => { hit('lose', { vol: 0.7, vary: 0, duck: 2600, duckTo: 0.15 }); hit('toll', { vol: 0.4, vary: 0, at: 0.4 }); },
  bad: () => ui('error'),
  tick: () => hit('tick', { vol: 0.4 }),
  pop: () => ui('pop'),
  sheet: () => ui('rustle'),
  slam: () => { hit('slam', { vol: 0.8 }); hit('whoosh', { vol: 0.35 }); },
};

export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
