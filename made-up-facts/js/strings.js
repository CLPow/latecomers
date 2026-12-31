import { addStrings } from '../../shared/i18n.js';

addStrings({
  zh: {
    gameName: '瞎掰王', tagline: '真事一条，假答案一堆。你编得过谁？',
    f_players: '3–40 人', f_mins: '约 10 分钟', f_voice: '可以语音',
    h1: '编一个', h1b: '屏幕上有一条真事，缺了一个词。写一个看起来像真的答案。', h2: '找真的', h2b: '所有人的答案混在一起，只有一个是真的。选对得 2 分。', h3: '骗到人', h3b: '每有一个人上你的当，你就得 1 分。', h4: '盖章', h4b: '假答案一个个盖上「假」字，写的人当场露馅。',
    big: '超过 8 个人时自动分组，每个人只看自己那组的答案。',
    set_rounds: '玩几条', rounds_n: '{n} 条', set_topic: '题目', tp_all: '什么都有', tp_nature: '动物自然', tp_history: '历史人物', tp_world: '地方风俗', tp_life: '吃喝工作', set_lang: '题目语言', set_langd: '全房间一样，不然真答案会露馅', l_zh: '中文', l_en: 'English', timer: '计时', off: '不限时', sec: '{n} 秒',
    no: '第 {n} / {m} 条', grp: '第 {n} 组', t_write: '编一个', t_pick: '哪个是真的？', t_reveal: '真相',
    ph: '写个像真的答案', send: '交上去', hint: '写短一点，像真的一样', idea: '想不出来？', yours: '你写的是', edit: '改一改', waitN: '还有 {n} 人在编', waitOne: '等 {name}', wait0: '马上就好', votN: '还有 {n} 人在选', votOne: '等 {name}', own: '你编的', picked: '你选了这个，还能改', watchOnly: '你在旁观，下一局上场',
    fake: '假', real: '真', by: '{name}编的', byMe: '你编的', house: '我们编的', fooled: '骗到 {n} 人', fooled0: '没人上当', found: '{n} 人选对了', found0: '没有一个人选对！', v_found: '你找到了真相', v_fell: '你上了 {name} 的当', v_fellHouse: '你上了我们的当', v_none: '这条你没选', plus: '+{n}', funny: '好笑', next: '下一条', nextLast: '看结果', nextWait: '等其他人…',
    lg_start: '开始瞎掰', lg_truth: '第 {q} 条的真相：{a}', lg_over: '玩完了',
    overT: '{name} 是瞎掰王', overTie: '并列瞎掰王', bestLie: '本局最佳谎言', aw_nose: '火眼金睛', aw_nose_d: '找对 {n} 次', aw_liar: '影帝', aw_liar_d: '骗到 {n} 人次', aw_gullible: '最好骗', aw_gullible_d: '上当 {n} 次', aw_clown: '最好笑', aw_clown_d: '收到 {n} 个笑脸',
    err_true: '太准了，这就是真答案！换一个假的', err_empty: '先写点什么', err_own: '不能选自己编的', creditsBody: '题目由我们自己写，每一条都查过资料来源。海报由我们自己生成，音效来自 CC0 音效库。',
  },
  en: {
    gameName: 'Made-Up Facts', tagline: 'One true fact, a pile of lies. How well can you bluff?',
    f_players: '3–40 players', f_mins: 'About 10 minutes', f_voice: 'Voice chat',
    h1: 'Make one up', h1b: 'You see a true fact with a word missing. Write an answer that sounds real.', h2: 'Find the truth', h2b: 'Everyone’s answers are mixed with the real one. Spot it for 2 points.', h3: 'Fool people', h3b: 'You get 1 point for every person who falls for yours.', h4: 'The stamp', h4b: 'Each lie is stamped FAKE, with its author’s name on it.',
    big: 'With more than 8 players you are split into groups, so you only read your own group’s answers.',
    set_rounds: 'How many facts', rounds_n: '{n} facts', set_topic: 'Topics', tp_all: 'Everything', tp_nature: 'Animals and nature', tp_history: 'History', tp_world: 'Places and customs', tp_life: 'Food and work', set_lang: 'Language of the facts', set_langd: 'The same for the whole room, or the real answer would stand out', l_zh: '中文', l_en: 'English', timer: 'Timer', off: 'Off', sec: '{n} s',
    no: 'Fact {n} of {m}', grp: 'Group {n}', t_write: 'Make one up', t_pick: 'Which one is true?', t_reveal: 'The truth',
    ph: 'Write a believable lie', send: 'Send it in', hint: 'Keep it short and serious', idea: 'Stuck?', yours: 'Your lie', edit: 'Change it', waitN: '{n} still writing', waitOne: 'Waiting for {name}', wait0: 'Here we go', votN: '{n} still choosing', votOne: 'Waiting for {name}', own: 'Yours', picked: 'You picked this. You can still change.', watchOnly: 'You’re watching. You play in the next game.',
    fake: 'Fake', real: 'True', by: 'by {name}', byMe: 'by you', house: 'by us', fooled: 'fooled {n}', fooled0: 'fooled nobody', found: '{n} found it', found0: 'Nobody found it!', v_found: 'You found the truth', v_fell: 'You fell for {name}', v_fellHouse: 'You fell for ours', v_none: 'You didn’t pick', plus: '+{n}', funny: 'Funny', next: 'Next fact', nextLast: 'See the results', nextWait: 'Waiting for the others…',
    lg_start: 'The lying begins', lg_truth: 'Fact {q}, the truth: {a}', lg_over: 'All done',
    overT: '{name} lies best', overTie: 'A tie at the top', bestLie: 'Lie of the game', aw_nose: 'Truth hound', aw_nose_d: 'Found it {n} times', aw_liar: 'Silver tongue', aw_liar_d: 'Fooled people {n} times', aw_gullible: 'Believes anything', aw_gullible_d: 'Fell for {n} lies', aw_clown: 'Funniest', aw_clown_d: '{n} laughs',
    err_true: 'Too good: that IS the real answer! Write a fake one', err_empty: 'Write something first', err_own: 'You can’t pick your own', creditsBody: 'We wrote the facts ourselves and checked each one against a source. Posters are our own; sounds come from CC0 libraries.',
  },
});
