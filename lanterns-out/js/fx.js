import { hit, run, initAudio, ui, playVoice, loadVoice } from '../../shared/audio.js';
import { VER } from '../../shared/version.js';

const CARD = ['card1', 'card2', 'card3', 'card4'];
const WOOD = ['wood1', 'wood2', 'wood3'];
initAudio({ game: 'lanterns-out', keys: [CARD, WOOD, 'pageturn', 'scribble', 'stamp', 'waxseal', 'knock', 'latch', 'thud', 'subhit', 'gavel', 'sting', 'reveal', 'heart', 'turn', 'swish', 'soft1', 'soft2', 'creak', 'toll', 'clock', 'bigboom', 'win', 'lose', 'crowdwin', 'shuffle', 'whoosh', 'splash', 'night', 'foghorn', 'lampout', 'lapping', 'rowboat', 'boatbell', 'surge', 'lamplift', 'lampon'] });
export const sfx = {
  deal: () => { hit('foghorn', { vol: 0.5, vary: 0 }); hit('lapping', { vol: 0.35, at: 0.4 }); hit(CARD, { vol: 0.5, at: 1.2 }); },
  flip: () => { hit(CARD, { vol: 0.6 }); hit('swish', { vol: 0.3 }); },
  tap: () => hit(CARD, { vol: 0.26, rate: 1.15, cut: 0.12 }),
  pick: (pan) => hit(WOOD, { vol: 0.45, pan }),
  done: () => { hit('latch', { vol: 0.55 }); hit('soft1', { vol: 0.4, at: 0.1 }); },
  turn: () => hit('turn', { vol: 0.6, vary: 0 }),
  night: () => { hit('foghorn', { vol: 0.42, vary: 0 }); hit('lapping', { vol: 0.42, at: 0.8 }); hit('creak', { vol: 0.25, at: 2.2 }); },
  dawn: () => hit('boatbell', { vol: 0.55, vary: 0 }),
  lamp: () => { hit('lampout', { vol: 0.95, vary: 0 }); hit('subhit', { vol: 0.45, at: 0.25 }); hit('surge', { vol: 0.4, at: 0.35 }); },
  safe: () => hit('lampon', { vol: 0.5 }),
  council: () => { hit('toll', { vol: 0.4, vary: 0 }); hit('pageturn', { vol: 0.5, at: 0.5 }); },
  note: (pan) => { hit('pageturn', { vol: 0.5, pan }); hit('scribble', { vol: 0.35, at: 0.18, pan }); },
  claim: (pan) => hit('soft2', { vol: 0.45, pan }),
  whisper: () => hit('swish', { vol: 0.28 }),
  talk: (pan) => hit('soft2', { vol: 0.3, pan }),
  clerk: (yes) => { hit('stamp', { vol: 0.9, vary: 0 }); hit(yes ? 'sting' : 'waxseal', { vol: 0.6, at: 0.4, vary: 0 }); },
  accuse: () => { hit('knock', { vol: 0.85, vary: 0, duck: 1500, duckTo: 0.2 }); hit('heart', { vol: 0.45, at: 0.8 }); },
  vote: (yes) => { hit('lamplift', { vol: 0.6 }); if (!yes) hit('soft1', { vol: 0.3, at: 0.1 }); },
  sweep: (n, gap) => run(['lampon', 'soft1'], Math.min(14, n), gap, { vol: 0.34 }),
  verdict: (go) => hit(go ? 'gavel' : 'latch', { vol: 0.75, vary: 0 }),
  ferry: () => { hit('boatbell', { vol: 0.6, vary: 0 }); hit('rowboat', { vol: 0.6, at: 0.7 }); hit('lapping', { vol: 0.4, at: 1 }); hit('heart', { vol: 0.5, at: 2.4 }); hit('heart', { vol: 0.6, at: 3.3 }); },
  empty: () => { hit('rowboat', { vol: 0.5 }); hit('foghorn', { vol: 0.25, at: 0.7 }); },
  calm: () => { hit('foghorn', { vol: 0.45, vary: 0 }); hit('subhit', { vol: 0.3 }); },
  got: () => { hit('bigboom', { vol: 0.4 }); hit('reveal', { vol: 0.7, vary: 0 }); hit('splash', { vol: 0.6, at: 0.1 }); },
  turned: () => { hit('surge', { vol: 0.7, vary: 0 }); hit('sting', { vol: 0.65, at: 0.5, vary: 0 }); },
  tick: () => hit('clock', { vol: 0.5, cut: 0.5 }),
  win: () => { hit('win', { vol: 0.95, vary: 0 }); hit('crowdwin', { vol: 0.3, at: 0.7 }); },
  lose: () => { hit('lose', { vol: 0.7, vary: 0 }); hit('surge', { vol: 0.5, at: 0.3 }); },
  page: () => hit('pageturn', { vol: 0.6 }),
  ui,
};
export function buzz(p) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* unsupported */ } }

const url = (lang, k) => new URL(`../audio/${lang}/${k}.mp3${VER ? '?v=' + VER : ''}`, import.meta.url).href;
let now = null;
let queue = [];
let gap = 0;
export function hush() { queue = []; clearTimeout(gap); now?.stop(); now = null; }
export function tellStory(lang, keys, loud, onLine) {
  hush();
  queue = keys.slice();
  if (loud) keys.forEach((k) => loadVoice(url(lang, k)));
  const next = () => {
    const k = queue.shift();
    if (!k) { now = null; return; }
    onLine?.(k);
    if (!loud) { gap = setTimeout(next, 5000); return; }
    const v = playVoice(url(lang, k), { duckTo: 0.3 });
    now = v;
    v.done.then((ok) => { if (now === v) gap = setTimeout(next, ok ? 250 : 4500); });
  };
  next();
}
