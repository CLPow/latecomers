import { audioCtx, mixNode, musicNode, sfxNode, playVoice, loadVoice, setMood, duckWhile } from '../../shared/audio.js';

const V = new URL(import.meta.url).search;
const bufs = new Map();
const S = { id: '', lang: 'en', sheet: null, on: true, amb: null, mus: null, bed: null, bedKey: '', song: null, songKey: '', live: new Map(), voice: null, vid: 0, spotAt: 0, spotKey: '', place: '', tension: 0, songAt: 0 };
const store = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : Number(v); } catch { return d; } };
let ambVol = store('lc-amb', 0.8);
const sq = (v) => v * v;

export const ambience = () => ambVol;
export function setAmbience(v) {
  ambVol = Math.max(0, Math.min(1, Number(v) || 0));
  try { localStorage.setItem('lc-amb', String(ambVol)); } catch { /* storage unavailable */ }
  level();
}
const url = (path) => new URL(`../cases/${S.id}/${path}${V}`, import.meta.url).href;
function graph() {
  const ac = audioCtx();
  if (!ac || S.amb) return ac;
  S.amb = ac.createGain();
  S.tone = ac.createBiquadFilter();
  S.tone.type = 'lowpass';
  S.tone.frequency.value = 16000;
  S.amb.connect(S.tone).connect(mixNode());
  S.mus = ac.createGain();
  S.mus.connect(musicNode());
  level();
  return ac;
}
function level() {
  const ac = S.amb && audioCtx();
  if (!ac) return;
  const talk = S.voice ? 0.5 : 1;
  S.amb.gain.setTargetAtTime(sq(ambVol) * talk, ac.currentTime, S.voice ? 0.12 : 0.5);
  S.mus.gain.setTargetAtTime((0.55 + S.tension * 0.09) * (S.voice ? 0.4 : 1), ac.currentTime, S.voice ? 0.12 : 0.7);
}
function buf(path) {
  const u = url(path);
  if (bufs.has(u)) return bufs.get(u);
  const ac = audioCtx();
  if (!ac) return Promise.resolve(null);
  const p = fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { ac.decodeAudioData(b, ok, no)?.catch?.(() => {}); })).catch(() => { bufs.delete(u); return null; });
  bufs.set(u, p);
  if (bufs.size > 50) bufs.delete(bufs.keys().next().value);
  return p;
}
function fadeOut(x, tau = 0.4) {
  if (!x) return;
  const ac = audioCtx();
  x.dead = true;
  if (!x.src) { x.end?.(); return; }
  x.g.gain.cancelScheduledValues(ac.currentTime);
  x.g.gain.setTargetAtTime(0, ac.currentTime, tau);
  try { x.src.stop(ac.currentTime + tau * 6); } catch { /* already stopped */ }
}
function start(path, out, { vol = 1, loop = false, tau = 0, at = 0, pan = 0 } = {}) {
  const ac = graph();
  const x = { dead: false };
  if (!ac) return x;
  buf(path).then((b) => {
    if (x.dead) return;
    if (!b || document.hidden) { x.dead = true; x.end?.(); return; }
    x.src = ac.createBufferSource();
    x.src.buffer = b;
    x.src.loop = !!loop;
    if (loop) { x.src.loopStart = 0.3; x.src.loopEnd = 0.3 + loop; }
    x.g = ac.createGain();
    if (tau) { x.g.gain.value = 0; x.g.gain.setTargetAtTime(vol, ac.currentTime, tau); } else x.g.gain.value = vol;
    let n = x.src.connect(x.g);
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n = n.connect(p); }
    n.connect(out);
    x.src.onended = () => { x.dead = true; x.end?.(); };
    x.src.start(ac.currentTime + at);
  });
  return x;
}

export async function openCase(id, lang) {
  S.lang = lang;
  if (S.id === id && S.sheet) return S.sheet;
  closeCase();
  S.id = id;
  setMood('off');
  try { S.sheet = await fetch(url('sound.json')).then((r) => (r.ok ? r.json() : null)); } catch { S.sheet = null; }
  if (S.id === id && S.want) { const w = S.want; S.want = null; setPlace(...w); }
  return S.sheet;
}
export function closeCase() {
  hush();
  fadeOut(S.bed, 0.6);
  fadeOut(S.song, 0.6);
  S.live.forEach((x) => fadeOut(x, 0.3));
  S.live.clear();
  Object.assign(S, { id: '', sheet: null, bed: null, bedKey: '', song: null, songKey: '', place: '', want: null });
}
export function speaker(on) {
  if (S.on === on) return;
  S.on = on;
  if (!on) { hush(); fadeOut(S.bed); fadeOut(S.song); S.live.forEach((x) => fadeOut(x, 0.2)); S.live.clear(); Object.assign(S, { bed: null, bedKey: '', song: null, songKey: '' }); }
}
export const speakerOn = () => S.on;

