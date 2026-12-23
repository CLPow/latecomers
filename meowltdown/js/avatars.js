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
    case 4: return '<path d="M27 92Q55 114 83 92L82 99Q55 121 28 99Z" fill="#7d1a13" stroke="#c2473a" stroke-width="1"/><circle cx="55" cy="110" r="5.500" fill="#cfa157" stroke="#f0d49a" stroke-width="1"/>';
    case 6: return '<path d="M29 72Q55 60 81 72Q82 96 55 104Q28 96 29 72Z" fill="#2c332e" stroke="#7d8a80" stroke-width="1.6"/><g fill="#0b0e0c" stroke="#7d8a80" stroke-width="1.6"><circle cx="55" cy="84" r="9"/><circle cx="30" cy="91" r="9"/><circle cx="80" cy="91" r="9"/></g><path d="M50 80v8M55 79v10M60 80v8M26 88v6M30 87v8M34 88v6M76 88v6M80 87v8M84 88v6" stroke="#7d8a80" stroke-width="1.2"/>';
    case 7: return trefoil(55, 37, 0.62, `fill="${FURS[f][0]}"`);
    case 8: return '<path d="M35 28L32 6L45 17L55 1L65 17L78 6L75 28Q55 21 35 28Z" fill="#6b4a1c" stroke="#f0d49a" stroke-width="1.5" stroke-linejoin="round"/><path d="M36 24Q55 17 74 24" stroke="#f0d49a" stroke-width="1" fill="none"/>';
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

const art = (body) => `<svg viewBox="0 0 120 120" class="art eng" aria-hidden="true">${body}</svg>`;
const HEAD = 'M60 108C44 108 30 97 26 82C23 72 23 62 24 53L24 21L46 38C54 35 66 35 74 38L96 21L96 53C97 62 97 72 94 82C90 97 76 108 60 108Z';

