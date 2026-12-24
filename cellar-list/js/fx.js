import { hit, initAudio, ui } from '../../shared/audio.js';

const CARD = ['card1', 'card2', 'card3', 'card4'];
const CORK = ['corkpop', 'corkpop2'];
const CHALK = ['chalk1', 'chalk2', 'chalk3'];
initAudio({ game: 'cellar-list', keys: [CARD, CORK, CHALK, 'winepour', 'bottlesmash', 'clinkb', 'creak', 'splash', 'thud', 'soft1', 'soft2', 'heart', 'deep', 'subhit', 'turn', 'fan', 'win', 'lose', 'crowdwin', 'sting', 'clock', 'glass'] });
export const sfx = {
  open: () => { hit('creak', { vol: 0.8, vary: 0 }); hit('fan', { vol: 0.5, at: 0.7 }); },
  mark: () => hit(CHALK, { vol: 0.5, rate: 1.15 }),
  pick: () => hit(CARD, { vol: 0.25, rate: 1.2 }),
  clue: () => { [0, 0.14, 0.27, 0.42].forEach((at, i) => hit(CHALK, { vol: 0.6, at, rate: 0.95 + i * 0.05 })); hit('clinkb', { vol: 0.35, at: 0.65 }); },
  lock: () => hit('heart', { vol: 0.6, vary: 0 }),
  good: (n) => { hit(CORK, { vol: 0.85 }); hit('winepour', { vol: 0.55, at: 0.22, rate: 1 + Math.min(n, 5) * 0.04, vary: 0 }); if (n > 2) hit('clinkb', { vol: 0.5, at: 0.7 }); },
  meh: () => { hit('thud', { vol: 0.6 }); hit('soft1', { vol: 0.5, at: 0.05 }); },
  theirs: () => { hit(CORK, { vol: 0.6, rate: 0.75 }); hit('thud', { vol: 0.6, at: 0.1 }); },
  trap: () => { hit('deep', { vol: 0.7, vary: 0, duck: 3400, duckTo: 0.05 }); hit('bottlesmash', { vol: 1, at: 0.75, vary: 0 }); hit('subhit', { vol: 0.7, at: 0.75, vary: 0 }); hit('splash', { vol: 0.4, at: 0.85 }); hit('sting', { vol: 0.5, at: 1.3, vary: 0 }); },
  pop: (i) => hit(CORK, { vol: 0.6, rate: 0.9 + i * 0.05 }),
  decant: () => hit('winepour', { vol: 0.8, vary: 0 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0 }),
  stop: () => hit('soft2', { vol: 0.5 }),
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
