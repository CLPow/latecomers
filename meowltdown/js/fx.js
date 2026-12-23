import { hit, run, initAudio, ui } from '../../shared/audio.js';
import { calmFx } from '../../shared/juice.js';
export { audioCtx, holdAudio, getSfxVolume } from '../../shared/audio.js';

export const calm = calmFx;

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const SOFT = ['soft1', 'soft2', 'soft3'];
const GROWL = ['meow1', 'meow2'];
initAudio({ game: 'meowltdown', keys: [DEAL, SLAP, SOFT, GROWL, 'pop2', 'flick', 'hiss', 'slam', 'stamp', 'zap', 'night', 'shuffle', 'riffle', 'swish', 'glitter', 'woosh2', 'woosh1', 'whoosh', 'geiger', 'sting', 'deep', 'buzzer', 'freeze', 'glass', 'bigboom', 'boomtoy', 'rubble', 'metal', 'shake', 'thud', 'splash', 'tick', 'turn', 'win', 'lose', 'heart', 'toll', 'subhit'] });

export const sfx = {
  click: () => ui('tap'),
  select: () => { hit(DEAL, { vol: 0.42 }); hit(SOFT, { vol: 0.3, rate: 0.9 }); },
  deselect: () => hit(DEAL, { vol: 0.3, rate: 0.85 }),
  card: () => hit(DEAL, { vol: 0.5 }),
  slot: () => { hit(SLAP, { vol: 0.55, rate: 0.9 }); hit('thud', { vol: 0.5, rate: 0.85 }); },
  flip: () => { hit('flick', { vol: 0.55, rate: 0.9 }); hit(SLAP, { vol: 0.4, at: 0.06 }); },
  deal: () => { hit('riffle', { vol: 0.5, rate: 0.92 }); run(DEAL, 8, 0.055, { vol: 0.4, at: 0.25 }); },
  draw: () => { hit(DEAL, { vol: 0.55 }); hit('swish', { vol: 0.35, rate: 0.85 }); },
  catch: () => hit(SLAP, { vol: 0.5, rate: 0.95 }),
  safe: () => { hit('heart', { vol: 0.45, vary: 0 }); hit(SOFT, { vol: 0.3 }); },
  pop: () => ui('pop'),
  play: () => { hit(SLAP, { vol: 0.8, rate: 0.95 }); hit('thud', { vol: 0.6, rate: 0.85 }); },
  hiss: (depth = 1) => { hit('hiss', { vol: 0.85, rate: 1 - Math.min(3, depth - 1) * 0.06, duck: 700 }); hit(GROWL, { vol: 0.5, rate: 0.85, at: 0.08 }); },
  stamp: () => { hit('stamp', { vol: 0.8, rate: 0.9 }); hit('slam', { vol: 0.6 }); },
  fizzle: () => { hit('woosh2', { vol: 0.45, rate: 0.7 }); hit(SOFT, { vol: 0.4, at: 0.18, rate: 0.85 }); },
  zap: () => { hit('zap', { vol: 0.8, rate: 0.85, duck: 800 }); hit('slam', { vol: 0.5, at: 0.05 }); hit('deep', { vol: 0.35, at: 0.1 }); },
  nap: () => hit('night', { vol: 0.55, vary: 0, duck: 1500 }),
  shuffle: () => { hit('shuffle', { vol: 0.65, rate: 0.92 }); hit('riffle', { vol: 0.5, rate: 0.9, at: 0.25 }); hit(SLAP, { vol: 0.6, rate: 0.85, at: 0.75 }); },
  peek: () => { hit('whoosh', { vol: 0.4 }); hit('glitter', { vol: 0.35, rate: 0.85, at: 0.08 }); },
  steal: () => { hit('woosh2', { vol: 0.7, rate: 0.85 }); hit(GROWL, { vol: 0.35, rate: 0.95, at: 0.1 }); },
  reverse: () => { hit('whoosh', { vol: 0.7 }); hit('metal', { vol: 0.5, rate: 0.75, at: 0.14 }); },
  geiger: (n = 1) => run(['geiger'], n, 0.045, { vol: 0.34, vary: 0.2, max: 5 }),
  rumble: (d = 0.4) => { hit('shake', { vol: 0.35 + d * 0.35, rate: 0.6 }); hit('rubble', { vol: 0.2 + d * 0.35, rate: 0.65, cut: 0.7 }); },
  heart: (d = 0.4) => run('heart', d > 0.4 ? 2 : 1, 0.3, { vol: 0.5 + d * 0.4, vary: 0, duck: 700, duckTo: 0.25 }),
  eyes: () => { hit('heart', { vol: 0.9, vary: 0, at: 0.2 }); hit('heart', { vol: 1, vary: 0, at: 0.56 }); },
  alarm: () => { hit('subhit', { vol: 1, vary: 0, duck: 1800, duckTo: 0.12 }); hit('slam', { vol: 0.95, rate: 0.8 }); hit('sting', { vol: 0.75, vary: 0, at: 0.03 }); },
  klaxon: () => { hit('buzzer', { vol: 0.5, rate: 0.55 }); hit('toll', { vol: 0.8, vary: 0, at: 0.1 }); hit('slam', { vol: 0.7, rate: 0.85 }); },
  riser: () => { hit('deep', { vol: 0.6, duck: 1500, duckTo: 0.2 }); hit('heart', { vol: 0.8, vary: 0, at: 0.3 }); },
  freeze: () => { hit('hiss', { vol: 0.55, rate: 0.6, cut: 1.4 }); hit('freeze', { vol: 0.8, rate: 0.9, duck: 1400 }); hit('glass', { vol: 0.4, rate: 0.8, at: 0.08 }); },
  boom: (big = false, loud = true) => { hit(big ? 'bigboom' : 'boomtoy', { vol: loud ? 1 : 0.6, rate: 0.9, duck: 2600, duckTo: 0.06 }); hit('subhit', { vol: loud ? 1 : 0.5, vary: 0 }); hit('slam', { vol: loud ? 0.8 : 0.4, rate: 0.8 }); hit('rubble', { vol: 0.45, rate: 0.75, at: 0.35 }); },
  out: () => { hit('toll', { vol: 0.8, vary: 0, duck: 1800, duckTo: 0.2 }); hit(GROWL, { vol: 0.35, rate: 0.7, at: 0.1 }); },
  tick: () => { hit('tick', { vol: 0.35, rate: 0.85 }); hit('heart', { vol: 0.5, vary: 0 }); },
  turn: () => hit('turn', { vol: 0.65, vary: 0, duck: 700 }),
  chat: () => hit('pop2', { vol: 0.32, rate: 0.9 }),
  win: () => { hit('win', { vol: 0.95, vary: 0, duck: 3000 }); hit(GROWL, { vol: 0.4, rate: 0.8, at: 1.5 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  leave: () => hit('woosh1', { vol: 0.4, rate: 0.8 }),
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
    { transform: at0(0, 0.2), opacity: 0 }, { transform: at0(-26, 1.12), opacity: 1, offset: 0.12 }, { transform: at0(-36, 1), offset: 0.24 },
    { transform: at0(-90, 1, dx), opacity: 1, offset: 0.75 }, { transform: at0(-120, 0.8, dx), opacity: 0 },
  ], { duration: 1700, easing: 'ease-out' }).onfinish = () => el.remove();
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
