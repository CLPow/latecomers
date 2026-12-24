import { getNarrate, narrate as ttsNarrate } from './fx.js';
import { loadVoice, playVoice } from '../../shared/audio.js';

const MAX_WAIT = 5;
let lines = [];
let busy = false;
let playing = null;
let gen = 0;
let subEl = null;
let subTimer = 0;

const clip = (lang, key) => `audio/${lang}/${key}.mp3`;
const readMs = (s) => Math.max(1800, Math.min(5000, s.length * (/[一-鿿]/.test(s) ? 150 : 55)));

export function preload(lang, keys) {
  if (getNarrate()) for (const k of keys) loadVoice(clip(lang, k));
}

function hideSub(ms) {
  clearTimeout(subTimer);
  subTimer = setTimeout(() => subEl?.classList.remove('on'), ms);
}

function showSub(text) {
  if (!subEl) {
    subEl = document.createElement('div');
    subEl.className = 'narr-sub';
    subEl.setAttribute('role', 'status');
    document.body.appendChild(subEl);
  }
  subEl.textContent = text;
  subEl.classList.add('on');
  clearTimeout(subTimer);
}

async function speak(line, g) {
  const words = line.sub || line.text || '';
  const from = Date.now();
  if (words) showSub(words);
  if (line.voice && getNarrate()) {
    if (line.seq?.length) {
      for (const k of line.seq) {
        if (g !== gen) return;
        playing = playVoice(clip(line.lang, k));
        await playing.done;
      }
      playing = null;
    } else if (words) await ttsNarrate(words, line.lang);
  }
  const left = readMs(words) - (Date.now() - from);
  if (g === gen && words && left > 0) await new Promise((ok) => setTimeout(ok, left));
}

async function run() {
  if (busy) return;
  busy = true;
  const g = gen;
  while (g === gen && lines.length) await speak(lines.shift(), g);
  if (g !== gen) return;
  busy = false;
  hideSub(1200);
}

export function stop() {
  gen++;
  lines = [];
  busy = false;
  playing?.stop();
  playing = null;
  hideSub(0);
  try { speechSynthesis.cancel(); } catch { /* unsupported */ }
}

export function say({ seq, text, sub, soft }, lang, { voice = true } = {}) {
  if (!seq?.length && !text && !sub) return;
  lines = lines.filter((x) => !x.soft);
  if (lines.length >= MAX_WAIT) lines.shift();
  lines.push({ seq, text, sub, soft, lang, voice });
  if (voice && getNarrate()) for (const k of seq || []) loadVoice(clip(lang, k));
  run();
}

export const seat = (n) => `n${n}`;
