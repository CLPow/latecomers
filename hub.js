import { initFeedback } from './shared/feedback.js';
import { initPwa } from './shared/pwa.js';
import { RELAY_BASE } from './shared/relay.js';
import { t, addStrings, getLang, toggleLang, onLang, applyI18n, L } from './shared/i18n.js';
import { tilt, note, sheet, ui } from './shared/paper.js';
import './shared/ff.js';
import { ic } from './shared/icons.js';
import { initToy, fxSettings } from './shared/fxmenu.js';
import { initAudio } from './shared/audio.js';
import { burst, wave } from './shared/juice.js';

initAudio({ game: 'hub', keys: ['slam', 'woosh1'] });

export const GAMES = [
  { id: 'velvet-case', name: { zh: '丝绒谜案', en: 'The Velvet Case' }, players: '2–40', mins: '50', tags: ['big', 'voice', 'room'], color: '#6a2230', isNew: true, mood: { zh: '有声剧本杀', en: 'Voiced murder mystery' }, desc: { zh: '挑一个剧本，领一个角色。全程配音、有字幕、有记录。搜线索，对时间，指出凶手。', en: 'Pick a script and take a part. Every line is voiced, with subtitles and a log. Search rooms, check the times, name the killer.' } },
  { id: 'wild-heart', name: { zh: '红心会馆', en: 'Wild Heart Club' }, players: '1–40', mins: '20', tags: ['big', 'voice', 'room'], color: '#5a1840', isNew: true, mood: { zh: '掼蛋，两两搭档', en: 'Guandan in pairs' }, desc: { zh: '两副牌的掼蛋：和对家搭档升级，红心级牌百搭，炸弹满天飞。三局快打，或从 2 打到 A。', en: 'China’s big partner card game. Climb levels with your partner, bend the wild heart and throw bombs. Three quick deals or the full climb to A.' } },
  { id: 'cellar-list', name: { zh: '暗窖', en: 'The Cellar List' }, players: '2–40', mins: '15', tags: ['big', 'voice', 'room', 'quick'], color: '#33451f', isNew: true, mood: { zh: '一个词，一个数字', en: 'One word, one number' }, desc: { zh: '两队猜词：出题人给一个词和一个数字，队友投票找酒，翻到坏酒立刻输。也能全员合作。', en: 'Two teams, one-word clues. Vote for your bottles and stay off the corked one. Co-op too.' } },
  { id: 'red-eye', name: { zh: '红眼航班', en: 'Red-Eye Rally' }, players: '2–40', mins: '10–15', tags: ['big', 'voice', 'quick'], color: '#1c2f63', isNew: true, mood: { zh: '起飞、撞机、回家', en: 'Take off, bump, get home' }, desc: { zh: '飞行棋夜航版：跳格、飞线、撞机，还有会变的天气。经典飞行棋和 Ludo 规则也有。', en: 'Flying chess at night: jumps, flights, bumps and changing weather. Classic Flying Chess and Ludo rules included.' } },
  { id: 'big-two', name: { zh: '大二会馆', en: 'Deuce Parlour' }, players: '2–40', mins: '15', tags: ['big', 'voice', 'zh'], color: '#6d1a27', isNew: true, mood: { zh: '2 最大', en: 'Twos rule' }, desc: { zh: '锄大地（大老二）：内地、香港、台湾打法任选。先把牌出完的人赢，垫底的人给下一局加规矩。', en: 'Big Two with Mainland, Hong Kong or Taiwan rules. Empty your hand first; last place adds a rule to the next deal.' } },
  { id: 'know-it-all', name: { zh: '百晓之夜', en: 'Know-It-All Night' }, players: '1–40', mins: '10', tags: ['big', 'voice', 'quick'], color: '#26345c', isNew: true, mood: { zh: '你确定？', en: 'Are you sure?' }, desc: { zh: '四盏灯，只有一盏亮到最后。答题、猜数字、下注，还能押朋友答对。', en: 'Four lamps, and only one stays lit. Answer, guess numbers, bet, and back a friend to be right.' } },
  { id: 'fine-tuning', name: { zh: '心有分寸', en: 'Fine Tuning' }, players: '2–40', mins: '12', tags: ['big', 'voice', 'quick'], color: '#1f7a4a', isNew: true, mood: { zh: '你懂我吗', en: 'Read their mind' }, desc: { zh: '一个人看到靶心，只能给一句提示。所有人各自拧旋钮，然后一起揭晓谁最懂对方。', en: 'One player sees the target and gives a single clue. Everyone sets a dial in secret, then the cover opens.' } },
  { id: 'one-left', name: { zh: '最后一张', en: 'One Left!' }, players: '2–40', mins: '10–30', tags: ['big', 'voice', 'quick'], color: '#8e1f23', isNew: true, mood: { zh: '出完就赢', en: 'Empty your hand' }, desc: { zh: '17 种玩法：经典、翻面、无情、发射器、全万能……官方规则或者平时玩法（+2 叠加、同点数一起出、抢出）。', en: '17 editions: Classic, Flip Side, Merciless, Launcher, All Wild and more. Official rules or house rules (stacking, same-value combos, jump-in).' } },
  { id: 'hi-fan-tian', name: { zh: '嗨翻天', en: 'Hi Fan Tian' }, players: '2–40', mins: '10–60', tags: ['big', 'voice', 'zh', 'room', 'quick'], color: '#7c1218', isNew: true, mood: { zh: '派对合集', en: 'Party box' }, desc: { zh: '一个房间玩一整晚：谁是卧底、你画我猜、数字炸弹、真心话大冒险、心有灵犀、狼人杀。', en: 'One room, a whole night: Undercover, Draw & Guess, Number Bomb, Truth or Dare, Mind Meld and Werewolf.' } },
  { id: 'mahjong', name: { zh: '麻将', en: 'Mahjong' }, players: '2–40', mins: '15–60', tags: ['big', 'voice', 'zh', 'room'], color: '#17694c', isNew: true, mood: { zh: '经典麻将', en: 'Classic mahjong' }, desc: { zh: '马来西亚、港式、台湾十六张，房间人多就自动分桌；还有 40 人一起抢牌的全场同摸。', en: 'Malaysian, Hong Kong and Taiwan 16-tile. Big rooms split into tables, or everyone races in Room Rush.' } },
  { id: 'landlords', name: { zh: '大地主', en: 'Landlords' }, players: '2–32', mins: '30–60', tags: ['big', 'voice'], color: '#1b3a6b', mood: { zh: '买地盖楼', en: 'Property trading' }, desc: { zh: '掷骰子买下世界城市，盖摩天楼，让朋友破产。', en: 'Roll, buy world cities, build skyscrapers and bankrupt your friends.' } },
  { id: 'meowltdown', name: { zh: '喵爆实验室', en: 'Meow-ltdown' }, players: '2–40', mins: '10–20', tags: ['big', 'voice', 'quick'], color: '#3f7a34', mood: { zh: '抽卡别爆', en: 'Push your luck' }, desc: { zh: '反应堆正在失控。轮流抽卡，谁抽到熔毁，谁就出局。', en: 'The reactor is failing. Take turns drawing until somebody pulls the Meltdown.' } },
  { id: 'tunnel-traitors', name: { zh: '矿道叛徒', en: 'Tunnel Traitors' }, players: '3–32', mins: '20–40', tags: ['big', 'voice'], color: '#a85a1c', mood: { zh: '找出内鬼', en: 'Hidden traitors' }, desc: { zh: '大家一起挖金矿，叛徒却偷偷弄塌矿道。', en: 'Dig toward the gold together while traitors quietly cave the tunnels in.' } },
  { id: 'deal-rush', name: { zh: '抢地契', en: 'Deal Rush' }, players: '2–32', mins: '15–30', tags: ['big', 'quick'], color: '#b07f24', mood: { zh: '集齐城市', en: 'Set collecting' }, desc: { zh: '大地主的卡牌版：存钱、集齐城市、收租、抢走朋友的好牌。', en: 'The fast card spin-off of Landlords: bank cash, collect city sets, steal deals.' } },
  { id: 'mean-meme-card-club', name: { zh: '毒舌卡牌', en: 'Mean Meme Card Club' }, players: '3–50', mins: '15–45', tags: ['big', 'zh', 'quick'], color: '#b5281f', mood: { zh: '填空搞笑', en: 'Fill in the blank' }, desc: { zh: '一个裁判一道题，大家出最毒的牌，看谁最好笑。', en: 'One judge, one prompt, everyone plays their worst card.' } },
];

