import './keys.js';
const phone = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/.test(navigator.userAgent);
const V = new URL(import.meta.url).search;
const SFX = new URL('./sfx/', import.meta.url);
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
const clamp = (v) => Math.max(0, Math.min(1, Number(v) || 0));

function firstSaved(keys, fallback) {
  for (const k of keys) { const v = get(k); if (v !== null && v !== '') return clamp(v); }
  return fallback;
}
let sfxVol = firstSaved(['lc-sfx', 'lc-ui-sfx', 'landlords-sfx', 'mow-sfx', 'tt-sfx', 'hft-sfx'], 0.8);
let voiceVol = firstSaved(['lc-voice'], 0.9);
let musicVol = firstSaved(['lc-music', 'landlords-music', 'mow-music', 'tt-music'], phone ? 0.5 : 0.6);

let ac = null;
let master = null;
let out = null;
let sfxBus = null;
let voiceBus = null;
let musicBus = null;
let duckBus = null;
let lowpass = null;
let bedGain = null;
let hotGain = null;
let song = null;
let songDir = null;
let meta = null;
let loading = null;
let hotLoading = false;
let mood = 'lobby';
let heat = 0;
let used = 0;
let unlocked = false;
let backAt = -1e9;
let preload = [];
const holds = new Set();
const ducks = new Set();
const bank = new Map();
const lastPick = new Map();
const live = new Map();

const gainFor = (v) => v * v;

function build() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return false;
  ac = new C({ latencyHint: 'interactive' });
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = phone ? -14 : -9;
  limiter.knee.value = 8;
  limiter.ratio.value = phone ? 12 : 8;
  limiter.attack.value = phone ? 0.001 : 0.003;
  limiter.release.value = 0.18;
  master = ac.createGain();
  master.gain.value = phone ? 1.5 : 1;
  out = ac.createGain();
  out.gain.value = phone ? 0.82 : 0.95;
  master.connect(limiter).connect(out).connect(ac.destination);
  sfxBus = ac.createGain();
  sfxBus.gain.value = gainFor(sfxVol);
  sfxBus.connect(master);
  voiceBus = ac.createGain();
  voiceBus.gain.value = gainFor(voiceVol);
  voiceBus.connect(master);
  duckBus = ac.createGain();
  duckBus.connect(master);
  musicBus = ac.createGain();
  musicBus.gain.value = gainFor(musicVol);
  musicBus.connect(duckBus);
  lowpass = ac.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 2600;
  lowpass.connect(musicBus);
  bedGain = ac.createGain();
  hotGain = ac.createGain();
  hotGain.gain.value = 0;
  bedGain.connect(lowpass);
  hotGain.connect(lowpass);
  return true;
}

export function audioCtx() {
  if (!ac && !build()) return null;
  used = performance.now();
  if (ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume().catch(() => {});
  return ac;
}

export function unlockAudio() {
  const c = audioCtx();
  if (!c || unlocked) return c;
  unlocked = true;
  preload.forEach(load);
  startMusic();
  return c;
}
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, () => unlockAudio(), { capture: true, passive: true }));

function load(key) {
  if (bank.has(key)) return bank.get(key);
  const p = fetch(new URL(`${key}.mp3${V}`, SFX)).then((r) => { if (!r.ok) throw new Error(key); return r.arrayBuffer(); })
    .then((b) => new Promise((ok, no) => { ac.decodeAudioData(b, ok, no)?.catch?.(() => {}); }))
    .then((buf) => { p.buf = buf; return buf; })
    .catch(() => { bank.delete(key); return null; });
  bank.set(key, p);
  return p;
}

function pick(keys) {
  if (!Array.isArray(keys)) return keys;
  if (keys.length === 1) return keys[0];
  const id = keys.join();
  let k;
  do k = keys[Math.floor(Math.random() * keys.length)]; while (k === lastPick.get(id));
  lastPick.set(id, k);
  return k;
}

