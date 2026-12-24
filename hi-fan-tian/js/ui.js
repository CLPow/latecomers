import { t, addStrings } from './i18n.js';
import { ic } from '../../shared/icons.js';
import { move } from '../../shared/juice.js';
import { avSvg } from '../../shared/avatars.js';
import { setBackdrop } from '../../shared/stage.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function patch(el, html) {
  if (!el || el._h === html) return false;
  el._h = html;
  el.innerHTML = html;
  return true;
}

export function slots(stage, key, names) {
  if (stage._key !== key) {
    stage._key = key;
    stage.innerHTML = names.map((n) => `<div data-slot="${n}" class="slot slot-${n}"></div>`).join('');
    stage._slots = Object.fromEntries(names.map((n) => [n, stage.querySelector(`[data-slot="${n}"]`)]));
    stage._fresh = true;
  } else stage._fresh = false;
  return stage._slots;
}

export const avatar = (p, cls = '') => `<span class="av ${cls}" style="--c:${esc(p?.color || '#555')}">${avSvg(p?.emoji)}</span>`;

export function seat(ctx, id, { cls = '', sub = '', tagl = '', tagr = '', extra = '', pick = false } = {}) {
  const p = ctx.P(id);
  if (!p) return '';
  const c = [
    'seat',
    cls,
    id === ctx.me ? 'me' : '',
    p.on || p.bot ? '' : 'off',
    pick ? 'pickable' : '',
  ].join(' ');
  const where = ctx.mode === 'hybrid' ? `<span class="tagl">${p.where === 'here' ? ic('house') : ic('globe')}</span>` : '';
  return `<div class="${c}" data-pid="${esc(id)}" ${pick ? 'role="button" tabindex="0"' : ''}>${tagl || where}${tagr ? `<span class="tagr">${tagr}</span>` : ''}${avatar(p)}<span class="nm">${esc(id === ctx.me ? t('you') : p.name)}</span>${p.badge ? `<span class="badge-tag">${esc(ctx.L(p.badge))}</span>` : ''}${sub ? `<span class="sub">${sub}</span>` : ''}${extra}</div>`;
}

export function onPick(el, fn) {
  el._pickFn = fn;
  if (el._pick) return;
  el._pick = true;
  el.addEventListener('click', (e) => {
    const s = e.target.closest('.pickable[data-pid]');
    if (s && el.contains(s)) el._pickFn(s.dataset.pid, s);
  });
}

export function onAct(el, fn) {
  el._actFn = fn;
  if (el._act) return;
  el._act = true;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (b && el.contains(b) && !b.disabled) el._actFn(b.dataset.a, b);
  });
}

export function votesHtml(ctx, last, id) {
  if (!last || !last.votes) return '';
  const from = Object.entries(last.votes).filter(([, tg]) => tg === id).map(([v]) => v);
  if (!from.length) return '';
  const n = last.counts?.[id] ?? from.length;
  return `<span class="vcount">${Number.isInteger(n) ? n : n.toFixed(1)}</span><span class="vchips">${from.slice(0, from.length > 6 ? 5 : 6).map((v) => `<i style="--c:${esc(ctx.P(v)?.color || '#555')}" title="${esc(ctx.P(v)?.name || '')}">${avSvg(ctx.P(v)?.emoji)}</i>`).join('')}${from.length > 6 ? `<i style="--c:#5d4a44">+${from.length - 5}</i>` : ''}</span>`;
}

export function revealVotes(container) {
  container?.querySelectorAll('.vcount').forEach((el, i) => move(el, 'pop', { ms: 360, delay: 700 + i * 40 }));
}

export function pop(el) { move(el, 'pop', { ms: 340 }); }

