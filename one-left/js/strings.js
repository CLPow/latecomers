import { addStrings, getLang, t } from '../../shared/i18n.js';
import { parse } from './deck.js';

const L = () => (getLang() === 'en' ? 'en' : 'zh');
const pick = (o) => o[L()] ?? o.en;

const ED_TEXT = {
  classic: { zh: ['经典', '跳过、反转、+2、万能 +4。规矩老，下手重。'], en: ['Classic', "Skip, reverse, +2, wild +4. Old rules, no kindness."] },
  flip: { zh: ['翻面', '双面牌。翻到黑暗面，+5、全员跳过、抽到指定颜色为止。'], en: ['Flip Side', "Two-sided cards. The dark side brings +5, skip everyone and draw till a colour."] },
  merciless: { zh: ['无情', '168 张，+6、+10、叠加、轮盘。手里到 25 张，直接出局。'], en: ['Merciless', "168 cards, +6, +10, stacking, roulette. Hold 25 and you are finished."] },
  launcher: { zh: ['发射器', '摸牌就是按机器。可能没事，也可能喷你一脸。'], en: ['Launcher', "Drawing means pressing the machine. Sometimes nothing. Sometimes everything."] },
  allwild: { zh: ['全万能', '每张都是万能牌。没有颜色，没有借口。'], en: ['All Wild', "Every card is wild. No colours, no excuses."] },
  flex: { zh: ['变身', '功能牌有两面，能量牌亮绿灯时才能用变身面。'], en: ['Flex', 'Action cards have two sides. Flex only while your power card is green.'] },
  dos: { zh: ['双双', '两个牌堆，数字相加也能出，同色还有奖励。'], en: ['Doubles', 'Two piles, number sums count, matching colours earn bonuses.'] },
  spin: { zh: ['转盘', '出旋涡牌就转转盘：换手牌、弃一色、双倍出牌……'], en: ['Spin', 'Play a swirl card and spin the wheel: swap hands, dump a colour, double plays…'] },
  dare: { zh: ['大冒险', '接受大冒险，或者摸 2 张。做没做到，全桌说了算。'], en: ['Dare', "Take the dare or draw 2. The table decides whether it counted."] },
  teams: { zh: ['组队', '两人一队：开局互传牌，队友先走完还会把一半手牌传给你。'], en: ['Teams', 'Two per team. Pass cards to your partner and win together.'] },
  party: { zh: ['派对', '大团体版：同点数一起出、指人摸牌、牌堆接力、绑定两人一起摸。'], en: ['Party', 'Big-group edition: same-value combos, Point Taken, Pile Up, linked players.'] },
  splash: { zh: ['暴雨', '暴雨万能牌：除了你，所有人都要摸牌。'], en: ['Downpour', 'Downpour wilds: everyone except you draws.'] },
  kart: { zh: ['赛车', '道具箱：氮气、机油、导弹、闪电、炸弹。'], en: ['Kart Rush', "Item crates: nitro, oil slick, missile, lightning, bomb."] },
  rulemaker: { zh: ['定规矩', '给数字定规矩，之后谁出这个数字，最慢做动作的人摸牌。'], en: ['Rule Maker', 'Give numbers a rule. When one is played, the slowest to do it draws.'] },
  liars: { zh: ['吹牛', '盖着出牌，随便你说是什么。有人信就行。'], en: ["Liar's", "Play face down and claim anything. You only need them to believe it."] },
  mini: { zh: ['迷你', '56 张，手牌 5 张，几分钟分胜负。'], en: ['Mini', "56 cards, 5 in hand, settled in minutes."] },
  showdown: { zh: ['对决', '对决牌：两个人比手速，慢的摸牌。'], en: ['Showdown', "Showdown cards: two players, one trigger. The slower one draws."] },
};
export const edName = (id) => pick(ED_TEXT[id] || ED_TEXT.classic)[0];
export const edDesc = (id) => pick(ED_TEXT[id] || ED_TEXT.classic)[1];

const COLOR = { zh: { r: '红', y: '金', g: '绿', b: '蓝', p: '玫红', t: '青', o: '橙', v: '紫', w: '万能' }, en: { r: 'Red', y: 'Gold', g: 'Green', b: 'Blue', p: 'Rose', t: 'Teal', o: 'Orange', v: 'Violet', w: 'Wild' } };

const SYM_NAME = {
  skip: ['跳过', 'Skip'], rev: ['反转', 'Reverse'], d1: ['+1', 'Draw One'], d2: ['+2', 'Draw Two'], d4: ['+4', 'Draw Four'], d5: ['+5', 'Draw Five'],
  skipall: ['全员跳过', 'Skip Everyone'], flip: ['翻面', 'Flip'], discall: ['全弃', 'Discard All'], trade: ['换手牌', 'Trade Hands'], hit1: ['发射 1', 'Hit 1'], hit2: ['发射 2', 'Hit 2'],
  point: ['指人', 'Point Taken'], dare: ['大冒险', 'Dare'], show: ['对决', 'Showdown'], fd2: ['变身 +2', 'Flex +2'], frev: ['变身反转', 'Flex Reverse'], fskip: ['变身跳过', 'Flex Skip'],
  wild: ['万能', 'Wild'], wd4: ['万能 +4', 'Wild +4'], wd2: ['万能 +2', 'Wild +2'], wdc: ['万能抽色', 'Wild Draw Colour'], wswap: ['万能换手', 'Wild Swap Hands'],
  wrd4: ['反转 +4', 'Wild Reverse +4'], wd6: ['万能 +6', 'Wild +6'], wd10: ['万能 +10', 'Wild +10'], wroul: ['颜色轮盘', 'Colour Roulette'], wdiscall: ['万能全弃', 'Wild Discard All'],
  wrd8: ['反转 +8', 'Wild Reverse +8'], wfinal: ['最终一击', 'Final Attack'], wsudden: ['突然死亡', 'Sudden Death'], wallhit: ['全员发射', 'All Hit'], whitfire: ['发射到底', 'Hit-Fire'],
  watk: ['瞄准攻击', 'Attack-Attack'], wrev: ['万能反转', 'Wild Reverse'], wskip: ['万能跳过', 'Wild Skip'], wskip2: ['跳过两人', 'Wild Skip Two'], wd2a: ['万能 +2', 'Wild +2'],
  wd4a: ['万能 +4', 'Wild +4'], wtd2: ['指定 +2', 'Targeted +2'], wfswap: ['强制换手', 'Forced Swap'], fwalld: ['变身全员 +2', 'Flex All Draw'], fwtd2: ['变身指定 +2', 'Flex Target +2'],
  fwd4: ['变身 +4', 'Flex Wild +4'], wallflip: ['全员翻能量', 'All Flip'], wdos: ['万能 2', 'Wild 2'], wnum: ['万能数字', 'Wild #'], wplay2: ['出两张', 'Wild Play Two'],
  wteam: ['队友出牌', 'Team Play'], wtd4: ['组队 +4', 'Team +4'], wpile: ['牌堆接力', 'Pile Up'], wlink: ['绑在一起', 'Drawn Together'], down1: ['暴雨 1', 'Downpour 1'], down2: ['暴雨 2', 'Downpour 2'],
  item: ['道具箱', 'Item Box'], wrule: ['改规矩', 'Rule Change'], wlchal: ['吹牛大挑战', "Liar's Challenge"], wdare: ['万能大冒险', 'Wild Dare'], ohana: ['一刀切', 'Even Out'], way: ['护盾', 'Shield'],
};

export function cardName(k) {
  if (!k) return '';
  const f = parse(k);
  const lang = L();
  const col = f.wild ? '' : COLOR[lang][f.c] || '';
  if (f.num) return lang === 'zh' ? `${col}${f.n}` : `${col} ${f.n}`;
  const nmv = SYM_NAME[f.s]?.[lang === 'zh' ? 0 : 1] || f.s;
  if (f.wild) return nmv;
  return lang === 'zh' ? `${col}${nmv}` : `${col} ${nmv}`;
}

