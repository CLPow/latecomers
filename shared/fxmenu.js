import { t } from './i18n.js';
import { sheet } from './paper.js';
import { getSfxVolume, setSfxVolume, getMusicVolume, setMusicVolume, getVoiceVolume, setVoiceVolume, ui, unlockAudio } from './audio.js';
import { initQuality, qualityPicker, qualityCards, qualityAsked, setQualityMode, qualityMode } from './perf.js';
import { initStage } from './stage.js';
import { ic, iconize } from './icons.js';

const pct = (v) => Math.round(v * 100);
const VOL_IC = { music: 'music', sfx: 'sound', voice: 'mic' };
const slider = (k, v) => `<label class="lc-vol"><span>${ic(VOL_IC[k])}${t('q_' + k)}</span><input type="range" min="0" max="100" step="5" value="${pct(v)}" data-lcvol="${k}" style="--v:${pct(v)}%"><b>${pct(v)}</b></label>`;
export const soundRows = () => slider('music', getMusicVolume()) + slider('sfx', getSfxVolume()) + slider('voice', getVoiceVolume());
export const fxSettings = () => `<div class="lc-fxset">${soundRows()}${qualityPicker()}</div>`;

document.addEventListener('input', (e) => {
  const r = e.target.closest?.('[data-lcvol]');
  if (!r) return;
  const v = r.value / 100;
  if (r.dataset.lcvol === 'music') setMusicVolume(v); else if (r.dataset.lcvol === 'voice') setVoiceVolume(v); else setSfxVolume(v);
  r.style.setProperty('--v', `${r.value}%`);
  r.parentNode.querySelector('b').textContent = r.value;
});
document.addEventListener('change', (e) => { if (e.target.dataset?.lcvol === 'sfx') { unlockAudio(); ui('pop'); } });

export function askQuality() {
  if (qualityAsked() || document.querySelector('.lc-ask')) return;
  const s = sheet(`<div class="lc-ask"><h2>${t('q_askT')}</h2><p>${t('q_askS')}</p>${qualityCards()}<div class="lc-fxset">${soundRows()}</div><button type="button" class="lc-btn primary big wide" data-close>${t('q_go')}</button></div>`, { onClose: () => setQualityMode(qualityMode()) });
  return s;
}

export function initToy(game, { low = [], root = '../', ask = () => { const h = document.getElementById('home'); return !h || !h.hidden; } } = {}) {
  initQuality({ low });
  initStage(game, { root });
  iconize();
  setTimeout(() => { if (ask() && !document.querySelector('.lc-sheet-back')) askQuality(); }, 500);
}