let dark = false;
let woods = null;
const EYES = [[17, 47, 46], [71, 52, 58], [40, 58, 38], [86, 44, 34], [28, 63, 54], [58, 45, 30], [8, 57, 36], [93, 60, 44]];
export function setNight(on) {
  on = !!on;
  if (on === dark) return;
  dark = on;
  document.body.classList.toggle('night', on);
  if (on) document.documentElement.dataset.theme = 'night'; else delete document.documentElement.dataset.theme;
  setBackdrop('hi-fan-tian', on ? 'night-wide' : 'wide', on ? 'night-tall' : 'tall');
  if (on && !woods) {
    woods = document.createElement('div');
    woods.className = 'night-fx';
    woods.setAttribute('aria-hidden', 'true');
    woods.innerHTML = EYES.map(([x, y, s], i) => `<b style="--x:${x}%;--y:${y}%;--s:${s}px;--d:${11 + (i * 5) % 9}s;--w:-${(i * 2.7).toFixed(1)}s"></b>`).join('');
    document.querySelector('.toy-stage')?.after(woods);
  }
}

addStrings({
  zh: {
    sep: '、',
    you: '你',
    botN: '机器人 {n}',
    back: 'Party Pit',
    gameName: '嗨翻天',
    fx_out: '出局',
    fx_close: '差一点',
    fx_go: '开始画',
    fx_correct: '猜中了',
    fx_picked: '就是你了',
    fx_lose: '输了',
    fx_pass: '放过你',
    fx_fail: '不算数',
    fx_match: '想到一块了',
    fx_dead: '没醒来',
    fx_run: '上警',
    fx_idiot: '我是白痴',
    seatN: '{n}号',
    pickAvatar: '换头像',
    randName: '随机名字',
    chat: '聊天',
    codeToggle: '显示或隐藏房间号',
    backspace: '删除',
    tagline: '一间房，六种方式看清你的朋友。线上、当面，都行。',
    yourName: '你的名字',
    namePh: '例如：阿明',
    create: '创建房间',
    orJoin: '或加入朋友的房间',
    join: '加入',
    passPlay: '一机传着玩',
    bigScreen: '大屏模式',
    resumeTxt: '你刚才在主持房间',
    resume: '继续主持',
    forget: '不要了',
    install: '安装到手机',
    howTo: '怎么玩', nowPlaying: '这一局玩',
    credits: '鸣谢与隐私',
    roomCode: '房间号',
    copyLink: '复制邀请链接',
    share: '分享',
    players: '玩家',
    addBot: '加机器人',
    waitHost: '等房主开始…',
    board: '今晚的账',
    leave: '离开',
    start: '开始',
    needName: '先输入你的名字。',
    opening: '正在开房间…',
    open: '房间开了。把房间号给该来的人。',
    netBad: '网络有点问题，正在重试…',
    cantReach: '连不上游戏服务器，请检查网络。',
    joining: '正在加入房间 {code}…',
    joined: '坐下吧。',
    spectate: '这局已经开始了，先看着。下一局有你的位置。',
    notFound: '找不到房间 {code}，请检查号码。',
    cantConnect: '连接失败，请检查网络。',
    hiccup: '网络抖了一下，正在重连…',
    kicked: '房主把你移出了房间。',
    gameLog: '本局记录',
    seatTaken: '这个座位已经有人在用了。',
    hostMoved: '这个房间已经改由另一个标签页主持。',
    copied: '邀请链接已复制！',
    mode: '玩法场景',
    m_online: '线上',
    m_offline: '线下',
    m_hybrid: '混合',
    md_online: '大家各自在家，用语音通话，轮到谁谁说话。',
    md_offline: '大家在同一个地方，面对面说话，手机只管发词、计时和投票。可以用大屏模式投到电视。',
    md_hybrid: '有人在现场，有人在线上。现场的人请把一台设备设成“房间麦”，其他现场手机会自动静音，避免回音。',
    whereTitle: '你在哪里？',
    here: '在现场',
    away: '在线上',
    roomMic: '设为房间麦',
    roomMicOn: '这台是房间麦',
    roomMicTip: '房间麦负责把现场的声音传给线上的朋友，也把他们的声音放出来。放在大家中间，开扬声器。',
    noMic: '还没有房间麦，线上的朋友听不到现场。',
    micIs: '房间麦：{name}',
    pickGame: '选游戏',
    settings: '设置',
    contentLang: '词语语言',
    cl_auto: '跟随各自',
    cl_zh: '中文',
    cl_en: 'English',
    cl_both: '双语',
    penaltyOn: '输了要接受惩罚',
    penaltySub: '每局结束，输家去转真心话大冒险',
    playersRange: '{min}–{max}人',
    menu: '菜单',
    abort: '结束这局，回大厅',
    rulesOf: '{game} 规则',
    close: '关闭',
    leaveRoom: '离开房间',
    confirmLeave: '现在就走？',
    yes: '确定',
    no: '取消',
    resetScores: '积分清零',
    noScores: '还没人得分。都很干净，暂时。',
    nightBoard: '今晚的账',
    played: '已玩 {n} 局',
    resultTitle: '本局结束',
    nextGame: '换个游戏',
    again: '再来一局',
    doPenalty: '该还债了',
    penaltyFor: '欠债的：{names}',
    pointsGained: '本局得分',
    podTie: '{n} 人并列',
    toLobby: '回大厅',
    waitNext: '等房主挑下一个…',
    need: '至少要 {n} 个人才能玩。',
    displayJoin: '大屏模式',
    displayCode: '输入要显示的房间号',
    displayOn: '大屏已连接',
    displays: '{n} 个大屏',
    'err_not-now': '现在不能这样做。',
    'err_not-your-turn': '还没轮到你。',
    err_self: '不能投自己。',
    'err_says-word': '不能直接说出那个词。',
    'err_out-of-range': '数字不在范围里。',
    'err_no-card': '这张卡已经用完了。',
    'err_same-guard': '不能连续两晚守同一个人。',
    'err_bad-target': '不能选这个人。',
    err_empty: '先输入内容。',
    'err_no-swaps': '换卡次数用完了。',
    'err_no-chain': '上一个人刚用了卡，你必须猜数字。',
    secs: '{n}秒',
    mins: '{n} 分钟',
    rounds: '{n}轮',
    off: '关',
    bot: '机器人',
    host: '房主',
    offline: '掉线',
    quality: '画质',
    q_auto: '自动',
    q_low: '省电',
    q_med: '标准',
    q_high: '高',
    narrate: '狼人杀法官语音',
    sound: '音效',
    credits_body: '<p>嗨翻天是 Party Pit 的原创派对游戏合集。所有词库与卡牌为原创内容。</p><p>狼人杀法官语音由 Fun-CosyVoice 3（Apache 2.0）生成。</p><p>我们只记录匿名的游玩次数，用来改进游戏，不收集个人资料。语音只在房间内实时传送，不会录音保存。</p>',
    react: '表情',
    skipTurn: '跳过此人',
    hostSkip: '房主：跳过',
    next: '下一步',
    waiting: '等待中…',
    everyoneIn: '{n}/{m} 已完成',
    spectating: '你在观战，下一局加入。',
    emptySeat: '空位',
    penOn: '输了要惩罚',
    penOff: '不惩罚',
    customize: '自定义',
    customSub: '调时间、人数等',
    customOn: '你已自定义设置',
    needMore: '还差 {n} 人。',
    readyGo: '{n} 人到齐，随时可以。',
    invite: '邀请朋友',
    inviteMsg: '今晚有局，点链接入座：',
    cld_auto: '每个人看自己选的语言',
    cld_zh: '所有人都看中文',
    cld_en: '所有人都看英文',
    cld_both: '中英文一起显示',
    done: '完成',
    tvJoin: '用手机扫码，或输入房间号加入',
    ht1: '创建房间',
    hs1: '写个名字，点「创建房间」，把链接丢进群里。',
    ht2: '朋友用手机加入',
    hs2: '不用下载，不用注册。线上开语音，当面就直接说。',
    ht3: '挑一个游戏',
    hs3: '谁是卧底、狼人杀、数字炸弹…选了就能开。',
    ht4: '输的人还债',
    hs4: '每局排名，输家去真心话大冒险。',
    turnYou: '轮到你了',
    turnOf: '轮到 {name}',
    turnNext: '下一个：{name}',
    turnNextYou: '下一个就是你',
    turnShow: '举起手机，让大家看见是你',
  },
  en: {
    sep: ', ',
    you: 'You',
    botN: 'Bot {n}',
    back: 'Party Pit',
    gameName: 'Hi Fan Tian',
    fx_out: 'Out',
    fx_close: 'So close',
    fx_go: 'Draw',
    fx_correct: 'Correct',
    fx_picked: 'It’s you',
    fx_lose: 'Lost',
    fx_pass: 'Let off',
    fx_fail: 'Not good enough',
    fx_match: 'Same mind',
    fx_dead: 'Never woke',
    fx_run: 'Running',
    fx_idiot: 'Just a fool',
    seatN: 'No. {n}',
    pickAvatar: 'Change avatar',
    randName: 'Random name',
    chat: 'Chat',
    codeToggle: 'Show or hide the code',
    backspace: 'Delete',
    tagline: 'One room. Six ways to find out who your friends are.',
    yourName: 'Your name',
    namePh: 'e.g. Ming',
    create: 'Create a room',
    orJoin: 'or join a friend',
    join: 'Join',
    passPlay: 'Pass & play',
    bigScreen: 'Big screen',
    resumeTxt: 'You were hosting room',
    resume: 'Resume',
    forget: 'Forget it',
    install: 'Install the app',
    howTo: 'How to play', nowPlaying: 'Up next',
    credits: 'Credits & privacy',
    roomCode: 'Room code',
    copyLink: 'Copy invite link',
    share: 'Share',
    players: 'Players',
    addBot: 'Add a bot',
    waitHost: 'Waiting on the host…',
    board: 'Tonight’s tally',
    leave: 'Leave',
    start: 'Start',
    needName: 'Type your name first.',
    opening: 'Opening the room…',
    open: 'Room’s open. Send the code to anyone you can stand.',
    netBad: 'Network trouble. Retrying…',
    cantReach: 'Could not reach the game servers. Check your connection.',
    joining: 'Joining room {code}…',
    joined: 'You’re in. Sit down.',
    spectate: 'They started without you. Watch this one, you’re in the next.',
    notFound: 'Room {code} was not found. Check the code.',
    cantConnect: 'Could not connect. Check your connection.',
    hiccup: 'Connection hiccup, reconnecting…',
    kicked: 'The host removed you from the room.',
    gameLog: 'Game log',
    seatTaken: 'That seat is already taken.',
    hostMoved: 'This room is now hosted in another tab.',
    copied: 'Invite link copied!',
    mode: 'Where are you playing?',
    m_online: 'Online',
    m_offline: 'In person',
    m_hybrid: 'Mixed',
    md_online: 'Everyone is at home on the voice call. Players take turns to speak.',
    md_offline: 'Everyone is in the same place and talks face to face. Phones only deal words, keep time and collect votes. Add a big screen to show it on a TV.',
    md_hybrid: 'Some people are together, some are online. Set one device in the room as the Room Mic. Other phones in the room mute themselves to stop echo.',
    whereTitle: 'Where are you?',
    here: 'In the room',
    away: 'Online',
    roomMic: 'Make this the Room Mic',
    roomMicOn: 'This is the Room Mic',
    roomMicTip: 'The Room Mic carries the room to your online friends and plays their voices out loud. Put it in the middle with the speaker on.',
    noMic: 'No Room Mic yet, so online friends cannot hear the room.',
    micIs: 'Room Mic: {name}',
    pickGame: 'Pick a game',
    settings: 'Settings',
    contentLang: 'Word language',
    cl_auto: 'Each player',
    cl_zh: '中文',
    cl_en: 'English',
    cl_both: 'Both',
    penaltyOn: 'Losers take a penalty',
    penaltySub: 'Losers answer for it with Truth or Dare',
    playersRange: '{min}–{max} players',
    menu: 'Menu',
    abort: 'End this game, back to lobby',
    rulesOf: 'How to play {game}',
    close: 'Close',
    leaveRoom: 'Leave room',
    confirmLeave: 'Leaving already?',
    yes: 'Yes',
    no: 'Cancel',
    resetScores: 'Reset points',
    noScores: 'No points yet. Everyone’s still innocent.',
    nightBoard: 'Tonight’s tally',
    played: '{n} games played',
    resultTitle: 'Game over',
    nextGame: 'Pick another game',
    again: 'Play again',
    doPenalty: 'Time to pay',
    penaltyFor: 'In debt: {names}',
    pointsGained: 'Points this game',
    podTie: '{n}-way tie',
    toLobby: 'Back to lobby',
    waitNext: 'The host is choosing what comes next…',
    need: 'You need at least {n} players.',
    displayJoin: 'Big screen',
    displayCode: 'Room code to show',
    displayOn: 'Big screen connected',
    displays: '{n} screens',
    'err_not-now': 'You can’t do that right now.',
    'err_not-your-turn': 'It’s not your turn.',
    err_self: 'You can’t vote for yourself.',
    'err_says-word': 'You can’t just say the word.',
    'err_out-of-range': 'That number is out of range.',
    'err_no-card': 'That card is used up.',
    'err_same-guard': 'You can’t guard the same person two nights in a row.',
    'err_bad-target': 'You can’t pick that player.',
    err_empty: 'Type something first.',
    'err_no-swaps': 'No card swaps left.',
    'err_no-chain': 'The last player used a card, so you must guess.',
    secs: '{n}s',
    mins: '{n} min',
    rounds: '{n} rounds',
    off: 'Off',
    bot: 'Bot',
    host: 'Host',
    offline: 'Offline',
    quality: 'Graphics',
    q_auto: 'Auto',
    q_low: 'Battery saver',
    q_med: 'Standard',
    q_high: 'High',
    narrate: 'Werewolf judge voice',
    sound: 'Sound effects',
    credits_body: '<p>Hi Fan Tian is an original party game box from Party Pit. All word lists and cards are original.</p><p>The Werewolf judge voice is generated with Fun-CosyVoice 3 (Apache 2.0).</p><p>We only count anonymous plays to improve the games and collect no personal data. Voice is relayed live inside the room and never recorded.</p>',
    react: 'React',
    skipTurn: 'Skip this player',
    hostSkip: 'Host: skip',
    next: 'Next',
    waiting: 'Waiting…',
    everyoneIn: '{n}/{m} done',
    spectating: 'You are watching. You will join the next game.',
    emptySeat: 'Open seat',
    penOn: 'Loser penalty',
    penOff: 'No penalty',
    customize: 'Customize',
    customSub: 'Timers, counts and more',
    customOn: 'Custom settings in use',
    needMore: '{n} more needed.',
    readyGo: '{n} seated. Whenever you’re ready.',
    invite: 'Invite',
    inviteMsg: 'There’s a game tonight. Take a seat:',
    cld_auto: 'Everyone sees their own language',
    cld_zh: 'Everyone sees Chinese',
    cld_en: 'Everyone sees English',
    cld_both: 'Show Chinese and English together',
    done: 'Done',
    tvJoin: 'Scan with your phone or enter the room code',
    ht1: 'Create a room',
    hs1: 'Name yourself, create a room, drop the link in the group.',
    ht2: 'Friends join by phone',
    hs2: 'No download, no sign-up. Talk over the call, or across the table.',
    ht3: 'Pick a game',
    hs3: 'Undercover, Werewolf, Number Bomb… pick one and start.',
    ht4: 'Losers pay',
    hs4: 'Every round has a loser. Truth or Dare collects.',
    turnYou: 'Your turn',
    turnOf: '{name}’s turn',
    turnNext: 'Next: {name}',
    turnNextYou: 'You’re next',
    turnShow: 'Hold the phone up. Let them see it’s you',
  },
});

