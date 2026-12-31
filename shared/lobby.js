import { addStrings, t, onLang } from './i18n.js';
import { logo } from './logos.js';
import { ic } from './icons.js';
import { qrSvg } from './qr.js';
import { mountChat, onChat, clearUnread } from './chat.js';
import { openPeek } from './peek.js';
import { note, ui } from './paper.js';
import { isPhone, onFormFactor } from './ff.js';

addStrings({
  zh: {
    pl_code: '房间号', pl_scan: '扫码加入', pl_copy: '复制链接', pl_copied: '链接已复制，发给朋友吧！', pl_share: '分享', pl_hide: '隐藏房号', pl_show: '显示房号',
    pl_how: '朋友打开链接或扫码，或在夜来客首页输入房号。', pl_need: '还差 {n} 人就能开始', pl_ready: '人齐了！{n} 位玩家', pl_readyHost: '准备好就点开始', pl_readyGuest: '等房主开始…',
    pl_joined: '{name} 来了', pl_tab_room: '房间', pl_tab_chat: '聊天', pl_tab_setup: '玩法', pl_chat: '聊天', pl_players: '玩家', pl_qr_big: '点二维码放大',
  },
  en: {
    pl_code: 'Room code', pl_scan: 'Scan to join', pl_copy: 'Copy link', pl_copied: 'Link copied. Send it to your friends!', pl_share: 'Share', pl_hide: 'Hide code', pl_show: 'Show code',
    pl_how: 'Friends open the link, scan the code, or type the room code on the Latecomers home page.', pl_need: '{n} more to start', pl_ready: 'Ready! {n} {n:player|players}', pl_readyHost: 'Start whenever you like', pl_readyGuest: 'Waiting for the host…',
    pl_joined: '{name} joined', pl_tab_room: 'Room', pl_tab_chat: 'Chat', pl_tab_setup: 'Setup', pl_chat: 'Chat', pl_players: 'Players', pl_qr_big: 'Tap the QR to enlarge',
  },
});

const THEMES = {
  meowltdown: { a: '#8fcf5c', b: '#0c1510' },
  'deal-rush': { a: '#e2c684', b: '#17120a' },
  mahjong: { a: '#e2c684', b: '#0d3a2b' },
  landlords: { a: '#8fb0ea', b: '#0b1220' },
  'tunnel-traitors': { a: '#e0893c', b: '#1c130c' },
  'mean-meme-card-club': { a: '#d8483a', b: '#141012' },
  'look-busy': { a: '#ffd76a', b: '#12333a' },
  'lift-panic': { a: '#ffab6b', b: '#2c1030' },
  'one-more-step': { a: '#a6d6ff', b: '#0c2340' },
  'who-buys-tea': { a: '#ffc98a', b: '#2a1a08' },
  'snap-bell': { a: '#ffb0a0', b: '#0f3018' },
  'noise-mimic': { a: '#d8ff6b', b: '#2a1048' },
  'crazy-court': { a: '#ffc06b', b: '#2a0d08' },
  'draw-and-pass': { a: '#ffb060', b: '#06302f' },
  'made-up-facts': { a: '#ffb3d1', b: '#141c40' },
  'fine-tuning': { a: '#e0b15c', b: '#1f7a4a' },
  'know-it-all': { a: '#ffcf72', b: '#26345c' },
  'lanterns-out': { a: '#ffd58a', b: '#10343f' },
  'black-ledger': { a: '#ff8f78', b: '#232a55' },
  'loaded-favours': { a: '#e8925a', b: '#3a3f1c' },
  'big-two': { a: '#f0b48c', b: '#6d1a27' },
  'red-eye': { a: '#9fc0ff', b: '#1c2f63' },
  'cellar-list': { a: '#b9d58a', b: '#33451f' },
  'velvet-case': { a: '#e8b06a', b: '#5a1c28' },
  'wild-heart': { a: '#ff9db5', b: '#5a1840' },
  'one-left': { a: '#e2c684', b: '#12503c' },
  'undercover': { a: '#e8907a', b: '#3a0c0e' },
  'draw-and-guess': { a: '#8fc0ef', b: '#0c2036' },
  'number-bomb': { a: '#ffb066', b: '#321404' },
  'truth-or-dare': { a: '#f0a0c8', b: '#2e0a1c' },
  'mind-meld': { a: '#c0a8ff', b: '#170c30' },
  'werewolf': { a: '#e88a80', b: '#1c0608' },
};

