import { addStrings, t, onLang } from './i18n.js';
import { ic } from './icons.js';
import { voiceCtx } from './voice.js';

addStrings({
  zh: { ch_title: '聊天', ch_ph: '说点什么…', ch_send: '发送', ch_empty: '还没人说话，打个招呼吧', ch_slow: '慢一点～', ch_open: '打开聊天', ch_close: '关闭', ch_you: '你' },
  en: { ch_title: 'Chat', ch_ph: 'Say something…', ch_send: 'Send', ch_empty: 'No messages yet. Say hi!', ch_slow: 'Slow down a little', ch_open: 'Open chat', ch_close: 'Close', ch_you: 'You' },
});

export const EMOJI = ['👋', '😂', '🔥', '👏', '😱', '😈', '❤️', '🎉'];
const MAX_LEN = 120;
const GAP_MS = 1200;
const KEEP = 80;
const BAD = [
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigger', 'nigga', 'faggot', 'retard', 'whore', 'slut', 'asshole', 'bastard', 'motherfucker',
  '傻逼', '煞笔', '沙比', '傻b', 'sb', '操你', '草你', '肏', '他妈的', '你妈', '妈的', '贱人', '婊子', '去死', '滚蛋', '屌', '鸡巴', '王八蛋', '脑残', '尼玛', '卧槽', '蠢货', '白痴', '杂种', '狗日',
  'cibai', 'cb', 'knn', 'kanina', 'lanjiao', 'pukimak', 'babi',
];
const badRe = new RegExp(BAD.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).map((w) => (/^[a-z]+$/.test(w) ? `\\b${w}\\b` : w)).join('|'), 'gi');

export function maskText(s) {
  return s.replace(badRe, (m) => '✱'.repeat([...m].length));
}

export function validChat(m) {
  if (!m || m.t !== 'ch' || typeof m.from !== 'string' || m.from.length > 64) return false;
  if (typeof m.e === 'string') return EMOJI.includes(m.e);
  return typeof m.x === 'string' && m.x.trim().length > 0 && m.x.length <= MAX_LEN * 2;
}

export function cleanChat(m) {
  const out = { t: 'ch', from: m.from, at: Date.now() };
  if (typeof m.e === 'string') out.e = m.e;
  else out.x = maskText(m.x.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN));
  return out;
}