export function ring(ctx, ids, { seatOpts, center = '', numbered = true, max = 12 } = {}) {
  const n = ids.length;
  const seatHtml = (id, i) => seat(ctx, id, { ...seatOpts(id, i), tagl: numbered ? `<span class="sno">${i + 1}</span>` : '' });
  if (n > max) return `<div class="ring-flat"><div class="ring-center flat toy-table">${center}</div><div class="seats ${n > 16 ? 'dense' : ''}">${ids.map(seatHtml).join('')}</div></div>`;
  const r = 41;
  const top = Math.ceil((n - 2) / 2);
  const low = n - 2 - top;
  const lead = Math.floor(top / 2);
  const row = (k, m) => (m < 2 ? 50 : 9 + (82 * k) / (m - 1));
  const box = (i) => {
    const k = (i + lead) % n;
    if (k < top) return [row(k, top), 11];
    if (k === top) return [91, 50];
    if (k <= top + low) return [row(top + low - k, low), 89];
    return [9, 50];
  };
  return `<div class="ring ${n > 6 ? 'full' : ''}" style="--n:${n}"><div class="ring-table toy-table round"></div><div class="ring-center">${center}</div>${ids.map((id, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = 50 + r * Math.cos(a);
    const y = 50 + r * Math.sin(a);
    const [bx, by] = n > 6 ? box(i) : [x, y];
    return `<div class="ring-slot ${by === 11 ? 'up' : by === 89 ? 'dn' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--bx:${bx.toFixed(2)}%;--by:${by}%">${seatHtml(id, i)}</div>`;
  }).join('')}</div>`;
}

