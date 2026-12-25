import { getLang } from '../../shared/i18n.js';

const V = new URL(import.meta.url).search;
const got = new Map();
const wait = new Map();
let wake = () => {};
export const onData = (f) => { wake = f; };
export const caseUrl = (id, file) => new URL(`../cases/${id}/${file}${V}`, import.meta.url).href;
export function need(id, name) {
  const k = `${id}/${name}`;
  if (got.has(k)) return got.get(k);
  if (!wait.has(k)) {
    wait.set(k, fetch(caseUrl(id, `${name}.json`)).then((r) => { if (!r.ok) throw new Error(k); return r.json(); })
      .then((v) => { got.set(k, v); wake(); return v; })
      .catch(() => { setTimeout(() => { wait.delete(k); wake(); }, 2500); return null; }));
  }
  return null;
}
export const x = (a) => (!a ? '' : typeof a === 'string' ? a : getLang() === 'zh' ? a[2] || a[1] : a[0]);
export const img = (id, name, cls = '') => `<img class="${cls}" src="${caseUrl(id, `art/${name}.${name.startsWith('c-') ? 'svg' : 'webp'}`)}" alt="" draggable="false">`;