const CSS = `
.lc-chat { display: flex; flex-direction: column; min-height: 0; gap: 8px; }
.lc-chat-feed { flex: 1 1 auto; min-height: 60px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding: 2px 2px 4px; overscroll-behavior: contain; }
.lc-chat-empty { margin: auto; color: var(--ink-mute, #9a8769); font-size: calc(13px * var(--tx)); text-align: center; padding: 12px; }
.lc-chat-msg { display: flex; gap: 6px; align-items: baseline; font-size: calc(14px * var(--tx)); line-height: 1.35; animation: lcChatIn .22s ease-out both; overflow-wrap: anywhere; }
.lc-chat-msg b { flex-shrink: 0; font: 700 calc(13px * var(--tx)) var(--display, system-ui, sans-serif); color: var(--cc, var(--accent, #e2c684)); max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lc-chat-msg.me b { color: var(--ink-soft, #c6b596); }
.lc-chat-msg.emo span { font-size: calc(22px * var(--tx-l)); line-height: 1; }
.lc-chat-form { display: flex; gap: 6px; }
.lc-chat-form input { flex: 1; min-width: 0; height: 44px; border: 1px solid var(--rim); border-radius: 6px; padding: 0 12px; background: var(--paper-3, #2d2018); color: var(--ink, #f3e8d3); outline: 0; font: 600 calc(15px * var(--tx)) var(--body, system-ui, sans-serif); }
.lc-chat-form input:focus { border-color: var(--accent, #e2c684); }
.lc-chat-form button { height: 44px; padding: 0 16px; border: 0; border-radius: 6px; box-shadow: var(--gloss), var(--shadow-s); background: var(--accent, #e2c684); color: var(--on-accent, #fff); font: 700 calc(14px * var(--tx)) var(--display, system-ui, sans-serif); cursor: pointer; }
.lc-chat-emo { display: grid; grid-template-columns: repeat(auto-fill, minmax(38px, 1fr)); gap: 4px; }
.lc-chat-emo button { width: auto; min-width: 0; height: 40px; border: 0; border-radius: 6px; background: var(--paper-3, #2d2018); font-size: calc(18px * var(--tx)); line-height: 1; padding: 0; cursor: pointer; transition: transform .12s; }
.lc-chat-emo button:active { transform: scale(.88); }
@keyframes lcChatIn { from { opacity: 0; transform: translateY(6px); } }
.lc-float-emo { position: fixed; z-index: 70; pointer-events: none; font-size: calc(34px * var(--tx-l)); line-height: 1; animation: lcFloatEmo 1.9s cubic-bezier(.2,.7,.3,1) forwards; filter: drop-shadow(0 3px 2px rgba(0,0,0,.25)); }
@keyframes lcFloatEmo { 0% { transform: translate(-50%, 0) scale(.4); opacity: 0; } 15% { transform: translate(-50%, -18px) scale(1.15); opacity: 1; } 100% { transform: translate(-50%, -110px) scale(1); opacity: 0; } }
.lc-bubble { position: fixed; z-index: 70; pointer-events: none; max-width: 200px; padding: 5px 10px; border: var(--line); border-radius: 6px; background: var(--paper); color: #f3e8d3; font: 700 calc(13px * var(--tx))/1.3 var(--body, system-ui, sans-serif); box-shadow: var(--shadow-s); transform: translate(-50%, -100%); animation: lcBubble 3.4s ease forwards; overflow-wrap: anywhere; }
@keyframes lcBubble { 0% { opacity: 0; margin-top: 8px; } 8%, 85% { opacity: 1; margin-top: 0; } 100% { opacity: 0; } }
[data-ppchat] { position: relative; }
[data-ppchat] .lc-unread { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: var(--red, #c8362f); color: #fff; font: 700 calc(11px * var(--tx))/18px var(--display, system-ui, sans-serif); text-align: center; border: 2px solid var(--paper, #17100b); }
.lc-chat-sheet-back { position: fixed; inset: 0; z-index: 85; background: rgba(5, 3, 2, .8); display: flex; align-items: flex-end; justify-content: center; animation: lcPeekFade .15s ease-out both; }
.lc-chat-sheet { width: min(520px, 100%); height: min(calc(var(--vh, 100vh) * .7), 560px, 100%); display: flex; flex-direction: column; gap: 8px; padding: 12px 14px calc(12px + env(safe-area-inset-bottom)); background: var(--paper-2, #1e150f); color: var(--ink, #f3e8d3); border: var(--line); border-bottom: 0; border-radius: 8px 8px 0 0; box-shadow: var(--shadow-s); animation: lcSheetUp .22s cubic-bezier(.2,.9,.3,1) both; }
.lc-chat-sheet header { display: flex; justify-content: space-between; align-items: center; font: 700 calc(18px * var(--tx)) var(--display, system-ui, sans-serif); }
.lc-chat-sheet header button { width: 42px; height: 42px; border: 0; border-radius: 6px; background: var(--paper-3, #2d2018); color: inherit; font-size: calc(16px * var(--tx)); }
.lc-chat-sheet .lc-chat { flex: 1; }
@media (orientation: landscape) and (max-height: 540px) { .lc-chat-sheet-back { justify-content: flex-end; align-items: stretch; } .lc-chat-sheet { width: min(380px, 50vw); height: 100%; border-radius: 6px 0 0 20px; border: var(--line); border-right: 0; padding-right: max(14px, env(safe-area-inset-right)); } }
@keyframes lcSheetUp { from { transform: translateY(40%); opacity: 0; } }
@keyframes lcPeekFade { from { opacity: 0; } }
`;

let styled = false;
let sendFn = null;
let lastSent = 0;
const log = [];
const mounts = new Set();
let unread = 0;
let sheet = null;
let popsOn = true;
export function chatPops(on) { popsOn = !!on; }
const listeners = [];

function style() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
}

