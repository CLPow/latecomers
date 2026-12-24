const RAW = `
c|Freezing|Boiling|冰冷|滚烫|Liquid nitrogen@2~液氮,Ice bath@12~冰水澡,Beer on a patio@27~露台上的啤酒,Bathwater@58~洗澡水,Hotpot broth@92~火锅汤底
c|Silent|Deafening|安静|震耳|Falling snow@3~下雪,Library@12~图书馆,Office on a Monday@42~周一的办公室,Karaoke night@74~唱K,Jet engine@97~飞机引擎
c|Light as air|Weighs a ton|轻飘飘|重得要命|Feather@2~羽毛,Paperback@14~平装书,House cat@33~家猫,Washing machine@72~洗衣机,Blue whale@99~蓝鲸
c|Slow|Fast|慢|快|Glacier@1~冰川,Turtle@8~乌龟,City bus@38~公交车,Cheetah@76~猎豹,Light@100~光
c|Cheap|Expensive|便宜|贵|Tap water@2~自来水,Instant noodles@9~泡面,Movie ticket@28~电影票,Designer bag@78~名牌包,Private island@99~私人岛屿
c|Tiny|Enormous|极小|巨大|Grain of sand@2~沙粒,Coin@13~硬币,Refrigerator@46~冰箱,Football stadium@83~足球场,The Sun@100~太阳
c|Soft|Hard|软|硬|Cotton candy@2~棉花糖,Pillow@9~枕头,Car tyre@52~轮胎,Oak table@76~橡木桌,Diamond@99~钻石
c|Bland|Spicy|清淡|辣|Plain rice@3~白饭,Toast@8~吐司,Black pepper steak@38~黑椒牛排,Kimchi@60~泡菜,Ghost pepper@99~魔鬼椒
c|Easy to spell|Impossible to spell|好写|难写|Cat@4~一,Table@15~大,Restaurant@52~餐厅,Rhythm@70~鼎,Worcestershire@94~饕餮
c|Ancient|Brand new|古老|崭新|Dinosaurs@2~恐龙,The Great Wall@12~长城,Steam trains@40~蒸汽火车,Smartphones@82~智能手机,This morning's bread@99~今早的面包
c|Dry|Soaking|干|湿透|Desert at noon@2~正午的沙漠,Cracker@11~苏打饼,Morning grass@46~清晨的草地,After a downpour@84~暴雨过后,Bottom of the sea@100~海底
c|Smells awful|Smells amazing|难闻|好闻|Gym bag forgotten in a car@3~车里忘了的运动包,Durian@22~榴莲,Petrol station@45~加油站,Fresh laundry@80~刚洗好的衣服,Bakery at dawn@95~清早的面包店
c|Short|Tall|矮|高|Ant@2~蚂蚁,Garden gnome@12~花园小矮人,Basketball player@48~篮球运动员,Giraffe@66~长颈鹿,Skyscraper@97~摩天楼
c|Weak coffee|Pure caffeine|没劲|提神|Warm milk@2~热牛奶,Green tea@30~绿茶,Latte@52~拿铁,Double espresso@80~双份浓缩,Three energy drinks@97~三罐能量饮料
c|Near|Far|近|远|Your own nose@1~自己的鼻子,The next room@9~隔壁房间,Another city@45~另一座城市,The Moon@85~月亮,Another galaxy@100~别的星系
c|Lasts a second|Lasts forever|一瞬间|永远|Sneeze@3~喷嚏,Pop song@18~流行歌,School year@52~一个学年,Marriage@76~婚姻,Plastic@96~塑料
c|Smooth|Rough|光滑|粗糙|Glass@2~玻璃,Silk@7~丝绸,Orange peel@42~橙子皮,Tree bark@78~树皮,Lava rock@95~火山石
c|Empty|Crowded|空荡荡|挤爆|Deep space@1~太空,Beach in winter@14~冬天的海滩,Weekday museum@36~平日的博物馆,Shopping mall@72~商场,Train on a national holiday@99~国庆的火车
c|Dim|Blinding|昏暗|刺眼|Cave@1~山洞,Candle@17~蜡烛,Phone screen@44~手机屏幕,Stadium lights@82~球场灯,Staring at the Sun@100~直视太阳
c|Sour|Sweet|酸|甜|Lemon@3~柠檬,Green apple@28~青苹果,Sparkling water@48~气泡水,Mango@80~芒果,Spoon of honey@98~一勺蜂蜜
o|Overrated|Underrated|被吹过头|被低估|New Year's Eve parties@7~跨年派对,Diamond rings@14~钻戒,Beach holidays@36~海边度假,Naps@80~午睡,Drinking water@95~喝水
o|Bad gift|Great gift|烂礼物|好礼物|Used toothbrush@1~用过的牙刷,Socks@32~袜子,Scented candle@50~香薰蜡烛,Concert tickets@88~演唱会门票,House keys@99~房子钥匙
o|Boring job|Dream job|无聊的工作|梦想的工作|Watching paint dry@2~看油漆变干,Data entry@12~录入资料,Teacher@55~老师,Travel photographer@89~旅行摄影师,Panda keeper@96~熊猫饲养员
o|Useless in a crisis|Saves the day|危急时没用|救命|Glitter@2~亮片,Umbrella@38~雨伞,Phone with a dying battery@30~只剩一点电的手机,Swiss army knife@82~瑞士军刀,Calm friend@93~冷静的朋友
o|Terrible pizza topping|Perfect pizza topping|不配放披萨|披萨绝配|Toothpaste@1~牙膏,Banana@16~香蕉,Pineapple@47~菠萝,Mushroom@73~蘑菇,Extra cheese@97~双倍芝士
o|Forgettable|Unforgettable|过目就忘|终生难忘|Yesterday's lunch@5~昨天的午饭,Phone wallpaper@14~手机壁纸,First day at school@66~第一天上学,Wedding day@88~婚礼当天,Seeing a ghost@98~见鬼
o|Harmless|Dangerous|无害|危险|Goldfish@2~金鱼,Paper cut@17~被纸割到,Bicycle downhill@50~骑车下坡,Angry goose@61~生气的鹅,Hungry shark@95~饥饿的鲨鱼
o|Nobody brags about it|Everybody brags about it|没人炫耀|人人炫耀|Cutting toenails@3~剪脚趾甲,Paying bills@13~交账单,Waking up early@62~早起,Marathon@86~马拉松,Meeting a celebrity@95~见到明星
o|Childish|Grown-up|幼稚|成熟|Pillow fort@4~枕头堡垒,Cartoon pyjamas@18~卡通睡衣,Video games@40~打游戏,Mortgage@93~房贷,Enjoying a new sponge@97~买到新海绵就开心
o|Bad superpower|Great superpower|鸡肋超能力|超强超能力|Talking to gravel@3~跟碎石说话,Always knowing the time@30~永远知道几点,Never needing sleep@76~不用睡觉,Flying@89~飞行,Stopping time@98~暂停时间
o|Messy to eat|Tidy to eat|吃相狼狈|吃相优雅|Crab@5~螃蟹,Ribs@11~排骨,Burger@32~汉堡,Sandwich@62~三明治,Grape@95~葡萄
o|Ugly animal|Beautiful animal|丑动物|美动物|Naked mole rat@3~裸鼹鼠,Turkey@22~火鸡,Goat@45~山羊,Fox@84~狐狸,Peacock@95~孔雀
o|Waste of money|Worth every cent|浪费钱|花得值|Lottery tickets@9~彩票,Phone case with ears@25~带耳朵的手机壳,Gym membership@44~健身卡,Good mattress@92~好床垫,Travel@86~旅行
o|Relaxing|Stressful|放松|压力大|Hammock@3~吊床,Gardening@17~种花,Cooking for guests@58~请客做饭,Moving house@86~搬家,Speech with no slides@95~没有稿子的演讲
o|Unlucky|Lucky|倒霉|走运|Stepping in gum@16~踩到口香糖,Missing the last train@8~错过末班车,Finding a coin@66~捡到硬币,Empty seat beside you@77~旁边座位没人,Winning a car@98~抽中一辆车
o|Guilty pleasure|Proudly loved|偷偷喜欢|大声喜欢|Reality dating shows@14~恋爱综艺,Reading old messages@9~翻旧聊天记录,Boy bands@36~男团,Milk tea@74~奶茶,Your dog@99~自家的狗
o|Introvert|Extrovert|内向|外向|Reading alone@5~一个人看书,Texting not calling@21~发信息不打电话,Dinner with four friends@50~四人聚餐,Karaoke with strangers@90~跟陌生人唱K,Hosting the wedding@97~当婚礼主持
o|Weak password|Strong password|烂密码|强密码|The word password@1~就叫密码,Pet's name@14~宠物名字,Birthday backwards@28~倒过来的生日,Song lyric@66~一句歌词,Cat walked on the keyboard@96~猫踩过键盘
o|Bad first date|Great first date|糟糕约会|完美约会|Tax office@3~税务局,Dentist together@8~一起看牙,Cinema@52~看电影,Night market@80~夜市,Hot air balloon@93~热气球
o|Villain|Hero|反派|英雄|Umbrella thief@13~偷伞的人,Person who replies K@24~只回一个哦的人,Parking attendant@42~开罚单的,Nurse@92~护士,Whoever brings snacks@84~带零食的人
o|Looks easy, is hard|Looks hard, is easy|看着简单其实难|看着难其实简单|Folding a fitted sheet@6~叠床笠,Whistling@38~吹口哨,Parallel parking@30~侧方停车,Riding a bike@63~骑自行车,Baking bread@78~烤面包
o|Low maintenance|High maintenance|好养活|难伺候|Cactus@4~仙人掌,Goldfish@22~金鱼,Curly hair@68~卷发,Vintage car@84~老爷车,Newborn@97~新生儿
o|Nobody would steal it|Everyone would steal it|没人偷|谁都想偷|Wet sock@1~湿袜子,Office stapler@32~办公室订书机,Good pen@66~好写的笔,Umbrella on a rainy day@78~雨天的伞,Crown jewels@96~皇冠
o|Better alone|Better together|一个人更好|一起更好|Crying at a film@19~看电影哭,Shower@8~洗澡,Museum@38~逛博物馆,Hotpot@92~火锅,Tug of war@99~拔河
o|Old-fashioned|Futuristic|老派|未来感|Fax machine@8~传真机,Pocket watch@12~怀表,Email@44~电子邮件,Self-driving taxi@84~无人出租车,Holidays on Mars@98~火星度假
o|Trash|Art|垃圾|艺术|Pizza box@6~披萨盒,Banana taped to a wall@52~贴在墙上的香蕉,Graffiti@66~涂鸦,Latte foam swan@73~拿铁拉花天鹅,Statue of David@98~大卫像
o|Quietly rude|Openly rude|暗暗失礼|公然失礼|Reading over a shoulder@14~偷看别人手机,Chewing loudly@38~吃饭吧唧嘴,Queue jumping@75~插队,Speakerphone on the train@82~车厢里开免提,Laughing at a funeral@95~葬礼上大笑
o|Should be free|Should cost more|应该免费|应该更贵|Public toilets@4~公共厕所,Tap water@9~自来水,Museums@24~博物馆,Handmade noodles@74~手工面,Teachers' time@90~老师的时间
o|Skill|Pure luck|靠实力|靠运气|Chess@3~下棋,Cooking@14~做饭,Poker@44~扑克,Finding parking@74~找到车位,Coin toss@99~抛硬币
o|Everyday|Once in a lifetime|天天有|一生一次|Brushing teeth@1~刷牙,Traffic jam@10~堵车,Birthday cake@38~生日蛋糕,Northern lights@83~极光,Total eclipse overhead@95~头顶的日全食
o|Kids love it|Adults love it|小孩爱|大人爱|Bubbles@7~吹泡泡,Slides@14~滑梯,Ice cream@46~冰淇淋,Quiet evening@90~安静的晚上,Cancelled plans@96~计划取消了
o|Bad karaoke song|Great karaoke song|冷场歌|爆场歌|National anthem@12~国歌,Ten-minute guitar solo@5~十分钟吉他独奏,Lullaby@20~摇篮曲,Sad breakup ballad@68~失恋苦情歌,Something everyone knows@97~人人会唱的歌
o|Forgivable|Unforgivable|可以原谅|绝不原谅|Being late@22~迟到,Forgetting a birthday@44~忘记生日,Spoiling the ending@62~剧透,Eating my last dumpling@74~吃掉我最后一个饺子,Betraying a friend@97~出卖朋友
o|Bad pet|Great pet|不适合当宠物|最佳宠物|Crocodile@4~鳄鱼,Wasp@1~黄蜂,Parrot@55~鹦鹉,Rabbit@68~兔子,Golden retriever@97~金毛
o|Worst smell to wake to|Best smell to wake to|起床闻到最糟|起床闻到最棒|Smoke@2~烟味,Wet dog@19~湿狗,Rain@72~雨的味道,Coffee@90~咖啡,Someone made breakfast@97~有人做好了早餐
o|Nobody uses it|Can't live without it|没人用|离不开|Bread maker at the back of the cupboard@7~柜子深处的面包机,Stairs beside a lift@30~电梯旁的楼梯,Calculator@45~计算器,Wi-Fi@94~无线网,Toilet paper@97~卫生纸
s|Bad idea when drunk|Good idea when drunk|醉了别做|醉了可以|Texting an ex@4~给前任发信息,Cutting your own hair@7~自己剪头发,Dancing@72~跳舞,Ordering noodles@88~叫碗面,Going to sleep@97~睡觉
s|Red flag|Green flag|危险信号|加分信号|Rude to waiters@4~对服务员没礼貌,Still lives with an ex@11~还跟前任住,Owns forty plants@62~养了四十盆植物,Calls grandma@92~常打电话给奶奶,Apologises first@95~先道歉
s|Innocent|Scandalous|清白|丢人现眼|Holding hands@12~牵手,Borrowed pyjamas@38~借来的睡衣,Office romance@74~办公室恋情,Kissing the boss@90~亲了老板,Wrong bedroom@96~进错卧室
s|Turn-off|Turn-on|下头|上头|Clipping nails in bed@3~在床上剪指甲,Talking about crypto@14~大谈炒币,Nice handwriting@66~字写得好,Good cook@88~会做饭,Actually listening@95~认真听你说话
s|Fine at the office party|Fired by Monday|年会上没事|周一被开除|Two beers@8~两瓶啤酒,Tie around the head@38~领带绑头上,Singing to the CEO@58~对老板唱歌,Crying on a client@80~抱着客户哭,Photocopying yourself@94~影印自己
s|Wear it to meet the parents|Never let them see it|见家长穿|绝不能让爸妈看到|Ironed shirt@3~烫好的衬衫,Ripped jeans@47~破洞牛仔裤,Neck tattoo@72~脖子纹身,Leather trousers@80~皮裤,Nothing but confidence@99~只穿自信
`.trim().split('\n');

