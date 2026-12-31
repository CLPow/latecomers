import { addStrings } from '../../shared/i18n.js';

addStrings({
  zh: {
    gameName: '鬼叫大赛', tagline: '听一个怪声，用嘴巴学出来。谁最像？谁最惨？',
    f_players: '3–40 人', f_mins: '约 6 分钟', f_voice: '要用麦克风',
    h1: '听原声', h1b: '大家听同一个怪声：水壶、蚊子、快坏的打印机……', h2: '学出来', h2b: '点一下录音，三秒钟，用嘴巴学。不满意可以重录，满意了再交。', h3: '匿名播放', h3b: '所有人的录音一个个放出来，没有名字。', h4: '投票', h4b: '选一个最像的，再选一个最惨的。最像每票 2 分，最惨每票 1 分，惨也有分！',
    big: '超过 7 段录音会自动分组，每组选出冠军，再来一轮总决赛：冠军加 5 分，最惨加 3 分。不想录音可以按「只当评审」。录音只在这一轮用，放完就删，不会存下来。',
    set_rounds: '几个声音', rounds_n: '{n} 个', timer: '计时', off: '不限时', sec: '{n} 秒', set_sound: '从哪里放声音', set_soundd: '坐在一起玩就选一台，不然会有回音', snd_all: '每台手机', snd_one: '只有房主或大屏幕',
    no: '第 {n} / {m} 个', t_rec: '学这个声音', t_vote: '谁最像？', t_final: '总决赛', t_rev: '答案揭晓',
    hear: '再听一次', tapRec: '点一下开始录', recNow: '学！', stop: '停', again: '重录', send: '就这段', mine: '听自己的', sit: '只当评审', unsit: '我也要录', sitting: '这一轮你只当评审', sent: '交上去了', like: '机器觉得有 {n}% 像', waitN: '还有 {n} 人在练', waitOne: '等 {name}', wait0: '马上开始', silent: '没听到声音，再大声一点！', nomic: '用不了麦克风。请在浏览器里允许使用，或者只当评审。', opening: '打开麦克风…', watchOnly: '你在旁观，等一下听大家的',
    listen: '听好了…', pickB: '点最像的那个', pickW: '再点最惨的那个', pickD: '选好了，还能改', own: '你', best: '最像', worst: '最惨', take: '{n} 号', other: '{name} 那台在放声音', votN: '还有 {n} 人没投', nobody: '这一轮没人录音！',
    duet: '原声 + {name}', winR: '{name} 学得最像！', lowR: '{name} 惨得很精彩', noV: '没人投票，机器说 {name} 最像', plus: '+{n}', simS: '{n}% 像', next: '下一个声音', nextL: '看结果', nextW: '等其他人…', votesB: '{n} 票',
    lg_start: '清清嗓子，开始了', lg_won: '{x}：{name} 学得最像', lg_none: '{x}：没人敢学', lg_over: '比赛结束',
    overT: '{name} 是口技之王', overTie: '并列口技之王', topT: '本场最佳：{name} 学{x}', aw_mimic: '以假乱真', aw_mimic_d: '{n} 票最像', aw_worst: '惨得有才华', aw_worst_d: '{n} 票最惨', aw_champ: '擂台王', aw_champ_d: '赢了 {n} 轮', aw_ear: '机器最爱', aw_ear_d: '最高 {n}% 像',
    err_bad: '录音坏了，再录一次', err_own: '不能选自己的', creditsBody: '一半怪声来自 CC0 音效库，另一半由我们用程序合成。录音只传给同一个房间，一轮结束就删掉。海报由我们自己生成。',
  },
  en: {
    gameName: 'Noise Mimic', tagline: 'Hear a strange noise. Copy it with your mouth. Who nailed it, and who failed beautifully?',
    f_players: '3–40 players', f_mins: 'About 6 minutes', f_voice: 'Needs a microphone',
    h1: 'Listen', h1b: 'Everyone hears the same noise: a kettle, a mosquito, a dying printer…', h2: 'Copy it', h2b: 'Tap once and you have three seconds. Do it with your mouth. Try again until you’re happy, then send it.', h3: 'No names', h3b: 'All the takes play one by one, and nobody knows whose is whose.', h4: 'Vote', h4b: 'Pick the best, then the worst. The best gets 2 points a vote and the worst gets 1. Failing pays too!',
    big: 'With more than 7 takes you’re split into groups. The group winners meet in a final: 5 extra points for the best and 3 for the worst. Don’t want to record? Tap “Just judge”. Takes are used for one round only and then deleted.',
    set_rounds: 'How many noises', rounds_n: '{n} noises', timer: 'Timer', off: 'Off', sec: '{n} s', set_sound: 'Where the sound plays', set_soundd: 'In the same room, pick one phone or you’ll hear echoes', snd_all: 'Every phone', snd_one: 'Host or big screen only',
    no: 'Noise {n} of {m}', t_rec: 'Copy this noise', t_vote: 'Who did it best?', t_final: 'The final', t_rev: 'And it was…',
    hear: 'Hear it again', tapRec: 'Tap to record', recNow: 'Go!', stop: 'Stop', again: 'Try again', send: 'Send this one', mine: 'Hear mine', sit: 'Just judge', unsit: 'Let me record', sitting: 'You’re only judging this round', sent: 'Your take is in', like: 'The machine says {n}% alike', waitN: '{n} still practising', waitOne: 'Waiting for {name}', wait0: 'Here we go', silent: 'Didn’t hear anything. Louder!', nomic: 'The microphone is blocked. Allow it in your browser, or just judge.', opening: 'Opening the microphone…', watchOnly: 'You’re watching. The takes are coming!',
    listen: 'Listen…', pickB: 'Tap the best one', pickW: 'Now tap the worst', pickD: 'Got it. You can still change', own: 'You', best: 'Best', worst: 'Worst', take: 'Take {n}', other: 'Sound is on {name}’s phone', votN: '{n} still voting', nobody: 'Nobody recorded anything!',
    duet: 'The real one + {name}', winR: '{name} nailed it!', lowR: '{name} failed beautifully', noV: 'No votes, so the machine picks {name}', plus: '+{n}', simS: '{n}% alike', next: 'Next noise', nextL: 'See the results', nextW: 'Waiting for the others…', votesB: '{n} votes',
    lg_start: 'Clear your throats', lg_won: '{x}: {name} did it best', lg_none: '{x}: nobody dared', lg_over: 'That’s a wrap',
    overT: '{name} is the best mimic', overTie: 'A tie at the top', topT: 'Take of the game: {name} as “{x}”', aw_mimic: 'The real thing', aw_mimic_d: '{n} votes for best', aw_worst: 'Gloriously bad', aw_worst_d: '{n} votes for worst', aw_champ: 'Stage winner', aw_champ_d: 'Won {n} rounds', aw_ear: 'The machine’s favourite', aw_ear_d: 'Up to {n}% alike',
    err_bad: 'That recording broke. Try again', err_own: 'You can’t pick your own', creditsBody: 'Half the noises come from CC0 libraries, and our own code makes the rest. Takes go only to your room and are deleted after the round. Posters are our own.',
  },
});
