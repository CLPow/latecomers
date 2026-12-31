import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'crazy-court', keys: ['gavel', 'judge', 'slam', 'stamp', 'thud', 'pageturn', 'crowdlaugh', 'crowdwin', 'laugh1', 'laugh2', 'sting', 'drumroll', 'reveal', 'win', 'lose', 'tick', 'bell', 'whoosh', 'buzzer', 'subhit', 'chip1', 'chip2', 'chip3', 'soft1', 'soft2', 'swish'] });

export const sfx = {
  open: () => { hit('gavel', { vol: 0.8, vary: 0 }); hit('gavel', { vol: 0.8, at: 0.28, vary: 0 }); hit('pageturn', { vol: 0.4, at: 0.5 }); },
  up: () => { hit('bell', { vol: 0.35, vary: 0 }); hit('whoosh', { vol: 0.3 }); },
  card: () => { hit('slam', { vol: 0.8 }); hit('thud', { vol: 0.5, at: 0.02 }); },
  say: () => hit(['soft1', 'soft2'], { vol: 0.3 }),
  object: () => { hit('slam', { vol: 1 }); hit('sting', { vol: 0.6, vary: 0, duck: 1200 }); },
  laugh: () => hit(['laugh1', 'laugh2'], { vol: 0.22, max: 3, cut: 0.9 }),
  gasp: () => hit('sting', { vol: 0.2, max: 1, rate: 1.4 }),
  boo: () => hit('buzzer', { vol: 0.14, max: 1, rate: 0.6, cut: 0.5 }),
  crowd: () => hit('crowdlaugh', { vol: 0.4, max: 1 }),
  vote: () => hit('stamp', { vol: 0.55 }),
  other: () => hit(['soft1', 'soft2'], { vol: 0.2, max: 3 }),
  roll: () => hit('drumroll', { vol: 0.55, vary: 0, duck: 2600, duckTo: 0.25 }),
  gavel: () => { hit('gavel', { vol: 1, vary: 0 }); hit('subhit', { vol: 0.5, at: 0.02, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.35 }); },
  gain: (n) => run(['chip1', 'chip2', 'chip3'], Math.min(5, n), 0.08, { vol: 0.45, climb: 0.06 }),
  twist: () => { hit('reveal', { vol: 0.6, vary: 0 }); hit('whoosh', { vol: 0.4 }); },
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
