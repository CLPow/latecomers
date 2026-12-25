import './keys.js';
import { addStrings, t } from './i18n.js';

addStrings({
  zh: { q_set: '设置', q_done: '好了', q_text: '文字大小', q_text0: '标准', q_text1: '大', q_gfx: '画质', q_now: '当前：{q}', q_auto: '自动', q_high: '高', q_med: '中', q_low: '低', q_ultra: '极致', q_askT: '选一下画面效果', q_askS: '效果越高越华丽，手机会更耗电。随时可以在设置里改。', q_dAuto: '按你的设备自动调整', q_dLow: '最省电，只留必要动画', q_dMed: '每个动作都有特效', q_dHigh: '全部特效加立体背景', q_dUltra: '粒子加倍，给强力设备', q_go: '开玩', q_music: '音乐', q_sfx: '音效', q_voice: '语音', q_rec: '推荐' },
  en: { q_set: 'Settings', q_done: 'Done', q_text: 'Text size', q_text0: 'Normal', q_text1: 'Large', q_gfx: 'Graphics', q_now: 'now: {q}', q_auto: 'Auto', q_high: 'High', q_med: 'Medium', q_low: 'Low', q_ultra: 'Ultra', q_askT: 'Pick your graphics', q_askS: 'Higher looks flashier but uses more battery on a phone. You can change this in settings any time.', q_dAuto: 'Adjusts to your device', q_dLow: 'Saves the most battery', q_dMed: 'Effects on every action', q_dHigh: 'All effects and a 3D backdrop', q_dUltra: 'Double particles, for fast devices', q_go: 'Let’s play', q_music: 'Music', q_sfx: 'Sound effects', q_voice: 'Voices', q_rec: 'best for most' },
});
const TIERS = ['low', 'med', 'high', 'ultra'];
const KEY = 'lc-quality';
const coarse = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/.test(navigator.userAgent);
const cores = navigator.hardwareConcurrency || 4;
const mem = navigator.deviceMemory || 4;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = !!navigator.connection?.saveData;
const baseCeiling = reduced || saveData ? 0 : coarse ? (cores >= 6 && mem >= 4 ? 1 : 0) : cores >= 6 && mem >= 4 ? 2 : 1;

let cfg = { prefix: 'q-', low: [] };
let asked = true;
let ceiling = baseCeiling;
let mode = 'auto';
let tier = ceiling;
let lowBattery = false;
const listeners = [];

function apply() {
  const b = document.body;
  TIERS.forEach((t) => b.classList.remove(cfg.prefix + t));
  b.classList.add(cfg.prefix + TIERS[tier]);
  if (tier === 3) b.classList.add(cfg.prefix + 'high');
  cfg.low.forEach((c) => b.classList.toggle(c, tier === 0));
  const g = window.gsap;
  if (g?.ticker?.fps) g.ticker.fps(tier === 0 ? 30 : 60);
  listeners.forEach((f) => f(TIERS[tier]));
}

export const quality = () => TIERS[tier];
export const qualityMode = () => mode;
export const onQuality = (f) => listeners.push(f);
export const dprCap = () => [1, 1.5, 2, 3][tier];
export const particleScale = () => [0.3, 0.6, 1, 1.6][tier];
export const rich = () => tier >= 2;
export const low = () => tier === 0;

function cap() { return lowBattery ? 0 : ceiling; }

export function setQualityMode(m) {
  if (m !== 'auto' && !TIERS.includes(m)) return;
  mode = m;
  asked = true;
  try { localStorage.setItem(KEY, m); } catch { /* storage unavailable */ }
  tier = m === 'auto' ? cap() : TIERS.indexOf(m);
  apply();
  watch(6000);
}

const times = [];
let last = 0;
let until = 0;
let calmSince = 0;
let running = false;
let strikes = 0;

function judge(t) {
  const sorted = [...times].sort((a, b) => a - b);
  const p90 = sorted[Math.floor(sorted.length * 0.9)];
  times.length = 0;
  if (p90 > 28 && tier > 0) {
    tier--;
    calmSince = t;
    if (++strikes >= 2) ceiling = Math.min(ceiling, tier);
    apply();
    watch(6000);
  } else if (p90 < 18) {
    if (t - calmSince > 20000 && tier < cap()) {
      tier++;
      calmSince = t;
      apply();
      watch(6000);
    }
  } else calmSince = t;
}

function sample(t) {
  const dt = t - last;
  last = t;
  if (!document.hidden && dt < 500) times.push(dt);
  if (t < until) { requestAnimationFrame(sample); return; }
  running = false;
  if (mode === 'auto' && times.length > 40) judge(t);
  else times.length = 0;
}

function watch(ms) {
  if (mode !== 'auto' || document.hidden) return;
  until = performance.now() + ms;
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(sample);
}

async function watchBattery() {
  try {
    const bat = await navigator.getBattery?.();
    if (!bat) return;
    const check = () => {
      const was = lowBattery;
      lowBattery = !bat.charging && bat.level <= 0.2;
      if (was !== lowBattery && mode === 'auto') { tier = Math.min(tier, cap()); if (!lowBattery) tier = Math.min(cap(), tier); apply(); }
    };
    bat.addEventListener('levelchange', check);
    bat.addEventListener('chargingchange', check);
    check();
  } catch { /* battery API unavailable */ }
}

export function initQuality(opts = {}) {
  cfg = { ...cfg, ...opts };
  try {
    const saved = [KEY, 'mow-quality', 'tt-quality', 'hft-quality'].map((k) => localStorage.getItem(k)).find((v) => v === 'auto' || TIERS.includes(v));
    mode = saved || 'auto';
    asked = !!localStorage.getItem(KEY);
  } catch { /* storage unavailable */ }
  tier = mode === 'auto' ? cap() : Math.max(0, TIERS.indexOf(mode));
  apply();
  calmSince = performance.now();
  watch(6000);
  setInterval(() => watch(3000), 45000);
  watchBattery();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(4000); });
}

export const qualityCheck = () => watch(6000);

const ORDER = ['auto', 'low', 'med', 'high', 'ultra'];
export function qualityPicker() {
  return `<div class="lc-q"><span>${t('q_gfx')} <small>${t('q_now', { q: t('q_' + quality()) })}</small></span><div class="lc-q-seg" role="group" aria-label="${t('q_gfx')}">${ORDER.map((m) => `<button type="button" data-ppq="${m}" class="${mode === m ? 'on' : ''}" aria-pressed="${mode === m}">${t('q_' + m)}</button>`).join('')}</div></div>`;
}
export const qualityAsked = () => asked;
export function qualityCards() {
  return `<div class="lc-qcards">${ORDER.map((m) => `<button type="button" data-ppq="${m}" class="${mode === m ? 'on' : ''}" aria-pressed="${mode === m}"><b>${t('q_' + m)}${m === 'auto' ? ` <em>${t('q_rec')}</em>` : ''}</b><small>${t('q_d' + m[0].toUpperCase() + m.slice(1))}</small></button>`).join('')}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-ppq]');
  if (!b) return;
  setQualityMode(b.dataset.ppq);
  const box = b.closest('.lc-q, .lc-qcards');
  box.querySelectorAll('[data-ppq]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
  const now = box.querySelector('span > small');
  if (now) now.textContent = t('q_now', { q: t('q_' + quality()) });
});
