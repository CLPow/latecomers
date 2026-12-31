import { RELAY_BASE } from './relay.js';
import { t, addStrings } from './i18n.js';
import { ic } from './icons.js';

addStrings({
  zh: { st_back: '回到房间 {code}', st_sub: '你的座位还留着', st_go: '回去', st_no: '不用了', st_else: '你在另一个标签页打开了这个房间', st_elseB: '同一个座位只能在一个地方玩。', st_here: '在这里玩' },
  en: { st_back: 'Go back to room {code}', st_sub: 'Your seat is still there', st_go: 'Go back', st_no: 'No thanks', st_else: 'This room is open in another tab', st_elseB: 'One seat can only be played in one place.', st_here: 'Play here' },
});

export const PREFIX = {
  'big-two': 'b2', 'black-ledger': 'bl', 'cellar-list': 'cl', 'deal-rush': 'dr', 'fine-tuning': 'ft', 'know-it-all': 'kq', landlords: 'landlords', 'lanterns-out': 'lo', 'loaded-favours': 'lf',
  mahjong: 'mj', 'mean-meme-card-club': 'mmcc', meowltdown: 'mow', 'one-left': 'ol', 'red-eye': 're', 'tunnel-traitors': 'tt', 'velvet-case': 'vc', 'wild-heart': 'wh',
  'look-busy': 'lb',
  'lift-panic': 'lp',
  'one-more-step': 'os',
  'who-buys-tea': 'wt',
  'snap-bell': 'sb',
  'noise-mimic': 'nm',
  'crazy-court': 'cc',
  'draw-and-pass': 'dp',
  'made-up-facts': 'mf',
  undercover: 'uc', 'draw-and-guess': 'dg', 'number-bomb': 'nb', 'truth-or-dare': 'td', 'mind-meld': 'md', werewolf: 'ww',
};
const KEEP_MS = 3 * 3600 * 1000;
const GAME = location.pathname.split('/').find((x) => Object.hasOwn(PREFIX, x)) || '';
const pre = PREFIX[GAME];
const tab = Math.random().toString(36).slice(2);
const params = new URLSearchParams(location.search);
const read = (s, k) => { try { return JSON.parse(s.getItem(k) || 'null'); } catch { return null; } };
const put = (s, k, v) => { try { if (v == null) s.removeItem(k); else s.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* storage unavailable */ } };
const enc = (v) => (pre === 'landlords' ? v : JSON.stringify(v));
const seats = () => (read(localStorage, 'lc-seats') || []).filter((x) => Date.now() - x.at < KEEP_MS);
const find = (code) => seats().find((x) => x.g === GAME && x.c === code);
const tabKey = () => { let k = null; try { k = sessionStorage.getItem(`${pre}-key`); } catch { /* storage unavailable */ } return k && k[0] === '"' ? JSON.parse(k) : k; };

function sit(code, key, tok) {
  put(sessionStorage, `${pre}-key`, enc(key));
  if (tok) put(sessionStorage, `${pre}-tok`, enc(tok));
  const own = read(localStorage, `${pre}-host`);
  const hosting = own?.code === code && (own.hk || own.me?.key) === key;
  if (pre === 'landlords') put(sessionStorage, 'landlords-tab', `${hosting ? 'host' : 'guest'}:${code}`);
  else put(sessionStorage, `${pre}-seat`, { code });
  put(sessionStorage, 'lc-tab', `${GAME}:${code}:${key}`);
}
export function restore(code) {
  if (!pre || !code || params.has('screen') || params.has('new')) return false;
  const x = find(code);
  if (!x || x.k === tabKey()) return false;
  let mine = '';
  try { mine = sessionStorage.getItem('lc-tab') || ''; } catch { return false; }
  if (mine === `${GAME}:${code}:${tabKey()}`) return false;
  sit(code, x.k, x.t);
  return true;
}
export function go(code) {
  const u = new URL(location.href);
  u.searchParams.set('room', code);
  u.searchParams.delete('new');
  if (u.href === location.href) location.reload(); else location.replace(u);
}
export function adopt(code, key, tok) {
  remember(code, { key, tok });
  sit(code, key, tok);
}
export function remember(code, { key, tok, name }) {
  if (!pre || !key) return;
  const rest = seats().filter((x) => !(x.g === GAME && x.c === code));
  put(localStorage, 'lc-seats', [{ g: GAME, c: code, k: key, t: tok || '', n: name || '', at: Date.now() }, ...rest].slice(0, 8));
  put(sessionStorage, 'lc-tab', `${GAME}:${code}:${key}`);
}
export function forget(code, game = GAME) {
  put(localStorage, 'lc-seats', seats().filter((x) => !(x.g === game && x.c === code)));
}

