import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const SOFT = ['soft1', 'soft2', 'soft3'];
const WOOD = ['wood1', 'wood2', 'wood3'];
const PICK = ['pick1', 'pick2', 'pick3'];
const MINE = ['mine1', 'mine2', 'mine3'];
initAudio({ game: 'tunnel-traitors', keys: [DEAL, SLAP, SOFT, WOOD, PICK, MINE, 'swish', 'metal', 'clank', 'ratchet', 'rubble', 'slam', 'bigboom', 'splash', 'bats', 'glass', 'flick', 'lose', 'jackpot', 'sparkle', 'coins1', 'coins2', 'turn', 'tick', 'reveal', 'sting', 'win', 'woosh1', 'whoosh', 'pop2', 'jail', 'deep', 'thud', 'heart', 'toll', 'subhit'] });

export const sfx = {
  click: () => ui('tap'),
  pop: () => ui('pop'),
  select: () => hit(DEAL, { vol: 0.35 }),
  rotate: () => { hit('swish', { vol: 0.4, rate: 0.9 }); hit(WOOD, { vol: 0.4, rate: 0.85, at: 0.05 }); },
  deal: () => run(DEAL, 5, 0.07, { vol: 0.42 }),
  fix: () => { hit('ratchet', { vol: 0.6, rate: 0.9 }); hit('clank', { vol: 0.5, rate: 0.85, at: 0.42 }); },
  rumble: () => { hit('slam', { vol: 0.8, rate: 0.7, duck: 2600, duckTo: 0.15 }); hit('rubble', { vol: 1, rate: 0.8 }); hit('rubble', { vol: 0.6, rate: 0.62, at: 0.4 }); hit('subhit', { vol: 0.6, at: 0.05 }); },
  boom: () => { hit('bigboom', { vol: 1, duck: 3000, duckTo: 0.08 }); hit('subhit', { vol: 0.8, at: 0.04 }); hit('rubble', { vol: 0.7, rate: 0.8, at: 0.35 }); },
  splash: () => { hit('splash', { vol: 0.8, rate: 0.8 }); hit('deep', { vol: 0.35, at: 0.1 }); },
  bats: () => { hit('bats', { vol: 0.85, rate: 0.9 }); hit('whoosh', { vol: 0.4, at: 0.1 }); },
  flip: () => { hit('flick', { vol: 0.5, rate: 0.85 }); hit(SLAP, { vol: 0.45, rate: 0.9, at: 0.12 }); },
  rock: () => { hit(MINE, { vol: 0.85, rate: 0.7 }); hit('thud', { vol: 0.7, rate: 0.8, at: 0.06 }); },
  gold: () => { hit('jackpot', { vol: 0.85, vary: 0, duck: 2600, duckTo: 0.12 }); hit('subhit', { vol: 0.5 }); hit('sparkle', { vol: 0.5, at: 0.2 }); run(['coins1', 'coins2'], 3, 0.24, { vol: 0.35, rate: 0.85, at: 0.35 }); },
  coin: () => hit(['coins1', 'coins2'], { vol: 0.4, rate: 0.9, max: 4 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  tick: () => { hit('tick', { vol: 0.3, rate: 0.85 }); hit('heart', { vol: 0.5, vary: 0 }); },
  reveal: () => { run('heart', 2, 0.34, { vol: 0.8, vary: 0, duck: 1600, duckTo: 0.05 }); hit('whoosh', { vol: 0.35, at: 0.5 }); },
  lantern: () => { hit('reveal', { vol: 0.6, vary: 0, duck: 1600 }); hit('sparkle', { vol: 0.3, rate: 0.8, at: 0.1 }); },
  sting: () => { hit('sting', { vol: 0.8, vary: 0, duck: 2600, duckTo: 0.08 }); hit('toll', { vol: 0.7, vary: 0, at: 0.12 }); },
  stab: () => { hit('metal', { vol: 0.6, rate: 0.72, duck: 3000, duckTo: 0.04 }); hit('subhit', { vol: 0.85, at: 0.03 }); hit('sting', { vol: 0.6, vary: 0, at: 0.1 }); },
  fanfare: () => { hit('win', { vol: 0.95, vary: 0, duck: 3000 }); hit('subhit', { vol: 0.5 }); },
  fail: () => { hit('lose', { vol: 0.7, vary: 0, duck: 2400 }); hit('toll', { vol: 0.5, vary: 0 }); },
  chat: () => hit('pop2', { vol: 0.3, rate: 0.9 }),
  claim: () => { hit(SLAP, { vol: 0.5, rate: 0.85 }); hit('deep', { vol: 0.35, at: 0.05 }); },
  smash: () => { hit('metal', { vol: 0.85, rate: 0.85 }); hit('clank', { vol: 0.7, at: 0.05, rate: 0.75 }); hit('thud', { vol: 0.6 }); },
  shatter: () => { hit('glass', { vol: 0.9, rate: 0.85, duck: 1500, duckTo: 0.1 }); hit('thud', { vol: 0.6 }); hit('deep', { vol: 0.5, at: 0.15 }); },
  dig: () => { hit('slam', { vol: 0.38, rate: 0.9 }); hit(PICK, { vol: 0.8, rate: 0.9 }); hit(MINE, { vol: 0.55, rate: 0.85, at: 0.05 }); hit(SOFT, { vol: 0.35, at: 0.09 }); },
  throwCard: () => { hit('woosh1', { vol: 0.32, rate: 0.9 }); hit(DEAL, { vol: 0.35 }); },
  chain: () => { hit('jail', { vol: 0.75, rate: 0.9 }); hit('clank', { vol: 0.5, rate: 0.8, at: 0.08 }); },
  scan: () => { hit('deep', { vol: 0.4 }); hit('sparkle', { vol: 0.4, rate: 0.75, at: 0.05 }); },
};

export const center = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