const BASS = { heart: [40, 0.9], soft1: [20, 0.6], soft2: [20, 0.6], soft3: [20, 0.6], subhit: [8, 1.2], slam: [20, 0.75], deep: [8, 1.2], wood1: [8, 0.9], wood2: [8, 0.7], wood3: [8, 0.8] };
const curves = new Map();
function curve(drive) {
  if (!curves.has(drive)) {
    const c = new Float32Array(2049);
    for (let i = 0; i < c.length; i++) c[i] = Math.tanh(drive * (i / 1024 - 1) + 0.3) - Math.tanh(0.3);
    curves.set(drive, c);
  }
  return curves.get(drive);
}
function phoneBass(src, out, [drive, gain]) {
  const lo = ac.createBiquadFilter();
  lo.type = 'lowpass';
  lo.frequency.value = 300;
  const sh = ac.createWaveShaper();
  sh.curve = curve(drive);
  const hi = ac.createBiquadFilter();
  hi.type = 'highpass';
  hi.frequency.value = 320;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(lo).connect(sh).connect(hi).connect(g).connect(out);
}

function fire(buf, key, asked, { vol = 1, rate = 1, at = 0, vary = 0.05, pan = 0, lp = 0, cut = 0, max = 6 }) {
  const now = ac.currentTime;
  const n = live.get(key) || 0;
  if (n >= max) return;
  const t = Math.max(now, asked + at);
  const s = ac.createBufferSource();
  s.buffer = buf;
  s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * vary);
  const g = ac.createGain();
  g.gain.value = vol * (1 - Math.random() * 0.12);
  let node = s;
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node = node.connect(f); }
  node = node.connect(g);
  if (phone && BASS[key]) phoneBass(s, g, BASS[key]);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); node = node.connect(p); }
  node.connect(sfxBus);
  if (cut) { g.gain.setValueAtTime(g.gain.value, t + cut * 0.7); g.gain.linearRampToValueAtTime(0, t + cut); }
  live.set(key, n + 1);
  s.onended = () => live.set(key, Math.max(0, (live.get(key) || 1) - 1));
  s.start(t);
  if (cut) s.stop(t + cut + 0.02);
}

export function hit(keys, opts = {}) {
  if (!sfxVol || document.hidden || !unlocked || performance.now() - backAt < 400) return;
  const c = audioCtx();
  if (!c) return;
  if (c.state === 'running') { play(keys, opts); return; }
  const at = performance.now();
  c.resume().then(() => { if (performance.now() - at < 350 && !document.hidden) play(keys, opts); }).catch(() => {});
}
function play(keys, opts) {
  const key = pick(keys);
  const asked = ac.currentTime;
  const p = load(key);
  if (p.buf) fire(p.buf, key, asked, opts);
  else p.then((buf) => { if (buf && ac.currentTime - asked < 0.35 + (opts.at || 0)) fire(buf, key, asked, opts); });
  if (opts.duck) duck(opts.duck, opts.duckTo ?? 0.45);
}

export function run(keys, n, gap, opts = {}) {
  for (let i = 0; i < n; i++) hit(keys, { ...opts, at: (opts.at || 0) + i * gap, rate: (opts.rate || 1) * (1 + i * (opts.climb || 0)) });
}

export const getSfxVolume = () => sfxVol;
export function setSfxVolume(v) {
  sfxVol = clamp(v);
  put('lc-sfx', String(sfxVol));
  if (sfxBus) sfxBus.gain.setTargetAtTime(gainFor(sfxVol), ac.currentTime, 0.03);
}
export const getMusicVolume = () => musicVol;
export function setMusicVolume(v) {
  musicVol = clamp(v);
  put('lc-music', String(musicVol));
  if (musicBus) musicBus.gain.setTargetAtTime(gainFor(musicVol), ac.currentTime, 0.05);
  if (musicVol > 0) startMusic();
  else stopMusic();
}

export const getVoiceVolume = () => voiceVol;
export function setVoiceVolume(v) {
  voiceVol = clamp(v);
  put('lc-voice', String(voiceVol));
  if (voiceBus) voiceBus.gain.setTargetAtTime(gainFor(voiceVol), ac.currentTime, 0.03);
}

const SPEECH = 0.13;
function speechGain(buf) {
  const d = buf.getChannelData(0);
  const n = Math.max(1, Math.floor(buf.sampleRate * 0.05));
  const pow = [];
  let peak = 0;
  for (let i = 0; i + n <= d.length; i += n) {
    let e = 0;
    for (let j = i; j < i + n; j++) { const x = d[j]; e += x * x; const a = x < 0 ? -x : x; if (a > peak) peak = a; }
    pow.push(e / n);
  }
  const loud = pow.filter((e) => e > 1e-5);
  if (!loud.length || !peak) return 1;
  const gate = loud.reduce((a, b) => a + b, 0) / loud.length / 10;
  const kept = loud.filter((e) => e >= gate);
  const rms = Math.sqrt(kept.reduce((a, b) => a + b, 0) / kept.length);
  return Math.max(0.25, Math.min(6, SPEECH / rms, 0.95 / peak));
}

