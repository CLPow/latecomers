import { avSvg } from '../../shared/avatars.js';

const L = {
  Lagos: 'M2 17h20M12 4v13M12 5 4 17M12 5l8 12M12 9l-5 8M12 9l5 8M3 20h18',
  Nairobi: 'M9 21V8h5v13M8 8h7l-1.500-3h-4zM11.500 5V2M15 21v-8h4v8M4 21v-6h5M3 21h18M9 12h5M9 16h5',
  Cairo: 'M2 20 9.500 7 17 20zM9.500 7l2.500 13M13.500 14 16.500 9.500 22 20h-5M2 20h20',
  Lima: 'M5 21V8l2-4 2 4v13M15 21V8l2-4 2 4v13M9 12h6M9 21v-5a3 3 0 0 1 6 0v5M3 21h18M12 12V9',
  'Bogotá': 'M2 20 9 9l4 6 3-4 6 9zM7.500 9V6h3v3M9 6V3M8 4.200h2',
  Santiago: 'M10 21V6l2-4 2 4v15M2 21l4-7 4 4M14 16l3-5 5 10M2 21h20M10 10h4M10 14h4',
  'Buenos Aires': 'M10 20l.7-14L12 3l1.300 3 .7 14zM7 20h10M5 22h14M12 9v2',
  Kathmandu: 'M3 20h18M5 20a7 6 0 0 1 14 0M10 14v-3h4v3M9 11h6l-3-7zM12 4V2M11 12.500h.01M13 12.500h.01',
  Dhaka: 'M3 20V9h4v11M17 20V9h4v11M8 20V6h8v14M12 10a2.500 2.500 0 1 0 .01 0M2 20h20',
  Mumbai: 'M4 21V8h16v13M9 21v-7a3 3 0 0 1 6 0v7M4 11h16M4 8l1-3h2l1 3M16 8l1-3h2l1 3M10 8V6h4v2M2 21h20',
  Delhi: 'M9.500 21l1-17h3l1 17zM10.300 9h3.400M10 14h4M9 4h6M11 4V2h2v2M5 21h14',
  Manila: 'M12 21c0-6 .5-9 2-13M14 8c-3-3-6-2-8 1M14 8c3-3 6-2 8 1M14 8c-1-4-4-5-6-4M14 8c1-3 3-4 5-4M4 21h16',
  Jakarta: 'M11 17l.5-11h1l.5 11M10.500 6c0-2 1.500-2 1.500-4 0 2 1.500 2 1.500 4zM7 17h10l2-3H5zM4 21h16M9 17v4M15 17v4',
  Bangkok: 'M8 21c1-9 3-12 4-19 1 7 3 10 4 19zM9.500 13h5M9 17h6M3 21c.5-5 1.500-7 2-10 .5 3 1.500 5 2 10M17 21c.5-5 1.500-7 2-10 .5 3 1.500 5 2 10M2 21h20',
  Istanbul: 'M6 20v-5a6 6 0 0 1 12 0v5M12 9V6M3 20V7l1-3 1 3v13M19 20V7l1-3 1 3v13M2 20h20M10 20v-3a2 2 0 0 1 4 0v3',
  Doha: 'M7 21v-9c0-5 3-8 5-10 2 2 5 5 5 10v9M7 12h10M7 16h10M12 2v19M4 21h16',
  'Abu Dhabi': 'M5 21c0-8 1-12 4-16v16M11 21c0-9 1-14 4-18v18M17 21c0-6 .5-9 3-12v12M2 21h20',
  Dubai: 'M12 1v5M11 21V6h2v15M9 21V11h2M15 21V9h-2M7 21v-6h2M17 21v-8h-2M4 21h16',
  Warsaw: 'M12 2v4M10 10V6h4v4M8 21V10h8v11M4 21v-6h4M20 21v-6h-4M12 13v5M2 21h20',
  Prague: 'M7 21V10h10v11M6 10l2-5h8l2 5zM9 5l.5-3M15 5l-.5-3M10 21v-4a2 2 0 0 1 4 0v4M3 21h18',
  Budapest: 'M6 19V6h3v13M15 19V6h3v13M2 15h20M9 8c2 5 4 5 6 0M6 8c-1 3-2 5-4 5M18 8c1 3 2 5 4 5M2 19h20',
  Vienna: 'M5 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 3v14M5 10h14M7 5l10 10M17 5 7 15M12 10 8 21M12 10l4 11M5 21h14',
  Auckland: 'M12 1v7M9 8h6l-1 4h-4zM11 12l-.7 9M13 12l.7 9M8 21h8M5 21v-4h3M19 21v-6h-3',
  Melbourne: 'M4 21v-7h16v7M9 14a3 3 0 0 1 6 0M12 11V8M6 14V9h2v5M16 14V9h2v5M10 21v-3a2 2 0 0 1 4 0v3M2 21h20',
  Sydney: 'M3 19c0-6 3-10 7-12-1 5 0 9 1 12M9 19c0-6 2-10 7-13-1 6 0 10 1 13M16 19c0-4 1-6 4-8 0 3 0 6 1 8M1 19h22',
  Lisbon: 'M7 21V9h8v12M7 9V7h1.500v2M10 9V7h2v2M13.500 9V7H15v2M9 7V4h4v3M15 14h5v7M9 13h4M3 21h18',
  Madrid: 'M3 21V10h18v11M6 21v-5a1.500 1.500 0 0 1 3 0v5M10.500 21v-6a1.500 1.500 0 0 1 3 0v6M15 21v-5a1.500 1.500 0 0 1 3 0v5M8 10l1-4h6l1 4M12 6V3M2 21h20',
  Barcelona: 'M5 21V10l1.500-6L8 10v11M10 21V8l2-7 2 7v13M16 21V10l1.500-6L19 10v11M8 15h2M14 15h2M3 21h18',
  Rome: 'M3 20V9c3-3 15-4 18 0v11M3 14h18M6 20v-3a1.200 1.200 0 0 1 2.400 0v3M10.800 20v-3a1.200 1.200 0 0 1 2.400 0v3M15.600 20v-3a1.200 1.200 0 0 1 2.400 0v3M6 11v1M9 10.500v1M12 10v1M15 10.500v1M18 11v1M2 20h20',
  Amsterdam: 'M3 21V10l1-3h3l1 3v11M9 21V8l2-4h2l2 4v13M16 21V10l1-3h3l1 3v11M2 21h20M12 8v2M12 13v2M5.500 12v2M18.500 12v2',
  Berlin: 'M3 20h18M4 20v-9M8 20v-9M12 20v-9M16 20v-9M20 20v-9M3 11h18M4 11V8h16v3M9 8V5h6v3M12 5V3',
  Stockholm: 'M13 21V6h5v15M12 6h7M14 6V3h3v3M15.500 3V1M3 21v-8h10M5 21v-4M8 21v-4M2 21h20',
  Copenhagen: 'M3 17h18l-2 4H5zM12 17V3M12 4l6 10h-6M12 6 6 14h6',
  Seoul: 'M2 9c5-1 5-4 10-5 5 1 5 4 10 5M5 9v4M19 9v4M3 13c4-.5 14-.5 18 0M5 13v8M19 13v8M10 21v-4a2 2 0 0 1 4 0v4M3 21h18',
  'Hong Kong': 'M8 21V9l8-6v18M8 9l8 6M8 15l8-6M8 21l8-6M8 15h8M4 21v-7h4M20 21v-9h-4M3 21h18',
  Tokyo: 'M12 1v4M12 5 7 21M12 5l5 16M10 11h4M8.800 15h6.400M8 18h8M5 21h14M10 11l5.200 4M14 11l-5.200 4',
  Toronto: 'M12 1v7M8.500 8h7l-1 4h-5zM11.300 12l-1 9M12.700 12l1 9M15 21a4 3 0 0 1 7 0M3 21h19M4 21v-6h3v6',
  'Los Angeles': 'M6 20 3 4M6 20 11 5M18 20 13 5M18 20l3-16M4 20h4M16 20h4M2 22h20',
  'San Francisco': 'M7 20V3M17 20V3M5.500 3h3M15.500 3h3M1 16h22M7 4c3 11 7 11 10 0M7 4C6 9 4 13 1 14M17 4c1 5 3 9 6 10',
  'New York': 'M12 1v4M10.500 8V5h3v3M9 12V8h6v4M7 21v-9h10v9M10 15v3M12 15v3M14 15v3M4 21h16',
  Singapore: 'M5 20 6 7M8 20 7.500 7M11 20V7M13.500 20V7M16.500 20 16 7M19.500 20 18 7M2 7c7-2 14-2 20-1-1 1.500-12 1.500-20 1M2 20h20',
  Zurich: 'M3 9l9-5 9 5zM5 9v9M9.500 9v9M14.500 9v9M19 9v9M3 18h18M2 21h20',
  Paris: 'M12 1v3M12 4c0 8-3 13-6 17M12 4c0 8 3 13 6 17M9.800 12h4.400M8.500 16h7M9.500 21a2.500 3 0 0 1 5 0M4 21h16',
  London: 'M9 21V6h6v15M9 6l3-5 3 5M12 8.500a2 2 0 1 0 .01 0M9 13h6M4 21v-5h5M20 21v-5h-5M2 21h20',
  plane: 'M12 2c1 0 1.500 2 1.500 4v3l7.500 5v2l-7.500-2.500V18l2.500 2v1.500L12 20.500 8 21.500V20l2.500-2v-4.500L3 16v-2l7.500-5V6c0-2 .5-4 1.500-4z',
  solar: 'M3 20l3-10h12l3 10zM4.500 15h15M9.500 10l-1 10M14.500 10l1 10M12 2.500V6M6.500 4.500l1.500 2M17.500 4.500l-1.500 2',
  water: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14a3 3 0 0 0 3 3',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  gem: 'M7 4h10l4 5-9 11L3 9zM3 9h18M9.500 9 12 20l2.500-11L12 4z',
  gold: 'M4 20h7l-1-4H5zM13 20h7l-1-4h-5zM8.500 13.500h7l-1-4h-5zM12 3v3M6 5l2 2.500M18 5l-2 2.500',
  vault: 'M4 4h16v16H4zM12 7.500a4.500 4.500 0 1 0 .01 0M12 5.500v3M12 15.500v3M5.500 12h3M15.500 12h3M6 20v2M18 20v2',
  bars: 'M4.500 3v18M9.500 3v18M14.500 3v18M19.500 3v18M2 3h20M2 21h20M2 14h20',
  cuffs: 'M7 9a4.500 4.500 0 1 0 .01 0M17 9a4.500 4.500 0 1 0 .01 0M10 10.500l1.500-3M14 10.500l-1.500-3M11.500 5a1.300 1.300 0 1 0 .01 0M13.200 6.500a1.300 1.300 0 1 0 .01 0',
  key: 'M8 11a4 4 0 1 0 .01 0M11 13l9-9M16.500 7.500l3 3M14 10l2 2',
  gavel: 'M13 4l6 6M11 6l6 6M14.500 3l-5 5M20 8.500l-5 5M12.500 10.500 4 19l1.500 1.500 8.500-8.500M12 21h9',
  bus: 'M4 5h16v12H4zM4 11h16M12 5v6M7 17v2.500M17 17v2.500M7 14h.01M17 14h.01',
  hat: 'M7 17V6c3 1.200 7 1.200 10 0v11M7 13.500c3 1 7 1 10 0M2.500 16c3 4 16 4 19 0-1.500-.8-3-1-4.500-.5M2.500 16c1.500-.8 3-1 4.500-.5',
  hammer: 'M5 8c2-3 5-4 9-4l1 1v5l-1 1c-3-1-5-1-6 1zM15 5h3v5h-3M10.500 11.500 10 21h3l-.5-10',
  hush: 'M3 12c4-6 14-6 18 0-4 6-14 6-18 0zM4 4l16 16',
};
export const la = (name, cls = '') => `<svg class="ic-s ln ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${L[name] || L.vault}"/></svg>`;

