import { t } from './i18n.js';
import { sheet } from './paper.js';
import { getSfxVolume, setSfxVolume, getMusicVolume, setMusicVolume, getVoiceVolume, setVoiceVolume, ui, unlockAudio } from './audio.js';
import { initQuality, qualityPicker, qualityCards, qualityAsked, setQualityMode, qualityMode } from './perf.js';
import { initStage } from './stage.js';
import { ic, iconize } from './icons.js';
import { initManners } from './manners.js';

const pct = (v) => Math.round(v * 100);
const VOL_IC = { music: 'music', sfx: 'sound', voice: 'mic' };
const slider = (k, v) => `<label class="lc-vol"><span>${ic(VOL_IC[k])}${t('q_' + k)}</span><input type="range" min="0" max="100" step="5" value="${pct(v)}" data-lcvol="${k}" style="--v:${pct(v)}%"><b>${pct(v)}</b></label>`;
export const soundRows = () => slider('music', getMusicVolume()) + slider('sfx', getSfxVolume()) + slider('voice', getVoiceVolume());
const root = document.documentElement;
const isBig = () => root.classList.contains('lc-big');
try { root.classList.toggle('lc-big', localStorage.getItem('lc-big') === '1'); } catch { /* storage unavailable */ }
const textRow = () => `<div class="lc-textrow"><span>${ic('eye')}${t('q_text')}</span><span class="tr-opts" role="group" aria-label="${t('q_text')}">${[0, 1].map((n) => `<button type="button" data-lctext="${n}" class="${isBig() === !!n ? 'on' : ''}" aria-pressed="${isBig() === !!n}">${t('q_text' + n)}</button>`).join('')}</span></div>`;
export const fxSettings = () => `<div class="lc-fxset">${soundRows()}${textRow()}${qualityPicker()}</div>`;

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-lctext]');
  if (!b) return;
  root.classList.toggle('lc-big', b.dataset.lctext === '1');
  try { localStorage.setItem('lc-big', b.dataset.lctext); } catch { /* storage unavailable */ }
  document.querySelectorAll('[data-lctext]').forEach((x) => { const on = x.dataset.lctext === b.dataset.lctext; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  ui('tap');
  window.dispatchEvent(new Event('resize'));
});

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

export function openFx() {
  return sheet(`<h2>${t('q_set')}</h2>${fxSettings()}<div class="sheet-foot"><button type="button" class="lc-btn primary wide" data-close>${t('q_done')}</button></div>`);
}

export function floatTools(langBtn, setBtn, open) {
  const head = langBtn.parentElement;
  const box = document.createElement('div');
  box.className = 'lc-float';
  box.hidden = true;
  box.innerHTML = '<button type="button" class="fl-home"></button><button type="button" class="lc-chip"></button><button type="button" class="lc-chip"></button>';
  document.body.append(box);
  const [name, lang, set] = box.children;
  const paint = () => { name.textContent = (document.querySelector('#home h1') || document.querySelector('.brand-mark')).textContent; lang.innerHTML = langBtn.innerHTML; lang.setAttribute('aria-label', langBtn.getAttribute('aria-label') || langBtn.textContent); set.innerHTML = ic('gear'); for (const b of [set, setBtn]) { b.setAttribute('aria-label', t('q_set')); b.title = t('q_set'); } };
  name.addEventListener('click', () => { ui('tap'); scrollTo({ top: 0, behavior: 'smooth' }); });
  lang.addEventListener('click', () => { langBtn.click(); setTimeout(paint); });
  set.addEventListener('click', open);
  new MutationObserver(paint).observe(langBtn, { childList: true, characterData: true, subtree: true });
  const see = () => { const r = head.getBoundingClientRect(); box.hidden = !r.width || r.bottom > 0; if (!box.hidden) paint(); };
  new IntersectionObserver(see).observe(head);
  new ResizeObserver(see).observe(head);
  paint();
}

function homeTools() {
  const langBtn = document.querySelector('#home :is(.th-top, .sh-home-top, .home-top) button');
  if (!langBtn) return;
  const wrap = document.createElement('div');
  wrap.className = 'lc-tools';
  langBtn.replaceWith(wrap);
  const setBtn = document.createElement('button');
  setBtn.type = 'button';
  setBtn.className = 'lc-chip';
  setBtn.innerHTML = ic('gear');
  setBtn.addEventListener('click', openFx);
  wrap.append(langBtn, setBtn);
  floatTools(langBtn, setBtn, openFx);
}

export function initToy(game, { low = [], root = '../', ask = () => { const h = document.getElementById('home'); return !h || !h.hidden; } } = {}) {
  initQuality({ low });
  initStage(game, { root });
  iconize();
  initManners();
  homeTools();
  setTimeout(() => { if (ask() && !document.querySelector('.lc-sheet-back')) askQuality(); }, 500);
}
