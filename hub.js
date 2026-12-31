import './shared/keys.js';
import { initFeedback } from './shared/feedback.js';
import { initPwa } from './shared/pwa.js';
import { RELAY_BASE } from './shared/relay.js';
import { t, addStrings, getLang, toggleLang, onLang, applyI18n, L } from './shared/i18n.js';
import { note, sheet, ui } from './shared/paper.js';
import './shared/ff.js';
import { ic } from './shared/icons.js';
import { initToy, fxSettings, floatTools } from './shared/fxmenu.js';
import { initAudio } from './shared/audio.js';
import { backCard } from './shared/seat.js';

initAudio({ game: 'hub', keys: ['slam', 'woosh1'] });

export const GAMES = [
  { id: 'red-wire', cat: 'break', name: { zh: '剪红线', en: 'Red Wire' }, players: '2–40', mins: '7', tags: ['big', 'voice', 'quick', 'room'], color: '#a11d22', out: '2027-01-01', mood: { zh: '红的！不对，另一根红的！', en: 'The red one! No, the other red one!' }, desc: { zh: '一个人看得到炸弹，其他人手里只有说明书。靠嘴巴，把它拆了。', en: 'One of you sees the bomb. Everyone else holds a page of the manual. Talk fast.' } },
  { id: 'rummy-tiles', cat: 'board', name: { zh: '数字拼桌', en: 'Rummy Tiles' }, players: '2–40', mins: '10–20', tags: ['big', 'voice', 'quick', 'room'], color: '#0f6a70', out: '2027-01-01', mood: { zh: '等等，我能拆这一组', en: 'Wait, I can break that one up' }, desc: { zh: '凑顺子、凑同号，桌上的牌随便拆随便拼。先把手里的出完就赢。', en: 'Build runs and groups, then pull the whole table apart to fit one more tile. Empty your rack to win.' } },
  { id: 'plate-pass', cat: 'board', name: { zh: '回转寿司', en: 'Plate Pass' }, players: '2–40', mins: '5', tags: ['big', 'voice', 'quick', 'room'], color: '#b0452a', out: '2026-12-31', mood: { zh: '别拿走我那盘！', en: 'Hands off my plate!' }, desc: { zh: '每人拿一盘，剩下的转给下一位。凑对子、凑三盘、抢手卷。', en: 'Take one plate, pass the rest along the belt. Collect pairs, threes and the most rolls.' } },
  { id: 'liars-dice', cat: 'board', name: { zh: '吹牛', en: 'Liar’s Dice' }, players: '2–40', mins: '3–10', tags: ['big', 'voice', 'quick', 'room'], color: '#175c3c', out: '2026-12-31', mood: { zh: '七个四？你骗谁', en: 'Seven fours? Sure.' }, desc: { zh: '盅里五颗骰，只有自己看得见。往上叫，或者喊开。输的少一颗。', en: 'Five dice only you can see. Raise the claim or call the liar. The loser drops a die.' } },
  { id: 'room-fleet', cat: 'board', name: { zh: '全场海战', en: 'Room Fleet' }, players: '2–40', mins: '4', tags: ['big', 'voice', 'quick', 'room'], color: '#1a4a6e', out: '2026-12-31', mood: { zh: '全体开火！', en: 'Everybody, fire!' }, desc: { zh: '全场的船都藏在同一片海里。每回合一起开火，沉了还能放水雷。', en: 'Every fleet hides in one sea. All shots land together, and sunk players come back as mine-laying ghosts.' } },
  { id: 'block-grab', cat: 'board', name: { zh: '抢地盘', en: 'Block Grab' }, players: '2–40', mins: '5–8', tags: ['big', 'voice', 'quick', 'room'], color: '#1f3f9a', out: '2026-12-31', mood: { zh: '这块地，我先占了', en: 'That corner is mine' }, desc: { zh: '同色的方块只能角碰角。大家一起放，最后谁占的地最多。', en: 'Your blocks may only touch at the corners. Everyone places at once, and the most ground wins.' } },
  { id: 'snap-bell', cat: 'break', name: { zh: '抢铃', en: 'Snap Bell' }, players: '2–40', mins: '4', tags: ['big', 'voice', 'quick', 'room'], color: '#a32222', out: '2026-12-30', mood: { zh: '五个！快按！', en: 'Five! Hit it!' }, desc: { zh: '桌上同一种水果刚好五个，马上按铃。按错要赔牌。网速慢也公平。', en: 'Exactly five of one fruit? Hit the bell. A wrong bell costs you cards. Fair on slow connections too.' } },
  { id: 'lift-panic', cat: 'break', name: { zh: '电梯惊魂', en: 'Lift Panic' }, players: '3–40', mins: '5', tags: ['big', 'voice', 'quick', 'room'], color: '#7a3412', out: '2026-12-30', mood: { zh: '再上一层就下？', en: 'One more floor?' }, desc: { zh: '楼层越高，东西越多。同一种警报响两次，电梯就掉下去。', en: 'Loot gets better as the lift climbs. The second identical warning drops it.' } },
  { id: 'look-busy', cat: 'break', name: { zh: '摸鱼大师', en: 'Look Busy' }, players: '3–40', mins: '4', tags: ['big', 'voice', 'quick', 'room'], color: '#8a6a12', out: '2026-12-30', mood: { zh: '老板来了！', en: 'The boss is coming' }, desc: { zh: '每小时选一次：干活还是摸鱼。门一开，看看老板在不在。', en: 'Work or slack, once an hour. Then the door opens, and it might be the boss.' } },
  { id: 'velvet-case', cat: 'bluff', name: { zh: '丝绒谜案', en: 'The Velvet Case' }, players: '1–40', mins: '50', tags: ['big', 'voice', 'room'], color: '#6a2230', out: '2026-12-25', mood: { zh: '谁干的？', en: 'Who did it?' }, desc: { zh: '挑一个剧本，领一个角色。全程配音、有字幕、有记录。搜线索，对时间，指出凶手。', en: 'Pick a script and take a part. Every line is voiced, with subtitles and a log. Search rooms, check the times, name the killer.' } },
  { id: 'lanterns-out', cat: 'bluff', name: { zh: '灯灭时分', en: 'Lanterns Out' }, players: '5–40', mins: '20–40', tags: ['big', 'voice', 'room'], color: '#123c47', out: '2026-12-25', mood: { zh: '潮就坐在你们中间', en: 'One of you came up out of the water' }, desc: { zh: '人人有身份，夜里一起行动，白天说话投票。说书人自动主持，灯灭了也还能玩。', en: 'Everyone has a secret role and a job each night. By day you talk, whisper and vote. The storyteller runs itself, and the dead keep playing.' } },
  { id: 'black-ledger', cat: 'bluff', name: { zh: '黑账本', en: 'Black Ledger' }, players: '5–40', mins: '15–30', tags: ['big', 'voice', 'room'], color: '#2b3166', out: '2026-12-25', mood: { zh: '这车货里有内鬼', en: 'Somebody on this crew is lying' }, desc: { zh: '一晚上五趟货，跑腿里混着内鬼。派谁去，大家投票。货丢了，查账。', en: 'Five deliveries in one night, and some of the crew are moles. Pick who goes, vote on it, and count what comes back.' } },
  { id: 'loaded-favours', cat: 'bluff', name: { zh: '人情债', en: 'Loaded Favours' }, players: '2–40', mins: '10–25', tags: ['big', 'voice', 'quick'], color: '#55581f', out: '2026-12-25', mood: { zh: '说你是谁，你就是谁', en: 'Say it like you mean it' }, desc: { zh: '两张底牌，几枚金币。嘴上说自己是谁都行，就怕有人不信。', en: 'Two hidden cards and a few coins. Claim to be anyone, and hope nobody calls you out.' } },
  { id: 'red-eye', cat: 'board', name: { zh: '红眼航班', en: 'Red-Eye Rally' }, players: '2–40', mins: '5–15', tags: ['big', 'voice', 'quick'], color: '#1c2f63', out: '2026-12-25', mood: { zh: '先飞回家就赢', en: 'First home wins' }, desc: { zh: '飞行棋夜航版：跳格、飞线、撞机，还有会变的天气。经典飞行棋和 Ludo 规则也有。', en: 'Flying chess at night: jumps, flights, bumps and changing weather. Classic Flying Chess and Ludo rules included.' } },
  { id: 'big-two', cat: 'cards', name: { zh: '大二会馆', en: 'Deuce Parlour' }, players: '2–40', mins: '15', tags: ['big', 'voice', 'zh'], color: '#6d1a27', out: '2026-12-25', mood: { zh: '锄大地，2 最大', en: 'Big Two, twos rule' }, desc: { zh: '锄大地（大老二）：内地、香港、台湾打法任选。先把牌出完的人赢，垫底的人给下一局加规矩。', en: 'Big Two with Mainland, Hong Kong or Taiwan rules. Empty your hand first; last place adds a rule to the next deal.' } },
  { id: 'one-left', cat: 'cards', name: { zh: '最后一张', en: 'One Left!' }, players: '2–40', mins: '10–30', tags: ['big', 'voice', 'quick'], color: '#8e1f23', mood: { zh: '同色同数，出完就赢', en: 'Match it, lose the hand' }, desc: { zh: '17 种玩法：经典、翻面、无情、发射器、全万能……官方规则或者平时玩法（+2 叠加、同点数一起出）。', en: '17 editions: Classic, Flip Side, Merciless, Launcher, All Wild and more. Official rules or house rules (stacking, same-value combos).' } },
  { id: 'undercover', cat: 'bluff', name: { zh: '谁是卧底', en: 'Undercover' }, players: '3–40', mins: '10–20', tags: ['big', 'voice', 'zh', 'room', 'quick'], color: '#7a1f22', out: '2026-12-29', mood: { zh: '有人拿的词不一样', en: 'Someone has a different word' }, desc: { zh: '每人一个词，只有卧底的不一样。轮流描述，投票抓人。线上、当面、一部手机传着玩都行。', en: 'Everyone gets a word, but the undercover’s is different. Describe it, then vote. Play online, in person or on one phone.' } },
  { id: 'draw-and-guess', cat: 'party', name: { zh: '你画我猜', en: 'Draw & Guess' }, players: '2–40', mins: '10–20', tags: ['big', 'voice', 'zh', 'room', 'quick'], color: '#1f4c7a', out: '2026-12-29', mood: { zh: '画得越烂越好笑', en: 'Bad drawings welcome' }, desc: { zh: '一个人画，其他人抢着猜。猜得越快，分越高。', en: 'One player draws and the rest race to guess. Faster guesses score more.' } },
  { id: 'number-bomb', cat: 'party', name: { zh: '数字炸弹', en: 'Number Bomb' }, players: '2–40', mins: '5–10', tags: ['big', 'voice', 'zh', 'room', 'quick'], color: '#a8480f', out: '2026-12-29', mood: { zh: '别踩中那个数字', en: 'Don’t say the number' }, desc: { zh: '轮流报数，范围越收越紧，谁踩中谁爆。一部手机也能玩。', en: 'Call a number and watch the range close in. Whoever hits it blows up. One phone is enough.' } },
  { id: 'truth-or-dare', cat: 'party', name: { zh: '真心话大冒险', en: 'Truth or Dare' }, players: '2–40', mins: '10–30', tags: ['big', 'voice', 'zh', 'room'], color: '#7a2150', out: '2026-12-29', mood: { zh: '要么说，要么做', en: 'Say it, or do it' }, desc: { zh: '瓶子指到谁，谁就选：说真话，还是大冒险。题目可以自己出，也可以抽卡。', en: 'The bottle picks someone. They choose truth or dare. Write your own or draw a card.' } },
  { id: 'werewolf', cat: 'bluff', name: { zh: '狼人杀', en: 'Werewolf' }, players: '6–40', mins: '20–60', tags: ['big', 'voice', 'zh', 'room'], color: '#6e1418', out: '2026-12-29', mood: { zh: '天黑请闭眼', en: 'Close your eyes' }, desc: { zh: '狼人夜里动手，好人白天投票。法官有语音，自动主持。', en: 'Wolves strike at night and the village votes by day. A voiced judge runs the whole game.' } },
  { id: 'mahjong', cat: 'board', name: { zh: '麻将', en: 'Mahjong' }, players: '2–40', mins: '15–60', tags: ['big', 'voice', 'zh', 'room'], color: '#17694c', mood: { zh: '经典麻将，三种打法', en: 'Three classic rule sets' }, desc: { zh: '马来西亚、港式、台湾十六张，房间人多就自动分桌；还有 40 人一起抢牌的全场同摸。', en: 'Malaysian, Hong Kong and Taiwan 16-tile. Big rooms split into tables, or everyone races in Room Rush.' } },
  { id: 'landlords', cat: 'board', name: { zh: '大地主', en: 'Landlords' }, players: '2–32', mins: '30–60', tags: ['big', 'voice'], color: '#1b3a6b', mood: { zh: '买下整条天际线', en: 'Own the skyline' }, desc: { zh: '掷骰子买下世界城市，盖摩天楼，让朋友破产。', en: 'Roll, buy world cities, build skyscrapers and bankrupt your friends.' } },
  { id: 'meowltdown', cat: 'cards', name: { zh: '喵爆实验室', en: 'Meow-ltdown' }, players: '2–40', mins: '10–20', tags: ['big', 'voice', 'quick'], color: '#3f7a34', mood: { zh: '别抽到熔毁', en: 'Don’t set it off' }, desc: { zh: '反应堆正在失控。轮流抽卡，谁抽到熔毁，谁就出局。', en: 'The reactor is failing. Take turns drawing until somebody pulls the Meltdown.' } },
  { id: 'tunnel-traitors', cat: 'bluff', name: { zh: '矿道叛徒', en: 'Tunnel Traitors' }, players: '3–32', mins: '20–40', tags: ['big', 'voice'], color: '#a85a1c', mood: { zh: '你们中间有内鬼', en: 'One of you is lying' }, desc: { zh: '大家一起挖金矿，叛徒却偷偷弄塌矿道。', en: 'Dig toward the gold together while traitors quietly cave the tunnels in.' } },
  { id: 'deal-rush', cat: 'cards', name: { zh: '抢地契', en: 'Deal Rush' }, players: '2–32', mins: '15–30', tags: ['big', 'quick'], color: '#1c7a86', mood: { zh: '抢过来就是你的', en: 'Take it from them' }, desc: { zh: '大地主的卡牌版：存钱、集齐城市、收租、抢走朋友的好牌。', en: 'The fast card spin-off of Landlords: bank cash, collect city sets, steal deals.' } },
  { id: 'mean-meme-card-club', cat: 'party', name: { zh: '毒舌卡牌', en: 'Mean Meme Card Club' }, players: '3–50', mins: '15–45', tags: ['big', 'zh', 'quick'], color: '#b5281f', mood: { zh: '填空，越毒越好', en: 'Fill in the worst blank' }, desc: { zh: '一个裁判一道题，大家出最毒的牌，看谁最好笑。', en: 'One judge, one prompt, everyone plays their worst card.' } },
];

