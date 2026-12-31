import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'liars-dice', keys: ['shake', 'dice1', 'dice2', 'dice3', 'wood1', 'wood2', 'wood3', 'thud', 'slam', 'sting', 'reveal', 'subhit', 'drumroll', 'chip1', 'chip2', 'chip3', 'bell', 'gong', 'whoosh', 'lose', 'win', 'crowdwin', 'tick', 'soft1', 'soft2', 'glass', 'knock'] });

export const sfx = {
  shake: () => { hit('shake', { vol: 0.55 }); hit(['dice1', 'dice2', 'dice3'], { vol: 0.6, at: 0.35 }); hit('wood1', { vol: 0.5, at: 0.7 }); },
  peek: () => hit(['wood2', 'wood3'], { vol: 0.35 }),
  claim: () => { hit(['wood1', 'wood2', 'wood3'], { vol: 0.7 }); hit('chip1', { vol: 0.3, at: 0.05 }); },
  theirs: () => hit('knock', { vol: 0.4, max: 2 }),
  call: () => { hit('slam', { vol: 0.95 }); hit('sting', { vol: 0.5, vary: 0, duck: 1600 }); },
  lift: () => { hit('whoosh', { vol: 0.5 }); hit('drumroll', { vol: 0.4, vary: 0, duck: 2600, duckTo: 0.3 }); },
  light: (i) => hit(['chip1', 'chip2', 'chip3'], { vol: 0.5, max: 4, vary: 0, rate: Math.min(1.9, 0.9 + i * 0.05) }),
  truth: () => { hit('bell', { vol: 0.6, vary: 0 }); hit('reveal', { vol: 0.5, vary: 0 }); },
  lie: () => { hit('gong', { vol: 0.45, vary: 0 }); hit('subhit', { vol: 0.5, vary: 0 }); },
  drop: () => { hit('glass', { vol: 0.25 }); hit('thud', { vol: 0.6 }); },
  gain: () => run(['chip1', 'chip2', 'chip3'], 3, 0.08, { vol: 0.45, climb: 0.08 }),
  pick: () => hit('thud', { vol: 0.5 }),
  other: () => hit(['soft1', 'soft2'], { vol: 0.2, max: 3 }),
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
