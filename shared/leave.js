import { t, addStrings, onLang } from './i18n.js';
import { sheet, ui } from './paper.js';
import { ic } from './icons.js';
import { canPass, passOn, rename } from './net.js';
import { getNick, setNick } from './nick.js';

addStrings({
  zh: {
    lv_leave: '离开房间', lv_help: '怎么玩', lv_end: '结束本局', lv_q: '要离开房间吗？', lv_host: '你是房主。你一走，房间就关了，大家都会退出。', lv_guest: '其他人会继续玩。你的座位会留着，随时可以回来。', lv_solo: '房间会关闭。',
    lv_stay: '留下继续', lv_close: '关闭房间', lv_pass: '离开，其他人继续玩', lv_hostGo: '你走之后，牌局会交给另一位玩家主持。你可以用同一个房号回来。', lv_name: '改名字', lv_nameQ: '你想叫什么？', lv_nameOk: '改好了', lv_cancel: '取消', lv_endQ: '结束这一局？', lv_endBody: '本局不再继续，大家一起回到房间。房间不会关闭。', lv_endGo: '结束本局', lv_keep: '继续玩',
  },
  en: {
    lv_leave: 'Leave room', lv_help: 'How to play', lv_end: 'End this game', lv_q: 'Leave the room?', lv_host: 'You are the host. If you leave, the room closes for everyone.', lv_guest: 'The others keep playing. Your seat stays yours, so you can come back any time.', lv_solo: 'The room will close.',
    lv_stay: 'Stay', lv_close: 'Close room for everyone', lv_pass: 'Leave, the others play on', lv_hostGo: 'Another player takes over as host and the game goes on. You can come back with the same room code.', lv_name: 'Change name', lv_nameQ: 'What should we call you?', lv_nameOk: 'Save', lv_cancel: 'Cancel', lv_endQ: 'End this game?', lv_endBody: 'The game stops here and everyone goes back to the room. The room stays open.', lv_endGo: 'End game', lv_keep: 'Keep playing',
  },
});

let ctx = () => null;
export const setExit = (fn) => { ctx = fn; tools(); };

function tools() {
  for (const box of document.querySelectorAll('.sh-tools, .tb-right')) {
    if (box.closest('#home') || box.querySelector('.lc-door')) continue;
    const menu = box.querySelector('[data-action="menu"], [data-act="menu"]');
    if (!menu) continue;
    const attr = menu.dataset.act ? 'act' : 'action';
    if (box.closest('#lobby')) {
      let help = box.querySelector(`[data-${attr}="rules"]`);
      if (!help) {
        help = document.createElement('button');
        help.type = 'button';
        help.className = menu.className;
        help.dataset[attr] = 'rules';
        menu.before(help);
      }
      help.innerHTML = ic('question');
      help.classList.add('lc-help');
    }
    const door = document.createElement('button');
    door.type = 'button';
    door.className = `${menu.className} lc-door`;
    door.dataset.lcexit = 'leave';
    door.innerHTML = ic('door');
    menu.after(door);
  }
  label();
}
function label() {
  for (const [sel, k] of [['.lc-door', 'lv_leave'], ['.lc-help', 'lv_help']]) for (const b of document.querySelectorAll(sel)) { b.title = t(k); b.setAttribute('aria-label', t(k)); }
}
onLang(label);

export const exitRows = () => {
  const c = ctx();
  if (!c) return '';
  return `<div class="lc-exit">${c.rename ? `<button type="button" class="lc-btn ex-name" data-lcexit="name">${ic('pencil')}<span>${t('lv_name')}</span></button>` : ''}${c.end ? `<button type="button" class="lc-btn" data-lcexit="end">${ic('flag')}<span>${t('lv_end')}</span></button>` : ''}<button type="button" class="lc-btn" data-lcexit="leave">${ic('door')}<span>${t('lv_leave')}</span></button></div>`;
};

function confirm(icon, title, body, stay, go, run, more) {
  if (document.querySelector('.lc-leave')) return;
  const s = sheet(`<div class="lc-leave"><span class="lv-ic">${ic(icon)}</span><h2>${title}</h2><p>${body}</p><button type="button" class="lc-btn primary big wide" data-stay>${stay}</button><button type="button" class="lc-btn lv-go wide" data-go>${ic(icon)}${go}</button>${more ? `<button type="button" class="lc-btn ghost wide" data-more>${ic('x')}${more[0]}</button>` : ''}</div>`);
  s.el.parentElement?.classList.add('lc-leave-back');
  s.el.querySelector('[data-stay]').addEventListener('click', () => { s.close(); document.querySelector('.lc-exit')?.closest('.lc-sheet, .modal')?.querySelector('[data-close], [data-m="close"]')?.click(); });
  s.el.querySelector('[data-go]').addEventListener('click', () => { s.close(); run(); });
  s.el.querySelector('[data-more]')?.addEventListener('click', () => { s.close(); more[1](); });
}

export function askName() {
  const c = ctx();
  if (!c?.rename) return;
  const s = sheet(`<form class="lc-leave"><span class="lv-ic">${ic('pencil')}</span><h2>${t('lv_nameQ')}</h2><input class="lc-input" maxlength="14" autocomplete="nickname"><button type="submit" class="lc-btn primary big wide">${t('lv_nameOk')}</button><button type="button" class="lc-btn wide" data-stay>${t('lv_cancel')}</button></form>`);
  s.el.parentElement?.classList.add('lc-leave-back');
  const box = s.el.querySelector('input');
  box.value = getNick();
  setTimeout(() => { box.focus(); box.select(); }, 60);
  s.el.querySelector('[data-stay]').addEventListener('click', () => s.close());
  s.el.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = box.value.trim().slice(0, 14);
    if (!n) { box.focus(); return; }
    if (c.host) setNick(n); else rename(n);
    c.rename(n);
    s.close();
  });
}

export function askLeave() {
  const c = ctx();
  if (!c) return;
  if (c.host && c.others && canPass()) {
    confirm('door', t('lv_q'), t('lv_hostGo'), t('lv_stay'), t('lv_pass'), () => { passOn(); c.leave(); }, [t('lv_close'), c.leave]);
    return;
  }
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
  ({ end: askEnd, name: askName }[b.dataset.lcexit] || askLeave)();
});
