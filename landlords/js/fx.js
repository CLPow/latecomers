import { hit, run, initAudio, ui } from '../../shared/audio.js';
import { note } from '../../shared/paper.js';
import { stream, calmFx } from '../../shared/juice.js';

export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const WOOD = ['wood1', 'wood2', 'wood3'];
const CHIP = ['chip1', 'chip2', 'chip3', 'stack1', 'stack2'];
const DICE = ['dice1', 'dice2', 'dice3'];
initAudio({ game: 'landlords', keys: [DEAL, WOOD, CHIP, DICE, 'shake', 'thud', 'coins1', 'coins2', 'stamp', 'register', 'flick', 'jail', 'sting', 'win', 'lose', 'turn', 'tick', 'bell', 'gavel', 'hammer', 'whoosh', 'pop2', 'jackpot', 'payout', 'slam', 'rubble', 'bigboom', 'reveal', 'success', 'buzzer', 'heart', 'toll', 'subhit', 'metal', 'clank'] });

export const sfx = {
  pop: () => ui('pop'),
  shake: () => hit('shake', { vol: 0.55, cut: 0.4 }),
  dice: () => { hit(DICE, { vol: 0.95 }); hit('thud', { vol: 0.5 }); hit(DICE, { vol: 0.55, at: 0.14, rate: 0.94 }); },
  hop: (k = 0) => hit(WOOD, { vol: 0.4, rate: 0.92 + Math.min(k, 12) * 0.012, vary: 0.04 }),
  land: () => { hit('thud', { vol: 0.75 }); hit('metal', { vol: 0.22, rate: 0.85, at: 0.03 }); },
  coin: () => hit(['coins1', 'coins2'], { vol: 0.42, max: 4 }),
  buy: () => { hit('slam', { vol: 0.65 }); hit('stamp', { vol: 0.85, at: 0.04 }); hit('register', { vol: 0.5, at: 0.24, duck: 1000 }); },
  settle: () => { hit('thud', { vol: 0.55 }); hit(WOOD, { vol: 0.4 }); },
  card: () => { hit(DEAL, { vol: 0.55 }); hit('reveal', { vol: 0.28, vary: 0, at: 0.14 }); },
  siren: () => hit('sting', { vol: 0.5, vary: 0 }),
  jail: () => { hit('jail', { vol: 0.95, duck: 1800, duckTo: 0.2 }); hit('subhit', { vol: 0.5, vary: 0 }); },
  fanfare: () => { hit('subhit', { vol: 0.6, vary: 0 }); hit('win', { vol: 0.95, vary: 0, duck: 3000, duckTo: 0.1 }); },
  set: () => { hit('success', { vol: 0.8, vary: 0, duck: 1400 }); hit('clank', { vol: 0.5, rate: 0.85, at: 0.1 }); },
  fail: () => hit('lose', { vol: 0.7, vary: 0, duck: 2200 }),
  fall: () => { hit('whoosh', { vol: 0.8, rate: 0.7, vary: 0 }); run('heart', 2, 0.42, { vol: 0.7 }); },
  wreck: () => { hit('subhit', { vol: 1, vary: 0, duck: 4200, duckTo: 0.08 }); hit('bigboom', { vol: 0.6 }); hit('rubble', { vol: 0.75, at: 0.2 }); run('toll', 2, 1.5, { vol: 0.5, vary: 0, at: 0.5 }); },
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  tick: () => hit('tick', { vol: 0.4 }),
  heart: () => hit('heart', { vol: 0.8 }),
  bid: () => { hit(CHIP, { vol: 0.65 }); hit('metal', { vol: 0.25, at: 0.04 }); },
  sold: () => { hit('gavel', { vol: 1, duck: 900 }); hit('thud', { vol: 0.5 }); hit('coins1', { vol: 0.45, at: 0.34 }); },
  gavel: () => run('gavel', 2, 0.24, { vol: 0.65 }),
  build: () => { hit('hammer', { vol: 0.6, rate: 0.9 }); hit('thud', { vol: 0.6, at: 0.18 }); hit('metal', { vol: 0.25, at: 0.36 }); },
  tower: () => { hit('subhit', { vol: 0.7, vary: 0 }); hit('slam', { vol: 0.8 }); hit('success', { vol: 0.45, vary: 0, at: 0.3 }); },
  rubble: () => hit('rubble', { vol: 0.5 }),
  whoosh: () => hit('whoosh', { vol: 0.5 }),
  magic: () => hit('reveal', { vol: 0.45, vary: 0 }),
  wrong: () => hit('buzzer', { vol: 0.4 }),
  chat: () => hit('pop2', { vol: 0.3 }),
  jackpot: () => { hit('jackpot', { vol: 0.85, vary: 0, duck: 2000, duckTo: 0.2 }); hit('payout', { vol: 0.35 }); run(['coins1', 'coins2'], 5, 0.16, { vol: 0.5, at: 0.2 }); },
};

export const center = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

export function coins(a, b, n = 6, onHit) {
  if (!a || !b) return Promise.resolve();
  let last = 0;
  return stream(a, b, { n, dur: 520, gap: 45, size: 17, onHit: (i, end) => {
    const now = performance.now();
    if (now - last > 70) { last = now; sfx.coin(); }
    onHit?.(i, end);
  } });
}

export function nudge(el) {
  if (!el?.animate || calmFx()) return;
  el.animate([{ translate: '0 0' }, { translate: '-9px 0' }, { translate: '8px 0' }, { translate: '-5px 0' }, { translate: '0 0' }], 320);
}

export function toast(msg, kind = '') {
  note(msg);
  const last = document.querySelector('.pp-toasts')?.lastElementChild;
  if (last && kind) last.classList.add(kind);
  return last;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
