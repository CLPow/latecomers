const S = 16000;
const TAU = Math.PI * 2;
const make = (sec, fn) => { const f = new Float32Array(Math.round(sec * S)); const st = {}; for (let i = 0; i < f.length; i++) f[i] = fn(i / S, st, i); return f; };
const osc = (st, k, hz) => { st[k] = (st[k] || 0) + hz / S; return st[k] - Math.floor(st[k]); };
const sin = (st, k, hz) => Math.sin(TAU * osc(st, k, hz));
const saw = (st, k, hz) => osc(st, k, hz) * 2 - 1;
const sq = (st, k, hz) => (osc(st, k, hz) < 0.5 ? 1 : -1);
const hiss = () => Math.random() * 2 - 1;
const env = (t, a, d, on = 0) => (t < on ? 0 : t < on + a ? (t - on) / a : Math.exp(-(t - on - a) / d));
const ramp = (t, pts) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, x] = pts[i - 1]; const [b, y] = pts[i]; return x + ((y - x) * (t - a)) / (b - a); } return pts.at(-1)[1]; };
function band(st, k, x, hz, q) {
  const w = TAU * Math.min(0.45, hz / S);
  const al = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const s = (st[k] ||= [0, 0, 0, 0]);
  const y = (al * x - al * s[1] + 2 * c * s[2] - (1 - al) * s[3]) / (1 + al);
  s[1] = s[0]; s[0] = x; s[3] = s[2]; s[2] = y;
  return y;
}
const mouth = (st, hz, f1, f2, f3 = 2600) => { const x = saw(st, 'v', hz) + 0.12 * hiss(); return band(st, 'a', x, f1, 6) * 2 + band(st, 'b', x, f2, 8) * 1.3 + band(st, 'c', x, f3, 9) * 0.5; };
const on = (t, a, b) => (t >= a && t < b ? Math.min(1, (t - a) / 0.01, (b - t) / 0.01) : 0);