const F = '#33425a';
const S = '#131c2c';
const T = '#6d7e98';
function box(x, y, w, h, d, cols, rows, seed) {
  let s = `<path fill="${F}" d="M${x} ${y}h${w}v${h}h-${w}z"/><path fill="${S}" d="M${x + w} ${y}l${d}-${d * 0.55}v${h - d * 0.3}l-${d} ${d * 0.85}z"/><path fill="${T}" d="M${x} ${y}l${d}-${d * 0.55}h${w}l-${d} ${d * 0.55}z"/>`;
  const cw = w / cols;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const on = ((r * 7 + c * 5 + seed) * 13) % 7 > 1;
    s += `<rect x="${(x + c * cw + cw * 0.2).toFixed(1)}" y="${(y + r * rh + rh * 0.22).toFixed(1)}" width="${(cw * 0.6).toFixed(1)}" height="${(rh * 0.5).toFixed(1)}" fill="${on ? '#ffdf9a' : '#1b2638'}"/>`;
  }
  return s;
}
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
export const ART = {
  house: svg(22, 36, box(3, 15, 12, 20, 5, 2, 4, 1) + box(5, 6, 8, 9, 4, 2, 2, 3)),
  hotel: svg(44, 46, box(3, 22, 30, 23, 8, 6, 4, 2) + box(8, 11, 20, 11, 6, 4, 2, 4) + box(13, 4, 10, 7, 4, 2, 1, 0) + '<path d="M18 4V0" stroke="#e9c27a" stroke-width="1.400"/>'),
  sky: svg(36, 72, box(3, 42, 22, 29, 8, 4, 5, 1) + box(6, 24, 16, 18, 6, 3, 4, 3) + box(9, 12, 10, 12, 4, 2, 3, 0) + '<path d="M14 12V1" stroke="#e9c27a" stroke-width="1.600"/><circle cx="14" cy="2" r="1.800" fill="#ff5a48"/>'),
  park: svg(34, 36, '<path d="M4 33h26" stroke="#c9a266" stroke-width="1.600"/><g fill="#1c5a40"><path d="M10 6l7 16H3z"/><path d="M23 2l8 20H15z"/></g><g fill="#2f8560"><path d="M10 6v16H3z"/><path d="M23 2v20h-8z"/></g><path d="M10 22v10M23 22v10" stroke="#c9a266" stroke-width="2"/>'),
  factory: svg(38, 36, '<path d="M24 3h5l1.500 17h-8z" fill="#5a3630"/><path d="M29 3l2.500 1L33 20h-2.500z" fill="#2b1916"/><path d="M2 17l10 6v-6l10 6v-6h12v17H2z" fill="#3a3f49"/><path d="M34 17l3-2v16l-3 3z" fill="#1a1d23"/><g fill="#ff8a4a"><path d="M6 26h5v4H6zM15 26h5v4h-5zM25 26h5v4h-5z"/></g>'),
  terminal: svg(34, 38, '<path d="M13 18h8l2 19H11z" fill="#33425a"/><path d="M17 18h4l2 19h-6z" fill="#131c2c"/><path d="M5 7h24l-4 12H9z" fill="#5d6e88"/><path d="M7.500 9h19l-1.700 5H9.200z" fill="#ffdf9a"/><path d="M17 7V1" stroke="#e9c27a" stroke-width="1.600"/><circle cx="17" cy="1.800" r="1.600" fill="#ff5a48"/>'),
  plane: svg(48, 48, '<path d="M24 2c4 0 5 7 5 12l16 11v5l-16-5-1 12 6 4v3l-10-2.500L14 44v-3l6-4-1-12-16 5v-5l16-11c0-5 1-12 5-12z" fill="#c9d0d8"/><path d="M24 2c4 0 5 7 5 12l16 11v5l-16-5-1 12 6 4v3l-10-2.500z" fill="#6d7888"/><circle cx="4" cy="27" r="1.500" fill="#ff5a48"/><circle cx="44" cy="27" r="1.500" fill="#74e0a4"/>'),
  cage: svg(104, 112, `<defs><linearGradient id="cgb"><stop offset="0" stop-color="#2a3038"/><stop offset=".35" stop-color="#d5dbe2"/><stop offset=".6" stop-color="#7c8692"/><stop offset="1" stop-color="#1b2027"/></linearGradient></defs>${[10, 29, 47, 66, 84].map((x) => `<rect x="${x}" y="8" width="9" height="96" fill="url(#cgb)"/>`).join('')}<path d="M3 2h98v12H3zM3 98h98v12H3zM3 52h98v7H3z" fill="#39424e"/><path d="M3 2h98v2H3zM3 98h98v2H3zM3 52h98v1.500H3z" fill="#8f9aa8"/><circle cx="52" cy="55.500" r="8" fill="#b98a42"/><path d="M52 52v5" stroke="#1a1008" stroke-width="3"/>`),
};

