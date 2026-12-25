import { parse, HEX, itemOf } from './deck.js';
import { ic } from '../../shared/icons.js';
import { getLang } from '../../shared/i18n.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const eg = (d) => `<svg class="eg" viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const round = (x, y = 0) => `<path d="M${x - 4.5} ${41 + y}V${20 + y}q0-9 4.5-14 4.5 5 4.5 14v21z"/><path class="b" d="M${x - 4.5} ${20 + y}q0-9 4.5-14 4.5 5 4.5 14z"/><path d="M${x - 6} ${41 + y}h12"/><path class="h" d="M${x - 4.5} ${36 + y}h9M${x - 1.5} ${23 + y}v11"/>`;
const arrow = (x, y = 0) => `<path d="M${x} ${6 + y}v31M${x - 5} ${30 + y}l5 8 5-8"/><path class="h" d="M${x - 4} ${5 + y}l4 4 4-4M${x - 4} ${10 + y}l4 4 4-4"/>`;

const DAGGER = `<g transform="rotate(180 24 24)"><path d="M20.500 20V9L24 3l3.500 6v11z" transform="translate(0 -1) scale(1 1.3)"/><path class="h" d="M24 6v18"/><path d="M12 25.500q12 4 24 0"/><path d="M22 28h4v10h-4z"/><path class="h" d="M22 31h4M22 34h4"/><circle class="b" cx="24" cy="41" r="2.800"/></g>`;
const E = {
  skip: eg('<circle cx="24" cy="24" r="16"/><circle class="h" cx="24" cy="24" r="20.500" stroke-dasharray="1.200 2.380"/><path d="M11.500 33.500l22-22M14.500 36.500l22-22"/>'),
  rev: eg('<path d="M7 21C11 9 33 7 40 19"/><path d="M41 9v10.500H30.500"/><path d="M41 27C37 39 15 41 8 29"/><path d="M7 39V28.500h10.500"/><path class="h" d="M12 22C16 14 31 13 36 21M36 26C32 34 17 35 12 27"/>'),
  skipall: eg(`<circle cx="24" cy="24" r="12"/><path d="M14.500 31l16.500-16.500M17 33.500L33.500 17"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path class="b" d="M24 2.500l2 5h-4z" transform="rotate(${a} 24 24)"/>`).join('')}`),
  flip: eg('<circle cx="24" cy="24" r="13"/><path class="b" d="M24 11a13 13 0 0 1 0 26z"/><path d="M24 3v4M24 41v4M9 9l3 3M9 39l3-3M3 24h4"/><path class="h" d="M39 9l-3 3M39 39l-3-3M45 24h-4M15 19h9M13 24h11M15 29h9"/>'),
  discall: eg('<path d="M10 5v38M38 5v38M7 43h34M7 5h34"/><path class="b" d="M12.500 11h23v6l-23 10z"/><path class="h" d="M24 5v6M12.500 14.500h23"/><path d="M12.500 35H20a4 4 0 0 1 8 0h7.500"/>'),
  trade: eg('<path d="M15 42V8M8 17l7-10 7 10"/><path d="M33 6v34M26 31l7 10 7-10"/><path class="h" d="M11 40l4-4 4 4M11 35l4-4 4 4M29 8l4 4 4-4M29 13l4 4 4-4"/>'),
  hit1: eg(round(24)), hit2: eg(round(15) + round(33)), wallhit: eg(round(10, 2) + round(24, -2) + round(38, 2)),
  hitfire: eg(`<path class="b" d="M24 2l3.500 11L36 5l-3 11 12-2-9.500 8L46 27l-12 1 6 10-11-6-2 14-6-13-9 9 2-12-12 1 9-8L2 19l12-1L9 7l11 7z" opacity=".32"/><path d="M24 2l3.500 11L36 5l-3 11 12-2-9.500 8L46 27l-12 1 6 10-11-6-2 14-6-13-9 9 2-12-12 1 9-8L2 19l12-1L9 7l11 7z"/><circle class="b" cx="24" cy="23" r="4"/>`),
  aim: eg('<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="6"/><circle class="b" cx="24" cy="24" r="1.800"/><path d="M24 3v13M24 32v13M3 24h13M32 24h13"/><path class="h" d="M13.500 13.500l3 3M34.500 13.500l-3 3M13.500 34.500l3-3M34.500 34.500l-3-3"/>'),
  point: eg('<path d="M20 26V7.500a3.200 3.200 0 0 1 6.400 0V22a3 3 0 0 1 6 .500V24a3 3 0 0 1 5.600 1.200V32c0 6-4 10-10.500 10h-3c-4 0-6.500-2-8.800-5.500L10 29.500c-1.500-2.700 1.700-5.200 4.200-3l5.800 5"/><path class="h" d="M26.400 22v6M32.400 24v5M21.500 9h3.400"/>'),
  dare: eg(DAGGER),
  show: eg('<path d="M7 6l3-1 25 25-3 3L7 8zM41 6l-3-1-25 25 3 3L41 8z"/><path d="M28 38l10-10M20 38L10 28"/><path d="M35 35l6 6M13 35l-6 6"/><path class="h" d="M10 9l21 21M38 9L17 30"/>'),
  roul: eg(`<circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="5"/>${[0, 45, 90, 135].map((a) => `<path class="h" d="M24 5v14M24 29v14" transform="rotate(${a} 24 24)"/>`).join('')}<circle class="b" cx="34" cy="13" r="2.600"/>`),
  skull: eg('<path d="M24 4C13 4 7 11.500 7 20.500c0 6 2.700 9.500 7 12V40h20v-7.500c4.300-2.500 7-6 7-12C41 11.500 35 4 24 4z"/><path class="b" d="M12.500 21c0-3 2-4.500 4.700-4.500s4.300 2 4.300 4.500-2.300 5-4.800 5-4.200-2-4.200-5zM35.500 21c0-3-2-4.500-4.700-4.500s-4.300 2-4.300 4.500 2.300 5 4.800 5 4.200-2 4.200-5zM24 26l-2.500 5.500h5z"/><path class="h" d="M19 40v-5M24 40v-5M29 40v-5M13 10c3-2.500 6-3 9-3"/>'),
  allswap: eg([0, 120, 240].map((a) => `<g transform="rotate(${a} 24 24)"><path d="M12 11.500A17 17 0 0 1 36.500 12.500"/><path d="M38 4.500l-1 8.500-8.500-1"/></g>`).join('') + '<circle class="h" cx="24" cy="24" r="8"/><circle class="b" cx="24" cy="24" r="2.500"/>'),
  bolt: eg('<path d="M28 3L10 27h11l-3 18 20-26H26z"/><path class="h" d="M25 11L15.500 24M22 38l9-14"/>'),
  team: eg('<circle cx="17" cy="24" r="12"/><circle cx="31" cy="24" r="12"/><circle class="h" cx="17" cy="24" r="8.500"/><circle class="h" cx="31" cy="24" r="8.500"/>'),
  pile: eg('<path d="M24 6l18 9-18 9-18-9z"/><path d="M6 21.500l18 9 18-9M6 28l18 9 18-9M6 34.500l18 9 18-9"/><path class="h" d="M24 10.500l9 4.500-9 4.500-9-4.500z"/>'),
  cuffs: eg('<circle cx="12.500" cy="29" r="9.500"/><circle cx="35.500" cy="29" r="9.500"/><circle class="h" cx="12.500" cy="29" r="6.500"/><circle class="h" cx="35.500" cy="29" r="6.500"/><path d="M14 19.500l3-6M34 19.500l-3-6"/><ellipse cx="20" cy="10.500" rx="4" ry="2.400" transform="rotate(-24 20 10.500)"/><ellipse cx="28" cy="10.500" rx="4" ry="2.400" transform="rotate(24 28 10.500)"/>'),
  rain1: eg(arrow(24)), rain2: eg(arrow(15, -2) + arrow(33, 4)),
  box: eg('<path d="M7 19h34v21H7zM7 19c0-8 4-12 9-12h16c5 0 9 4 9 12"/><path class="h" d="M13 7.500V40M35 7.500V40M7 25h34"/><circle cx="24" cy="25" r="4.500"/><path class="b" d="M24 23a1.800 1.800 0 0 1 1 3.300l.8 3h-3.600l.8-3A1.800 1.800 0 0 1 24 23z"/>'),
  quill: eg('<path d="M41 5C23 7 13 19 11 36c12-1 26-9 30-31z"/><path d="M11 36l-5 8M11 36C18 24 26 16 34 11"/><path class="h" d="M17 27l9 2M22 21l10 1M27 16l9 0M16 32l6 1"/>'),
  four: eg('<circle cx="24" cy="13" r="8.500"/><circle cx="24" cy="35" r="8.500"/><circle cx="13" cy="24" r="8.500"/><circle cx="35" cy="24" r="8.500"/><circle class="b" cx="24" cy="24" r="3"/>'),
  shield: eg('<path d="M24 4l17 5v14c0 11-8 17-17 21C15 40 7 34 7 23V9z"/><path class="h" d="M24 9l12.500 3.700V23c0 8-5.500 12.500-12.500 16-7-3.500-12.500-8-12.500-16V12.700z"/><path d="M24 13v20M16 21h16"/>'),
  nitro: eg('<path d="M14 42V21c0-5 3-7 5-8V8h10v5c2 1 5 3 5 8v21z"/><path d="M18 8V4h12v4"/><path class="h" d="M14 27h20M14 36h20"/><path class="b" d="M26 25l-6 8h4l-2 7 7-9h-4z"/>'),
  oil: eg('<path class="b" d="M24 5c6 9 10 13 10 19a10 10 0 0 1-20 0c0-6 4-10 10-19z" opacity=".35"/><path d="M24 5c6 9 10 13 10 19a10 10 0 0 1-20 0c0-6 4-10 10-19z"/><path d="M5 41c6-5 11-2 16-3s12-5 22 1M12 45c8-2 14 0 24-1"/><path class="h" d="M19 25a5 5 0 0 0 5 5"/>'),
  bomb: eg('<circle cx="21" cy="29" r="14"/><path d="M29 15l3-3 4 4-3 3M35 13c2-5 6-6 8-3"/><path class="h" d="M11 29a10 10 0 0 1 10-10M14 38a14 14 0 0 0 17 0"/><path class="b" d="M43 4l1 3.500 3.500 1-3.500 1-1 3.500-1-3.500-3.500-1 3.500-1z"/>'),
};
const SIGN = {
  skip: E.skip, rev: E.rev, skipall: E.skipall, flip: E.flip, discall: E.discall, trade: E.trade, hit1: E.hit1, hit2: E.hit2, point: E.point, dare: E.dare, show: E.show,
  frev: E.rev, fskip: E.skip, wswap: E.trade, wroul: E.roul, wdiscall: E.discall, wfinal: E.skull, wallhit: E.wallhit, whitfire: E.hitfire, watk: E.aim,
  wrev: E.rev, wskip: E.skip, wskip2: E.skip, wfswap: E.allswap, wallflip: E.bolt, wteam: E.team, wpile: E.pile, wlink: E.cuffs, down1: E.rain1, down2: E.rain2,
  item: E.box, wrule: E.quill, wdare: E.dare, ohana: E.four, way: E.shield,
};
const TEXT = {
  d1: '+1', d2: '+2', d4: '+4', d5: '+5', fd2: '+2', wild: '', wd4: '+4', wd2: '+2', wdc: '+?', wrd4: '+4', wd6: '+6', wd10: '+10', wrd8: '+8', wsudden: '24', wd2a: '+2', wd4a: '+4', wtd2: '+2',
  fwalld: '', fwtd2: '', fwd4: '+4', wdos: '2', wnum: '#', wplay2: '×2', wtd4: '+2', wlchal: '?!',
};
const ALL = () => (getLang() === 'zh' ? '全' : 'All');
const SUB = {
  skipall: ALL, wallhit: ALL, watk: '×2', wskip2: '×2', wtd2: E.aim, wtd4: '+2', wrd4: E.rev, wrd8: E.rev, fwalld: () => `${ALL()} +2`, fwtd2: '+2', wsudden: E.skull, ohana: '4', down1: '1', down2: '2',
};
const ITEM_IC = { mushroom: E.nitro, banana: E.oil, shell: E.aim, lightning: E.bolt, bomb: E.bomb };
export const itemIcon = (it) => ITEM_IC[it] || E.box;
export const signArt = (n) => E[n] || '';

const MARK = {
  r: 'M6 .3L10.200 6 6 11.700 1.800 6z', b: 'M6 .8a5.200 5.200 0 1 0 0 10.400A5.200 5.200 0 0 0 6 .800zm0 3a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z', g: 'M6 .8l5.400 10H.600z',
  y: 'M6 0l1.500 4.500L12 6 7.500 7.500 6 12 4.500 7.500 0 6l4.500-1.500z', p: 'M6 .300C8.300 3.800 10 5.700 10 7.800a4 4 0 0 1-8 0C2 5.700 3.700 3.800 6 .300z', t: 'M1.200 1.200h9.600v9.600H1.200zm3 3v3.600h3.600V4.200z',
  o: 'M.800 5.300L6 1l5.200 4.300v3L6 4 .800 8.300zM.800 10L6 5.700 11.200 10v1.500H.800z', v: 'M8.300.700A5.500 5.500 0 1 0 11.300 8.300 4.600 4.600 0 0 1 8.300.700z',
};
export const mark = (c, cls = '') => (MARK[c] ? `<svg class="mk ${cls}" viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="${MARK[c]}"/></svg>` : '');

const pre = (x) => x.replace(/^[+×#]/, (c) => `<i class="op">${c}</i>`);
const glyph = (f) => (f.num ? String(f.n) : SIGN[f.s] || TEXT[f.s] || '');

export function cardHtml(k, { id = null, cls = '', mini = false, owner = false, item = false } = {}) {
  if (!k) return `<div class="ocard slot ${mini ? 'mini' : ''} ${cls}"></div>`;
  const f = parse(k);
  const g = glyph(f);
  const pic = g.startsWith('<');
  const s0 = SUB[f.s] || '';
  const sub = typeof s0 === 'function' ? s0() : s0;
  const cc = f.wild ? HEX.w : HEX[f.c] || HEX.w;
  const fx = f.x && f.x !== 'p' && HEX[f.x] ? HEX[f.x] : null;
  const attrs = `${id != null ? `data-cid="${id}"` : ''} data-k="${esc(k)}"`;
  const flags = [];
  if (f.x === 's') flags.push(`<i class="oc-flag">${ic('rotate')}</i>`);
  if (f.x === 'h') flags.push(`<i class="oc-flag">${ic('pencil')}</i>`);
  if (f.x === 'p') flags.push(`<i class="oc-flag">${ic('swap')}</i>`);
  if (f.x === 'f') flags.push(`<i class="oc-flag">${ic('bolt')}</i>`);
  if (f.x === 'l' && owner) flags.push(`<i class="oc-flag liar">${ic('question')}</i>`);
  if (item && id != null) flags.push(`<i class="oc-flag item">${itemIcon(itemOf(id))}</i>`);
  const gt = pic ? g : pre(g);
  const long = pic ? 'pic' : g.length >= 3 ? 'lg3' : g.length === 2 ? 'lg2' : '';
  const kind = f.num || f.s === 'wnum' ? 'num' : f.wild ? 'wild' : 'act';
  const dark = ['p', 't', 'o', 'v'].includes(f.c) ? 'dark' : '';
  const mk = f.wild ? '' : mark(f.c);
  return `<div class="ocard k-${kind} ${f.wild ? 'w' : ''} c-${f.c} ${dark} ${fx ? 'flex' : ''} ${mini ? 'mini' : ''} ${cls}" ${attrs} style="--cc:${cc}${fx ? `;--fx:${fx}` : ''}">
    <span class="oc-c tl">${g ? `<b>${gt}</b>` : ''}${mk}</span>
    <div class="oc-face ${sub ? 'has-sub' : ''}">${f.wild && !g ? '<i class="oc-gem"></i>' : `<b class="${long}">${gt}</b>`}</div>${sub ? `<small class="oc-sub">${sub}</small>` : ''}
    <span class="oc-c br">${g ? `<b>${gt}</b>` : ''}${mk}</span>${fx ? `<i class="oc-fx">${mark(f.x)}${ic('bolt')}</i>` : ''}${flags.join('')}
  </div>`;
}

export function backHtml(cls = '', k = null) {
  if (k) {
    const f = parse(k);
    return `<div class="ocard back peek ${cls}" style="--cc:${f.wild ? HEX.w : HEX[f.c] || HEX.w}"><span class="ob-g">${pre(glyph(f))}</span></div>`;
  }
  return `<div class="ocard back ${cls}"><span class="ob-g">1</span></div>`;
}

const LIT = { r: '#ff6a5c', y: '#ffd23e', g: '#5fdc8c', b: '#6fb1ff', p: '#ff6fa8', t: '#4fd8d0', o: '#ff9d52', v: '#b08cff', w: '#ffe58a' };
export const colorHex = (c) => HEX[c] || '#cdb98c';
export const litHex = (c) => LIT[c] || LIT.w;
