# The Latecomers

Online party games for big groups, in one site: **https://clpow.github.io/latecomers/**

| Game | Players | Path |
|---|---|---|
| Landlords | 2–32 | `/landlords/` |
| Mean Meme Card Club | 3–50 | `/mean-meme-card-club/` |
| Tunnel Traitors | 3–32 | `/tunnel-traitors/` |
| Meow-ltdown | 2–40 | `/meowltdown/` |
| Landlords: Deal Rush | 2–32 | `/deal-rush/` |
| 谁是卧底 Undercover | 3–40 | `/undercover/` |
| 你画我猜 Draw & Guess | 2–40 | `/draw-and-guess/` |
| 数字炸弹 Number Bomb | 2–40 | `/number-bomb/` |
| 真心话大冒险 Truth or Dare | 2–40 | `/truth-or-dare/` |
| 心有灵犀 Mind Meld | 3–40 | `/mind-meld/` |
| 狼人杀 Werewolf | 6–40 | `/werewolf/` |
| 麻将 Mahjong (Malaysian, Hong Kong, Taiwan 16-tile; multi-table rooms; 全场同摸 Room Rush) | 2–40 | `/mahjong/` |
| 最后一张 One Left! (17 editions: Classic, Flip Side, Merciless, Launcher, All Wild, Flex, Doubles, Spin, Dare, Teams, Party, Downpour, Kart Rush, Rule Maker, Liar's, Mini, Showdown; Official or House rules) | 2–40 | `/one-left/` |
| Look Busy 摸鱼大师 (work or slack before the boss walks in) | 3–40 | `/look-busy/` |
| Lift Panic 电梯惊魂 (get off with the loot before the lift drops) | 3–40 | `/lift-panic/` |
| One More Step 再上一步 (push-your-luck dice climb, everyone at once) | 2–40 | `/one-more-step/` |
| Who Buys Tea 谁请喝茶 (four one-minute games that pick who pays) | 2–40 | `/who-buys-tea/` |
| Snap Bell 抢铃 (ring when exactly five of one fruit show) | 2–40 | `/snap-bell/` |
| Noise Mimic 鬼叫大赛 (copy a sound with your voice, then vote) | 3–40 | `/noise-mimic/` |
| Crazy Court 歪理法庭 (argue silly cases with odd evidence, the room votes) | 3–40 | `/crazy-court/` |
| Draw & Pass 传画 (write, draw, describe, and watch it go wrong) | 4–40 | `/draw-and-pass/` |
| Made-Up Facts 瞎掰王 (write a fake answer, spot the real one) | 3–40 | `/made-up-facts/` |
| Fine Tuning (one dial, one clue) | 2–40 | `/fine-tuning/` |
| Know-It-All Night (quiz show) | 1–40 | `/know-it-all/` |
| Lanterns Out 灯灭时分 (social deduction with a storyteller) | 5–40 | `/lanterns-out/` |
| Black Ledger 黑账本 (hidden roles) | 5–40 | `/black-ledger/` |
| Loaded Favours 人情债 (bluffing cards) | 2–40 | `/loaded-favours/` |
| Deuce Parlour 锄大地 (Big Two) | 2–40 | `/big-two/` |
| Red-Eye Rally 飞行棋 (flying chess, Ludo) | 2–40 | `/red-eye/` |
| The Cellar List (word grid, two teams) | 2–40 | `/cellar-list/` |
| Wild Heart Club 掼蛋 (Guandan) | 1–40 | `/wild-heart/` |
| The Velvet Case 剧本杀 (voiced murder mysteries) | 1–40 | `/velvet-case/` |

Static site with no build step. Every game runs host-authoritative in the host's browser; traffic goes through one Cloudflare Worker (`relay/`, a Durable Object per room, keyed by game and room code) with public MQTT brokers as a fallback.

## Layout

- `index.html`, `hub.js`, `hub.css`: the hub page
- `shared/`: networking, install/PWA and logo code used by every game
- `shared/party/`: the engine behind Undercover, Draw & Guess, Number Bomb, Truth or Dare, Mind Meld and Werewolf
- `stats.html`, `stats.js`: one admin dashboard, filterable by game
- `relay/`: the `latecomers-relay` Worker (`cd relay && npx wrangler@4 deploy`)
- `tools/`: version stamp, icon renderer, logo preview

## Adding a game

1. Put it in its own folder with `index.html`, `js/main.js`, `sw.js` and `icons/`.
2. Make `js/net.js` call `configureNet({ game, prefix, cid })` from `../../shared/net.js`.
3. Add the folder name to `GAMES` in `tools/stamp.js`, `relay/src/index.js`, `stats.js`, `stats.html` (chip colour), `tools/sim-all.js` and `hub.js`.

## Commands

```
npm run stamp   # before every commit: cache-busts scripts in every game
npm run sim     # bot-only simulations for every game
npm run serve   # local server on :8080
```

Local relay: `cd relay && npx wrangler@4 dev --var ADMIN_KEY:test`, then open a game with `?relay=http://localhost:8787&nohit&nosw`.