export const seal = (emoji, text) => {
  const pts = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * Math.PI * 2;
    const r = 46 + Math.sin(a * 7) * 1.800 + Math.sin(a * 3 + 1) * 1.600;
    return `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  });
  return `<div class="seal"><svg class="wax" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="wx" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#d2483c"/><stop offset=".45" stop-color="#97201c"/><stop offset="1" stop-color="#4d0b0c"/></radialGradient></defs><path fill="url(#wx)" d="M${pts.join('L')}z"/><circle cx="50" cy="50" r="35" fill="#7d1816"/><circle cx="50" cy="50" r="35" fill="none" stroke="#3f0809" stroke-width="2"/><path d="M19 58a32 32 0 0 0 60 8" fill="none" stroke="#e0685a" stroke-width="1.500" opacity=".7"/></svg>${avSvg(emoji)}<b>${text}</b></div>`;
};

export function cityMap() {
  let z = 19;
  const rnd = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  const C = 409;
  const ring = (r, k) => Array.from({ length: k }, (_, i) => {
    const a = (i / k) * Math.PI * 2 + 0.2;
    const q = r * (0.94 + rnd() * 0.12);
    return `${Math.round(C + Math.cos(a) * q)} ${Math.round(C + Math.sin(a) * q)}`;
  }).join('L');
  let av = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (rnd() - 0.5) * 0.14;
    av += `M${Math.round(C + Math.cos(a) * 58)} ${Math.round(C + Math.sin(a) * 58)}L${Math.round(C + Math.cos(a + 0.05) * 620)} ${Math.round(C + Math.sin(a + 0.05) * 620)}`;
  }
  let st = '';
  for (let d = 0; d < 26; d++) {
    const x = 20 + rnd() * 700;
    const y = 20 + rnd() * 700;
    const a = Math.atan2(y - C, x - C) + (rnd() - 0.5) * 0.2;
    const u = [Math.cos(a), Math.sin(a)];
    const g = 15 + rnd() * 9;
    const n = 4 + Math.floor(rnd() * 4);
    for (let k = 0; k <= n; k++) {
      const o = (k - n / 2) * g;
      const l = (n * g) / 2;
      st += `M${(x + u[0] * o - u[1] * l).toFixed(0)} ${(y + u[1] * o + u[0] * l).toFixed(0)}L${(x + u[0] * o + u[1] * l).toFixed(0)} ${(y + u[1] * o - u[0] * l).toFixed(0)}`;
      st += `M${(x - u[1] * o - u[0] * l).toFixed(0)} ${(y + u[0] * o - u[1] * l).toFixed(0)}L${(x - u[1] * o + u[0] * l).toFixed(0)} ${(y + u[0] * o + u[1] * l).toFixed(0)}`;
    }
  }
  const river = 'M-20 250C150 210 190 330 330 330S560 470 600 610 700 760 840 770';
  return `<g fill="none"><path d="${st}" stroke="#8fa3c4" stroke-width=".8" opacity=".2"/><path d="${av}" stroke="#e2c684" stroke-width="1.200" opacity=".34"/>${[92, 178, 268, 362].map((r, i) => `<path d="M${ring(r, 14 + i * 5)}z" stroke="#e2c684" stroke-width="${i === 2 ? 2 : 1.200}" opacity="${i === 2 ? 0.45 : 0.3}"/>`).join('')}<path d="${river}" stroke="#e2c684" stroke-width="41" opacity=".4"/><path d="${river}" stroke="#081226" stroke-width="38.500"/><path d="${river}" stroke="#23406e" stroke-width="20" opacity=".22"/><g stroke="#e2c684" stroke-width="2.500" opacity=".55"><path d="M196 262l-12 44M398 340l-26 38M538 424l-40 24M604 566l-46 14"/></g></g>`;
}
