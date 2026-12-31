import { hit, run, initAudio, ui } from '../../shared/audio.js';

initAudio({ game: 'red-wire', keys: ['tick', 'clock', 'heart', 'click', 'latch', 'ratchet', 'rswitch1', 'rswitch2', 'metal', 'clank', 'pageturn', 'soft1', 'soft2', 'success', 'buzzer', 'glass', 'pick1', 'pick2', 'drumroll', 'win', 'lose', 'crowdwin', 'bigboom', 'rubble', 'crowdlaugh', 'sparkle', 'deskbell', 'zap', 'lampon', 'waxseal'] });

export const sfx = {
  start: () => { hit('lampon', { vol: 0.6, vary: 0 }); hit('clock', { vol: 0.5, at: 0.3, vary: 0 }); },
  tick: (v = 0.14) => hit('tick', { vol: v, max: 2 }),
  beat: (v = 0.5) => { hit('heart', { vol: v, max: 2, vary: 0 }); hit('tick', { vol: v * 0.7 }); },
  tap: () => ui('tap'),
  flip: () => hit(['rswitch1', 'rswitch2'], { vol: 0.5 }),
  wind: () => hit('ratchet', { vol: 0.4, max: 3 }),
  press: () => hit('latch', { vol: 0.5 }),
  page: () => hit('pageturn', { vol: 0.45 }),
  read: () => hit(['soft1', 'soft2'], { vol: 0.4 }),
  fix: () => { hit('clank', { vol: 0.5 }); hit('success', { vol: 0.6, at: 0.08, vary: 0 }); },
  crack: () => { hit('zap', { vol: 0.55 }); hit('glass', { vol: 0.5, at: 0.05 }); hit('buzzer', { vol: 0.35, vary: 0 }); },
  seal: () => { hit('waxseal', { vol: 0.8, vary: 0 }); hit('drumroll', { vol: 0.4, at: 0.2, vary: 0 }); },
  snip: () => { hit('pick1', { vol: 0.9, rate: 1.2, vary: 0 }); hit('metal', { vol: 0.4, at: 0.03 }); },
  safe: () => { hit('win', { vol: 0.9, vary: 0 }); hit('crowdwin', { vol: 0.45, at: 0.4 }); hit('sparkle', { vol: 0.5, at: 0.2 }); },
  boom: () => { hit('bigboom', { vol: 1 }); hit('rubble', { vol: 0.5, at: 0.5 }); hit('crowdlaugh', { vol: 0.35, at: 1.4 }); },
  far: (good) => (good ? hit('deskbell', { vol: 0.5, vary: 0 }) : hit('bigboom', { vol: 0.3, rate: 0.8 })),
  ready: () => hit('latch', { vol: 0.6 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  count: (n) => run(['pick1', 'pick2'], n, 0.1, { vol: 0.3 }),
};
