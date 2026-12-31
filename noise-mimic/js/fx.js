import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'noise-mimic', keys: ['bell', 'pop1', 'pop2', 'reveal', 'stamp', 'crowdlaugh', 'crowdwin', 'win', 'lose', 'tick', 'soft1', 'soft2', 'chip1', 'chip2', 'chip3', 'swish', 'place', 'click'] });

export const sfx = {
  go: () => hit('click', { vol: 0.5, vary: 0 }),
  sent: () => { hit('swish', { vol: 0.5 }); hit('place', { vol: 0.5, at: 0.12 }); },
  other: () => hit(['soft1', 'soft2'], { vol: 0.16, max: 3 }),
  best: () => hit('pop1', { vol: 0.5 }),
  worst: () => hit('pop2', { vol: 0.5, rate: 0.7 }),
  open: () => hit('bell', { vol: 0.35, vary: 0 }),
  show: () => { hit('reveal', { vol: 0.6, vary: 0 }); hit('crowdwin', { vol: 0.3, at: 0.2 }); },
  gain: (n) => run(['chip1', 'chip2', 'chip3'], Math.min(7, n), 0.07, { vol: 0.45, climb: 0.05 }),
  laugh: () => hit('crowdlaugh', { vol: 0.35, max: 1 }),
  tick: () => hit('tick', { vol: 0.35 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
