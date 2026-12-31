import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'room-fleet', keys: ['foghorn', 'splash', 'boomtoy', 'bigboom', 'deep', 'subhit', 'whoosh', 'woosh1', 'woosh2', 'clank', 'metal', 'latch', 'slide', 'place', 'ratchet', 'boatbell', 'soft1', 'soft2', 'tick', 'win', 'lose', 'crowdwin', 'sting', 'chip1', 'chip2', 'chip3'] });

export const sfx = {
  open: () => { hit('foghorn', { vol: 0.5, vary: 0 }); hit('boatbell', { vol: 0.35, at: 0.7, vary: 0 }); },
  round: () => hit('boatbell', { vol: 0.35, vary: 0 }),
  lift: () => hit('slide', { vol: 0.35 }),
  drop: () => hit('place', { vol: 0.55 }),
  turn: () => hit('ratchet', { vol: 0.4 }),
  shuffle: () => { hit('slide', { vol: 0.5 }); hit('place', { vol: 0.4, at: 0.12 }); },
  ready: () => { hit('clank', { vol: 0.5 }); hit('boatbell', { vol: 0.3, at: 0.1 }); },
  aim: () => hit('tick', { vol: 0.25, max: 2 }),
  lock: () => { hit('latch', { vol: 0.7 }); hit('metal', { vol: 0.35, at: 0.05 }); },
  other: () => hit(['soft1', 'soft2'], { vol: 0.2, max: 3 }),
  launch: (n) => { hit('deep', { vol: 0.6 }); run(['woosh1', 'woosh2', 'whoosh'], Math.min(5, n), 0.09, { vol: 0.4 }); },
  miss: () => hit('splash', { vol: 0.45, max: 4 }),
  boom: (q) => { hit('boomtoy', { vol: 0.5 + 0.12 * Math.min(3, q), max: 4 }); hit('subhit', { vol: 0.3, max: 2 }); },
  mine: () => { hit('bigboom', { vol: 0.7, max: 2 }); hit('sting', { vol: 0.4, vary: 0 }); },
  sink: () => { hit('bigboom', { vol: 0.9 }); hit('foghorn', { vol: 0.35, at: 0.35, rate: 0.7, vary: 0 }); },
  gain: (n) => run(['chip1', 'chip2', 'chip3'], Math.min(5, n), 0.08, { vol: 0.45, climb: 0.06 }),
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
