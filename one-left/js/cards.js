import { parse, HEX, itemOf } from './deck.js';
import { ic } from '../../shared/icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (d) => `<svg class="ic-s" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ART = {
  dump: svg('<path d="M12 3v10M7 9l5 5 5-5M4 20h16"/>'),
  trade: svg('<path d="M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4"/>'),
  hit: svg('<path d="M12 2.500l2.300 5 5-1.800-1.900 5 4.600 2.300-5 1.800 1.500 5.200-4.700-2.500L12 21.500l-1.800-4-4.700 2.500L7 14.800 2 13l4.600-2.300-1.900-5 5 1.800z"/>'),
  link: svg('<path d="M10 14a4.500 4.500 0 0 0 6.500 0l3-3A4.600 4.600 0 0 0 13 4.500l-1.500 1.500M14 10a4.500 4.500 0 0 0-6.500 0l-3 3a4.600 4.600 0 0 0 6.500 6.500l1.500-1.500"/>'),
  rain: svg('<path d="M3 12a9 9 0 0 1 18 0zM12 12v6.500a2.300 2.300 0 0 1-4.600 0M12 2.500V3"/>'),
  team: svg('<path d="M3 12h13M11 6l6 6-6 6M21 5v14"/>'),
  pile: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
};
const SIGN = {
  skip: ic('skip'), rev: ic('swap'), skipall: ic('skip'), flip: ic('rotate'), discall: ART.dump, trade: ART.trade, hit1: ART.hit, hit2: ART.hit, point: ic('hand'), dare: ic('star'), show: ic('bolt'),
  frev: ic('swap'), fskip: ic('skip'), wswap: ART.trade, wroul: ic('target'), wdiscall: ART.dump, wfinal: ic('skull'), wallhit: ART.hit, whitfire: ART.hit, watk: ART.hit,
  wrev: ic('swap'), wskip: ic('skip'), wskip2: ic('skip'), wfswap: ART.trade, wallflip: ic('bolt'), wteam: ART.team, wpile: ART.pile, wlink: ART.link, down1: ART.rain, down2: ART.rain,
  item: ic('gift'), wrule: ic('pencil'), wdare: ic('star'), ohana: ic('heart'), way: ic('shield'),
};
const TEXT = {
  d1: '+1', d2: '+2', d4: '+4', d5: '+5', fd2: '+2', wild: '', wd4: '+4', wd2: '+2', wdc: '+?', wrd4: '+4', wd6: '+6', wd10: '+10', wrd8: '+8', wsudden: '24', wd2a: '+2', wd4a: '+4', wtd2: '+2',
  fwalld: '', fwtd2: '', fwd4: '+4', wdos: '2', wnum: '#', wplay2: '×2', wtd4: '+2', wlchal: '?!',
};
const SUB = {
  skipall: 'ALL', hit1: '1', hit2: '2', wallhit: 'ALL', watk: '×2', wskip2: '×2', wtd2: ic('target'), wtd4: '+2', down1: '1', down2: '2', wrd4: ic('swap'), wrd8: ic('swap'), fwalld: 'ALL +2', fwtd2: '+2',
};
const ITEM_IC = { mushroom: '🍄', banana: '🍌', shell: '🐢', lightning: '⚡', bomb: '💣' };
export const itemIcon = (it) => ITEM_IC[it] || '?';

const glyph = (f) => (f.num ? String(f.n) : SIGN[f.s] || TEXT[f.s] || '');

export function cardHtml(k, { id = null, cls = '', mini = false, owner = false, item = false } = {}) {
  if (!k) return `<div class="ocard slot ${mini ? 'mini' : ''} ${cls}"></div>`;
  const f = parse(k);
  const g = glyph(f);
  const pic = g.startsWith('<');
  const sub = SUB[f.s] || '';
  const cc = f.wild ? HEX.w : HEX[f.c] || HEX.w;
  const fx = f.x && HEX[f.x] ? HEX[f.x] : null;
  const attrs = `${id != null ? `data-cid="${id}"` : ''} data-k="${esc(k)}"`;
  const flags = [];
  if (f.x === 's') flags.push(`<i class="oc-flag">${ic('rotate')}</i>`);
  if (f.x === 'h') flags.push(`<i class="oc-flag">${ic('pencil')}</i>`);
  if (f.x === 'p') flags.push(`<i class="oc-flag">${ic('swap')}</i>`);
  if (f.x === 'f') flags.push(`<i class="oc-flag">${ic('bolt')}</i>`);
  if (f.x === 'l' && owner) flags.push(`<i class="oc-flag liar">${ic('question')}</i>`);
  if (item && id != null) flags.push(`<i class="oc-flag item">${itemIcon(itemOf(id))}</i>`);
  const long = pic ? 'pic' : g.length >= 3 ? 'lg3' : g.length === 2 ? 'lg2' : '';
  const kind = f.num || f.s === 'wnum' ? 'num' : f.wild ? 'wild' : 'act';
  const dark = ['p', 't', 'o', 'v'].includes(f.c) ? 'dark' : '';
  return `<div class="ocard k-${kind} ${f.wild ? 'w' : ''} c-${f.c} ${dark} ${fx ? 'flex' : ''} ${mini ? 'mini' : ''} ${cls}" ${attrs} style="--cc:${cc}${fx ? `;--fx:${fx}` : ''}">
    <span class="oc-c tl">${g}</span>
    <div class="oc-disc ${sub ? 'has-sub' : ''}">${f.wild && !g ? '<i class="oc-hole"></i>' : `<b class="${long}">${g}</b>`}</div>${sub ? `<small class="oc-sub">${sub}</small>` : ''}
    <span class="oc-c br">${g}</span>${fx ? `<i class="oc-fx">${ic('bolt')}</i>` : ''}${flags.join('')}
  </div>`;
}

export function backHtml(cls = '', k = null) {
  if (k) {
    const f = parse(k);
    return `<div class="ocard back peek ${cls}" style="--cc:${f.wild ? HEX.w : HEX[f.c] || HEX.w}"><span class="ob-g">${glyph(f)}</span></div>`;
  }
  return `<div class="ocard back ${cls}"><span class="ob-g">1!</span></div>`;
}

export const colorHex = (c) => HEX[c] || '#ffffff';