const RULE_TXT = {
  num: ['匹配颜色或数字。', 'Match the colour or the number.'],
  skip: ['下一位跳过。', 'The next player loses their turn.'],
  rev: ['反转方向。两人时等于跳过。', 'Reverse direction. With two players it acts as a Skip.'],
  d1: ['下一位摸 1 张并跳过。', 'The next player draws 1 and is skipped.'],
  d2: ['下一位摸 2 张并跳过。', 'The next player draws 2 and is skipped.'],
  d4: ['下一位摸 4 张并跳过。', 'The next player draws 4 and is skipped.'],
  d5: ['下一位摸 5 张并跳过。', 'The next player draws 5 and is skipped.'],
  skipall: ['其他人全部跳过，你再出一次。', 'Skip everyone else; you play again.'],
  flip: ['整桌翻面：手牌、牌堆全部换成另一面。', 'Flip everything: hands and piles switch sides.'],
  discall: ['把手里同色的牌全部弃掉。', 'Discard every card of this colour from your hand.'],
  trade: ['和指定玩家交换全部手牌。不能用它收尾。', 'Trade hands with a player. You cannot go out on it.'],
  hit1: ['下一位按发射器 1 次。', 'The next player presses the launcher once.'],
  hit2: ['下一位按发射器 2 次。', 'The next player presses the launcher twice.'],
  point: ['数 3 声，大家同时指一个人，每被指一次摸 1 张（最多 5）。', 'Count 3-2-1, everyone points at someone; draw 1 per finger (max 5).'],
  dare: ['下一位：做大冒险，或者摸 2 张。', 'Next player: do the dare or draw 2.'],
  show: ['你和下一位比手速，慢的人摸牌。', 'You and the next player race; the slower one draws.'],
  fd2: ['正面：+2 并跳过。变身：其他人各摸 1，不跳过。', 'Regular: +2 and skip. Flex: everyone else draws 1, no skip.'],
  frev: ['正面：反转。变身：反转并跳过一人。', 'Regular: reverse. Flex: reverse, then skip one player.'],
  fskip: ['正面：跳过。变身：全员跳过，回到你。', 'Regular: skip. Flex: skip everyone, back to you.'],
  wild: ['任何时候都能出，选一个颜色。', 'Play any time and choose a colour.'],
  wd4: ['选颜色，下一位摸 4 张并跳过。手里有当前颜色时出它，会被质疑。', 'Choose a colour; the next player draws 4 and is skipped. Only legal if you hold no card of the current colour, and it can be challenged.'],
  wd2: ['选颜色，下一位摸 2 张并跳过。可被质疑。', 'Choose a colour; the next player draws 2 and is skipped. It can be challenged.'],
  wdc: ['选颜色，下一位一直摸到这个颜色为止。', 'Choose a colour; the next player draws until they get it.'],
  wswap: ['和任意玩家交换手牌，再选颜色。', 'Swap hands with any player, then choose a colour.'],
  wrd4: ['反转方向，新的下一位摸 4 张。', 'Reverse, then the next player draws 4.'],
  wd6: ['下一位摸 6 张并跳过。', 'The next player draws 6 and is skipped.'],
  wd10: ['下一位摸 10 张并跳过。', 'The next player draws 10 and is skipped.'],
  wroul: ['下一位自己选颜色，翻牌直到翻出这个颜色，全部收下。', 'The next player names a colour and turns cards until it appears, keeping them all.'],
  wdiscall: ['选颜色，并弃掉手里这个颜色的所有牌。', 'Choose a colour and discard all your cards of it.'],
  wrd8: ['反转方向，新的下一位摸 8 张。', 'Reverse, then the next player draws 8.'],
  wfinal: ['亮出手牌：每张功能/万能牌让下一位摸 1。7 张以上：下一位摸 25，其他人各摸 5。', 'Reveal your hand: the next player draws 1 per action or wild. 7 or more: they draw 25 and everyone else draws 5.'],
  wsudden: ['所有人（包括你）摸到 24 张。', 'Everyone, you included, draws up to 24 cards.'],
  wallhit: ['其他人每人按一次发射器。', 'Everyone else presses the launcher once.'],
  whitfire: ['下一位一直按，直到发射器喷牌。', 'The next player presses until the launcher fires.'],
  watk: ['指定一人按发射器 2 次。', 'Pick a player; they press the launcher twice.'],
  wrev: ['反转方向。', 'Reverse direction.'], wskip: ['下一位跳过。', 'The next player is skipped.'], wskip2: ['接下来两人都跳过。', 'The next two players are skipped.'],
  wd2a: ['下一位摸 2 张并跳过。', 'The next player draws 2 and is skipped.'], wd4a: ['下一位摸 4 张并跳过。', 'The next player draws 4 and is skipped.'],
  wtd2: ['指定任意玩家摸 2 张，不跳过。', 'Any player you choose draws 2. No skip.'], wfswap: ['必须和一位玩家交换手牌。', 'You must swap hands with another player.'],
  fwalld: ['正面：万能。变身：其他人各摸 2。', 'Regular: wild. Flex: everyone else draws 2.'], fwtd2: ['正面：万能。变身：指定一人摸 2。', 'Regular: wild. Flex: a player you choose draws 2.'],
  fwd4: ['正面：万能 +4（可质疑）。变身：指定一人摸 4。', 'Regular: wild +4 (challengeable). Flex: a player you choose draws 4.'],
  wallflip: ['所有人的能量牌翻面，再选颜色。', 'Everyone flips their power card, then choose a colour.'],
  wdos: ['当作任意颜色的 2。', 'Counts as a 2 of any colour.'], wnum: ['这个颜色的任意数字 1–10。', 'Any number 1–10 in its colour.'],
  wplay2: ['下一位至少要出 2 张，否则摸 2 张并跳过。', 'The next player must play at least 2 cards or draw 2 and be skipped.'],
  wteam: ['轮到你的队友出牌。队友出不了，你摸 2 张。', 'Play jumps to your partner. If they cannot play, you draw 2.'],
  wtd4: ['下一位摸 2 并跳过，他的队友也摸 2。', 'The next player draws 2 and is skipped, and their partner draws 2.'],
  wpile: ['翻出一张开小牌堆，大家必须跟同色，接不上的人收下整堆。', 'Start a mini-pile; everyone must follow its colour. The first who cannot takes the whole pile.'],
  wlink: ['指定两人绑在一起：一个摸牌，另一个也摸同样多。', 'Link two players: whenever one draws, the other draws the same.'],
  down1: ['选颜色，其他人各摸 1。', 'Choose a colour; everyone else draws 1.'], down2: ['选颜色，其他人各摸 2。', 'Choose a colour; everyone else draws 2.'],
  item: ['翻开牌堆顶，使用它的道具。', 'Turn over the top card and use its item.'],
  wrule: ['改写一条已有的规矩，再选颜色。', 'Rewrite an existing rule, then choose a colour.'],
  wlchal: ['选颜色。其他人各盖一张这个颜色的牌，你来拆穿。', 'Choose a colour. Everyone else lays a card face down claiming it; you call the liars.'],
  wdare: ['选颜色，下一位做大冒险或摸 2。', 'Choose a colour; the next player does a dare or draws 2.'],
  ohana: ['超过 4 张的人弃到 4 张，不到 4 张的人摸到 4 张。', 'Everyone above 4 cards discards down to 4; everyone below draws up to 4.'],
  way: ['有人让你摸牌时，把它转给任意玩家。', 'When a draw is aimed at you, send it to any player.'],
};
export function ruleText(k, ed) {
  const f = parse(k);
  const i = L() === 'zh' ? 0 : 1;
  const extra = [];
  if (f.x === 's') extra.push(['旋涡：出完转转盘。', 'Swirl: spin the wheel.'][i]);
  if (f.x === 'h') extra.push(['可定规矩。', 'Can create a rule.'][i]);
  if (f.x === 'p') extra.push(['你和队友各传 1 张。', 'You and your partner pass 1 card.'][i]);
  if (f.x === 'f') extra.push(['出牌时翻转你的能量牌。', 'Flips your power card.'][i]);
  if (f.x === 'l') extra.push(['吹牛牌：盖着出，可以乱说。', "Liar's card: play it face down and claim anything."][i]);
  if (ed === 'merciless' && f.num && f.n === 10) extra.push(['再出一次。', 'Play again.'][i]);
  const base = f.num ? RULE_TXT.num[i] : (RULE_TXT[f.s] || RULE_TXT.wild)[i];
  return [base, ...extra].join(' ');
}

