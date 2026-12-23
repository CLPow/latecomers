import { hit, run, initAudio, ui } from '../../shared/audio.js';
import { calmFx } from '../../shared/juice.js';

export const calm = calmFx;

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const LAUGH = ['laugh1', 'laugh2'];
initAudio({ game: 'mean-meme-card-club', keys: [DEAL, SLAP, LAUGH, 'pop2', 'woosh1', 'woosh2', 'whoosh', 'thud', 'slam', 'subhit', 'tick', 'turn', 'judge', 'gavel', 'drumroll', 'stamp', 'reveal', 'win', 'riffle', 'shuffle', 'clink', 'swish', 'toll'] });

export const sfx = {
  deal: () => { hit('riffle', { vol: 0.4 }); run(DEAL, 7, 0.06, { vol: 0.42, at: 0.15 }); },
  spread: (n) => run(SLAP, Math.min(10, n), 0.06, { vol: 0.38 }),
  flip: () => { hit('swish', { vol: 0.3, rate: 0.8 }); hit(SLAP, { vol: 0.6, rate: 0.9, at: 0.42 }); },
  hush: () => hit('subhit', { vol: 0.55, vary: 0 }),
  select: () => { hit(DEAL, { vol: 0.45 }); hit('swish', { vol: 0.18 }); },
  deselect: () => hit(DEAL, { vol: 0.3, rate: 0.9 }),
  play: () => hit('woosh2', { vol: 0.45 }),
  land: () => { hit(SLAP, { vol: 0.8 }); hit('thud', { vol: 0.55, rate: 0.9 }); },
  submitted: () => hit(SLAP, { vol: 0.4 }),
  pop: () => ui('pop'),
  tick: () => hit('tick', { vol: 0.4 }),
  turn: () => hit('turn', { vol: 0.55, vary: 0 }),
  judge: () => hit('judge', { vol: 0.7, vary: 0, duck: 1300 }),
  prompt: () => { hit('slam', { vol: 0.65, rate: 0.9 }); hit('subhit', { vol: 0.6 }); },
  drumroll: () => hit('drumroll', { vol: 0.55, duck: 1500, duckTo: 0.2 }),
  laugh: () => hit(LAUGH, { vol: 0.42, max: 1 }),
  crown: () => { hit('stamp', { vol: 0.9, vary: 0 }); hit('gavel', { vol: 0.75, vary: 0 }); hit('subhit', { vol: 0.8 }); },
  win: () => { hit('reveal', { vol: 0.75, vary: 0, duck: 2200, duckTo: 0.25 }); hit(LAUGH, { vol: 0.4, at: 0.9, max: 1 }); },
  point: () => hit('clink', { vol: 0.5 }),
  swap: () => { hit('shuffle', { vol: 0.6 }); hit('woosh1', { vol: 0.4 }); },
  skip: () => hit('whoosh', { vol: 0.5, rate: 0.85 }),
  leave: () => hit('woosh1', { vol: 0.4 }),
  fanfare: () => { hit('toll', { vol: 0.6, vary: 0 }); hit('win', { vol: 0.9, vary: 0, at: 0.5 }); hit(LAUGH, { vol: 0.4, at: 2.6, max: 1 }); },
  chat: () => hit('pop2', { vol: 0.35 }),
};

export function buzz(ms = 15) {
  try { if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(ms); } catch { /* not supported */ }
}

export function floatSticker(text, label, at) {
  if (document.hidden) return;
  const r = at && at.offsetParent !== null ? at.getBoundingClientRect() : { left: innerWidth * (0.25 + Math.random() * 0.5), top: innerHeight * 0.45, width: 0, height: 0 };
  const el = document.createElement('div');
  el.className = 'floater';
  el.innerHTML = '<span></span><b></b>';
  el.firstChild.textContent = text;
  if (label) el.lastChild.textContent = label; else el.lastChild.remove();
  el.style.left = `${Math.max(40, Math.min(innerWidth - 40, r.left + r.width / 2))}px`;
  el.style.top = `${r.top + r.height / 3}px`;
  document.body.append(el);
  const dx = (Math.random() - 0.5) * 80;
  const up = r.top < 200 ? -1 : 1;
  const k = (y, s, x = 0) => `translate(-50%,-50%) translate(${x}px,${y * up}px) scale(${s})`;
  el.animate([
    { transform: k(0, 0.2), opacity: 0 }, { transform: k(-26, 1.3), opacity: 1, offset: 0.12 }, { transform: k(-36, 1), offset: 0.24 },
    { transform: k(-90, 1, dx), opacity: 1, offset: 0.75 }, { transform: k(-120, 0.8, dx), opacity: 0 },
  ], { duration: 1700, easing: 'ease-out' }).onfinish = () => el.remove();
}