const ART = {
  meltdown: art(`<g class="l"><path d="M60 5a55 55 0 0 1 43 21M112 44a55 55 0 0 1-2 36M100 98a55 55 0 0 1-80 0M10 80a55 55 0 0 1-2-36M17 26A55 55 0 0 1 60 5"/></g><g class="h"><path d="M60 11v7M95 25l-5 5M109 60h-6M25 25l5 5M11 60h6"/></g><path class="k" d="${HEAD}"/><path class="h" d="M31 47V32l11 9M89 47V32l-11 9M36 90q24 12 48 0M42 96q18 9 36 0"/><path class="g" d="M27 60Q43 48 58 70Q41 80 27 60ZM93 60Q77 48 62 70Q79 80 93 60Z"/><path class="b" d="M44 56q5 9 0 17q-5-8 0-17zM76 56q5 9 0 17q-5-8 0-17z"/><path d="M56 84h8l-4 5z"/>`),
  critical: art('<g class="l"><ellipse cx="60" cy="60" rx="54" ry="19" transform="rotate(30 60 60)"/><ellipse cx="60" cy="60" rx="54" ry="19" transform="rotate(-30 60 60)"/><ellipse cx="60" cy="60" rx="54" ry="19" transform="rotate(90 60 60)"/></g><g class="g"><circle cx="107" cy="86" r="4.500"/><circle cx="13" cy="86" r="4.500"/><circle cx="60" cy="6" r="4.500"/></g><circle class="k" cx="60" cy="60" r="27"/><path class="h" d="M41 73q19 12 38 0M45 79q15 8 30 0"/><path class="g" d="M37 58Q60 38 83 58Q60 78 37 58Z"/><path class="b" d="M60 46q7 12 0 25q-7-13 0-25z"/>'),
  coolant: art('<path class="k" d="M34 36q0-9 9-9h34q9 0 9 9v66q0 10-10 10H44q-10 0-10-10z"/><path d="M45 27V13h30v14M41 13h38M51 13V6h18v7"/><path class="g" opacity=".34" d="M38 62q11-6 22 0t22 0v39q0 7-7 7H45q-7 0-7-7z"/><path class="l" d="M38 62q11-6 22 0t22 0M60 68v32M46 76l28 16M74 76L46 92M55 71l5 4 5-4M55 97l5-4 5 4"/><path class="h" d="M41 40v14M46 36v20M93 40q8 6 4 14M100 34q10 8 6 20M27 40q-8 6-4 14M20 34q-10 8-6 20"/>'),
  hiss: art(`<path class="k" d="${HEAD}"/><path class="h" d="M31 47V32l11 9M89 47V32l-11 9M30 74L8 66M30 80L9 84M90 74l22-8M90 80l21 4M46 46l4 8M60 43v9M74 46l-4 8"/><path class="g" d="M29 58L54 66Q50 74 42 73Q31 70 29 58ZM91 58L66 66Q70 74 78 73Q89 70 91 58Z"/><path class="b" d="M42 62h4v9h-4zM74 62h4v9h-4z"/><path class="b" d="M38 84Q60 72 82 84Q80 106 60 106Q40 106 38 84Z"/><path d="M38 84Q60 72 82 84Q80 106 60 106Q40 106 38 84Z"/><path class="w" d="M44 82l5 15 5-17zM66 80l5 17 5-15zM51 104l3-8 4 9zM62 105l4-9 3 8z"/>`),
  nap: art('<path class="g" d="M93 8a20 20 0 1 0 19 28 22 22 0 0 1-19-28z"/><path class="k" d="M15 92C11 66 36 50 66 52C96 54 114 74 109 92C105 106 22 108 15 92Z"/><path class="k" d="M20 88L20 58L33 68q8-3 15 0l13-10v30q-2 14-20 14t-21-14z"/><path d="M27 82q5 5 10 1M44 83q5 4 10-1M39 90h4"/><path d="M62 101q30 2 44-12M72 60q16 4 24 18M66 66q14 4 21 16" class="h"/><path class="l" d="M12 110h98" opacity=".6"/>'),
  overload: art('<path class="k" d="M10 38h26v48H10zM84 38h26v48H84z"/><path class="h" d="M16 46h14M16 54h14M16 62h14M16 70h14M16 78h14M90 46h14M90 54h14M90 62h14M90 70h14M90 78h14"/><path d="M23 38V18h18M97 86v18H79"/><path class="g" d="M71 4L37 64h20l-8 52 35-64H63z"/><path class="l" d="M36 22l-6-9M45 16l-1-10M84 98l6 9M75 104l1 10"/>'),
  peek: art('<circle class="k" cx="60" cy="58" r="50"/><circle cx="60" cy="58" r="43" class="h"/><path d="M60 8v9M110 58h-9M10 58h9M60 108v-9M95 23l-6 6M25 23l6 6M95 93l-6-6M25 93l6-6"/><path class="g" d="M22 58Q60 22 98 58Q60 94 22 58Z"/><path class="b" d="M60 36q11 21 0 45q-11-24 0-45z"/><path class="h" d="M30 38q30-22 60 0M30 80q30 20 60 0"/>'),
  scramble: art('<g transform="rotate(-24 60 74)"><rect class="k" x="26" y="34" width="38" height="56" rx="3"/><path class="h" d="M32 42h26M32 48h26M32 54h26"/></g><g transform="rotate(22 60 74)"><rect class="k" x="56" y="34" width="38" height="56" rx="3"/><path class="h" d="M62 42h26M62 48h26M62 54h26"/></g><rect class="k" x="41" y="32" width="38" height="56" rx="3"/><path class="g" d="M47 58q6-7 12 3q-7 5-12-3zM73 58q-6-7-12 3q7 5 12-3z"/><path class="l" d="M12 52A50 50 0 0 1 96 23M98 10v15H83M108 72A50 50 0 0 1 24 101M22 114V99h15"/>'),
  bribe: art('<path class="k" d="M8 50Q24 26 44 36V66Q24 74 8 50Z"/><circle class="g" cx="24" cy="48" r="4.500"/><path d="M44 51h50M53 34v34M62 36v30M71 39v24M80 43v16M94 51l18-17q-6 17 0 34z"/><path class="h" d="M14 56h14M34 40v22"/><circle class="k" cx="78" cy="91" r="22"/><circle class="l" cx="78" cy="91" r="17"/><path class="g" d="M66 90q6-7 11 3q-7 5-11-3zM90 90q-6-7-11 3q7 5 11-3z"/>'),
  reverse: art('<path class="k" d="M20 26h24v32a16 16 0 0 0 32 0V26h24v32a40 40 0 0 1-80 0z"/><path d="M20 42h24M76 42h24"/><path class="h" d="M26 62a34 34 0 0 0 68 0M32 62a28 28 0 0 0 56 0"/><path class="g" d="M20 26h24v16H20zM76 26h24v16H76z"/><path class="l" d="M50 18h18l-6-6M68 18l-6 6M70 34H52l6-6M52 34l6 6M34 108h52M74 100l12 8-12 7M46 100l-12 8 12 7"/>'),
  bottom: art('<rect class="k" x="22" y="12" width="76" height="15" rx="2"/><rect class="k" x="22" y="31" width="76" height="15" rx="2"/><rect class="k" x="22" y="50" width="76" height="15" rx="2"/><path class="h" d="M30 22h60M30 41h60M30 60h60"/><rect class="g" x="8" y="72" width="76" height="13" rx="2"/><path class="k" d="M112 118V94q0-14-14-14H76q-8 0-8 6t8 6h10v26z"/><path d="M70 84l-9-3M69 88l-9 2M73 92l-7 5"/>'),
  recal: art('<rect class="k" x="10" y="14" width="100" height="92" rx="4"/><path class="h" d="M18 22h84M18 98h84"/><path d="M34 30v60M60 30v60M86 30v60"/><path class="h" d="M26 40h5M26 50h5M26 60h5M26 70h5M26 80h5M52 40h5M52 50h5M52 60h5M52 70h5M52 80h5M78 40h5M78 50h5M78 60h5M78 70h5M78 80h5"/><path class="g" d="M23 64h22v11H23zM49 40h22v11H49zM75 54h22v11H75z"/>'),
  target: art('<circle class="k" cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="33" class="h"/><circle cx="60" cy="60" r="20"/><path d="M60 4v26M60 90v26M4 60h26M90 60h26"/><path class="g" d="M69 26L44 64h14l-7 32 26-40H64z"/>'),
  contain: art(`<path class="k" d="M22 24v72q38 20 76 0V24"/><ellipse class="k" cx="60" cy="24" rx="38" ry="12"/><ellipse class="h" cx="60" cy="24" rx="29" ry="8"/><path d="M22 44q38 19 76 0M22 50q38 19 76 0M22 84q38 19 76 0M22 90q38 19 76 0"/><path class="h" d="M28 58v24M34 61v24M92 58v24M86 61v24"/>${trefoil(60, 77, 1.05)}`),
};