const CATS = ['break', 'bluff', 'party', 'cards', 'board'];
const FILTERS = ['all', ...CATS, 'quick', 'room'];
let filter = 'all';
let query = '';
const codeIn = document.getElementById('code');
const findIn = document.getElementById('find');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (id) => `${id}/icons/icon-192.png`;
const art = (id) => `${id}/art/hero.webp`;

function recent() {
  try { return (JSON.parse(localStorage.getItem('lc-recent') || '[]') || []).filter((id) => GAMES.some((g) => g.id === id)).slice(0, 5); } catch { return []; }
}
function remember(id) {
  try { localStorage.setItem('lc-recent', JSON.stringify([id, ...recent().filter((x) => x !== id)].slice(0, 6))); } catch { /* storage unavailable */ }
}

const isNew = (g) => !!g.out && Date.now() - Date.parse(`${g.out}T00:00:00+08:00`) < 7 * 864e5;
const poster = (g, i, small) => `<a class="poster ${isNew(g) && !small ? 'new' : ''}" data-new="${t('new')}" href="${g.id}/" data-go="${g.id}" style="--i:${i}">
  <span class="p-art"><img src="${art(g.id)}" alt="" width="768" height="1024" loading="${small ? 'eager' : 'lazy'}" decoding="async">${small ? '' : `<span class="p-desc">${esc(L(g.desc))}</span>`}</span>
  <b>${esc(L(g.name))}</b><small>${esc(L(g.mood))}</small>${small ? '' : `<small class="p-facts"><span>${ic('people')}${g.players}</span><span>${ic('clock')}${g.mins}${t('minShort')}</span></small>`}</a>`;