export function setPlace(place, { music = '', tension = 0, act = '', line = '' } = {}) {
  if (S.id && !S.sheet) { S.want = [place, { music, tension, act, line }]; return; }
  S.tension = tension;
  place = S.sheet?.lines?.[line] || place;
  if (S.sheet?.places[`${place}@${act}`]) place = `${place}@${act}`;
  S.place = place;
  if (!S.on || !S.sheet) return;
  const ac = graph();
  if (!ac) return;
  const pl = S.sheet.places[place];
  const key = pl?.bed || '';
  if (key !== S.bedKey) { fadeOut(S.bed, 0.7); S.bedKey = key; S.bed = key ? start(`s/${key}.mp3`, S.amb, { vol: pl.vol ?? 1, loop: S.sheet.loops[key], tau: 0.9 }) : null; }
  if (music !== S.songKey) { fadeOut(S.song, 0.8); S.songKey = music; S.song = null; S.songAt = performance.now() + (music === 'reveal' || music === 'vote' ? 0 : 2500); }
  level();
}
export function cue(id, { vol = 1, solo = false } = {}) {
  if ((!S.on && !solo) || !S.sheet) return;
  const ac = graph();
  const c = S.sheet.cues[id];
  if (!ac || !c) return;
  for (const k of c.stops || []) { fadeOut(S.live.get(k), 0.06); S.live.delete(k); }
  if (c.cut) { fadeOut(S.bed, c.cut); fadeOut(S.song, 0.2); S.bed = null; S.bedKey = 'cut'; S.song = null; S.songAt = Infinity; }
  for (const [k, at] of [[id, 0], ...Object.entries(c.with || {})]) {
    const o = S.sheet.cues[k] || c;
    const x = start(`s/${k}.mp3`, sfxNode(), { vol: (o.vol ?? 1) * vol, at });
    S.live.set(k, x);
    x.end = () => { if (S.live.get(k) === x) S.live.delete(k); };
    if (o.long) { duckWhile('case-cue', true, 0.12); const e = x.end; x.end = () => { e(); duckWhile('case-cue', false); }; }
  }
}
export const cueLead = (id) => S.sheet?.cues[id]?.lead ?? 450;
export const cueAfter = (id) => !!S.sheet?.cues[id]?.after;
export function preload(ids = [], cues = []) {
  if (!S.on || !S.sheet) return;
  ids.forEach((i) => loadVoice(url(`${S.lang}/${i}.mp3`)));
  cues.forEach((c) => { const o = S.sheet.cues[c]; if (o) { buf(`s/${c}.mp3`); Object.keys(o.with || {}).forEach((k) => buf(`s/${k}.mp3`)); } });
}
export function hush() { S.vid++; S.voice?.stop(); S.voice = null; level(); }
export function speak(id, { delay = 0, solo = false } = {}) {
  hush();
  if ((!S.on && !solo) || !S.id) return Promise.resolve(false);
  const my = ++S.vid;
  return new Promise((ok) => setTimeout(() => {
    if (my !== S.vid || !S.id) { ok(false); return; }
    const v = playVoice(url(`${S.lang}/${id}.mp3`), { duckTo: 0.8, vol: 0.8 });
    S.voice = v;
    level();
    v.done.then((r) => { if (S.voice === v) { S.voice = null; level(); } ok(r); });
  }, delay));
}

let quietSince = performance.now();
export const stir = () => { quietSince = performance.now(); };
setInterval(() => {
  if (!S.sheet || !S.on || document.hidden) return;
  graph();
  const now = performance.now();
  if (S.voice) { quietSince = now; return; }
  if (S.songKey && !S.song && now > S.songAt) {
    const m = S.sheet.music[S.songKey];
    if (m) { S.song = start(`m/${S.songKey}.mp3`, S.mus, { vol: m.vol ?? 1, tau: 0.3 }); const x = S.song; x.end = () => { if (S.song === x) { S.song = null; S.songAt = performance.now() + (m.gap ?? 26) * 1000; } }; } else S.songAt = Infinity;
  }
  const pl = S.sheet.places[S.place];
  const key = `${S.place}`;
  if (key !== S.spotKey) { S.spotKey = key; S.spotAt = now + 14000 + Math.random() * 14000; }
  if (pl?.spots?.length && S.quiet && now > S.spotAt && now - quietSince > (S.quiet === 'talk' ? 20000 : 6000)) {
    S.spotAt = now + (S.quiet === 'talk' ? 60000 : 38000) + Math.random() * 30000;
    const pool = pl.spots.filter((x) => x !== S.lastSpot);
    S.lastSpot = pool[Math.floor(Math.random() * pool.length)] || pl.spots[0];
    start(`s/${S.lastSpot}.mp3`, S.amb, { vol: S.quiet === 'talk' ? 0.45 : 0.8, pan: Math.random() * 1.2 - 0.6 });
  }
}, 500);
export function quietPhase(k) { S.quiet = k; }
export const caseAudio = () => ({ ...S, sheet: !!S.sheet, amb: S.amb?.gain.value, musGain: S.mus?.gain.value, live: [...S.live.keys()], bed: S.bedKey, bedOn: !!S.bed?.src, song: S.songKey, songOn: !!S.song?.src, voice: !!S.voice });
