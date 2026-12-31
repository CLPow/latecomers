import { esc } from './kit.js';
import { t } from './i18n.js';

export const seg = (key, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${key}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
export const opt = (title, note, key, vals, cur, label, host) => `<div class="opt"><div class="opt-h">${esc(title)}${note ? `<small>${esc(note)}</small>` : ''}</div>${seg(key, vals, cur, label, host)}</div>`;
export const secs = (v) => (v ? t('sec', { n: v }) : t('off'));
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }
export function shrink(box, text, min = 12) {
  if (!box || !text) return;
  text.style.fontSize = '';
  let size = parseFloat(getComputedStyle(text).fontSize);
  while (size > min && (box.scrollHeight > box.clientHeight + 1 || text.scrollWidth > text.clientWidth + 2)) { size -= 1; text.style.fontSize = `${size}px`; }
}
export function clockwork() {
  let list = [];
  return { later: (ms, fn) => list.push(setTimeout(fn, ms)), clear: () => { list.forEach(clearTimeout); list = []; } };
}
export const rulesList = (n, extra = []) => `<ul>${Array.from({ length: n }, (_, i) => `<li><b>${esc(t(`h${i + 1}`))}.</b> ${esc(t(`h${i + 1}b`))}</li>`).join('')}${extra.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
export const awards = (K, list, n) => {
  const rows = Object.entries(list).filter(([, id]) => id && K.P(id)).map(([k, id]) => `<div class="aw">${K.av(K.P(id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(id))} · ${esc(t(`aw_${k}_d`, { n: n(k, id) }))}</small></div></div>`).join('');
  return rows ? `<div class="aws">${rows}</div>` : '';
};
export const resultsHtml = (K, rk, title, side) => `<div class="res-side">${K.podium(rk)}<div class="sh-hero"><h2>${esc(title)}</h2></div>${K.againBtns()}</div><div class="scroll">${side}<div class="lc-card">${K.boardHtml(rk)}</div></div>`;
export const seatOf = (id, root = '') => document.querySelector(`${root} [data-pid="${CSS.escape(id)}"]`);
