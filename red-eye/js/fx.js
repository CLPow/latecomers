import { hit, initAudio, ui } from '../../shared/audio.js';

const DICE = ['dice1', 'dice2', 'dice3'];
const WOOD = ['wood1', 'wood2', 'wood3'];
initAudio({ game: 'red-eye', keys: [DICE, WOOD, 'airchime', 'cabintone', 'beltclick', 'flyover', 'planeland', 'takeoff', 'whoosh', 'woosh1', 'woosh2', 'clank', 'slam', 'subhit', 'turn', 'win', 'lose', 'crowdwin', 'sting', 'thud', 'success', 'clock', 'soft1', 'soft2', 'bell'] });
export const sfx = {
  board: () => { hit('airchime', { vol: 0.55, vary: 0 }); },
  roll: () => hit(DICE, { vol: 0.75 }),
  land: (v) => hit(WOOD, { vol: 0.5, rate: 0.85 + v * 0.05 }),
  turn: () => hit('cabintone', { vol: 0.42, vary: 0 }),
  hop: (i) => hit(WOOD, { vol: 0.34, rate: 1 + Math.min(i, 9) * 0.06, vary: 0.02 }),
  launch: () => { hit('beltclick', { vol: 0.7, vary: 0 }); hit('takeoff', { vol: 0.6, at: 0.08, duck: 900, duckTo: 0.5 }); },
  jump: () => { hit(['woosh1', 'woosh2'], { vol: 0.6 }); hit(WOOD, { vol: 0.6, at: 0.36, rate: 1.4 }); },
  fly: () => { hit('flyover', { vol: 0.95, vary: 0, duck: 2100, duckTo: 0.2 }); hit('thud', { vol: 0.6, at: 1.95 }); },
  crash: () => { hit('clank', { vol: 0.75 }); hit('slam', { vol: 0.5 }); hit('subhit', { vol: 0.5, vary: 0 }); hit('whoosh', { vol: 0.45, at: 0.12, rate: 0.8 }); },
  go: () => { hit('beltclick', { vol: 0.5, vary: 0 }); hit('takeoff', { vol: 0.5, duck: 900, duckTo: 0.55 }); },
  bump: () => hit('clank', { vol: 0.32 }),
  home: () => { hit('planeland', { vol: 0.6, vary: 0 }); hit('bell', { vol: 0.5, at: 0.25, vary: 0 }); },
  bounce: () => hit(['soft1', 'soft2'], { vol: 0.6, rate: 0.8 }),
  stay: () => hit(['soft1', 'soft2'], { vol: 0.4 }),
  three: () => hit('sting', { vol: 0.6, vary: 0 }),
  weather: () => hit('airchime', { vol: 0.6, vary: 0, duck: 1600, duckTo: 0.35 }),
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.35, at: 0.7 }); },
  lose: () => hit('lose', { vol: 0.7, vary: 0 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
