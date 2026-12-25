import { addStrings, t } from './i18n.js';
import { $, esc } from './kit.js';

addStrings({
  zh: { fl_all: '全部', fl_count: '{n} 人同桌', fl_top: '{name} 最大，领下一手', fl_none: '没人接，{name} 继续领', fl_skip: '不接', fl_show: '亮牌', fl_led: '等大家接招', fl_set: '准备好了', fl_l: '{n} 人接招，{name} 最大：{k}', fl_l0: '没人接，{name} 继续领' },
  en: { fl_all: 'All', fl_count: '{n} at one table', fl_top: '{name} is highest and leads next', fl_none: 'No answers. {name} leads again.', fl_skip: 'Skip', fl_show: 'Cards up', fl_led: 'You led. Waiting…', fl_set: 'Locked in', fl_l: '{n} answered. {name} is highest: {k}', fl_l0: 'No answers. {name} leads again.' },
});
export const capOf = (land, phone, desk) => ($('.ff-phone.ff-land') ? land : $('.ff-phone') ? phone : desk);
const num = (n) => (n == null ? '10+' : n || '✓');
const chip = (K, T, id, cls, lead) => `<div class="ck vt ${id === lead ? 'turn' : ''} ${T.in?.includes(id) ? 'in' : ''} ${T.counts[id] != null && T.counts[id] <= 2 ? 'hot' : ''} ${T.counts[id] === 0 && T.stage !== 'end' ? 'gone' : ''} ${cls(id)}" data-pid="${esc(id)}">${K.av(K.P(id), 'xs')}<b>${num(T.counts[id])}</b><small>${esc(K.rawName(K.P(id)))}</small></div>`;
const few = (T) => (a, b) => (T.counts[a] || (T.counts[a] === 0 ? 98 : 50)) - (T.counts[b] || (T.counts[b] === 0 ? 98 : 50)) || T.seats.indexOf(a) - T.seats.indexOf(b);
export function crowdHtml(K, T, cls = () => '') {
  const cap = capOf(4, 6, 12);
  const lead = T.stage === 'end' ? null : T.last?.pid || T.turn;
  const list = T.seats.filter((id) => id !== K.me()).sort((a, b) => (b === lead) - (a === lead) || few(T)(a, b));
  const more = list.length > cap ? list.length - cap + 1 : 0;
  return `${(more ? list.slice(0, cap - 1) : list).map((id) => chip(K, T, id, cls, lead)).join('')}${more ? `<button class="ck more" data-action="everyone"><b>+${more}</b><small>${esc(t('fl_all'))}</small></button>` : ''}`;
}
export function everyone(K, T, groups = [['', T.seats]], cls = () => '') {
  K.modal(`${K.sheetHead(t('fl_count', { n: T.seats.length }))}${groups.map(([h, ids]) => `${h ? `<h3>${esc(h)}</h3>` : ''}<div class="evr">${ids.slice().sort(few(T)).map((id) => chip(K, T, id, cls)).join('')}</div>`).join('')}`, { tag: 'everyone', wide: true });
}
export function revealHtml(K, T, { big, card, cls = () => '' }) {
  const L = T.shows;
  if (!L.length) return `<div class="flo solo"><div class="fw">${big(T.last)}</div></div>`;
  const cap = capOf(4, 7, 13);
  const rest = L.slice(1, L.length > cap ? cap - 1 : cap);
  const mine = L.findIndex((x) => x.pid === K.me());
  if (mine > rest.length) rest[rest.length - 1] = L[mine];
  const row = (x, i) => `<div class="fr ${x.pid === K.me() ? 'me' : ''} ${cls(x.pid)} n${x.cards.length}" style="--i:${i}">${K.av(K.P(x.pid), 'xs')}<span class="lc">${x.cards.map(card).join('')}</span></div>`;
  return `<div class="flo"><div class="fw" data-pid="${esc(L[0].pid)}">${big(L[0])}</div>${rest.length ? `<div class="fg">${rest.map(row).join('')}${L.length - 1 > rest.length ? `<div class="fr mo">+${L.length - 1 - rest.length}</div>` : ''}</div>` : ''}</div>`;
}
