import { CARDS, placed, key } from './rules.js';
import { ic } from '../../shared/icons.js';
import * as J from '../../shared/juice.js';

export const CELL = 72;
const MIN_TILE = 35;
const svgCache = new Map();
const SEG = { 1: [50, 0], 2: [100, 50], 4: [50, 100], 8: [0, 50] };

function rng(seed) {
  let h = seed;
  return () => { h = (h * 9301 + 49297) % 233280; return h / 233280; };
}
const mix = (a, b, k) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0')).join('')}`; };

const STONE = ['#17130f', '#4c4238'];
const ASH = ['#121315', '#474a4f'];
const GOLD = ['#7c4508', '#ffe39a'];
const COAL = ['#0b0a0a', '#35302c'];
const ICE = ['#1f4b57', '#c9f2f2'];

function facet(x, y, r, [lo, hi], seed, squash = 0.86) {
  const q = rng(seed);
  const n = 6 + Math.floor(q() * 2);
  const pts = Array.from({ length: n }, (_, i) => { const a = (i + q() * 0.5) / n * Math.PI * 2; const d = r * (0.84 + q() * 0.24); return [x + Math.cos(a) * d, y + Math.sin(a) * d * squash]; });
  const cx = x - r * 0.16;
  const cy = y - r * 0.24;
  const f = (v) => v.toFixed(1);
  return pts.map((p, i) => {
    const b = pts[(i + 1) % n];
    const mx = (p[0] + b[0]) / 2 - cx;
    const my = (p[1] + b[1]) / 2 - cy;
    const l = Math.max(0, Math.min(1, 0.5 - (mx * 0.5 + my * 0.86) / Math.hypot(mx, my) * 0.46 + (q() - 0.5) * 0.12));
    const c = mix(lo, hi, l);
    return `<path d="M${f(cx)} ${f(cy)}L${f(p[0])} ${f(p[1])}L${f(b[0])} ${f(b[1])}Z" fill="${c}" stroke="${c}" stroke-width=".6"/>`;
  }).join('');
}
const crystal = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-6 9V-8L0-19 6-8V9L0 14Z" fill="#2f6f7c"/><path d="M-6 9V-8L0-19V14Z" fill="#9fdfe2"/><path d="M0-19 6-8 0-5-6-8Z" fill="#e6fdfb"/><path d="M6 11V-1L11-8 15 0V9L11 13Z" fill="#245a66"/><path d="M6 11V-1L11-8V13Z" fill="#74bcc4"/><path d="M-7 12V2L-11-4-15 3V10Z" fill="#1d4b57"/></g>`;

function rock(seed, pal = STONE) {
  const q = rng(seed);
  let o = '';
  for (const [cx, cy] of [[13, 13], [87, 13], [13, 87], [87, 87]]) {
    for (let i = 0; i < 3; i++) o += facet(cx + (q() - 0.5) * 20, cy + (q() - 0.5) * 20, 7 + q() * 7, pal, Math.floor(q() * 99991));
  }
  return `<g opacity=".78">${o}</g>`;
}
const rim = '<path d="M.8 99.2V.8H99.2" fill="none" stroke="#fff0d6" stroke-opacity=".2" stroke-width="1.6"/><path d="M99.2.8V99.2H.8" fill="none" stroke="#000" stroke-opacity=".75" stroke-width="1.6"/>';

const FULL = { 5: 'M50 0V100', 10: 'M0 50H100', 3: 'M50 0Q50 50 100 50', 6: 'M100 50Q50 50 50 100', 9: 'M50 0Q50 50 0 50', 12: 'M0 50Q50 50 50 100' };
const armsOf = (m) => [1, 2, 4, 8].filter((x) => m & x);
const arm = (x, len) => { const [ex, ey] = SEG[x]; return `M${ex} ${ey}L${ex + (50 - ex) * (len / 50)} ${ey + (50 - ey) * (len / 50)}`; };
const PROP = { 1: 'M25 5H75', 2: 'M95 25V75', 4: 'M25 95H75', 8: 'M5 25V75' };
const props = (m) => `<g fill="none">${armsOf(m).map((x) => `<path d="${PROP[x]}" stroke="#0a0604" stroke-width="8.5"/><path class="tp" d="${PROP[x]}" stroke-width="5.2"/><path class="tq" d="${PROP[x]}" stroke-width="1.1"/>`).join('')}</g>`;

function tunnel(ds, { hub = false, cap = 'butt' } = {}) {
  const pass = (cls, w, extra = '') => ds.map((d) => `<path class="${cls}" d="${d}" stroke-width="${w}"${extra}/>`).join('');
  const dash = ' stroke-dasharray="4.2 8.3" stroke-dashoffset="-4.15"';
  const h = (cls, r) => (hub ? `<circle class="${cls} hb" cx="50" cy="50" r="${r}"/>` : '');
  return `<g fill="none" stroke-linecap="${cap}">${pass('tw', 49)}${h('tw', 24.5)}${pass('te', 42)}${h('te', 21)}${pass('tf', 38)}${h('tf', 19)}</g><g fill="none">${pass('ts', 27, dash)}${pass('tr', 16)}${pass('tf', 11.5)}${pass('ts', 11.5, dash)}${hub ? '<circle class="ts hb" cx="50" cy="50" r="14.5"/><circle class="tr hb" cx="50" cy="50" r="12"/><circle class="tf hb" cx="50" cy="50" r="9.6"/><path class="tr" d="M50 40.5V59.5M40.5 50H59.5" stroke-width="2.2"/>' : ''}</g>`;
}
const through = (m) => (FULL[m] ? tunnel([FULL[m]]) : tunnel(armsOf(m).map((x) => arm(x, 50)), { hub: true })) + props(m);
const plank = (r, y = 50) => `<g transform="rotate(${r} 50 ${y})"><rect x="17" y="${y - 6}" width="66" height="13" fill="#0a0604" opacity=".7"/><rect x="17" y="${y - 7}" width="66" height="12" fill="#6d4526"/><path d="M17 ${y - 6.3}H83M20 ${y - 2}H61M40 ${y + 1.5}H80" stroke="#a87545" stroke-width="1" opacity=".8"/><circle cx="23" cy="${y - 1}" r="1.9" fill="#0d0906"/><circle cx="77" cy="${y - 1}" r="1.9" fill="#0d0906"/></g>`;