const CSS = `
.pl-room { --la: var(--accent); --lb: var(--ink); background: none; }
.pl-room .sh-top { background: none; }
.pl-stage { display: flex; flex-direction: column; gap: 14px; min-width: 0; min-height: 0; }
.pl-hero { position: relative; display: flex; align-items: center; gap: 16px; }
.pl-hero::before { content: ""; position: absolute; inset: -26px -30px; z-index: -1; background: radial-gradient(closest-side, color-mix(in srgb, var(--bg) 80%, transparent) 50%, transparent); }
.pl-logo { flex: 0 0 auto; width: 128px; height: 128px; }
.pl-logo :is(svg, img) { width: 100%; height: 100%; display: block; }
.pl-hero h1 { margin: 0; font: 600 calc(clamp(36px, 3.6vw, 56px) * var(--tx-l))/1.02 var(--title); color: var(--on-bg); }
.pl-hero p { margin: 8px 0 0; color: var(--on-bg); font-size: calc(14px * var(--tx)); line-height: 1.4; }
.pl-invite { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 18px; padding: 18px 20px; border: var(--line); border-radius: var(--r-l); background: var(--paper-2); box-shadow: var(--shadow-l); position: relative; }
.pl-inv-l { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.pl-lab { font: 700 calc(13px * var(--tx)) var(--display); color: var(--ink-soft); }
.pl-room .pl-code { align-self: flex-start; border: 0; background: none; padding: 0; color: var(--ink); font: 600 calc(clamp(44px, 5.2vw, 70px) * var(--tx-l))/1 var(--title); letter-spacing: .12em; cursor: copy; color: var(--brass-hi); }
.pl-room .pl-code.hid { letter-spacing: .3em; color: var(--ink-mute); }
.pl-how { color: var(--ink-soft); font-size: calc(13px * var(--tx)); line-height: 1.4; margin: 0; }
.pl-inv-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.pl-inv-btns .lc-btn { min-height: 40px; font-size: calc(15px * var(--tx)); }
.pl-qr { width: 150px; height: 150px; padding: 6px; border: var(--line); border-radius: var(--r-s); background: #f3e8d3; cursor: zoom-in; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.pl-qr svg { width: 100%; height: 100%; display: block; }
.pl-qr.hid svg { filter: blur(7px); }
.pl-status { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: var(--line); border-radius: var(--r-m); background: color-mix(in srgb, var(--bg) 86%, transparent); color: var(--ink); font-weight: 600; }
.pl-status.ok { border-color: var(--brass); color: var(--brass-hi); }
.pl-status small { display: block; font-weight: 500; color: var(--ink-soft); font-size: calc(13px * var(--tx)); }
.pl-dots { display: flex; gap: 5px; flex-shrink: 0; }
.pl-dots i { width: 9px; height: 9px; rotate: 45deg; border: 1px solid var(--brass-lo); }
.ff-phone .pl-hero::before { inset: -14px -12px; }
.pl-dots i.on { background: var(--brass); border-color: var(--brass-hi); animation: plDot .4s var(--ease) both; }
@keyframes plDot { from { transform: scale(.3); } }
.pl-preview:empty { display: none; }
.pl-preview { display: flex; flex-direction: column; gap: 10px; }
.pl-preview > h2, .pl-preview > h3 { margin: 4px 0 0; font: 600 calc(21px * var(--tx)) var(--title); color: var(--on-bg); }
.pl-preview ol, .pl-preview ul { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px !important; }
.pl-room #topCode, .pl-room .sh-foot > :not(.sh-start) { display: none !important; }
.pl-chatbox { display: flex; flex-direction: column; gap: 8px; min-height: 0; padding: 12px; }
.pl-chatbox .pl-chat-h { display: flex; align-items: center; gap: 8px; font: 700 calc(17px * var(--tx)) var(--display); }
.pl-chatbox .pl-chat { flex: 1; min-height: 0; }
.pl-chatbox .lc-chat-emo { display: grid; grid-template-columns: repeat(auto-fill, minmax(38px, 1fr)); }
.pl-chatbox .lc-chat-emo button { width: auto; height: 38px; font-size: calc(17px * var(--tx)); }
.pl-tabs { display: none; }
.pl-room .sh-seat.pl-new { animation: plSeatIn .6s var(--ease) both; }
@keyframes plSeatIn { 0% { transform: translateY(12px); opacity: 0; box-shadow: 0 0 30px var(--brass); } }
.pl-join { position: fixed; z-index: 60; pointer-events: none; padding: 6px 14px; border: var(--line); border-radius: var(--r-s); background: var(--foil); color: var(--on-brass); font: 700 calc(14px * var(--tx)) var(--display); box-shadow: var(--shadow); animation: plJoin 2.4s var(--ease-out) forwards; }
@keyframes plJoin { 0% { opacity: 0; transform: translate(-50%, 10px); } 12% { opacity: 1; transform: translate(-50%, 0); } 80% { opacity: 1; } 100% { opacity: 0; transform: translate(-50%, -16px); } }

.ff-desk .pl-room:not([hidden]) { zoom: var(--z, 1); height: calc(100vh / var(--z, 1)); min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.ff-desk .pl-room .sh-top { position: relative; flex: 0 0 auto; padding-left: max(20px, calc(50% - 840px)); padding-right: max(20px, calc(50% - 840px)); }
.ff-desk .pl-room .sh-lobby { flex: 1 1 auto; min-height: 0; max-width: 1720px; width: 100%; margin: 0 auto; padding: 16px 20px 18px; display: grid; gap: 16px;
  grid-template-columns: minmax(240px, 290px) minmax(420px, 1fr) minmax(330px, 440px);
  grid-template-rows: minmax(0, 1.4fr) minmax(0, 1fr) auto;
  grid-template-areas: "players stage setup" "chat stage setup" "chat foot setup"; }
.ff-desk .pl-room .pl-players { grid-area: players; min-height: 0; overflow: hidden; display: flex; flex-direction: column; }
.ff-desk .pl-room .pl-players > .lc-card, .ff-desk .pl-room .pl-players.lc-card { flex: 1; min-height: 0; overflow-y: auto; }
.ff-desk .pl-room .pl-players .sh-seats { max-height: none; }
.ff-desk .pl-room .pl-bar { position: sticky; top: -14px; z-index: 3; margin: -14px -14px 10px; padding: 14px 14px 8px; background: var(--paper-2); border-radius: var(--r-m) var(--r-m) 0 0; }
.ff-desk .pl-room .pl-stage { grid-area: stage; overflow-y: auto; padding: 2px 4px 4px 2px; }
.ff-desk .pl-room .pl-setup { grid-area: setup; min-height: 0; overflow-y: auto; padding: 2px 4px 6px 2px; }
.ff-desk .pl-room .pl-chatbox { grid-area: chat; }
.ff-desk .pl-room .sh-foot { grid-area: foot; position: static; padding: 0; background: none; z-index: auto; }
.ff-desk .pl-room .sh-foot .sh-start { max-width: none; }
.ff-desk .pl-room .sh-foot .lc-btn.big { min-height: 60px; }
@media (max-height: 760px) {
  .ff-desk .pl-room .sh-lobby { padding-top: 12px; padding-bottom: 12px; gap: 12px; }
  .ff-desk .pl-logo { width: 100px; height: 100px; }
  .ff-desk .pl-hero h1 { font-size: calc(28px * var(--tx-l)); }
  .ff-desk .pl-invite { padding: 14px 16px; }
  .ff-desk .pl-qr { width: 124px; height: 124px; }
  .ff-desk .pl-room .pl-code { font-size: calc(clamp(40px, 4.4vw, 56px) * var(--tx-l)); }
}
@media (max-width: 1180px) {
  .ff-desk .pl-room .sh-lobby { grid-template-columns: minmax(220px, 260px) minmax(380px, 1fr) minmax(300px, 360px); }
  .ff-desk .pl-how { display: none; }
}

.ff-phone .pl-room:not([hidden]) { padding-bottom: 0; }
.ff-phone .pl-room .pl-stage { order: -1; }
.ff-phone .pl-room .sh-lobby { display: flex; flex-direction: column; gap: 12px; padding: 10px max(12px, var(--safe-r, 0px)) calc(150px + var(--safe-b, 0px)) max(12px, var(--safe-l, 0px)); }
.pl-room .pl-bar .sh-head { margin-bottom: 0; }
.pl-room .pl-bots { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 0; }
.pl-room .pl-bots[hidden], .pl-room .pl-bots:has(> [hidden]:only-child) { display: none; }
.pl-room .pl-bots > * { flex: 1 1 auto; width: auto; min-height: 44px; }
.ff-phone .pl-room .pl-bar { position: sticky; top: calc(110px + var(--safe-t, 0px)); z-index: 5; margin-bottom: 10px; padding: 6px 0; background: var(--paper-2); }
.ff-phone .pl-tabs { display: flex; position: sticky; top: calc(54px + var(--safe-t, 0px)); z-index: 38; gap: 6px; padding: 6px max(10px, var(--safe-r, 0px)) 6px max(10px, var(--safe-l, 0px)); background: linear-gradient(var(--bg) 70%, transparent); }
.ff-phone .pl-tabs button { position: relative; flex: 1; min-height: 44px; border: var(--line); border-radius: var(--r-s); background: color-mix(in srgb, var(--bg) 88%, transparent); font: 600 calc(15px * var(--tx)) var(--display); color: var(--ink-soft); }
.pl-tl { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.ff-phone .pl-tabs button.on { background: var(--foil); border-color: var(--brass-hi); color: var(--on-brass); }
.ff-phone .pl-tabs .lc-unread { position: absolute; top: -6px; right: -4px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: var(--red); color: #fff; font: 700 calc(11px * var(--tx))/18px var(--display); border: 1px solid var(--bg); }
.ff-phone .pl-room[data-tab="room"] .pl-setup, .ff-phone .pl-room[data-tab="room"] .pl-chatbox,
.ff-phone .pl-room[data-tab="chat"] .pl-setup, .ff-phone .pl-room[data-tab="chat"] .pl-stage, .ff-phone .pl-room[data-tab="chat"] .pl-players,
.ff-phone .pl-room[data-tab="setup"] .pl-stage, .ff-phone .pl-room[data-tab="setup"] .pl-players, .ff-phone .pl-room[data-tab="setup"] .pl-chatbox { display: none !important; }
.ff-phone .pl-room[data-tab="chat"] .pl-chatbox { height: calc(var(--vh, 100vh) - 54px - 53px - 150px - var(--safe-t, 0px) - var(--safe-b, 0px)); min-height: 220px; }
.ff-phone body:has(.pl-room[data-tab="chat"]) .fb-tab { display: none; }
.ff-phone .pl-hero { gap: 12px; }
.ff-phone .pl-logo { width: 58px; height: 58px; }
.ff-phone .pl-hero h1 { font-size: calc(24px * var(--tx-l)); }
.ff-phone .pl-preview { display: none; }
.ff-phone .pl-hero p { font-size: calc(13px * var(--tx)); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ff-phone .pl-invite { grid-template-columns: 1fr auto; gap: 12px; padding: 14px 14px 14px 16px; }
.ff-phone .pl-room .pl-code { font-size: calc(clamp(36px, 11vw, 48px) * var(--tx-l)); }
.ff-phone .pl-how { display: none; }
.ff-phone .pl-qr { width: 96px; height: 96px; padding: 4px; }
.ff-phone .pl-inv-btns .lc-btn { flex: 1 1 auto; min-height: 40px; font-size: calc(14px * var(--tx)); padding: 6px 10px; }
.ff-phone .pl-status { padding: 10px 12px; font-size: calc(14px * var(--tx)); }
.ff-phone .pl-players .sh-seats { max-height: none; grid-template-columns: repeat(auto-fill, minmax(72px, 1fr)); }
.ff-phone.ff-land .pl-room .sh-top { position: relative; }
.ff-phone.ff-land .pl-tabs { position: fixed; top: 0; bottom: 0; left: 0; width: calc(100px + var(--safe-l, 0px)); flex-direction: column; justify-content: flex-start; padding-top: calc(8px + var(--safe-t, 0px)) !important; padding: 8px 6px 8px max(6px, var(--safe-l, 0px)); border-bottom: 0; border-right: var(--line); z-index: 41; }
.ff-phone.ff-land .pl-tabs button { flex: 0 0 auto; min-height: 52px; font-size: calc(13px * var(--tx)); }
.ff-phone.ff-land .pl-room { padding-left: calc(100px + var(--safe-l, 0px)); }
.ff-phone.ff-land .pl-room .sh-lobby { padding: 8px max(10px, var(--safe-r, 0px)) calc(14px + var(--safe-b, 0px)) 10px; display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: start; }
.ff-phone.ff-land .pl-room[data-tab="room"] .pl-stage { grid-column: 1; }
.ff-phone.ff-land .pl-room[data-tab="room"] .pl-players { grid-column: 2; grid-row: 1; }
.ff-phone.ff-land .pl-room[data-tab="setup"] .pl-setup, .ff-phone.ff-land .pl-room[data-tab="chat"] .pl-chatbox { grid-column: 1 / -1; }
.ff-phone.ff-land .pl-room[data-tab="chat"] .pl-chatbox { height: calc(var(--vh, 100vh) - 44px - 92px); }
.ff-phone.ff-land .pl-hero { display: none; }
.ff-phone.ff-land .pl-invite { padding: 10px 12px 10px 16px; }
.ff-phone.ff-land .pl-room .pl-code { font-size: calc(38px * var(--tx-l)); }
.ff-phone.ff-land .pl-qr { width: 84px; height: 84px; }
.ff-phone.ff-land .pl-room .sh-foot { left: 0; right: auto; top: auto; width: calc(100px + var(--safe-l, 0px)); padding: 6px 6px calc(8px + var(--safe-b, 0px)) max(6px, var(--safe-l, 0px)); background: none; z-index: 42; }
.ff-phone.ff-land .pl-room .sh-foot .sh-start { max-width: none; width: 100%; min-width: 0; }
.ff-phone.ff-land .pl-room .sh-foot .sh-start > button { min-height: 84px; width: 100%; padding: 6px 4px; font-size: calc(14px * var(--tx)); line-height: 1.15; white-space: normal; border-radius: var(--r-m); }
.ff-phone.ff-land .pl-room .sh-foot .sh-why { display: none; }
`;

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initLobby(o) {
  style();
  const opt = {
    min: () => 2,
    shown: () => true,
    toggleShown: null,
    players: () => [],
    preview: () => '',
    tagline: () => '',
    ...o,
  };
  const root = typeof opt.root === 'string' ? document.querySelector(opt.root) : opt.root;
  if (!root) return { update() {} };
  const th = THEMES[opt.game] || {};
  root.classList.add('pl-room');
  root.dataset.game = opt.game;
  if (th.a) root.style.setProperty('--la', th.a);
  root.dataset.tab = root.dataset.tab || 'room';

  const grid = root.querySelector('.sh-lobby');
  const kids = [...grid.children];
  const players = kids[0];
  const setup = kids[1];
  players.classList.add('pl-players');
  const head = players.querySelector('.sh-head');
  const adder = players.querySelector('[data-action="addbot"], #addBotBtn');
  if (head && adder) {
    const bar = document.createElement('div');
    bar.className = 'pl-bar';
    head.before(bar);
    let row = adder.closest('.lob-btns, .lobby-btns, .ll-lob-btns');
    if (!row) { row = document.createElement('div'); row.append(adder); }
    row.classList.add('pl-bots');
    bar.append(head, row);
  }
  setup.classList.add('pl-setup');

  const stage = document.createElement('div');
  stage.className = 'pl-stage';
  stage.innerHTML = `<div class="pl-hero"><div class="pl-logo"></div><div class="grow"><h1></h1><p></p></div></div>
    <div class="pl-invite">
      <div class="pl-inv-l">
        <span class="pl-lab"></span>
        <button type="button" class="pl-code" data-pl="copy"></button>
        <p class="pl-how"></p>
        <div class="pl-inv-btns">
          <button type="button" class="lc-btn primary" data-pl="copy"></button>
          <button type="button" class="lc-btn ghost" data-pl="share"></button>
          <button type="button" class="lc-btn ghost" data-pl="eye" hidden></button>
        </div>
      </div>
      <button type="button" class="pl-qr" data-pl="qr"></button>
    </div>
    <div class="pl-status"><div class="pl-dots"></div><div class="grow"><span class="pl-st-main"></span><small class="pl-st-sub"></small></div></div>
    <div class="pl-preview"></div>`;
  grid.insertBefore(stage, setup);

  const chatbox = document.createElement('div');
  chatbox.className = 'lc-card pl-chatbox';
  chatbox.innerHTML = '<div class="pl-chat-h"></div><div class="pl-chat"></div>';
  grid.appendChild(chatbox);
  const chat = mountChat(chatbox.querySelector('.pl-chat'));

  const foot = root.querySelector('.sh-foot');
  if (foot) grid.appendChild(foot);

  const tabs = document.createElement('nav');
  tabs.className = 'pl-tabs';
  tabs.innerHTML = ['room', 'chat', 'setup'].map((k) => `<button type="button" data-pltab="${k}"></button>`).join('');
  root.querySelector('.sh-top').after(tabs);

  let chatUnread = 0;
  const tabBadge = () => {
    const b = tabs.querySelector('[data-pltab="chat"]');
    let u = b.querySelector('.lc-unread');
    if (!chatUnread) { u?.remove(); return; }
    if (!u) { u = document.createElement('span'); u.className = 'lc-unread'; b.appendChild(u); }
    u.textContent = chatUnread > 9 ? '9+' : String(chatUnread);
  };
  onChat((m) => {
    if (root.hidden || !isPhone() || root.dataset.tab === 'chat') return;
    let me = null;
    try { me = opt.me?.(); } catch { /* no me */ }
    if (m.from === String(me)) return;
    chatUnread++;
    tabBadge();
  });
  const setTab = (k) => {
    root.dataset.tab = k;
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.pltab === k));
    if (k === 'chat') { chatUnread = 0; tabBadge(); clearUnread(); chat.render(); }
    scrollTo({ top: 0 });
  };
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pltab]');
    if (b) { ui('peel'); setTab(b.dataset.pltab); }
  });

  const link = () => opt.link?.() || `${location.origin}${location.pathname}?room=${encodeURIComponent(opt.code())}`;
  let qrFor = '';
  stage.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pl]');
    if (!b) return;
    const k = b.dataset.pl;
    if (k === 'copy') {
      if (!opt.shown()) { opt.toggleShown?.(); update(); return; }
      try { await navigator.clipboard.writeText(link()); note(t('pl_copied')); ui('pop'); } catch { opt.invite?.(); }
    } else if (k === 'share') {
      const url = link();
      const text = `${opt.name()} · ${t('pl_code')} ${opt.code()}`;
      if (navigator.share) {
        try { await navigator.share({ title: opt.name(), text, url }); } catch { /* share cancelled */ }
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener');
      }
    } else if (k === 'eye') {
      opt.toggleShown?.();
      update();
    } else if (k === 'qr') {
      if (!opt.shown()) { opt.toggleShown?.(); update(); return; }
      openPeek(b, { width: Math.min(440, innerWidth * 0.86), maxH: innerHeight * 0.8, caption: `${t('pl_code')} ${opt.code()}` });
    }
  });

  const seen = new Set();
  let first = true;
  function arrivals() {
    const list = opt.players() || [];
    const ids = list.map((p) => String(p.id ?? p.key));
    if (first) { ids.forEach((id) => seen.add(id)); first = false; return; }
    const fresh = list.filter((p) => !seen.has(String(p.id ?? p.key)));
    ids.forEach((id) => seen.add(id));
    [...seen].forEach((id) => { if (!ids.includes(id)) seen.delete(id); });
    if (!fresh.length || root.hidden) return;
    ui('pop');
    fresh.slice(0, 3).forEach((p, i) => {
      const id = String(p.id ?? p.key);
      const seat = root.querySelector(`[data-pid="${window.CSS?.escape ? window.CSS.escape(id) : id}"]`);
      if (seat) { seat.classList.remove('pl-new'); void seat.offsetWidth; seat.classList.add('pl-new'); }
      if (p.bot) return;
      const r = (seat || stage.querySelector('.pl-status')).getBoundingClientRect();
      const d = document.createElement('div');
      d.className = 'pl-join';
      d.textContent = `${t('pl_joined', { name: p.name || '' })}`;
      d.style.left = `${Math.min(innerWidth - 90, Math.max(90, r.left + r.width / 2))}px`;
      d.style.top = `${Math.max(60, r.top - 34 - i * 36)}px`;
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 2500);
    });
  }

  function texts() {
    stage.querySelector('.pl-logo').innerHTML = opt.logoHtml?.() || logo(opt.game);
    stage.querySelector('.pl-hero h1').textContent = opt.name();
    stage.querySelector('.pl-hero p').textContent = opt.tagline() || '';
    stage.querySelector('.pl-lab').textContent = t('pl_code');
    stage.querySelector('.pl-how').textContent = t('pl_how');
    stage.querySelector('.pl-inv-btns [data-pl="copy"]').innerHTML = `${ic('copy')}${t('pl_copy')}`;
    stage.querySelector('[data-pl="share"]').innerHTML = `${ic('share')}${t('pl_share')}`;
    stage.querySelector('.pl-qr').title = t('pl_qr_big');
    chatbox.querySelector('.pl-chat-h').innerHTML = `${ic('chat')}${t('pl_chat')}`;
    const tl = { room: `${ic('house')}${t('pl_tab_room')}`, chat: `${ic('chat')}${t('pl_tab_chat')}`, setup: `${ic('gear')}${t('pl_tab_setup')}` };
    tabs.querySelectorAll('button').forEach((b) => {
      let l = b.querySelector('.pl-tl');
      if (!l) { l = document.createElement('span'); l.className = 'pl-tl'; b.prepend(l); }
      l.innerHTML = tl[b.dataset.pltab];
    });
    tabBadge();
  }

  function fitPreview() {
    const pv = stage.querySelector('.pl-preview');
    const all = [...pv.querySelectorAll(':scope > *, :scope > * > li, :scope > ol > *')];
    all.forEach((e) => { e.style.display = ''; });
    if (isPhone() || !pv.childElementCount) return;
    const heads = all.filter((e) => /^H\d$/.test(e.tagName));
    const leaves = all.filter((e) => !heads.includes(e) && !all.some((x) => x !== e && e.contains(x)));
    const steps = leaves.filter((e) => e.tagName === 'LI');
    const rest = leaves.filter((e) => e.tagName !== 'LI');
    const over = () => stage.scrollHeight > stage.clientHeight + 2;
    const hide = (e) => { e.style.display = 'none'; };
    while (steps.length && over()) hide(steps.pop());
    if (!steps.length) heads.forEach(hide);
    while (rest.length && over()) hide(rest.pop());
  }
  new ResizeObserver(() => requestAnimationFrame(fitPreview)).observe(stage);

  function update() {
    if (!opt.code()) return;
    const shown = opt.shown();
    const code = opt.code();
    const cEl = stage.querySelector('.pl-code');
    cEl.textContent = shown ? code : '•••••';
    cEl.classList.toggle('hid', !shown);
    const eye = stage.querySelector('[data-pl="eye"]');
    eye.hidden = !opt.toggleShown;
    eye.innerHTML = `${ic('eye')}${shown ? t('pl_hide') : t('pl_show')}`;
    const qr = stage.querySelector('.pl-qr');
    const url = link();
    if (qrFor !== url) { qrFor = url; try { qr.innerHTML = qrSvg(url); } catch { qr.innerHTML = ''; } }
    qr.classList.toggle('hid', !shown);
    const n = opt.count();
    const min = Math.max(1, opt.min());
    const ok = n >= min;
    const dots = Math.min(Math.max(min, 2), 8);
    stage.querySelector('.pl-dots').innerHTML = Array.from({ length: dots }, (_, i) => `<i class="${i < Math.min(n, dots) ? 'on' : ''}"></i>`).join('');
    const st = stage.querySelector('.pl-status');
    st.classList.toggle('ok', ok);
    st.querySelector('.pl-st-main').textContent = ok ? t('pl_ready', { n }) : t('pl_need', { n: min - n });
    st.querySelector('.pl-st-sub').textContent = ok ? (opt.host() ? t('pl_readyHost') : t('pl_readyGuest')) : t('pl_how');
    const from = opt.previewFrom && document.querySelector(opt.previewFrom);
    const pv = opt.preview() || (from ? from.innerHTML : '');
    const pvEl = stage.querySelector('.pl-preview');
    if (pvEl._h !== pv) { pvEl._h = pv; pvEl.innerHTML = pv; }
    fitPreview();
    arrivals();
  }

  texts();
  setTab(root.dataset.tab);
  onLang(() => { texts(); update(); });
  onFormFactor(() => { setTab(root.dataset.tab); update(); });
  return { update, setTab, stage, chatbox };
}
