import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { G, GROUPS, cardInfo } from './rules.js';
import { gName, cityName, actName, actText } from './strings.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const NOTE = { 1: '#85877c', 2: '#5a8a78', 3: '#a8703f', 4: '#7e7f3c', 5: '#48638c', 10: '#b98a34' };
export const noteColor = (v) => NOTE[v] || NOTE[1];
const ACT = { payday: '#7fae8c', house: '#d3a35c', debt: '#c26a3a', swipe: '#9a7bc4', swap: '#5fa9b0', takeover: '#c8362f', veto: '#7f9cc9', double: '#e2c684', sky: '#6fa3cf', term: '#9a93b8' };
export const actColor = (k) => ACT[k] || '#e2c684';
const LIGHT = new Set(['sa', 'ce', 'ap', 'ut']);
export const gst = (g) => `--g:${G[g].color};--gi:${LIGHT.has(g) ? '#14100a' : '#fff4df'}`;

const hatch = (x, y, w, h, step = 2.4) => { let d = ''; for (let i = step; i < h; i += step) d += `M${x} ${(y + i).toFixed(1)}h${w}`; return `<path class="e2" d="${d}"/>`; };
const eng = (s, cls = '') => `<svg class="eng ${cls}" viewBox="0 0 64 64" aria-hidden="true">${s}</svg>`;
const ART = {
  payday: `${hatch(9, 36, 46, 14)}<path class="e0" d="M9 36h46v14H9z"/><path class="e0" d="M13 36v-5h38v5M17 31v-5h30v5"/><path class="e1" d="M26 26h12v24H26z"/><circle class="e0" cx="32" cy="43" r="4.6"/><path class="e0" d="M32 40.5v5M12 40v6M52 40v6"/><path class="e0" d="M32 20V8M27 13l5-5 5 5"/>`,
  house: `<circle class="e1" cx="20" cy="22" r="12"/><circle class="e0" cx="20" cy="22" r="12"/><circle class="e0" cx="20" cy="22" r="8.5"/><circle class="e3" cx="20" cy="22" r="3.6"/><path class="e0" d="M28 31 51 54l4-4-23-23"/><path class="e0" d="m43 46-5 5 3.5 3.5 5-5M49 52l-4 4 3.5 3.5 4-4"/><path class="e2" d="M31 32l19 19M13 17l-2 5 2 6M27 17l2 5-2 6"/>`,
  debt: `<circle class="e1" cx="23" cy="42" r="15"/><circle class="e0" cx="23" cy="42" r="15"/><path class="e2" d="M14 50a12 12 0 0 0 19 0M12 45a12 12 0 0 0 23 0M17 54a12 12 0 0 0 13 0"/><path class="e0" d="M16 36a9 9 0 0 1 7-4"/><rect class="e0" x="31" y="25" width="6" height="9" rx="3" transform="rotate(40 34 29)"/><rect class="e0" x="37" y="19" width="6" height="9" rx="3" transform="rotate(52 40 23)"/><rect class="e0" x="42" y="12" width="6" height="9" rx="3" transform="rotate(30 45 16)"/><path class="e0" d="M44 9c3-6 14-4 14 4 0 6-5 8-9 6"/>`,
  swipe: `<path class="e1" d="M37 8h18v27H37z"/><path class="e0" d="M37 8h18v27H37zM40 11h12v21H40z"/><path class="e3" d="M46 15l5 6.5-5 6.5-5-6.5z"/><path class="e0" d="M6 57l11-7M12 62l11-8M16 50c-3-6-2-13 4-19l13-12c3-2 6 1 4 4l-8 9 14-6c4-1 5 3 2 5l-13 7 13-3c4-.5 4 4 1 5l-13 4 9 0c4 0 4 4 1 5l-13 4c-3 1-5 1-7 3z"/><path class="e2" d="M20 47c-1-4 0-9 4-13M24 48c-1-3 0-7 2-10M28 47c-1-2 0-4 1-6"/>`,
  swap: `<path class="e1" d="M9 20h19v28H9z"/><path class="e0" d="M9 20h19v28H9zM12 23h13v22H12z"/><path class="e1" d="M36 16h19v28H36z"/><path class="e0" d="M36 16h19v28H36zM39 19h13v22H39z"/>${hatch(12, 23, 13, 22)}<path class="e3" d="M45.5 23l4 7-4 7-4-7z"/><path class="e0" d="M16 14c7-9 20-10 28-4M40 5l5 5-7 2M48 50c-7 9-20 10-28 4M24 59l-5-5 7-2"/>`,
  takeover: `<path class="e1" d="M20 60V34h24v26z"/><path class="e0" d="M20 60V34h24v26M26 34v-7h12v7M14 60h36"/>${hatch(32, 36, 12, 24)}<path class="e3" d="M24 40h4v4h-4zM24 48h4v4h-4z"/><path class="e0" d="M32 4v8M21 12h22l3 6-9 3 3 8-6-4M21 12l-3 6 9 3-3 8 6-4M43 12c8 2 12 9 9 19l-6-6M21 12c-8 2-12 9-9 19l6-6"/>`,
  veto: `<circle class="e1" cx="32" cy="32" r="26"/><circle class="e0" cx="32" cy="32" r="26"/><circle class="e0" cx="32" cy="32" r="21"/><circle class="e0" cx="32" cy="32" r="7"/><circle class="e3" cx="32" cy="32" r="3"/><path class="e0" d="M32 25V11M32 39v14M25 32H11M39 32h14M37 27l9-9M27 37l-9 9M27 27l-9-9M37 37l9 9"/><path class="e2" d="M32 7.5v3M32 53.5v3M7.5 32h3M53.5 32h3M14.5 14.5l2.2 2.2M47.3 47.3l2.2 2.2M49.5 14.5l-2.2 2.2M16.7 47.3l-2.2 2.2"/>`,
  double: `<ellipse class="e1" cx="26" cy="46" rx="18" ry="7"/><path class="e0" d="M8 46v7c0 4 8 7 18 7s18-3 18-7v-7"/><ellipse class="e0" cx="26" cy="46" rx="18" ry="7"/><path class="e2" d="M12 51v6M17 53v6M22 54v6M27 54v6M32 54v6M37 53v6M41 51v5"/><circle class="e1" cx="38" cy="22" r="17"/><circle class="e0" cx="38" cy="22" r="17"/><circle class="e0" cx="38" cy="22" r="13"/><path class="e0" d="M29 18l7 8M36 18l-7 8M40 19c1-3 7-3 7 1 0 3-5 4-7 7h7"/>`,
};
export const actIcon = (k) => (k === 'sky' || k === 'term' ? building(k) : eng(ART[k] || ART.double));
const rentArt = eng(`<path class="e0" d="M14 6h30l7 7v45H14z"/><path class="e1" d="M14 6h30l7 7v45H14z"/><path class="e0" d="M44 6v7h7M20 16h17M20 22h24M20 28h24"/><path class="e2" d="M20 34h24M20 38h24"/><circle class="e1" cx="33" cy="47" r="9"/><circle class="e0" cx="33" cy="47" r="7.5"/><path class="e3" d="M33 41.5l4 5.5-4 5.5-4-5.5z"/>`);