const shelf = (title, list, cat) => `<section class="shelf"><div class="sh-h"><h2>${esc(title)}</h2>${cat === 'break' ? `<p>${t('breakSub')}</p><button class="lc-btn ghost" data-act="surprise">${ic('dice')}${t('surprise')}</button>` : ''}</div><div class="posters">${list.map((g, i) => poster(g, i)).join('')}</div></section>`;

function picks() {
  const rec = recent().map((id) => GAMES.find((g) => g.id === id));
  const rest = GAMES.filter((g) => !rec.includes(g));
  const k = Math.floor(Date.now() / 864e5) % rest.length;
  return { rec: rec.length, list: [...rec, ...rest.slice(k), ...rest.slice(0, k)].slice(0, 8) };
}
function render() {
  applyI18n();
  document.getElementById('langBtn').textContent = getLang() === 'zh' ? 'EN' : '中文';
  document.querySelector('[data-act=settings]').setAttribute('aria-label', t('settings'));
  document.title = getLang() === 'zh' ? '夜来客 The Latecomers' : 'The Latecomers';
  codeIn.placeholder = t('codePh');
  const p = picks();
  document.getElementById('picksT').textContent = t(p.rec ? 'recent' : 'tonight');
  document.querySelector('.h-picks').classList.toggle('fresh', !p.rec);
  document.getElementById('picks').innerHTML = p.list.map((g, i) => poster(g, i, true)).join('');
  document.getElementById('filters').innerHTML = FILTERS.map((k) => `<button class="lc-chip ${filter === k ? 'on' : ''}" data-filter="${k}" aria-pressed="${filter === k}">${t('f_' + k)}</button>`).join('');
  document.getElementById('findIc').innerHTML = ic('search');
  findIn.placeholder = t('find');
  findIn.setAttribute('aria-label', t('find'));
  renderShelves();
  document.getElementById('howSteps').innerHTML = [1, 2, 3].map((i) => `<li><b>${t('how' + i)}</b> ${t('howd' + i)}</li>`).join('');
}
function renderShelves() {
  const q = query.trim().toLowerCase();
  const hit = (g) => !q || [g.name, g.mood, g.desc].some((x) => `${x.zh} ${x.en}`.toLowerCase().includes(q));
  const list = GAMES.filter((g) => hit(g) && (filter === 'all' || g.cat === filter || g.tags.includes(filter)));
  document.getElementById('shelves').innerHTML = !list.length ? `<p class="none">${t('noGame')}</p>`
    : filter === 'all' && !q ? CATS.map((c) => shelf(t('f_' + c), list.filter((g) => g.cat === c), c)).join('')
      : shelf(filter === 'all' ? t('found') : t('f_' + filter), list, filter);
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
  const s = sheet(`<h2>${t('whichGame')}</h2><p>${t(offline ? 'whichGameOff' : 'whichGameSub', { code })}</p><div class="pick-games">${GAMES.map((g) => `<button data-pick="${g.id}"><img src="${icon(g.id)}" alt="" width="34" height="34">${esc(L(g.name))}</button>`).join('')}</div><div class="sheet-foot"><button class="lc-btn ghost small" data-close>${t('cancel')}</button></div>`);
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
codeIn.addEventListener('input', () => {
  const v = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (v !== codeIn.value) codeIn.value = v;
});

findIn.addEventListener('input', () => { query = findIn.value; renderShelves(); });

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) { remember(go.dataset.go); ui('peel'); return; }
  const f = e.target.closest('[data-filter]');
  if (f) { filter = f.dataset.filter; ui('tap'); render(); return; }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  if (a.dataset.act === 'lang') { ui('rustle'); toggleLang(); }
  if (a.dataset.act === 'settings') openSettings();
  if (a.dataset.act === 'surprise') surprise();
});

