import { addStrings, t } from './i18n.js';
import { ic } from './icons.js';

addStrings({
  zh: { hurry: '催一下', hurry_t: '给 {name} 20 秒决定', hurry_sent: '已催促 {name}：20 秒内决定', hurry_you: '房主催你了：20 秒内决定' },
  en: { hurry: 'Hurry', hurry_t: 'Give {name} 20 seconds to decide', hurry_sent: '{name} has 20 seconds to decide', hurry_you: 'The host hurried you: 20 seconds to decide' },
});

export const HURRY_IDLE_MS = 30000;
export const HURRY_MS = 20000;

const CSS = `
.lc-hurry { display: inline-flex; align-items: center; gap: 4px; min-height: 32px; padding: 3px 10px; border: 0; border-radius: 6px; background: var(--orange, #c46f2c); color: var(--on-brass, #1a1008); font: 700 calc(13px * var(--tx)) var(--display, system-ui, sans-serif); box-shadow: var(--shadow-s); cursor: pointer; white-space: nowrap; animation: lcHurryIn .25s ease-out both; }
.lc-hurry[hidden] { display: none; }
.lc-hurry:active { translate: 0 2px; box-shadow: none; }
@keyframes lcHurryIn { from { transform: scale(.6); opacity: 0; } }
@media (max-width: 440px) { .lc-hurry { min-height: 30px; padding: 2px 8px; font-size: calc(12px * var(--tx)); } }
`;
let styled = false;

export function hurryDeadline(now) {
  return now + HURRY_MS;
}

export function initHurry({ mount, before = null, onHurry }) {
  if (!styled && typeof document !== 'undefined') {
    styled = true;
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'lc-hurry';
  btn.hidden = true;
  btn.innerHTML = ic('clock') + t('hurry');
  if (before && before.parentNode === mount) mount.insertBefore(btn, before);
  else mount.appendChild(btn);
  let key = null;
  let since = 0;
  let name = '';
  let used = null;
  let timer = 0;
  let shown = '';
  const refresh = () => {
    clearTimeout(timer);
    if (key == null || used === key) { btn.hidden = true; return; }
    const wait = since + HURRY_IDLE_MS - Date.now();
    if (wait > 0) { btn.hidden = true; timer = setTimeout(refresh, wait + 30); return; }
    btn.hidden = false;
    btn.title = name ? t('hurry_t', { name }) : t('hurry');
    if (shown !== t('hurry')) { shown = t('hurry'); btn.innerHTML = ic('clock') + shown; }
  };
  btn.addEventListener('click', () => {
    if (key == null) return;
    used = key;
    btn.hidden = true;
    onHurry?.();
  });
  return {
    update(nextKey, who = '') {
      if (nextKey !== key) { key = nextKey; since = Date.now(); }
      name = who;
      refresh();
    },
    el: btn,
  };
}