const lit = (r, c, k) => (r * 7 + c * 5 + k * 3) % 4 !== 1;
function tier(x, y, w, h, cols, k, d = 6) {
  const rows = Math.max(1, Math.floor((h - 3) / 6));
  const cw = (w - 4) / cols;
  let on = '';
  let off = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const m = `M${(x + 2 + c * cw + cw * 0.2).toFixed(1)} ${(y + 3.5 + r * 6).toFixed(1)}h${(cw * 0.6).toFixed(1)}v3.4h-${(cw * 0.6).toFixed(1)}z`; if (lit(r, c, k)) on += m; else off += m; }
  return `<path class="bs" d="M${x + w} ${y}l${d} -2.5v${h}l-${d} 2.5z"/><path class="bf" d="M${x} ${y}h${w}v${h}h-${w}z"/><path class="bt" d="M${x} ${y}l${d} -2.5h${w}l-${d} 2.5z"/>${off ? `<path class="bo" d="${off}"/>` : ''}<path class="bw" d="${on}"/><path class="bl" d="M${x} ${y}h${w}"/>`;
}
const spire = (x, y, h) => `<path class="bl" d="M${x} ${y}v-${h}"/>`;
const steps = (tiers, k, top) => { let y = 76; let s = ''; let x = 0; for (const [w, h, c] of tiers) { y -= h; x = 29 - w / 2; s += tier(x, y, w, h, c, k + w); } return s + (top ? spire(32, y - 1, top) : ''); };

