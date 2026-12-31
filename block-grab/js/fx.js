import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'block-grab', keys: ['wood1', 'wood2', 'wood3', 'tile1', 'tile2', 'tile3', 'stack1', 'stack2', 'stack3', 'place', 'turn', 'swish', 'thud', 'squeak', 'pick1', 'pick2', 'pick3', 'soft1', 'soft2', 'harpgliss', 'success', 'crowdwin', 'win', 'lose', 'tick', 'bell', 'subhit', 'lampon', 'gong'] });

export const sfx = {
  lift: () => hit(['pick1', 'pick2', 'pick3'], { vol: 0.45 }),
  turn: () => hit('turn', { vol: 0.4, max: 2 }),
  flip: () => hit('swish', { vol: 0.35, max: 2 }),
  snap: () => hit(['tile1', 'tile2', 'tile3'], { vol: 0.22, max: 2 }),
  lock: () => { hit('place', { vol: 0.7 }); hit('soft1', { vol: 0.3, at: 0.04 }); },
  land: (n) => run(['wood1', 'wood2', 'wood3', 'stack1'], Math.min(6, n), 0.07, { vol: 0.6 }),
  mine: () => hit('subhit', { vol: 0.35, vary: 0 }),
  bump: (mine) => { hit('thud', { vol: mine ? 0.8 : 0.35 }); hit('squeak', { vol: mine ? 0.45 : 0.15, at: 0.05 }); },
  go: () => hit('bell', { vol: 0.35, vary: 0 }),
  light: (i) => { hit('lampon', { vol: 0.6, vary: 0 }); hit('harpgliss', { vol: 0.4, rate: 0.85 + i * 0.12, vary: 0 }); },
  full: () => hit('gong', { vol: 0.5, vary: 0 }),
  tick: () => hit('tick', { vol: 0.4 }), tap: () => ui('tap'),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
};
