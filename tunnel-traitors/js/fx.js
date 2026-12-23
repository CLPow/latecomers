import { hit, run, initAudio, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

const DEAL = ['deal1', 'deal2', 'deal3', 'deal4'];
const SLAP = ['card1', 'card2', 'card3', 'card4'];
const SOFT = ['soft1', 'soft2', 'soft3'];
const WOOD = ['wood1', 'wood2', 'wood3'];
const PICK = ['pick1', 'pick2', 'pick3'];
const MINE = ['mine1', 'mine2', 'mine3'];
initAudio({ game: 'tunnel-traitors', keys: [DEAL, SLAP, SOFT, WOOD, PICK, MINE, 'swish', 'metal', 'clank', 'ratchet', 'success', 'rubble', 'slam', 'bigboom', 'splash', 'bats', 'squeak', 'glitter', 'flick', 'lose', 'jackpot', 'sparkle', 'coins1', 'coins2', 'turn', 'tick', 'drumroll', 'reveal', 'sting', 'win', 'crowdwin', 'woosh1', 'pop2'] });

export const sfx = {
  click: () => ui('tap'),
  pop: () => ui('pop'),
  select: () => hit(DEAL, { vol: 0.35, rate: 1.2 }),
  rotate: () => { hit('swish', { vol: 0.45 }); hit(WOOD, { vol: 0.35, rate: 1.2, at: 0.05 }); },
  deal: () => run(DEAL, 5, 0.07, { vol: 0.42 }),
  dig: () => { hit(PICK, { vol: 0.85 }); hit(MINE, { vol: 0.55, at: 0.05 }); hit(SOFT, { vol: 0.4, at: 0.09 }); },
  clank: () => { hit('metal', { vol: 0.8 }); hit('clank', { vol: 0.65, at: 0.06 }); },
  fix: () => { hit('ratchet', { vol: 0.65 }); hit('success', { vol: 0.5, vary: 0, at: 0.5 }); },
  rumble: () => { hit('rubble', { vol: 0.95, duck: 1800, duckTo: 0.3 }); hit('slam', { vol: 0.5, rate: 0.7 }); },
  boom: () => { hit('bigboom', { vol: 1, duck: 2400, duckTo: 0.15 }); hit('rubble', { vol: 0.6, at: 0.3 }); },
  splash: () => { hit('splash', { vol: 0.8 }); hit('splash', { vol: 0.4, at: 0.14, rate: 0.75 }); },
  bats: () => { hit('bats', { vol: 0.75 }); hit('squeak', { vol: 0.25, rate: 1.7, at: 0.1 }); hit('squeak', { vol: 0.2, rate: 1.9, at: 0.28 }); },
  peek: () => { hit('swish', { vol: 0.4 }); hit('glitter', { vol: 0.4, at: 0.08 }); },
  flip: () => { hit('flick', { vol: 0.6 }); hit(SLAP, { vol: 0.4, at: 0.1 }); },
  rock: () => { hit(MINE, { vol: 0.8, rate: 0.8 }); hit('lose', { vol: 0.35, vary: 0, at: 0.15, cut: 1.1 }); },
  gold: () => { hit('jackpot', { vol: 0.85, vary: 0, duck: 2200, duckTo: 0.2 }); hit('sparkle', { vol: 0.5, at: 0.2 }); run(['coins1', 'coins2'], 4, 0.15, { vol: 0.5, at: 0.15 }); },
  coin: () => hit(['coins1', 'coins2'], { vol: 0.45, max: 4 }),
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  tick: () => hit('tick', { vol: 0.35 }),
  reveal: () => { hit('drumroll', { vol: 0.45 }); hit('reveal', { vol: 0.7, vary: 0, at: 0.6, duck: 1800 }); },
  sting: () => hit('sting', { vol: 0.85, vary: 0, duck: 1700, duckTo: 0.2 }),
  fanfare: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.45, at: 0.7 }); },
  fail: () => hit('lose', { vol: 0.7, vary: 0 }),
  whoosh: () => hit('woosh1', { vol: 0.5 }),
  chat: () => hit('pop2', { vol: 0.3 }),
  smash: () => { hit('metal', { vol: 0.85 }); hit('clank', { vol: 0.7, at: 0.05, rate: 0.85 }); hit('glitter', { vol: 0.45, at: 0.07, rate: 0.8 }); },
  land: () => { hit('slam', { vol: 0.42, rate: 1.25 }); hit(PICK, { vol: 0.6 }); hit(MINE, { vol: 0.5, at: 0.05 }); },
  throwCard: () => { hit('woosh1', { vol: 0.3, rate: 1.3 }); hit(DEAL, { vol: 0.4 }); },
  chain: () => { hit('clank', { vol: 0.75 }); hit('ratchet', { vol: 0.5, at: 0.08 }); },
  scan: () => { hit('glitter', { vol: 0.5, rate: 0.9 }); hit('sparkle', { vol: 0.35, at: 0.3 }); },
};

export const center = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
