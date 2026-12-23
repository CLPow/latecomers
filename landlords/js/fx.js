import { hit, run, initAudio, ui } from '../../shared/audio.js';
import { note } from '../../shared/paper.js';
import { stream, calmFx } from '../../shared/juice.js';

export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const WOOD = ['wood1', 'wood2', 'wood3'];
const CHIP = ['chip1', 'chip2', 'chip3', 'stack1', 'stack2'];
const DICE = ['dice1', 'dice2', 'dice3'];
initAudio({ game: 'landlords', keys: [DEAL, WOOD, CHIP, DICE, 'shake', 'thud', 'coins1', 'coins2', 'stamp', 'register', 'flick', 'jail', 'sting', 'win', 'crowdwin', 'lose', 'turn', 'tick', 'bell', 'gavel', 'hammer', 'glitter', 'woosh1', 'woosh2', 'pop2', 'jackpot', 'payout', 'slam', 'rubble', 'boomtoy', 'magic', 'buzzer'] });

export const sfx = {
  pop: () => ui('pop'),
  shake: () => hit('shake', { vol: 0.55, cut: 0.4 }),
  dice: () => { hit(DICE, { vol: 0.95 }); hit('thud', { vol: 0.4, rate: 1.3 }); hit(DICE, { vol: 0.55, at: 0.13, rate: 1.12 }); },
  hop: (k = 0) => hit(WOOD, { vol: 0.4, rate: 1.15 + Math.min(k, 12) * 0.03, vary: 0.05 }),
  land: () => { hit('thud', { vol: 0.6 }); hit(WOOD, { vol: 0.4 }); },
  coin: () => hit(['coins1', 'coins2'], { vol: 0.42, max: 4 }),
  buy: () => { hit('slam', { vol: 0.6 }); hit('stamp', { vol: 0.7 }); hit('register', { vol: 0.55, at: 0.16, duck: 1000 }); },
  settle: () => { hit(WOOD, { vol: 0.6 }); hit('glitter', { vol: 0.3 }); },
  card: () => { hit(DEAL, { vol: 0.55 }); hit('flick', { vol: 0.5, at: 0.12 }); },
  siren: () => hit('sting', { vol: 0.5, vary: 0 }),
  jail: () => hit('jail', { vol: 0.95, duck: 1800, duckTo: 0.2 }),
  fanfare: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 0.7 }); },
  set: () => { hit('success', { vol: 0.8, vary: 0 }); hit('glitter', { vol: 0.5, at: 0.15 }); hit('crowdwin', { vol: 0.35, at: 0.3 }); },
  fail: () => hit('lose', { vol: 0.7, vary: 0, duck: 2200 }),
  wreck: () => { hit('boomtoy', { vol: 0.9, duck: 1800, duckTo: 0.2 }); hit('rubble', { vol: 0.8, at: 0.12 }); hit('lose', { vol: 0.55, vary: 0, at: 0.5 }); },
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  tick: () => hit('tick', { vol: 0.35 }),
  bid: () => { hit(CHIP, { vol: 0.65 }); hit('bell', { vol: 0.25, rate: 1.2 }); },
  sold: () => { hit('gavel', { vol: 0.95, duck: 900 }); hit('coins1', { vol: 0.45, at: 0.3 }); },
  gavel: () => run('gavel', 2, 0.18, { vol: 0.6 }),
  build: () => { hit('slam', { vol: 0.5 }); run(['hammer'], 3, 0.13, { vol: 0.7 }); hit('glitter', { vol: 0.3, at: 0.45 }); },
  tower: () => { hit('slam', { vol: 0.9 }); hit('boomtoy', { vol: 0.35 }); hit('success', { vol: 0.5, vary: 0, at: 0.25 }); },
  rubble: () => hit('rubble', { vol: 0.5 }),
  whoosh: () => hit(['woosh1', 'woosh2'], { vol: 0.5 }),
  magic: () => hit('magic', { vol: 0.55 }),
  wrong: () => hit('buzzer', { vol: 0.5 }),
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