const ctx = () => voiceCtx();
const meId = () => { try { return ctx()?.me?.() ?? null; } catch { return null; } };
const players = () => { try { return ctx()?.players?.() || []; } catch { return []; } };
const nameOf = (pid) => players().find((p) => p.id === pid || p.key === pid)?.name || '…';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 62% 40%)`; };

export function bindChat(fn) {
  sendFn = fn;
  log.length = 0;
  clearUnread();
  mounts.forEach((f) => f.render());
}
export function unbindChat() { sendFn = null; }
export const onChat = (f) => listeners.push(f);

export function sendChat(text) {
  const me = meId();
  if (!sendFn || me == null) return false;
  const x = String(text || '').trim();
  if (!x) return false;
  if (Date.now() - lastSent < GAP_MS) { ctx()?.toast?.(t('ch_slow')); return false; }
  lastSent = Date.now();
  sendFn({ t: 'ch', from: String(me), x: x.slice(0, MAX_LEN) });
  return true;
}

export function sendEmoji(e) {
  const me = meId();
  if (!sendFn || me == null || !EMOJI.includes(e)) return false;
  if (Date.now() - lastSent < 500) return false;
  lastSent = Date.now();
  sendFn({ t: 'ch', from: String(me), e });
  return true;
}

export function handleChat(m) {
  if (!m || m.t !== 'ch' || typeof m.from !== 'string') return;
  log.push(m);
  if (log.length > KEEP) log.shift();
  const mine = m.from === String(meId());
  if (!mine && !isOpen()) { unread++; badge(); }
  mounts.forEach((f) => f.add(m));
  pop(m);
  listeners.forEach((f) => { try { f(m); } catch { /* listener failed */ } });
}

function anchorFor(pid) {
  const sel = `[data-pid="${window.CSS?.escape ? window.CSS.escape(pid) : pid}"]`;
  return [...document.querySelectorAll(sel)].find((el) => el.offsetParent !== null && el.getBoundingClientRect().width > 0);
}

function pop(m) {
  if (!popsOn) return;
  const el = anchorFor(m.from);
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const d = document.createElement('div');
  if (m.e) {
    d.className = 'lc-float-emo';
    d.textContent = m.e;
    d.style.left = `${r.left + r.width / 2 + (Math.random() * 16 - 8)}px`;
    d.style.top = `${r.top + Math.min(r.height * 0.3, 20)}px`;
    setTimeout(() => d.remove(), 2000);
  } else {
    if (isOpen()) return;
    d.className = 'lc-bubble';
    d.textContent = m.x;
    d.style.left = `${Math.min(innerWidth - 104, Math.max(104, r.left + r.width / 2))}px`;
    d.style.top = `${Math.max(46, r.top - 4)}px`;
    setTimeout(() => d.remove(), 3500);
  }
  document.body.appendChild(d);
}

const isOpen = () => !!sheet || [...mounts].some((f) => f.visible());

function badge() {
  document.querySelectorAll('[data-ppchat]').forEach((b) => {
    b.setAttribute('aria-label', t('ch_title'));
    let u = b.querySelector('.lc-unread');
    if (!unread) { u?.remove(); return; }
    if (!u) { u = document.createElement('span'); u.className = 'lc-unread'; b.appendChild(u); }
    u.textContent = unread > 9 ? '9+' : String(unread);
  });
}

export function clearUnread() { unread = 0; badge(); }

function line(m) {
  const mine = m.from === String(meId());
  const who = mine ? t('ch_you') : nameOf(m.from);
  return `<div class="lc-chat-msg ${mine ? 'me' : ''} ${m.e ? 'emo' : ''}" style="--cc:${hue(m.from)}"><b>${esc(who)}</b><span>${esc(m.e || m.x)}</span></div>`;
}

export function mountChat(el, { emoji = true } = {}) {
  style();
  el.classList.add('lc-chat');
  el.innerHTML = `<div class="lc-chat-feed" role="log" aria-live="polite"></div>
    ${emoji ? `<div class="lc-chat-emo">${EMOJI.map((e) => `<button type="button" data-emo="${e}" aria-label="${e}">${e.replace("\uFE0F", "")}\uFE0E</button>`).join('')}</div>` : ''}
    <form class="lc-chat-form" autocomplete="off"><input maxlength="${MAX_LEN}" enterkeyhint="send" placeholder="${esc(t('ch_ph'))}" aria-label="${esc(t('ch_ph'))}"><button type="submit">${esc(t('ch_send'))}</button></form>`;
  const feed = el.querySelector('.lc-chat-feed');
  const input = el.querySelector('input');
  const render = () => {
    feed.innerHTML = log.length ? log.map(line).join('') : `<div class="lc-chat-empty">${esc(t('ch_empty'))}</div>`;
    feed.scrollTop = feed.scrollHeight;
  };
  const f = {
    add(m) {
      const near = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 60;
      feed.querySelector('.lc-chat-empty')?.remove();
      feed.insertAdjacentHTML('beforeend', line(m));
      while (feed.children.length > KEEP) feed.firstChild.remove();
      if (near || m.from === String(meId())) feed.scrollTop = feed.scrollHeight;
    },
    relabel() {
      input.placeholder = t('ch_ph');
      input.setAttribute('aria-label', t('ch_ph'));
      el.querySelector('.lc-chat-form button').textContent = t('ch_send');
      render();
    },
    visible: () => el.offsetParent !== null && el.getBoundingClientRect().height > 40,
    render,
    el,
  };
  el.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (sendChat(input.value)) input.value = '';
  });
  el.querySelectorAll('[data-emo]').forEach((b) => b.addEventListener('click', () => sendEmoji(b.dataset.emo)));
  el.addEventListener('pointerdown', () => { if (unread) clearUnread(); });
  mounts.add(f);
  render();
  return f;
}

export function openChatSheet() {
  style();
  if (sheet) return;
  const back = document.createElement('div');
  back.className = 'lc-chat-sheet-back';
  back.innerHTML = `<div class="lc-chat-sheet" role="dialog" aria-label="${esc(t('ch_title'))}"><header><span>${ic('chat')} ${esc(t('ch_title'))}</span><button type="button" aria-label="${esc(t('ch_close'))}">${ic('x')}</button></header><div class="sheet-chat"></div></div>`;
  document.body.appendChild(back);
  const f = mountChat(back.querySelector('.sheet-chat'));
  sheet = { back, f };
  clearUnread();
  const onEsc = (e) => { if (e.key === 'Escape') close(); };
  const close = () => { mounts.delete(f); back.remove(); sheet = null; document.removeEventListener('keydown', onEsc); };
  document.addEventListener('keydown', onEsc);
  back.querySelector('header button').addEventListener('click', close);
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  if (!matchMedia('(pointer: coarse)').matches) back.querySelector('input')?.focus();
}

onLang(() => { mounts.forEach((f) => f.relabel()); badge(); });

export function initChatButtons() {
  style();
  badge();
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-ppchat]');
    if (!b) return;
    e.preventDefault();
    openChatSheet();
  });
}