const speech = new Map();
const talking = new Set();
export function loadVoice(url) {
  if (speech.has(url)) return speech.get(url);
  if (!ac && !build()) return Promise.resolve(null);
  const p = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })
    .then((b) => new Promise((ok, no) => { ac.decodeAudioData(b, ok, no)?.catch?.(() => {}); }))
    .then((buf) => ({ buf, gain: speechGain(buf) }))
    .catch(() => { speech.delete(url); return null; });
  speech.set(url, p);
  if (speech.size > 60) speech.delete(speech.keys().next().value);
  return p;
}
export function playVoice(url, { duckTo = 0.22, maxMs = 0, vol = 1 } = {}) {
  const id = {};
  let node = null;
  let over = false;
  let timer = 0;
  let end;
  const done = new Promise((ok) => { end = ok; });
  const finish = (ok) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    talking.delete(id);
    duckWhile(id, false);
    end(ok);
  };
  const stop = () => { try { node?.stop(); } catch { /* already stopped */ } finish(false); };
  if (!audioCtx()) finish(false);
  else {
    talking.add(id);
    timer = setTimeout(stop, 12000);
    loadVoice(url).then((v) => {
      if (over) return;
      if (!v || document.hidden || !audioCtx()) { finish(false); return; }
      clearTimeout(timer);
      timer = setTimeout(stop, maxMs || v.buf.duration * 1000 + 1500);
      node = ac.createBufferSource();
      node.buffer = v.buf;
      const g = ac.createGain();
      g.gain.value = vol * v.gain;
      node.connect(g).connect(voiceBus);
      node.onended = () => finish(true);
      duckWhile(id, true, duckTo);
      node.start();
    });
  }
  return { done, stop };
}

function decodeMusic(bytes) {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  try {
    const o = new O(2, 1, phone ? 24000 : 44100);
    return new Promise((ok, no) => { o.decodeAudioData(bytes, ok, no)?.catch?.(() => {}); });
  } catch { return new Promise((ok, no) => { ac.decodeAudioData(bytes, ok, no)?.catch?.(() => {}); }); }
}
const grab = (name) => fetch(new URL(name + V, songDir)).then((r) => { if (!r.ok) throw new Error(name); return r; });

function voice(buf, out, when, offset) {
  const s = ac.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  s.loopStart = meta.pad;
  s.loopEnd = meta.pad + meta.loop;
  s.connect(out);
  s.start(when, meta.pad + offset);
  return s;
}

function startMusic() {
  if (!unlocked || !songDir || musicVol <= 0 || document.hidden || song || loading) { mix(); return; }
  loading = Promise.all([meta || grab('music.json').then((r) => r.json()), bank.get('@bed') || grab('bed.mp3').then((r) => r.arrayBuffer()).then(decodeMusic)])
    .then(([m, bed]) => {
      meta = m;
      bank.set('@bed', bed);
      loading = null;
      if (musicVol <= 0 || document.hidden || song || !audioCtx()) return;
      const t0 = ac.currentTime + 0.05;
      song = { t0, bed: voice(bed, bedGain, t0, 0), hot: null };
      mix();
    })
    .catch(() => { loading = null; });
}

function addHot() {
  if (!song || song.hot || hotLoading) return;
  const go = (buf) => {
    if (!song || song.hot) return;
    const t = ac.currentTime + 0.06;
    song.hot = voice(buf, hotGain, t, (((t - song.t0) % meta.loop) + meta.loop) % meta.loop);
  };
  if (bank.has('@hot')) { go(bank.get('@hot')); return; }
  hotLoading = true;
  grab('hot.mp3').then((r) => r.arrayBuffer()).then(decodeMusic).then((buf) => { bank.set('@hot', buf); go(buf); }).catch(() => {}).finally(() => { hotLoading = false; });
}

function stopMusic() {
  if (!song) return;
  [song.bed, song.hot].forEach((s) => { try { s?.stop(); } catch { /* already stopped */ } });
  song = null;
}