const px = (el, k, v) => el.style.setProperty(k, Math.floor(v) + 'px');

function fitRing(ring) {
  const H = ring.clientHeight;
  const ctr = ring.querySelector('.ring-center');
  const tiers = ring.querySelectorAll('.ring-slot').length > 3 ? 3 : 2;
  const th = Math.max(50, Math.min(104, (H - 8) / tiers, (H - 92) / 2));
  px(ring, '--th', th);
  px(ring, '--ta', Math.max(20, Math.min(44, th - (th < 74 ? 26 : 44))));
  ring.classList.toggle('slim', th < 74);
  px(ring, '--ch', ctr.clientHeight);
  ctr.style.setProperty('--cz', 1);
  const need = ctr.scrollHeight;
  const z = Math.min(1, ctr.clientHeight / need);
  ctr.style.setProperty('--cz', Math.max(.6, z).toFixed(2));
  return H >= 196 && z >= .72;
}

function fitSeats(box, H) {
  const n = box.children.length;
  const W = box.clientWidth;
  const gap = 5;
  let best = null;
  for (let c = 2; c <= Math.max(2, n); c++) {
    const w = Math.min(104, (W - (c - 1) * gap) / c);
    if (w < 40) break;
    const rows = Math.ceil(n / c);
    const h = Math.min(100, (H - (rows - 1) * gap) / rows);
    const score = h < 38 ? -rows : Math.min(w, h * .86);
    if (!best || score > best.score + .5) best = { c, w, h, score };
  }
  const h = Math.max(38, best.h);
  box.style.gridTemplateColumns = `repeat(${best.c}, minmax(0, ${Math.floor(best.w)}px))`;
  px(box, '--th', h);
  px(box, '--ta', Math.max(18, Math.min(44, best.w - 10, h - (h < 74 ? 22 : 42))));
  box.classList.toggle('slim', h < 74);
  return best.h >= 38;
}

