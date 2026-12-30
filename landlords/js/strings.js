import { addStrings, t, getLang } from '../../shared/i18n.js';
import { SPACES, GROUPS, FORTUNE, TREASURY } from './board.js';
import { BOT_NAMES } from './bot.js';

const zh = () => getLang() === 'zh';

const ZH_NAME = {
  Lagos: '拉各斯', Nairobi: '内罗毕', Cairo: '开罗',
  Lima: '利马', 'Bogotá': '波哥大', Santiago: '圣地亚哥', 'Buenos Aires': '布宜诺斯',
  Kathmandu: '加德满都', Dhaka: '达卡', Mumbai: '孟买', Delhi: '德里',
  Manila: '马尼拉', Jakarta: '雅加达', Bangkok: '曼谷',
  Istanbul: '伊斯坦布尔', Doha: '多哈', 'Abu Dhabi': '阿布扎比', Dubai: '迪拜',
  Warsaw: '华沙', Prague: '布拉格', Budapest: '布达佩斯', Vienna: '维也纳',
  Auckland: '奥克兰', Melbourne: '墨尔本', Sydney: '悉尼',
  Lisbon: '里斯本', Madrid: '马德里', Barcelona: '巴塞罗那', Rome: '罗马',
  Amsterdam: '阿姆斯特丹', Berlin: '柏林', Stockholm: '斯德哥尔摩', Copenhagen: '哥本哈根',
  Seoul: '首尔', 'Hong Kong': '香港', Tokyo: '东京',
  Toronto: '多伦多', 'Los Angeles': '洛杉矶', 'San Francisco': '旧金山', 'New York': '纽约',
  Singapore: '新加坡', Zurich: '苏黎世', Paris: '巴黎', London: '伦敦',
  'North Gate Airport': '北门机场', 'East Wind Airport': '东风机场', 'South Cross Airport': '南十字机场', 'West Bay Airport': '西湾机场',
  'Solar Grid': '太阳能电站', 'Aqua Works': '自来水厂', 'Income Tax': '所得税', 'Luxury Tax': '奢侈税',
  START: '起点', JAIL: '监狱', JACKPOT: '奖池', 'GO TO JAIL': '进监狱', Fortune: '命运卡', Treasury: '金库卡',
};
const EN_NAME = { START: 'Start', JAIL: 'Jail', JACKPOT: 'Jackpot', 'GO TO JAIL': 'Go to jail', Fortune: 'Fate card', Treasury: 'Vault card' };
const ZH_GROUP = ['非洲', '南美', '南亚', '东南亚', '中东', '中欧', '大洋洲', '南欧', '北欧', '东亚', '北美', '环球名城'];

export const nm = (name) => (zh() ? ZH_NAME[name] ?? name : EN_NAME[name] ?? name);
export const spName = (i) => nm(SPACES[i].name);
export const groupName = (g) => (zh() ? ZH_GROUP[g] : GROUPS[g].name);
const groupByEn = (en) => { const g = GROUPS.findIndex((x) => x.name === en); return g < 0 ? en : groupName(g); };

const CARDS = {
  fortune: {
    en: ['Advance to Start. Collect $200.', 'Someone in London wants a word. Go there.', 'Your contact is waiting in Cairo.', 'Lie low in Sydney.',
      'Nearest airport. Owned? Pay double rent.', 'Nearest utility. Owned? Pay 10× roll.', 'You were followed. Go back 3 spaces.', 'Someone talked. Go straight to jail.',
      'A judge owes you. Leave jail free, once.', 'You sold before the crash. Collect $150.', 'Hush money. Collect $50.', 'Speeding, and the driver talked. Pay $30.',
      'Inspectors at the door: $25 per house, $100 per hotel.', 'You bought an election. Pay everyone $10.'],
    zh: ['前进到起点，领 $200', '伦敦有人要见你，马上过去', '线人在开罗等你', '去悉尼避避风头',
      '去最近的机场，有主就付双倍租', '去最近的水电，有主付点数×10', '有人跟踪，后退 3 格', '有人招了，直接进监狱',
      '法官欠你人情，可免费出狱一次', '崩盘前抛售，领 $150', '封口费，领 $50', '超速，司机还招了，罚 $30',
      '稽查上门：每间屋 $25，每间酒店 $100', '你买下了一场选举，付每人 $10'],
  },
  treasury: {
    en: ['Advance to Start. Collect $200.', 'Bank error in your favour. Collect $200.', 'The doctor does not ask questions. Pay $50.', 'A judge owes you. Leave jail free, once.',
      'Caught dodging tax. Go to jail.', 'Tax refund. Collect $20.', 'Everyone pays their respects: $10 each.', 'The warehouse burned. Insurance pays $100.',
      'Hospital fees. Pay $100.', 'Keep the lawyer happy. Pay $50.', 'Consulting, no invoice. Collect $25.', 'Street repairs: $40 per house, $115 per hotel.', 'You inherit $100.'],
    zh: ['前进到起点，领 $200', '银行算错钱，你赚 $200', '医生不问问题，付 $50', '法官欠你人情，可免费出狱一次',
      '逃税被抓，直接进监狱', '退税 $20', '各位孝敬，每人给你 $10', '仓库失火，保险赔你 $100',
      '住院费，付 $100', '打点律师，付 $50', '顾问费，不开发票，领 $25', '修马路：每间屋 $40，每间酒店 $115', '继承遗产 $100'],
  },
};
export const cardText = (deck, idx) => CARDS[deck][zh() ? 'zh' : 'en'][idx] || '';

const MODE = {
  classic: { icon: '👑', zh: ['经典', '撑到最后的地主赢；地卖光后 30 轮没人破产，就按身家结算'], en: ['Classic', 'Last landlord standing wins; if nobody goes bust for 30 rounds after the board sells out, the richest wins'] },
  time: { icon: '⏱️', zh: ['限时赛', '时间到，现金最多和地产最值钱的都赢'], en: ['Time attack', 'When time is up, most cash and top property both win'] },
  property: { icon: '🏙️', zh: ['抢地赛', '地产全卖光就结束，地产最值钱的赢'], en: ['Land grab', 'Ends when every property is sold; top property wins'] },
  rounds: { icon: '🔁', zh: ['回合赛', '打完设定轮数，现金和地产各出一位赢家'], en: ['Rounds', 'After the set rounds, most cash and top property win'] },
};
export const modeIcon = (m) => (MODE[m] || MODE.classic).icon;
export const modeName = (m) => (MODE[m] || MODE.classic)[zh() ? 'zh' : 'en'][0];
export const modeDesc = (m) => (MODE[m] || MODE.classic)[zh() ? 'zh' : 'en'][1];
export function modeLine(st) {
  const base = `${modeIcon(st.mode)} ${modeName(st.mode)}`;
  if (st.mode === 'time') return `${base} · ${t('minN', { n: st.minutes })}`;
  if (st.mode === 'rounds') return `${base} · ${t('roundsN', { n: st.rounds })}`;
  return base;
}

