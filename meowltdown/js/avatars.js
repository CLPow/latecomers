export const COATS = 12;
export const LOOKS = 4;
export const catAt = (n) => `${n % COATS}-${Math.floor(n / COATS) % LOOKS}`;

const file = (path) => new URL(`../art/${path}.webp${new URL(import.meta.url).search}`, import.meta.url).href;
const parse = (a) => {
  const [f, x] = String(a || '0-0').split('-').map((n) => Number(n) || 0);
  return `${Math.abs(f) % COATS}-${Math.abs(x) % LOOKS}`;
};
export const catPic = (avatar, mood = 'normal', cls = '') => `<img class="cat m-${mood} ${cls}" src="${file('cats/' + parse(avatar))}" alt="" width="256" height="256" draggable="false">`;

const STARE_EYE = '<ellipse cx="92" cy="78" rx="92" ry="72" fill="url(#stG)"/><path d="M12 48Q90 6 168 92Q82 142 12 48Z" fill="url(#stI)"/><ellipse cx="94" cy="75" rx="8" ry="41" fill="#030100"/>';
export const STARE = `<svg viewBox="0 0 400 150" aria-hidden="true"><defs><radialGradient id="stI" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fff0c4"/><stop offset=".3" stop-color="#ffab3e"/><stop offset=".72" stop-color="#d32a18"/><stop offset="1" stop-color="#3c0503"/></radialGradient><radialGradient id="stG"><stop offset="0" stop-color="#e2321d" stop-opacity=".5"/><stop offset="1" stop-color="#e2321d" stop-opacity="0"/></radialGradient></defs>${STARE_EYE}<g transform="matrix(-1 0 0 1 400 0)">${STARE_EYE}</g></svg>`;

const pic = (k, cls) => `<img class="${cls}" src="${file('cards/' + k)}" alt="" draggable="false">`;
export const cardArt = (k) => pic(k, 'art');
export const BACK = pic('back', 'bk');