function surprise() {
  const pool = GAMES.filter((g) => g.cat === 'break' || parseInt(g.mins, 10) <= 12);
  let last = null;
  let timer = 0;
  const s = sheet(`<h2>${t('surprise')}</h2><div class="spin"><a class="spin-a" data-go=""><img alt="" width="768" height="1024"><b></b><small></small></a></div><div class="sheet-foot spin-f"><button class="lc-btn ghost" data-spin>${ic('dice')}${t('another')}</button><a class="lc-btn primary" data-go="">${t('playIt')}</a></div>`);
  const show = (g) => {
    s.el.querySelector('img').src = art(g.id);
    s.el.querySelector('.spin-a b').textContent = L(g.name);
    s.el.querySelector('.spin-a small').textContent = `${L(g.mood)} · ${g.players} · ${g.mins}${t('minShort')}`;
    s.el.querySelectorAll('[data-go]').forEach((a) => { a.href = `${g.id}/`; a.dataset.go = g.id; });
  };
  const spin = () => {
    clearTimeout(timer);
    const picks = pool.filter((g) => g !== last);
    last = picks[Math.floor(Math.random() * picks.length)];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = still ? 9 : 0;
    const box = s.el.querySelector('.spin');
    const step = () => {
      if (!box.isConnected) return;
      const end = i >= 9;
      show(end ? last : pool[Math.floor(Math.random() * pool.length)]);
      box.classList.toggle('done', end);
      ui(end ? 'stamp' : 'tap');
      if (!still) box.animate([{ scale: end ? 1.12 : 0.97 }, { scale: 1 }], { duration: end ? 320 : 90 });
      if (!end) { i++; timer = setTimeout(step, 60 + i * i * 4); }
    };
    step();
  };
  s.el.addEventListener('click', (e) => { if (e.target.closest('[data-spin]')) spin(); });
  spin();
}

