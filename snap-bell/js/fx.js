import { hit, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'snap-bell', keys: ['deskbell', 'bell', 'card1', 'card2', 'card3', 'card4', 'buzzer', 'coins1', 'sparkle', 'crowdlaugh', 'crowdwin', 'win', 'lose', 'tick', 'thud', 'swish', 'riffle', 'success', 'clock'] });

export const sfx = {
  flip: () => hit(['card1', 'card2', 'card3', 'card4'][Math.floor(Math.random() * 4)], { vol: 0.55 }),
  ring: () => { hit('deskbell', { vol: 0.95, vary: 0 }); hit('thud', { vol: 0.4 }); },
  other: () => hit('deskbell', { vol: 0.4, vary: 0 }),
  mine: () => { hit('success', { vol: 0.7, vary: 0 }); hit('riffle', { vol: 0.6, at: 0.15 }); hit('coins1', { vol: 0.35, at: 0.3 }); },
  theirs: () => hit('riffle', { vol: 0.4 }),
  wrong: () => { hit('buzzer', { vol: 0.5, vary: 0 }); hit('crowdlaugh', { vol: 0.25, at: 0.15 }); },
  tick: () => hit('clock', { vol: 0.4 }), tap: () => ui('tap'),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
};
