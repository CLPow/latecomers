import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'lift-panic', keys: ['deskbell', 'bell', 'coins1', 'coins2', 'chip1', 'chip2', 'chip3', 'metal', 'clank', 'hiss', 'lampout', 'ratchet', 'creak', 'bigboom', 'rubble', 'subhit', 'crowdlaugh', 'crowdwin', 'win', 'lose', 'tick', 'heart', 'swish', 'latch', 'press', 'sparkle', 'shake', 'thud'] });

const W = { cable: 'metal', smoke: 'hiss', flicker: 'lampout', rattle: 'ratchet' };
export const sfx = {
  up: () => { hit('creak', { vol: 0.3 }); hit('deskbell', { vol: 0.45, at: 0.45, vary: 0 }); },
  loot: () => { hit('coins1', { vol: 0.55 }); hit('sparkle', { vol: 0.3, at: 0.12 }); },
  warn: (w) => { hit(W[w], { vol: 0.8 }); hit('subhit', { vol: 0.55, vary: 0 }); run('heart', 2, 0.5, { vol: 0.5, at: 0.3 }); },
  stay: () => hit('press', { vol: 0.7 }),
  off: () => { hit('latch', { vol: 0.7 }); hit('swish', { vol: 0.3, at: 0.05 }); },
  other: () => hit('press', { vol: 0.14, max: 2 }),
  out: () => hit('bell', { vol: 0.5 }),
  gain: (n) => run(['chip1', 'chip2', 'chip3'], Math.min(9, n), 0.06, { vol: 0.45, climb: 0.05 }),
  dark: () => hit('lampout', { vol: 0.9, vary: 0, duck: 3000, duckTo: 0.02 }),
  fall: () => { hit('metal', { vol: 0.7 }); hit('bigboom', { vol: 0.95, at: 0.55, vary: 0 }); hit('rubble', { vol: 0.6, at: 0.7 }); },
  safe: () => hit('crowdlaugh', { vol: 0.35, at: 1.5 }),
  shake: () => { hit('shake', { vol: 0.5 }); hit('clank', { vol: 0.35, at: 0.1 }); },
  undo: () => hit('swish', { vol: 0.4 }), tick: () => hit('tick', { vol: 0.4 }), tap: () => ui('tap'),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
};