function openSettings() {
  const body = () => {
    return `<h2>${t('settings')}</h2>
    <div class="set-list">${fxSettings()}
      <button class="lc-btn ghost wide" data-s="lang">${ic('globe')}${t('language')}: ${getLang() === 'zh' ? '中文' : 'English'}</button>
    </div><div class="sheet-foot"><button class="lc-btn primary small" data-close>${t('done')}</button></div>`;
  };
  const s = sheet(body());
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    ui('tap');
    if (b.dataset.s === 'lang') toggleLang();
    const k = b.dataset.s;
    s.el.innerHTML = body();
    s.el.querySelector('[data-close]').addEventListener('click', s.close);
    s.el.querySelector(`[data-s="${k}"]`).focus();
  });
}

addStrings({
  zh: {
    joinLabel: '房间号',
    heroTitle: '夜深了，好戏才开场',
    heroSub: '开个房间，把房号发给朋友。手机或电脑打开就能玩，免下载，2–50 人。',
    join: '入座',
    recent: '再玩一次',
    new: '新',
    minShort: '分钟',
    f_all: '全部',
    f_break: '茶歇时间', breakSub: '五分钟一局，不用学规则。', surprise: '帮我选一个', another: '换一个', playIt: '就玩这个',
    f_quick: '15 分钟内',
    f_room: '面对面',
    howTitle: '怎么玩？三步就好',
    how1: '选游戏，开房间。',
    howd1: '不用下载，不用注册。',
    how2: '把房间号或链接发到群里。',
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
    on: '开',
    off: '关',
    codePh: '房间号',
    tonight: '今晚上演',
    f_bluff: '推理与嘴炮',
    f_party: '派对与问答',
    f_cards: '纸牌',
    f_board: '棋盘与麻将',
    find: '找游戏',
    found: '找到的游戏',
    noGame: '没有找到这个游戏，换个词试试。',
    done: '完成',
  },
  en: {
    joinLabel: 'Room code',
    heroTitle: 'The night starts late',
    heroSub: 'Open a room and send the code to your friends. It plays in the browser, 2 to 50 people, nothing to download.',
    join: 'Take a seat',
    recent: 'Play again',
    new: 'New',
    minShort: 'm',
    f_all: 'All games',
    f_break: 'Tea Break', breakSub: 'Five minutes each, almost nothing to learn.', surprise: 'Surprise me', another: 'Another one', playIt: 'Play this',
    f_quick: 'Under 15 min',
    f_room: 'In person',
    howTitle: 'How it works: three steps',
    how1: 'Pick a game and host a room.',
    howd1: 'No download, no sign-up.',
    how2: 'Send the code or link to your group chat.',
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
    on: 'On',
    off: 'Off',
    codePh: 'Room code',
    tonight: 'On tonight',
    f_bluff: 'Bluff and mystery',
    f_party: 'Party and quiz',
    f_cards: 'Cards',
    f_board: 'Board and tiles',
    find: 'Find a game',
    found: 'Found',
    noGame: 'No game matches that. Try another word.',
    done: 'Done',
  },
});

onLang(render);
render();
document.querySelector('[data-act=settings]').innerHTML = ic('gear');
initToy('hub', { root: '', ask: () => true });
floatTools(document.getElementById('langBtn'), document.querySelector('.h-tools [data-act="settings"]'), openSettings);
initFeedback({ game: 'hub', always: true });
initPwa({ toast: (m) => note(m) });

const showBack = () => backCard(document.getElementById('hubBack'), { name: (id) => L(GAMES.find((g) => g.id === id)?.name || '') });
showBack();
onLang(showBack);
addEventListener('pageshow', (e) => { if (e.persisted) showBack(); });
