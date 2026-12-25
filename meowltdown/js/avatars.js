export const FURS = [
  ['#ff9f38', '#8a3d08', '#ffe2a8'],
  ['#c3d0de', '#4b5867', '#ffffff'],
  ['#a98af0', '#432a86', '#e6daff'],
  ['#efe9d6', '#7c7460', '#ffffff'],
  ['#e27640', '#7a2a0c', '#ffd0a8'],
  ['#ffd548', '#876000', '#fff5bd'],
  ['#c39a63', '#5c3f1c', '#f2dcb4'],
  ['#62a4ff', '#15417f', '#d3e8ff'],
  ['#ff7186', '#861d30', '#ffd3d9'],
  ['#86e05c', '#23661a', '#e6ffd0'],
  ['#4fd6cc', '#0f5f5c', '#d2fffa'],
  ['#ee3a2c', '#6d0b08', '#ffbfa8'],
];
export const ACCS = ['None', 'Scar', 'Notched ear', 'Blind eye', 'Collar', 'Torn ear', 'Gas mask', 'Brand', 'Crown'];

const parse = (a) => {
  const [f, x] = String(a || '0-0').split('-').map((n) => Number(n) || 0);
  return [Math.abs(f) % FURS.length, Math.abs(x) % ACCS.length];
};