const PORTRAIT = {
  cat1: ['1-0', '<path d="M17 42Q55 24 93 42" stroke="#c3d0de" stroke-width="2.4" fill="none"/><circle cx="55" cy="25" r="12" fill="#1b211d" stroke="#c3d0de" stroke-width="1.8"/><circle cx="55" cy="25" r="3" fill="#c3d0de"/><path d="M31 76Q55 68 79 76Q80 95 55 104Q30 95 31 76Z" fill="#26302b" stroke="#c3d0de" stroke-width="1.4"/><path d="M34 82q21-7 42 0M36 89q19-6 38 0" stroke="#7f8c81" stroke-width="1" fill="none"/>'],
  cat2: ['9-7', ''],
  cat3: ['2-0', '<path d="M8 46Q55 2 102 46L98 74Q55 50 12 74Z" fill="#0b0d0c" fill-opacity=".5" stroke="#a98af0" stroke-width="1.4"/><path d="M20 40L30 66M36 30L44 61M55 26V59M74 30L66 61M90 40L80 66M12 58Q55 32 98 58" stroke="#a98af0" stroke-width=".9" fill="none" opacity=".8"/>'],
  cat4: ['5-0', '<path d="M30 25L33-6H77L80 25Z" fill="#0c0f0d" stroke="#d8b25a" stroke-width="1.6"/><path d="M31 15H79L80 25H30Z" fill="#5a4316"/><ellipse cx="55" cy="26" rx="42" ry="6" fill="#0c0f0d" stroke="#d8b25a" stroke-width="1.6"/>'],
  cat5: ['4-5', '<path d="M27 36L43 82M24 46l9-4M29 60l9-4M34 73l9-4" stroke="#b98a7e" stroke-width="2.2" fill="none" stroke-linecap="round"/>'],
};

export function cardArt(k) {
  if (ART[k]) return ART[k];
  const p = PORTRAIT[k];
  if (!p) return '';
  const [f, a] = parse(p[0]);
  return scope(`<svg viewBox="-2 -10 114 122" class="art cat" aria-hidden="true">${defs(FURS[f])}${head(f, a, 'normal')}${p[1]}</svg>`);
}
export const BACK = '<svg viewBox="0 0 100 140" class="bk" aria-hidden="true"><g fill="none" stroke="#5d6b57" stroke-width="1"><rect x="6" y="6" width="88" height="128"/><rect x="10" y="10" width="80" height="120" opacity=".5"/><path d="M50 10L90 70L50 130L10 70Z" opacity=".55"/><path d="M50 26L79 70L50 114L21 70Z" opacity=".4"/></g><path d="M22 62Q36 52 48 74Q33 82 22 62ZM78 62Q64 52 52 74Q67 82 78 62Z" fill="#8fcf5c"/><path d="M36 60q4 7 0 14q-4-7 0-14zM64 60q4 7 0 14q-4-7 0-14z" fill="#040604"/></svg>';
