import { initVoice } from './voice.js';
import { getNick } from './nick.js';
import { initToy, fxSettings } from './fxmenu.js';
import { covered } from './manners.js';
import { setExit, exitRows, askLeave } from './leave.js';
import { initFeedback } from './feedback.js';
import { logo } from './logos.js';
import { addStrings, t, getLang, toggleLang, onLang, applyI18n } from './i18n.js';
import { note, ui } from './paper.js';
import { ic } from './icons.js';
import { setMood, setHeat, unlockAudio } from './audio.js';
import { clearSlam, burst } from './juice.js';
import { configureNet, joinHost, randomCode, RELAY_URL } from './net.js';
import { startHost, hostStore } from './kit-host.js';
import { AVATARS, avId, avSvg, newAvatar } from './avatars.js';
import { initPwa, keepAwake } from './pwa.js';
import { initHurry } from './hurry.js';
import { initLobby } from './lobby.js';
import { onFormFactor } from './ff.js';
import { mountChat } from './chat.js';
import { qrSvg } from './qr.js';
import { chooserHtml, betweenHtml, treeHtml } from './formats.js';
import { passMode } from './kit-pass.js';

addStrings({
  zh: {
    k_back: '全部游戏', k_av: '头像和颜色', k_name: '你的名字', k_namePh: '输入名字', k_rand: '随机名字', k_create: '开房间', k_codePh: '房间号', k_join: '加入', k_resumeTxt: '你有一个进行中的房间', k_resume: '回到房间', k_forget: '忘掉它', k_install: '装到手机', k_rules: '规则', k_credits: '鸣谢',
    k_token: '选个标记', k_color: '选个颜色', k_players: '玩家', k_addBot: '加机器人', k_add5: '加 5 个', k_noBots: '清空机器人', k_start: '开始', k_waitHost: '等房主开始…', k_invite: '邀请', k_leave: '离开', k_menu: '菜单', k_board: '积分榜', k_chat: '聊天', k_log: '记录', k_empty: '空位', k_remove: '移除',
    k_needMore: '还差 {n} 人', k_go: '{n} 人，可以开始', k_needName: '先写个名字', k_joining: '正在加入 {code}…', k_joined: '进来了！', k_spectate: '这局先旁观，下一局自动上场', k_kicked: '房主把你移出了房间', k_taken: '这个座位已经有人了', k_hiccup: '连接断了一下，正在重连…', k_notFound: '找不到房间 {code}', k_noConn: '连不上，请检查网络', k_noHost: '暂时连不上服务器，朋友可能进不来', k_codeLen: '房间号是 5 位',
    k_leaveQ: '要离开房间吗？', k_leaveHost: '你是房主，离开后房间会关闭。', k_stay: '留下', k_go2: '离开', k_close: '关闭', k_ok: '知道了', k_done: '完成', k_copy: '复制链接', k_copied: '链接已复制', k_share: '分享', k_msg: '来玩{game}！房间号', k_lang: '语言', k_hostTools: '房主工具', k_toLobby: '回到房间', k_offline: '离线', k_you: '你', k_bot: '机器人 {n}', k_again: '再来一局', k_waitNext: '等房主开始下一局…', k_pts: '{n} 分', k_change: '更改', k_settings: '玩法设置', k_err: '现在不能这样做', k_howT: '怎么玩', k_pass: '一机传着玩', k_screen: '大屏模式', k_addSeat: '加一个人', k_screenD: '在电视或电脑上输入房间号。大屏只显示牌局，不占座位，也看不到任何人的秘密。', k_screenOn: '大屏已连接', k_screenOpen: '在这台设备上开大屏', k_joinAt: '扫码加入', k_screenWait: '等房主开始…',
  },
  en: {
    k_back: 'All games', k_av: 'Avatar and colour', k_name: 'Your name', k_namePh: 'Type a name', k_rand: 'Random name', k_create: 'Create room', k_codePh: 'Room code', k_join: 'Join', k_resumeTxt: 'You have a room in progress', k_resume: 'Go back', k_forget: 'Forget it', k_install: 'Install', k_rules: 'Rules', k_credits: 'Credits',
    k_token: 'Pick a token', k_color: 'Pick a colour', k_players: 'Players', k_addBot: 'Add bot', k_add5: 'Add 5', k_noBots: 'Clear bots', k_start: 'Start', k_waitHost: 'Waiting for the host…', k_invite: 'Invite', k_leave: 'Leave', k_menu: 'Menu', k_board: 'Scores', k_chat: 'Chat', k_log: 'Log', k_empty: 'Open seat', k_remove: 'Remove',
    k_needMore: '{n} more to start', k_go: '{n} {n:player|players}, ready', k_needName: 'Type a name first', k_joining: 'Joining {code}…', k_joined: "You're in!", k_spectate: 'Watching this one. You play in the next.', k_kicked: 'The host removed you', k_taken: 'Someone else has this seat', k_hiccup: 'Connection dropped. Reconnecting…', k_notFound: 'No room called {code}', k_noConn: "Can't connect. Check your network.", k_noHost: "Can't reach the server. Friends may not get in.", k_codeLen: 'Room codes have 5 characters',
    k_leaveQ: 'Leave the room?', k_leaveHost: 'You are the host, so the room will close.', k_stay: 'Stay', k_go2: 'Leave', k_close: 'Close', k_ok: 'Got it', k_done: 'Done', k_copy: 'Copy link', k_copied: 'Link copied', k_share: 'Share', k_msg: 'Join me in {game}! Room code', k_lang: 'Language', k_hostTools: 'Host tools', k_toLobby: 'Back to the room', k_offline: 'offline', k_you: 'You', k_bot: 'Bot {n}', k_again: 'Play again', k_waitNext: 'Waiting for the host…', k_pts: '{n} pts', k_change: 'Change', k_settings: 'Game setup', k_err: "You can't do that now", k_howT: 'How to play', k_pass: 'Pass & play', k_screen: 'Big screen', k_addSeat: 'Add a player', k_screenD: 'Type the room code on a TV or laptop. The big screen only shows the table: it takes no seat and never shows anyone’s secrets.', k_screenOn: 'Big screen connected', k_screenOpen: 'Open the big screen here', k_joinAt: 'Scan to join', k_screenWait: 'Waiting for the host…',
  },
});

