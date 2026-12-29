import { addStrings } from '../../shared/i18n.js';

addStrings({
  zh: {
    gameName: '摸鱼大师', tagline: '老板随时会推门进来，你敢摸吗？',
    f_players: '3–40 人', f_mins: '约 4 分钟', f_voice: '可以语音',
    h1: '每小时选一次', h1b: '干活稳拿 2 分，摸鱼能拿 6 分。', h2: '门开了', h2b: '没人来，摸鱼的赚了。老板来了，摸鱼的扣 4 分。', h3: '会算牌', h3b: '牌堆里还剩几个老板，一直看得到。', h4: '两张保命牌', h4b: '假装开会：安全摸鱼一次。甩锅：被抓就让同事背。',
    set_hours: '上几个小时班', hours_n: '{n} 小时', set_boss: '老板有多勤快', b_calm: '佛系', b_normal: '正常', b_strict: '盯得紧', set_cards: '保命牌', set_cardsd: '每人一张假装开会、一张甩锅', timer: '计时', off: '不限时', sec: '{n} 秒', on: '有', no: '没有',
    hour: '{h} 点', hourOf: '第 {n} / {m} 小时', last: '最后一小时，分数翻倍', left: '牌堆剩 {n} 张', bossN: '老板 {n}', calmN: '没事 {n}',
    work: '干活', slack: '摸鱼', meeting: '假装开会', blame: '甩锅', workD: '稳拿 {n}', slackD: '赚 {a}，被抓扣 {b}', meetingD: '安全摸鱼', blameD: '点一个同事背锅', usedUp: '用过了',
    pickQ: '这个小时你打算……', chosen: '你选了{x}', undo: '改主意', waitN: '还有 {n} 人在犹豫', waitOne: '等 {name}', whoQ: '被抓的话，谁背锅？点一个同事', cancel: '算了', watchOnly: '你在旁观，下一局上场',
    whos: '谁在门外……', w_boss1: '老板来了！', w_boss2: '老板来了！', w_empty: '没人', w_cat: '原来是猫', w_cleaner: '是保洁阿姨', w_courier: '外卖到了',
    v_slack: '摸到了', v_work: '踏实', v_seen: '老板看见你在干活', v_caught: '当场被抓', v_meeting: '开会开得真认真', v_blame: '锅甩出去了', v_blamed: '你替 {name} 背了锅', v_none: '你不在工位',
    s_caught: '{n} 个人被抓', s_none: '一个都没抓到', s_slack: '{n} 个人摸到了鱼', s_all: '全公司都在摸鱼！', s_noslack: '居然全在干活', next: '继续上班', nextLast: '下班', nextWait: '等其他人…',
    lg_start: '打卡上班，共 {n} 小时', lg_boss: '老板来了，抓到 {n} 个', lg_calm: '没人来，{n} 个人摸到了', lg_over: '下班了',
    overT: '{name} 是摸鱼大师', overTie: '并列摸鱼大师', aw_month: '本月优秀员工', aw_month_d: '干了 {n} 小时活', aw_slacker: '专业摸鱼', aw_slacker_d: '成功摸了 {n} 次', aw_caught: '当场被抓', aw_caught_d: '被抓 {n} 次', aw_goat: '背锅侠', aw_goat_d: '背了 {n} 次锅', aw_snitch: '甩锅高手', aw_snitch_d: '把锅甩了出去',
    err_used: '这张牌已经用过了', err_who: '点一个在线的同事', creditsBody: '夜来客原创玩法。海报由我们自己生成，音效来自 CC0 音效库。',
  },
  en: {
    gameName: 'Look Busy', tagline: 'The boss could walk in at any moment. How brave are you?',
    f_players: '3–40 players', f_mins: 'About 4 minutes', f_voice: 'Voice chat',
    h1: 'Pick once an hour', h1b: 'Work is a safe 2 points. Slacking is worth 6.', h2: 'The door opens', h2b: 'Nobody there: slackers cash in. The boss: slackers lose 4.', h3: 'Count the cards', h3b: 'You can always see how many bosses are left in the deck.', h4: 'Two lifesavers', h4b: 'Fake Meeting: slack safely once. It Was Them: if caught, a colleague pays.',
    set_hours: 'Length of the day', hours_n: '{n} hours', set_boss: 'How often the boss drops by', b_calm: 'Rarely', b_normal: 'Normal', b_strict: 'A lot', set_cards: 'Lifesaver cards', set_cardsd: 'One Fake Meeting and one It Was Them each', timer: 'Timer', off: 'Off', sec: '{n} s', on: 'On', no: 'Off',
    hour: '{h}:00', hourOf: 'Hour {n} of {m}', last: 'Last hour: everything counts double', left: '{n} left in the deck', bossN: 'Boss {n}', calmN: 'All clear {n}',
    work: 'Work', slack: 'Slack', meeting: 'Fake Meeting', blame: 'It Was Them', workD: 'A safe +{n}', slackD: '+{a}, or −{b} if caught', meetingD: 'Slack safely', blameD: 'Name a scapegoat', usedUp: 'Used',
    pickQ: 'This hour you will…', chosen: 'You picked {x}', undo: 'Change', waitN: '{n} still deciding', waitOne: 'Waiting for {name}', whoQ: 'If you’re caught, who takes the blame? Tap a colleague', cancel: 'Never mind', watchOnly: 'You’re watching. You play in the next game.',
    whos: 'Who’s there…', w_boss1: 'The boss!', w_boss2: 'The boss!', w_empty: 'Nobody', w_cat: 'Just the cat', w_cleaner: 'Only the cleaner', w_courier: 'Lunch is here',
    v_slack: 'Got away with it', v_work: 'Honest work', v_seen: 'The boss saw you working', v_caught: 'Caught', v_meeting: 'Great meeting', v_blame: 'Someone else paid', v_blamed: '{name} blamed you', v_none: 'You were away',
    s_caught: '{n} caught', s_none: 'Nobody caught', s_slack: '{n} {n:person|people} slacked off', s_all: 'The whole office was slacking!', s_noslack: 'Everyone was working. Odd.', next: 'Back to work', nextLast: 'Clock out', nextWait: 'Waiting for the others…',
    lg_start: 'Clocked in for {n} hours', lg_boss: 'The boss came in: {n} caught', lg_calm: 'All clear: {n} slacked off', lg_over: 'Day over',
    overT: '{name} looked the busiest', overTie: 'A tie at the top', aw_month: 'Employee of the Month', aw_month_d: '{n} hours of real work', aw_slacker: 'Professional Slacker', aw_slacker_d: 'Slacked off {n} times', aw_caught: 'Caught red-handed', aw_caught_d: '{n} times', aw_goat: 'Scapegoat', aw_goat_d: 'Blamed {n} {n:time|times}', aw_snitch: 'Blame artist', aw_snitch_d: 'Someone else paid for it',
    err_used: 'You already used that card', err_who: 'Pick a colleague who is online', creditsBody: 'An original Latecomers game. Posters are our own; sounds come from CC0 libraries.',
  },
});