const DARES = {
  family: {
    zh: ['十秒内不许说话，也不许笑', '用唱的报你的名字', '做 5 个深蹲', '讲一个冷笑话，没人笑也得讲完', '模仿桌上一个人，直到大家猜出是谁', '单脚站 10 秒', '用播音腔说“我输定了”', '用另一种口音说“最后一张”', '5 秒内说出 5 种酒', '用机器人的语气念你的手牌数量', '盯着一个人看 10 秒，先笑的算输', '真诚地夸右边的人一句'],
    en: ['Say nothing and do not smile for 10 seconds', 'Sing your own name', 'Do 5 squats', 'Tell a terrible joke and finish it', 'Impersonate someone here until they are named', 'Stand on one foot for 10 seconds', 'Say "I am going to lose" like a newsreader', 'Say "one left" in another accent', 'Name 5 drinks in 5 seconds', 'Read out your card count like a machine', 'Hold eye contact with someone for 10 seconds', 'Pay the player on your right a sincere compliment'],
  },
  showoff: {
    zh: ['跳 10 秒舞，不许敷衍', '摆一个杂志封面的姿势', '唱一句你最爱的歌', '学一个明星说话', '用三个词形容自己，不许谦虚', '摆一个武打动作并保持 5 秒', '给手边的东西现编一段广告', '念一段电影反派的台词', '展示一个没人知道的本事', '像拳赛主持那样介绍下一位', '从这头走到那头，走出气场', '演一段被背叛的戏'],
    en: ['Dance for 10 seconds and commit to it', 'Hold a magazine-cover pose', 'Sing a line of your favourite song', 'Impersonate a celebrity', 'Describe yourself in three words, no modesty', 'Strike a fighting stance and hold it for 5 seconds', 'Sell us the nearest object like an advert', 'Deliver a film villain line', 'Show a talent nobody here knows about', 'Introduce the next player like a boxing announcer', 'Cross the room like you own it', 'Act out being betrayed'],
  },
  daredevil: {
    zh: ['20 秒内不准笑', '说出桌上谁最不会打牌', '说出你手里最烂的一张牌', '把手机给左边的人看 5 秒', '讲一件你最近做过的蠢事', '一口气说完一段绕口令', '承认一件你从没跟这桌人说过的事', '做 10 个深蹲', '喝一大口水，憋住 10 秒再咽', '大声说“我最强”，要让人信', '说出你最想看谁输', '让右边的人给你起外号，用到这局结束'],
    en: ['Do not smile for 20 seconds', 'Name the worst player at this table', 'Name the worst card in your hand', 'Show your screen to your left for 5 seconds', 'Describe the last stupid thing you did', 'Say a tongue twister in one breath', 'Admit something nobody here knows', 'Do 10 squats', 'Take a mouthful of water and hold it for 10 seconds', 'Say "I am the best here" and make us believe it', 'Say who you most want to see lose', 'Take a nickname from the player on your right until this round ends'],
  },
};
export function dareText(i, list = 'family') {
  const arr = (DARES[list] || DARES.family)[L()];
  return arr[(i || 0) % arr.length];
}

const HOUSE = {
  zh: ['摸鼻子', '说“我认输”', '拍手两下', '举手', '站起来', '摸头', '说出当前颜色', '竖大拇指', '捂住脸', '对下一位点头', '说“最后一张”', '敲两下桌子'],
  en: ['Touch your nose', 'Say "I fold"', 'Clap twice', 'Raise your hand', 'Stand up', 'Touch your head', 'Say the current colour', 'Thumbs up', 'Cover your face', 'Nod at the next player', 'Say "one left"', 'Knock on the table twice'],
};
export function houseRule(r) {
  if (!r) return '';
  if (r.text) return r.text;
  return HOUSE[L()][r.id] || '';
}

const RULE_NAMES = {
  stack: ['叠加 +N', 'Stack draw cards'], deflect: ['跳过/反转转移', 'Skip or Reverse passes it on'], sevenO: ['7 换牌，0 传牌', '7 swaps, 0 passes'], multi: ['同点数一起出', 'Same-value combos'],
  draw: ['摸牌', 'Drawing'], force: ['摸到能出就必须出', 'Must play a playable draw'], drawPlay: ['摸牌后还能出任意牌', 'Draw, then play any card'],
  challenge: ['可以质疑 +4', 'Wild +4 can be challenged'], wd4Any: ['+4 随时可出', 'Wild +4 any time'], noFinishAction: ['不能用功能牌收尾', "Can't finish on an action"],
  penalty: ['忘喊罚几张', 'Missed-call penalty'], mercy: ['25 张出局', 'Out at 25 cards'], limit: ['手牌上限', 'Card limit'], untilEnd: ['打到最后排名', 'Play on to rank everyone'],
  lastStanding: ['最后留牌的人赢', 'Last one holding cards wins'], robo: ['机器人裁判', 'Robo referee'],
};
export const ruleName = (k) => (RULE_NAMES[k] || [k, k])[L() === 'zh' ? 0 : 1];

const OPT_NAMES = {
  swap: ['加入换手万能牌', 'Add Wild Swap Hands'], events: ['加入特殊万能牌', 'Add special wilds'], exp: ['扩展包', 'Expansion pack'], gen: ['版本', 'Generation'],
  temper: ['发射器脾气', 'Launcher temper'], mode: ['玩法', 'Layout'], wheel: ['转盘版本', 'Wheel'], list: ['大冒险清单', 'Dare list'],
};
export const optName = (k) => (OPT_NAMES[k] || [k, k])[L() === 'zh' ? 0 : 1];

const CHOICES = {
  stack: { off: ['不叠', 'Off'], same: ['同数值', 'Same value'], up: ['同级或更大', 'Equal or bigger'], any: ['随便叠', 'Any on any'] },
  draw: { one: ['摸 1 张', 'Draw 1'], match: ['摸到能出', 'Until playable'] },
  penalty: { 2: ['2 张', '2 cards'], 4: ['4 张', '4 cards'] },
  limit: { 0: ['不限', 'Off'], 10: ['10', '10'], 15: ['15', '15'], 20: ['20', '20'], 25: ['25', '25'] },
  gen: { g3: ['2022 版', '2022'], g2: ['2010 版', '2010'], g1: ['1999 版', '1999'] },
  temper: { tame: ['温和', 'Tame'], classic: ['正常', 'Normal'], savage: ['暴躁', 'Savage'] },
  mode: { two: ['两个牌堆', 'Two piles'], row: ['中间一排（2017）', 'Centre row (2017)'] },
  wheel: { 2024: ['2024 版', '2024'], 2005: ['2005 版', '2005'] },
  list: { family: ['温和', 'Mild'], showoff: ['爱现', 'Show-off'], daredevil: ['胆大', 'Daredevil'] },
};
export const choiceName = (k, v) => (CHOICES[k]?.[v] || [String(v), String(v)])[L() === 'zh' ? 0 : 1];

const WHEEL = {
  r: ['摸到红', 'Draw to Red'], b: ['摸到蓝', 'Draw to Blue'], g: ['摸到绿', 'Draw to Green'], y: ['摸到金', 'Draw to Gold'], wildColor: ['选色摸', 'Wild colour draw'],
  discColor: ['弃一色', 'Discard a colour'], swap: ['换手牌', 'Swap hands'], x2: ['双倍出牌', 'Double play'], almost: ['只剩 2 张', 'Almost out'], discNum: ['弃一个数字', 'Discard a number'],
  drawStar: ['摸到星牌', 'Draw a star'], show: ['亮手牌', 'Show your hand'], tour: ['环游世界', 'World tour'], draw2: ['其他人 +2', 'Others draw 2'], unoSpin: ['抢喊', 'Shout it'],
};
export const wheelName = (r) => (WHEEL[r] || [r, r])[L() === 'zh' ? 0 : 1];

const ROBO = {
  rev: ['方向反转', 'Direction reversed'], pass: ['每人传一张给下家', 'Everyone passes a card on'], all1: ['所有人摸 1 张', 'Everyone draws 1'],
  shed: ['手牌最多的人弃 1 张', 'Biggest hands drop a card'], color: ['颜色随机换了', 'Random colour change'], skip: ['下一位被跳过', 'The next player is skipped'],
};
export const roboName = (k) => (ROBO[k] || [k, k])[L() === 'zh' ? 0 : 1];