const COLORS = ['#8e1f23', '#1b4a82', '#17694c', '#8a5f16', '#5b2a6e', '#0d5f62', '#96400d', '#4a4f58'];
const NAMES_ZH = ['阿明', '老陈', '阿强', '龙哥', '小龙', '红姐', '大头', '白兰', '阿杰', '师爷', '十三', '小美', '胖虎'];
const NAMES_EN = ['Victor', 'Jason', 'Marlowe', 'Ruby', 'Lucky', 'Sterling', 'Vesper', 'Dutch', 'Silva', 'Ace', 'Quinn', 'Hazel'];
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const cleanCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const store = (kind) => ({
  get(k) { try { return JSON.parse((kind === 'l' ? localStorage : sessionStorage).getItem(k) || 'null'); } catch { return null; } },
  set(k, v) { try { (kind === 'l' ? localStorage : sessionStorage).setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
});
const local = store('l');
const session = store('s');

export function setHtml(el, html) {
  if (!el || el._h === html) return false;
  el._h = html;
  el.innerHTML = html;
  return true;
}

const btn = (cls, action, icon, key) => `<button class="lc-btn ${cls}" data-action="${action}">${icon ? ic(icon) : ''}<span data-t="${key}"></span></button>`;
const tool = (action, icon, key) => `<button class="sh-icon" data-action="${action}" data-t-title="${key}">${ic(icon)}</button>`;

const SHELL = () => `
<section id="home" class="sh-screen th" hidden>
  <header class="th-top"><a class="sh-back" href="../"><i class="bi back">${ic('up')}</i><span data-t="k_back"></span></a><button class="lc-chip th-lang" data-action="lang" data-langbtn></button></header>
  <div class="th-main">
    <div class="th-hero"><div id="heroLogo" class="th-art" role="img"></div><div class="th-words"><h1 class="th-name" data-t="gameName"></h1><p class="th-tag" data-t="tagline"></p><div id="homeFacts" class="th-facts"></div></div></div>
    <div class="lc-card th-form">
      <div class="sh-me"><button class="sh-av lc-avatar me-av" id="meAv" data-action="avatar" data-t-title="k_av"></button><div class="grow"><label class="sh-label" for="nameIn" data-t="k_name"></label><div class="sh-row"><input id="nameIn" class="lc-input grow" maxlength="20" autocomplete="nickname" data-t-ph="k_namePh"><button class="sh-icon" data-action="randname" data-t-title="k_rand">${ic('dice')}</button></div></div></div>
      <div id="avPick" class="av-pick" hidden></div>
      ${btn('primary big wide', 'create', 'play', 'k_create')}
      <div class="sh-row th-join"><input id="codeIn" class="lc-input lc-code grow" maxlength="5" autocapitalize="characters" autocomplete="off" data-t-ph="k_codePh">${btn('big', 'join', '', 'k_join')}</div>
      <div class="th-modes">${btn('small ghost', 'passplay', 'phone', 'k_pass')}${btn('small ghost', 'screen', 'expand', 'k_screen')}</div>
      <div id="resumeBox" class="resume" hidden><span><span data-t="k_resumeTxt"></span> <b id="resumeCode"></b></span>${btn('small primary', 'resume', '', 'k_resume')}${btn('small ghost', 'forget', '', 'k_forget')}</div>
      <div id="installBox" class="install" hidden><button id="installBtn" class="lc-btn ghost wide">${ic('phone')}<span data-t="k_install"></span></button><p id="installHint" class="muted" hidden></p></div>
      <div class="th-links"><button class="sh-link" data-action="rules" data-t="k_rules"></button><button class="sh-link" data-action="credits" data-t="k_credits"></button></div>
    </div>
  </div>
  <div class="th-how" id="howto"></div>
</section>
<section id="lobby" class="sh-screen" hidden>
  <header class="sh-top"><div class="sh-brand"><span class="brand-word" data-t="gameName"></span></div><button class="sh-code" data-action="togglecode" id="topCode"></button>
    <div class="sh-tools"><button class="sh-icon" data-ppv hidden>${ic('mic')}</button><button class="sh-icon txt" data-action="lang" data-langbtn></button>${tool('rules', 'question', 'k_rules')}${tool('menu', 'menu', 'k_menu')}</div></header>
  <div class="sh-lobby">
    <div class="sh-col"><div id="lobbyPick" class="kt-pick" hidden></div><div class="lc-card sh-panel"><div class="sh-head"><h2 data-t="k_players"></h2><span id="lobbyCount" class="sh-count"></span></div><div id="lobbyPlayers" class="sh-seats"></div>
      <div class="host-only lob-btns">${btn('small ghost', 'addbot', 'robot', 'k_addBot')}${btn('small ghost', 'add5', 'plus', 'k_add5')}${btn('small ghost', 'nobots', 'x', 'k_noBots')}${btn('small primary pass-only', 'addseat', 'plus', 'k_addSeat')}</div></div></div>
    <div class="sh-col"><div class="lc-card sh-panel" id="setup"></div></div>
  </div>
  <div class="sh-foot">${btn('big ghost', 'invite', 'share', 'k_invite')}<div class="sh-start"><button class="lc-btn big primary host-only" data-action="start" id="startBtn">${ic('play')}<span data-t="k_start"></span></button><div id="startWhy" class="sh-why host-only"></div><div class="sh-why guest-only" data-t="k_waitHost"></div></div></div>
</section>
<section id="table" class="sh-screen kt" hidden>
  <header class="sh-top"><div class="sh-title"><b id="phaseTitle"></b><small id="phaseSub"></small></div><div id="scrJoin" class="scr-join"></div>
    <div class="sh-tools"><div id="timer" class="sh-timer" hidden><i></i><b></b></div><button class="sh-icon" data-ppv hidden>${ic('mic')}</button><button class="sh-icon tbl-chatbtn" data-ppchat>${ic('chat')}</button>${tool('board', 'trophy', 'k_board')}${tool('menu', 'menu', 'k_menu')}</div></header>
  <main id="stage" class="kt-stage" data-shake><div id="game" class="kt-game"></div><div id="results" class="kt-results" hidden></div></main>
  <aside id="tblSide" class="tbl-side"><div class="lc-card tbl-log"><h3 class="tbl-h" data-t="k_log"></h3><div id="logSlot" class="tbl-logslot"></div></div><div class="lc-card tbl-chat"><h3 class="tbl-h" data-t="k_chat"></h3><div id="tblChat" class="tbl-chatslot"></div></div></aside>
</section>`;

export function createGame(G) {
  const R = G.rules;
  const k = G.prefix;
  const params = new URLSearchParams(location.search);
  configureNet({ game: G.id, prefix: `${k}/v1/`, cid: k });
  const saved = hostStore(k);

  document.body.insertAdjacentHTML('afterbegin', SHELL());
  document.body.classList.add('kit', `kit-${G.id}`);

  function loadMe() {
    const s = local.get(`${k}-me`) || local.get('kit-me') || {};
    let key = session.get(`${k}-key`);
    if (!key) { key = rid(); session.set(`${k}-key`, key); }
    let tok = session.get(`${k}-tok`);
    if (!tok) { tok = rid() + rid(); session.set(`${k}-tok`, tok); }
    return { key, tok, name: getNick() || s.name || '', emoji: s.emoji ? avId(s.emoji) : newAvatar(), color: COLORS.includes(s.color) ? s.color : COLORS[Math.floor(Math.random() * COLORS.length)] };
  }

  const app = { me: loadMe(), role: null, code: null, pub: null, priv: {}, seq: -1, host: null, client: null, welcomed: false, lastN: -1, inGame: false, recvAt: 0, modal: null, codeShown: true, lines: [], resultsFor: 0, screen: false, seat: null, blobs: new Map() };
  const me = () => (app.screen ? '' : app.seat || app.me.key);
  const isHost = () => app.role === 'host';
  const P = (id) => app.pub?.players.find((p) => p.id === id);
  const seated = () => (app.pub?.players || []).filter((p) => !p.spectator);
  const rawName = (p) => { const m = p?.bot && /(\d+)$/.exec(p.name || ''); return !p ? '?' : m ? t('k_bot', { n: m[1] }) : p.name || '?'; };
  const nm = (id) => (id === me() && !pp.on ? t('k_you') : rawName(P(id)));
  const av = (p, cls = '') => `<span class="lc-avatar ${cls}" style="--c:${esc(p?.color || '#4a4f58')}">${avSvg(p?.emoji)}</span>`;
  const toast = (m) => note(m);

  function track(kind, extra = {}) {
    if (params.has('nohit')) return;
    try { fetch(RELAY_URL + '/hit', { method: 'POST', body: JSON.stringify({ game: G.id, kind, name: app.me.name || '', wd: navigator.webdriver ? 1 : 0, ...extra }), keepalive: true, mode: 'cors' }).catch(() => {}); } catch { /* offline */ }
  }

  function closeModal() {
    if (!app.modal) return;
    const m = app.modal;
    app.modal = null;
    m.el.remove();
    m.onClose?.();
  }
  function modal(html, { tag = null, lock = false, wide = false, cls = '', onClose = null } = {}) {
    clearSlam();
    closeModal();
    const back = document.createElement('div');
    back.className = `lc-sheet-back kit-sheet ${cls}`;
    back.innerHTML = `<div class="lc-sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    const at = Date.now();
    back.addEventListener('click', (e) => { if (e.target === back && !lock && Date.now() - at > 450) closeModal(); if (e.target.closest('[data-close]')) closeModal(); });
    document.body.appendChild(back);
    app.modal = { el: back, tag, lock, onClose };
    ui('rustle');
    return back.firstElementChild;
  }
  const modalTag = () => app.modal?.tag || null;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && app.modal && !app.modal.lock) closeModal(); });

  function show(screen) {
    for (const id of ['home', 'lobby', 'table']) document.getElementById(id).hidden = id !== screen;
    if (screen !== 'table') { keepAwake(false); document.body.classList.remove('sh-my-turn'); clearSlam(); setMood('lobby'); setHeat(0); }
  }

  function applyStatic() {
    applyI18n();
    $$('[data-langbtn]').forEach((b) => { b.textContent = getLang() === 'zh' ? 'EN' : '中文'; });
    if (!app.pub || app.pub.phase === 'lobby') document.title = t('gameName');
  }
  const randName = () => { const l = getLang() === 'en' ? NAMES_EN : NAMES_ZH; return l[Math.floor(Math.random() * l.length)] + (10 + Math.floor(Math.random() * 90)); };
  const howHtml = () => `<h2>${esc(t('k_howT'))}</h2><ol class="how-steps">${G.how().map(([art, a, b]) => `<li><div class="hw-art">${art}</div><div><b>${esc(a)}</b><p>${esc(b)}</p></div></li>`).join('')}</ol>`;

  function saveMe() {
    app.me.name = $('#nameIn').value.trim().slice(0, 20);
    const v = { name: app.me.name, emoji: app.me.emoji, color: app.me.color };
    local.set(`${k}-me`, v);
    local.set('kit-me', v);
  }
  function renderHome() {
    if (!$('#heroLogo').firstChild) $('#heroLogo').innerHTML = logo(G.id);
    if (!app.me.name) app.me.name = randName();
    $('#nameIn').value = app.me.name;
    const a = $('#meAv');
    a.innerHTML = avSvg(app.me.emoji);
    a.style.setProperty('--c', app.me.color);
    setHtml($('#avPick'), `<div class="sh-label">${esc(t('k_token'))}</div><div class="pick-row">${AVATARS.map((e, i) => `<button type="button" data-emoji="${e}" class="${e === app.me.emoji ? 'on' : ''}" aria-label="${i + 1}">${avSvg(e)}</button>`).join('')}</div><div class="sh-label">${esc(t('k_color'))}</div><div class="pick-row colors">${COLORS.map((c, i) => `<button type="button" data-col="${c}" style="--c:${c}" class="${c === app.me.color ? 'on' : ''}" aria-label="${i + 1}"></button>`).join('')}</div>`);
    const s = saved.load();
    $('#resumeBox').hidden = !s;
    if (s) $('#resumeCode').textContent = s.code;
    setHtml($('#homeFacts'), G.facts().map(([i, x]) => `<span>${ic(i)}${esc(x)}</span>`).join(''));
    setHtml($('#howto'), howHtml());
  }
  function needName() {
    saveMe();
    if (app.me.name) return true;
    toast(t('k_needName'));
    $('#nameIn').focus();
    return false;
  }

  const inviteUrl = () => `${location.origin}${location.pathname}?room=${app.code}`;
  function setUrl(code) {
    const u = new URL(location.href);
    if (code) u.searchParams.set('room', code); else u.searchParams.delete('room');
    if (code && app.screen) u.searchParams.set('screen', '1'); else u.searchParams.delete('screen');
    history.replaceState(null, '', u);
  }
  function resetView() {
    Object.assign(app, { seq: -1, pub: null, priv: {}, lastN: -1, inGame: false, lines: [], resultsFor: 0, lobbyIds: null, blobs: new Map() });
    closeModal();
    G.reset?.();
  }

  function beginHost(resume, pass = !!resume?.s?.pass) {
    const code = resume ? resume.code : randomCode();
    if (resume) { app.me.key = resume.me.key; app.me.tok = resume.me.tok || app.me.tok; session.set(`${k}-key`, app.me.key); }
    app.role = 'host';
    app.code = code;
    resetView();
    document.body.classList.add('is-host');
    pp.begin(pass);
    setUrl(code);
    show('lobby');
    app.host = startHost(R, saved, {
      code, me: { ...app.me }, resume, local: pass,
      onUpdate: (pub, priv) => { if (pub.pass) { pp.update(pub); return; } app.priv = priv || {}; onPub(pub); },
      onReady: () => {},
      onBlob: gotBlob,
      onError: () => toast(t('k_noHost')),
      onToast: (e) => errToast(e),
    });
    track('host', { room: code });
  }

  function beginJoin(code, screen = false) {
    app.role = 'client';
    app.code = code;
    resetView();
    app.welcomed = false;
    app.screen = screen;
    if (screen) { const no = { watch: '', watchOnly: '', seatSoon: '', watching: '' }; addStrings({ zh: no, en: no }); }
    document.body.classList.toggle('is-screen', screen);
    document.body.classList.remove('is-host');
    setUrl(code);
    toast(t('k_joining', { code }));
    const join = () => app.client?.send(screen ? { t: 'screen' } : { t: 'join', key: app.me.key, tok: app.me.tok, name: app.me.name, emoji: app.me.emoji, color: app.me.color });
    app.client = joinHost(code, {
      onOpen: join,
      onData: (m) => {
        if (!m || !app.client) return;
        if (m.t === 'welcome') {
          if (!app.welcomed) { toast(t(screen ? 'k_screenOn' : 'k_joined')); if (!screen) track('join', { room: code }); }
          app.welcomed = true;
          app.seq = -1;
          if (m.spectator || m.wait) toast(t('k_spectate'));
        } else if (m.t === 'priv') { app.priv = m.v || {}; if (app.pub && app.pub.phase !== 'lobby') G.render(app.pub, app.priv); }
        else if (m.t === 'state') { if (m.seq < app.seq) return; app.seq = m.seq; onPub(m.pub); }
        else if (m.t === 'blob') gotBlob(m.id, m.d);
        else if (m.t === 'rejoin') join();
        else if (m.t === 'kicked') { toast(t('k_kicked')); leaveRoom(true); }
        else if (m.t === 'taken') { toast(t('k_taken')); leaveRoom(true); }
        else if (m.t === 'err') { errToast(m.err); if (app.pub) G.render(app.pub, app.priv); }
      },
      onClose: () => { if (app.welcomed) toast(t('k_hiccup')); },
      onError: (e) => { toast(e.type === 'peer-unavailable' ? t('k_notFound', { code }) : t('k_noConn')); leaveRoom(true); },
    });
  }

  function leaveRoom(silent) {
    if (app.screen) { app.client?.destroy(); location.href = location.pathname; return; }
    if (app.host) { app.host.destroy(); app.host = null; }
    if (app.client) {
      const c = app.client;
      app.client = null;
      if (!silent) c.send({ t: 'leave' });
      setTimeout(() => c.destroy(), 150);
    }
    app.role = null;
    app.code = null;
    app.screen = false;
    pp.end();
    document.body.classList.remove('is-host', 'sh-my-turn', 'is-screen');
    resetView();
    setUrl(null);
    applyStatic();
    renderHome();
    show('home');
  }

  function gotBlob(id, d) {
    if (typeof id !== 'string' || typeof d !== 'string') return;
    app.blobs.set(id, d);
    if (app.blobs.size > 160) app.blobs.delete(app.blobs.keys().next().value);
    G.onBlob?.(id, d);
  }

  function errToast(e) {
    if (!e || e === 'stale') return;
    const key = 'err_' + String(e).replace(/-/g, '_');
    const s = t(key);
    toast(s === key ? t('k_err') : s);
    ui('error');
  }
  function act(a, extra = {}) {
    if (!app.pub) return null;
    if (app.screen) return null;
    const m = { ctx: app.pub.turnId, ...extra, t: 'act', a };
    if (pp.on) { const err = pp.act(m); errToast(err); return err; }
    if (isHost()) { const err = app.host.act(m); errToast(err); return err; }
    return app.client?.send(m) === false ? 'offline' : null;
  }
  const hostAct = (a, extra = {}) => (isHost() ? app.host.act({ a, ...extra }) : null);

  function onPub(pub) {
    const prev = app.pub;
    if (isHost() && prev && (pub.screens || 0) > (prev.screens || 0)) toast(t('k_screenOn'));
    app.pub = pub;
    app.recvAt = performance.now();
    if (pub.phase === 'lobby') {
      if (app.inGame) { closeModal(); G.reset?.(); $('#game')._h = null; }
      app.inGame = false;
      app.resultsFor = 0;
      show('lobby');
      renderLobby();
      if (modalTag() === 'settings') openSettings(true);
      return;
    }
    const fresh = !app.inGame || !prev || (prev.phase === 'over' && pub.phase === 'play');
    if (fresh) {
      app.inGame = true;
      if (prev?.phase === 'over') { G.reset?.(); $('#game')._h = null; }
      app.resultsFor = 0;
      app.lastN = -1;
      if (['settings', 'invite'].includes(modalTag())) closeModal();
    }
    show('table');
    joinTag();
    keepAwake(pub.phase === 'play' || app.screen);
    const evs = fresh ? [] : pub.log.filter((e) => e.n > app.lastN);
    if (pub.log.length) app.lastN = pub.log[pub.log.length - 1].n;
    $('#game').hidden = pub.phase !== 'play';
    $('#results').hidden = pub.phase !== 'over';
    const gap = pub.phase === 'play' && pub.stage === 'bracket';
    if (gap) between(pub, prev); else G.render(pub, app.priv, { fresh: fresh || prev?.stage === 'bracket', prev });
    const lines = (G.logOf?.(pub) || pub.log).map((e) => G.describe?.(e)).filter(Boolean).slice(-9);
    setHtml($('#logSlot'), lines.map((x) => `<p>${esc(x)}</p>`).join(''));
    if (!gap && (evs.length || fresh || G.logOf || prev?.turnId !== pub.turnId)) G.events?.(evs, pub, { fresh: fresh || prev?.stage === 'bracket', prev });
    if (pub.phase === 'over' && app.resultsFor !== pub.round) { app.resultsFor = pub.round; if (modalTag() !== 'menu') closeModal(); G.results(pub, { fresh: !fresh }); }
  }

  function between(pub, prev) {
    if (prev?.stage !== 'bracket') { G.reset?.(); closeModal(); $('#game')._h = null; if (pub.cup.next.flat().includes(me())) ui('success'); else ui('pop'); }
    $('#phaseTitle').textContent = t('fm_cup');
    $('#phaseSub').textContent = pub.cup.next.length === 1 ? t('cu_final') : t('cu_round', { n: pub.cup.round });
    if (setHtml($('#game'), betweenHtml(kit, pub))) { const b = $('.cu-b i'); b.style.animationDuration = '11000ms'; b.style.animationDelay = `${pub.cup.left - 11000}ms`; }
  }

  const joinTag = () => { const el = $('#scrJoin'); if (app.screen && app.code) setHtml(el, `<span>${esc(t('k_joinAt'))}<b>${esc(app.code)}</b></span>${qrSvg(inviteUrl())}`); };
  let lobbyRef = null;
  function lobbyUi() {
    lobbyRef ||= initLobby({
      root: '#lobby', game: G.id, name: () => t('gameName'), tagline: () => t('tagline'), code: () => app.code || '', link: inviteUrl,
      shown: () => app.codeShown, toggleShown: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
      count: () => seated().length, min: () => R.minPlayers(app.pub?.settings), host: isHost, me, players: seated, invite: () => openInvite(),
      preview: () => `${G.preview?.() || ''}${howHtml()}`,
    });
    return lobbyRef;
  }
  function renderLobby() {
    const p = app.pub;
    applyStatic();
    $('#topCode').innerHTML = `<span class="${app.codeShown ? '' : 'blur'}">${esc(app.code)}</span>${ic('eye')}`;
    const list = seated();
    const n = list.length;
    $('#lobbyCount').textContent = `${n}/${R.MAX_PLAYERS}`;
    const want = Math.min(R.MAX_PLAYERS, Math.max(6, n + 2));
    setHtml($('#lobbyPlayers'), list.map((x) => `<div class="sh-seat vt ${x.id === me() ? 'me' : ''}" data-pid="${esc(x.id)}">${av(x)}<span class="nm">${esc(rawName(x))}</span><span class="tg">${x.id === p.hostId ? ic('crown') : ''}${x.bot ? ic('robot') : ''}</span>${isHost() && x.id !== me() ? `<button class="x" data-kick="${esc(x.id)}" aria-label="${esc(t('k_remove'))}">${ic('x')}</button>` : ''}</div>`).join('')
      + Array.from({ length: Math.max(0, want - n) }, () => `<div class="sh-seat empty"><span class="lc-avatar ghost">${ic('plus')}</span><span class="nm">${esc(t('k_empty'))}</span><span class="tg"></span></div>`).join(''));
    setHtml($('#setup'), G.setup(p.settings, isHost()));
    if (G.pick) { $('#lobbyPick').hidden = false; setHtml($('#lobbyPick'), G.pick(p.settings, isHost())); }
    const why = R.cantStart(p.settings, n);
    $('#startBtn').disabled = !!why;
    $('#startWhy').textContent = why ? t(why.key || 'k_needMore', { n: why.n }) : t('k_go', { n });
    lobbyUi().update();
    const ids = list.map((x) => x.id);
    if (app.lobbyIds) {
      ids.filter((id) => !app.lobbyIds.includes(id)).slice(0, 5).forEach((id) => { const el = $(`#lobbyPlayers [data-pid="${CSS.escape(id)}"]`); if (el?.offsetParent) burst(el, { n: 14, speed: 6, size: 9, life: 40 }); });
      if (ids.length < app.lobbyIds.length) ui('peel');
    }
    app.lobbyIds = ids;
  }

  const sheetHead = (h) => `<div class="kit-sh"><h2>${esc(h)}</h2><button class="sh-icon" data-close aria-label="${esc(t('k_close'))}">${ic('x')}</button></div>`;
  function openSettings(keep) {
    const html = G.settings(app.pub.settings, isHost());
    if (keep) { setHtml($('.kit-sheet .kit-set'), html); return; }
    const c = modal(`${sheetHead(t('k_settings'))}<div class="sh-set kit-set"></div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('k_done'))}</button></div>`, { tag: 'settings', wide: true });
    setHtml($('.kit-set', c), html);
  }
  function openInvite() {
    const url = inviteUrl();
    const msg = `${t('k_msg', { game: t('gameName') })} ${app.code} ${url}`;
    modal(`${sheetHead(t('k_invite'))}<div class="inv-code">${esc(app.code)}</div><div class="qr">${qrSvg(url)}</div><div class="sh-actions"><a class="lc-btn wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="lc-btn primary" data-action="copy">${esc(t('k_copy'))}</button><button class="lc-btn ghost" data-action="screenhere">${ic('expand')}${esc(t('k_screenOpen'))}</button>${navigator.share ? `<button class="lc-btn ghost" data-action="share">${esc(t('k_share'))}</button>` : ''}</div>`, { tag: 'invite' });
  }
  const openRules = () => modal(`${sheetHead(t('k_rules'))}<div class="rules">${G.rulesHtml(app.pub?.settings)}</div><div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('k_ok'))}</button></div>`, { tag: 'rules', wide: true });
  function openScreen() {
    const c = modal(`${sheetHead(t('k_screen'))}<p>${esc(t('k_screenD'))}</p><form class="sh-row"><input id="scrCode" class="lc-input lc-code grow" maxlength="5" autocapitalize="characters" autocomplete="off" placeholder="${esc(t('k_codePh'))}"><button class="lc-btn primary" type="submit">${esc(t('k_join'))}</button></form>`, { tag: 'screen' });
    $('#scrCode', c).value = cleanCode($('#codeIn').value);
    $('#scrCode', c).focus();
    $('form', c).addEventListener('submit', (e) => { e.preventDefault(); const code = cleanCode($('#scrCode', c).value); if (code.length !== 5) { toast(t('k_codeLen')); return; } closeModal(); beginJoin(code, true); });
  }
  const openCredits = () => modal(`${sheetHead(t('k_credits'))}<p>${esc(t('creditsBody'))}</p>`, { tag: 'credits' });
  function openMenu() {
    const pub = app.pub;
    const others = isHost() && pub ? pub.players.filter((p) => p.id !== me()) : [];
    modal(`${sheetHead(t('k_menu'))}<div class="sh-set"><div class="sh-setrow"><span>${esc(t('k_lang'))}</span><button class="lc-btn small ghost" data-action="lang">${getLang() === 'zh' ? 'English' : '中文'}</button></div>${fxSettings()}</div>
      ${isHost() && pub ? `<h3 class="set-h">${esc(t('k_hostTools'))}</h3><div class="kick-list">${others.map((p) => `<div class="kick-row">${av(p, 'xs')}<span>${esc(rawName(p))}${p.on || p.bot ? '' : ` <small class="muted">(${esc(t('k_offline'))})</small>`}</span><button class="lc-btn small ghost" data-kick="${esc(p.id)}">${esc(t('k_remove'))}</button></div>`).join('')}</div>` : ''}
      <div class="sh-actions"><button class="lc-btn ghost" data-action="rules">${esc(t('k_rules'))}</button><button class="lc-btn primary" data-close>${esc(t('k_close'))}</button></div>${exitRows()}`, { tag: 'menu' });
  }
  const openBoard = () => { if (app.pub && app.pub.phase !== 'lobby') modal(`${sheetHead(t('k_board'))}${boardHtml()}`, { tag: 'board' }); };
  const ranked = () => seated().slice().sort((a, b) => b.score - a.score || b.wins - a.wins);
  const boardHtml = (list = ranked()) => `<div class="res-list">${list.map((p, i) => `<div class="res-row ${p.id === me() ? 'me' : ''} ${i === 0 ? 'win' : ''}"><span class="rk">${list.findIndex((x) => x.score === p.score) + 1}</span><span class="who">${av(p, 'xs')}<b>${esc(rawName(p))}</b></span><span class="sc">${p.score}</span></div>`).join('')}</div>`;
  const podium = (list = ranked()) => `<div class="lc-podium">${[1, 0, 2].map((i) => { const p = list[i]; return p ? `<div class="pd p${i + 1}">${i === 0 ? `<span class="crown">${ic('crown', 'fill')}</span>` : ''}${av(p)}<span class="nm">${esc(rawName(p))}</span><div class="blk">${p.score}</div></div>` : ''; }).join('')}</div>`;
  const againBtns = () => `<div class="sh-actions">${isHost() ? `<button class="lc-btn big primary" data-action="start">${esc(t('k_again'))}</button><button class="lc-btn big ghost" data-action="tolobby">${esc(t('k_toLobby'))}</button>` : `<p class="muted">${esc(t('k_waitNext'))}</p>`}</div>`;
  setExit(() => ({ rename: app.pub ? (n) => { app.me.name = n; closeModal(); hostAct('rename', { name: n }); } : null, host: isHost(), others: app.pub?.players.some((p) => p.id !== me() && !p.bot), leave: () => { closeModal(); leaveRoom(false); }, end: isHost() && app.pub && app.pub.phase !== 'lobby' ? () => { closeModal(); hostAct('lobby'); } : null }));
  async function copyLink() { try { await navigator.clipboard.writeText(inviteUrl()); toast(t('k_copied')); } catch { toast(inviteUrl()); } }

  const ACTIONS = {
    create: () => { if (!app.role && needName()) beginHost(null); },
    join: () => {
      if (app.role || !needName()) return;
      const code = cleanCode($('#codeIn').value);
      if (code.length !== 5) { toast(t('k_codeLen')); return; }
      beginJoin(code);
    },
    passplay: () => { if (!app.role && needName()) beginHost(null, true); },
    screen: openScreen,
    screenhere: () => { const u = new URL(inviteUrl()); u.searchParams.set('screen', '1'); open(u.href, '_blank', 'noopener'); },
    addseat: () => pp.addSeat(),
    avatar: () => { $('#avPick').hidden = !$('#avPick').hidden; ui('tap'); },
    randname: () => { $('#nameIn').value = randName(); saveMe(); ui('scribble'); },
    lang: () => toggleLang(),
    resume: () => { const s = saved.load(); if (s && !app.role) beginHost(s); },
    forget: () => { saved.clear(); renderHome(); },
    leave: askLeave,
    rules: openRules, credits: openCredits, menu: openMenu, board: openBoard, invite: openInvite, settings: () => openSettings(false), copy: copyLink,
    share: async () => { try { await navigator.share({ title: t('gameName'), text: `${t('k_msg', { game: t('gameName') })} ${app.code}`, url: inviteUrl() }); } catch { /* cancelled */ } },
    togglecode: () => { app.codeShown = !app.codeShown; if (app.pub) renderLobby(); },
    addbot: () => { hostAct('bots', { n: 1 }); ui('pop'); },
    add5: () => { hostAct('bots', { n: 5 }); ui('pop'); },
    nobots: () => { hostAct('nobots'); ui('tap'); },
    start: () => {
      const f = G.formats?.(app.pub.settings);
      if (pp.on) pp.seat(null);
      if (f && isHost() && seated().length > (f.size || 4)) modal(chooserHtml(kit, f.list, app.pub.settings.seating, f), { tag: 'format', wide: true });
      else hostAct('start');
    },
    cupgo: () => { hostAct('hurry'); },
    tree: () => { if (app.pub?.cup) modal(treeHtml(kit, app.pub), { tag: 'tree', wide: true }); },
    tolobby: () => { closeModal(); hostAct('lobby'); },
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action], [data-emoji], [data-col], [data-kick], [data-set], [data-format], [data-back]');
    if (!b) return;
    if (b.dataset.emoji) { app.me.emoji = b.dataset.emoji; saveMe(); renderHome(); ui('tap'); return; }
    if (b.dataset.col) { app.me.color = b.dataset.col; saveMe(); renderHome(); ui('tap'); return; }
    if (b.dataset.format) { if (!isHost()) return; closeModal(); hostAct('settings', { patch: { seating: b.dataset.format } }); hostAct('start'); return; }
    if (b.dataset.back) { act('back', { id: b.dataset.back }); ui('tap'); return; }
    if (b.dataset.kick) { hostAct('kick', { pid: b.dataset.kick }); if (modalTag() === 'menu') closeModal(); return; }
    if (b.dataset.set) {
      if (!isHost() || app.pub?.phase !== 'lobby') return;
      ui('tap');
      hostAct('settings', { patch: { [b.dataset.set]: JSON.parse(b.dataset.v) } });
      return;
    }
    const a = b.dataset.action;
    if (G.actions?.[a]) G.actions[a](b, e); else ACTIONS[a]?.(b, e);
  });
  $('#nameIn').addEventListener('change', saveMe);
  $('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') ACTIONS.join(); });

  let hurryUi = null;
  let lastSec = 0;
  setInterval(() => {
    const p = app.pub;
    const el = $('#timer');
    hurryUi ||= initHurry({ mount: el.parentNode, before: el, onHurry: () => { hostAct('hurry'); ui('tap'); } });
    const wait = p?.phase === 'play' && !p.left && isHost() && !pp.on ? G.waitingFor?.(p) : null;
    hurryUi.update(wait?.length ? `${p.turnId}:${G.waitKey?.(p) || ''}` : null, wait?.length ? wait.slice(0, 2).map(nm).join(', ') + (wait.length > 2 ? '…' : '') : '');
    const clk = (p?.phase === 'play' && G.clock?.(p)) || p;
    if (!p || p.phase !== 'play' || !clk.left || !clk.dur || G.hideTimer?.(p)) { el.hidden = true; return; }
    const rem = Math.max(0, clk.left - (performance.now() - app.recvAt));
    el.hidden = false;
    const sec = Math.ceil(rem / 1000);
    el.querySelector('b').textContent = sec;
    el.querySelector('i').style.transform = `scaleX(${Math.min(1, rem / clk.dur).toFixed(3)})`;
    el.classList.toggle('warn', rem < 6000);
    if (rem < 6000 && sec !== lastSec && sec > 0) G.tick?.(sec);
    lastSec = sec;
  }, 250);

  const redraw = () => {
    applyStatic();
    renderHome();
    $$('*').forEach((el) => { if (el._h != null) el._h = null; });
    renderHome();
    if (!app.pub) return;
    if (app.pub.phase === 'lobby') renderLobby();
    else {
      if (app.pub.stage === 'bracket') between(app.pub, app.pub); else G.render(app.pub, app.priv, { redraw: true });
      setHtml($('#logSlot'), (G.logOf?.(app.pub) || app.pub.log).map((e) => G.describe?.(e)).filter(Boolean).slice(-9).map((x) => `<p>${esc(x)}</p>`).join(''));
      if (app.pub.phase === 'over') G.results(app.pub, { fresh: false });
    }
  };
  onLang(() => {
    const tag = modalTag();
    redraw();
    ({ menu: openMenu, rules: openRules, board: openBoard, settings: openSettings, invite: openInvite, credits: openCredits }[tag])?.();
  });
  onFormFactor(() => { if (app.pub && app.pub.phase !== 'lobby' && app.pub.stage !== 'bracket') G.render(app.pub, app.priv, { redraw: true }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && app.pub && app.pub.phase !== 'lobby' && app.pub.stage !== 'bracket') G.render(app.pub, app.priv, { redraw: true }); });

  function crew(el, { sort = () => 0, cls = () => '', badge = () => '', sub = (p) => p.score } = {}) {
    const cap = el.clientWidth ? Math.max(4, Math.floor((el.clientWidth - 40) / 46)) : 8;
    const list = seated().sort((a, b) => sort(a, b) || (b.id === me()) - (a.id === me()));
    const more = list.length > cap ? list.length - cap + 1 : 0;
    const top = more ? list.slice(0, cap - 1) : list;
    if (more && !top.some((p) => p.id === me())) { const mine = list.find((p) => p.id === me()); if (mine) top[top.length - 1] = mine; }
    return `${top.map((p) => `<span class="cw vt ${cls(p)} ${p.on || p.bot ? '' : 'off'} ${p.team != null ? 't' + p.team : ''} ${p.id === me() ? 'me' : ''}" data-pid="${esc(p.id)}" title="${esc(nm(p.id))}">${av(p, 'xs')}${badge(p)}<em>${sub(p)}</em></span>`).join('')}${more ? `<span class="cw more">+${more}</span>` : ''}`;
  }

  const pp = passMode({ G, app, R, t, esc, av, rawName, P, modal, closeModal, sheetHead, onPub, toast, $, setHtml });
  const hostAs = (a, extra = {}) => { const err = app.host.as(app.me.key, { ctx: app.pub.turnId, ...extra, a }); errToast(err); return err; };
  let turnView = 0;
  setInterval(() => {
    const list = app.pub?.tables;
    if (!app.screen || app.pub.phase !== 'play' || !(list?.length > 1) || !G.actions.view || app.modal) return;
    const T = list[++turnView % list.length];
    G.actions.view({ dataset: { t: String(T.id ?? T.k) } });
  }, 12000);
  const kit = { pass: pp, hostAs, app, covered: () => !!app.modal || covered(), crew, me, isHost, P, seated, nm, rawName, av, act, hostAct, modal, closeModal, modalTag, toast, sheetHead, ranked, boardHtml, podium, againBtns, setHtml, unlockAudio, $, $$ };
  kit.boot = () => {
    applyStatic();
    renderHome();
    show('home');
    initPwa({ toast });
    track('visit');
    mountChat($('#tblChat'));
    const own = saved.load();
    const room = cleanCode(params.get('room'));
    if (room) $('#codeIn').value = room;
    $('[data-action=passplay]').hidden = G.pass === false;
    if (room && params.has('screen')) { beginJoin(room, true); window.__kit = app; initToy(G.id); return; }
    if (own && own.code === room && own.me?.key === app.me.key) beginHost(own);
    else if (room && (local.get(`${k}-me`) || local.get('kit-me'))?.name && !params.has('nojoin')) setTimeout(() => { if (!app.role) beginJoin(room); }, 50);
    window.__kit = app;
    initFeedback({ game: G.id });
    initVoice({ talkSelector: '.vt', me, enabled: () => !!app.pub && !!(app.host || app.client), players: () => app.pub?.players || [], toast });
    initToy(G.id);
  };
  return kit;
}
