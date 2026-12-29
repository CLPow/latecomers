import { addStrings } from '../../shared/i18n.js';

addStrings({
  zh: {
    gameName: '电梯惊魂', tagline: '越往上越值钱，也越危险。你什么时候下？',
    f_players: '3–40 人', f_mins: '约 3 分钟', f_voice: '可以语音',
    h1: '一起上楼', h1b: '每层出一堆宝贝，电梯里的人平分。', h2: '留下还是下去', h2b: '大家同时偷偷选。下去就把手里的都带走。', h3: '听到警报要小心', h3b: '每种警报第一次只是警告，同一种响第二次，电梯就掉了。', h4: '人越少分得越多', h4b: '分不完的留在地上，下一批下去的人捡走。',
    set_rides: '坐几趟', rides_n: '{n} 趟', set_risk: '电梯有多旧', r_calm: '刚修过', r_normal: '有点旧', r_wild: '快散架', timer: '计时', off: '不限时', sec: '{n} 秒',
    ride: '第 {n} / {m} 趟', floor: '{n} 楼', each: '每人 +{n}', total: '一共 {n}', w_cable: '钢索', w_smoke: '冒烟', w_flicker: '灯闪', w_rattle: '异响', warn1: '{w}！再来一次就掉', alarm: '警报',
    bag: '你手里', bagAll: '每人手里', tip: '地上还剩 {n}', stay: '再上一层', stayD: '{n}% 会掉下去', stayD0: '这层很安全', off_: '下电梯', offD: '带走 {n}', youStay: '你选了继续上', youOff: '你选了下去', undo: '改主意', waitN: '还有 {n} 人在犹豫', waitOne: '等 {name}', inN: '电梯里 {n} 人',
    gotOff: '{n} 人下去了，每人带走 {g}', gotOff1: '{name} 下去了，带走 {g}', noOff: '没人下去', youSafe: '你安全了，带走 {n}', shake: '晃一下钢索', shook: '{name} 在晃钢索！',
    drop: '掉下去了！', dropWhy: '{w}响了第二次', lostN: '{n} 人摔了，丢了 {g}', youFell: '你丢了 {n}', youOut: '还好你先下了', home: '全员安全落地', homeD: '这趟没人摔', next: '再坐一趟', nextLast: '看结果', nextWait: '等其他人…', watch: '你在旁观，下一趟上', 
    lg_start: '电梯来了，一共 {n} 趟', lg_ride: '第 {n} 趟', lg_warn: '{f} 楼：{w}警报', lg_loot: '{f} 楼：每人 +{n}', lg_off: '{n} 人在 {f} 楼下去，带走 {g}', lg_drop: '{f} 楼掉下去了，{n} 人摔了', lg_over: '电梯停运',
    overT: '{name} 赚得最多', overTie: '并列第一', aw_brave: '胆子最大', aw_brave_d: '坐到了 {n} 楼', aw_faller: '自由落体', aw_faller_d: '摔了 {n} 次', aw_haul: '满载而归', aw_haul_d: '一趟带走 {n}', aw_stairs: '走楼梯的', aw_stairs_d: '{n} 次刚上去就下来',
    creditsBody: '夜来客自己的胆量游戏。海报由我们自己生成，音效来自 CC0 音效库。',
  },
  en: {
    gameName: 'Lift Panic', tagline: 'The higher you ride, the better the loot. When do you get off?',
    f_players: '3–40 players', f_mins: 'About 3 minutes', f_voice: 'Voice chat',
    h1: 'Ride up together', h1b: 'Every floor has loot, split between everyone still in the lift.', h2: 'Stay or get off', h2b: 'Everyone picks in secret. Get off and you keep what you’re holding.', h3: 'Listen for warnings', h3b: 'The first of each kind is only a warning. The second one of the same kind drops the lift.', h4: 'Fewer riders, bigger shares', h4b: 'What can’t be split stays on the floor for the next ones off.',
    set_rides: 'Number of rides', rides_n: '{n} rides', set_risk: 'How old is the lift?', r_calm: 'Just serviced', r_normal: 'A bit old', r_wild: 'Falling apart', timer: 'Timer', off: 'Off', sec: '{n} s',
    ride: 'Ride {n} of {m}', floor: 'Floor {n}', each: '+{n} each', total: '{n} to share', w_cable: 'Cable', w_smoke: 'Smoke', w_flicker: 'Lights', w_rattle: 'Rattle', warn1: '{w}! One more and we fall', alarm: 'Warnings',
    bag: 'You’re holding', bagAll: 'Each is holding', tip: '{n} left on the floor', stay: 'One more floor', stayD: '{n}% chance we fall', stayD0: 'Safe for now', off_: 'Get off', offD: 'Keep {n}', youStay: 'You’re staying in', youOff: 'You’re getting off', undo: 'Change', waitN: '{n} still deciding', waitOne: 'Waiting for {name}', inN: '{n} in the lift',
    gotOff: '{n} got off with {g} each', gotOff1: '{name} got off with {g}', noOff: 'Nobody got off', youSafe: 'You’re safe with {n}', shake: 'Shake the cable', shook: '{name} shook the cable!',
    drop: 'We’re falling!', dropWhy: 'Second warning: {w}', lostN: '{n} fell and lost {g} each', youFell: 'You lost {n}', youOut: 'Good thing you got off', home: 'Everyone got out', homeD: 'Nobody fell this time', next: 'Ride again', nextLast: 'See results', nextWait: 'Waiting for the others…', watch: 'You’re watching. You ride next time.',
    lg_start: 'The lift is here: {n} rides', lg_ride: 'Ride {n}', lg_warn: 'Floor {f}: warning, {w}', lg_loot: 'Floor {f}: +{n} each', lg_off: '{n} got off at floor {f} with {g}', lg_drop: 'The lift fell from floor {f} with {n} inside', lg_over: 'Lift out of service',
    overT: '{name} got away with the most', overTie: 'A tie at the top', aw_brave: 'Steel nerves', aw_brave_d: 'Rode to floor {n}', aw_faller: 'Free fall', aw_faller_d: 'Fell {n} times', aw_haul: 'Biggest haul', aw_haul_d: '{n} in one ride', aw_stairs: 'Takes the stairs', aw_stairs_d: 'Got off right away {n} {n:time|times}',
    creditsBody: 'A Latecomers push-your-luck game. Posters are our own; sounds come from CC0 libraries.',
  },
});
