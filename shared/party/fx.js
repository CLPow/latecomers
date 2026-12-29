import { GAME } from './game.js';
import { hit, run, initAudio, duckWhile, getVoiceVolume, ui } from '../audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../audio.js';

initAudio({ game: GAME.folder, keys: ['turn', 'tick', 'stamp', 'pop1', 'pop2', 'drumroll', 'reveal', 'success', 'buzzer', 'bigboom', 'boomtoy', 'ratchet', 'win', 'night', 'howl', 'day', 'rooster', 'scribble', 'slam', 'woosh2', 'deal1', 'deal2', 'deal3', 'magic', 'thud', 'hiss', 'fan', 'flick', 'dice1', 'dice2', 'gavel', 'sting', 'lose', 'place', 'swish', 'laugh1', 'heart', 'toll', 'whoosh', 'subhit', 'clink'] });

let narrateOn = true;
try { narrateOn = localStorage.getItem('hft-narrate') !== '0'; } catch { /* storage unavailable */ }

export const getNarrate = () => narrateOn;
export function setNarrate(on) {
  narrateOn = !!on;
  try { localStorage.setItem('hft-narrate', on ? '1' : '0'); } catch { /* storage unavailable */ }
  if (!on) try { speechSynthesis.cancel(); } catch { /* unsupported */ }
}

