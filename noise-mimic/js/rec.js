import { audioCtx, duckWhile, holdAudio, mixNode } from '../../shared/audio.js';
import { hushCall } from '../../shared/voice.js';
import { resample, tidy, decode, silly, peaks, RATE, MAX_MS } from './codec.js';
import { SOUNDS } from './sounds.js';

const V = new URL(import.meta.url).search;
const SFX = new URL('../../shared/sfx/', import.meta.url);
const refs = new Map();
const cache = new Map();
let stream = null;
let on = null;

export const canRecord = () => !!navigator.mediaDevices?.getUserMedia;
export function ref(id) {
  if (refs.has(id)) return refs.get(id);
  const x = SOUNDS.find((y) => y.id === id);
  const c = audioCtx();
  const p = (x.y ? Promise.resolve(x.y()) : fetch(new URL(`${x.f}.mp3${V}`, SFX)).then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { c.decodeAudioData(b, ok, no)?.catch?.(() => {}); })).then((b) => resample(b.getChannelData(0), b.sampleRate)))
    .then((f) => { const g = tidy(f.length > (RATE * MAX_MS) / 1000 ? f.slice(0, (RATE * MAX_MS) / 1000) : f) || f; return { f: g, p: peaks(g), ms: (g.length / RATE) * 1000 }; })
    .catch(() => { refs.delete(id); return null; });
  refs.set(id, p);
  return p;
}
export async function take(x, sound, blobs) {
  if (cache.has(x.id)) return cache.get(x.id);
  let f = null;
  if (x.bot) { const r = await ref(sound); if (r) { f = silly(r.f, x.bot); if (f.length > (x.ms * RATE) / 1000) f = f.slice(0, Math.round((x.ms * RATE) / 1000)); } } else if (blobs.has(x.id)) { try { f = decode(blobs.get(x.id)); } catch { f = null; } }
  if (!f) return null;
  const v = { f, p: peaks(f), ms: (f.length / RATE) * 1000 };
  cache.set(x.id, v);
  if (cache.size > 90) cache.delete(cache.keys().next().value);
  return v;
}

const playing = new Set();
export function sound(f, { vol = 1, at = 0, pan = 0, onEnd } = {}) {
  const c = audioCtx();
  if (!c || !f?.length) return 0;
  const b = c.createBuffer(1, f.length, RATE);
  b.getChannelData(0).set(f);
  const s = c.createBufferSource();
  s.buffer = b;
  const g = c.createGain();
  g.gain.value = vol;
  let n = s.connect(g);
  if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); }
  n.connect(mixNode());
  playing.add(s);
  s.onended = () => { playing.delete(s); onEnd?.(); };
  s.start(c.currentTime + at);
  return (f.length / RATE) * 1000;
}
export function quiet() { for (const s of playing) { s.onended = null; try { s.stop(); } catch { /* not started */ } } playing.clear(); }
export const stageAudio = (v) => { duckWhile('nm', v, 0.0001); holdAudio('nm', v); if (!v) { quiet(); release(); } };

export function release() {
  cancel();
  stream?.getTracks().forEach((x) => x.stop());
  stream = null;
}
export const busy = () => !!on;
export function cancel() { if (on) on.stop(true); }

const WORK = 'class NmCap extends AudioWorkletProcessor { process(i) { const c = i[0] && i[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; } } registerProcessor("nm-cap", NmCap);';
let ready = null;
export async function record({ onLevel, onStart }) {
  if (on) return null;
  const c = audioCtx();
  let dead = false;
  on = { stop: () => { dead = true; } };
  try {
    if (!stream?.getAudioTracks().some((x) => x.readyState === 'live')) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } });
  } catch (e) { on = null; throw e; }
  if (dead) { on = null; release(); return null; }
  quiet();
  hushCall(true);
  if (c.state !== 'running') await c.resume().catch(() => {});
  const src = c.createMediaStreamSource(stream);
  let node;
  const sink = c.createGain();
  sink.gain.value = 0;
  const want = Math.round((c.sampleRate * MAX_MS) / 1000);
  const buf = new Float32Array(want);
  let n = -Math.round(c.sampleRate * 0.12);
  return new Promise((done) => {
    let over = false;
    let guard = 0;
    const end = (bad) => {
      if (over) return;
      over = true;
      clearTimeout(guard);
      on = null;
      hushCall(false);
      try { src.disconnect(); node?.disconnect(); sink.disconnect(); } catch { /* already gone */ }
      done(bad ? null : tidy(resample(buf.subarray(0, Math.max(0, n)), c.sampleRate)));
    };
    on = { stop: end };
    const feed = (d) => {
      if (over) return;
      let e = 0;
      for (let i = 0; i < d.length; i++) { if (n >= 0 && n < want) buf[n] = d[i]; n++; e += d[i] * d[i]; }
      onLevel?.(Math.sqrt(e / d.length), Math.max(0, n / want));
      if (n >= want) end();
    };
    const old = () => { node = c.createScriptProcessor(1024, 1, 1); node.onaudioprocess = (e) => feed(e.inputBuffer.getChannelData(0)); link(); };
    const link = () => { if (over) return; src.connect(node); node.connect(sink); sink.connect(c.destination); onStart?.(); };
    guard = setTimeout(() => end(), MAX_MS + 2500);
    if (!c.audioWorklet) { old(); return; }
    ready ||= c.audioWorklet.addModule(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })));
    ready.then(() => { node = new AudioWorkletNode(c, 'nm-cap'); node.port.onmessage = (e) => feed(e.data); link(); }).catch(old);
  });
}
export const stopNow = () => on?.stop(false);
