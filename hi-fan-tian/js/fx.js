import { hit, run, initAudio, duckWhile, ui } from '../../shared/audio.js';
export { unlockAudio, audioCtx, holdAudio, getSfxVolume, setSfxVolume } from '../../shared/audio.js';

initAudio({ game: 'hi-fan-tian', keys: ['turn', 'tick', 'stamp', 'pop1', 'pop2', 'drumroll', 'reveal', 'success', 'glitter', 'buzzer', 'boing', 'bigboom', 'boomtoy', 'ratchet', 'win', 'crowdwin', 'party', 'night', 'howl', 'day', 'rooster', 'scribble', 'slam', 'woosh1', 'woosh2', 'deal1', 'deal2', 'deal3', 'bell', 'magic', 'thud', 'zap', 'sparkle', 'hiss', 'fan', 'flick', 'crowdlaugh', 'dice1', 'dice2', 'gavel', 'sting', 'glass', 'lose', 'place', 'swish', 'jail', 'laugh1'] });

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
  good: () => { hit('success', { vol: 0.65, vary: 0 }); hit('glitter', { vol: 0.35 }); },
  bad: () => { hit('buzzer', { vol: 0.45, rate: 0.8 }); hit('boing', { vol: 0.35, at: 0.1 }); },
  boom: () => { hit('bigboom', { vol: 1, duck: 2400, duckTo: 0.1 }); hit('boomtoy', { vol: 0.6 }); },
  spin: () => { let at = 0; for (let i = 0; i < 18; i++) { hit('ratchet', { vol: 0.4, cut: 0.07, rate: 1.6, at, max: 18 }); at += 0.05 + i * 0.011; } },
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.5, at: 0.7 }); hit('party', { vol: 0.3, at: 1.5 }); },
  night: () => { hit('night', { vol: 0.65, vary: 0, duck: 3000, duckTo: 0.2 }); hit('howl', { vol: 0.35, at: 0.5 }); },
  nightStep: () => hit('bell', { vol: 0.16, rate: 0.7, vary: 0 }),
  day: () => { hit('day', { vol: 0.65, vary: 0, duck: 2200, duckTo: 0.25 }); hit('rooster', { vol: 0.35, at: 0.25 }); },
  draw: () => hit('scribble', { vol: 0.3 }),
  pop: () => ui('pop'),
  deal: (n = 6) => run(['deal1', 'deal2', 'deal3'], Math.min(n, 12), 0.055, { vol: 0.35 }),
  ready: () => hit('pop1', { vol: 0.3 }),
  turnOther: () => hit('swish', { vol: 0.22 }),
  ballot: () => hit('stamp', { vol: 0.38, max: 6 }),
  count: () => hit('place', { vol: 0.35, max: 8 }),
  tie: () => { hit('sting', { vol: 0.55 }); hit('zap', { vol: 0.4, at: 0.1 }); },
  out: () => { hit('gavel', { vol: 0.8 }); hit('slam', { vol: 0.55 }); hit('glass', { vol: 0.25, at: 0.08 }); },
  caught: () => { hit('gavel', { vol: 0.75 }); hit('success', { vol: 0.6, vary: 0, at: 0.2 }); hit('crowdlaugh', { vol: 0.3, at: 0.4 }); },
  wrong: () => { hit('gavel', { vol: 0.75 }); hit('lose', { vol: 0.5, vary: 0, at: 0.2 }); },
  bubble: () => hit('pop2', { vol: 0.3 }),
  toss: () => hit('flick', { vol: 0.35 }),
  clank: (v = 0) => { hit('thud', { vol: 0.5, rate: 1 + v * 0.3 }); hit('hiss', { vol: 0.12 + v * 0.35, cut: 0.6 }); },
  card: () => { hit('woosh2', { vol: 0.4 }); hit('fan', { vol: 0.35, at: 0.05 }); },
  flip: () => { hit('deal2', { vol: 0.5 }); hit('magic', { vol: 0.35, at: 0.08 }); },
  land: () => { hit('reveal', { vol: 0.7, vary: 0, duck: 1500 }); hit('sparkle', { vol: 0.4, at: 0.1 }); },
  guessed: () => { hit('success', { vol: 0.5, vary: 0 }); hit('sparkle', { vol: 0.35, at: 0.05 }); },
  near: () => hit('boing', { vol: 0.35 }),
  match: () => { hit('zap', { vol: 0.6 }); hit('magic', { vol: 0.5, at: 0.12 }); hit('glitter', { vol: 0.35, at: 0.25 }); },
  dice: () => { hit('dice1', { vol: 0.55 }); hit('dice2', { vol: 0.4, at: 0.12 }); },
  death: () => { hit('bell', { vol: 0.5, rate: 0.6, vary: 0 }); hit('thud', { vol: 0.6 }); },
  shot: () => { hit('woosh1', { vol: 0.5 }); hit('thud', { vol: 0.7, at: 0.22 }); },
  howl: () => hit('howl', { vol: 0.6 }),
  cock: () => hit('rooster', { vol: 0.4 }),
  star: () => hit('glitter', { vol: 0.45 }),
  slam: () => { hit('slam', { vol: 0.8 }); hit('woosh1', { vol: 0.35 }); },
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
  if (!narrateOn || !text || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-GB' : 'zh-CN';
    const v = pickVoice(lang);
    if (!v && speechSynthesis.getVoices().length) return;
    if (v) u.voice = v;
    u.rate = lang === 'en' ? 0.98 : 0.95;
    u.volume = 1;
    u.onstart = () => duckWhile('tts', true);
    u.onend = u.onerror = () => duckWhile('tts', false);
    speechSynthesis.speak(u);
  } catch { /* unsupported */ }
}
