import { hit, run, initAudio, ui } from '../../shared/audio.js';

const GRAIN = ['rtune1', 'rtune2', 'rtune3', 'rtune4'];
const SWITCH = ['rswitch1', 'rswitch2'];
initAudio({ game: 'fine-tuning', keys: [GRAIN, SWITCH, 'rwheel', 'rknob', 'rlock', 'rstatic', 'rhum', 'drumroll', 'sting', 'sparkle', 'bell', 'thud', 'slam', 'subhit', 'crowdwin', 'crowdlaugh', 'win', 'lose', 'turn', 'heart', 'chip1', 'chip2', 'chip3', 'tick', 'magic', 'coins1'] });

let lastGrain = 0;
let lastNotch = null;
export const sfx = {
  dial(v) {
    const notch = Math.round(v / 2);
    if (notch === lastNotch) return;
    lastNotch = notch;
    hit('rwheel', { vol: 0.5, rate: 0.9 + v / 400, max: 3 });
    const now = performance.now();
    if (now - lastGrain > 190) { lastGrain = now; hit(GRAIN, { vol: 0.17, rate: 0.72 + v / 170, vary: 0.02, cut: 0.34, max: 2 }); }
  },
  lock: () => { hit('rknob', { vol: 0.7 }); hit(SWITCH, { vol: 0.6, at: 0.05 }); },
  unlock: () => hit(SWITCH, { vol: 0.45, rate: 0.85 }),
  other: () => hit(SWITCH, { vol: 0.24, rate: 1.15 }),
  clue: () => { hit(SWITCH, { vol: 0.6 }); hit('rstatic', { vol: 0.3, at: 0.06, cut: 0.45, vary: 0.03 }); hit('turn', { vol: 0.45, at: 0.4, vary: 0 }); },
  onair: () => { hit(SWITCH, { vol: 0.7 }); hit('rhum', { vol: 0.32, at: 0.08, vary: 0 }); hit('rlock', { vol: 0.34, at: 0.5, vary: 0 }); },
  needle: (i, v) => hit(['chip1', 'chip2', 'chip3'], { vol: 0.4, at: i * 0.07, rate: 0.85 + v / 260 }),
  sweep: () => { hit('rlock', { vol: 0.6, vary: 0, duck: 2600, duckTo: 0.18 }); hit('rhum', { vol: 0.35, vary: 0 }); run('heart', 2, 0.6, { vol: 0.5, at: 0.15 }); },
  dead: () => { hit('subhit', { vol: 0.75, vary: 0 }); hit('bell', { vol: 0.6, at: 0.03, rate: 1.25, vary: 0 }); hit('sparkle', { vol: 0.5, at: 0.12, vary: 0 }); hit('crowdwin', { vol: 0.32, at: 0.3 }); },
  good: () => { hit('bell', { vol: 0.45, rate: 1.05, vary: 0 }); hit('magic', { vol: 0.35, at: 0.08, vary: 0 }); },
  miss: () => { hit('rstatic', { vol: 0.45, cut: 0.7 }); hit('thud', { vol: 0.5, at: 0.1, rate: 0.8 }); hit('crowdlaugh', { vol: 0.24, at: 0.5 }); },
  points: (n) => run(['chip1', 'chip2', 'chip3'], n, 0.09, { vol: 0.45, climb: 0.06 }),
  staticRole: () => { hit('rstatic', { vol: 0.6 }); hit('sting', { vol: 0.6, at: 0.3, vary: 0, duck: 1500 }); },
  talk: () => { hit('rstatic', { vol: 0.5 }); hit('sting', { vol: 0.45, at: 0.2, vary: 0 }); },
  caught: () => { hit('slam', { vol: 0.8 }); hit('sting', { vol: 0.6, vary: 0, duck: 1300 }); },
  tick: () => hit('tick', { vol: 0.4 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