const ITEMS = { mushroom: ['氮气', 'Nitro'], banana: ['机油', 'Oil Slick'], shell: ['导弹', 'Missile'], lightning: ['闪电', 'Lightning'], bomb: ['炸弹', 'Bomb'] };
export const itemName = (k) => (ITEMS[k] || [k, k])[L() === 'zh' ? 0 : 1];

export const callWord = (dos) => (dos ? t('callTwo') : t('callOne'));

const zh = {
  logTitle: '牌局记录', chatTitle: '聊天', seatTaken: '这个座位已经有人在用了。',
  gameName: '最后一张', docTitle: '最后一张 One Left! · 夜来客', tagline: '先出完手牌的人赢，其他人陪着难受。17 种玩法，官方规则或老规矩。',
  callOne: '最后一张', callTwo: '剩两张',
  back: '夜来客', yourName: '你的名字', namePh: '输入名字', randName: '随机名字', avatar: '换头像', pickToken: '选头像', pickColor: '选颜色',
  create: '开房间', codePh: 'ABCDE', join: '加入', resumeTxt: '你刚才在当房主：', resume: '回到房间', forget: '不要了', install: '装到手机', rules: '规则', credits: '说明',
  factPlayers: '2–40 人', factEditions: '{n} 种玩法', factVoice: '内置语音和聊天',
  howTitle: '怎么玩', how1: '对颜色或数字', how1d: '出一张同色或同数字的牌，出不了就摸牌。',
  how2: '万能牌随时出', how2d: '选一个颜色，+4 让下一位摸 4 张。', how3: '+2 可以叠加', how3d: '老规矩：+2 叠 +2，+4 叠在 +2 上，全砸给接不住的人。',
  how4: '剩一张要喊', how4d: '忘了喊又被抓到，罚摸 2 张。没人会提醒你。',
  players: '玩家', presets: '规则', invite: '邀请朋友', start: '开始游戏', waitHost: '等房主开始…', addBot: '加机器人', add5: '加 5 个', nobots: '清空机器人',
  emptySeat: '空位', remove: '移出', needMore: '还差 {n} 人', readyGo: '{n} 人就位，可以开始', needEven: '组队需要 4 人以上的双数', need2: '至少要 2 个人', change: '换玩法', edition: '玩法',
  pickEdition: '选玩法', pre_official: '官方规则', pre_officiald: '照说明书玩，7 换 0 传可另开', pre_house: '平时玩法', pre_housed: '叠加 +2/+4、同点数一起出',
  pre_custom: '自定义', pre_customd: '自己调每一条规则', pre_customOn: '已经改过规则',
  chip_stack: '叠加：{v}', rk_sevenO: '7 换 0 传', rk_multi: '同点数一起出', chipTimer: '每回合 {s} 秒', chipNoTimer: '不限时', chipScore: '先到 {n} 分', chipOneRound: '一局定胜负', chipDecks: '{n} 副牌',
  customTitle: '规则设置', s_edition: '{ed} 选项', s_rules: '规则', s_table: '牌桌', s_timer: '回合计时', s_timerd: '默认不限时，房主可以催', s_turn: '每回合', s_scoring: '计分',
  s_scoringd: '赢家拿下其他人手里的分数，先到目标分的人获胜', s_target: '目标分', secs: '{n} 秒', resetOfficial: '恢复官方规则', resetHouse: '恢复平时玩法', done: '好了',
  rd_stack: '被 +N 时能不能叠一张再传下去', rd_draw: '没牌能出时怎么摸', rd_penalty: '剩一张不喊被抓到的罚牌',
  rd_deflect: '被叠加时，同色跳过或反转可以把它转给别人', rd_sevenO: '出 7 和人换手牌，出 0 所有人传手牌', rd_multi: '点数或功能相同的牌可以一次全出，不分颜色，万能牌也行。+N 相加，跳过累计，反转两两抵消，其他效果只算一次。最后一张决定颜色。', rd_force: '摸到能出的牌就自动打出',
  rd_drawPlay: '摸完牌之后，任何能出的牌都可以出', rd_challenge: '被 +4 的人可以质疑对方是不是在偷鸡', rd_wd4Any: '+4 不受颜色限制，也不能质疑',
  rd_noFinishAction: '最后一张必须是数字牌', rd_mercy: '手牌到 25 张直接出局', rd_limit: '手牌超过这个数就输了，直接出局。游戏会更快结束', chip_limit: '上限 {n} 张', overSub: '手里 {n} 张，超过 {m} 张上限', nearLimit: '再多 {n} 张就出局', l_enter: '{a} 中途加入，拿了 {n} 张牌', rd_untilEnd: '有人出完继续打，排出每个人的名次',
  rd_lastStanding: '反过来玩：最后还拿着牌的人赢', rd_robo: '每隔几回合随机来一条突发规则',
  optd_swap: '2018 版多一张：和任何人换手牌', optd_events: '加入“一刀切”和“护盾”', optd_exp: '10 再出、+8、最终一击、突然死亡、硬币', optd_gen: '发射器游戏有三代牌组',
  optd_temper: '发射器喷牌的频率和数量', optd_mode: '2017 原版是中间一排牌，新版是两个牌堆', optd_wheel: '2024 版自己转，2005 版下一位转', optd_list: '大冒险的内容风格',
  turnYou: '轮到你', turnOf: '{name} 的回合', turnNext: '下一个：{name}', turnNextYou: '下一个就是你', you: '你', botName: '机器人 {n}',
  deck: '牌堆', launcher: '发射器', pileN: '牌堆 {n}', centerRow: '中间一排', stacked: '已叠 {n} 张', pileUp: '{col}色接力', darkSide: '黑暗面', lightSide: '光明面',
  x2on: '双倍出牌', need2b: '{a} 要出 2 张', liarClaim: '{a} 说这是 {c}', callLiar: '吹牛', shownHand: '{a} 亮出了手牌：',
  c_r: '红', c_y: '金', c_g: '绿', c_b: '蓝', c_p: '玫红', c_t: '青', c_o: '橙', c_v: '紫', c_w: '万能',
  now_over: '本局结束', watching: '你在观战', now_wait: '等 {name} 出牌', now_stackOther: '{a} 被 +{n} 了…', now_need2: '你要一次出至少 2 张，不然摸 2 张',
  now_dosDrawn: '摸到了：能出就出，不然点“下一位”', now_row: '选手牌，再点中间的牌：一张相等，或两张加起来相等', now_dos: '选一两张牌，再点要出到的牌堆',
  now_stackHit: '你要按发射器 {n} 次，或者叠一张发射牌', now_until: '你要一直摸到那个颜色，或者质疑', now_stack: '接下 {n} 张，除非你能叠', now_pile: '必须出{col}色或万能牌，否则收下整堆',
  now_drawn: '刚摸的牌能出就出，不出就点“留着”', now_x2: '双倍出牌：可以再出一张数字牌', now_act: '出一张牌，或者摸牌', now_chooseOther: '等 {a} 做选择',
  now_choose: '你来选', now_press: '按下去，还剩 {n} 次', now_pressOther: '{a} 在按发射器…', now_spin: '转转盘', now_spinOther: '{a} 在转转盘…',
  now_unoSpin: '抢喊！第一个喊的人可以弃一张', now_race: '快做动作：{r}', now_dareMe: '去做大冒险，大家在投票', now_vote: '{a} 做到了吗？投票',
  now_point: '指一个人', now_duelMe: '对决。看到“开”就点', now_duel: '{a} 对决 {b}', now_pass: '选 {n} 张传给 {b}', now_passWait: '等大家传牌…',
  now_lput: '盖一张牌，说它是{col}色几', now_lputWait: '等大家盖牌…', now_lpick: '拆穿谁在吹牛？', now_lpickWait: '{a} 在决定拆穿谁…',
  draw1: '摸牌', drawMatch: '摸到能出', press1: '按发射器', takeN: '收下 +{n}', takeHits: '按 {n} 次', takeUntil: '摸到那个颜色', takePile: '收下牌堆（{n}）',
  keepPass: '留着，下一位', endTurn: '结束回合', challenge: '质疑', take2skip: '摸 2 张，跳过', placeRow: '放一张到中间', passTurn: '下一位', dosPlay: '已选 {n} 张：点牌堆', comboPlay: '出 {n} 张', comboAll: '{n} 张全出',
  catch: '抓', sort: '排序', peekHand: '看 {a} 的手牌', noHand: '没有手牌', youOut: '你出局了。坐着看吧。', youDone: '你先走了，看他们收尾。',
  oneArmed: '出牌时会自动喊', cantPlay: '这张现在出不了', coinArmed: '下一张摸牌卡加倍', coinOff: '取消硬币', coinNoMercyd: '加倍硬币：你下一张 +N 加倍', coinMercyd: '重来硬币：弃掉全部手牌，重摸 7 张',
  pickColor2: '选一个颜色', pickColorDos: '万能牌当作哪个颜色？', pickNumber: '当作数字几？', pickRowNumber: '中间这张当作数字几？', pickSwap: '和谁换？',
  pickTarget: '{c}：选一个人', pickWay: '把它转给谁？', pickLink1: '绑第一个人', pickLink2: '绑第二个人', pickDiscNum: '弃哪个数字？', youHave: '你有 {n} 张',
  nobody: '没人可选', nCards: '{n} 张', flexQ: '用哪一面？', flexReg: '正面', flexFlex: '变身面',
  flexd_fd2: '其他人各摸 1，不跳过', flexd_frev: '反转并跳过一人', flexd_fskip: '全员跳过，回到你', flexd_fwalld: '其他人各摸 2', flexd_fwtd2: '指定一人摸 2', flexd_fwd4: '指定一人摸 4',
  liarTitle: '这张牌你要说是什么？', liarHint: '盖着出。说什么牌，就照什么牌的效果。被拆穿要收回再罚 1 张。', liarTruth: '说实话：{c}', claimNo: '这张说法现在出不了',
  dosPickFirst: '先选手牌', dosPickPile: '现在点要出到的牌堆', dosQueued: '已安排 {n} 处', dosMore: '还要出到别的牌堆吗？', dosSendNow: '就这样出', dosAddMore: '再出一处', dosAddMored: '选牌，再点另一个牌堆',
  pressDud: '空响', pressTitle: '发射器', pressFire: '一直按到它喷牌为止', pressN: '还要按 {n} 次（喷牌就停）', press: '按', spinTitle: '转盘', spinMine: '你出了旋涡牌，转吧', spinNext: '上家出了旋涡牌，这一转代替你的回合', spin: '转',
  raceT: '数字 {v} 的规矩', unoSpinT: '抢喊', raceDone: '做到了', shout: '我先', didIt: '我做了', dareT: '{a} 的大冒险', dareDoIt: '去做！大家在投票',
  voted: '已投票', dareOk: '过了', dareNo: '没过', pointT: '指人', pointHint: '点一个人，每被指一次摸 1 张', pointed: '你指了 {a}', pointDone: '已指 {n} 人',
  duelT: '对决', duelStake: '输的人摸 {n} 张', duelGo: '开', duelWait: '等一下…', roulPick: '你选颜色，翻到为止', spinDrawPick: '摸到哪个颜色为止？', spinDiscPick: '弃掉哪个颜色？',
  shellPick: '导弹打谁？', dareFor: '你的大冒险', dareGo: '我来做', dareDraw: '摸 2 张算了', almostT: '弃掉 {n} 张，只留 2 张', unoSpinPick: '你抢到了！弃一张', rowAddT: '选 {n} 张放到中间',
  pickCards: '选 {n} 张', confirm: '确定', passT: '选 {n} 张给 {b}', passHint: '不能提示队友', passGo: '传过去',
  lputT: '盖一张，说它是{col}色', lputHint: '可以说实话，也可以吹牛。', lclaim: '你说它是{col}几？', lpickT: '拆穿谁？', lpickHint: '按顺序翻开，遇到说实话的就停。吹牛的收回再罚 1 张。', claims: '说是 {c}',
  lpickGo: '谁都不拆', lpickGoN: '拆穿 {n} 人', ruleNewT: '给数字 {v} 定个规矩', ruleChangeT: '改一条规矩', ruleHint: '之后有人出这个数字，所有人都要做，最慢的人摸 1 张。', rulePh: '或者自己写一条…', ok: '好',
  tc_winYou: '你赢了', tc_win: '{name} 赢了', tc_over: '本局结束', tc_pts: '拿下 {n} 分', tc_dark: '黑暗面', tc_light: '回到光明面', tc_rotate: '手牌全部传走',
  tc_caught: '{a} 被抓了', tc_caughtSub: '{b} 没打算放过', tc_guilty: '质疑成功', tc_guiltySub: '{a} 在偷鸡，被罚', tc_clean: '质疑失败', tc_cleanSub: '{a} 是清白的，{b} 多罚 2 张',
  tc_mercy: '{a} 出局', tc_mercySub: '手里 {n} 张，不留情', tc_robo: '机器人裁判', tc_final: '最后一击：{n}', tc_sudden: '突然死亡：全员 24 张', tc_liarTrue: '{a} 说的是真话', tc_liarLie: '{a} 在说谎',
  tc_duelLose: '{a} 慢了', tc_rule: '数字 {v} 的新规矩', tc_pile: '牌堆接力',
  stk_skip: '跳过', stk_skipall: '全员跳过', stk_skip2: '跳过两人', stk_rev: '反转', stk_discall: '同色全弃', stk_swap: '换手牌', stk_deflect: '转走了',
  itemd_mushroom: '再出一次', itemd_banana: '上一位摸 2 张', itemd_shell: '指定一人摸 1 张', itemd_lightning: '其他人各摸 1，你再出一次', itemd_bomb: '你摸 2 张，但能选颜色',
  tc_card: '只剩一张', tc_cards: '只剩两张', tc_ohana: '全员 4 张', tc_allDraw: '其他人各摸 {n} 张', tc_link: '铐在一起', now_next: '下一个：{name}', tc_lose: '该付账了',
  power: '能量牌', teamWin: '{a} 和 {b} 这一队赢了', toTarget: '先到 {n} 分的人赢', scoresTitle: '总分', leftTitle: '剩余手牌', colLeft: '剩牌 · 分', colTotal: '总分', colWins: '胜场', colCards: '手牌',
  nextRound: '下一局', again: '再来一局', toLobby: '回大厅', waitNext: '等房主开下一局…', boardTitle: '排行', menu: '菜单', lang: '语言', sound: '音效', quality: '画面',
  q_auto: '自动', q_low: '省电', q_med: '中', q_high: '高', hostTools: '房主工具', backLobby: '回大厅', offline: '离线', nobodyElse: '没有其他人', leave: '离开房间', leaveQ: '确定要离开吗？',
  yes: '离开', no: '留下', react: '表情', chatPh: '说点什么…', send: '发送', close: '关闭', cancel: '取消', copyLink: '复制链接', share: '分享', copied: '链接已复制',
  inviteMsg: '来玩最后一张！房间号', joining: '正在加入 {code}…', joined: '加入成功', spectate: '游戏进行中，你先观战，下局发牌给你。', kicked: '房主把你移出房间了。', hiccup: '网络卡了一下，重新连接中…',
  notFound: '找不到房间 {code}', cantConnect: '连不上房间', cantReach: '连不上服务器', codeLen: '房间码是 5 位', needName: '先输入名字',
  creditsBody: '最后一张是夜来客的原创游戏，玩法来自经典的出牌游戏家族，名字、牌面和美术都是我们自己做的，不代表任何品牌。我们只记录匿名的游玩次数。',
  err_not_now: '现在不能这样做', err_illegal: '这张出不了', err_need_color: '要先选颜色', err_need_target: '要先选一个人', err_need_targets: '要选两个人', err_need_claim: '要说这张是什么牌',
  err_no_card: '你没有这张牌', err_not_your_turn: '还没轮到你', err_only_drawn: '摸牌后只能出刚摸的那张', err_bad_combo: '这几张不能一起出', err_already: '这回合已经摸过了', err_draw_first: '先摸牌', err_too_late: '晚了一步',
  err_need_two: '至少要出 2 张', err_need_number: '要选数字', err_bad: '操作不对', err_pick: '要选 {n} 张',
  l_start: '{ed}开局，{n} 人', l_play: '{a} 出了 {c}', l_combo: '{a} 一次出了 {n} 张 {c}', l_comboWild: '{a} 一次出了 {n} 张 {c}，选{col}色', l_playWild: '{a} 出了 {c}，选{col}色', l_draw: '{a} 摸了 {n} 张', l_take: '{a} 收下 {n} 张',
  l_stack: '{a} 叠加，{b} 面对 +{n}', l_deflect: '{a} 把 +{n} 转给 {b}', l_way: '{a} 用护盾把 {n} 张转给 {b}', l_until: '{a} 摸了 {n} 张才摸到{col}色', l_roul: '{a} 选了{col}色',
  l_pressHit: '{a} 按发射器：喷出 {n} 张', l_pressMiss: '{a} 按发射器：没反应', l_flipDark: '翻到黑暗面', l_flipLight: '翻回光明面', l_swap: '{a} 和 {b} 换了手牌', l_rotate: '所有人传手牌',
  l_discall: '{a} 弃掉 {n} 张{col}色', l_discnum: '{a} 弃掉 {n} 张 {v}', l_shed: '{a} 弃了 {n} 张', l_call: '{a}：{w}', l_caught: '{a} 被 {b} 抓到没喊，罚 {n} 张',
  l_chalGuilty: '{a} 质疑成功，{b} 被罚', l_chalClean: '{a} 质疑失败，{b} 是清白的', l_mercy: '{a} 手牌 {n} 张，出局', l_out: '{a} 出完了', l_win: '{a} 赢了这局（{n} 分）', l_end: '本局结束',
  l_again: '{a} 再出一次', l_x2: '{a} 可以再出一张', l_powerOn: '{a} 能量亮绿灯', l_powerOff: '{a} 能量变红灯', l_allflip: '{a} 让所有人翻能量牌', l_allDraw: '{a}：其他人各摸 {n}',
  l_final: '{a} 最终一击（{n}）', l_sudden: '{a} 突然死亡', l_coinMercy: '{a} 用了重来硬币', l_coinNo: '{a} 用了加倍硬币', l_spin: '{a} 转到：{r}', l_team: '{a} 把回合交给 {b}', l_teamDraw: '{a} 和 {b} 各摸 {n}',
  l_passed: '{a} 传了 {n} 张给 {b}', l_pile: '{a} 开了{col}色接力', l_pileTake: '{a} 收下 {n} 张接力牌', l_link: '{a} 把 {x} 和 {y} 绑在一起', l_linked: '{a} 被绑定，跟着摸 {n} 张',
  l_point: '指人结束', l_item: '{a} 的道具：{i}', l_rule: '{a} 给 {v} 定规矩：{r}', l_ruleChange: '{a} 把 {v} 的规矩改成：{r}', l_raceEnd: '最慢：{a}，罚 1 张', l_dareGo: '{a} 接受大冒险',
  l_dareOk: '{a} 大冒险成功', l_dareFail: '{a} 大冒险失败，摸 2 张', l_duelEarly: '{a} 抢跑，摸 {n} 张', l_duelLose: '{a} 慢了，摸 {n} 张', l_duelNone: '没人动', l_liarTrue: '{a} 拆穿失败，{b} 是真的',
  l_liarLie: '{a} 拆穿了 {b} 的牛皮', l_lchal: '{a} 的吹牛大挑战结束', l_ohana: '{a}：一刀切，全员 4 张', l_robo: '机器人裁判：{r}', l_reshuffle: '洗牌',
  l_dos: '{a} 出了 {c}', l_dosMatch: '{a} 用 {c} 配 {on}', l_dosMatchColor: '{a} 用 {c} 同色配 {on}', l_rowAdd: '{a} 往中间放了 {n} 张', l_timeout: '{a} 超时', l_hurry: '房主催 {a}', l_color: '{a} 选了{col}色',
};