const FILTERS = [['all', 'dice'], ['big', 'people'], ['voice', 'mic'], ['quick', 'bolt'], ['room', 'house'], ['zh', 'globe']];
let filter = 'all';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (id) => `${id}/icons/icon-192.png`;
const art = (id) => `${id}/art/hero.webp`;

function recent() {
  try { return (JSON.parse(localStorage.getItem('pp-recent') || '[]') || []).filter((id) => GAMES.some((g) => g.id === id)).slice(0, 5); } catch { return []; }
}
function remember(id) {
  try { localStorage.setItem('pp-recent', JSON.stringify([id, ...recent().filter((x) => x !== id)].slice(0, 6))); } catch { /* storage unavailable */ }
}

function render() {
  applyI18n();
  document.getElementById('langBtn').textContent = getLang() === 'zh' ? 'EN' : '中文';
  document.querySelector('[data-act=settings]').setAttribute('aria-label', t('settings'));
  document.title = getLang() === 'zh' ? 'Party Pit 派对坑' : 'Party Pit';
  renderFeatured();
  document.getElementById('stats').innerHTML = [['dice', t('st_games', { n: GAMES.length })], ['people', t('st_players')], ['phone', t('st_free')]].map(([i, x]) => `<span>${ic(i)}${esc(x)}</span>`).join('');
  const rec = recent();
  document.getElementById('recentWrap').hidden = !rec.length;
  document.getElementById('recent').innerHTML = rec.map((id) => { const g = GAMES.find((x) => x.id === id); return `<a href="${id}/" data-go="${id}"><img src="${icon(id)}" alt="" width="34" height="34">${esc(L(g.name))}</a>`; }).join('');
  document.getElementById('filters').innerHTML = FILTERS.map(([k, icn]) => `<button class="pp-chip ${filter === k ? 'on' : ''}" data-filter="${k}" aria-pressed="${filter === k}">${ic(icn)}${t('f_' + k)}</button>`).join('');
  document.getElementById('board').innerHTML = GAMES.filter((g) => filter === 'all' || g.tags.includes(filter)).map((g, i) => `
    <a class="gcard ${g.isNew ? 'new' : ''}" data-new="${t('new')}" href="${g.id}/" data-go="${g.id}" style="--gc:${g.color};--i:${i}">
      <img class="ghero" src="${art(g.id)}" alt="" width="700" height="700" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async">
      <div class="meta"><b>${esc(L(g.name))}</b><p>${esc(L(g.desc))}</p>
        <div class="facts"><span>${ic('people')}${g.players}</span><span>${ic('clock')}${g.mins}${t('minShort')}</span></div></div>
      <span class="gplay">${ic('play', 'fill')}</span>
    </a>`).join('');
  document.getElementById('howSteps').innerHTML = [1, 2, 3].map((i) => `<li><b>${t('how' + i)}</b> ${t('howd' + i)}</li>`).join('');
}

