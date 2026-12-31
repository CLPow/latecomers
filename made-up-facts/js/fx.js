import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'made-up-facts', keys: ['stamp', 'pageturn', 'scribble', 'reveal', 'drumroll', 'sparkle', 'crowdlaugh', 'crowdwin', 'win', 'lose', 'tick', 'heart', 'swish', 'card1', 'card2', 'card3', 'place', 'chip1', 'chip2', 'chip3', 'laugh1', 'thud', 'bell', 'sting', 'success'] });

export const sfx = {
  fact: () => { hit('pageturn', { vol: 0.55 }); hit('bell', { vol: 0.25, at: 0.1, vary: 0 }); },
  send: () => { hit('scribble', { vol: 0.5 }); hit('place', { vol: 0.55, at: 0.16 }); },
  edit: () => hit('swish', { vol: 0.4 }),
  other: () => hit(['card1', 'card2', 'card3'], { vol: 0.22, max: 3 }),
  deal: (n) => run(['card1', 'card2', 'card3'], Math.min(9, n), 0.08, { vol: 0.45 }),
  pick: () => hit('place', { vol: 0.6 }),
  roll: () => hit('drumroll', { vol: 0.5, vary: 0, duck: 1700, duckTo: 0.25 }),
  fake: (i, hot) => { hit('stamp', { vol: 0.95, rate: 1 - Math.min(5, i) * 0.03 }); hit('thud', { vol: 0.4, at: 0.02 }); if (hot) hit('crowdlaugh', { vol: 0.34, at: 0.15, max: 2 }); },
  truth: (ok) => { hit('reveal', { vol: 0.7, vary: 0, duck: 1300 }); hit('sparkle', { vol: 0.5, at: 0.12, vary: 0 }); if (ok) hit('success', { vol: 0.5, at: 0.35, vary: 0 }); },
  gain: (n) => run(['chip1', 'chip2', 'chip3'], Math.min(7, n), 0.07, { vol: 0.45, climb: 0.06 }),
  laugh: () => hit('laugh1', { vol: 0.2, max: 2, cut: 0.7 }),
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
