import { hit, initAudio, ui } from '../../shared/audio.js';

const PAPER = ['card1', 'card2', 'card3', 'card4'];
initAudio({ game: 'velvet-case', keys: [PAPER, 'fan', 'soft1', 'soft2', 'stamp', 'thud', 'scribble', 'swish'] });
export const sfx = {
  page: () => hit('fan', { vol: 0.5 }),
  take: () => { hit(PAPER, { vol: 0.6 }); hit('soft1', { vol: 0.4, at: 0.08 }); },
  place: () => hit('soft2', { vol: 0.5 }),
  show: () => { hit('fan', { vol: 0.45 }); hit('thud', { vol: 0.45, at: 0.22 }); },
  write: () => hit('scribble', { vol: 0.45 }),
  vote: () => hit('stamp', { vol: 0.8, vary: 0 }),
  drop: (i) => hit(PAPER, { vol: 0.7, rate: 0.9 + i * 0.04 }),
  tick: () => hit('soft1', { vol: 0.5 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
