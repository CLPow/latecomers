import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'rummy-tiles', keys: ['tile1', 'tile2', 'tile3', 'tiles', 'shuffle', 'place', 'pick1', 'pick2', 'pick3', 'soft1', 'soft2', 'soft3', 'swish', 'slide', 'thud', 'chip1', 'chip2', 'chip3', 'stack1', 'stack2', 'bell', 'harpgliss', 'glitter', 'success', 'crowdwin', 'win', 'lose', 'tick'] });

export const sfx = {
  deal: () => { hit('tiles', { vol: 0.6 }); hit('shuffle', { vol: 0.3, at: 0.2 }); },
  lift: () => hit(['pick1', 'pick2', 'pick3'], { vol: 0.4 }),
  drop: () => hit(['tile1', 'tile2', 'tile3'], { vol: 0.6 }),
  good: () => { hit(['tile1', 'tile2'], { vol: 0.6 }); hit('chip1', { vol: 0.3, at: 0.06, rate: 1.2 }); },
  bad: () => hit('thud', { vol: 0.4 }),
  back: () => hit('slide', { vol: 0.35 }),
  sort: () => hit('tiles', { vol: 0.35, rate: 1.2 }),
  play: (n) => run(['tile1', 'tile2', 'tile3', 'place'], Math.min(6, n), 0.07, { vol: 0.65 }),
  shift: (n) => run(['soft1', 'soft2', 'soft3', 'stack1'], Math.min(6, n), 0.08, { vol: 0.4 }),
  draw: (mine) => { hit('slide', { vol: mine ? 0.45 : 0.18 }); if (mine) hit('tile2', { vol: 0.5, at: 0.18 }); },
  turn: () => hit('bell', { vol: 0.35, vary: 0 }),
  last: () => { hit('place', { vol: 1, vary: 0 }); hit('harpgliss', { vol: 0.55, at: 0.25, vary: 0 }); run(['tile1', 'tile2', 'tile3'], 12, 0.09, { vol: 0.4, climb: 0.04, at: 0.2 }); hit('glitter', { vol: 0.4, at: 1.1, vary: 0 }); },
  stuck: () => hit('thud', { vol: 0.6 }),
  tick: () => hit('tick', { vol: 0.4 }),
  tap: () => ui('tap'),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
};
