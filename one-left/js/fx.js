import { ui, uiVolume, setUiVolume } from '../../shared/paper.js';

let actx = null;
let bus = null;
let lastUse = 0;

export const getSfxVolume = () => uiVolume();
export function setSfxVolume(v) {
  setUiVolume(v);
  if (bus) bus.gain.value = uiVolume();
}

function ctx() {
  if (!actx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    actx = new C();
    bus = actx.createGain();
    bus.gain.value = uiVolume();
    bus.connect(actx.destination);
  }
  lastUse = performance.now();
  if (actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
export const unlockAudio = () => ctx();

setInterval(() => {
  if (actx && actx.state === 'running' && (document.hidden || performance.now() - lastUse > 8000)) actx.suspend().catch(() => {});
}, 3000);

function tone(f, dur = 0.12, { type = 'sine', v = 0.1, when = 0, slide = 0 } = {}) {
  if (!uiVolume()) return;
  const a = ctx();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur = 0.2, { v = 0.08, when = 0, hp = 800 } = {}) {
  if (!uiVolume()) return;
  const a = ctx();
  if (!a) return;
  const n = Math.floor(a.sampleRate * dur);
  const b = a.createBuffer(1, n, a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource();
  src.buffer = b;
  const f = a.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = a.createGain();
  g.gain.value = v;
  src.connect(f).connect(g).connect(bus);
  src.start(a.currentTime + when);
}

export const sfx = {
  tap: () => ui('tap'),
  deal: () => ui('rustle'),
  play: () => { ui('stamp'); },
  draw: () => { ui('rustle'); },
  wild: () => { [523, 659, 784, 988].forEach((f, i) => tone(f, 0.12, { type: 'triangle', v: 0.05, when: i * 0.05 })); },
  skip: () => { tone(330, 0.14, { type: 'square', v: 0.03 }); tone(220, 0.18, { type: 'square', v: 0.03, when: 0.08 }); },
  rev: () => { tone(400, 0.22, { type: 'triangle', v: 0.05, slide: 300 }); tone(700, 0.22, { type: 'triangle', v: 0.04, slide: -300, when: 0.12 }); },
  stack: (n = 2) => { tone(110 + n * 12, 0.25, { type: 'sawtooth', v: 0.05, slide: -40 }); noise(0.15, { v: 0.05, hp: 200 }); },
  take: () => { ui('peel'); tone(260, 0.2, { type: 'triangle', v: 0.05, slide: -120 }); },
  one: () => { ui('success'); [880, 1175, 1568].forEach((f, i) => tone(f, 0.14, { type: 'square', v: 0.035, when: i * 0.07 })); },
  caught: () => { ui('error'); tone(180, 0.3, { type: 'sawtooth', v: 0.05 }); },
  flip: () => { noise(0.45, { v: 0.09, hp: 1200 }); tone(200, 0.5, { type: 'sine', v: 0.05, slide: 600 }); },
  click: () => tone(1800, 0.04, { type: 'square', v: 0.04 }),
  boom: () => { noise(0.5, { v: 0.16, hp: 90 }); tone(90, 0.4, { type: 'sine', v: 0.12, slide: -50 }); },
  tick: () => tone(2400, 0.02, { type: 'square', v: 0.02 }),
  turn: () => ui('success'),
  win: () => { ui('reveal'); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.26, { type: 'triangle', v: 0.06, when: 0.25 + i * 0.11 })); },
  bad: () => ui('error'),
  pop: () => ui('pop'),
  sheet: () => ui('rustle'),
};

export function buzz(p) { try { navigator.vibrate?.(p); } catch { /* unsupported */ } }
