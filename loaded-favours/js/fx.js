import { hit, run, initAudio, ui } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const CARD = ['card1', 'card2', 'card3', 'card4'];
const CHIP = ['chip1', 'chip2', 'chip3'];
initAudio({ game: 'loaded-favours', keys: [DEAL, CARD, CHIP, 'coins1', 'coins2', 'stack1', 'stack2', 'register', 'clink', 'slamdoor', 'latch', 'riffle', 'fan', 'swish', 'slam', 'subhit', 'thud', 'gavel', 'sting', 'reveal', 'drumroll', 'heart', 'turn', 'scribble', 'waxseal', 'stamp', 'pageturn', 'knock', 'soft1', 'soft2', 'whoosh', 'win', 'lose', 'crowdwin', 'crowdlaugh', 'harpgliss', 'toll', 'clock', 'bigboom', 'deskbell', 'creak'] });
export const sfx = {
  deal: (n) => { hit('riffle', { vol: 0.6 }); run(DEAL, Math.min(10, n), 0.07, { vol: 0.45, at: 0.5 }); },
  tap: () => hit(CARD, { vol: 0.24, rate: 1.2, cut: 0.12 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0 }),
  act: {
    wages: (pan) => hit(CHIP, { vol: 0.55, pan }),
    tips: (pan) => { hit('clink', { vol: 0.5, pan }); hit(CHIP, { vol: 0.5, at: 0.18, pan }); },
    cashier: (pan) => { hit('register', { vol: 0.6, pan }); hit('deskbell', { vol: 0.25, at: 0.1, vary: 0 }); },
    singer: (pan) => { hit('harpgliss', { vol: 0.4, pan, vary: 0 }); },
    dealer: (pan) => hit('fan', { vol: 0.6, pan }),
    doorman: (pan) => { hit('latch', { vol: 0.6, pan }); hit('creak', { vol: 0.35, at: 0.1, pan }); },
    fixer: (pan) => { hit('knock', { vol: 0.8, pan, vary: 0, duck: 1300, duckTo: 0.2 }); },
    favour: (pan) => { hit('toll', { vol: 0.6, vary: 0, duck: 1800, duckTo: 0.15 }); hit('thud', { vol: 0.5, at: 0.05, pan }); },
  },
  block: (pan) => { hit('slamdoor', { vol: 0.75, pan, vary: 0 }); hit('subhit', { vol: 0.35, at: 0.02 }); },
  stopped: () => hit('latch', { vol: 0.5 }),
  call: () => { hit('slam', { vol: 0.9, vary: 0, duck: 3000, duckTo: 0.06 }); hit('subhit', { vol: 0.6, vary: 0 }); hit('drumroll', { vol: 0.34, at: 0.35, cut: 1.35, vary: 0 }); },
  truth: () => { hit('swish', { vol: 0.5 }); hit('reveal', { vol: 0.75, at: 0.05, vary: 0 }); hit('thud', { vol: 0.4, at: 0.08 }); },
  lie: () => { hit('stamp', { vol: 0.9, vary: 0 }); hit('sting', { vol: 0.55, at: 0.08, vary: 0 }); hit('crowdlaugh', { vol: 0.28, at: 0.3 }); },
  lose: (pan) => { hit(CARD, { vol: 0.6, pan }); hit('thud', { vol: 0.5, at: 0.12, pan }); },
  out: () => { hit('slamdoor', { vol: 0.7, at: 0.25, vary: 0 }); hit('bigboom', { vol: 0.4, at: 0.3 }); },
  owe: () => { hit('scribble', { vol: 0.7 }); hit('waxseal', { vol: 0.7, at: 0.75 }); },
  iou: () => { hit('pageturn', { vol: 0.6 }); hit('stamp', { vol: 0.85, at: 0.3, vary: 0 }); },
  pay: (n) => { run(CHIP, Math.min(5, n + 1), 0.08, { vol: 0.5, at: 0.35 }); hit(['stack1', 'stack2'], { vol: 0.4, at: 0.6 }); },
  swap: () => { hit('fan', { vol: 0.5 }); run(DEAL, 2, 0.09, { vol: 0.45, at: 0.2 }); },
  shown: () => { run(DEAL, 7, 0.04, { vol: 0.5 }); hit('slam', { vol: 0.5, at: 0.28 }); },
  final: () => { hit('gavel', { vol: 0.8, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.3 }); },
  bet: () => hit(CHIP, { vol: 0.5 }),
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.7 }); },
  lost: () => hit('lose', { vol: 0.7, vary: 0 }),
  round: () => { hit('coins2', { vol: 0.7 }); hit('crowdwin', { vol: 0.4, at: 0.25 }); },
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
