import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'one-more-step', keys: ['dice1', 'dice2', 'dice3', 'pick1', 'pick2', 'pick3', 'soft1', 'soft2', 'slide', 'rubble', 'thud', 'bell', 'howl', 'success', 'harpgliss', 'crowdwin', 'win', 'lose', 'tick', 'swish', 'set', 'sparkle', 'waxseal', 'night'] });

export const sfx = {
  roll: () => { hit('shake', { vol: 0.2 }); run(['dice1', 'dice2', 'dice3'], 3, 0.09, { vol: 0.7 }); },
  step: (n) => run(['pick1', 'pick2', 'pick3'], n, 0.13, { vol: 0.65, climb: 0.08 }),
  camp: () => { hit('waxseal', { vol: 0.6 }); hit('sparkle', { vol: 0.35, at: 0.12 }); },
  fall: () => { hit('slide', { vol: 0.8 }); hit('rubble', { vol: 0.6, at: 0.1 }); hit('thud', { vol: 0.8, at: 0.45 }); },
  other: () => hit('soft1', { vol: 0.14, max: 2 }),
  day: () => hit('bell', { vol: 0.4, vary: 0 }),
  night: () => hit('howl', { vol: 0.3, vary: 0 }),
  top: (mine) => { hit('harpgliss', { vol: mine ? 0.75 : 0.4, vary: 0 }); hit('success', { vol: mine ? 0.7 : 0.3, at: 0.3 }); },
  tick: () => hit('tick', { vol: 0.4 }), tap: () => ui('tap'),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
};
