import { addStrings } from '../../shared/i18n.js';

addStrings({
  zh: {
    gameName: '再上一步', tagline: '扎营保住高度，还是贪心再掷一次？',
    f_players: '2–40 人', f_mins: '约 3 分钟', f_voice: '可以语音',
    h1: '掷四颗骰子', h1b: '分成两对，每对加起来是几，就在几号山路上爬一步。', h2: '最多三个登山员', h2b: '一次只能走三条路。三个都用上以后，掷不出这三个数就会滑下去。', h3: '扎营，还是再来', h3b: '扎营就保住这一趟的高度。滑下去，这一趟全白爬。', h4: '先登上三座山顶', h4b: '大家同时爬。山顶的旗子插满，那条路就封了。',
    set_hill: '山有多高', p_hill: '小山（约 2 分钟）', p_peak: '高山（约 4 分钟）', set_goal: '几座山顶获胜', goal_n: '{n} 座', timer: '计时', off: '不限时', sec: '{n} 秒',
    day: '第 {n} 天', stillN: '还有 {n} 人在爬', allDone: '都扎营了', roll: '掷骰子', rollFirst: '出发', again: '再上一步', slip: '{n}% 会滑下去', noSlip: '这一把不会滑', camp: '扎营', campD: '保住 {n} 步', pickQ: '选一对', goBoth: '走 {a} 和 {b}', goOne: '走 {a}', goTwice: '{a} 走两步', noGo: '走不了',
    fell: '脚滑了！', fellD: '白爬了 {n} 步', camped: '扎营了', campedD: '等其他人', night: '天黑了', topped: '{name} 登上了 {c} 号山顶', toppedN: '{n} 人登上了 {c} 号山顶', shut: '{c} 号山路封了', noTop: '今天没人登顶', next: '天亮出发', nextWait: '等其他人…', watch: '你在旁观，下一局上场', tops: '山顶 {n}/{m}', climbers: '登山员',
    lg_start: '出发登山', lg_fall: '{name} 滑下去了，丢了 {n} 步', lg_camp: '{name} 扎营了', lg_top: '{name} 登上 {c} 号山顶', lg_topN: '{n} 人登上 {c} 号山顶', lg_over: '登山结束',
    overT: '{name} 征服了这座山', overTie: '并列登顶', aw_nerve: '最敢掷', aw_nerve_d: '一口气掷了 {n} 次才扎营', aw_faller: '滑梯爱好者', aw_faller_d: '滑下去 {n} 次', aw_roller: '停不下来', aw_roller_d: '一共掷了 {n} 次',
    err_bad: '这一对走不了', creditsBody: '掷骰登山的玩法改编自经典的见好就收类游戏，规则、画面和名字都是我们自己的。音效来自 CC0 音效库。',
  },
  en: {
    gameName: 'One More Step', tagline: 'Camp and keep your height, or get greedy and roll again?',
    f_players: '2–40 players', f_mins: 'About 3 minutes', f_voice: 'Voice chat',
    h1: 'Roll four dice', h1b: 'Split them into two pairs. Each pair’s total moves you up that trail.', h2: 'Three climbers at most', h2b: 'You can only use three trails at a time. With all three out, a roll that misses them sends you sliding.', h3: 'Camp or carry on', h3b: 'Camp and you keep today’s climb. Slip and you lose all of it.', h4: 'Reach three summits', h4b: 'Everyone climbs at once. When a summit is full of flags, that trail closes.',
    set_hill: 'How tall is it?', p_hill: 'Hill (about 2 min)', p_peak: 'Peak (about 4 min)', set_goal: 'Summits to win', goal_n: '{n}', timer: 'Timer', off: 'Off', sec: '{n} s',
    day: 'Day {n}', stillN: '{n} still climbing', allDone: 'Everyone has stopped', roll: 'Roll', rollFirst: 'Set off', again: 'One more step', slip: '{n}% chance to slip', noSlip: 'You can’t slip yet', camp: 'Camp', campD: 'Keep {n} {n:step|steps}', pickQ: 'Pick a pair', goBoth: 'Climb {a} and {b}', goOne: 'Climb {a}', goTwice: 'Climb {a} twice', noGo: 'No way up',
    fell: 'You slipped!', fellD: 'Lost {n} {n:step|steps}', camped: 'Camped', campedD: 'Waiting for the others', night: 'Nightfall', topped: '{name} reached summit {c}', toppedN: '{n} reached summit {c}', shut: 'Trail {c} is closed', noTop: 'No summits today', next: 'Next morning', nextWait: 'Waiting for the others…', watch: 'You’re watching. You climb in the next game.', tops: 'Summits {n}/{m}', climbers: 'Climbers',
    lg_start: 'The climb begins', lg_fall: '{name} slipped and lost {n}', lg_camp: '{name} camped', lg_top: '{name} reached summit {c}', lg_topN: '{n} reached summit {c}', lg_over: 'Climb over',
    overT: '{name} conquered the mountain', overTie: 'A tie at the top', aw_nerve: 'Nerves of steel', aw_nerve_d: 'Rolled {n} times before camping', aw_faller: 'Loves a slide', aw_faller_d: 'Slipped {n} times', aw_roller: 'Can’t stop', aw_roller_d: '{n} rolls in total',
    err_bad: 'That pair has no way up', creditsBody: 'Based on the classic push-your-luck dice climb. The rules text, art and name are our own; sounds come from CC0 libraries.',
  },
});