const en = {
  logTitle: 'Game log', chatTitle: 'Chat', seatTaken: 'That seat is already taken.',
  gameName: 'One Left!', docTitle: 'One Left! · The Latecomers', tagline: 'First to empty their hand wins. Everyone else pays. 17 editions, official or house rules.',
  callOne: 'One left', callTwo: 'Two left',
  back: 'The Latecomers', yourName: 'Your name', namePh: 'Enter a name', randName: 'Random name', avatar: 'Change avatar', pickToken: 'Pick an avatar', pickColor: 'Pick a colour',
  create: 'Create room', codePh: 'ABCDE', join: 'Join', resumeTxt: 'You were hosting room', resume: 'Back to room', forget: 'Forget it', install: 'Install the app', rules: 'Rules', credits: 'About',
  factPlayers: '2–40 players', factEditions: '{n} editions', factVoice: 'Voice and chat built in',
  howTitle: 'How to play', how1: 'Match colour or number', how1d: 'Play a card of the same colour or number. If you cannot, draw.',
  how2: 'Wilds any time', how2d: 'Pick a colour. A wild +4 makes the next player draw 4.', how3: 'Stack the +2s', how3d: 'House rule: +2 on +2, +4 on +2. Whoever runs out of answers takes it all.',
  how4: 'Call one left', how4d: 'Forget and get caught: draw 2. Nobody will remind you.',
  players: 'Players', presets: 'Rules', invite: 'Invite', start: 'Start game', waitHost: 'Waiting for the host to start…', addBot: 'Add a bot', add5: 'Add 5', nobots: 'Clear bots',
  emptySeat: 'Empty', remove: 'Remove', needMore: '{n} more to start', readyGo: '{n} seated. Ready when you are.', needEven: 'Teams needs an even number, 4 or more', need2: 'You need at least 2 players', change: 'Change', edition: 'Edition',
  pickEdition: 'Pick an edition', pre_official: 'Official rules', pre_officiald: 'By the rule sheet; 7-0 is optional', pre_house: 'House rules', pre_housed: 'Stack +2/+4, same-value combos',
  pre_custom: 'Custom', pre_customd: 'Tune every rule yourself', pre_customOn: 'You changed some rules',
  chip_stack: 'Stacking: {v}', rk_sevenO: '7-0', rk_multi: 'Combos', chipTimer: '{s}s per turn', chipNoTimer: 'No timer', chipScore: 'First to {n}', chipOneRound: 'One round', chipDecks: 'Decks: {n}',
  customTitle: 'Rule settings', s_edition: '{ed} options', s_rules: 'Rules', s_table: 'Table', s_timer: 'Turn timer', s_timerd: 'Off by default; the host can hurry players', s_turn: 'Per turn', s_scoring: 'Scoring',
  s_scoringd: 'The winner scores the cards left in other hands; first to the target wins', s_target: 'Target', secs: '{n}s', resetOfficial: 'Reset to official', resetHouse: 'Reset to house', done: 'Done',
  rd_stack: 'When a +N hits you, can you add one and pass it on', rd_draw: 'What happens when you cannot play', rd_penalty: 'Cards drawn when caught without calling',
  rd_deflect: 'A same-colour Skip or Reverse passes a stack on', rd_sevenO: 'A 7 swaps hands with someone, a 0 passes every hand on', rd_multi: 'Play every card with the same number or symbol at once, any colour, wilds too. +N cards add up, Skips skip more players, Reverses cancel in pairs, other effects happen once. The last card sets the colour.', rd_force: 'A playable card you draw is played automatically',
  rd_drawPlay: 'After drawing you may play any playable card', rd_challenge: 'The victim of a wild +4 may challenge it', rd_wd4Any: 'Wild +4 has no colour restriction and cannot be challenged',
  rd_noFinishAction: 'Your last card must be a number', rd_mercy: 'Reach 25 cards and you are out', rd_limit: 'Hold more cards than this and you lose. Games end sooner', chip_limit: '{n}-card limit', overSub: '{n} cards in hand. The limit is {m}', nearLimit: '{n} more and you are out', l_enter: '{a} joined in with {n} cards', rd_untilEnd: 'Keep playing after someone goes out, to rank everyone',
  rd_lastStanding: 'Reverse it: the last player still holding cards wins', rd_robo: 'Every few turns a random rule event hits the table',
  optd_swap: 'The 2018 deck adds one card: swap hands with anyone', optd_events: 'Adds the Even Out and Shield wilds', optd_exp: '10s play again, +8, Final Attack, Sudden Death, coins', optd_gen: 'The launcher game had three card sets',
  optd_temper: 'How often and how hard the launcher fires', optd_mode: 'The 2017 original uses a centre row; the newer one has two piles', optd_wheel: '2024: you spin. 2005: the next player spins', optd_list: 'Which flavour of dares',
  turnYou: 'Your move', turnOf: "{name}'s turn", turnNext: 'Next: {name}', turnNextYou: 'You are next', you: 'You', botName: 'Bot {n}',
  deck: 'Deck', launcher: 'Launcher', pileN: 'Pile {n}', centerRow: 'Centre row', stacked: '{n} stacked', pileUp: '{col} pile-up', darkSide: 'Dark side', lightSide: 'Light side',
  x2on: 'Double play', need2b: '{a} must play 2', liarClaim: '{a} claims {c}', callLiar: 'Liar', shownHand: "{a}'s hand:",
  c_r: 'red', c_y: 'gold', c_g: 'green', c_b: 'blue', c_p: 'rose', c_t: 'teal', c_o: 'orange', c_v: 'violet', c_w: 'wild',
  now_over: 'Round over', watching: 'You are watching', now_wait: 'Waiting for {name}', now_stackOther: '{a} is facing +{n}…', now_need2: 'Play at least 2 cards, or draw 2',
  now_dosDrawn: 'Play the drawn card if you can, or tap Next', now_row: 'Pick cards, then tap a centre card: one equal card, or two that add up', now_dos: 'Pick one or two cards, then tap a pile',
  now_stackHit: 'Press the launcher ×{n}, or stack a hit card', now_until: 'Draw until that colour, or challenge', now_stack: 'Take {n}, unless you can stack', now_pile: 'Play {col} or a wild, or take the whole pile',
  now_drawn: 'Play the card you drew, or keep it', now_x2: 'Double play: you may add another number card', now_act: 'Play a card or draw', now_chooseOther: '{a} is choosing',
  now_choose: 'Your choice', now_press: 'Press it. {n} left', now_pressOther: '{a} is pressing the launcher…', now_spin: 'Spin the wheel', now_spinOther: '{a} is spinning…',
  now_unoSpin: 'Shout it! First one discards a card', now_race: 'Quick: {r}', now_dareMe: 'Do your dare; everyone is voting', now_vote: 'Did {a} do it? Vote',
  now_point: 'Point at someone', now_duelMe: 'Showdown. Tap when it says Draw', now_duel: '{a} vs {b}', now_pass: 'Pick {n} for {b}', now_passWait: 'Waiting for passes…',
  now_lput: 'Lay a card face down and claim a {col} number', now_lputWait: 'Waiting for cards…', now_lpick: 'Who is lying?', now_lpickWait: '{a} is deciding who to call…',
  draw1: 'Draw', drawMatch: 'Draw until playable', press1: 'Press', takeN: 'Take +{n}', takeHits: 'Press {n}×', takeUntil: 'Draw to colour', takePile: 'Take pile ({n})',
  keepPass: 'Keep it, next', endTurn: 'End turn', challenge: 'Challenge', take2skip: 'Draw 2, skip', placeRow: 'Place a card', passTurn: 'Next', dosPlay: '{n} picked: tap a pile', comboPlay: 'Play {n}', comboAll: 'Play all {n}',
  catch: 'Catch', sort: 'Sort', peekHand: "{a}'s hand", noHand: 'No cards', youOut: 'You are out. Sit and watch.', youDone: 'You are clear. Watch them finish.',
  oneArmed: 'You will call it as you play', cantPlay: "That card can't be played now", coinArmed: 'Your next draw card is doubled', coinOff: 'Coin off', coinNoMercyd: 'Double coin: double your next +N', coinMercyd: 'Restart coin: discard your hand and draw 7',
  pickColor2: 'Pick a colour', pickColorDos: 'Which colour is the wild?', pickNumber: 'Which number?', pickRowNumber: 'Which number is the centre card?', pickSwap: 'Swap with whom?',
  pickTarget: '{c}: pick a player', pickWay: 'Send it to whom?', pickLink1: 'First player to link', pickLink2: 'Second player to link', pickDiscNum: 'Discard which number?', youHave: 'You hold {n}',
  nobody: 'Nobody to pick', nCards: '{n} cards', flexQ: 'Which side?', flexReg: 'Regular', flexFlex: 'Flex',
  flexd_fd2: 'Everyone else draws 1, no skip', flexd_frev: 'Reverse and skip one', flexd_fskip: 'Skip everyone, back to you', flexd_fwalld: 'Everyone else draws 2', flexd_fwtd2: 'A player you pick draws 2', flexd_fwd4: 'A player you pick draws 4',
  liarTitle: 'What do you claim this card is?', liarHint: 'It goes down face down and acts as the claimed card. Caught lying: take it back and draw 1.', liarTruth: 'Tell the truth: {c}', claimNo: "That claim can't be played now",
  dosPickFirst: 'Pick cards first', dosPickPile: 'Now tap the pile to play on', dosQueued: '{n} play lined up', dosMore: 'Play on another pile too?', dosSendNow: 'Play these', dosAddMore: 'Add another', dosAddMored: 'Pick cards, then tap another pile',
  pressDud: 'Click', pressTitle: 'Launcher', pressFire: 'Keep pressing until it fires', pressN: '{n} presses left (stops when it fires)', press: 'Press', spinTitle: 'Wheel', spinMine: 'You played a swirl card. Spin', spinNext: 'A swirl card was played. This spin is your turn', spin: 'Spin',
  raceT: 'The rule for {v}', unoSpinT: 'Shout it', raceDone: 'Done', shout: 'Me first', didIt: 'I did it', dareT: "{a}'s dare", dareDoIt: 'Go! Everyone is voting',
  voted: 'Voted', dareOk: 'Done', dareNo: 'Failed', pointT: 'Point', pointHint: 'Tap a player: 1 card per finger pointing at you', pointed: 'You pointed at {a}', pointDone: '{n} have pointed',
  duelT: 'Showdown', duelStake: 'The loser draws {n}', duelGo: 'Draw', duelWait: 'Wait for it…', roulPick: 'You pick the colour; cards turn until it shows', spinDrawPick: 'Draw until which colour?', spinDiscPick: 'Discard which colour?',
  shellPick: 'Who takes the missile?', dareFor: 'Your dare', dareGo: "I'll do it", dareDraw: 'Just draw 2', almostT: 'Discard {n}, keep 2', unoSpinPick: 'You were first! Discard one', rowAddT: 'Pick {n} for the centre row',
  pickCards: 'Pick {n}', confirm: 'Confirm', passT: 'Pick {n} for {b}', passHint: 'No hints to your partner', passGo: 'Pass',
  lputT: 'Lay a card claiming {col}', lputHint: 'Tell the truth or bluff.', lclaim: 'Which {col} number do you claim?', lpickT: 'Who do you call?', lpickHint: 'Revealed in order; the first honest card stops it. Liars take theirs back and draw 1.', claims: 'claims {c}',
  lpickGo: 'Call nobody', lpickGoN: 'Call {n}', ruleNewT: 'Make a rule for {v}', ruleChangeT: 'Change a rule', ruleHint: 'Whenever this number is played, everyone does it; the slowest draws 1.', rulePh: 'Or write your own…', ok: 'OK',
  tc_winYou: 'You win', tc_win: '{name} wins', tc_over: 'Round over', tc_pts: '{n} points', tc_dark: 'The dark side', tc_light: 'Back to the light', tc_rotate: 'Pass your hands',
  tc_caught: '{a} got caught', tc_caughtSub: 'Nothing gets past {b}', tc_guilty: 'Bluff called', tc_guiltySub: '{a}: bluffing all along', tc_clean: 'Wrong read', tc_cleanSub: '{a}: clean. {b}: 2 extra cards',
  tc_mercy: '{a}: out', tc_mercySub: '{n} cards in hand. No mercy.', tc_robo: 'Robo referee', tc_final: 'Final Attack: {n}', tc_sudden: 'Sudden death: everyone to 24', tc_liarTrue: '{a} told the truth', tc_liarLie: '{a}: caught lying',
  tc_duelLose: '{a}: too slow', tc_rule: 'New rule for {v}', tc_pile: 'Pile-up',
  stk_skip: 'Skipped', stk_skipall: 'All skipped', stk_skip2: 'Two skipped', stk_rev: 'Reversed', stk_discall: 'All dumped', stk_swap: 'Hands swapped', stk_deflect: 'Deflected',
  itemd_mushroom: 'Take another turn', itemd_banana: 'The previous player draws 2', itemd_shell: 'A player you pick draws 1', itemd_lightning: 'Everyone else draws 1; you go again', itemd_bomb: 'You draw 2 but pick the colour',
  tc_card: 'One card between you and the win', tc_cards: 'Two cards between you and the win', tc_ohana: 'Everyone to 4', tc_allDraw: 'Everyone else draws {n}', tc_link: 'Cuffed together', now_next: 'Next: {name}', tc_lose: 'Time to pay up',
  power: 'Power card', teamWin: '{a} and {b} win as a team', toTarget: 'First to {n} points wins', scoresTitle: 'Scores', leftTitle: 'Cards left', colLeft: 'Left · pts', colTotal: 'Total', colWins: 'Wins', colCards: 'Cards',
  nextRound: 'Next round', again: 'Play again', toLobby: 'Back to lobby', waitNext: 'Waiting for the host…', boardTitle: 'Standings', menu: 'Menu', lang: 'Language', sound: 'Sound', quality: 'Graphics',
  q_auto: 'Auto', q_low: 'Saver', q_med: 'Medium', q_high: 'High', hostTools: 'Host tools', backLobby: 'Back to lobby', offline: 'offline', nobodyElse: 'Nobody else here', leave: 'Leave room', leaveQ: 'Leave this room?',
  yes: 'Leave', no: 'Stay', react: 'React', chatPh: 'Say something…', send: 'Send', close: 'Close', cancel: 'Cancel', copyLink: 'Copy link', share: 'Share', copied: 'Link copied',
  inviteMsg: 'Come play One Left! Room', joining: 'Joining {code}…', joined: 'Joined', spectate: 'A game is running, so you are watching. You will be dealt in next game.', kicked: 'The host removed you from the room.', hiccup: 'Connection hiccup, reconnecting…',
  notFound: 'Room {code} not found', cantConnect: "Couldn't connect to the room", cantReach: "Couldn't reach the server", codeLen: 'Room codes have 5 characters', needName: 'Enter a name first',
  creditsBody: 'One Left! is an original Latecomers game. It plays like the classic shedding-card family; the name, cards and art are our own and do not stand for any brand. We only count anonymous plays.',
  err_not_now: "You can't do that right now", err_illegal: "That card can't be played", err_need_color: 'Pick a colour first', err_need_target: 'Pick a player first', err_need_targets: 'Pick two players', err_need_claim: 'Say what the card is',
  err_no_card: "You don't have that card", err_not_your_turn: "It's not your turn", err_only_drawn: 'After drawing you can only play that card', err_bad_combo: "Those cards can't go together", err_already: 'You already drew this turn', err_draw_first: 'Draw first', err_too_late: 'Too late',
  err_need_two: 'Play at least 2 cards', err_need_number: 'Pick a number', err_bad: "That didn't work", err_pick: 'Pick {n}',
  l_start: '{ed}: {n} players', l_play: '{a} played {c}', l_combo: '{a} played {n}× {c}', l_comboWild: '{a} played {n}× {c}, chose {col}', l_playWild: '{a} played {c}, chose {col}', l_draw: '{a} drew {n}', l_take: '{a} took {n}',
  l_stack: '{a} stacked: +{n} for {b}', l_deflect: '{a} sent +{n} to {b}', l_way: "{a}'s Shield sent {n} to {b}", l_until: '{a} drew {n} to reach {col}', l_roul: '{a} picked {col}',
  l_pressHit: '{a} pressed: +{n} flew out', l_pressMiss: '{a} pressed: nothing', l_flipDark: 'Flipped to the dark side', l_flipLight: 'Flipped back to the light', l_swap: '{a} swapped hands with {b}', l_rotate: 'Everyone passed their hand',
  l_discall: '{a} dumped {n} {col}', l_discnum: '{a} dumped {n} × {v}', l_shed: '{a} discarded {n}', l_call: '{a}: {w}', l_caught: '{a} was caught by {b}: +{n}',
  l_chalGuilty: '{a} challenged and won; {b} draws', l_chalClean: '{a} challenged and lost; {b} was clean', l_mercy: '{a} hit {n} cards and is out', l_out: '{a} went out', l_win: '{a} won the round ({n} pts)', l_end: 'Round over',
  l_again: '{a} plays again', l_x2: '{a} may play one more', l_powerOn: "{a}'s power is green", l_powerOff: "{a}'s power is red", l_allflip: '{a} flipped every power card', l_allDraw: '{a}: everyone else draws {n}',
  l_final: '{a}: Final Attack ({n})', l_sudden: '{a}: Sudden Death', l_coinMercy: '{a} used the Restart coin', l_coinNo: '{a} used the Double coin', l_spin: '{a} spun: {r}', l_team: '{a} handed the turn to {b}', l_teamDraw: '{a} and {b} each draw {n}',
  l_passed: '{a} passed {n} to {b}', l_pile: '{a} started a {col} pile-up', l_pileTake: '{a} took the pile-up ({n})', l_link: '{a} linked {x} and {y}', l_linked: '{a} is linked: +{n}',
  l_point: 'Point Taken resolved', l_item: '{a} got {i}', l_rule: '{a} made a rule for {v}: {r}', l_ruleChange: '{a} changed the rule for {v}: {r}', l_raceEnd: 'Slowest: {a}, draws 1', l_dareGo: '{a} took the dare',
  l_dareOk: '{a} did the dare', l_dareFail: '{a} failed the dare and draws 2', l_duelEarly: '{a} jumped the gun: +{n}', l_duelLose: '{a} was slower: +{n}', l_duelNone: 'Nobody moved', l_liarTrue: '{a} called it wrong; {b} was honest',
  l_liarLie: '{a} caught {b} lying', l_lchal: "{a}'s Liar's Challenge is over", l_ohana: '{a}: Even Out. Everyone to 4', l_robo: 'Robo referee: {r}', l_reshuffle: 'Reshuffled',
  l_dos: '{a} played {c}', l_dosMatch: '{a} matched {on} with {c}', l_dosMatchColor: '{a} colour-matched {on} with {c}', l_rowAdd: '{a} added {n} to the row', l_timeout: '{a} timed out', l_hurry: 'The host hurried {a}', l_color: '{a} chose {col}',
};

