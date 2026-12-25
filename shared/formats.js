import { addStrings, t } from './i18n.js';
import { ic } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

addStrings({
  zh: {
    fm_q: '{n} 个人，怎么坐？', fm_boards: '{n} 人一桌', fm_cup: '淘汰赛', fm_all: '全员同桌', fm_crews: '分成机组', fm_boards_d: '各桌同时玩，互不影响', fm_cup_d: '每桌赢家再碰头，打到剩最后一个', fm_all_d: '所有人在同一张桌上，一起行动', fm_crews_d: '全房分成四队，同队轮流',
    fm_boards_n: '{n} 桌', fm_cup_n: '{n} 轮', fm_all_n: '1 桌', fm_set: '超过 {n} 个人时', fm_setd: '开始时房主还可以再选',
    cu_round: '第 {n} 轮', cu_final: '决赛', cu_through: '你晋级了', cu_out: '你可以押一个人夺冠', cu_backed: '你押了 {name}', cu_watch: '下一轮马上开始', cu_go: '现在开始', cu_tree: '赛程', cu_table: '第 {n} 桌', cu_champ: '冠军是 {name}', cu_champs: '冠军是 {name}', cu_fans: '押中冠军：{names}', cu_note: '每赢一桌得 100 分，最后一桌再按进度加分。', cu_l: '第 {n} 轮开始',
  },
  en: {
    fm_q: '{n} players. How do you want to sit?', fm_boards: 'Tables of {n}', fm_cup: 'Tournament', fm_all: 'All Together', fm_crews: 'Crews', fm_boards_d: 'Every table plays its own game', fm_cup_d: 'Table winners meet until one is left', fm_all_d: 'Everyone at one table, all moving at once', fm_crews_d: 'Four teams share one board and take turns',
    fm_boards_n: '{n} tables', fm_cup_n: '{n} rounds', fm_all_n: '1 table', fm_set: 'More than {n} players', fm_setd: 'The host can still choose at the start',
    cu_round: 'Round {n}', cu_final: 'The Final', cu_through: 'You are through', cu_out: 'Tap a player to back them', cu_backed: 'You backed {name}', cu_watch: 'The next round is about to start', cu_go: 'Start now', cu_tree: 'Bracket', cu_table: 'Table {n}', cu_champ: '{name} is the champion', cu_champs: '{name} are the champions', cu_fans: 'Backed the champion: {names}', cu_note: '100 for every table won, plus progress at the last one.', cu_l: 'Round {n} begins',
  },
});

