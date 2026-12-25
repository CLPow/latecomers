import { getLang } from './i18n.js';

export const VER = new URL(import.meta.url).searchParams.get('v') || '';
const age = (v) => parseInt(v, 36) || 0;

export function checkPeer(v) {
  if (typeof v !== 'string' || !/^[a-z0-9]{6,12}$/.test(v) || !VER || age(v) <= age(VER) || age(v) > Date.now() + 864e5) return;
  const key = 'lc-upd-' + v;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* storage unavailable */ }
  const zh = getLang() === 'zh';
  const el = document.createElement('div');
  el.className = 'lc-update';
  el.setAttribute('role', 'status');
  el.innerHTML = `<button type="button" class="u-go">${zh ? '有新版本，点这里更新' : 'New version. Tap to update'}</button><button type="button" class="u-no" aria-label="${zh ? '关闭' : 'Close'}">×</button>`;
  el.querySelector('.u-go').onclick = () => location.reload();
  el.querySelector('.u-no').onclick = () => el.remove();
  document.body.append(el);
}
