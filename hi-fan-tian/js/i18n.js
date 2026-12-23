import { getLang, setLang as setShared, onLang as onShared } from '../../shared/i18n.js';

const dict = { zh: {}, en: {} };
let lang = getLang();
const listeners = [];
onShared((l) => { lang = l; listeners.forEach((f) => f(l)); });

export function addStrings(s) {
  Object.assign(dict.zh, s.zh || {});
  Object.assign(dict.en, s.en || {});
}

export const uiLang = () => lang;
export function setLang(l) {
  if (l !== 'zh' && l !== 'en') return;
  if (l === lang) { listeners.forEach((f) => f(l)); return; }
  setShared(l);
}
export const onLang = (f) => listeners.push(f);

export function t(key, vars) {
  let s = dict[lang][key] ?? dict.zh[key] ?? key;
  if (typeof s === 'function') s = s(vars || {});
  else if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return lang === 'en' && vars ? tidyEn(String(s)) : s;
}

function tidyEn(s) {
  return s.replace(/\bYou is\b/g, 'You are').replace(/\bYou was\b/g, 'You were').replace(/\bYou has\b/g, 'You have').replace(/\bYou['’]s\b/g, 'Your')
    .replace(/\bYou (spin|win|lose|vote|pick|choose|hit|leave|speak|shoot|take|draw)s\b/g, 'You $1').replace(/\b1 (game|player|vote|point)s\b/g, '1 $1');
}

export function word(w, contentLang) {
  if (!w) return '';
  if (typeof w === 'string') return w;
  const cl = !contentLang || contentLang === 'auto' ? lang : contentLang;
  if (cl === 'en') return w.en;
  if (cl === 'both') return w.zh === w.en ? w.zh : `${w.zh} · ${w.en}`;
  return w.zh;
}

export function pickLang(o) {
  if (!o) return '';
  return lang === 'en' ? o.en || o.zh : o.zh || o.en;
}

export const hasKey = (k) => k in dict.zh && k in dict.en;
export const allKeys = () => ({ zh: Object.keys(dict.zh), en: Object.keys(dict.en) });
