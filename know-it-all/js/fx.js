import { hit, run, initAudio, ui } from '../../shared/audio.js';

const CHIP = ['chip1', 'chip2', 'chip3'];
initAudio({ game: 'know-it-all', keys: [CHIP, 'deskbell', 'pageturn', 'breaker1', 'breaker2', 'lampon', 'clock', 'roll', 'subhit', 'bell', 'sparkle', 'crowdwin', 'crowdlaugh', 'coins1', 'coins2', 'stack1', 'win', 'lose', 'thud', 'heart', 'toll', 'magic', 'riffle', 'rwheel', 'glass'] });
let notch = null;
export const sfx = {
  open: () => { hit('riffle', { vol: 0.5 }); hit('deskbell', { vol: 0.65, at: 0.45, vary: 0 }); },
  cat: () => { hit('pageturn', { vol: 0.7 }); hit('deskbell', { vol: 0.45, at: 0.3, rate: 1.12, vary: 0 }); },
  round: () => { hit('subhit', { vol: 0.6, vary: 0 }); hit('deskbell', { vol: 0.7, at: 0.12, vary: 0 }); hit('crowdwin', { vol: 0.2, at: 0.3 }); },
  ask: () => { hit('pageturn', { vol: 0.5, rate: 1.1 }); },
  lamps: () => { for (let i = 0; i < 4; i++) hit('lampon', { vol: 0.42, at: i * 0.11, rate: 0.92 + i * 0.05 }); },
  pick: () => { hit('lampon', { vol: 0.6, rate: 1.1 }); hit(CHIP, { vol: 0.5, at: 0.04 }); },
  slide(v) { if (v === notch) return; notch = v; hit('rwheel', { vol: 0.4, max: 3 }); },
  other: () => hit(CHIP, { vol: 0.2 }),
  hush: () => { hit('roll', { vol: 0.5, vary: 0, duck: 3000, duckTo: 0.08 }); run('heart', 3, 0.72, { vol: 0.6, at: 0.2 }); },
  dark: (i) => { hit(['breaker1', 'breaker2'], { vol: 0.85, rate: 1 - i * 0.07 }); hit('thud', { vol: 0.4, at: 0.02, rate: 0.8 }); },
  right: () => { hit('subhit', { vol: 0.7, vary: 0 }); hit('deskbell', { vol: 0.8, at: 0.03, vary: 0 }); hit('sparkle', { vol: 0.45, at: 0.1, vary: 0 }); hit('crowdwin', { vol: 0.3, at: 0.2 }); },
  wrong: () => { hit('glass', { vol: 0.35, rate: 0.8 }); hit('thud', { vol: 0.6, rate: 0.75 }); hit('crowdlaugh', { vol: 0.24, at: 0.35 }); },
  only: () => { hit('bell', { vol: 0.6, rate: 1.3, vary: 0 }); hit('crowdwin', { vol: 0.45 }); },
  stake: (n) => { run(CHIP, Math.min(6, 1 + n / 40), 0.06, { vol: 0.5 }); hit('stack1', { vol: 0.5, at: 0.2 }); },
  back: () => { hit(CHIP, { vol: 0.5 }); hit('stack1', { vol: 0.35, at: 0.07 }); },
  coins: () => hit(['coins1', 'coins2'], { vol: 0.5 }),
  out: () => { hit('toll', { vol: 0.75, vary: 0, duck: 2200, duckTo: 0.2 }); },
  risen: () => { hit('magic', { vol: 0.6, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.2 }); },
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.4, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  tap: () => ui('tap'),
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