export function building(g, i = 0) {
  let s;
  if (g === 'ap') s = `<path class="bs" d="M34 38h5v38h-5z"/><path class="bf" d="M25 38h9v38h-9z"/>${tier(12, 56, 40, 20, 6, i, 4)}<path class="bf" d="M17 20h28l-5 18H22z"/><path class="bw" d="M19.5 24h23l-2.3 8H21.8z"/><path class="bl" d="M17 20h28M31 20V6M26 11h10"/>`;
  else if (g === 'ut' && i === 0) s = `<path class="bl w2" d="M20 76 29 10h4l9 66M22 62h18M24 48h14M26 34h10M22 62l16-14M40 62 24 48M24 48l12-14M38 48 26 34"/><path class="bl w2" d="M12 24h38M16 36h30M12 24v5M50 24v5M16 36v5M46 36v5"/><path class="bw" d="m33 12-7 13h5l-2 9 8-13h-5z"/>`;
  else if (g === 'ut') s = '<path class="bl w2" d="M20 42 13 76M44 42l7 34M27 44l-3 32M37 44l3 32M17 58h30M15 68h34"/><path class="bf" d="M12 24h40v12c0 8-9 12-20 12S12 44 12 36z"/><path class="bs" d="M38 24h14v12c0 7-7 11-16 12 2-4 2-12 2-24z"/><path class="bt" d="M10 24 32 9l22 15z"/><path class="bw" d="M32 27c4 5 6 7 6 10a6 6 0 0 1-12 0c0-3 2-5 6-10z"/><path class="bl" d="M10 24 32 9l22 15zM32 9V3M12 32h12M40 32h12"/>';
  else if (g === 'sky') s = steps([[30, 22, 4], [22, 20, 3], [14, 16, 2]], 2, 11);
  else if (g === 'term') s = `${tier(6, 52, 46, 24, 7, 3, 5)}<path class="bf" d="M6 52c10-14 36-14 46 0z"/><path class="bl" d="M6 52c10-14 36-14 46 0M20 43v9M29 41.5V52M38 43v9"/><path class="bw" d="m8 34 40-14c5-2 8 0 7 2s-4 3-7 4l-12 4-9 12-4 1 4-11-11 3-5 5-3 1 2-7z"/>`;
  else if (g === 'any') s = `<g style="--g:#1f8f7a" transform="translate(-17 8) scale(.9)">${steps([[17, 34, 2], [11, 12, 1]], 1, 5)}</g><g style="--g:#b3202c" transform="translate(18 14) scale(.82)">${steps([[17, 30, 2], [11, 12, 1]], 3, 5)}</g><g style="--g:#e2c684">${steps([[20, 34, 3], [13, 22, 2]], 2, 12)}</g>`;
  else if (i % 4 === 0) s = steps([[36, 16, 5], [24, 14, 3]], 1, 6);
  else if (i % 4 === 1) s = steps([[30, 26, 4], [18, 18, 2]], 2, 7);
  else if (i % 4 === 2) s = steps([[28, 24, 4], [20, 20, 3], [11, 14, 1]], 4, 12);
  else s = `${steps([[34, 26, 5]], 3, 0)}<path class="bf" d="M15 50a14 14 0 0 1 28 0z"/><path class="bl" d="M15 50a14 14 0 0 1 28 0M29 36v-9M22 50c0-6 3-12 7-14 4 2 7 8 7 14"/>`;
  return `<svg class="bld" viewBox="0 0 64 78" aria-hidden="true">${s}</svg>`;
}

const ring = (R, a, k, n, ph = 0) => { let d = ''; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; const r = R + a * Math.cos(k * t + ph); d += `${i ? 'L' : 'M'}${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`; } return d; };
const uri = (body, w = 200, h = 200) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;
{
  const st = document.documentElement.style;
  const ros = [0, 1, 2, 3, 4, 5].map((i) => ring(74, 16, 12, 240, i * Math.PI / 3)).join('') + [0, 1, 2].map((i) => ring(47, 9, 18, 240, i * Math.PI * 2 / 3)).join('');
  st.setProperty('--guil', uri(`<path d='${ros}' fill='none' stroke='#1b1710' stroke-width='.8' opacity='.62'/>`));
  let net = '';
  for (let k = 0; k < 6; k++) { net += `M0 ${k * 20}`; for (let x = 0; x <= 120; x += 4) net += `L${x} ${(k * 20 + 10 * Math.sin(x / 120 * Math.PI * 4 + k)).toFixed(1)}`; }
  st.setProperty('--wavy', uri(`<path d='${net}' fill='none' stroke='#1b1710' stroke-width='.6' opacity='.3'/>`, 120, 120));
  const back = [0, 1, 2, 3].map((i) => ring(66, 24, 8, 240, i * Math.PI / 2)).join('');
  st.setProperty('--backart', uri(`<path d='${back}' fill='none' stroke='#e2c684' stroke-width='1' opacity='.75'/><circle cx='100' cy='100' r='96' fill='none' stroke='#e2c684'/><circle cx='100' cy='100' r='38' fill='none' stroke='#e2c684' stroke-width='1.4'/>`));
}

export function cardName(k) {
  const i = cardInfo(k);
  if (i.type === 'money') return `${i.v}M`;
  if (i.type === 'prop') return cityName(i.g, Number(k.split(':')[2]));
  if (i.type === 'wild') return i.any ? t('wildAny') : `${gName(i.gs[0])} / ${gName(i.gs[1])}`;
  if (i.type === 'rent') return i.any ? t('rentAny') : t('rentTwo');
  return actName(k);
}

