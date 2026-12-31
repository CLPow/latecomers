import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'plate-pass', keys: ['clink', 'clinkb', 'place', 'swish', 'slide', 'rwheel', 'whoosh', 'sparkle', 'magic', 'chip1', 'chip2', 'chip3', 'bell', 'gong', 'register', 'pop1', 'pop2', 'win', 'lose', 'crowdwin', 'tick', 'soft1', 'soft2', 'rknob'] });

export const sfx = {
  pick: () => { hit(['clink', 'clinkb'], { vol: 0.5 }); hit('place', { vol: 0.5 }); },
  other: () => hit(['soft1', 'soft2'], { vol: 0.2, max: 3 }),
  tongs: () => hit('rknob', { vol: 0.5 }),
  take: () => { hit('swish', { vol: 0.5 }); hit('place', { vol: 0.6, at: 0.36 }); hit(['clink', 'clinkb'], { vol: 0.4, at: 0.38 }); },
  belt: () => { hit('rwheel', { vol: 0.35, cut: 1.5, max: 1 }); hit('slide', { vol: 0.35 }); },
  come: () => run(['clink', 'clinkb'], 3, 0.09, { vol: 0.16 }),
  set: (n) => { hit('sparkle', { vol: 0.45, vary: 0 }); run(['chip1', 'chip2', 'chip3'], Math.min(6, n), 0.07, { vol: 0.45, climb: 0.06 }); },
  sauce: () => hit('magic', { vol: 0.35 }),
  round: () => { hit('gong', { vol: 0.4, vary: 0 }); hit('bell', { vol: 0.3, at: 0.2 }); },
  bill: (n) => { hit('register', { vol: 0.5 }); run(['chip1', 'chip2', 'chip3'], Math.min(8, Math.ceil(n / 3)), 0.07, { vol: 0.4, at: 0.3, climb: 0.05 }); },
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