const logOf = (stage) => stage.querySelector('.slot-log') || [...stage.children].find((s) => s.querySelector('.board'));

function fitAt(stage, abs, lvl) {
  stage.dataset.fit = lvl;
  const log = logOf(stage);
  if (log) log.hidden = true;
  stage.style.setProperty('--fz', lvl > 3 ? Math.max(.7, 1 - (lvl - 3) * .06) : 1);
  let ok = true;
  const ring = abs?.querySelector('.ring');
  const seats = abs?.querySelector('.seats');
  const wrap = abs?.querySelector('.drawwrap');
  if (wrap) {
    const land = document.documentElement.classList.contains('ff-land');
    px(stage, '--dw', 0);
    const free = abs.clientHeight - (land ? 0 : abs.firstElementChild.scrollHeight);
    const side = Math.min(land ? abs.clientWidth * .6 : abs.clientWidth - 14, free - 4);
    px(stage, '--dw', Math.max(120, side));
    const feed = abs.querySelector('.feed');
    const spare = abs.clientHeight - abs.firstElementChild.scrollHeight;
    if (feed) feed.style.maxHeight = Math.max(30, Math.min(200, 30 + spare)) + 'px';
    ok = side >= 170;
  }
  if (ring) ok = fitRing(ring);
  if (seats) {
    const used = [...abs.children].concat(seats.parentElement === abs ? [] : [...seats.parentElement.children]).filter((e) => !e.contains(seats)).reduce((a, e) => a + e.offsetHeight + 8, 0);
    ok = fitSeats(seats, abs.clientHeight - used - 8);
  }
  if (ok) for (const s of stage.children) if (s !== abs && s.scrollWidth > s.clientWidth + 2) ok = false;
  return ok && stage.scrollHeight <= stage.clientHeight + 1 && (!abs || abs.scrollHeight <= abs.clientHeight + 1);
}