function frame(inner, seed = 7) {
  return `<svg class="tt-t" viewBox="0 0 100 100" style="background-position:${seed % 97}% ${(seed * 7) % 89}%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}${rim}</svg>`;
}

export function tileSvg(k, r = 0) {
  const id = k + ':' + r;
  if (svgCache.has(id)) return svgCache.get(id);
  const seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 233280;
  let out = '';
  if (k === 'start') {
    out = frame(rock(seed) + through(15)
      + '<circle cx="50" cy="50" r="27" fill="#ffb45e" opacity=".3"/><circle cx="50" cy="50" r="20" fill="#120b06"/><circle cx="50" cy="50" r="17.5" fill="none" stroke="#c98a45" stroke-width="2.4"/><circle cx="50" cy="50" r="12.5" fill="#ff9c3d"/><circle cx="50" cy="50" r="8" fill="#ffe7b5"/><path d="M50 32.5V67.5M32.5 50H67.5M37.6 37.6 62.4 62.4M62.4 37.6 37.6 62.4" stroke="#2b1709" stroke-width="2.4"/><circle cx="50" cy="50" r="4" fill="#c98a45"/>', seed);
  } else if (k === 'back') {
    out = frame(rock(seed, ASH)
      + '<path d="M53 6 46 24 57 37 42 52 55 66 45 80 51 95" fill="none" stroke="#000" stroke-width="11" stroke-linejoin="round"/><path d="M53 6 46 24 57 37 42 52 55 66 45 80 51 95" fill="none" stroke="#35556d" stroke-width="4.6" stroke-linejoin="round"/><path d="M53 6 46 24 57 37 42 52 55 66 45 80 51 95" fill="none" stroke="#a9cfe6" stroke-width="1.3" stroke-linejoin="round"/>'
      + '<g fill="#101113"><rect x="0" y="22" width="100" height="12"/><rect x="0" y="67" width="100" height="12"/></g><path d="M0 22.7H100M0 67.7H100" stroke="#6d757c" stroke-width="1.4"/><g fill="#7c858c"><circle cx="10" cy="28" r="2.2"/><circle cx="90" cy="28" r="2.2"/><circle cx="10" cy="73" r="2.2"/><circle cx="90" cy="73" r="2.2"/><circle cx="50" cy="28" r="2.2"/><circle cx="50" cy="73" r="2.2"/></g>', seed);
  } else if (k === 'gold' || k === 'rockL' || k === 'rockR') {
    const mask = k === 'gold' ? 15 : k === 'rockL' ? 9 : 12;
    const m = r ? ((mask << 2) | (mask >> 2)) & 15 : mask;
    out = k === 'gold'
      ? frame(rock(seed, GOLD) + through(m) + '<circle cx="50" cy="50" r="38" fill="#ffcf6b" opacity=".34"/><circle cx="50" cy="50" r="29" fill="#fff0bd" opacity=".34"/>' + facet(50, 47, 22, GOLD, 41) + facet(31, 60, 12, GOLD, 97) + facet(69, 61, 13, GOLD, 53) + facet(50, 69, 9, GOLD, 71) + '<path d="M43 30V40M38 35H48M70 48v7M66.5 51.5h7" stroke="#fffdf2" stroke-width="1.5"/>', seed)
      : frame(rock(seed, ASH) + through(m) + facet(44, 51, 19, ASH, 23) + facet(64, 43, 12, ASH, 61) + facet(60, 65, 10, COAL, 89) + facet(34, 68, 7, ASH, 17), seed);
  } else {
    const c = CARDS[k];
    const { mask, groups } = placed(k, r);
    let inner = rock(seed, c.dead ? COAL : STONE);
    if (c.bridge) {
      inner += tunnel([FULL[groups[0]] || FULL[5]]) + props(5);
      inner += '<rect y="22" width="100" height="61" fill="#000" opacity=".62"/><rect y="24" width="100" height="52" fill="#3b2412"/><path d="M8 24V76M20 24V76M32 24V76M44 24V76M56 24V76M68 24V76M80 24V76M92 24V76" stroke="#1c0f07" stroke-width="1.6"/>' + `<g fill="none"><path class="ts" d="M0 50H100" stroke-width="27" stroke-dasharray="4.2 8.3"/><path class="tr" d="M0 50H100" stroke-width="16"/><path class="tf" d="M0 50H100" stroke-width="11.5"/><path class="ts" d="M0 50H100" stroke-width="11.5" stroke-dasharray="4.2 8.3"/></g>` + '<path d="M0 26H100M0 74H100" stroke="#8b5a2e" stroke-width="5"/><path d="M0 24H100M0 72H100" stroke="#c99058" stroke-width="1.2"/>';
    } else if (c.dead) {
      inner += tunnel(armsOf(mask).map((x) => arm(x, 27))) + props(mask);
      inner += '<circle cx="50" cy="50" r="27" fill="#060404" opacity=".8"/>' + facet(40, 44, 13, STONE, seed + 3) + facet(61, 46, 14, STONE, seed + 9) + facet(48, 62, 13, COAL, seed + 5) + facet(65, 63, 8, STONE, seed + 1) + plank(32) + plank(-32);
    } else inner += through(mask);
    if (c.crystal) inner += crystal(r ? 82 : 18, r ? 80 : 22, 0.92, r ? -14 : 12);
    if (c.door) {
      const amber = c.door === 'a';
      const [d0, d1, d2] = amber ? ['#7a3c0c', '#e8923d', '#ffd9a0'] : ['#14325c', '#4b86cc', '#c4e0ff'];
      inner += `<rect x="26" y="20" width="48" height="60" fill="#060404"/><rect x="29" y="22" width="42" height="56" fill="${d0}"/><rect x="33" y="26" width="34" height="48" fill="${d1}"/><path d="M44.3 26V74M55.7 26V74" stroke="${d0}" stroke-width="1.5"/><path d="M29 35H71M29 65H71" stroke="#17120e" stroke-width="5"/><path d="M29 33.2H71M29 63.2H71" stroke="${d2}" stroke-width="1" opacity=".7"/><circle cx="50" cy="50" r="11.5" fill="#120d0a"/>${amber ? `<path d="M50 42 57.5 55H42.5Z" fill="${d2}"/>` : `<rect x="44" y="44" width="12" height="12" fill="${d2}"/>`}`;
    }
    if (c.ladder) inner += '<circle cx="50" cy="50" r="21" fill="#050303"/><g fill="none" stroke="#0a0604" stroke-width="9"><path d="M39 17V83M61 17V83"/></g><g fill="none" stroke="#a8713d" stroke-width="5.2"><path d="M39 17V83M61 17V83"/><path d="M39 27H61M39 39H61M39 51H61M39 63H61M39 75H61" stroke-width="4"/></g><path d="M37.3 17V83M59.3 17V83" stroke="#e2ad74" stroke-width="1.1"/>';
    out = frame(inner, seed);
  }
  svgCache.set(id, out);
  return out;
}