const SOUNDS = {
  tap: () => ui('tap'),
  turn: () => hit('turn', { vol: 0.6, vary: 0, duck: 700 }),
  tick: () => hit('tick', { vol: 0.4 }),
  vote: () => { hit('stamp', { vol: 0.6 }); hit('pop2', { vol: 0.25 }); },
  reveal: () => { hit('drumroll', { vol: 0.4, cut: 0.7 }); hit('reveal', { vol: 0.75, vary: 0, at: 0.5, duck: 1800 }); },
  good: () => { hit('success', { vol: 0.6, vary: 0 }); hit('clink', { vol: 0.35, at: 0.06 }); },
  bad: () => { hit('buzzer', { vol: 0.35, rate: 0.75 }); hit('subhit', { vol: 0.45 }); },
  boom: () => { hit('bigboom', { vol: 1, duck: 2600, duckTo: 0.08 }); hit('boomtoy', { vol: 0.6 }); hit('subhit', { vol: 0.8, at: 0.04 }); },
  spin: () => { let at = 0; for (let i = 0; i < 18; i++) { hit('ratchet', { vol: 0.4, cut: 0.07, rate: 1.1, at, max: 18 }); at += 0.05 + i * 0.011; } },
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('subhit', { vol: 0.5 }); hit('clink', { vol: 0.35, at: 1.4 }); },
  night: () => { hit('night', { vol: 0.7, vary: 0, duck: 3600, duckTo: 0.12 }); hit('subhit', { vol: 0.6, at: 0.15 }); hit('howl', { vol: 0.4, at: 1.5 }); },
  nightStep: () => { hit('heart', { vol: 0.5, vary: 0 }); hit('heart', { vol: 0.4, vary: 0, at: 1.05 }); },
  day: () => { hit('toll', { vol: 0.6, vary: 0, duck: 3000, duckTo: 0.18 }); hit('day', { vol: 0.4, vary: 0, at: 0.4 }); hit('rooster', { vol: 0.3, at: 1.3 }); },
  draw: () => hit('scribble', { vol: 0.3 }),
  pop: () => ui('pop'),
  deal: (n = 6) => run(['deal1', 'deal2', 'deal3'], Math.min(n, 12), 0.055, { vol: 0.35 }),
  ready: () => hit('pop1', { vol: 0.3 }),
  turnOther: () => hit('swish', { vol: 0.22 }),
  ballot: () => hit('stamp', { vol: 0.38, max: 6 }),
  count: () => hit('place', { vol: 0.35, max: 8 }),
  tie: () => { hit('sting', { vol: 0.6 }); hit('subhit', { vol: 0.5 }); },
  out: () => { hit('gavel', { vol: 0.85 }); hit('slam', { vol: 0.55 }); hit('subhit', { vol: 0.6, at: 0.08 }); },
  caught: () => { hit('gavel', { vol: 0.8 }); hit('success', { vol: 0.5, vary: 0, at: 0.25 }); hit('laugh1', { vol: 0.35, at: 0.7 }); },
  wrong: () => { hit('gavel', { vol: 0.75 }); hit('lose', { vol: 0.5, vary: 0, at: 0.2 }); },
  bubble: () => hit('pop2', { vol: 0.3 }),
  toss: () => hit('flick', { vol: 0.35 }),
  clank: (v = 0) => { hit('thud', { vol: 0.5, rate: 1 + v * 0.3 }); hit('hiss', { vol: 0.12 + v * 0.35, cut: 0.6 }); },
  card: () => { hit('whoosh', { vol: 0.4 }); hit('fan', { vol: 0.3, at: 0.06 }); },
  flip: () => { hit('deal2', { vol: 0.55 }); hit('subhit', { vol: 0.35, at: 0.06 }); },
  land: () => { hit('reveal', { vol: 0.65, vary: 0, duck: 1500 }); hit('thud', { vol: 0.5 }); },
  guessed: () => { hit('success', { vol: 0.5, vary: 0 }); hit('clink', { vol: 0.3, at: 0.05 }); },
  near: () => hit('heart', { vol: 0.6, vary: 0 }),
  match: () => { hit('subhit', { vol: 0.5 }); hit('magic', { vol: 0.5, at: 0.1 }); },
  dice: () => { hit('dice1', { vol: 0.55 }); hit('dice2', { vol: 0.4, at: 0.12 }); },
  death: () => { hit('toll', { vol: 0.55, vary: 0 }); hit('subhit', { vol: 0.6, at: 0.5 }); hit('woosh2', { vol: 0.4, at: 0.52 }); hit('woosh2', { vol: 0.4, at: 0.68, rate: 0.9 }); hit('woosh2', { vol: 0.45, at: 0.84, rate: 0.8 }); },
  shot: () => { hit('bigboom', { vol: 0.8, rate: 1.15, duck: 2400, duckTo: 0.05, cut: 1.1 }); hit('thud', { vol: 0.7, at: 0.05 }); hit('toll', { vol: 0.3, at: 0.9 }); },
  howl: () => hit('howl', { vol: 0.6 }),
  cock: () => { hit('toll', { vol: 0.5, vary: 0 }); hit('rooster', { vol: 0.35, at: 0.9 }); },
  star: () => hit('clink', { vol: 0.4 }),
  heart: (n = 3) => run(['heart'], n, 0.95, { vol: 0.5, vary: 0 }),
  slam: () => { hit('slam', { vol: 0.8 }); hit('whoosh', { vol: 0.4 }); },
};

export function sfx(k, v) { SOUNDS[k]?.(v); }

export function buzz(ms = 30) {
  try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); } catch { /* unsupported */ }
}

let voices = null;
function pickVoice(lang) {
  try {
    voices = voices && voices.length ? voices : speechSynthesis.getVoices();
    const want = lang === 'en' ? /^en/i : /^zh|cmn/i;
    return voices.find((v) => want.test(v.lang) && /CN|Hans|Mandarin/i.test(v.lang + v.name)) || voices.find((v) => want.test(v.lang)) || null;
  } catch { return null; }
}

export function narrate(text, lang) {
  if (!narrateOn || !text || !('speechSynthesis' in window)) return Promise.resolve();
  return new Promise((ok) => { try {
    speechSynthesis.cancel();
    setTimeout(ok, 12000);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-GB' : 'zh-CN';
    const v = pickVoice(lang);
    if (!v && speechSynthesis.getVoices().length) { ok(); return; }
    if (v) u.voice = v;
    u.rate = lang === 'en' ? 0.98 : 0.95;
    u.volume = getVoiceVolume();
    u.onstart = () => duckWhile('tts', true);
    u.onend = u.onerror = () => { duckWhile('tts', false); ok(); };
    speechSynthesis.speak(u);
  } catch { ok(); } });
}
