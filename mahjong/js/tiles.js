const INK = '#1c1e24';
const RED = '#b0211d';
const GRN = '#125c3c';
const BLU = '#1c3f7a';
const CJK = "'Noto Serif SC','Songti SC','STSong','SimSun','Noto Sans SC','PingFang SC','Microsoft YaHei',serif";
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

const txt = (x, y, s, size, fill) => { const a = `text-anchor="middle" dominant-baseline="central" font-family="${CJK}" font-weight="900" font-size="${size}"`; return `<text x="${x}" y="${y + 0.9}" ${a} fill="#fffdf4">${s}</text><text x="${x}" y="${y}" ${a} fill="${fill}">${s}</text>`; };
const idx = (n, fill) => `<text x="5.5" y="12" font-family="'Hanken Grotesk',Arial,sans-serif" font-weight="800" font-size="12.5" fill="${fill}">${n}</text>`;
const line = (d, c, w = 1.6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;

const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${(r * 0.84).toFixed(2)}" fill="none" stroke="${c}" stroke-width="${(r * 0.32).toFixed(2)}"/><circle cx="${x}" cy="${y}" r="${(r * 0.36).toFixed(2)}" fill="${c}"/>`;
const petals = (n, r1, r2, w, c) => Array.from({ length: n }, (_, i) => `<path d="M30 ${42 - r2}q${w} ${(r2 - r1) / 2} 0 ${r2 - r1}q${-w} ${-(r2 - r1) / 2} 0 ${-(r2 - r1)}z" transform="rotate(${i * 360 / n} 30 42)" fill="${c}"/>`).join('');

const DOTS = {
  1: () => `<circle cx="30" cy="42" r="22.5" fill="none" stroke="${GRN}" stroke-width="3.4"/><circle cx="30" cy="42" r="18.6" fill="none" stroke="${INK}" stroke-width=".9"/>${petals(12, 9.5, 17.2, 4.6, BLU)}<circle cx="30" cy="42" r="7.8" fill="none" stroke="${RED}" stroke-width="2.2"/><circle cx="30" cy="42" r="3.6" fill="${RED}"/>`,
  2: () => dot(30, 24, 12, GRN) + dot(30, 60, 12, BLU),
  3: () => dot(15, 18, 10, BLU) + dot(30, 42, 10, RED) + dot(45, 66, 10, GRN),
  4: () => dot(16.5, 24, 11, BLU) + dot(43.5, 24, 11, GRN) + dot(16.5, 60, 11, GRN) + dot(43.5, 60, 11, BLU),
  5: () => dot(15.5, 20, 9.6, BLU) + dot(44.5, 20, 9.6, GRN) + dot(30, 42, 9.6, RED) + dot(15.5, 64, 9.6, GRN) + dot(44.5, 64, 9.6, BLU),
  6: () => dot(17.5, 17, 9.4, GRN) + dot(42.5, 17, 9.4, GRN) + [44, 67].map((y) => dot(17.5, y, 9.4, RED) + dot(42.5, y, 9.4, RED)).join(''),
  7: () => dot(12.5, 11, 7.6, GRN) + dot(30, 19.5, 7.6, GRN) + dot(47.5, 28, 7.6, GRN) + dot(18, 50, 8.4, RED) + dot(42, 50, 8.4, RED) + dot(18, 70, 8.4, RED) + dot(42, 70, 8.4, RED),
  8: () => [12, 32, 52, 72].map((y) => dot(18.5, y, 8.6, BLU) + dot(41.5, y, 8.6, BLU)).join(''),
  9: () => [16, 42, 68].map((y, i) => [10.5, 30, 49.5].map((x) => dot(x, y, 8.8, [BLU, RED, GRN][i])).join('')).join(''),
};

function stick(x, y, c = GRN, h = 20) {
  const a = h / 2;
  return `<path d="M${x - 3.8} ${y - a}q3.8 2.2 7.6 0l-1.3 ${a - 1.4}q1.3 1.4 0 2.800l1.3 ${a - 1.4}q-3.8 -2.2 -7.6 0l1.3 ${-(a - 1.4)}q-1.3 -1.4 0 -2.800z" fill="${c}"/><path d="M${x - 3} ${y}h6M${x} ${y - a + 3.2}v${a - 5.4}M${x} ${y + 2.2}v${a - 5.4}" stroke="#f6efdc" stroke-width="1.2" stroke-linecap="round" fill="none"/>`;
}

const BAM = {
  1: () => `${line('M27 48C20 56 12 62 4 77M29 50C24 60 19 68 14 80M32 51C29 62 27 70 26 81M36 50C36 60 37 68 38 79', GRN, 2.2)}${[[4, 77, BLU], [14, 80, RED], [26, 81, BLU], [38, 79, RED]].map(([x, y, c]) => `<circle cx="${x}" cy="${y - 2}" r="3.4" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="${x}" cy="${y - 2}" r="1.1" fill="${c}"/>`).join('')}
    ${fill('M22 47C20 36 27 29 34 26 37 24 37 20 35 16 34 9 41 5 46 9 49 11 49 16 48 20 52 34 49 48 37 52 30 54 24 52 22 47z', GRN)}
    ${line('M27 45C31 45 38 41 41 32M30 49C36 48 43 43 45 34M26 40C30 40 35 37 37 31', '#f6efdc', 1.3)}
    ${fill('M48 11.500l8 2.2-8 2.800z', RED)}<circle cx="42.5" cy="12" r="1.7" fill="#f6efdc"/>${line('M38 7C36 3 34 2 32 2M41 6C41 2 40 1 38 0M44 6C46 3 46 1 45 0', RED, 1.5)}${line('M38 52l1 9M43 50l3 9M35 62h9M42 60h9', INK, 1.4)}`,
  2: () => stick(30, 22, GRN, 32) + stick(30, 62, BLU, 32),
  3: () => stick(30, 22, BLU, 32) + stick(17, 62, GRN, 32) + stick(43, 62, GRN, 32),
  4: () => stick(17, 22, GRN, 32) + stick(43, 22, BLU, 32) + stick(17, 62, BLU, 32) + stick(43, 62, GRN, 32),
  5: () => stick(12, 22, GRN, 32) + stick(48, 22, BLU, 32) + stick(30, 42, RED, 34) + stick(12, 62, BLU, 32) + stick(48, 62, GRN, 32),
  6: () => [12, 30, 48].map((x) => stick(x, 22, GRN, 32) + stick(x, 62, BLU, 32)).join(''),
  7: () => stick(30, 12, RED, 22) + [12, 30, 48].map((x) => stick(x, 40, GRN, 22) + stick(x, 68, GRN, 22)).join(''),
  8: () => `${stick(8, 22, GRN, 32)}${stick(52, 22, GRN, 32)}${stick(8, 62, GRN, 32)}${stick(52, 62, GRN, 32)}<g transform="rotate(34 22 22)">${stick(22, 22, BLU, 29)}</g><g transform="rotate(-34 38 22)">${stick(38, 22, BLU, 29)}</g><g transform="rotate(-34 22 62)">${stick(22, 62, BLU, 29)}</g><g transform="rotate(34 38 62)">${stick(38, 62, BLU, 29)}</g>`,
  9: () => [13, 42, 71].map((y) => [12, 30, 48].map((x, k) => stick(x, y, [GRN, RED, BLU][k], 24)).join('')).join(''),
};

const WIND = ['東', '南', '西', '北'];
const DRAGON = [['中', RED], ['發', GRN]];
const FLOWERS = ['梅', '蘭', '菊', '竹'];
const SEASONS = ['春', '夏', '秋', '冬'];
const ANIMALS = ['貓', '鼠', '雞', '蜈'];
const ring5 = (x, y, r, c) => `${[0, 1, 2, 3, 4].map((i) => { const a = i * Math.PI * 2 / 5 - Math.PI / 2; return `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="${(r * 0.72).toFixed(1)}" fill="none" stroke="${c}" stroke-width="1.5"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="1.3" fill="${c}"/>`;
const leaf = (x, y, a, l, c) => `<path d="M0 0Q${l * 0.45} ${-l * 0.2} ${l} 0Q${l * 0.45} ${l * 0.2} 0 0z" transform="translate(${x} ${y}) rotate(${a})" fill="${c}"/>`;
const PLANT = [
  () => line('M10 77C20 72 26 66 31 56M26 65C34 66 41 63 48 58M20 72l-3-9', INK, 2) + ring5(33, 51, 4.4, RED) + ring5(48, 55, 3.6, RED) + `<circle cx="16.5" cy="61" r="2.4" fill="${RED}"/>`,
  () => line('M29 78C24 66 16 58 7 55M30 78C29 64 27 56 21 49M31 78C34 66 42 57 53 54M32 78C36 70 44 67 52 68', GRN, 2.2) + leaf(36, 54, -110, 11, BLU) + leaf(36, 54, -60, 11, BLU) + leaf(36, 54, -10, 9, BLU) + leaf(36, 54, -160, 9, BLU) + line('M31 77C32 68 33 60 36 54', INK, 1.4),
  () => Array.from({ length: 14 }, (_, i) => leaf(30, 56, i * 360 / 14, 13, RED)).join('') + `<circle cx="30" cy="56" r="3.2" fill="#f0e3bf" stroke="${RED}" stroke-width="1.3"/>` + line('M30 69v10', GRN, 2) + leaf(30, 77, -22, 13, GRN) + leaf(30, 77, 202, 13, GRN),
  () => line('M22 80l3-14M25.5 63l3-14M41 80l2-16M43.5 61l2-12', GRN, 3) + [[27, 58, 195], [27, 58, 150], [44, 57, -20], [44, 57, 25], [24, 68, 20], [42, 70, 160]].map(([x, y, a]) => leaf(x, y, a, 15, GRN)).join(''),
  () => line('M30 80C29 70 30 62 33 50', INK, 1.8) + leaf(31, 68, -35, 17, GRN) + leaf(30, 73, 215, 17, GRN) + leaf(33, 57, -30, 13, GRN) + leaf(33, 59, 212, 13, GRN) + `<circle cx="33.5" cy="48" r="2.6" fill="${RED}"/>`,
  () => leaf(30, 66, -90, 19, RED) + leaf(30, 67, -128, 18, RED) + leaf(30, 67, -52, 18, RED) + leaf(30, 68, -160, 16, RED) + leaf(30, 68, -20, 16, RED) + line('M12 73C20 78 40 78 48 73M18 79h24', BLU, 1.8),
  () => [-90, -45, 0, 180, 225].map((a, i) => leaf(30, 66, a, [18, 16, 16, 16, 16][i], RED)).join('') + leaf(30, 66, 40, 10, RED) + leaf(30, 66, 140, 10, RED) + line('M30 66l3 14', INK, 1.8),
  () => line('M30 50v29M30 56l-8-5M30 56l8-5M30 62l-12-6M30 62l12-6M30 69l-15-7M30 69l15-7M30 76l-17-7M30 76l17-7', BLU, 1.9) + '<circle cx="12" cy="52" r="1.3" fill="#1c3f7a"/><circle cx="48" cy="52" r="1.3" fill="#1c3f7a"/>',
];

const ANIMAL_ART = [
  () => fill('M14 78C12 68 16 62 24 61 30 60 34 58 35 53L34 44l5 4h6l5-4-.500 9c0 5-3 8-6 10l1 15h-4l-1-9-6 2 1 7h-4l-2-7c-3 1-6 1-8-1l-2 8z', INK) + line('M15 70C6 70 5 60 10 55', INK, 2.6) + '<circle cx="39.5" cy="53" r="1.1" fill="#f4ecd6"/><circle cx="45" cy="53" r="1.1" fill="#f4ecd6"/>' + line('M22 66c4-2 8-2 12-1M20 70c4-2 9-2 13-1', '#f4ecd6', 1),
  () => fill('M12 74C11 63 20 56 30 57 35 57 38 58 40 60 40 55 44 53 47 56 48 58 47 60 46 61L54 69C52 73 46 74 42 74L40 78h-5l1-4H22l-2 4h-5z', INK) + line('M13 72C4 74 3 64 9 62 13 61 14 57 10 54', INK, 1.8) + '<circle cx="47" cy="66" r="1.2" fill="#f4ecd6"/>' + line('M50 70l6 2M50 71l5 5M20 65c4-4 9-5 14-4', '#f4ecd6', 1),
  () => fill('M20 72C10 68 6 58 10 48 14 54 18 56 23 57 28 58 32 55 34 49 35 45 38 43 41 44 45 45 46 49 45 53 46 64 40 73 30 73z', INK) + fill('M35 45l-1-6 3.5 3 2-4 2 4 3.5-2-1 6zM44 52c3 1 3 6 0 7z', RED) + fill('M45 47l6 2-6 2.500z', RED) + '<circle cx="41" cy="48" r="1.1" fill="#f4ecd6"/>' + line('M14 53c3 6 8 9 14 9M12 58c4 5 9 7 14 7', '#f4ecd6', 1.1) + line('M27 73l-1 7M33 73l1 7M23 80h6M31 80h7', RED, 1.6),
  () => { const p = [[46, 45], [37, 45], [29, 48], [27, 55], [33, 60], [40, 63], [41, 70], [34, 75], [25, 76], [16, 74]]; return p.map(([x, y], i) => { const [a, b] = p[i + 1] || p[i - 1]; const l = Math.hypot(a - x, b - y); const nx = -(b - y) / l * 7.5; const ny = (a - x) / l * 7.5; return line(`M${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`, INK, 1.2) + `<circle cx="${x}" cy="${y}" r="4.2" fill="${i ? INK : RED}" stroke="#f4ecd6" stroke-width=".9"/>`; }).join('') + line('M49 43l5-5M50 47l6-1', INK, 1.3); },
];

const pips = (art) => `<g transform="translate(6.2 11.5) scale(.79 .82)">${art}</g>`;

export function face(c) {
  if (c < 9) return `${txt(30, 24, NUM[c], 34, INK)}${txt(30, 60, '萬', 34, RED)}`;
  if (c < 18) return idx(c - 8, BLU) + pips(DOTS[c - 8]());
  if (c < 27) return idx(c - 17, GRN) + pips(BAM[c - 17]());
  if (c < 31) return txt(30, 42, WIND[c - 27], 50, INK);
  if (c < 33) return txt(30, 42, DRAGON[c - 31][0], 52, DRAGON[c - 31][1]);
  if (c === 33) return `<rect x="11" y="13" width="38" height="58" rx="1.5" fill="none" stroke="${BLU}" stroke-width="3.6"/><rect x="16.5" y="18.5" width="27" height="47" fill="none" stroke="${BLU}" stroke-width="1.3"/>${line('M16.5 26h7.500v-7.500M43.5 26H36v-7.500M16.5 58h7.500v7.500M43.5 58H36v7.5', BLU, 1.3)}`;
  if (c < 38) return `${idx(c - 33, RED)}${txt(33, 25, FLOWERS[c - 34], 27, RED)}${PLANT[c - 34]()}`;
  if (c < 42) return `${idx(c - 37, BLU)}${txt(33, 25, SEASONS[c - 38], 27, BLU)}${PLANT[c - 34]()}`;
  return `${txt(30, 22, ANIMALS[c - 42], 26, GRN)}${ANIMAL_ART[c - 42]()}`;
}

let mounted = false;
export function mountSprite() {
  if (mounted || typeof document === 'undefined') return;
  mounted = true;
  const syms = [];
  for (let c = 0; c < 46; c++) syms.push(`<symbol id="mj${c}" viewBox="0 0 60 84">${face(c)}</symbol>`);
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${syms.join('')}</svg>`;
  document.body.prepend(box);
}

export function tile(c, cls = '', attrs = '') {
  if (c == null || c < 0) return `<i class="mt back ${cls}" ${attrs}></i>`;
  return `<i class="mt ${cls}" data-c="${c}" ${attrs}><svg viewBox="0 0 60 84" aria-hidden="true"><use href="#mj${c}"/></svg></i>`;
}

export function setTiles(m, extra = '') {
  if (m.t === 'chow') return [m.tile, m.tile + 1, m.tile + 2].map((c) => tile(c, c === m.got ? `got ${extra}` : extra)).join('');
  if (m.t === 'kong' && m.concealed) return tile(-1, extra) + tile(m.tile, extra) + tile(m.tile, extra) + tile(-1, extra);
  const n = m.t === 'kong' ? 4 : 3;
  return Array.from({ length: n }, (_, i) => tile(m.tile, i === 1 && m.from != null ? `got ${extra}` : extra)).join('');
}