const eng = (inner) => `<svg class="eng" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${inner}</svg>`;
const raw = (inner, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
const B = 'fill="currentColor" fill-opacity=".16"';
const cuff = (x) => `<circle cx="${x}" cy="41" r="13" ${B}/><circle cx="${x}" cy="41" r="8.5"/><path d="M${x - 5} 25.5h10v5h-10z" fill="currentColor" fill-opacity=".5"/>`;
export const ART = {
  d: eng(`<g transform="rotate(42 32 32)"><path d="M3 24Q32 1 61 24 47 17 37 17.5V12H27v5.5Q17 17 3 24Z" ${B}/><path d="M28.7 17.5h6.6L36.5 61h-9Z" ${B}/><path class="h" d="M31 22v35M33.5 24v30M12 18.5q9-5.5 17-6M52 18.5q-9-5.5-17-6"/></g>`),
  l: eng(`<path d="M20 17Q32-5 44 17"/><path d="M17 22 25 12H39l8 10Z" ${B}/><path d="M20 22H44V48H20Z"/><path d="M26 22V48M38 22V48"/><path d="M14 48H50v8H14Z" ${B}/><path d="M32 27q6.5 8 0 16-6.5-8 0-16Z" fill="currentColor"/><path class="h" d="M22 19h20M18 52h28M27 15h10"/>`),
  c: eng(`<path d="M12 21 18 12 27 15 34 7 44 14 52 21"/><path d="M6 21H58L50 46H14Z" ${B}/><path d="M20 21 24 46M44 21 40 46M10 33.5H54"/><circle cx="21" cy="51" r="6"/><circle cx="43" cy="51" r="6"/><path d="M2 59.5H62"/><path class="h" d="M27 26v15M31 26v15M35 26v15M18 12l4 9M34 7l2 14M44 14l-4 7"/>`),
  gold: raw(facet(34, 27, 19, GOLD, 41) + facet(18, 44, 12, GOLD, 97) + facet(46, 46, 14, GOLD, 53)),
  rock: raw(facet(30, 27, 20, ASH, 23) + facet(48, 43, 13, ASH, 61) + facet(18, 47, 11, STONE, 89)),
  gem: raw(crystal(32, 34, 1.7, 0)),
  knife: eng(`<g transform="rotate(38 32 32)"><path d="M32 1 38 11V38H26V11Z" ${B}/><path d="M32 5V36"/><path d="M18 38H46v5H18Z" fill="currentColor" fill-opacity=".5"/><path d="M28.5 43h7V57h-7Z" ${B}/><circle cx="32" cy="60" r="3"/><path class="h" d="M34.5 12v23M29 46h6M29 50h6M29 54h6"/></g>`),
  mag: eng(`<circle cx="26" cy="26" r="20" ${B}/><circle cx="26" cy="26" r="15.5"/><path d="M40.5 40.5 59 59" stroke-width="5"/><path d="M28 13 23 22 30 28 22 38"/><path class="h" d="M15 24q2-7 8-9M35 32q-2 4-6 6"/>`),
  bat: raw('<path d="M32 20q2.5-9 5-11l1.5 7q12-8 24 6-8 2-8.5 11-6-3-11 3-7 1-11 16-4-15-11-16-5-6-11-3Q9.5 24 1.5 22q12-14 24-6L27 9q2.5 2 5 11z" fill="currentColor"/><circle cx="29" cy="25" r="1.5" fill="#c8362f"/><circle cx="35" cy="25" r="1.5" fill="#c8362f"/>'),
  wave: eng(`<path d="M4 26q7-9 14 0t14 0 14 0 14 0M4 39q7-9 14 0t14 0 14 0 14 0M4 52q7-9 14 0t14 0 14 0 14 0"/><path d="M32 3q7 9 0 14-7-5 0-14Z" ${B}/>`),
  dyn: eng(`<path d="M12 26H24V58H12ZM26 26H38V58H26ZM40 26H52V58H40Z" ${B}/><path d="M9 36H55v10H9Z" fill="#120b08"/><path d="M32 26Q30 12 42 12T52 6"/><path d="M52 1v10M47 6h10M48.5 2.5l7 7M55.5 2.5l-7 7"/><path class="h" d="M15 29v5M29 29v5M43 29v5M15 49v7M29 49v7M43 49v7M12 41h40"/>`),
  cuff: eng(`${cuff(17)}${cuff(47)}<path d="M22 23Q32 8 42 23" stroke-dasharray="6 3.5" stroke-width="3.6"/>`),
  cut: eng(`${cuff(17)}${cuff(47)}<path d="M22 23Q22 14 28 12M42 23Q42 14 36 12M30 4l4 13"/>`),
  crewA: raw('<rect x="6" y="6" width="52" height="52" fill="#7a3c0c"/><path d="M32 16 49 46H15Z" fill="#ffd9a0"/>'),
  crewC: raw('<rect x="6" y="6" width="52" height="52" fill="#1b4379"/><rect x="19" y="19" width="26" height="26" fill="#c4e0ff"/>'),
};
const two = (a, c) => `<span class="duo">${ART[a]}${ART[c]}</span>`;
const mark = (art, name, cls) => `${art}<i class="mk ${cls}">${ic(name)}</i>`;
const snap = (art) => `${art}<svg class="snap" viewBox="0 0 64 64" aria-hidden="true"><path d="M2 40 18 29 24 38 36 20 43 31 62 14" stroke="#0d0807" stroke-width="7"/><path d="M2 40 18 29 24 38 36 20 43 31 62 14" stroke="#ff8d78" stroke-width="1.8"/></svg>`;

const ACT_ART = {
  'brk-d': [snap(ART.d), 'break'], 'brk-l': [snap(ART.l), 'break'], 'brk-c': [snap(ART.c), 'break'],
  'fix-d': [mark(ART.d, 'check', 'ok'), 'fix'], 'fix-l': [mark(ART.l, 'check', 'ok'), 'fix'], 'fix-c': [mark(ART.c, 'check', 'ok'), 'fix'],
  'fix-dl': [mark(two('d', 'l'), 'check', 'ok'), 'fix'], 'fix-lc': [mark(two('l', 'c'), 'check', 'ok'), 'fix'], 'fix-dc': [mark(two('d', 'c'), 'check', 'ok'), 'fix'],
  cave: [ART.rock, 'cave'], survey: [ART.mag, 'peek'], pick: [ic('hand'), 'trick'], handsoff: [mark(ic('hand'), 'x', 'bad'), 'trick'], shack: [ART.cuff, 'trick'], free: [ART.cut, 'fix'],
  interro: [ic('eye'), 'trick'], badge: [ic('people'), 'trick'], hswap: [mark(ic('cards'), 'swap', 'ok'), 'trick'],
  flood: [ART.wave, 'hazard'], pump: [mark(ART.wave, 'x', 'ok'), 'hazard'], bats: [ART.bat, 'break'], dyn: [ART.dyn, 'cave'],
};
export function actionArt(k) {
  const [icon, tone] = ACT_ART[k] || [ic('question'), 'trick'];
  return { icon, tone };
}
export const TOOL_ART = { d: ART.d, l: ART.l, c: ART.c };
export const ROLE_ART = { digger: ART.l, amber: ART.crewA, cobalt: ART.crewC, traitor: ART.knife, foreman: ic('crown'), fence: ic('eye'), geologist: ART.gem };

const BODY = 'M110 74c-19 0-29 14-29 33 0 13 4 21 10 27-3 11-20 15-40 23-25 10-35 46-39 143h196c-4-97-14-133-39-143-20-8-37-12-40-23 6-6 10-14 10-27 0-19-10-33-29-33z';
const HAT = 'M66 100q-1 7 8 8h72q9-1 8-8-1-5-12-6-1-27-32-27T78 94q-11 1-12 6z';
const LOOK = {
  digger: ['#ffb45e', '#6b3410', '#1a0c04'], amber: ['#ffb45e', '#7a3c0c', '#1a0c04'], cobalt: ['#8fc0f2', '#1c4476', '#050b16'], traitor: ['#ff4a34', '#5e0b08', '#0c0202'],
  foreman: ['#f6e3b0', '#6a4a1c', '#130c05'], fence: ['#b8a6c8', '#3c2c4c', '#0a070e'], geologist: ['#a8ecec', '#1d5560', '#041013'],
};
export function roleScene(role) {
  const [hot, mid, dark] = LOOK[role] || LOOK.digger;
  const evil = role === 'traitor';
  const id = 'tts-' + role;
  const back = role === 'digger' ? '' : evil ? '' : `<g transform="translate(88 190) scale(.69)" color="${hot}" style="color:${hot}">${ROLE_ART[role].replace('<svg', '<svg width="64" height="64"')}</g>`;
  const arch = [0, 1, 2, 3].map((i) => `<path d="M${-6 + i * 22} 330V${96 + i * 14}Q110 ${-46 + i * 38} ${226 - i * 22} ${96 + i * 14}V330" fill="none" stroke="${mix(dark, mid, 0.25 + i * 0.22)}" stroke-width="${9 - i * 1.4}"/>`).join('');
  const knife = '<g class="kn"><g transform="translate(116 206) rotate(27)"><path d="M-5-34H5V6L0 3-5 6Z" fill="#dfe6ea"/><path d="M0-34H5V6L0 3Z" fill="#7d8a92"/><path d="M-17-41H17V-34H-17Z" fill="#5a4028"/><path d="M-17-41H17V-39.5H-17Z" fill="#d9a566"/><path d="M-4.5-78H4.5V-41H-4.5Z" fill="#1c1310"/><path d="M-4.5-72H4.5M-4.5-65H4.5M-4.5-58H4.5M-4.5-51H4.5" stroke="#d9a566" stroke-width="1.3"/><circle cy="-82" r="5.5" fill="#c08a4c"/></g><path d="M104 208q8-5 18 2-9 5-18-2z" fill="#1d0202"/><path d="M112 211q2 24-1 42M117 211q1 12 0 24" stroke="#b3170d" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
  return `<svg class="scene" viewBox="0 0 220 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}" cx=".5" cy=".4" r=".62"><stop offset="0" stop-color="${hot}"/><stop offset=".3" stop-color="${mix(hot, mid, 0.62)}"/><stop offset=".62" stop-color="${mix(mid, dark, 0.45)}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs><rect width="220" height="300" fill="url(#${id})"/>${arch}<path d="${BODY}" fill="#070403" stroke="${hot}" stroke-width="2.2"/><path d="${HAT}" fill="#070403" stroke="${hot}" stroke-width="2.2"/><path d="M60 170Q36 190 28 290M160 170Q184 190 192 290M110 138V176" stroke="${mix(mid, dark, 0.2)}" stroke-width="1.6" fill="none"/>${back}${evil ? knife : ''}</svg>`;
}

const mini = (k) => `<i class="tart">${ART[k]}</i>`;
const GFX = {
  '⛏️': mini('d'), '⛏': mini('d'), '🔦': mini('l'), '🛒': mini('c'), '💰': mini('gold'), '🪨': mini('rock'), '💎': mini('gem'), '🗡️': mini('knife'), '🗡': mini('knife'), '🔍': mini('mag'), '🦇': mini('bat'), '🌊': mini('wave'), '🚰': mini('wave'), '🧨': mini('dyn'),
  '💥': ic('bomb'), '⛓️': mini('cuff'), '🫳': ic('hand'), '🙅': ic('hand'), '✂️': mini('cut'), '🕵️': ic('eye'), '🎭': ic('people'), '🔄': ic('swap'), '🟧': mini('crewA'), '🟦': mini('crewC'), '🎩': ic('crown'), '🕶️': ic('eye'), '🃏': ic('cards'),
  '🤥': ic('warn'), '✅': ic('check'), '👑': ic('crown'), '🤖': ic('robot'), '👀': ic('eye'), '👁️': ic('eye'), '👁': ic('eye'), '🎙️': ic('mic'), '🎤': ic('mic'), '📜': ic('book'), '💬': ic('chat'), '🏆': ic('trophy'), '🔗': ic('share'), '🚪': ic('door'), '⚙️': ic('gear'),
  '🔔': ic('spark'), '🂠': ic('cards'), '✕': ic('x'), '⚡': ic('bolt'), '👥': ic('people'), '🎉': ic('spark'), '▶️': ic('play'), '▶': ic('play'), '☰': ic('menu'), '＋': ic('plus'), '－': ic('minus'), '⤢': ic('expand'), '↻': ic('rotate'), '🔁': ic('rotate'), '📲': ic('phone'), '🤝': ic('swap'), '⏩': ic('skip'), '⏭️': ic('skip'), '❔': ic('question'), '❌': ic('x'), '📣': ic('chat'), '🗑': ic('x'), '🛑': ic('flag'), '🤐': ic('warn'), '⏭': ic('skip'), '🎲': ic('dice'), '⏱️': ic('clock'), '⏱': ic('clock'), '🌐': ic('globe'), '⏹': ic('minus'), '🧹': ic('x'), '💀': ic('skull'), '🔀': ic('swap'), '📋': ic('copy'), '🔇': ic('sound'), '🔊': ic('sound'),
};
const GFX_SRC = Object.keys(GFX).sort((a, c) => c.length - a.length).join('|');
const GFX_RE = new RegExp(GFX_SRC);
const RAW = '.lc-avatar, .sh-av, .tt-avgrid, .tt-react, .tt-chatb, .tx, .lt, .lc-chat-emo, .pl-stage > :not(.pl-preview), .pl-tabs, .pl-chatbox, input, svg';
const escT = (v) => v.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export function deco(root) {
  if (!root) return root;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hits = [];
  while (w.nextNode()) if (GFX_RE.test(w.currentNode.data) && !w.currentNode.parentElement?.closest(RAW)) hits.push(w.currentNode);
  hits.forEach((n) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = escT(n.data).replace(new RegExp(GFX_SRC, 'g'), (m) => GFX[m]);
    n.replaceWith(tpl.content);
  });
  return root;
}
export const strip = (x) => String(x).replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').trim();