function mix() {
  if (!ac || !song) return;
  const t = ac.currentTime;
  const lobby = mood === 'lobby';
  const h = mood === 'tension' ? Math.max(heat, 0.75) : mood === 'play' ? heat : 0;
  if (h > 0.05) addHot();
  bedGain.gain.setTargetAtTime(mood === 'off' ? 0 : lobby ? 0.75 : 1, t, 0.5);
  hotGain.gain.setTargetAtTime(h > 0.05 ? 0.35 + h * 0.65 : 0, t, h > 0.05 ? 0.7 : 1.1);
  lowpass.frequency.setTargetAtTime(lobby ? 2600 : 16000, t, 0.6);
}

export function setMood(m) {
  if (m === mood) return;
  mood = m;
  if (m === 'victory') duck(3600, 0.12);
  mix();
}
export const getMood = () => mood;
export function setHeat(v) {
  const n = Math.round(clamp(v) * 10) / 10;
  if (n === heat) return;
  heat = n;
  mix();
}
export const kickMusic = () => startMusic();

let duckTimer = 0;
let duckEnd = 0;
function applyDuck(to, tau) { if (duckBus) duckBus.gain.setTargetAtTime(to, ac.currentTime, tau); }
export function duck(ms = 600, to = 0.45) {
  if (!ac || !song || ducks.size) return;
  const end = performance.now() + ms;
  if (end < duckEnd) return;
  duckEnd = end;
  applyDuck(to, 0.04);
  clearTimeout(duckTimer);
  duckTimer = setTimeout(() => { duckEnd = 0; if (!ducks.size) applyDuck(1, 0.35); }, ms);
}
export function duckWhile(key, on, to = 0.22) {
  if (on) ducks.add(key); else ducks.delete(key);
  if (ac) applyDuck(ducks.size ? to : 1, ducks.size ? 0.08 : 0.4);
}
export function holdAudio(key, on) {
  if (on) { holds.add(key); audioCtx(); } else holds.delete(key);
}

export function initAudio({ game = '', keys = [] } = {}) {
  songDir = game ? new URL(`../${game}/audio/`, import.meta.url) : null;
  preload = [...new Set([...UI_KEYS, ...keys.flat()])];
  if (unlocked) { preload.forEach(load); startMusic(); }
}

setInterval(() => {
  if (!ac || ac.state !== 'running' || holds.size || talking.size) return;
  if (document.hidden || (!song && performance.now() - used > 8000)) ac.suspend().catch(() => {});
}, 3000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) backAt = performance.now();
  if (!ac) return;
  if (document.hidden) { if (!holds.size) ac.suspend().catch(() => {}); } else if (unlocked && (song || musicVol > 0)) { ac.resume().catch(() => {}); startMusic(); }
});

const UI = {
  tap: () => hit(['click', 'pop2'], { vol: 0.3, rate: 1.1 }),
  rustle: () => hit('fan', { vol: 0.32, rate: 1.2 }),
  stamp: () => hit('stamp', { vol: 0.6 }),
  peel: () => hit('swish', { vol: 0.5 }),
  scribble: () => hit('scribble', { vol: 0.4 }),
  pop: () => hit(['pop1', 'cork'], { vol: 0.4 }),
  success: () => hit('success', { vol: 0.6, vary: 0 }),
  error: () => hit('buzzer', { vol: 0.3, rate: 0.85 }),
  denied: () => hit('click', { vol: 0.35, rate: 0.6, vary: 0 }),
  reveal: () => hit('reveal', { vol: 0.65, vary: 0 }),
};
const UI_KEYS = ['click', 'pop1', 'pop2', 'cork', 'fan', 'stamp', 'swish', 'success', 'buzzer', 'reveal'];
export function ui(k) { UI[k]?.(); }

export const audioStatus = () => ({ state: ac?.state || 'none', unlocked, music: !!song, hot: !!song?.hot, mood, heat, sfxVol, musicVol, voiceVol, talking: talking.size, loaded: [...bank].filter(([, p]) => p.buf).length, duck: duckBus?.gain.value });
export const masterNode = () => out;
export const mixNode = () => (audioCtx(), master);
export const musicNode = () => (audioCtx(), musicBus);
export const sfxNode = () => (audioCtx(), sfxBus);