let featIdx = (() => { const picks = GAMES.map((g, i) => (g.isNew ? i : -1)).filter((i) => i >= 0); return picks.length ? picks[Math.floor(Date.now() / 864e5) % picks.length] : 0; })();
let featTimer = 0;
function renderFeatured() {
  const f = GAMES[featIdx];
  const feat = document.getElementById('featured');
  feat.style.setProperty('--fc', f.color);
  feat.innerHTML = `<div class="art"><img src="${art(f.id)}" alt="" width="700" height="700"></div>
    <div class="f-body"><span class="kicker">${f.isNew ? t('featured') : t('spotlight')}</span><h2>${esc(L(f.name)).split(' ').map((w) => `<span>${w}</span>`).join(' ')}</h2><p>${esc(L(f.desc))}</p><div class="tags"><span>${ic('people')}${f.players}</span><span>${ic('clock')}${f.mins} ${t('min')}</span></div><a class="pp-btn primary big" href="${f.id}/" data-go="${f.id}">${ic('play', 'fill')}${t('hostRoom')}</a></div>
    <div class="f-nav">${GAMES.map((g, i) => `<button type="button" data-featto="${i}" class="${i === featIdx ? 'on' : ''}" aria-label="${esc(L(g.name))}" aria-current="${i === featIdx}"><img src="${icon(g.id)}" alt="" width="44" height="44"></button>`).join('')}</div>`;
  armFeatured();
}
function armFeatured() {
  clearTimeout(featTimer);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  featTimer = setTimeout(() => {
    const feat = document.getElementById('featured');
    if (feat.matches(':hover, :focus-within') || document.hidden) { armFeatured(); return; }
    featIdx = (featIdx + 1) % GAMES.length;
    renderFeatured();
  }, 7000);
}

