import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'draw-and-pass', keys: ['pageturn', 'scribble', 'swish', 'whoosh', 'pop1', 'pop2', 'laugh1', 'laugh2', 'heart', 'reveal', 'sparkle', 'stamp', 'crowdlaugh', 'crowdwin', 'win', 'tick', 'soft1', 'soft2', 'soft3', 'splash', 'bell', 'place', 'harpgliss'] });

export const sfx = {
  book: () => { hit('pageturn', { vol: 0.6 }); hit('bell', { vol: 0.2, at: 0.12, vary: 0 }); },
  send: () => { hit('whoosh', { vol: 0.5 }); hit('pageturn', { vol: 0.45, at: 0.08 }); },
  other: () => hit(['soft1', 'soft2', 'soft3'], { vol: 0.2, max: 3 }),
  pen: () => hit('scribble', { vol: 0.12, max: 1, cut: 0.25 }),
  fill: () => hit('splash', { vol: 0.25, max: 1, cut: 0.4 }),
  tap: () => ui('tap'),
  page: (d) => { hit('pageturn', { vol: 0.65 }); if (d) hit('scribble', { vol: 0.4, at: 0.15 }); },
  open: () => { hit('harpgliss', { vol: 0.4, vary: 0 }); hit('pageturn', { vol: 0.6 }); },
  like: (k) => (k === 'laugh' ? hit(['laugh1', 'laugh2'], { vol: 0.22, max: 2, cut: 0.8 }) : k === 'heart' ? hit('heart', { vol: 0.4 }) : hit('sparkle', { vol: 0.35 })),
  crowd: () => hit('crowdlaugh', { vol: 0.35, max: 1 }),
  ready: () => { hit('reveal', { vol: 0.6, vary: 0, duck: 1200 }); hit('stamp', { vol: 0.5, at: 0.1 }); },
  gain: (n) => run(['pop1', 'pop2'], Math.min(6, n), 0.07, { vol: 0.4, climb: 0.07 }),
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
};