let uid = 0;
const scope = (svg) => {
  const n = ++uid;
  return svg.replace(/id="(\w+)"/g, `id="$1_${n}"`).replace(/url\(#(\w+)\)/g, `url(#$1_${n})`);
};
const defs = ([c, d, l]) => `<defs><linearGradient id="fu" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b322c"/><stop offset=".5" stop-color="#121613"/><stop offset="1" stop-color="#050706"/></linearGradient><radialGradient id="ir" cx=".5" cy=".55" r=".62"><stop offset="0" stop-color="${l}"/><stop offset=".38" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></radialGradient><radialGradient id="gw"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`;

const RIGHT = { 2: 'L77 21L81 31L87 14L93 9', 5: 'L77 21L82 26L85 20L93 28', 0: 'L93 9' };
const skull = (a) => `M55 103C38 103 24 92 19 76C16 66 16 54 17 44L17 9L40 27C49 24 61 24 70 27${RIGHT[a] || RIGHT[0]}L93 44C94 54 94 66 91 76C86 92 72 103 55 103Z`;
const LID = [
  'M20 53Q35 42 50 62Q34 72 20 53Z',
  'M22 56Q27 44 38 46Q49 49 50 61Q44 71 34 69Q25 66 22 56Z',
  'M19 52Q35 49 50 62Q32 67 19 52Z',
  'M20 50L42 52L50 62L36 68L24 62Z',
];
const WIDE = 'M19 55Q25 41 38 43Q50 46 51 60Q46 73 34 71Q22 68 19 55Z';

function eyes(f, a, mood) {
  if (mood === 'dead' || mood === 'sleep') return '<g class="ey" fill="none" stroke="#66706a" stroke-width="2.4" stroke-linecap="round"><path d="M22 56Q36 67 50 61M88 56Q74 67 60 61"/></g>';
  const lid = mood === 'scared' ? WIDE : mood === 'happy' ? LID[2] : mood === 'hiss' ? LID[3] : LID[f % 4];
  const rx = mood === 'scared' ? 5.2 : f % 4 === 1 ? 3.4 : 2.3;
  const blind = a === 3 ? `<path d="${lid}" fill="#c9d2cc"/><path d="M26 50l18 18M30 46l16 18" stroke="#6d776f" stroke-width="1.4"/>` : '';
  const one = `<ellipse cx="36" cy="59" rx="25" ry="17" fill="url(#gw)"/><path d="${lid}" fill="url(#ir)"/><ellipse cx="37" cy="58" rx="${rx}" ry="${mood === 'happy' ? 5 : 9}" fill="#040605"/>`;
  return `<g class="ey">${one}<g transform="matrix(-1 0 0 1 110 0)">${blind || one}</g></g>`;
}
const TRI = '<path d="M-3-5L-7.500-13A15 15 0 0 1 7.500-13L3-5A6 6 0 0 0-3-5Z"/>';
const trefoil = (x, y, s, attr = 'class="g"') => `<g ${attr} transform="translate(${x} ${y}) scale(${s})"><circle r="2.8"/>${TRI}<g transform="rotate(120)">${TRI}</g><g transform="rotate(240)">${TRI}</g></g>`;
function mark(f, a) {
  switch (a) {
    case 1: return '<path d="M27 36L43 82M24 46l9-4M29 60l9-4M34 73l9-4" stroke="#b98a7e" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    case 4: return '<path d="M27 92Q55 114 83 92L82 99Q55 121 28 99Z" fill="#7d1a13" stroke="#c2473a" stroke-width="1"/><circle cx="55" cy="110" r="5.500" fill="#e2c684" stroke="#f6e3b0" stroke-width="1"/>';
    case 6: return '<path d="M29 72Q55 60 81 72Q82 96 55 104Q28 96 29 72Z" fill="#2c332e" stroke="#7d8a80" stroke-width="1.6"/><g fill="#0b0e0c" stroke="#7d8a80" stroke-width="1.6"><circle cx="55" cy="84" r="9"/><circle cx="30" cy="91" r="9"/><circle cx="80" cy="91" r="9"/></g><path d="M50 80v8M55 79v10M60 80v8M26 88v6M30 87v8M34 88v6M76 88v6M80 87v8M84 88v6" stroke="#7d8a80" stroke-width="1.2"/>';
    case 7: return trefoil(55, 37, 0.62, `fill="${FURS[f][0]}"`);
    case 8: return '<path d="M35 28L32 6L45 17L55 1L65 17L78 6L75 28Q55 21 35 28Z" fill="#6b4a1c" stroke="#f6e3b0" stroke-width="1.5" stroke-linejoin="round"/><path d="M36 24Q55 17 74 24" stroke="#f6e3b0" stroke-width="1" fill="none"/>';
    default: return '';
  }
}
function head(f, a, mood) {
  const hiss = mood === 'hiss';
  return `<path d="${skull(a)}" fill="url(#fu)" stroke="#7f8c81" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M23 37V20l12 9M87 37V${a === 5 ? '29' : '20'}l-12 9" stroke="#4d574f" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
    ${eyes(f, a, mood)}
    ${hiss ? '<path d="M37 80Q55 68 73 80Q71 99 55 99Q39 99 37 80Z" fill="#1d0504" stroke="#8d9a8f" stroke-width="1.2"/><path d="M42 78l4 12 4-13zM60 77l4 13 4-12zM47 97l3-7 3 8zM57 98l3-8 3 7z" fill="#e9ecdf"/>' : a === 6 ? '' : '<path d="M51 76h8l-4 5zM55 81v4M55 85q-5 5-10 2M55 85q5 5 10 2" stroke="#6c786e" stroke-width="1.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'}
    ${a === 6 ? '' : '<path d="M30 79L6 74M30 84L8 88M80 79l24-5M80 84l22 4" stroke="#8d9a8f" stroke-width=".9" opacity=".6" stroke-linecap="round"/>'}
    ${mark(f, a)}`;
}

export function catSvg(avatar, mood = 'normal', cls = '') {
  const [f, a] = parse(avatar);
  return scope(`<svg class="cat ${cls}" viewBox="0 0 110 116" aria-hidden="true">${defs(FURS[f])}${head(f, a, mood)}</svg>`);
}

export function figSvg(avatar, mood = 'normal') {
  const [f, a] = parse(avatar);
  return scope(`<svg class="fig" viewBox="0 0 110 142" aria-hidden="true">${defs(FURS[f])}
    <path d="M84 137C104 138 108 118 98 103" stroke="#7f8c81" stroke-width="9.500" fill="none" stroke-linecap="round"/><path d="M84 137C104 138 108 118 98 103" stroke="#0d100e" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M36 84C24 98 19 118 21 139H89C91 118 86 98 74 84Z" fill="url(#fu)" stroke="#7f8c81" stroke-width="1.5" stroke-linejoin="round"/><path d="M45 139V118M65 139V118" stroke="#4d574f" stroke-width="1.4"/>
    ${head(f, a, mood)}</svg>`);
}

const STARE_EYE = '<ellipse cx="92" cy="78" rx="92" ry="72" fill="url(#stG)"/><path d="M12 48Q90 6 168 92Q82 142 12 48Z" fill="url(#stI)"/><ellipse cx="94" cy="75" rx="8" ry="41" fill="#030100"/>';
export const STARE = `<svg viewBox="0 0 400 150" aria-hidden="true"><defs><radialGradient id="stI" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fff0c4"/><stop offset=".3" stop-color="#ffab3e"/><stop offset=".72" stop-color="#d32a18"/><stop offset="1" stop-color="#3c0503"/></radialGradient><radialGradient id="stG"><stop offset="0" stop-color="#e2321d" stop-opacity=".5"/><stop offset="1" stop-color="#e2321d" stop-opacity="0"/></radialGradient></defs>${STARE_EYE}<g transform="matrix(-1 0 0 1 400 0)">${STARE_EYE}</g></svg>`;

const pic = (k, cls) => `<img class="${cls}" src="${new URL(`../art/cards/${k}.webp${new URL(import.meta.url).search}`, import.meta.url).href}" alt="" draggable="false">`;
export const cardArt = (k) => pic(k, 'art');
export const BACK = pic('back', 'bk');