let joining = false;
async function joinCode(code) {
  if (joining) return;
  joining = true;
  const btn = document.querySelector('#joinForm [type=submit]');
  btn.disabled = true;
  btn.textContent = '…';
  let game = null;
  let offline = false;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 6000);
  try {
    const r = await fetch(`${RELAY_BASE}/whichgame?code=${encodeURIComponent(code)}`, { mode: 'cors', signal: ac.signal });
    if (r.ok) game = (await r.json()).game;
    else offline = true;
  } catch { offline = true; }
  clearTimeout(timer);
  joining = false;
  btn.disabled = false;
  btn.textContent = t('join');
  if (game && GAMES.some((g) => g.id === game)) { remember(game); location.href = `${game}/?room=${code}`; return; }
  ui('pop');
  const s = sheet(`<h2>${t('whichGame')}</h2><p>${t(offline ? 'whichGameOff' : 'whichGameSub', { code })}</p><div class="pick-games">${GAMES.map((g) => `<button data-pick="${g.id}"><img src="${icon(g.id)}" alt="" width="34" height="34">${esc(L(g.name))}</button>`).join('')}</div><div class="sheet-foot"><button class="pp-btn ghost small" data-close>${t('cancel')}</button></div>`);
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    remember(b.dataset.pick);
    location.href = `${b.dataset.pick}/?room=${code}`;
  });
}


document.getElementById('joinForm').addEventListener('submit', (e) => {
  e.preventDefault();
  ui('stamp');
  const code = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (code.length !== 5) { note(t('codeBad')); ui('error'); codeIn.focus(); return; }
  codeIn.blur();
  joinCode(code);
});
const codeIn = document.getElementById('code');
codeIn.addEventListener('input', () => {
  const v = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (v !== codeIn.value) codeIn.value = v;
});

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) { remember(go.dataset.go); ui('peel'); return; }
  const fb = e.target.closest('[data-feat], [data-featto]');
  if (fb) { featIdx = fb.dataset.featto != null ? Number(fb.dataset.featto) : (featIdx + Number(fb.dataset.feat) + GAMES.length) % GAMES.length; ui('pop'); renderFeatured(); const a = document.querySelector('#featured .art'); burst(a, { n: 26, kinds: ['ember'], speed: 8, size: 5, life: 90, gravity: -0.03 }); return; }
  const f = e.target.closest('[data-filter]');
  if (f) { filter = f.dataset.filter; ui('tap'); render(); return; }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  if (a.dataset.act === 'lang') { ui('rustle'); toggleLang(); }
  if (a.dataset.act === 'settings') openSettings();
});

function openSettings() {
  const body = () => {
    const big = document.documentElement.classList.contains('pp-big');
    return `<h2>${t('settings')}</h2>
    <div class="set-list">${fxSettings()}
      <button class="pp-btn ghost wide" data-s="lang">${ic('globe')}${t('language')}: ${getLang() === 'zh' ? '中文' : 'English'}</button>
      <button class="pp-btn ghost wide" data-s="big" aria-pressed="${big}">${ic('eye')}${t('bigText')}: ${big ? t('on') : t('off')}</button>
    </div><div class="sheet-foot"><button class="pp-btn primary small" data-close>${t('done')}</button></div>`;
  };
  const s = sheet(body());
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    ui('tap');
    if (b.dataset.s === 'lang') toggleLang();
    if (b.dataset.s === 'big') {
      const on = !document.documentElement.classList.contains('pp-big');
      document.documentElement.classList.toggle('pp-big', on);
      try { localStorage.setItem('pp-big', on ? '1' : '0'); } catch { /* storage unavailable */ }
    }
    const k = b.dataset.s;
    s.el.innerHTML = body();
    s.el.querySelector('[data-close]').addEventListener('click', s.close);
    s.el.querySelector(`[data-s="${k}"]`).focus();
  });
}