export const SCALES = RAW.map((line, id) => {
  const [tag, enL, enR, zhL, zhR, ex] = line.split('|');
  return {
    id, tag, l: { en: enL, zh: zhL }, r: { en: enR, zh: zhR },
    ex: ex.split(/,(?=[^,]*@)/).map((x) => { const m = /^(.*)@(\d+)~(.*)$/.exec(x); return { en: m[1], at: Number(m[2]), zh: m[3] }; }),
  };
});

const HOT = `
How well would you survive alone in a forest?|你一个人在森林里能活多久？|Gone by lunch|撑不到午饭|Running the forest|成了森林之王
How good a liar are you?|你说谎的功力如何？|My face tells all|全写在脸上|Never been caught|从没被抓到
How much do you enjoy small talk?|你喜欢跟人寒暄吗？|I hide|我会躲起来|I start it|我先开口
How messy is your room right now?|你房间现在有多乱？|Hotel lobby|像酒店大堂|Crime scene|像案发现场
How early do you like to arrive?|你习惯多早到？|Always late|永远迟到|Embarrassingly early|早得尴尬
How much spice can you take?|你能吃多辣？|Pepper scares me|怕胡椒|I drink the chilli oil|辣油当水喝
How competitive are you at games?|你玩游戏有多好胜？|Just here for snacks|来吃零食的|Friendships will end|友尽也要赢
How good is your singing?|你唱歌好听吗？|A public hazard|公害级别|Sign me now|快来签我
How likely are you to cry at a film?|你看电影容易哭吗？|Stone|石头心|Cried at the trailer|看预告就哭了
How brave are you with insects?|你怕虫子吗？|I move house|我直接搬家|I name them|我给它取名字
How picky an eater are you?|你有多挑食？|I eat anything|什么都吃|Beige food only|只吃三样东西
How good are you at saving money?|你会存钱吗？|What savings?|存款是什么|Dragon on gold|抱着金山睡
How often do you check your phone?|你多久看一次手机？|What phone?|手机在哪|Looking at it now|现在就在看
How romantic are you?|你有多浪漫？|A handshake is enough|握个手就行|Candles on a Tuesday|平日也点蜡烛
How good is your sense of direction?|你方向感好吗？|Lost in a lift|在电梯里迷路|Human compass|人肉指南针
How long can you hold a grudge?|你有多记仇？|Forgot already|早忘了|My grandchildren will know|会传给子孙
How likely are you to dance first?|你会第一个跳舞吗？|Glued to the wall|贴着墙|I am the dance floor|我就是舞池
How much do you trust strangers?|你有多相信陌生人？|Not at all|完全不信|Here, hold my wallet|来，帮我拿钱包
How well do you handle being woken up?|被吵醒时你脾气如何？|A volcano|火山爆发|A sunbeam|阳光灿烂
How much would you pay for front row tickets?|前排门票你肯花多少？|Radio is free|听广播不用钱|Selling a kidney|卖肾也要去
How good are you at keeping secrets?|你守得住秘密吗？|Town crier|大喇叭|A sealed tomb|带进棺材
How adventurous are you with food?|你敢尝试怪食物吗？|Same order for ten years|十年只点一样|Still moving? Fine|还在动也行
How often do you win arguments?|你吵架常赢吗？|I say sorry first|我先道歉|Undefeated|从未输过
How ready are you for a zombie outbreak?|丧尸来了你准备好了吗？|First to turn|第一个变|Bunker is stocked|地堡已备好
How much do you like surprises?|你喜欢惊喜吗？|Please never|千万不要|Jump out of the cake|从蛋糕里跳出来吧
How chatty are you before coffee?|早上没醒时你爱说话吗？|Do not speak to me|别跟我说话|Full podcast|能录一集播客
How superstitious are you?|你有多迷信？|Black cats welcome|黑猫欢迎|Never sweep on New Year|初一绝不扫地
How good would you be as a boss?|你当老板会怎样？|Everyone quits|全员辞职|Statue in the lobby|大堂立我的雕像
How stylish are you today?|你今天穿得多有型？|Pyjamas|睡衣|Runway|走秀
How much do you like your own photos?|你喜欢自己的照片吗？|Delete them all|全删掉|Print it large|放大裱起来
`.trim().split('\n');
export const HOTS = HOT.map((line, id) => { const [qe, qz, le, lz, re, rz] = line.split('|'); return { id, q: { en: qe, zh: qz }, l: { en: le, zh: lz }, r: { en: re, zh: rz } }; });
