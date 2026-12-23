export const FURS = [
  ['#ff9440', '#d95f16', '#fff0dd'],
  ['#9a9ab0', '#66667f', '#eceaf5'],
  ['#3c3560', '#1c1440', '#8f86bd'],
  ['#fbf7ff', '#c9bfe6', '#ffffff'],
  ['#d28a52', '#935027', '#fbe2c6'],
  ['#ffcf52', '#d6951a', '#fff6d6'],
  ['#b0805f', '#74492c', '#f0d9c5'],
  ['#6b86d6', '#3c51a0', '#dbe4ff'],
  ['#ff94ab', '#d65676', '#ffe6ec'],
  ['#5fd08a', '#2b9358', '#dcfbe7'],
  ['#b88cff', '#7a4ccc', '#efe3ff'],
  ['#5a4038', '#33211c', '#c9a898'],
];
export const ACCS = ['None', 'Goggles', 'Hard hat', 'Headphones', 'Bow tie', 'Specs', 'Gas mask', 'Antenna', 'Crown'];
const INK = '#1c1440';

const parse = (a) => {
  const [f, x] = String(a || '0-0').split('-').map((n) => Number(n) || 0);
  return [Math.abs(f) % FURS.length, Math.abs(x) % ACCS.length];
};
function tint(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)).join()})`;
}

let uid = 0;
const scope = (svg) => {
  const n = ++uid;
  return svg.replace(/id="(\w+)"/g, `id="$1_${n}"`).replace(/url\(#(\w+)\)/g, `url(#$1_${n})`);
};
const lin = (id, a, b) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const rad = (id, a, b, c) => `<radialGradient id="${id}" cx=".34" cy=".22" r=".95"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const shine = (x, y, rx, ry, r = -24, o = 0.6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="#fff" opacity="${o}"/>`;

