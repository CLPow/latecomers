import { t, addStrings } from './i18n.js';
import { sheet, ui } from './paper.js';
import { ic } from './icons.js';

addStrings({
  zh: {
    lv_leave: '离开房间', lv_end: '结束本局，回房间', lv_q: '要离开房间吗？', lv_host: '你是房主。你一走，房间就关了，大家都会退出。', lv_guest: '其他人会继续玩。之后可以用同一个房号回来。', lv_solo: '房间会关闭。',
    lv_stay: '留下继续', lv_close: '关闭房间并离开', lv_endQ: '结束这一局？', lv_endBody: '本局不再继续，大家一起回到房间。房间不会关闭。', lv_endGo: '结束本局', lv_keep: '继续玩',
  },
  en: {
    lv_leave: 'Leave room', lv_end: 'End this game', lv_q: 'Leave the room?', lv_host: 'You are the host. If you leave, the room closes for everyone.', lv_guest: 'The others keep playing. You can come back with the same room code.', lv_solo: 'The room will close.',
    lv_stay: 'Stay', lv_close: 'Close room and leave', lv_endQ: 'End this game?', lv_endBody: 'The game stops here and everyone goes back to the room. The room stays open.', lv_endGo: 'End game', lv_keep: 'Keep playing',
  },
});

let ctx = () => null;
export const setExit = (fn) => { ctx = fn; };

export const exitRows = () => {
  const c = ctx();
  if (!c) return '';
  return `<div class="lc-exit">${c.end ? `<button type="button" class="lc-btn" data-lcexit="end">${ic('flag')}${t('lv_end')}</button>` : ''}<button type="button" class="lc-btn" data-lcexit="leave">${ic('door')}${t('lv_leave')}</button></div>`;
};

function confirm(icon, title, body, stay, go, run) {
  if (document.querySelector('.lc-leave')) return;
  const s = sheet(`<div class="lc-leave"><span class="lv-ic">${ic(icon)}</span><h2>${title}</h2><p>${body}</p><button type="button" class="lc-btn primary big wide" data-stay>${stay}</button><button type="button" class="lc-btn lv-go wide" data-go>${ic(icon)}${go}</button></div>`);
  s.el.parentElement?.classList.add('lc-leave-back');
  s.el.querySelector('[data-stay]').addEventListener('click', () => { s.close(); document.querySelector('.lc-exit')?.closest('.lc-sheet, .modal')?.querySelector('[data-close], [data-m="close"]')?.click(); });
  s.el.querySelector('[data-go]').addEventListener('click', () => { s.close(); run(); });
}

export function askLeave() {
  const c = ctx();
  if (!c) return;
  confirm('door', t('lv_q'), t(c.host ? (c.others ? 'lv_host' : 'lv_solo') : 'lv_guest'), t('lv_stay'), t(c.host && c.others ? 'lv_close' : 'lv_leave'), c.leave);
}

export function askEnd() {
  const c = ctx();
  if (c?.end) confirm('flag', t('lv_endQ'), c.endBody || t('lv_endBody'), t('lv_keep'), t('lv_endGo'), c.end);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-lcexit]');
  if (!b) return;
  ui('tap');
  if (b.dataset.lcexit === 'end') askEnd(); else askLeave();
});