const PACK = {
  turbo: { zh: ['加速骰', '多一颗骰：+1~3 步、巴士或大亨跳'], en: ['Turbo die', 'A third die: +1–3, bus or tycoon jump'] },
  sky: { zh: ['摩天楼与航站楼', '酒店上再盖摩天楼，机场加航站楼租金翻倍'], en: ['Towers & terminals', 'Skyscrapers on hotels; terminals double airport rent'] },
  market: { zh: ['市场风暴', '每轮一条快讯：繁荣、崩盘、政府发钱'], en: ['Market shocks', 'News every round: booms, crashes, handouts'] },
  zoning: { zh: ['城市规划', '每回合可在自己城市建公园，或给对手塞工厂'], en: ['Zoning', 'Each turn: a park on yours or a factory on theirs'] },
  cheats: { zh: ['出老千', '偷偷捞钱，12 秒内被抓就要赔'], en: ['Cheats', 'Sneak some cash; get caught within 12 s and pay'] },
  house: { zh: ['自家规则', '开启大家常玩的桌边规则'], en: ['House rules', 'Switch on the table rules your group loves'] },
};
export const packName = (id) => PACK[id][zh() ? 'zh' : 'en'][0];
export const packDesc = (id) => PACK[id][zh() ? 'zh' : 'en'][1];

const HOUSE = {
  doubleStart: { zh: ['起点双倍', '刚好停在起点领 $400'], en: ['Double start', 'Land exactly on Start for $400'] },
  jailNoRent: { zh: ['坐牢不收租', '在监狱里的人收不到租金'], en: ['Jail lockdown', 'Players in jail collect no rent'] },
  starterDeeds: { zh: ['开局送地', '每人开局随机送 2 座城市'], en: ['Starter deeds', 'Everyone starts with 2 random cities'] },
  freeBuild: { zh: ['随便盖', '盖楼卖楼不用平均分配'], en: ['Free build', 'Build and sell in any order'] },
  noAuction: { zh: ['不拍卖', '没人买的地就留着不卖'], en: ['No auctions', 'Declined properties stay unsold'] },
};
export const houseName = (id) => HOUSE[id][zh() ? 'zh' : 'en'][0];
export const houseDesc = (id) => HOUSE[id][zh() ? 'zh' : 'en'][1];

export function marketText(kind, group) {
  const g = group != null ? groupName(group) : '';
  return t('mk_' + kind, { g });
}
export function marketShort(e) {
  const g = e.group != null ? groupName(e.group) : '';
  return t('ms_' + e.kind, { g });
}

const WIN_LABEL = {
  'Richest landlord': ['最富有的地主', 'Richest landlord'],
  'Most cash': ['现金最多', 'Most cash'],
  'Highest property value': ['地产最值钱', 'Top property value'],
  'Last landlord standing': ['撑到最后的地主', 'Last landlord standing'],
};
export const winLabel = (l) => (WIN_LABEL[l] ? WIN_LABEL[l][zh() ? 0 : 1] : l);

export function whyText(why) {
  const m = /^Rent · (.+)$/.exec(why || '');
  if (m) return t('rentFor', { sp: nm(m[1]) });
  return why;
}

const NAMES_ZH = ['包租公', '包租婆', '收租王', '金币伯爵', '房契公爵', '小钱钱', '租约爵士', '资产阿姨', '现金船长', '股息博士', '按揭夫人', '酒店老板',
  '经纪阿贝', '新手小芮', '地主阿鲁', '薄荷先生', '定额小昆', '规划阿吉', '利润教授', '金金', '小租客', '王牌阿克', '创投薇拉', '业主奥托',
  '资本琪琪', '净值妮娜', '债券阿布', '阳光股东', '富贵阿华', '旺旺', '发财哥'];
