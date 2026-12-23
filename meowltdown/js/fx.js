import { hit, run, initAudio, ui } from '../../shared/audio.js';
import { calmFx } from '../../shared/juice.js';
export { audioCtx, holdAudio, getSfxVolume } from '../../shared/audio.js';

export const calm = calmFx;

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const SOFT = ['soft1', 'soft2', 'soft3'];
const MEOW = ['meow1', 'meow2'];
initAudio({ game: 'meowltdown', keys: [DEAL, SLAP, SOFT, MEOW, 'pop2', 'flick', 'success', 'hiss', 'slam', 'stamp', 'zap', 'night', 'shuffle', 'riffle', 'swish', 'glitter', 'woosh2', 'woosh1', 'geiger', 'sting', 'deep', 'party', 'buzzer', 'drumroll', 'freeze', 'glass', 'bigboom', 'boomtoy', 'rubble', 'metal', 'shake', 'thud', 'splash', 'tick', 'turn', 'win', 'crowdwin', 'lose'] });

export const sfx = {
  click: () => ui('tap'),
  select: () => { hit(DEAL, { vol: 0.45, rate: 1.15 }); hit(SOFT, { vol: 0.35 }); },
  deselect: () => hit(DEAL, { vol: 0.32, rate: 0.9 }),
  card: () => hit(DEAL, { vol: 0.55 }),
  slot: () => { hit(SLAP, { vol: 0.6 }); hit('thud', { vol: 0.5 }); },
  flip: () => { hit('flick', { vol: 0.65 }); hit(SLAP, { vol: 0.4, at: 0.06 }); },
  deal: () => { hit('riffle', { vol: 0.5 }); run(DEAL, 8, 0.055, { vol: 0.42, at: 0.25 }); },
  draw: () => { hit(DEAL, { vol: 0.6 }); hit('swish', { vol: 0.35 }); },
  catch: () => hit(SLAP, { vol: 0.5 }),
  safe: () => { hit('success', { vol: 0.5, vary: 0 }); hit(MEOW, { vol: 0.3, rate: 1.2, at: 0.1 }); },
  pop: () => ui('pop'),
  play: () => { hit(SLAP, { vol: 0.8 }); hit('thud', { vol: 0.6 }); },
  hiss: (depth = 1) => { const n = Math.min(4, depth); for (let i = 0; i < n; i++) hit('hiss', { vol: 0.85 - i * 0.1, rate: 1 + i * 0.14, at: i * 0.13, duck: 600 }); },
  stamp: () => { hit('stamp', { vol: 0.85 }); hit('slam', { vol: 0.55 }); },
  fizzle: () => { hit('woosh2', { vol: 0.5, rate: 0.7 }); hit(SOFT, { vol: 0.5, at: 0.18 }); },
  zap: () => { hit('zap', { vol: 0.85, duck: 700 }); hit('slam', { vol: 0.4, at: 0.05 }); hit(MEOW, { vol: 0.5, rate: 1.5, at: 0.14 }); },
  nap: () => { hit('night', { vol: 0.55, vary: 0, duck: 1500 }); hit(MEOW, { vol: 0.25, rate: 0.75, at: 0.4 }); },
  shuffle: () => { hit('shuffle', { vol: 0.7 }); hit('riffle', { vol: 0.55, at: 0.25 }); hit(SLAP, { vol: 0.6, at: 0.75 }); },
  peek: () => { hit('swish', { vol: 0.5 }); hit('glitter', { vol: 0.35, at: 0.08 }); },
  steal: () => { hit('woosh2', { vol: 0.75 }); hit(MEOW, { vol: 0.45, rate: 1.3, at: 0.1 }); },
  reverse: () => { hit('woosh1', { vol: 0.6 }); hit('metal', { vol: 0.4, at: 0.14 }); hit('woosh2', { vol: 0.6, at: 0.2, rate: 0.8 }); },
  geiger: (n = 1) => run(['geiger'], n, 0.045, { vol: 0.34, vary: 0.2, max: 5 }),
  rumble: (d = 0.4) => { hit('shake', { vol: 0.35 + d * 0.35, rate: 0.62 }); hit('rubble', { vol: 0.2 + d * 0.4, rate: 0.75, cut: 0.7 }); },
  alarm: () => { hit('slam', { vol: 0.9 }); hit('deep', { vol: 0.75, duck: 1600, duckTo: 0.18 }); hit('sting', { vol: 0.6, vary: 0, at: 0.05 }); hit(MEOW, { vol: 0.4, rate: 1.45, at: 0.3 }); },
  klaxon: () => { hit('party', { vol: 0.45, rate: 0.55, cut: 0.7 }); hit('buzzer', { vol: 0.5, rate: 0.6, at: 0.1 }); hit('slam', { vol: 0.7 }); },
  riser: () => hit('drumroll', { vol: 0.6, duck: 1500, duckTo: 0.2 }),
  freeze: () => { hit('splash', { vol: 0.5 }); hit('freeze', { vol: 0.85, duck: 1200 }); hit('glass', { vol: 0.6, at: 0.08 }); },
  boom: (big = false, loud = true) => { hit(big ? 'bigboom' : 'boomtoy', { vol: loud ? 1 : 0.6, duck: 2200, duckTo: 0.1 }); hit('slam', { vol: loud ? 0.85 : 0.4 }); hit('rubble', { vol: 0.45, at: 0.3 }); },
  launch: () => { hit('woosh1', { vol: 0.7 }); hit(MEOW, { vol: 0.65, rate: 1.6, at: 0.05 }); },
  tick: () => hit('tick', { vol: 0.45 }),
  turn: () => { hit('turn', { vol: 0.65, vary: 0, duck: 700 }); hit(MEOW, { vol: 0.28, rate: 1.1, at: 0.25 }); },
  chat: () => hit('pop2', { vol: 0.35 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 0.7 }); hit(MEOW, { vol: 0.45, at: 1.5 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  leave: () => { hit('woosh1', { vol: 0.4 }); hit(MEOW, { vol: 0.3, rate: 0.8 }); },
};

let geigerTimer = null;
let geigerRate = 0;
export function geiger(rate) {
  geigerRate = rate;
  if (rate <= 0) { clearTimeout(geigerTimer); geigerTimer = null; return; }
  if (geigerTimer) return;
  const step = () => {
    if (geigerRate <= 0) { geigerTimer = null; return; }
    sfx.geiger(1 + Math.floor(Math.random() * Math.min(3, geigerRate / 6)));
    geigerTimer = setTimeout(step, Math.max(40, (1000 / geigerRate) * (0.4 + Math.random() * 1.2)));
  };
  step();
}

export function buzz(ms = 15) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* not supported */ }
}

export function floatEmoji(emoji, label, at) {
  if (!at || document.hidden) return;
  const r = at.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'floater';
  el.innerHTML = '<span></span><b></b>';
  el.firstChild.textContent = emoji;
  if (label) el.lastChild.textContent = label; else el.lastChild.remove();
  el.style.left = `${Math.max(40, Math.min(innerWidth - 40, r.left + r.width / 2))}px`;
  el.style.top = `${r.top + r.height / 3}px`;
  document.body.append(el);
  const dx = (Math.random() - 0.5) * 70;
  const at0 = (y, s, x = 0) => `translate(-50%,-50%) translate(${x}px,${y}px) scale(${s})`;
  el.animate([
    { transform: at0(0, 0.2), opacity: 0 }, { transform: at0(-26, 1.3), opacity: 1, offset: 0.12 }, { transform: at0(-36, 1), offset: 0.24 },
    { transform: at0(-90, 1, dx), opacity: 1, offset: 0.75 }, { transform: at0(-120, 0.8, dx), opacity: 0 },
  ], { duration: 1700, easing: 'ease-out' }).onfinish = () => el.remove();
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