export function fitStage(stage) {
  if (!stage.offsetParent) return;
  const on = document.documentElement.classList.contains('ff-phone') && stage._key !== 'done';
  stage.classList.toggle('fit', on);
  if (!on) return;
  stage.style.setProperty('--head', stage.getBoundingClientRect().top + 14 + 'px');
  const abs = [...stage.children].find((s) => s.querySelector('.ring, .seats, .drawlayout, .groups')) || null;
  for (const s of stage.children) s.classList.toggle('abs', s === abs);
  stage.classList.toggle('solo', !abs);
  for (let lvl = 0; lvl < 9; lvl++) if (fitAt(stage, abs, lvl)) break;
  const log = logOf(stage);
  if (!log?.firstElementChild) return;
  const inner = abs?.querySelector('.seats, .ring');
  const land = document.documentElement.classList.contains('ff-land');
  const box = stage.getBoundingClientRect();
  const low = Math.max(box.top, ...[...stage.children].filter((s) => s !== abs && s.offsetHeight).map((s) => s.getBoundingClientRect().bottom));
  let spare = 0;
  if (!abs || land) spare = box.bottom - low - 16;
  else if (inner?.classList.contains('ring')) spare = abs.clientHeight - Math.min(420, abs.clientWidth * 1.02);
  else if (inner) spare = abs.getBoundingClientRect().bottom - inner.getBoundingClientRect().bottom - 8;
  if (spare < 90) return;
  log.hidden = false;
  log.style.maxHeight = Math.floor(spare - 10) + 'px';
  if (!land && inner?.classList.contains('ring')) fitRing(inner);
}

export function watchStage(stage) {
  const run = () => fitStage(stage);
  new MutationObserver(run).observe(stage, { childList: true, subtree: true });
  new ResizeObserver(run).observe(stage);
  document.fonts?.ready.then(run);
}

export function seatNo(g, id) {
  const i = g.ids.indexOf(id);
  return i < 0 ? '' : i + 1;
}