addStrings({ zh, en });

export function RULES_HTML(ed, st) {
  const e = esc2;
  const zhL = L() === 'zh';
  const base = zhL
    ? `<p>每人 ${ed === 'mini' ? 5 : 7} 张。轮到你时，出一张和牌堆顶<b>同色、同数字或同符号</b>的牌，或者出万能牌并选颜色。出不了就摸牌。</p><p>剩一张时点“${e(t('callOne'))}”，没喊被别人点“抓！”就罚牌。第一个出完手牌的人赢。</p>`
    : `<p>Everyone starts with ${ed === 'mini' ? 5 : 7} cards. On your turn play a card matching the top card's <b>colour, number or symbol</b>, or a wild and pick a colour. If you can't, draw.</p><p>Down to one card? Tap "${e(t('callOne'))}". If someone taps "Catch" first, you draw. First to empty their hand wins.</p>`;
  const r = st?.rules || {};
  const on = Object.entries(r).filter(([, v]) => v && v !== 'off' && v !== 'one' && v !== 2).map(([k, v]) => `<li><b>${e(ruleName(k))}</b>${typeof v === 'string' ? `: ${e(choiceName(k, v))}` : ''} — ${e(t('rd_' + k))}</li>`).join('');
  return `<h3>${e(edName(ed))}</h3><p>${e(edDesc(ed))}</p>${base}${on ? `<h3>${e(t('s_rules'))}</h3><ul>${on}</ul>` : ''}`;
}
const esc2 = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