function eyes(mood) {
  const s = `stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"`;
  if (mood === 'dead') return `<path d="M31 49l13 13M44 49L31 62M66 49l13 13M79 49L66 62" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M31 49l13 13M44 49L31 62M66 49l13 13M79 49L66 62" ${s}/>`;
  if (mood === 'happy') return `<path d="M29 59q8-13 17 0M64 59q8-13 17 0" ${s}/>`;
  if (mood === 'sleep') return `<path d="M29 55q8 9 17 0M64 55q8 9 17 0" ${s}/>`;
  if (mood === 'hiss') return `<path d="M27 46l22 10q-4 13-14 10-9-4-8-20zM83 46L61 56q4 13 14 10 9-4 8-20z" fill="#ffe14a"/><ellipse cx="39" cy="57" rx="2.6" ry="6" fill="${INK}"/><ellipse cx="71" cy="57" rx="2.6" ry="6" fill="${INK}"/>`;
  const [r, p] = mood === 'scared' ? [14, 5] : [12, 8.5];
  return [38, 72].map((x) => `<circle cx="${x}" cy="55" r="${r}" fill="#fff"/><circle cx="${x + (x < 55 ? 1.5 : -1.5)}" cy="56" r="${p}" fill="${INK}"/><circle cx="${x + (x < 55 ? 4 : 1)}" cy="52" r="${p * 0.34}" fill="#fff"/>`).join('');
}
function mouth(mood) {
  if (mood === 'hiss') return `<path d="M37 74q18-9 36 0-2 22-18 22T37 74z" fill="#7a0f34"/><path d="M42 74l4 11 4-12zM60 73l4 12 4-11z" fill="#fff"/><path d="M47 91q8-7 16 0-8 6-16 0z" fill="#ff7a9a"/>`;
  if (mood === 'scared') return '<ellipse cx="55" cy="86" rx="6" ry="7" fill="#7a0f34"/>';
  if (mood === 'happy') return '<path d="M44 80q11 17 22 0z" fill="#7a0f34"/><ellipse cx="55" cy="88" rx="5" ry="3" fill="#ff7a9a"/>';
  return '';
}
function acc(i) {
  switch (i) {
    case 1: return `<rect x="14" y="48" width="82" height="11" rx="5" fill="#ff4f7b"/>${[38, 72].map((x) => `<circle cx="${x}" cy="55" r="17" fill="#fff"/><circle cx="${x}" cy="55" r="12.5" fill="#46d3ff"/><circle cx="${x}" cy="56" r="6.5" fill="${INK}"/>${shine(x - 5, 49, 5, 3)}`).join('')}`;
    case 2: return `<path d="M20 38q4-32 35-32t35 32z" fill="#ffcf3f"/><rect x="12" y="33" width="86" height="10" rx="5" fill="#ffb21f"/><rect x="48" y="2" width="14" height="32" rx="7" fill="#ffe27a"/>${shine(34, 20, 8, 4)}`;
    case 3: return `<path d="M13 58q0-50 42-50t42 50" stroke="#fff" stroke-width="8" fill="none"/><rect x="4" y="46" width="18" height="30" rx="9" fill="#ff4f7b"/><rect x="88" y="46" width="18" height="30" rx="9" fill="#ff4f7b"/>${shine(10, 54, 3, 6, 0)}`;
    case 4: return `<path d="M55 101L33 89v24zM55 101l22-12v24z" fill="#ff4f7b" stroke="#ff4f7b" stroke-width="5" stroke-linejoin="round"/><circle cx="55" cy="101" r="7" fill="#d92b58"/>`;
    case 5: return `<g fill="none" stroke="${INK}" stroke-width="5"><circle cx="38" cy="55" r="15"/><circle cx="72" cy="55" r="15"/><path d="M52 52q3-3 6 0"/></g>`;
    case 6: return `<path d="M31 72q24-11 48 0 2 26-24 30-26-4-24-30z" fill="#4b5a86"/><circle cx="55" cy="87" r="11" fill="#c6d0f2"/><g fill="#4b5a86"><circle cx="51" cy="84" r="2"/><circle cx="59" cy="84" r="2"/><circle cx="55" cy="91" r="2"/></g><circle cx="31" cy="90" r="8" fill="#ffcf3f"/><circle cx="79" cy="90" r="8" fill="#ffcf3f"/>`;
    case 7: return `<path d="M55 28q-4-10 2-18" stroke="#c9bfe6" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="57" cy="8" r="8" fill="#ff4f7b"/>${shine(54, 5, 3, 2)}`;
    case 8: return `<path d="M28 31L24 7l16 11L55 1l15 17 16-11-4 24q-27 9-54 0z" fill="#ffcf3f" stroke="#ffcf3f" stroke-width="4" stroke-linejoin="round"/><circle cx="55" cy="22" r="4.5" fill="#ff4f7b"/><circle cx="38" cy="25" r="3.5" fill="#4aa8ff"/><circle cx="72" cy="25" r="3.5" fill="#4aa8ff"/>`;
    default: return '';
  }
}
const furDefs = (f) => `<defs>${rad('fu', tint(FURS[f][0], 0.42), FURS[f][0], FURS[f][1])}</defs>`;
function head(f, a, mood) {
  const [fur, dark, light] = FURS[f];
  const wh = f === 3 ? '#a99ccf' : '#ffffff';
  const ear = (p) => `<path d="${p}" fill="${fur}" stroke="${fur}" stroke-width="9" stroke-linejoin="round"/>`;
  return `${ear('M20 48L20 15l27 17z')}${ear('M90 48l0-33-27 17z')}
    <path d="M24 38V22l14 9z" fill="#ff8fae" stroke="#ff8fae" stroke-width="4" stroke-linejoin="round"/><path d="M86 38V22l-14 9z" fill="#ff8fae" stroke="#ff8fae" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="55" cy="63" rx="44" ry="38" fill="url(#fu)"/>
    ${f % 3 === 0 ? `<path d="M55 29v11M44 31l2 9M66 31l-2 9" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>` : ''}
    ${shine(30, 40, 11, 5.5, -38)}
    ${eyes(mood)}
    ${mood === 'hiss' ? '' : `<ellipse cx="47.5" cy="77" rx="10" ry="8.5" fill="${light}"/><ellipse cx="62.5" cy="77" rx="10" ry="8.5" fill="${light}"/>`}
    ${mouth(mood)}
    <path d="M49 69q6-4 12 0-1 6-6 6t-6-6z" fill="#ff4f7b"/>
    <path d="M27 74L8 71M27 81L9 85M83 74l19-3M83 81l18 4" stroke="${wh}" stroke-width="2.6" stroke-linecap="round"/>
    ${acc(a)}`;
}

export function catSvg(avatar, mood = 'normal', cls = '') {
  const [f, a] = parse(avatar);
  return scope(`<svg class="cat ${cls}" viewBox="0 0 110 110" aria-hidden="true">${furDefs(f)}${head(f, a, mood)}</svg>`);
}

