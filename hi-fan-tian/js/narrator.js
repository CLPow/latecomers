import { getNarrate, narrate as ttsNarrate } from './fx.js';
import { loadVoice, playVoice } from '../../shared/audio.js';

let queue = [];
let playing = null;
let gen = 0;
let subEl = null;
let subTimer = 0;

const clip = (lang, key) => `audio/${lang}/${key}.mp3`;

export function preload(lang, keys) {
  if (getNarrate()) for (const k of keys) loadVoice(clip(lang, k));
}

function showSub(text) {
  if (!subEl) {
    subEl = document.createElement('div');
    subEl.className = 'narr-sub';
    document.body.appendChild(subEl);
  }
  subEl.textContent = text;
  subEl.classList.add('on');
  clearTimeout(subTimer);
  subTimer = setTimeout(() => subEl.classList.remove('on'), Math.max(2600, text.length * 160));
}

function next(g) {
  if (g !== gen) return;
  const url = queue.shift();
  playing = url ? playVoice(url) : null;
  playing?.done.then(() => next(g));
}

export function stop() {
  gen++;
  queue = [];
  playing?.stop();
  playing = null;
  try { speechSynthesis.cancel(); } catch { /* unsupported */ }
}

export function say({ seq, text, sub }, lang, { voice = true } = {}) {
  if (sub || text) showSub(sub || text);
  if (!voice || !getNarrate()) return;
  stop();
  const g = gen;
  if (seq && seq.length) {
    queue = seq.map((k) => clip(lang, k));
    queue.forEach(loadVoice);
    next(g);
  } else if (text) ttsNarrate(text, lang);
}

export const seat = (n) => `n${n}`;
