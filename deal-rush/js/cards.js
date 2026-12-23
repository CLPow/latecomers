import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { G, cardInfo } from './rules.js';
import { gName, cityName, actName, actText } from './strings.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const NOTE = { 1: '#2fb36b', 2: '#2f8df0', 3: '#f58a1f', 4: '#8a5cf0', 5: '#ee4b8b', 10: '#e0a100' };
export const noteColor = (v) => NOTE[v] || NOTE[1];
const ACT = { payday: ['cards', '#17a56b'], house: ['gift', '#ee4b8b'], debt: ['door', '#d9601a'], swipe: ['hand', '#8a4df0'], swap: ['swap', '#0b93a8'], takeover: ['flag', '#e0304a'], veto: ['shield', '#2563eb'], double: ['x2', '#c27a00'], sky: ['sky', '#2f8df0'], term: ['term', '#6a5cd8'] };
export const actColor = (k) => ACT[k]?.[1] || '#2f8df0';
export const actIcon = (k) => (k === 'double' ? '<b class="x2">×2</b>' : k === 'sky' || k === 'term' ? building(k) : ic(ACT[k]?.[0] || 'spark'));

const win = (x, y, w = 5, h = 5, c = '#fff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" fill="${c}"/>`;
function windows(x, w, top, cols, floors) {
  const cw = 5.4;
  const gap = (w - cols * cw) / (cols + 1);
  let s = '';
  for (let r = 0; r < floors; r++) for (let c = 0; c < cols; c++) s += win((x + gap + c * (cw + gap)).toFixed(1), top + r * 10, cw, 6, (r * 2 + c) % 3 === 1 ? '#ffe28a' : '#fff');
  return s;
}
const block = (x, y, w, h, c, r = 4) => `<path d="M${x + w - 1} ${y + 2}l5 -3v${h}l-5 3z" fill="color-mix(in srgb, ${c} 68%, #1a0f50)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="4" rx="2" fill="#fff" opacity=".35"/>`;
const slab = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" fill="#fff"/>`;

export function building(g, i = 0) {
  const c = 'var(--g)';
  let s;
  if (g === 'ap') s = block(25, 34, 14, 40, c) + `<path d="M17 18h30l-5 17H22z" fill="#fff"/><path d="M20 21h24l-2.5 9h-19z" fill="#8fd9ff"/>${slab(20, 11, 24)}<path d="M32 11V3" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="4" r="3" fill="#ff4f7b"/>` + win(29.5, 42 + (i % 2) * 6) + win(29.5, 58, 5, 9, '#ffe28a');
  else if (g === 'ut' && i === 0) s = `<path d="M22 74 30 12h4l8 62h-6l-1.6-14h-4.8L28 74z" fill="${c}"/><path d="M16 26h32M19 40h26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="m35 42-8 13h5l-2 11 9-14h-5l2-10z" fill="#ffe14a"/>`;
  else if (g === 'ut') s = `<path d="M22 74V44M42 74V44" stroke="#fff" stroke-width="5"/>${block(14, 16, 34, 32, c, 9)}<path d="M31 24c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z" fill="#fff"/>`;
  else if (g === 'sky') s = block(20, 20, 22, 54, '#3aa0ff') + windows(20, 22, 29, 2, 4) + slab(18, 15, 26) + '<path d="M31 15V2" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
  else if (g === 'term') s = block(6, 50, 46, 24, '#8a78f5', 6) + windows(6, 46, 58, 5, 1) + '<path d="M7 34 57 18l-1 7-19 9 4 11-6 2-7-10-17 5z" fill="#fff"/>';
  else if (g === 'any') s = block(8, 40, 15, 34, '#ff4f7b') + block(24, 18, 16, 56, '#ffcf3f') + block(42, 32, 14, 42, '#36d6c3') + windows(8, 15, 48, 1, 2) + windows(24, 16, 28, 1, 4) + windows(42, 14, 42, 1, 3);
  else if (i % 4 === 0) s = block(15, 44, 32, 30, c) + `<path d="M9 46 31 22l22 24z" fill="#fff"/><path d="M31 22 53 46h-6L28 25z" fill="#d9d0f5"/>` + win(20, 53, 7, 7, '#ffe28a') + `<rect x="33" y="54" width="9" height="20" rx="2" fill="#2b1a66"/>`;
  else if (i % 4 === 1) s = block(17, 30, 28, 44, c) + windows(17, 28, 39, 2, 3) + slab(14, 25, 34);
  else if (i % 4 === 2) s = block(20, 18, 22, 56, c) + windows(20, 22, 28, 2, 4) + slab(17, 13, 28) + '<path d="M31 13V3" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
  else s = block(18, 34, 26, 40, c) + windows(18, 26, 42, 2, 3) + '<path d="M18 34a13 13 0 0 1 26 0z" fill="#fff"/><path d="M31 21V13" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
  return `<svg class="bld" viewBox="0 0 64 78" aria-hidden="true">${s}</svg>`;
}

export function cardName(k) {
  const i = cardInfo(k);
  if (i.type === 'money') return `${i.v}M`;
  if (i.type === 'prop') return cityName(i.g, Number(k.split(':')[2]));
  if (i.type === 'wild') return i.any ? t('wildAny') : `${gName(i.gs[0])} / ${gName(i.gs[1])}`;
  if (i.type === 'rent') return i.any ? t('rentAny') : t('rentTwo');
  return actName(k);
}

export const cardBack = (cls = '') => `<div class="card back ${cls}"><span class="cb-mark">${building('any')}</span></div>`;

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
  const body = (type, style, art, sub, extra = '') => `<div class="card t-${type} ${m} ${ln} ${cls}" ${attrs} style="${style}"><div class="c-art">${art}</div>${val}<div class="c-txt"><b class="c-nm">${esc(nm)}</b>${sub ? `<small class="c-sub">${esc(sub)}</small>` : ''}${big ? extra : ''}</div></div>`;
  const rule = (x) => `<small class="c-rule">${esc(x)}</small>`;
  if (i.type === 'money') return `<div class="card t-money ${m} ${cls}" ${attrs} style="--g:${noteColor(i.v)}"><span class="m-c tl">${i.v}</span><div class="m-coin"><b>${i.v}</b><i>M</i></div><span class="m-c br">${i.v}</span>${big ? `<small class="m-rule">${esc(t('moneyd'))}</small>` : ''}</div>`;
  if (i.type === 'prop') {
    const g = G[i.g];
    const ladder = `<div class="c-ladder">${g.rent.map((r, n) => `<span class="${n === g.rent.length - 1 ? 'full' : ''}"><em>${n + 1}${ic('house')}</em><b>${r}M</b></span>`).join('')}</div>`;
    return body('city', `--g:${g.color}`, building(i.g, cityIdx(k)), gName(i.g), ladder);
  }
  if (i.type === 'wild') {
    if (i.any) return body('wild any', '--g:#8a5cf0', building('any'), '', rule(t('wildAnyd')));
    const [a, b] = i.gs.map((x) => G[x]);
    const half = (x) => `<span style="--g:${x.color}">${building(x.id, 1)}</span>`;
    return body('wild two', `--a:${a.color};--b:${b.color};--g:${a.color}`, half(a) + half(b), '', `<small class="c-gs">${esc(gName(a.id))} / ${esc(gName(b.id))}</small>${rule(t('wildTwod'))}`);
  }
  if (i.type === 'rent') {
    const [a, b] = i.any ? [] : i.gs.map((x) => G[x]);
    return body(`rent ${i.any ? 'any' : 'two'}`, i.any ? '--g:#2fb36b' : `--a:${a.color};--b:${b.color};--g:${a.color}`, `<span class="c-ic">${ic('coin')}</span>`, '', `${i.any ? '' : `<small class="c-gs">${esc(gName(a.id))} / ${esc(gName(b.id))}</small>`}${rule(t(i.any ? 'rentAnyd' : 'rentTwod'))}`);
  }
  return body(`action act-${k}`, `--g:${actColor(k)}`, `<span class="c-ic">${actIcon(k)}</span>`, '', rule(actText(k)));
}
