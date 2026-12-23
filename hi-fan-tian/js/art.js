import { ic as icon } from '../../shared/icons.js';

const img = (n) => `<img class="g-img" src="art/prop${n}.webp" alt="" draggable="false">`;
const svg = (s) => `<svg class="g-img" viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;

export const GART = {
  undercover: svg('<ellipse cx="50" cy="60" rx="29" ry="28" fill="#ffd3ac"/><path d="M22 55c8-7 20-6 28-1 8-5 20-6 28 1 1 13-6 19-14 19-7 0-10-5-14-9-4 4-7 9-14 9-8 0-15-6-14-19z" fill="#2b1c5e"/><circle cx="37" cy="61" r="7" fill="#fff"/><circle cx="63" cy="61" r="7" fill="#fff"/><circle cx="39" cy="61" r="3.4" fill="#2b1c5e"/><circle cx="65" cy="61" r="3.4" fill="#2b1c5e"/><path d="M42 80q8 5 16 0" stroke="#b4532f" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M22 44C21 14 33 8 43 13c5 2.500 9 2.500 14 0 10-5 22 1 21 31z" fill="#7a5cff"/><path d="M29 22c2-7 7-9 11-7" stroke="#fff" stroke-opacity=".6" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M22 34q28 9 56 0l1 11q-29 8-58 0z" fill="#ffcf3f"/><ellipse cx="50" cy="46" rx="45" ry="9.500" fill="#5b3de0"/><path d="M12 44q18-6 34-6" stroke="#fff" stroke-opacity=".45" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M81 83l11 11" stroke="#d92e5c" stroke-width="9" stroke-linecap="round"/><circle cx="74" cy="76" r="13" fill="#c9efff" stroke="#ff4f7b" stroke-width="6.500"/><path d="M67 73q3-5 8-5" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/>'),
  draw: img(2),
  bomb: img(1),
  truth: img(0),
  meld: svg('<path d="M12 12h40a11 11 0 0 1 11 11v26a11 11 0 0 1-11 11H32L18 74V60h-6A11 11 0 0 1 1 49V23a11 11 0 0 1 11-11z" fill="#19b6e8"/><path d="M10 21h26" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/><path d="M50 30h38a11 11 0 0 1 11 11v26a11 11 0 0 1-11 11h-5v14L68 78H50a11 11 0 0 1-11-11V41a11 11 0 0 1 11-11z" fill="#ff5f8f"/><path d="M70 39h18" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/><path d="M62 69S46 60 46 49.500c0-8 11-10 16-2.500 5-7.500 16-5.500 16 2.500C78 60 62 69 62 69z" fill="#fff"/>'),
  wolf: img(4),
};

export const RPS_ART = { r: '✊', p: '✋', s: '✌️' };
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const die = (n, cls = '') => `<span class="die ${cls}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n]?.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
const BOMB = '<svg class="ic-s" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.500" cy="14.500" r="7.500" fill="currentColor"/><path d="M15 9l3-3c1.500-1.500 3 .5 4-1" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M7 13.500a3.500 3.500 0 0 1 3-3" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/></svg>';
export const ic = (n, cls) => (n === 'bomb' ? BOMB : icon(n, cls));