const SYNTH = {
  kettle: () => make(2.8, (t, s) => { const k = Math.min(1, t / 1.7); return sin(s, 'a', 900 + 1500 * k ** 2 + 25 * Math.sin(t * 60)) * k * 0.6 + band(s, 'n', hiss(), 1200 + 1700 * k, 3) * (0.5 + k); }),
  printer: () => make(2.9, (t, s) => { const p = t % 0.62; const m = p < 0.42 ? saw(s, 'm', 210 + 90 * Math.floor(p * 14) % 180) * 0.4 : 0; const die = t > 2.1 ? 1 - (t - 2.1) * 0.8 : 1; return m * die + band(s, 'n', hiss(), 1700, 2) * (p < 0.42 ? 0.7 : 0.1) + (t > 2.1 ? sq(s, 'd', Math.max(40, 190 - (t - 2.1) * 200)) * 0.35 : 0); }),
  mosquito: () => make(2.7, (t, s) => { const near = Math.exp(-((t - 1.4) ** 2) / 0.35); return (saw(s, 'a', 560 + 70 * Math.sin(t * 5) - 90 * Math.tanh((t - 1.4) * 4)) + 0.5 * saw(s, 'b', 566 + 70 * Math.sin(t * 5))) * (0.08 + near); }),
  siren: () => make(3, (t, s) => { const hz = 650 + 420 * Math.sin(TAU * t / 1.5 - 1.57); return sin(s, 'a', hz) + 0.35 * sin(s, 'b', hz * 2) + 0.2 * sin(s, 'c', hz * 3); }),
  ufo: () => make(2.8, (t, s) => sin(s, 'a', 520 + 170 * Math.sin(TAU * 6.5 * t) + 260 * Math.sin(t * 1.3)) * (0.6 + 0.4 * Math.sin(TAU * 6.5 * t)) * Math.min(1, t * 6, (2.8 - t) * 3)),
  modem: () => make(3, (t, s) => (t < 0.7 ? sin(s, 'a', 2100) * 0.7 : t < 1.05 ? sin(s, 'a', 1300) * 0.7 + sin(s, 'b', 1750) * 0.4 : t < 1.7 ? sq(s, 'c', 980 + 600 * (Math.floor(t * 38) % 2)) * 0.4 : band(s, 'n', hiss(), 1800, 1.4) * 1.6 + sin(s, 'd', 1800 + 300 * Math.sin(t * 90)) * 0.4)),
  car: () => make(2.9, (t, s) => { const p = t % 0.24; const go = t < 2.1; const e = go ? 0.35 + 0.65 * Math.exp(-p * 9) : Math.max(0, 1 - (t - 2.1) * 1.6); return (saw(s, 'a', (go ? 92 + 38 * Math.exp(-p * 12) : 90 - (t - 2.1) * 70)) + band(s, 'n', hiss(), 600, 1.5)) * e; }),
  goat: () => make(1.5, (t, s) => mouth(s, 330 - 40 * t + 26 * Math.sin(TAU * 9 * t), 760, 1750) * (0.55 + 0.45 * Math.sin(TAU * 9 * t)) * Math.min(1, t * 16, (1.5 - t) * 5)),
  cow: () => make(2.2, (t, s) => mouth(s, ramp(t, [[0, 118], [0.5, 165], [1.4, 158], [2.2, 105]]), ramp(t, [[0, 280], [0.6, 560], [2.2, 330]]), ramp(t, [[0, 700], [0.6, 1050], [2.2, 720]]), 2300) * Math.min(1, t * 6, (2.2 - t) * 4)),
  baby: () => make(2.8, (t, s) => { const p = t % 0.95; const e = p < 0.72 ? Math.min(1, p * 12, (0.72 - p) * 8) : 0; return mouth(s, 410 + 130 * Math.sin((p / 0.72) * 3.14) + 14 * Math.sin(TAU * 7 * t), 950, 1500, 3100) * e + (p > 0.76 ? band(s, 'h', hiss(), 1500, 2) * 0.35 : 0); }),
  owl: () => make(2.4, (t, s) => { const e = on(t, 0.05, 0.35) + on(t, 0.6, 0.75) + on(t, 0.85, 1.9) * Math.min(1, (1.9 - t) * 2); return (sin(s, 'a', 390 - 25 * ((t * 2) % 1)) + 0.25 * sin(s, 'b', 780) + band(s, 'n', hiss(), 420, 4) * 0.3) * e; }),
  frog: () => make(1.9, (t, s) => { const p = t % 0.62; const b = p < 0.16 ? 1 : p > 0.2 && p < 0.44 ? 1 : 0; const hz = p < 0.18 ? 130 : 205; return mouth(s, hz, p < 0.18 ? 520 : 780, 1300) * b * (0.5 + 0.5 * sq(s, 'g', 46)); }),
  chopper: () => make(2.8, (t, s) => { const p = (t * 11) % 1; return (band(s, 'n', hiss(), 320, 1) * 2 + sin(s, 'a', 82)) * Math.exp(-p * 5) * (0.4 + 0.6 * Math.min(1, t)) + band(s, 'e', hiss(), 1500, 1) * 0.12; }),
  train: () => make(3, (t, s) => { const p = (t * (2.2 + t * 0.9)) % 1; const c = band(s, 'n', hiss(), 900, 0.9) * Math.exp(-p * 6) * 1.6; const w = t > 1.9 ? (saw(s, 'a', 440) + saw(s, 'b', 554) + saw(s, 'c', 660)) * 0.28 * Math.min(1, (t - 1.9) * 12, (3 - t) * 6) : 0; return c + w; }),
  drip: () => make(2.2, (t, s) => { let x = 0; for (const [k, at] of [[1, 0.1], [2, 0.75], [3, 1.4], [4, 1.62]]) { const u = t - at; if (u >= 0 && u < 0.2) x += sin(s, 'd' + k, 620 + u * 7000) * Math.exp(-u * 30); } return x; }),
  micro: () => make(2.7, (t, s) => (t < 1.1 ? (sin(s, 'h', 120) + 0.5 * sin(s, 'i', 240)) * 0.35 * Math.min(1, t * 5) : 0) + (on(t, 1.2, 1.5) + on(t, 1.7, 2) + on(t, 2.2, 2.5)) * sin(s, 'b', 2000)),
  phone: () => make(2.6, (t, s) => { const r = (t % 1.3) < 0.75 ? 1 : 0; const k = Math.floor(t * 24) % 2; return (sin(s, 'a', k ? 1400 : 1750) + 0.5 * sin(s, 'b', k ? 2820 : 3480)) * r * Math.exp(-((t * 24) % 1) * 1.2); }),
  robot: () => make(2.5, (t, s) => { const i = Math.floor(t / 0.25); const f = [[600, 1200], [350, 2000], [500, 900], [700, 1500], [300, 2300], [450, 800], [650, 1700], [320, 700], [500, 1900], [700, 1100]][i % 10]; return mouth(s, 105 + (i % 3) * 18, f[0], f[1]) * sq(s, 'r', 52) * ((t % 0.25) < 0.2 ? 1 : 0); }),
  sneeze: () => make(1.6, (t, s) => (t < 0.55 ? mouth(s, 210 + t * 260, 500 + t * 500, 1300) * t * 0.9 : t < 0.68 ? 0 : (band(s, 'n', hiss(), 2300 - (t - 0.68) * 1500, 0.8) * 3 + mouth(s, 260 - (t - 0.68) * 160, 700, 1200) * 0.7) * Math.exp(-(t - 0.68) * 5))),
  bike: () => make(2.9, (t, s) => { const hz = ramp(t, [[0, 45], [0.6, 120], [0.75, 70], [1.4, 160], [1.55, 95], [2.9, 210]]); const p = osc(s, 'p', hz); return (Math.exp(-p * 5) * 2 - 0.6 + band(s, 'n', hiss(), 700, 1) * 0.6) * (0.5 + 0.5 * Math.min(1, t)); }),
  door: () => make(1.9, (t, s) => on(t, 0.05, 0.7) * Math.exp(-(t - 0.05) * 2.4) * (sin(s, 'a', 660) + 0.4 * sin(s, 'b', 1980)) + on(t, 0.75, 1.85) * Math.exp(-(t - 0.75) * 2) * (sin(s, 'c', 523) + 0.4 * sin(s, 'd', 1569))),
  bee: () => make(2.4, (t, s) => { const v = 195 + 28 * Math.sin(t * 4) + 9 * Math.sin(t * 31); return (saw(s, 'a', v) + 0.6 * saw(s, 'b', v * 1.02)) * (0.5 + 0.35 * Math.sin(t * 2.6)) * Math.min(1, t * 6, (2.4 - t) * 5); }),
  zipper: () => make(1.4, (t, s) => { const d = t < 0.65 ? t / 0.65 : t < 0.75 ? -1 : 1 - (t - 0.75) / 0.65; return d < 0 ? 0 : band(s, 'n', hiss(), 1500 + 2600 * d, 2.5) * (0.4 + 0.6 * sq(s, 'z', 70 + 90 * d)) * 1.5; }),
  vacuum: () => make(2.8, (t, s) => { const v = Math.min(1, t * 1.6) * (t > 2.2 ? Math.max(0, 1 - (t - 2.2) * 1.4) : 1); return (saw(s, 'a', 60 + 190 * v) * 0.45 + band(s, 'n', hiss(), 700 + 1500 * v, 1) * 1.1) * (0.2 + 0.8 * v); }),
};
const F = (f, zh, en) => ({ id: f, f, zh, en });
const Y = (id, zh, en) => ({ id, y: SYNTH[id], zh, en });
export const SOUNDS = [
  F('meow1', '小猫喵喵', 'A cat'), F('howl', '狼嚎', 'A howling wolf'), F('rooster', '公鸡打鸣', 'A rooster'), F('foghorn', '轮船汽笛', 'A ship’s horn'), F('creak', '老木门', 'A creaky door'), F('boing', '弹簧', 'A spring'), F('slide', '滑稽滑音', 'A slide whistle'), F('squeak2', '橡皮小鸭', 'A squeaky toy'),
  F('bats', '一群蝙蝠', 'Bats'), F('gong', '大铜锣', 'A gong'), F('register', '收银机', 'A cash register'), F('jackpot', '老虎机中奖', 'A jackpot'), F('flyover', '飞机飞过', 'A plane going over'), F('crackers', '鞭炮', 'Firecrackers'), F('drumroll', '鼓声', 'A drum roll'), F('winepour', '倒饮料', 'Pouring a drink'),
  F('bottlesmash', '打破瓶子', 'A smashed bottle'), F('zap', '触电', 'An electric zap'), F('laugh2', '一群人大笑', 'A laughing crowd'), F('airchime', '机场广播', 'An airport chime'), F('ratchet', '上发条', 'A wind-up toy'), F('takeoff', '起飞', 'Take-off'), F('splash', '跳进水里', 'A splash'), F('harpgliss', '仙女下凡', 'A magic harp'),
  Y('kettle', '水烧开了', 'A boiling kettle'), Y('printer', '快坏的打印机', 'A dying printer'), Y('mosquito', '耳边的蚊子', 'A mosquito'), Y('siren', '警笛', 'A siren'), Y('ufo', '飞碟降落', 'A flying saucer'), Y('modem', '拨号上网', 'Dial-up internet'), Y('car', '发动不了的车', 'A car that won’t start'), Y('goat', '山羊', 'A goat'),
  Y('cow', '牛', 'A cow'), Y('baby', '哭闹的宝宝', 'A crying baby'), Y('owl', '猫头鹰', 'An owl'), Y('frog', '青蛙', 'A frog'), Y('chopper', '直升机', 'A helicopter'), Y('train', '火车', 'A steam train'), Y('drip', '漏水的水龙头', 'A dripping tap'), Y('micro', '微波炉', 'A microwave'),
  Y('phone', '老式电话', 'An old telephone'), Y('robot', '机器人说话', 'A talking robot'), Y('sneeze', '打喷嚏', 'A sneeze'), Y('bike', '摩托车', 'A motorbike'), Y('door', '门铃', 'A doorbell'), Y('bee', '蜜蜂', 'A bee'), Y('zipper', '拉链', 'A zip'), Y('vacuum', '吸尘器', 'A vacuum cleaner'),
];