let bus = null;
try { bus = new BroadcastChannel('lc-seat'); } catch { /* unsupported */ }
export function holdTab(code, key, onLost) {
  if (!bus) return () => {};
  const id = `${GAME}:${code}:${key}`;
  const on = (e) => {
    if (e.data?.id !== id || e.data.tab === tab) return;
    bus.removeEventListener('message', on);
    onLost();
  };
  bus.addEventListener('message', on);
  bus.postMessage({ id, tab });
  return () => bus.removeEventListener('message', on);
}
export function elsewhere(code) {
  const el = document.createElement('div');
  el.className = 'lc-sheet-back lc-leave-back';
  el.innerHTML = `<div class="lc-sheet" role="dialog" aria-modal="true"><div class="lc-leave"><span class="lv-ic">${ic('phone')}</span><h2>${t('st_else')}</h2><p>${t('st_elseB')}</p><button type="button" class="lc-btn primary big wide">${t('st_here')}</button></div></div>`;
  el.querySelector('button').addEventListener('click', () => go(code));
  document.body.appendChild(el);
}

async function alive(x) {
  const own = read(localStorage, `${PREFIX[x.g]}-host`);
  if (own?.code === x.c && Date.now() - own.at < KEEP_MS) return true;
  try {
    const r = await fetch(`${RELAY_BASE}/alive?game=${x.g}&code=${x.c}`);
    return r.ok ? !!(await r.json()).alive : false;
  } catch { return false; }
}
export async function backCard(mount, { game = '', name = () => '' } = {}) {
  mount.querySelector(':scope > .lc-back')?.remove();
  const list = seats().filter((x) => !game || x.g === game);
  const ok = await Promise.all(list.map(alive));
  const x = list.find((_, i) => ok[i]);
  mount.querySelector(':scope > .lc-back')?.remove();
  if (!x) return;
  const el = document.createElement('div');
  el.className = 'lc-back';
  el.innerHTML = `<span class="bk-ic">${ic('door')}</span><span class="bk-t"><b></b><small></small></span><button type="button" class="lc-btn primary" data-go>${t('st_go')}</button><button type="button" class="bk-x" data-no aria-label="${t('st_no')}">${ic('x')}</button>`;
  el.querySelector('b').textContent = t('st_back', { code: x.c });
  el.querySelector('small').textContent = [name(x.g), t('st_sub')].filter(Boolean).join(' · ');
  el.querySelector('[data-go]').addEventListener('click', () => {
    if (!game) { location.href = `${x.g}/?room=${x.c}`; return; }
    sit(x.c, x.k, x.t);
    go(x.c);
  });
  el.querySelector('[data-no]').addEventListener('click', () => { forget(x.c, x.g); el.remove(); });
  mount.prepend(el);
}

if (pre) {
  restore((params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5));
  const watch = () => {
    const home = document.getElementById('home');
    const form = home?.querySelector('.th-form, .home-card, .hm-form, .sh-home-card');
    if (!form) return;
    const see = () => { if (!home.hidden) { const own = read(localStorage, `${pre}-host`); if (!own || Date.now() - own.at > KEEP_MS) backCard(form, { game: GAME }); else form.querySelector(':scope > .lc-back')?.remove(); } };
    new MutationObserver(see).observe(home, { attributes: true, attributeFilter: ['hidden'] });
    see();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(watch)); else setTimeout(watch);
}