const dot = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const PIC = {
  boards: [[13, 13], [35, 13], [13, 35], [35, 35]].map(([x, y]) => `<rect x="${x - 4.5}" y="${y - 4.5}" width="9" height="9" rx="2" class="f"/>${dot(x, y - 8, 2)}${dot(x, y + 8, 2)}${dot(x - 8, y, 2)}${dot(x + 8, y, 2)}`).join(''),
  cup: '<path d="M6 8h9v8h9M6 24h9v-8M6 40h9v-8h9M24 16h8v8h9M24 32h8v-8" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="42" cy="24" r="4.4" class="f"/>',
  all: `<circle cx="24" cy="24" r="12" class="f"/>${Array.from({ length: 12 }, (_, i) => dot(24 + Math.cos(i * Math.PI / 6) * 18.5, 24 + Math.sin(i * Math.PI / 6) * 18.5)).join('')}`,
  crews: `<rect x="15" y="15" width="18" height="18" rx="3" class="f"/>${[[24, 8], [24, 40], [8, 24], [40, 24]].map(([x, y]) => (x === 24 ? dot(x - 6, y) + dot(x, y) + dot(x + 6, y) : dot(x, y - 6) + dot(x, y) + dot(x, y + 6))).join('')}`,
};
const rounds = (n, win, size) => { let r = 1; let k = Math.ceil(n / size); while (k > 1) { k = Math.ceil((k * win) / size); r++; } return r; };
export const pic = (f) => `<svg class="fm-p" viewBox="0 0 48 48" aria-hidden="true" fill="currentColor">${PIC[f]}</svg>`;
export function chooserHtml(K, list, cur, { win = 1, size = 4, text = {} } = {}) {
  const n = K.seated().length;
  const num = { boards: Math.ceil(n / size), cup: rounds(n, win, size), all: 1, crews: 1 };
  return `${K.sheetHead(t('fm_q', { n }))}<div class="fm">${list.map((f) => `<button data-format="${f}" class="${f === cur ? 'on' : ''}">${pic(f)}<span><b>${esc(t('fm_' + f, { n: size }))}</b><small>${esc(t(text[f] || `fm_${f}_d`))}</small></span><em>${esc(t(f === 'crews' ? 'fm_all_n' : `fm_${f}_n`, { n: num[f] }))}</em></button>`).join('')}</div>`;
}
export const formatRow = (list, cur, host, n = 4) => `<div class="opt"><div class="opt-h">${esc(t('fm_set', { n }))}<small>${esc(t('fm_setd'))}</small></div><div class="opt-r ${host ? '' : 'ro'}">${list.map((f) => `<button data-set="seating" data-v='"${f}"' class="${f === cur ? 'on' : ''}" aria-pressed="${f === cur}">${esc(t('fm_' + f, { n }))}</button>`).join('')}</div></div>`;
const seat = (K, id, c, can) => { const p = K.P(id); return p ? `<button class="cu-s vt ${id === K.me() ? 'me' : ''} ${c.bets[K.me()] === id ? 'bet' : ''}" data-pid="${esc(id)}" ${can ? `data-back="${esc(id)}"` : 'disabled'}>${K.av(p)}<b>${esc(K.rawName(p))}</b></button>` : ''; };
export function betweenHtml(K, pub) {
  const c = pub.cup;
  const through = c.next.flat().includes(K.me());
  const bet = c.bets[K.me()];
  const last = c.next.length === 1;
  return `<div class="cu"><div class="cu-h"><h2>${esc(last ? t('cu_final') : t('cu_round', { n: c.round }))}</h2><p>${esc(through ? t('cu_through') : bet ? t('cu_backed', { name: K.nm(bet) }) : t('cu_out'))}</p></div>
    <div class="cu-t n${c.next.length}">${c.next.map((g, i) => `<div class="cu-c" style="--i:${i}">${last ? '' : `<h3>${esc(t('cu_table', { n: i + 1 }))}</h3>`}<div class="cu-g">${g.map((id) => seat(K, id, c, !through)).join('')}</div></div>`).join('')}</div>
    <div class="cu-f"><i class="cu-b"><i></i></i>${K.isHost() ? `<button class="lc-btn primary" data-action="cupgo">${esc(t('cu_go'))}</button>` : `<p>${esc(t('cu_watch'))}</p>`}</div></div>`;
}
export function treeHtml(K, pub) {
  const c = pub.cup;
  const now = c.next || (pub.phase === 'play' ? (pub.tables || []).map((x) => x.seats || x.crews?.flat()) : null);
  const cols = [...c.hist, ...(now ? [now.map((ids) => ({ ids, win: [] }))] : [])];
  return `${K.sheetHead(t('cu_tree'))}<div class="tree">${cols.map((col, r) => `<div class="tr-c"><h3>${esc(col.length === 1 ? t('cu_final') : t('cu_round', { n: r + 1 }))}</h3>${col.map((x) => `<div class="tr-t">${x.ids.map((id) => `<span class="${x.win.includes(id) ? 'w' : x.win.length ? 'l' : ''} ${id === K.me() ? 'me' : ''}">${K.P(id) ? K.av(K.P(id), 'xs') : ''}<b>${esc(K.P(id) ? K.rawName(K.P(id)) : '–')}</b>${x.win.includes(id) ? ic('crown') : ''}</span>`).join('')}</div>`).join('')}</div>`).join('')}</div>`;
}
export const champText = (K, c) => t(c.champ.length > 1 ? 'cu_champs' : 'cu_champ', { name: c.champ.map((id) => K.nm(id)).join(' + ') });
export const fansHtml = (K, fans) => (fans?.length ? `<p class="dn">${esc(t('cu_fans', { names: fans.map((id) => K.nm(id)).join(', ') }))}</p>` : '');
