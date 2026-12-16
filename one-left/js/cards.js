import { parse, HEX, itemOf } from './deck.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GLYPH = {
  skip: '⊘', rev: '⇄', d1: '+1', d2: '+2', d4: '+4', d5: '+5', skipall: '⊘', flip: '⟲', discall: '⇊', trade: '⇋', hit1: '✸', hit2: '✸', point: '☝', dare: '★', show: '⚡',
  fd2: '+2', frev: '⇄', fskip: '⊘', wild: '', wd4: '+4', wd2: '+2', wdc: '+?', wswap: '⇋', wrd4: '+4', wd6: '+6', wd10: '+10', wroul: '◎', wdiscall: '⇊', wrd8: '+8',
  wfinal: '☠', wsudden: '24', wallhit: '✸', whitfire: '✸', watk: '✸', wrev: '⇄', wskip: '⊘', wskip2: '⊘', wd2a: '+2', wd4a: '+4', wtd2: '+2', wfswap: '⇋',
  fwalld: '', fwtd2: '', fwd4: '+4', wallflip: '⟳', wdos: '2', wnum: '#', wplay2: '×2', wteam: '⇢', wtd4: '+2', wpile: '▤', wlink: '∞', down1: '☂', down2: '☂',
  item: '?', wrule: '✎', wlchal: '?!', wdare: '★', ohana: '♥', way: '⛨',
};
const SUB = {
  skipall: 'ALL', hit1: '1', hit2: '2', wallhit: 'ALL', whitfire: '!', watk: '2', wskip2: '2', wtd2: '🎯', wtd4: '+2', down1: '1', down2: '2', wrd4: '⇄', wrd8: '⇄',
  fwalld: 'ALL+2', fwtd2: '🎯+2', wroul: '?', wfinal: '', wsudden: '', wdc: 'COLOR',
};
const ITEM_IC = { mushroom: '🍄', banana: '🍌', shell: '🐢', lightning: '⚡', bomb: '💣' };
export const itemIcon = (it) => ITEM_IC[it] || '?';

export const glyph = (k) => {
  const f = parse(k);
  if (f.num) return String(f.n);
  return GLYPH[f.s] ?? '?';
};

export function cardHtml(k, { id = null, cls = '', mini = false, owner = false, item = false } = {}) {
  if (!k) return `<div class="ocard slot ${mini ? 'mini' : ''} ${cls}"></div>`;
  const f = parse(k);
  const g = glyph(k);
  const sub = SUB[f.s] || '';
  const cc = f.wild ? HEX.w : HEX[f.c] || HEX.w;
  const fx = f.x && HEX[f.x] ? HEX[f.x] : null;
  const attrs = `${id != null ? `data-cid="${id}"` : ''} data-k="${esc(k)}"`;
  const flags = [];
  if (f.x === 's') flags.push('<i class="oc-flag spin">🌀</i>');
  if (f.x === 'h') flags.push('<i class="oc-flag rule">✎</i>');
  if (f.x === 'p') flags.push('<i class="oc-flag passing">⇆</i>');
  if (f.x === 'f') flags.push('<i class="oc-flag flipi">⟳</i>');
  if (f.x === 'l' && owner) flags.push('<i class="oc-flag liar">🤥</i>');
  if (item && id != null) flags.push(`<i class="oc-flag item">${itemIcon(itemOf(id))}</i>`);
  const long = g.length >= 3 ? 'lg3' : g.length === 2 ? 'lg2' : '';
  const kind = f.num || f.s === 'wnum' ? 'num' : f.wild ? 'wild' : 'act';
  const dark = ['p', 't', 'o', 'v'].includes(f.c) ? 'dark' : '';
  return `<div class="ocard k-${kind} s-${esc(f.s)} ${dark} ${fx ? 'flex' : ''} ${mini ? 'mini' : ''} ${cls}" ${attrs} style="--cc:${cc}${fx ? `;--fx:${fx}` : ''}">
    <span class="oc-c tl">${esc(g)}</span>
    <div class="oc-oval">${f.wild && !g ? '<i class="oc-wheel"></i>' : `<b class="${long}">${esc(g)}</b>`}${sub ? `<small>${esc(sub)}</small>` : ''}</div>
    <span class="oc-c br">${esc(g)}</span>${fx ? '<i class="oc-fx"></i>' : ''}${flags.join('')}
  </div>`;
}

export function backHtml(cls = '', k = null) {
  if (k) {
    const f = parse(k);
    return `<div class="ocard back peek ${cls}" style="--cc:${f.wild ? HEX.w : HEX[f.c] || HEX.w}"><span class="ob-g">${esc(glyph(k))}</span></div>`;
  }
  return `<div class="ocard back ${cls}"><span class="ob-logo">1!</span></div>`;
}

export const colorHex = (c) => HEX[c] || '#8d89ad';