export const botNames = () => null;
export const botName = (n) => { const i = zh() ? BOT_NAMES.indexOf(n) : -1; return i >= 0 && NAMES_ZH[i] ? NAMES_ZH[i] : n; };
export function localPlayers(s) {
  if (!zh() || !s || !s.players || !s.players.some((p) => p.bot)) return s;
  return { ...s, players: s.players.map((p) => (p.bot ? { ...p, name: botName(p.name) } : p)) };
}
const botRe = () => new RegExp(BOT_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|'), 'g');
let BRE = null;
const swapBots = (text) => (zh() ? text.replace(BRE || (BRE = botRe()), (m) => botName(m)) : text);
const RAND_ZH = ['夜枭', '黑桃', '金主', '老狐狸', '庄家', '教父', '债主', '影子', '孤狼', '银狐', '话事人', '赌客'];
const RAND_EN = ['Mogul', 'Tycoon', 'Baron', 'Banker', 'Broker', 'Duke', 'Raven', 'Viper', 'Fixer', 'Shark'];
export function randomName() {
  const list = zh() ? RAND_ZH : RAND_EN;
  return list[Math.floor(Math.random() * list.length)] + (10 + Math.floor(Math.random() * 90));
}

const ERR = {
  'This room is full': '房间满了', 'You need at least 2 players': '至少要 2 个人才能开始',
  'Only cities can have houses': '只有城市能盖房子', 'You do not own this city': '这座城市不是你的', 'Unmortgage the whole set first': '先把整组城市赎回来',
  'A factory blocks building here': '有工厂，不能盖楼', 'Already has a skyscraper': '已经有摩天楼了', 'Already has a hotel': '已经有酒店了',
  'Every city in the set needs a hotel first': '整组城市都要先有酒店', 'Build evenly across the set': '要平均地盖', 'Not enough cash': '钱不够',
  'Nothing to sell': '没东西可卖', 'No houses here': '这里没有房子', 'Sell evenly across the set': '要平均地卖',
  'Terminals are not in this game': '这局没开航站楼', 'Only airports can have a terminal': '只有机场能建航站楼', 'You do not own this airport': '这个机场不是你的',
  'Already has a terminal': '已经有航站楼了', 'Unmortgage it first': '先赎回来', 'No terminal here': '这里没有航站楼',
  'Zoning is not in this game': '这局没开城市规划', 'Zone on your own turn': '轮到你时才能规划', 'One zoning move per turn': '每回合只能规划一次',
  'Only cities can be zoned': '只有城市能规划', 'Parks go on your own city': '公园只能建在自己的城市', 'This city is already zoned': '这座城市已经规划过了',
  'Factories go on a rival’s city': '工厂只能塞给对手', 'No factory to remove': '没有工厂可拆', 'Unknown zoning': '未知规划',
  'You do not own this': '这不是你的', 'Already mortgaged': '已经抵押了', 'Sell the houses in this set first': '先卖掉这组的房子', 'Not mortgaged': '没有抵押',
  'That player is out of the game': '这位玩家已经出局', 'Properties changed hands or have houses': '地产换了主人或已盖房', 'Not enough cash for this trade': '钱不够完成交易',
  'The trade is empty': '交易是空的', 'The game is not running': '游戏没在进行', 'You are not in this game': '你不在这局里',
  'It is not your turn': '还没轮到你', 'You cannot do that right now': '现在不能这样做', 'You are not in jail': '你没在坐牢',
  'You have no card to use': '你没有出狱卡', 'Pick one of the bus options': '选一个巴士选项', 'Pick a space on the board': '在棋盘上选一格',
  'Cheats are not in this game': '这局没开出老千', 'Cheat on your own turn': '轮到你时才能出老千', 'You already cheated this turn': '这回合已经出过老千了',
  'Not now': '现在不行', 'Pick a rival to swipe from': '选一个对手', 'They have no cash': '对方没钱了', 'Pick someone to accuse': '选一个人举报',
  'You already accused someone this turn': '这回合已经举报过了', 'No auction is running': '没有拍卖', 'Bid higher than the current bid': '出价要比现在高',
  'Unknown action': '未知操作',
};
const ERR_EN = { 'Factories go on a rival’s city': 'Factories go on a rival’s city' };
export const trErr = (m) => (zh() ? ERR[m] ?? m : ERR_EN[m] ?? m);

const MONEY = '(\\$[\\d,]+)';
const n = (x) => nm(x);
const LOG = [
  [/^The game begins with (\d+) landlords — .+\. Good luck!$/, (m, s) => `游戏开始！${m[1]} 位地主 · ${modeLine(s.settings)}，祝好运！`, (m, s) => `The game begins with ${m[1]} landlords · ${modeLine(s.settings)}. Good luck!`],
  [/^Too many landlords for starter deeds — everyone starts empty-handed$/, () => '人太多，开局送地发不完，大家空手开局'],
  [/^(.+) starts with (.+)$/, (m) => `${m[1]} 开局拿到 ${m[2].split(' and ').map(n).join('、')}`, (m) => `${m[1]} starts with ${m[2].split(' and ').map(n).join(' and ')}`],
  [/^(.+) owns all of (.+)! Rents doubled\.$/, (m) => `${m[1]} 集齐了${groupByEn(m[2])}！租金翻倍`],
  [new RegExp(`^(.+) sold assets to raise ${MONEY}$`), (m) => `${m[1]} 变卖资产凑了 ${m[2]}`],
  [/^(.+) is BANKRUPT — (.+) takes everything$/, (m) => `${m[1]} 破产了！${m[2]} 接手全部家当`],
  [/^(.+) is BANKRUPT$/, (m) => `${m[1]} 破产了！`],
  [/^🏆 (.+) wins — (.+)!$/, (m) => `🏆 ${m[1]} 赢了：${winLabel(m[2])}！`, (m) => `🏆 ${m[1]} wins: ${winLabel(m[2])}!`],
  [/^(.+) was sent to jail$/, (m) => `${m[1]} 被送进监狱`],
  [/^(.+) landed exactly on START — double pay!$/, (m) => `${m[1]} 刚好停在起点，双倍工资！`, (m) => `${m[1]} landed exactly on Start: double pay!`],
  [new RegExp(`^(.+) landed on (.+) — for sale at ${MONEY}$`), (m) => `${m[1]} 来到${n(m[2])}，售价 ${m[3]}`, (m) => `${m[1]} landed on ${n(m[2])}, for sale at ${m[3]}`],
  [/^(.+) relaxes in their own (.+)$/, (m) => `${m[1]} 在自己的${n(m[2])}休息`, (m) => `${m[1]} relaxes in their own ${n(m[2])}`],
  [/^(.+) is mortgaged — no rent due$/, (m) => `${n(m[1])} 已抵押，免租`, (m) => `${n(m[1])} is mortgaged, no rent due`],
  [new RegExp(`^(.+) pays ${MONEY} rent to (.+) for (.+)$`), (m) => `${m[1]} 付 ${m[2]} 租金给 ${m[3]}（${n(m[4])}）`, (m) => `${m[1]} pays ${m[2]} rent to ${m[3]} for ${n(m[4])}`],
  [new RegExp(`^(.+) pays ${MONEY} (.+) into the jackpot$`), (m) => `${m[1]} 交 ${m[2]} ${n(m[3])}进奖池`, (m) => `${m[1]} pays ${m[2]} ${n(m[3])} into the jackpot`],
  [new RegExp(`^🎰 (.+) hit the JACKPOT and collects ${MONEY}!$`), (m) => `🎰 ${m[1]} 中了奖池，拿走 ${m[2]}！`, (m) => `🎰 ${m[1]} hit the jackpot and collects ${m[2]}!`],
  [/^(.+) parks at an empty jackpot$/, (m) => `${m[1]} 来到奖池，可惜是空的`],
  [/^(.+) drew (Fortune|Treasury): “(.+)”$/, (m) => {
    const deck = m[2] === 'Fortune' ? 'fortune' : 'treasury';
    const idx = (deck === 'fortune' ? FORTUNE : TREASURY).findIndex((c) => c.text === m[3]);
    return `${m[1]} 抽到${t(deck)}：「${idx >= 0 ? cardText(deck, idx) : m[3]}」`;
  }, (m) => {
    const deck = m[2] === 'Fortune' ? 'fortune' : 'treasury';
    const idx = (deck === 'fortune' ? FORTUNE : TREASURY).findIndex((c) => c.text === m[3]);
    return `${m[1]} drew a ${t(deck)}: “${idx >= 0 ? cardText(deck, idx) : m[3]}”`;
  }],
  [/^🎩 Tycoon move! (.+) heads to (.+)$/, (m) => `🎩 大亨跳！${m[1]} 前往${n(m[2])}`, (m) => `🎩 Tycoon move! ${m[1]} heads to ${n(m[2])}`],
  [/^Doubles! (.+) rolls again$/, (m) => `双骰！${m[1]} 再掷一次`],
  [/^(.+) rolled doubles and broke out of jail!$/, (m) => `${m[1]} 掷出双骰，越狱成功！`],
  [/^(.+) rolled doubles three times in a row!$/, (m) => `${m[1]} 连续三次双骰！`],
  [/^(.+) rolled (\d) \+ (\d)(.*)$/, (m) => `${m[1]} 掷出 ${m[2]} + ${m[3]}${m[4]}`],
  [new RegExp(`^(.+) served their time and pays ${MONEY}$`), (m) => `${m[1]} 坐满三轮，交 ${m[2]} 出狱`],
  [/^(.+) stays in jail \((\d)\/3\)$/, (m) => `${m[1]} 继续坐牢（${m[2]}/3）`],
  [/^⚡ TRIPLES! (.+) can move to any space$/, (m) => `⚡ 三连！${m[1]} 可以瞬移到任意一格`],
  [/^(.+) goes up for auction!$/, (m) => `${n(m[1])} 开始拍卖！`, (m) => `${n(m[1])} goes up for auction!`],
  [new RegExp(`^SOLD! (.+) wins (.+) for ${MONEY}$`), (m) => `成交！${m[1]} 以 ${m[3]} 拍下${n(m[2])}`, (m) => `Sold! ${m[1]} wins ${n(m[2])} for ${m[3]}`],
  [/^No bids for (.+)$/, (m) => `${n(m[1])} 流拍了`, (m) => `No bids for ${n(m[1])}`],
  [/^BREAKING: (.+)$/, (m) => `📰 快讯：${trMarket(m[1])}`, (m) => `📰 Breaking: ${m[1]}`],
  [/^All (\d+) rounds are done!$/, (m) => `${m[1]} 轮全部打完！`],
  [/^Every property on the board is owned!$/, () => '棋盘上的地产全卖光了！'],
  [new RegExp(`^(.+) paid ${MONEY} bail$`), (m) => `${m[1]} 交了 ${m[2]} 保释金`],
  [/^(.+) used a Get Out of Jail Free card$/, (m) => `${m[1]} 用了一张出狱卡`],
  [new RegExp(`^(.+) bought (.+) for ${MONEY}$`), (m) => `${m[1]} 花 ${m[3]} 买下${n(m[2])}`, (m) => `${m[1]} bought ${n(m[2])} for ${m[3]}`],
  [/^(.+) stays unsold$/, (m) => `${n(m[1])} 没人买`, (m) => `${n(m[1])} stays unsold`],
  [/^🚌 (.+) takes the bus (\d+) spaces$/, (m) => `🚌 ${m[1]} 坐巴士走 ${m[2]} 格`],
  [/^⚡ (.+) warps to (.+)$/, (m) => `⚡ ${m[1]} 瞬移到${n(m[2])}`, (m) => `⚡ ${m[1]} warps to ${n(m[2])}`],
  [/^🛫 (.+) opened a terminal at (.+)$/, (m) => `🛫 ${m[1]} 在${n(m[2])}开了航站楼`, (m) => `🛫 ${m[1]} opened a terminal at ${n(m[2])}`],
  [/^(.+) sold the terminal at (.+)$/, (m) => `${m[1]} 卖掉了${n(m[2])}的航站楼`, (m) => `${m[1]} sold the terminal at ${n(m[2])}`],
  [/^🌳 (.+) built a park in (.+)$/, (m) => `🌳 ${m[1]} 在${n(m[2])}建了公园`, (m) => `🌳 ${m[1]} built a park in ${n(m[2])}`],
  [/^🏭 (.+) dropped a factory on (.+)'s (.+)!$/, (m) => `🏭 ${m[1]} 在 ${m[2]} 的${n(m[3])}塞了一间工厂！`, (m) => `🏭 ${m[1]} dropped a factory on ${m[2]}'s ${n(m[3])}!`],
  [/^🧹 (.+) cleared the factory from (.+)$/, (m) => `🧹 ${m[1]} 拆掉了${n(m[2])}的工厂`, (m) => `🧹 ${m[1]} cleared the factory from ${n(m[2])}`],
  [/^🚨 (.+) caught (.+) cheating!$/, (m) => `🚨 ${m[1]} 抓到 ${m[2]} 出老千！`],
  [/^🙊 (.+) wrongly accused (.+)$/, (m) => `🙊 ${m[1]} 冤枉了 ${m[2]}`],
  [/^(.+) built a (house|HOTEL|SKYSCRAPER) in (.+)$/, (m) => `${m[1]} 在${n(m[3])}盖了${{ house: '一间屋', HOTEL: '一间酒店', SKYSCRAPER: '一栋摩天楼' }[m[2]]}`, (m) => `${m[1]} built a ${m[2].toLowerCase()} in ${n(m[3])}`],
  [/^(.+) sold a building in (.+)$/, (m) => `${m[1]} 卖掉了${n(m[2])}的一栋楼`, (m) => `${m[1]} sold a building in ${n(m[2])}`],
  [/^(.+) paid off the mortgage on (.+)$/, (m) => `${m[1]} 赎回了${n(m[2])}`, (m) => `${m[1]} paid off the mortgage on ${n(m[2])}`],
  [/^(.+) mortgaged (.+)$/, (m) => `${m[1]} 抵押了${n(m[2])}`, (m) => `${m[1]} mortgaged ${n(m[2])}`],
  [/^(.+) offered a trade to (.+)$/, (m) => `${m[1]} 向 ${m[2]} 提出交易`],
  [/^🤝 (.+) and (.+) made a deal$/, (m) => `🤝 ${m[1]} 和 ${m[2]} 成交了`],
  [/^(.+) declined (.+)'s offer(?: \((.+)\))?$/, (m) => `${m[1]} 拒绝了 ${m[2]} 的交易${m[3] ? `（${trErr(m[3])}）` : ''}`],
  [/^🏁 The host ended the game$/, () => '🏁 房主结束了游戏'],
  [/^⏱️ Time is up!$/, () => '⏱️ 时间到！'],
  [/^🏦 The bank closes: no one went bankrupt for a long time$/, () => '🏦 银行打烊：太久没人破产，按身家定输赢'],
  [/^🏦 The bank closes in 5 rounds unless someone goes bankrupt$/, () => '🏦 再 5 轮没人破产，银行就打烊结算'],
  [/^⏰ (.+) ran out of time$/, (m) => `⏰ ${m[1]} 超时了`],
];

const MK_RE = [
  [/^📈 Boom in (.+)! /, 'boom'], [/^📉 Crash in (.+)! /, 'crash'], [/^🌧️ Recession/, 'recession'], [/^🐂 Bull/, 'bull'],
  [/^✈️ Tourist/, 'tourism'], [/^🔌 Blackout/, 'blackout'], [/^💵 Stimulus/, 'stimulus'], [/^🏛️ Property tax/, 'proptax'],
];
function trMarket(text) {
  for (const [re, kind] of MK_RE) {
    const m = re.exec(text);
    if (m) return t('mk_' + kind, { g: m[1] ? groupByEn(m[1]) : '' });
  }
  return text;
}

export function trLog(text0, s) {
  const text = swapBots(text0);
  for (const [re, fz, fe] of LOG) {
    const m = re.exec(text);
    if (!m) continue;
    if (zh()) return fz(m, s);
    return fe ? fe(m, s) : text;
  }
  return text;
}

addStrings({
  zh: {
    docTitle: '大地主 Landlords', gameName: '大地主', back: '◀ 夜来客', tagline: '买下城市，盖起高楼，收到对手一无所有。',
    blurb: '整座城市都有标价。买下它，盖高它，然后等别人走进来。',
    yourName: '名字', namePh: '例如：夜行人', randomName: '随机名字', pickToken: '选你的徽记', create: '开房间', join: '加入',
    resume: '回去', forget: '忘掉它', resumeTxt: '上次的房间 {code}', install: '📲 安装到主屏幕', howToPlay: '怎么玩', credits: '鸣谢与隐私',
    creditsTxt: '大地主是夜来客的原创游戏，玩法灵感来自经典的地产棋盘游戏，但名字、美术和卡牌都是原创的。',
    privacyTxt: '本站会记录你的 IP 和玩家名字，用来统计使用情况，以及让作者向玩家收集反馈。',
    thisGame: '这一局', factPlayers: '👥 2–32 人', factTime: '⏱ 30–60 分钟', factVoice: '🎙️ 内置语音', howTitle: '怎么玩', how1t: '召集人马', how1: '取个名字，开房间，把链接发给你想榨干的人。',
    how2t: '掷骰子', how2: '走到无主的城市就能买。你不买，就会有人买。',
    how3t: '盖高楼', how3: '集齐一整组颜色，租金翻倍，再盖到没人付得起。',
    how4t: '赶尽杀绝', how4: '收租收到他们破产。最后站着的，或最富的，赢。',
    done: '好了', close: '关闭', gotIt: '明白了', cancel: '取消', stay: '留下',
    players: '玩家', addBot: '🤖 加机器人', emptySeat: '空位', you: '（你）', remove: '移除',
    invite: '邀请朋友', inviteSub: '扫码或打开链接，坐进来就别想全身而退', inviteMsg: '城市开价了，敢来吗？进我的《大地主》房间：', copyLink: '复制链接', share: '分享', copied: '链接已复制',
    start: '开局', needMore: '再来 {n} 人就能开始', readyGo: '{n} 位地主就位，城市等着易主。', waitHost: '等房主开局…',
    packsTitle: '扩展玩法', houseTitle: '自家规则', customTitle: '自定义设置',
    pre_quick: '快速局', pre_quickD: '5 轮定胜负，加速骰，下手要快', pre_classic: '经典', pre_classicD: '撑到最后的地主赢，没有怜悯',
    pre_party: '大场面', pre_partyD: '30 分钟限时，市场风暴，人越多越狠', pre_chaos: '失控', pre_chaosD: '所有扩展全开，开局送地',
    pre_custom: '自定义', pre_customD: '自己调模式、钱、时间', pre_customOn: '正在用你的设置',
    setMode: '游戏模式', setMinutes: '限时', setMinutesSub: '时间到就结算', setRounds: '轮数', setRoundsSub: '打完这么多轮就结算',
    setCash: '起始资金', setCashSub: '每人开局有多少钱', setTimer: '回合时间', setTimerSub: '每回合最多想多久，不限时则由房主催促',
    minN: '{n} 分钟', roundsN: '{n} 轮', secN: '{n} 秒', timerOff: '不限时',
    menu: '菜单', language: '语言', sound: '音效', music: '音乐', graphics: '画面',
    q_auto: '自动', q_low: '省电', q_med: '中', q_high: '高', endGame: '结束游戏', leave: '离开房间',
    leaveQ: '要离开吗？', leaveHost: '你是房主。你一走，整局就结束。', leaveGuest: '离开后可以用房间码重新加入。',
    fortune: '命运卡', treasury: '金库卡', jackpot: '奖池', airport: '机场', utility: '水电',
    zoomIn: '放大', zoomOut: '缩小', zoomFit: '看全图', follow: '镜头跟随', camFollow: '镜头会跟着走', camStay: '镜头固定',
    accuse: '举报出老千', scoreboard: '排行榜', trade: '交易', landlords: '地主们', sayPh: '留句狠话…', send: '发送', tabPlayers: '玩家', tabChat: '聊天', chatLog: '聊天与记录',
    corner_start: '经过领 {m}', corner_jail: '探监而已', corner_gotojail: '不经过起点', payX: '付 {m}', mortgagedStamp: '已抵押',
    roundN: '第 {n} 轮', yourTurnShort: '轮到你', turnOf: '{name} 的回合', yourTurn: '轮到你', nextYou: '下一个就是你', nextIs: '下一个：{name}',
    gameOver: '游戏结束', subClassic: '👑 撑到最后的地主赢', subTime: '⏱️ 还剩 {clock}', subProperty: '🏙️ 已卖出 {a}/{b}', subRounds: '🔁 第 {a}/{b} 轮',
    nowRoll: '轮到你，掷骰子', nowJail: '你在坐牢：掷出双骰、用卡或交保释金', nowBuy: '买下 {sp}（{m}）还是拿去拍卖？', nowBuyOnly: '买下 {sp}（{m}），还是不买？', nowEnd: '盖楼、交易，或者结束回合',
    nowBus: '选巴士要走几格', nowWarp: '点棋盘上任意一格瞬移过去', nowMoving: '移动中…', nowAuction: '🔨 拍卖 {sp}，出价', nowSpectate: '你在观战 · {name} 的回合', nowOut: '你破产了。坐下，看他们互相吞掉。',
    verb_roll: '{name} 正要掷骰…', verb_buy: '{name} 在掂量价钱…', verb_auction: '全场竞价中…', verb_end: '{name} 在收尾…', verb_moving: '{name} 移动中…', verb_bus: '{name} 在选巴士…', verb_teleport: '{name} 在选瞬移地点…',
    roll: '掷骰子', payBail: '交 {m} 保释', useCard: '用出狱卡', endTurn: '结束回合', moveN: '走 {n} 格', bestPick: '替我选', cheat: '出老千',
    price: '售价', rent: '租金', fullSet: '整组', housesN: '{n} 间屋', hotel: '酒店', house: '屋', skyscraper: '摩天楼', houseCost: '盖屋费', skyCost: '摩天楼费',
    airportsN: '{n} 个机场', terminal: '航站楼', rentX2: '租金 ×2', util1: '1 个水电', util1v: '点数 ×4', util2: '2 个水电', util2v: '点数 ×10', mortgage: '抵押价',
    buyFor: '买下 {m}', toAuction: '拍卖', leaveIt: '不买', notEnough: '钱不够', auction: '拍卖', noBids: '还没人出价', leads: '{name} 领先', amount: '金额', bid: '出价', watching: '观战中',
    gameOn: '城市开价', nLandlords: '{n} 位地主', monoTitle: '{name} 吃下{g}', monoSub: '整组到手，租金翻倍，可以盖楼', dealTitle: '🤝 成交',
    tradeDeclined: '{name} 回绝了你的交易', minsLeft: '还剩 {n} 分钟', secsLeft: '还剩 {n} 秒', clockSub: '归零那一刻，现金最多和地产最值钱的赢', breaking: '突发',
    caughtTitle: '🚨 当场抓获', caughtSkim: '{a} 抓到 {b} 偷银行的钱', caughtSwipe: '{a} 抓到 {b} 偷别人的钱', wrongTitle: '🙊 冤枉好人', wrongSub: '{a} 指控 {b}，指错了人',
    tycoonMove: '🎩 大亨跳', winsWord: '赢下全城', soldAssets: '变卖资产 +{m}', triples: '三连', triplesSub: '可以瞬移到任意一格', doubles: '双骰', freeWord: '出狱', busFace: '🚌 巴士',
    jackpotWin: '🎰 奖池 {m}', passStart: '+{m} 经过起点', rentFor: '租金 · {sp}', soldStamp: '归我了', noSale: '流拍',
    toJail: '🚔 收监', bankruptStamp: '破产', bankruptTo: '全部家当归 {name}', bankruptBank: '全部家当归银行',
    end_last: '最后的地主', end_host: '房主结束了游戏', end_time: '时间到', end_rounds: '终局', end_property: '城市售罄', end_stall: '银行关门',
    propsLeft: '🏙️ 只剩 {n} 块地', propsLeftSub: '卖光时地产最值钱的赢',
    cheatTitle: '出老千', cheatSub: '12 秒内谁都能举报你。被抓就要吐钱，还得赔举报人。', skimBtn: '从银行捞 {m}', swipeFrom: '或者从这些人身上偷 {m}：',
    skimmed: '🤫 得手了，别眨眼。', swiped: '🤫 {name} 的钱到手了，别眨眼。', accuseTitle: '谁在出老千？', accuseSub: '抓对了，对方赔你 $100。抓错了，你赔 $50。每回合一次。', nobodyAccuse: '现在没人可以举报',
    spectating: '观战中', spectator: '观众', bankruptTag: '破产', netWorth: '身家 {m}', worthShort: '身家',
    info_start: '每次经过或停在这里领 {m}。', info_jail: '只是探监。坐牢时掷出双骰、用出狱卡或交 {f} 就能出来。', info_parking: '税金、罚款、保释金都堆在这里。停上去，全部归你。',
    info_gotojail: '直接进监狱，不经过起点。', info_fortune: '抽一张命运卡，好坏自负。', info_treasury: '抽一张金库卡，多半跟钱有关。', info_tax: '把这笔钱交进奖池。',
    jackpotIs: '奖池：{m}', ownedBy: '{name} 的地', mortgagedTag: '已抵押', rentNow: '现在租金：{v}', forSale: '待售，走到这里就能买',
    notePark: '公园：租金 +50%', noteFactory: '工厂：租金 −50%，不能盖楼', noteTerminal: '航站楼：租金 ×2', noteMarket: '市场：租金 ×{x}',
    sellBld: '卖楼（+{m}）', sellTerminal: '卖航站楼（+{m}）', unmortgageBtn: '赎回（{m}）', mortgageBtn: '抵押（+{m}）', park: '公园', factory: '工厂', clearFactory: '拆工厂',
    r1: '🎲 掷骰子绕着 64 格的世界地图走，经过<b>起点</b>领 {m}。', r2: '🏙️ 停在没人要的城市、机场或水电，可以<b>买下</b>，或拿去<b>拍卖</b>让大家抢。',
    r3: '🎨 集齐一整组颜色，<b>租金翻倍</b>，还能盖<b>屋</b>和<b>酒店</b>。点城市就能盖。', r4: '🏺 税金、罚款、保释金都进<b>奖池</b>，停上去全部带走。',
    r5: '🍀 命运卡和 🏦 金库卡能让你一夜暴富，也能让你一无所有。', r6: '🔒 坐牢：掷出双骰、用出狱卡或交 {f}。三次没掷出就要交罚款。',
    r7: '🤝 随时可以跟任何人交易地产和现金。信不信他，是你的事。', r8: '💸 付不出钱会自动卖楼抵押。还不够，就破产。',
    r9: '🎮 模式：👑 经典撑到最后；⏱️ 限时赛和 🔁 回合赛结算时现金最多、地产最值钱各一位赢家；🏙️ 抢地赛卖光就结算。', r10: '📈 地产价值 = 每块地的售价（抵押算一半）加上盖楼的钱。',
    onNow: '这局开着', rulesTips: '小贴士：拖动看地图，滚轮或双指缩放，空格键掷骰子/结束回合，点任意一格看详情。',
    endQ: '现在就结算？', endSub: '游戏会马上为所有人结算：{rule}。', keepPlaying: '继续玩',
    endRule_classic: '最富有的地主（现金+地产）赢', endRule_time: '现金最多和地产最值钱的都赢', endRule_property: '地产最值钱的赢', endRule_rounds: '现金最多和地产最值钱的都赢',
    makeDeal: '开出条件', sendOffer: '发出交易', offerLbl: '放上桌的', available: '可以交易的（点一下加进去）', tapToAdd: '点下面的地产加进来', noTradable: '没有能交易的地产',
    youGive: '你给', youGet: '你拿', theyGive: '{name} 给', offerSent: '条件已送到', offerTo: '等 {name} 回复', viewOffer: '看条件', nothing: '什么都没有',
    wantsTrade: '{name} 想跟你谈笔交易', accept: '接受', decline: '拒绝', counter: '还价',
    resultTitle: '结算', rankedBy: '按{m}排名', metric_cash: '现金', metric_property: '地产价值', metric_worth: '身家（现金+地产）',
    landlord: '地主', cash: '现金', property: '地产', worth: '身家', playAgain: '再来一局', backLobby: '回大厅', viewBoard: '看棋盘', backResults: '回到结算', waitHostNext: '等房主开下一局…',
    mk_boom: '📈 {g}暴涨，租金 +50%，持续 2 轮', mk_crash: '📉 {g}崩盘，租金 −50%，持续 2 轮', mk_recession: '🌧️ 经济衰退，本轮所有租金 −25%', mk_bull: '🐂 牛市，本轮所有租金 +25%',
    mk_tourism: '✈️ 旅游旺季，机场租金翻倍 2 轮', mk_blackout: '🔌 全城停电，本轮水电零收入', mk_stimulus: '💵 政府发钱，每位地主领 $100', mk_proptax: '🏛️ 房产税，每人交地产价值的 3% 进奖池',
    ms_boom: '📈 {g} +50%', ms_crash: '📉 {g} −50%', ms_recession: '🌧️ 全部租金 −25%', ms_bull: '🐂 全部租金 +25%', ms_tourism: '✈️ 机场 ×2', ms_blackout: '🔌 水电停摆',
    opening: '正在开房间…', connecting: '正在连接房间 {code}…', errNotFound: '找不到房间。检查房间码，并确认房主还开着游戏。', errNetwork: '连不上游戏服务器，检查一下网络再试。', errConn: '连接出问题了',
    relayDrop: '服务器连接断了，正在重连…', reconnected: '重新连上了', connLost: '连接断了，正在重连…', spectateNow: '已经开局了，你在观战。', roomFull: '房间满了（最多 32 人）。',
  },
  en: {
    docTitle: 'Landlords 大地主', gameName: 'Landlords', back: '◀ The Latecomers', tagline: 'Buy the city. Build it higher. Bleed everyone else dry.',
    blurb: 'Every city has a price. Buy it, build on it, and wait for someone to walk in.',
    yourName: 'Your name', namePh: 'e.g. Night Broker', randomName: 'Random name', pickToken: 'Pick your crest', create: 'Create room', join: 'Join',
    resume: 'Rejoin', forget: 'Forget it', resumeTxt: 'Your last room {code}', install: '📲 Install as an app', howToPlay: 'How to play', credits: 'Credits & privacy',
    creditsTxt: 'Landlords is an original Latecomers game inspired by classic property-trading board games. All names, art and cards are original.',
    privacyTxt: 'This site records your IP address and play name for usage statistics and so the creator can ask players for feedback.',
    thisGame: 'This game', factPlayers: '👥 2–32 players', factTime: '⏱ 30–60 min', factVoice: '🎙️ Built-in voice', howTitle: 'How to play', how1t: 'Gather them', how1: 'Take a name, create a room, send the link to people you would like to ruin.',
    how2t: 'Roll', how2: 'Land on an unowned city and buy it. If you pass, someone else will take it.',
    how3t: 'Build higher', how3: 'A full colour set doubles the rent. Then build until nobody can pay it.',
    how4t: 'Finish them', how4: 'Collect until they fold. Last one standing, or the richest, wins.',
    done: 'Done', close: 'Close', gotIt: 'Got it', cancel: 'Cancel', stay: 'Stay',
    players: 'Players', addBot: '🤖 Add a bot', emptySeat: 'Empty', you: '(you)', remove: 'Remove',
    invite: 'Invite', inviteSub: 'Scan the code or open the link. Leaving with your money is another matter.', inviteMsg: 'The city is for sale. Join my Landlords room:', copyLink: 'Copy link', share: 'Share', copied: 'Link copied',
    start: 'Start game', needMore: '{n} more to start', readyGo: '{n} landlords seated. The city is waiting.', waitHost: 'Waiting for the host to start…',
    packsTitle: 'Expansion packs', houseTitle: 'House rules', customTitle: 'Custom settings',
    pre_quick: 'Quick game', pre_quickD: '5 rounds with the turbo die. Strike early', pre_classic: 'Classic', pre_classicD: 'Last landlord standing wins. No mercy',
    pre_party: 'Full house', pre_partyD: '30 minutes, market shocks. Meaner with a crowd', pre_chaos: 'No rules left', pre_chaosD: 'Every pack on, starter deeds',
    pre_custom: 'Custom', pre_customD: 'Set mode, cash and timers', pre_customOn: 'Using your settings',
    setMode: 'Game mode', setMinutes: 'Time limit', setMinutesSub: 'Scored when the clock runs out', setRounds: 'Rounds', setRoundsSub: 'Scored after this many rounds',
    setCash: 'Starting cash', setCashSub: 'Money everyone starts with', setTimer: 'Turn timer', setTimerSub: 'Longest a turn can take. When off, the host can hurry a slow player',
    minN: '{n} min', roundsN: '{n} rounds', secN: '{n} s', timerOff: 'Off',
    menu: 'Menu', language: 'Language', sound: 'Sound', music: 'Music', graphics: 'Graphics',
    q_auto: 'Auto', q_low: 'Saver', q_med: 'Medium', q_high: 'High', endGame: 'End game', leave: 'Leave room',
    leaveQ: 'Leave the room?', leaveHost: 'You are the host. If you walk out, the game ends for everyone.', leaveGuest: 'You can rejoin later with the room code.',
    fortune: 'Fate card', treasury: 'Vault card', jackpot: 'Jackpot', airport: 'Airport', utility: 'Utility',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomFit: 'Whole board', follow: 'Follow the action', camFollow: 'Camera follows the action', camStay: 'Camera fixed',
    accuse: 'Accuse a cheater', scoreboard: 'Scoreboard', trade: 'Trade', landlords: 'Landlords', sayPh: 'Say something cruel…', send: 'Send', tabPlayers: 'Players', tabChat: 'Chat', chatLog: 'Chat & log',
    corner_start: 'Collect {m} as you pass', corner_jail: 'Just visiting', corner_gotojail: 'Do not pass Start', payX: 'Pay {m}', mortgagedStamp: 'Mortgaged',
    roundN: 'Round {n}', yourTurnShort: 'Your turn', turnOf: '{name}’s turn', yourTurn: 'Your turn', nextYou: 'You’re next', nextIs: 'Next: {name}',
    gameOver: 'Game over', subClassic: '👑 Last landlord standing wins', subTime: '⏱️ {clock} left', subProperty: '🏙️ {a}/{b} sold', subRounds: '🔁 Round {a}/{b}',
    nowRoll: 'Your turn. Roll', nowJail: 'In jail: roll doubles, use a card or pay bail', nowBuy: 'Buy {sp} for {m}, or send it to auction?', nowBuyOnly: 'Buy {sp} for {m}, or leave it?', nowEnd: 'Build, trade, or end your turn',
    nowBus: 'Pick how far the bus goes', nowWarp: 'Tap any space to warp there', nowMoving: 'Moving…', nowAuction: '🔨 {sp} is on the block. Bid', nowSpectate: 'Spectating · {name}’s turn', nowOut: 'You are bankrupt. Sit back and watch them eat each other',
    verb_roll: '{name} is about to roll…', verb_buy: '{name} is weighing the price…', verb_auction: 'The room is bidding…', verb_end: '{name} is wrapping up…', verb_moving: '{name} is moving…', verb_bus: '{name} is picking a bus ride…', verb_teleport: '{name} is picking a warp spot…',
    roll: 'Roll', payBail: 'Pay {m} bail', useCard: 'Use free card', endTurn: 'End turn', moveN: 'Move {n}', bestPick: 'Pick for me', cheat: 'Cheat',
    price: 'Price', rent: 'Rent', fullSet: 'Full set', housesN: '{n} house(s)', hotel: 'Hotel', house: 'House', skyscraper: 'Skyscraper', houseCost: 'House cost', skyCost: 'Skyscraper cost',
    airportsN: '{n} airport(s)', terminal: 'Terminal', rentX2: 'rent ×2', util1: '1 utility', util1v: '4× dice', util2: '2 utilities', util2v: '10× dice', mortgage: 'Mortgage',
    buyFor: 'Buy {m}', toAuction: 'Auction', leaveIt: 'Leave it', notEnough: 'Not enough cash', auction: 'Auction', noBids: 'No bids yet', leads: '{name} leads', amount: 'Amount', bid: 'Bid', watching: 'Watching',
    gameOn: 'The city is for sale', nLandlords: '{n} landlords', monoTitle: '{name} owns {g}', monoSub: 'Full set. Double rent. Building unlocked', dealTitle: '🤝 Done deal',
    tradeDeclined: '{name} turned you down', minsLeft: '{n} min left', secsLeft: '{n} seconds left', clockSub: 'At zero, most cash and top property win', breaking: 'Breaking',
    caughtTitle: '🚨 Caught', caughtSkim: '{a} caught {b} skimming the bank', caughtSwipe: '{a} caught {b} swiping cash', wrongTitle: '🙊 Wrong', wrongSub: '{a} accused {b}. {b} was clean',
    tycoonMove: '🎩 Tycoon move', winsWord: 'takes the city', soldAssets: 'Sold assets +{m}', triples: 'Triples', triplesSub: 'Warp to any space', doubles: 'Doubles', freeWord: 'Released', busFace: '🚌 Bus',
    jackpotWin: '🎰 Jackpot {m}', passStart: '+{m} passed Start', rentFor: 'Rent · {sp}', soldStamp: 'Sold', noSale: 'No sale',
    toJail: '🚔 Locked up', bankruptStamp: 'Bankrupt', bankruptTo: 'Everything goes to {name}', bankruptBank: 'Everything goes to the bank',
    end_last: 'Last landlord standing', end_host: 'The host ended the game', end_time: 'Time', end_rounds: 'Final round', end_property: 'Sold out', end_stall: 'The bank closes',
    propsLeft: '🏙️ {n} left', propsLeftSub: 'Top property value wins when the board sells out',
    cheatTitle: 'Cheat', cheatSub: 'Anyone can accuse you for 12 seconds. If they are right, you give it back and pay them.', skimBtn: 'Skim {m} from the bank', swipeFrom: 'Or swipe {m} from…',
    skimmed: '🤫 Skimmed. Keep a straight face.', swiped: '🤫 Lifted from {name}. Keep a straight face.', accuseTitle: 'Who’s cheating?', accuseSub: 'Right: they pay you $100. Wrong: you pay them $50. Once per turn.', nobodyAccuse: 'Nobody to accuse right now',
    spectating: 'Spectating', spectator: 'Spectator', bankruptTag: 'bankrupt', netWorth: 'Net worth {m}', worthShort: 'worth',
    info_start: 'Collect {m} every time you pass or land here.', info_jail: 'Just visiting. If you’re locked up: roll doubles, use a free card or pay {f}.', info_parking: 'Taxes, fines and bail pile up here. Land on it and take the lot.',
    info_gotojail: 'Go straight to jail. Do not pass Start.', info_fortune: 'Draw a fate card. Live with it.', info_treasury: 'Draw a vault card. Usually about money.', info_tax: 'Pay this into the jackpot.',
    jackpotIs: 'Jackpot: {m}', ownedBy: 'Owned by {name}', mortgagedTag: 'mortgaged', rentNow: 'Rent now: {v}', forSale: 'For sale. Land here to buy it',
    notePark: 'Park: rent +50%', noteFactory: 'Factory: rent −50%, no building', noteTerminal: 'Terminal: rent ×2', noteMarket: 'Market: rent ×{x}',
    sellBld: 'Sell building (+{m})', sellTerminal: 'Sell terminal (+{m})', unmortgageBtn: 'Unmortgage ({m})', mortgageBtn: 'Mortgage (+{m})', park: 'Park', factory: 'Factory', clearFactory: 'Remove factory',
    r1: '🎲 Roll around the 64-space world map. Pass <b>Start</b> to collect {m}.', r2: '🏙️ Land on an unowned city, airport or utility to <b>buy</b> it, or send it to <b>auction</b>.',
    r3: '🎨 Own a whole colour set for <b>double rent</b> and unlock <b>houses</b> and <b>hotels</b>. Tap a city to build.', r4: '🏺 Taxes, fines and bail go into the <b>jackpot</b>. Land on it to take it all.',
    r5: '🍀 Fate cards and 🏦 vault cards can make you rich overnight, or finish you.', r6: '🔒 In jail: roll doubles, use a free card or pay {f}. Three misses and you pay the fine.',
    r7: '🤝 Trade properties and cash with anyone, any time. Trusting them is your problem.', r8: '💸 Can’t pay? Buildings are sold and land mortgaged automatically. Still short and you’re bankrupt.',
    r9: '🎮 Modes: 👑 Classic, last one standing. ⏱️ Time attack and 🔁 Rounds have two winners, most cash and top property. 🏙️ Land grab ends when everything is sold.', r10: '📈 Property value counts each price (half if mortgaged) plus the cost of buildings.',
    onNow: 'on', rulesTips: 'Tips: drag to pan, scroll or pinch to zoom, Space to roll or end your turn, tap any space for details.',
    endQ: 'End it now?', endSub: 'It stops for everyone and is scored right away: {rule}.', keepPlaying: 'Keep playing',
    endRule_classic: 'the richest landlord (cash + property) wins', endRule_time: 'most cash and top property both win', endRule_property: 'top property value wins', endRule_rounds: 'most cash and top property both win',
    makeDeal: 'Name your terms', sendOffer: 'Send offer', offerLbl: 'On the table', available: 'Available (tap to add)', tapToAdd: 'Tap properties below to add', noTradable: 'No tradable properties',
    youGive: 'You give', youGet: 'You get', theyGive: '{name} gives', offerSent: 'Terms delivered', offerTo: 'Waiting for {name}', viewOffer: 'View', nothing: 'Nothing',
    wantsTrade: '{name} wants a deal', accept: 'Accept', decline: 'Decline', counter: 'Counter',
    resultTitle: 'Results', rankedBy: 'Ranked by {m}', metric_cash: 'cash', metric_property: 'property value', metric_worth: 'net worth (cash + property)',
    landlord: 'Landlord', cash: 'Cash', property: 'Property', worth: 'Net worth', playAgain: 'Play again', backLobby: 'Back to lobby', viewBoard: 'View board', backResults: 'Back to results', waitHostNext: 'Waiting for the host to start the next game…',
    mk_boom: '📈 {g} is booming. Rents +50% for 2 rounds', mk_crash: '📉 {g} has crashed. Rents −50% for 2 rounds', mk_recession: '🌧️ Recession. All rents −25% this round', mk_bull: '🐂 Bull market. All rents +25% this round',
    mk_tourism: '✈️ Tourist season. Airport rents double for 2 rounds', mk_blackout: '🔌 Blackout. Utilities earn nothing this round', mk_stimulus: '💵 Stimulus. Every landlord gets $100', mk_proptax: '🏛️ Property tax. Everyone pays 3% of property value into the jackpot',
    ms_boom: '📈 {g} +50%', ms_crash: '📉 {g} −50%', ms_recession: '🌧️ All rents −25%', ms_bull: '🐂 All rents +25%', ms_tourism: '✈️ Airports ×2', ms_blackout: '🔌 Utilities off',
    opening: 'Opening a room…', connecting: 'Connecting to room {code}…', errNotFound: 'Room not found. Check the code, and make sure the host still has the game open.', errNetwork: 'Could not reach the game relay. Check your connection and try again.', errConn: 'Connection problem',
    relayDrop: 'Lost the relay. Reconnecting…', reconnected: 'Reconnected', connLost: 'Connection lost. Reconnecting…', spectateNow: 'The game has already started. You are spectating.', roomFull: 'This room is full (32 players).',
  },
});
