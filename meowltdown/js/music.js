import { setHeat, duck } from '../../shared/audio.js';

export { setMood, kickMusic, duck } from '../../shared/audio.js';
export const duckHard = (ms = 1600) => duck(ms, 0.2);
export function setDanger(frac, cards = 99) {
  setHeat(cards <= 3 ? 1 : Math.min(1, frac * 2.2));
}