const calm = () => document.body.classList.contains('q-low') || matchMedia('(prefers-reduced-motion: reduce)').matches;

function replay(el, cls, ms) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(el['_t' + cls]);
  el['_t' + cls] = setTimeout(() => el.classList.remove(cls), ms);
}

export class Board {
  constructor(el, { onCell, onGoal, onHover }) {
    this.el = el;
    this.plane = document.createElement('div');
    this.plane.className = 'plane';
    this.world = document.createElement('div');
    this.world.className = 'world';
    this.bg = document.createElement('div');
    this.bg.className = 'world-bg';
    this.world.append(this.bg);
    this.hlLayer = document.createElement('div');
    this.hlLayer.className = 'hl-layer';
    this.ghost = document.createElement('div');
    this.ghost.className = 'tile preview';
    this.ghost.hidden = true;
    this.probe = document.createElement('div');
    this.probe.className = 'probe';
    this.world.append(this.hlLayer, this.ghost, this.probe);
    this.dark = document.createElement('div');
    this.dark.className = 'tt-dark';
    this.dim = document.createElement('div');
    this.dim.className = 'tt-dim';
    this.plane.append(this.world, this.dark, this.dim);
    this.front = [0, 0];
    el.append(this.plane);
    this.tiles = new Map();
    this.goalEls = [];
    this.floods = new Map();
    this.view = { x: 0, y: 0, s: 1 };
    this.onCell = onCell;
    this.onGoal = onGoal;
    this.onHover = onHover;
    this.bounds = null;
    this.lastUser = 0;
    this.pointers = new Map();
    this.bind();
    if (window.ResizeObserver) {
      let last = '';
      new ResizeObserver(([e]) => {
        const k = Math.round(e.contentRect.width) + 'x' + Math.round(e.contentRect.height);
        if (k === last || !e.contentRect.width) return;
        last = k;
        if (this.bounds && Date.now() - this.lastUser > 3000) this.tiles.size > 1 ? this.fit(false, null, this.wide) : this.fit(false, [[0, 0], ...(this.goalPts || [])]);
      }).observe(el);
    }
  }