export function figSvg(avatar, mood = 'normal') {
  const [f, a] = parse(avatar);
  const [fur, dark, light] = FURS[f];
  return scope(`<svg class="fig" viewBox="0 0 110 142" aria-hidden="true">${furDefs(f)}
    <path d="M78 126q26 2 22-20-2-12-11-9" stroke="${dark}" stroke-width="10" fill="none" stroke-linecap="round"/>
    <ellipse cx="55" cy="112" rx="30" ry="27" fill="url(#fu)"/><ellipse cx="55" cy="119" rx="17" ry="17" fill="${light}"/>
    <ellipse cx="38" cy="135" rx="13" ry="7" fill="${fur}"/><ellipse cx="72" cy="135" rx="13" ry="7" fill="${fur}"/>
    <ellipse cx="30" cy="106" rx="8" ry="12" transform="rotate(24 30 106)" fill="${fur}"/><ellipse cx="80" cy="106" rx="8" ry="12" transform="rotate(-24 80 106)" fill="${fur}"/>
    ${head(f, a, mood)}</svg>`);
}

const svg = (defs, body) => `<svg viewBox="0 0 120 120" class="art"><defs>${defs}</defs>${body}</svg>`;
const mini = (f, a, mood, tr) => `${furDefs(f)}<g transform="${tr}">${head(f, a, mood)}</g>`;
const STAR = 'M0-15L4.6-5.2 15-4.3 7.2 3 9.5 13.5 0 8-9.5 13.5-7.2 3-15-4.3-4.6-5.200z';

