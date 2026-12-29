import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'who-buys-tea', keys: ['clink', 'clinkb', 'glass', 'winepour', 'splash', 'swish', 'card1', 'card2', 'drumroll', 'deskbell', 'bell', 'freeze', 'sting', 'crowdlaugh', 'crowdwin', 'party', 'pop1', 'pop2', 'register', 'heart', 'tick', 'sparkle', 'wood1', 'wood2', 'wood3', 'roll'] });

export const sfx = {
  take: () => { hit('clink', { vol: 0.6 }); hit('pop1', { vol: 0.3, at: 0.04 }); },
  other: () => hit('clinkb', { vol: 0.2, max: 3 }),
  straw: () => hit('card1', { vol: 0.6 }), swap: () => { hit('swish', { vol: 0.5 }); hit('card2', { vol: 0.4, at: 0.1 }); },
  drum: () => hit('drumroll', { vol: 0.55, vary: 0, duck: 2600, duckTo: 0.15 }),
  go: () => hit('deskbell', { vol: 0.7, vary: 0 }), hoof: () => run(['wood1', 'wood2', 'wood3'], 3, 0.11, { vol: 0.16 }), lead: () => hit('bell', { vol: 0.25 }), cheer: () => hit('pop2', { vol: 0.4 }),
  pour: () => hit('winepour', { vol: 0.7, vary: 0 }), stop: () => hit('glass', { vol: 0.6 }), spill: () => { hit('splash', { vol: 0.8 }); hit('crowdlaugh', { vol: 0.3, at: 0.2 }); }, perfect: () => hit('sparkle', { vol: 0.7, vary: 0 }),
  hot: () => hit('pop1', { vol: 0.35, max: 3 }), cold: () => { hit('freeze', { vol: 0.75 }); hit('sting', { vol: 0.6, at: 0.05, vary: 0 }); },
  paid: (me) => { hit('register', { vol: 0.8, at: 0.2, vary: 0 }); hit(me ? 'crowdlaugh' : 'crowdwin', { vol: 0.6, at: 0.4 }); },
  tick: () => hit('tick', { vol: 0.4 }), tap: () => ui('tap'),
};
