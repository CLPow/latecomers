import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'look-busy', keys: ['rlock', 'creak', 'latch', 'slamdoor', 'knock', 'sting', 'subhit', 'bell', 'sparkle', 'crowdlaugh', 'crowdwin', 'win', 'lose', 'tick', 'heart', 'pageturn', 'stamp', 'swish', 'meow1', 'squeak', 'deskbell', 'chip1', 'chip2', 'chip3', 'thud', 'card1', 'laugh1'] });

export const sfx = {
  pick: (c) => { if (c === 'work') hit('stamp', { vol: 0.6 }); else if (c === 'slack') hit('squeak', { vol: 0.4 }); else hit('card1', { vol: 0.7 }); hit('pageturn', { vol: 0.3, at: 0.05 }); },
  undo: () => hit('swish', { vol: 0.4 }),
  other: () => hit('pageturn', { vol: 0.16, max: 2 }),
  hour: () => hit('deskbell', { vol: 0.35, vary: 0 }),
  handle: () => { hit('rlock', { vol: 0.7, vary: 0, duck: 2600, duckTo: 0.12 }); run('heart', 2, 0.55, { vol: 0.5, at: 0.1 }); hit('latch', { vol: 0.6, at: 0.95 }); },
  open: () => hit('creak', { vol: 0.75, vary: 0 }),
  boss: () => { hit('slamdoor', { vol: 0.8 }); hit('subhit', { vol: 0.7, vary: 0 }); hit('sting', { vol: 0.65, at: 0.05, vary: 0, duck: 1200 }); },
  calm: (who) => { hit(who === 'cat' ? 'meow1' : who === 'empty' ? 'swish' : 'bell', { vol: 0.5 }); hit('sparkle', { vol: 0.4, at: 0.2, vary: 0 }); },
  gain: (n) => run(['chip1', 'chip2', 'chip3'], Math.min(6, n), 0.07, { vol: 0.45, climb: 0.06 }),
  caught: () => { hit('stamp', { vol: 0.9 }); hit('thud', { vol: 0.6, at: 0.03 }); hit('crowdlaugh', { vol: 0.3, at: 0.35 }); },
  room: (boss) => hit(boss ? 'crowdlaugh' : 'laugh1', { vol: 0.24 }),
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