const ART = {
  meltdown: svg(rad('bm', '#8b7bd8', '#3a2a86', '#150c3a') + '<radialGradient id="hz"><stop offset="0" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>',
    `<circle cx="60" cy="66" r="60" fill="url(#hz)"/><path d="M28 48V22l24 16zM92 48V22L68 38z" fill="#2a1d68" stroke="#2a1d68" stroke-width="8" stroke-linejoin="round"/>
    <path d="M60 30q-2-16 14-19" stroke="#ffe9c4" stroke-width="7" fill="none" stroke-linecap="round"/><g transform="translate(82 13)"><path d="${STAR}" fill="#ff5a1f"/><path d="${STAR}" transform="scale(.55)" fill="#ffe14a"/></g>
    <circle cx="60" cy="72" r="40" fill="url(#bm)"/>${shine(42, 48, 12, 6, -36, 0.75)}
    <path d="M36 62l20 9q-4 11-12 9-8-3-8-18zM84 62l-20 9q4 11 12 9 8-3 8-18z" fill="#ff4f3b"/><circle cx="46" cy="73" r="3" fill="#fff3a6"/><circle cx="74" cy="73" r="3" fill="#fff3a6"/>
    <path d="M38 88q22 12 44 0-4 17-22 17T38 88z" fill="#fff"/><path d="M49 92v11M60 94v11M71 92v11" stroke="#2a1d68" stroke-width="3"/>`),
  critical: svg(rad('cr', '#ffd1ff', '#e040fb', '#6a11b8') + '<radialGradient id="cz"><stop offset="0" stop-color="#ff8bff"/><stop offset="1" stop-color="#b63bff" stop-opacity="0"/></radialGradient>',
    `<circle cx="60" cy="60" r="60" fill="url(#cz)"/><g fill="none" stroke="#fff" stroke-width="6"><ellipse cx="60" cy="60" rx="52" ry="18" transform="rotate(30 60 60)"/><ellipse cx="60" cy="60" rx="52" ry="18" transform="rotate(-30 60 60)"/><ellipse cx="60" cy="60" rx="52" ry="18" transform="rotate(90 60 60)"/></g>
    <g fill="#ffe14a"><circle cx="105" cy="86" r="8"/><circle cx="15" cy="86" r="8"/><circle cx="60" cy="8" r="8"/></g>
    <circle cx="60" cy="60" r="25" fill="url(#cr)"/>${shine(50, 48, 8, 4)}<circle cx="51" cy="61" r="5" fill="#2a0a52"/><circle cx="69" cy="61" r="5" fill="#2a0a52"/><path d="M51 72q9-8 18 0" stroke="#2a0a52" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  coolant: svg(lin('cl', '#d9fbff', '#4fd2ff') + lin('cp', '#ffe27a', '#ffb21f'),
    `<rect x="30" y="26" width="60" height="86" rx="22" fill="#fff"/><path d="M37 56q12-8 23 0t23 0v34a16 16 0 0 1-16 16H53a16 16 0 0 1-16-16z" fill="url(#cl)"/><rect x="42" y="8" width="36" height="24" rx="8" fill="url(#cp)"/>
    <g stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M60 60v38M44 69.500l32 19M76 69.500l-32 19"/></g><g stroke="#1b7fd0" stroke-width="3.5" stroke-linecap="round"><path d="M60 60v38M44 69.500l32 19M76 69.500l-32 19"/></g>${shine(40, 48, 4, 13, 8, 0.9)}`),
  hiss: scope(`<svg viewBox="0 0 120 120" class="art"><g stroke="#ffe14a" stroke-width="7" stroke-linecap="round"><path d="M12 36l12 8M108 36l-12 8M6 66h12M114 66h-12M60 2v9"/></g>${mini(2, 0, 'hiss', 'translate(9 12) scale(.93)')}</svg>`),
  nap: scope(`<svg viewBox="0 0 120 120" class="art"><path d="M94 6a21 21 0 1 0 20 30 24 24 0 0 1-20-30z" fill="#ffe14a"/><g fill="#fff" font-family="Fredoka,sans-serif" font-weight="700"><text x="6" y="30" font-size="26">Z</text><text x="28" y="18" font-size="17">z</text></g>${mini(0, 0, 'sleep', 'translate(8 20) scale(.9)')}</svg>`),
  overload: svg(lin('bt', '#fff7b8', '#ffc21f') + rad('bx', '#7a68d8', '#43309c', '#241552'),
    `<rect x="14" y="34" width="82" height="62" rx="16" fill="url(#bx)"/><rect x="96" y="52" width="12" height="26" rx="6" fill="#fff"/><rect x="23" y="44" width="15" height="42" rx="6" fill="#ff4f7b"/><rect x="42" y="44" width="15" height="42" rx="6" fill="#ff9340"/>
    <path d="M72 4L34 66h24l-9 50 46-68H70z" fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="M72 4L34 66h24l-9 50 46-68H70z" fill="url(#bt)" stroke="#ffc21f" stroke-width="2" stroke-linejoin="round"/>`),
  peek: svg(rad('gl', '#e6fbff', '#7de0ff', '#2e8fe0'),
    `<path d="M78 80l24 24" stroke="#fff" stroke-width="20" stroke-linecap="round"/><path d="M78 80l24 24" stroke="#ff9340" stroke-width="11" stroke-linecap="round"/><circle cx="52" cy="52" r="44" fill="#fff"/><circle cx="52" cy="52" r="34" fill="url(#gl)"/>
    <path d="M24 52q28-34 56 0-28 32-56 0z" fill="#fff"/><circle cx="52" cy="52" r="14" fill="#3b2a78"/><circle cx="57" cy="47" r="5" fill="#fff"/>${shine(34, 32, 9, 4, -40, 0.9)}`),
  scramble: svg(rad('cb', '#ffb38a', '#f2541b', '#b8330a'),
    `<g transform="rotate(-20 50 64)"><rect x="24" y="30" width="46" height="66" rx="10" fill="#fff"/><rect x="30" y="36" width="34" height="54" rx="6" fill="#4aa8ff"/></g><g transform="rotate(16 74 64)"><rect x="50" y="28" width="46" height="66" rx="10" fill="#fff"/><rect x="56" y="34" width="34" height="54" rx="6" fill="url(#cb)"/></g>
    <g fill="none" stroke="#ffe14a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 52A52 52 0 0 1 76 11M62 5l15 6-8 14"/><path d="M110 68a52 52 0 0 1-66 41M58 115l-15-6 8-14"/></g>`),
  bribe: svg(rad('fi', '#c9f3ff', '#4ab8ff', '#1d6ed0') + rad('co', '#fff3a6', '#ffcf3f', '#e08e00'),
    `<path d="M84 50l28-20q-4 24 0 46L84 58z" fill="#2b8ae6" stroke="#2b8ae6" stroke-width="6" stroke-linejoin="round"/><path d="M8 54q38-46 84-2-44 46-84 2z" fill="url(#fi)" stroke="#fff" stroke-width="5"/><path d="M52 34q12 20 0 40" stroke="#fff" stroke-width="5" fill="none" opacity=".7" stroke-linecap="round"/><circle cx="32" cy="50" r="8" fill="#fff"/><circle cx="33" cy="51" r="4.5" fill="${INK}"/>${shine(48, 36, 12, 4, -14, 0.7)}
    <circle cx="82" cy="90" r="25" fill="#fff"/><circle cx="82" cy="90" r="21" fill="url(#co)"/><path d="M82 77v26M88 82c-2-4-12-4-12 2 0 7 13 4 13 11 0 6-12 6-14 1" stroke="#a86400" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  reverse: svg(rad('mg', '#ffa0b4', '#ff3f6e', '#b81644'),
    `<path d="M24 30v26a36 36 0 0 0 72 0V30" stroke="#fff" stroke-width="35" fill="none"/><path d="M24 42v14a36 36 0 0 0 72 0V42" stroke="url(#mg)" stroke-width="25" fill="none"/><rect x="11.5" y="18" width="25" height="24" rx="4" fill="#d9e2ff"/><rect x="83.5" y="18" width="25" height="24" rx="4" fill="#d9e2ff"/>
    <g fill="none" stroke="#ffe14a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M50 24h20M63 15l9 9-9 9M70 50H50M57 41l-9 9 9 9"/></g>${shine(26, 62, 4, 11, -14, 0.6)}`),
  bottom: svg(lin('bo', '#fff3a6', '#ffb21f'),
    `<g fill="#fff"><rect x="18" y="14" width="84" height="19" rx="9"/><rect x="18" y="37" width="84" height="19" rx="9"/><rect x="18" y="60" width="84" height="19" rx="9"/></g><g fill="#c4b8f0"><rect x="18" y="27" width="84" height="6" rx="3"/><rect x="18" y="50" width="84" height="6" rx="3"/><rect x="18" y="73" width="84" height="6" rx="3"/></g><rect x="30" y="84" width="84" height="20" rx="10" fill="#fff"/><rect x="33" y="87" width="78" height="14" rx="7" fill="url(#bo)"/><path d="M8 82v14h14M15 89l7 7-7 7" stroke="#ffe14a" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  recal: svg(rad('re', '#7a68d8', '#43309c', '#241552'),
    `<rect x="6" y="14" width="108" height="92" rx="22" fill="#fff"/><rect x="14" y="22" width="92" height="76" rx="15" fill="url(#re)"/><g stroke="#8f7fe0" stroke-width="7" stroke-linecap="round"><path d="M34 36v48M60 36v48M86 36v48"/></g><rect x="22" y="62" width="24" height="16" rx="8" fill="#ff4f7b"/><rect x="48" y="38" width="24" height="16" rx="8" fill="#ffcf3f"/><rect x="74" y="54" width="24" height="16" rx="8" fill="#36d6c3"/>`),
  target: svg(lin('tb', '#fff7b8', '#ffc21f'),
    `<circle cx="56" cy="64" r="50" fill="#fff"/><circle cx="56" cy="64" r="42" fill="#ff3f6e"/><circle cx="56" cy="64" r="29" fill="#fff"/><circle cx="56" cy="64" r="16" fill="#ff3f6e"/><path d="M92 2L62 48h18l-22 32 48-40H86l22-38z" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M92 2L62 48h18l-22 32 48-40H86l22-38z" fill="url(#tb)"/>${shine(30, 38, 11, 5, -44, 0.6)}`),
  contain: svg(lin('ba', '#ffe27a', '#ffa91f'),
    `<path d="M22 24v72q38 22 76 0V24z" fill="url(#ba)"/><ellipse cx="60" cy="24" rx="38" ry="14" fill="#fff"/><ellipse cx="60" cy="24" rx="29" ry="9" fill="#3b2a78"/><path d="M22 46q38 20 76 0v9q-38 20-76 0zM22 84q38 20 76 0v9q-38 20-76 0z" fill="#fff" opacity=".85"/><circle cx="60" cy="74" r="18" fill="#3b2a78"/><g fill="#ffe14a"><path d="M60 74l-7-12.500a14 14 0 0 1 14 0zM60 74h14.500a14 14 0 0 1-7.3 12.500zM60 74l-7.2 12.500A14 14 0 0 1 45.5 74z"/></g>${shine(32, 62, 3.5, 15, 4, 0.7)}`),
};
const CATS = { cat1: '7-1', cat2: '9-7', cat3: '3-3', cat4: '2-8', cat5: '4-4' };

export function cardArt(k) {
  if (ART[k]) return scope(ART[k]);
  return CATS[k] ? catSvg(CATS[k], k === 'cat2' ? 'happy' : 'normal', 'art') : '';
}
export const BACK = `<svg viewBox="0 0 110 100" aria-hidden="true"><path d="M20 46V13l27 17h16l27-17v33a42 38 0 1 1-70 0z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="M27 54l19 8M83 54l-19 8" stroke="#f2541b" stroke-width="8" stroke-linecap="round"/><path d="M36 80l9-7 10 7 10-7 9 7" stroke="#f2541b" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