  px(x) { return (x - this.bounds.x0) * CELL; }
  py(y) { return (y - this.bounds.y0) * CELL; }

  apply(animate = false) {
    const { x, y, s } = this.view;
    const w = this.world;
    if (animate && !calm()) {
      w.classList.add('anim');
      clearTimeout(this._at);
      this._at = setTimeout(() => w.classList.remove('anim'), 520);
    } else w.classList.remove('anim');
    w.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
    this.light(animate);
  }

  light(animate = true) {
    if (!this.bounds) return;
    const { x, y, s } = this.view;
    const [fx, fy] = this.front;
    this.dark.classList.toggle('anim', animate && !calm());
    this.dark.style.translate = `${(x + (this.px(fx) + CELL / 2) * s).toFixed(1)}px ${(y + (this.py(fy) + CELL / 2) * s).toFixed(1)}px`;
  }

  flare(x, y) {
    if (calm() || !this.bounds) return;
    this.front = [x, y];
    this.light();
    this.dark.animate([{ opacity: 1 }, { opacity: 0, offset: 0.15 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 3200 });
    const d = document.createElement('i');
    d.className = 'tt-flare';
    d.style.left = this.px(x) + CELL / 2 + 'px';
    d.style.top = this.py(y) + CELL / 2 + 'px';
    this.world.insertBefore(d, this.world.children[1]);
    d.animate([{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, offset: 0.16 }, { opacity: 0.8, offset: 0.6 }, { opacity: 0, scale: 1.1 }], { duration: 3000, easing: 'ease-out' }).onfinish = () => d.remove();
  }

  gutter(deep = 0.5, ms = 900) {
    if (calm()) return;
    const o = 1 - deep;
    this.dark.animate([{ scale: 1 }, { scale: 0.72, offset: 0.12 }, { scale: 0.78, offset: 0.2 }, { scale: 0.72, offset: 0.5 }, { scale: 1 }], { duration: ms, easing: 'ease-out' });
    this.dim.animate([{ opacity: 0 }, { opacity: o, offset: 0.12 }, { opacity: o * 0.7, offset: 0.2 }, { opacity: o, offset: 0.5 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
  }

  bind() {
    const el = this.el;
    let drag = null;
    let pinch = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.isPrimary) { this.pointers.clear(); pinch = null; }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) drag = { x: e.clientX, y: e.clientY, vx: this.view.x, vy: this.view.y, moved: 0, target: e.target, type: e.pointerType };
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: this.view.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, vx: this.view.x, vy: this.view.y };
        drag = null;
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) {
        if (e.pointerType === 'mouse' && this.onHover) {
          const hl = e.target.closest?.('.hl');
          this.onHover(hl && !hl.dataset.goal ? [Number(hl.dataset.x), Number(hl.dataset.y)] : null);
        }
        return;
      }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const r = this.plane.getBoundingClientRect();
        const ns = Math.max(0.25, Math.min(2.5, pinch.s * d / pinch.d));
        const cx = pinch.cx - r.left, cy = pinch.cy - r.top;
        this.view.s = ns;
        this.view.x = cx - (cx - pinch.vx) * (ns / pinch.s) + ((a.x + b.x) / 2 - pinch.cx);
        this.view.y = cy - (cy - pinch.vy) * (ns / pinch.s) + ((a.y + b.y) / 2 - pinch.cy);
        this.lastUser = Date.now();
        this.apply();
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
      if (drag.moved > 8) {
        if (!el.classList.contains('dragging')) el.setPointerCapture?.(e.pointerId);
        this.view.x = drag.vx + dx;
        this.view.y = drag.vy + dy;
        this.lastUser = Date.now();
        this.apply();
        el.classList.add('dragging');
      }
    });
    const up = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) pinch = null;
      el.classList.remove('dragging');
      if (drag && drag.moved <= 8 && this.pointers.size === 0 && e.type === 'pointerup') {
        const hl = drag.target.closest?.('.hl');
        if (hl) {
          if (hl.dataset.goal) this.onGoal?.(Number(hl.dataset.goal));
          else this.onCell?.(Number(hl.dataset.x), Number(hl.dataset.y), drag.type);
        }
      }
      if (this.pointers.size === 0) drag = null;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.onHover?.(null); });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = this.plane.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      const ns = Math.max(0.25, Math.min(2.5, this.view.s * Math.exp(-e.deltaY * 0.0015)));
      this.view.x = cx - (cx - this.view.x) * (ns / this.view.s);
      this.view.y = cy - (cy - this.view.y) * (ns / this.view.s);
      this.view.s = ns;
      this.lastUser = Date.now();
      this.apply();
    }, { passive: false });
  }

  zoom(f) {
    const r = this.plane.getBoundingClientRect();
    const cx = r.width / 2, cy = r.height / 2;
    const ns = Math.max(0.25, Math.min(2.5, this.view.s * f));
    this.view.x = cx - (cx - this.view.x) * (ns / this.view.s);
    this.view.y = cy - (cy - this.view.y) * (ns / this.view.s);
    this.view.s = ns;
    this.lastUser = Date.now();
    this.apply(true);
  }

  toggleFit() {
    this.wide = !this.wide;
    this.lastUser = 0;
    this.fit(true, null, this.wide);
  }

  focus(cells) {
    if (cells?.length) {
      if (this.focused || CELL * this.view.s >= 32) return;
      const wide = this.wide;
      this.fit(true, cells, false, 40 / CELL);
      this.wide = wide;
      this.focused = true;
    } else if (this.focused) this.fit(true, null, this.wide);
  }

  fit(animate = true, pts = null, whole = !!pts, cap = 1.5) {
    if (!this.bounds) return;
    const all = pts || [...this.tiles.keys()].map((k) => k.split(',').map(Number)).concat(this.goalPts || []);
    if (!all.length) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = window.matchMedia('(max-width: 820px), (orientation: landscape) and (max-height: 560px)').matches ? 0.45 : 0.7;
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const r = this.plane.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const w = (x1 - x0 + 1) * CELL, h = (y1 - y0 + 1) * CELL;
    const dz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
    const top = this.el.parentNode.querySelector('.sh-now')?.offsetHeight ? Math.min(44, r.height * 0.17) : 6;
    const room = r.height - top - 8;
    const fitS = Math.min(cap * dz, Math.min(r.width / w, room / h));
    this.wide = whole;
    this.focused = false;
    const s = Math.max((whole ? 12 : r.width > 600 ? 28 : MIN_TILE) / CELL, fitS);
    this.view.s = s;
    this.view.x = (r.width - w * s) / 2 - this.px(x0) * s;
    this.view.y = top + (room - h * s) / 2 - this.py(y0) * s;
    if (s > fitS + 1e-3) {
      let fx = 0, fy = 0;
      for (const k of this.tiles.keys()) {
        const [x, y] = k.split(',').map(Number);
        if (x > fx || (x === fx && Math.abs(y) < Math.abs(fy))) { fx = x; fy = y; }
      }
      const m = CELL * s * 0.6;
      const sx = this.view.x + this.px(fx) * s, sy = this.view.y + this.py(fy) * s, cs = CELL * s;
      if (sx < m) this.view.x += m - sx;
      else if (sx + cs > r.width - m) this.view.x -= sx + cs - (r.width - m);
      if (sy < m) this.view.y += m - sy;
      else if (sy + cs > r.height - m) this.view.y -= sy + cs - (r.height - m);
    }
    this.apply(animate);
  }

  ensureVisible(x, y) {
    if (Date.now() - this.lastUser < 8000) return;
    const c = this.screenOf(x, y);
    const r = this.el.getBoundingClientRect();
    const pad = c.size;
    if (c.x > r.left + pad && c.x < r.right - pad && c.y > r.top + pad && c.y < r.bottom - pad) return;
    this.fit(true, null, this.wide);
  }

  screenOf(x, y) {
    if (!this.bounds) return null;
    this.probe.style.left = this.px(x) + 'px';
    this.probe.style.top = this.py(y) + 'px';
    const r = this.probe.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
  }

  reset(bounds, board) {
    this.bounds = bounds;
    for (const el of this.tiles.values()) el.remove();
    for (const el of this.goalEls) el.remove();
    for (const el of this.floods.values()) el.remove();
    this.tiles.clear();
    this.floods.clear();
    this.goalEls = [];
    this.goalPts = [];
    this.world.style.width = (bounds.x1 - bounds.x0 + 1) * CELL + 'px';
    this.world.style.height = (bounds.y1 - bounds.y0 + 1) * CELL + 'px';
    this.world.style.setProperty('--sx', this.px(0) + CELL / 2 + 'px');
    this.world.style.setProperty('--sy', this.py(0) + CELL / 2 + 'px');
    this.front = [0, 0];
    for (const [kk] of board || []) { const [x, y] = kk.split(',').map(Number); if (x > this.front[0]) this.front = [x, y]; }
    this.light(false);
  }

  tileEl(k, r, x, y, cls = '') {
    const d = document.createElement('div');
    d.className = 'tile ' + cls;
    d.style.left = this.px(x) + 'px';
    d.style.top = this.py(y) + 'px';
    d.innerHTML = tileSvg(k, r);
    return d;
  }

  tear(el) {
    if (calm()) { el.remove(); return; }
    const a = el.cloneNode(true);
    const b = el.cloneNode(true);
    a.className = 'tile tear l';
    b.className = 'tile tear r';
    a.style.left = b.style.left = el.style.left;
    a.style.top = b.style.top = el.style.top;
    el.replaceWith(a);
    this.world.insertBefore(b, this.hlLayer);
    setTimeout(() => { a.remove(); b.remove(); }, 760);
  }

  crack(x, y, big = false) {
    if (calm() || !this.bounds) return;
    const r = rng((x * 37 + y * 91 + 4000) % 233280);
    let d = '';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + r() * 0.5;
      let px = 50 + Math.cos(a) * 34;
      let py = 50 + Math.sin(a) * 34;
      d += `M${px.toFixed(0)} ${py.toFixed(0)}`;
      for (let j = 0; j < 3; j++) {
        const t = a + r() * 0.9 - 0.45;
        px += Math.cos(t) * (9 + r() * 9);
        py += Math.sin(t) * (9 + r() * 9);
        d += `L${px.toFixed(0)} ${py.toFixed(0)}`;
      }
    }
    const e = document.createElement('div');
    e.className = 'crack';
    e.style.left = this.px(x) + 'px';
    e.style.top = this.py(y) + 'px';
    e.innerHTML = `<svg viewBox="0 0 100 100"><path d="${d}"/></svg>`;
    this.world.insertBefore(e, this.world.children[1]);
    const s = big ? 2.2 : 1.25;
    e.animate([{ opacity: 1, scale: 0.5 }, { opacity: 1, scale: s, offset: 0.14 }, { opacity: 0.9, scale: s, offset: 0.5 }, { opacity: 0, scale: s }], { duration: big ? 1500 : 1000, easing: 'ease-out' }).onfinish = () => e.remove();
  }

  scan(gi) {
    const el = this.goalEls[gi];
    if (!el || calm()) return;
    const s = document.createElement('i');
    s.className = 'scan';
    el.append(s);
    s.animate([{ transform: 'translateY(-60%)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translateY(60%)', offset: 0.5 }, { opacity: 1, offset: 0.85 }, { transform: 'translateY(-60%)', opacity: 0 }], { duration: 900, easing: 'ease-in-out' }).onfinish = () => s.remove();
  }

  render(pub, priv, { animate = true, lit = null, claims = [] } = {}) {
    if (!pub.bounds) return [];
    const b = pub.bounds;
    if (!this.bounds || this.roundId !== pub.roundId || this.bounds.y0 !== b.y0) {
      this.roundId = pub.roundId;
      this.reset(b, pub.board);
      animate = false;
      this.needFit = true;
    }
    const seen = new Set();
    const added = [];
    for (const [kk, k, r] of pub.board) {
      seen.add(kk);
      const old = this.tiles.get(kk);
      if (old && old.dataset.k === k + r) continue;
      if (old) old.remove();
      const [x, y] = kk.split(',').map(Number);
      const el = this.tileEl(k, r, x, y, k === 'start' ? 'start lit' : '');
      el.dataset.k = k + r;
      this.world.insertBefore(el, this.hlLayer);
      this.tiles.set(kk, el);
      if (animate) added.push([el, x, y]);
    }
    for (const [kk, el] of this.tiles) {
      if (seen.has(kk)) continue;
      this.tiles.delete(kk);
      if (animate) this.tear(el);
      else el.remove();
    }
    if (lit) for (const [kk, el] of this.tiles) el.classList.toggle('lit', lit.has(kk) || kk === '0,0');
    this.goalPts = pub.goals.map((g) => [g.x, g.y]);
    pub.goals.forEach((g, i) => {
      let el = this.goalEls[i];
      const peek = priv?.peeks?.[i];
      if (!el) {
        el = document.createElement('div');
        el.className = 'tile goal';
        el.style.left = this.px(g.x) + 'px';
        el.style.top = this.py(g.y) + 'px';
        this.world.insertBefore(el, this.hlLayer);
        this.goalEls[i] = el;
      }
      const mine = claims.filter((c) => c.goal === i && c.says);
      const cg = mine.filter((c) => c.says === 'gold').length, cr = mine.length - cg, lies = mine.filter((c) => c.lie).length;
      const sig = (g.open ? `${g.kind}:${g.mask}` : 'back') + ':' + peek + ':' + cg + ':' + cr + ':' + lies;
      if (el.dataset.s === sig) return;
      const prev = el.dataset.s || '';
      const wasBack = prev.startsWith('back');
      const peekedNow = !g.open && peek !== undefined && prev && prev.split(':')[1] === 'undefined';
      el.dataset.s = sig;
      const base = g.kind === 'gold' ? 15 : g.kind === 'rockL' ? 9 : 12;
      const art = g.open ? tileSvg(g.kind, g.mask === base ? 0 : 1) : tileSvg('back');
      const tally = mine.length ? `<span class="claims">${cg ? `<b class="cg">${mini('gold')}${cg}</b>` : ''}${cr ? `<b class="cr">${mini('rock')}${cr}</b>` : ''}${lies ? `<b class="cl">${ic('warn')}${lies}</b>` : ''}</span>` : '';
      el.innerHTML = `<div class="gface">${art}</div>` + (!g.open && peek !== undefined ? `<span class="peek ${peek ? 'yes' : 'no'}">${ART[peek ? 'gold' : 'rock']}</span>` : '') + `<span class="gnum">${i + 1}</span>` + tally;
      el.classList.toggle('gold', g.open && g.kind === 'gold');
      el.classList.toggle('open', !!g.open);
      if (g.open && wasBack && animate) replay(el, 'flip', 700);
      if (peekedNow && animate) replay(el, 'lift', 1100);
    });
    const fl = new Set(pub.flood);
    for (const f of fl) {
      if (this.floods.has(f)) continue;
      const [x, y] = f.split(',').map(Number);
      const d = document.createElement('div');
      d.className = 'flood' + (animate ? ' in' : '');
      d.style.left = this.px(x) + 'px';
      d.style.top = this.py(y) + 'px';
      d.innerHTML = '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#07141b"/><path d="M0 0H100V34Q76 26 50 36T0 30Z" fill="#12313f"/><path d="M6 22q12-7 24 0t24 0 24 0M22 44q12-7 24 0t24 0 24 0M6 66q12-7 24 0t24 0 24 0M22 86q12-7 24 0t24 0" fill="none" stroke="#7fb6c9" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M34 33h16M60 56h18M20 76h14" stroke="#d6f0f7" stroke-width="1.6" stroke-linecap="round"/><path d="M.8 99.2V.8H99.2" fill="none" stroke="#9fd0df" stroke-opacity=".4" stroke-width="1.6"/></svg>';
      this.world.insertBefore(d, this.hlLayer);
      this.floods.set(f, d);
    }
    for (const [f, d] of this.floods) {
      if (fl.has(f)) continue;
      this.floods.delete(f);
      d.remove();
    }
    if (this.needFit) {
      const r = this.el.getBoundingClientRect();
      if (r.width) { this.needFit = false; this.fit(false, [[0, 0], ...this.goalPts]); }
    }
    return added;
  }

  hold(el) { el.style.visibility = 'hidden'; }

  slam(x, y) {
    const el = this.tileAt(x, y);
    if (!el) return;
    el.style.visibility = '';
    const c = this.screenOf(x, y);
    if (calm()) return;
    replay(el, 'drop', 420);
    const k = c.size / 72;
    this.crack(x, y);
    this.front = [x, y];
    this.light();
    J.smoke({ x: c.x, y: c.y + c.size * 0.3 }, { n: 14, color: '#7a6653', size: 34 * k, speed: 4.8 * k, life: 60 });
    J.burst(c, { n: 14, colors: ['#4c4238', '#2a231d', '#7a6653'], kinds: ['shard'], speed: 8, size: 7, gravity: 0.5 });
    J.sparks(c, { n: 12, color: '#ffab57', speed: 11, size: 12 });
    J.wave(c, { color: '#e0893c', size: c.size * 1.25, width: 9, squash: 0.8, life: 22 });
  }

  preview(k, r, x, y, ok = true) {
    if (k == null) { this.ghost.hidden = true; this.ghost.dataset.at = ''; return; }
    const at = `${k}:${r}:${x},${y}`;
    if (this.ghost.dataset.at === at && !this.ghost.hidden) return;
    const fresh = this.ghost.hidden || this.ghost.dataset.k !== k + r;
    this.ghost.dataset.at = at;
    this.ghost.dataset.k = k + r;
    if (fresh) this.ghost.innerHTML = tileSvg(k, r);
    this.ghost.classList.toggle('bad', !ok);
    this.ghost.style.left = this.px(x) + 'px';
    this.ghost.style.top = this.py(y) + 'px';
    this.ghost.hidden = false;
  }

  highlight(cells, kind = 'place', goals = []) {
    this.hlLayer.innerHTML = '';
    if (!this.bounds) return;
    const frag = document.createDocumentFragment();
    for (const [x, y] of cells) {
      const d = document.createElement('div');
      d.className = 'hl ' + kind;
      d.dataset.x = x;
      d.dataset.y = y;
      d.style.left = this.px(x) + 'px';
      d.style.top = this.py(y) + 'px';
      frag.append(d);
    }
    for (const gi of goals) {
      const g = this.goalPts[gi];
      if (!g) continue;
      const d = document.createElement('div');
      d.className = 'hl peek';
      d.dataset.goal = gi;
      d.style.left = this.px(g[0]) + 'px';
      d.style.top = this.py(g[1]) + 'px';
      frag.append(d);
    }
    this.hlLayer.append(frag);
  }

  tileAt(x, y) { return this.tiles.get(key(x, y)); }
}