addStrings({
  zh: {
    joinLabel: '朋友给了你房间号？在这里输入',
    heroTitle: '人齐了，开局。',
    heroSub: '骗人、下注、背叛朋友。手机或电脑打开就能玩，把房号丢进群里，几秒开局。',
    st_games: '{n} 款游戏',
    st_players: '2–50 人同场',
    st_free: '免下载免注册',
    spotlight: '推荐',
    join: '加入',
    featured: '新游戏',
    hostRoom: '开房间',
    recent: '再玩一次',
    allGames: '全部游戏',
    play: '开玩',
    new: '新',
    min: '分钟',
    minShort: '分钟',
    f_all: '全部',
    f_big: '大团体',
    f_voice: '语音',
    f_quick: '快速',
    f_room: '线下',
    f_zh: '中文',
    howTitle: '怎么玩？三步就好',
    how1: '选游戏，开房间。',
    howd1: '不用下载，不用注册。',
    how2: '把房间号或链接发到 WhatsApp。',
    howd2: '朋友用手机打开就能加入，最多 40 人。',
    how3: '开语音或面对面，开玩！',
    howd3: '每个游戏都支持线上、线下和混合玩法。',
    install: '安装到手机',
    privacy: '隐私政策',
    madeFor: '适合 18 岁以上的朋友聚会',
    whichGame: '这个房间是哪个游戏？',
    whichGameSub: '找不到房间 {code} 的游戏，请选择朋友在玩的游戏：',
    whichGameOff: '现在连不上服务器，查不到房间 {code}。请选择朋友在玩的游戏：',
    cancel: '取消',
    codeBad: '房间号是 5 个字母或数字',
    settings: '设置',
    language: '语言',
    bigText: '大字模式',
    on: '开',
    off: '关',
    done: '完成',
  },
  en: {
    joinLabel: 'Got a room code from a friend? Enter it here',
    heroTitle: 'Game night, for grown-ups',
    heroSub: 'Bluff, bet and betray your friends. Host a room, drop the code in your group chat, and start in seconds.',
    st_games: '{n} games',
    st_players: '2–50 players',
    st_free: 'No download, no sign-up',
    spotlight: 'Spotlight',
    join: 'Join',
    featured: 'New game',
    hostRoom: 'Host a room',
    recent: 'Play again',
    allGames: 'All games',
    play: 'Play',
    new: 'New',
    min: 'min',
    minShort: 'm',
    f_all: 'All',
    f_big: 'Big groups',
    f_voice: 'Voice',
    f_quick: 'Quick',
    f_room: 'In person',
    f_zh: 'Chinese',
    howTitle: 'How it works: three steps',
    how1: 'Pick a game and host a room.',
    howd1: 'No download, no sign-up.',
    how2: 'Share the code or link on WhatsApp.',
    howd2: 'Friends join from their phones, up to 40 players.',
    how3: 'Hop on a call or sit together and play!',
    howd3: 'Every game supports online, in-person and mixed play.',
    install: 'Install the app',
    privacy: 'Privacy',
    madeFor: 'Best with friends aged 18 and over',
    whichGame: 'Which game is this room?',
    whichGameSub: 'We couldn’t find room {code}. Pick the game your friends are playing:',
    whichGameOff: 'We can’t reach the server to look up room {code}. Pick the game your friends are playing:',
    cancel: 'Cancel',
    codeBad: 'Room codes are 5 letters or numbers',
    settings: 'Settings',
    language: 'Language',
    bigText: 'Large text',
    on: 'On',
    off: 'Off',
    done: 'Done',
  },
});

try { if (localStorage.getItem('pp-big') === '1') document.documentElement.classList.add('pp-big'); } catch { /* storage unavailable */ }
onLang(render);
render();
document.querySelector('[data-act=settings]').innerHTML = ic('gear');
initToy('hub', { root: '', ask: () => true });
initFeedback({ game: 'hub', always: true });
initPwa({ toast: (m) => note(m) });