export const cardBack = (cls = '') => `<div class="card back ${cls}"><i class="cb-mark"></i></div>`;

const cityIdx = (k) => Number(String(k).split(':')[2]) || 0;

export function tileHtml(e, g, { movable = false } = {}) {
  const i = cardInfo(e.k);
  const wild = i.type === 'wild';
  return `<div class="tile ${wild ? 'wild' : ''} ${movable && wild ? 'movable' : ''}" data-cid="${e.id}" data-k="${esc(e.k)}">${building(g, wild ? 3 : cityIdx(e.k))}${wild ? `<i class="tl-w">${ic('swap')}</i>` : ''}<span>${esc(wild ? t(i.any ? 'wildAny' : 'wildTwo') : cardName(e.k))}</span></div>`;
}

export function cardHtml(k, { id = null, cls = '', mini = false } = {}) {
  const i = cardInfo(k);
  const big = /\bbig\b/.test(cls);
  const attrs = `${id != null ? `data-cid="${id}"` : ''} data-k="${esc(k)}"`;
  const val = i.v ? `<span class="c-val">${i.v}<i>M</i></span>` : '';
  const m = mini ? 'mini' : '';
  const nm = i.type === 'wild' ? t(i.any ? 'wildAny' : 'wildTwo') : cardName(k);
  const len = String(nm).length;
  const ln = getLang() === 'zh' ? (len > 6 ? 'ln2' : len > 4 ? 'ln' : '') : len > 11 ? 'ln2' : len > 8 ? 'ln' : '';
  const rule = (x) => `<small class="c-rule">${esc(x)}</small>`;
  const txt = (extra) => `<div class="c-txt"><b class="c-nm">${esc(nm)}</b>${big ? extra : ''}</div>`;
  const card = (type, style, inner) => `<div class="card t-${type} ${m} ${ln} ${cls}" ${attrs} style="${style}">${inner}</div>`;
  if (i.type === 'money') return card('money', `--g:${noteColor(i.v)}`, `<span class="m-c tl">${i.v}</span><div class="m-coin"><b>${i.v}</b><i>M</i></div><span class="m-c br">${i.v}</span>${big ? `<small class="m-rule">${esc(t('moneyd'))}</small>` : ''}`);
  if (i.type === 'prop') {
    const g = G[i.g];
    const ladder = `<div class="c-ladder">${g.rent.map((r, n) => `<span class="${n === g.rent.length - 1 ? 'full' : ''}"><em>${n + 1}${ic(n === g.rent.length - 1 ? 'lock' : 'house')}</em><b>${r}M</b></span>`).join('')}</div>`;
    return card('city', gst(i.g), `<div class="c-band"><small class="c-sub">${esc(gName(i.g))}</small></div><div class="c-art">${building(i.g, cityIdx(k))}</div>${val}${txt(ladder)}`);
  }
  if (i.type === 'wild') {
    if (i.any) return card('wild any', '', `<div class="c-wheel" style="background:conic-gradient(${GROUPS.map((g, n) => `${g.color} ${(n * 100 / GROUPS.length).toFixed(2)}% ${((n + 1) * 100 / GROUPS.length).toFixed(2)}%`).join(',')})"></div><div class="c-hub">${building('any')}</div>${txt(rule(t('wildAnyd')))}`);
    const [a, b] = i.gs.map((x) => G[x]);
    const half = (x, c) => `<div class="c-half ${c}" style="${gst(x.id)}">${building(x.id, 1)}<small>${esc(gName(x.id))}</small></div>`;
    return card('wild two', `--a:${a.color};--b:${b.color}`, `${half(a, 'ha')}${half(b, 'hb')}${val}${txt(rule(t('wildTwod')))}`);
  }
  if (i.type === 'rent') {
    const [a, b] = i.any ? [] : i.gs.map((x) => G[x]);
    const bars = i.any ? `<div class="c-bars any" style="background:linear-gradient(90deg,${GROUPS.map((g, n) => `${g.color} ${(n * 100 / GROUPS.length).toFixed(1)}% ${((n + 1) * 100 / GROUPS.length).toFixed(1)}%`).join(',')})"></div>` : `<div class="c-bars"><i style="${gst(a.id)}">${esc(gName(a.id))}</i><i style="${gst(b.id)}">${esc(gName(b.id))}</i></div>`;
    return card(`rent ${i.any ? 'any' : 'two'}`, '--g:#e2c684', `${bars}<div class="c-art">${rentArt}</div>${val}${txt(rule(t(i.any ? 'rentAnyd' : 'rentTwod')))}`);
  }
  return card(`action act-${k}`, `--g:${actColor(k)}`, `<div class="c-art">${actIcon(k)}</div>${val}${txt(rule(actText(k)))}`);
}
