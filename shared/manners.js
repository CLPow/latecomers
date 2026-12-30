import { askLeave } from './leave.js';
import { closePeek, peekOpen } from './peek.js';
import { note, ui } from './paper.js';

const LAYERS = '.lc-sheet-back, .ppv-sheet, .lc-chat-sheet-back, #modal:not([hidden]), #side.open';
const layers = () => [...document.querySelectorAll(LAYERS)].filter((x) => x.id !== 'side' || document.querySelector('#sheetBackdrop.show'));
const top = () => layers().pop() || null;
export const covered = () => !!top() || peekOpen() || !!document.querySelector('.kt-cover, .fb-back');
const inRoom = () => { const h = document.getElementById('home'); return !!h && !h.getClientRects().length; };
const boxOf = (l) => l.querySelector('.lc-sheet, .ppv-card, .lc-chat-sheet, .modal-card') || l;

let armed = false;
let here = '';
let leaving = false;
const replace = history.replaceState.bind(history);
history.replaceState = (s, x, u) => { replace(s, x, u); here = location.href; };
function arm() {
  if (armed || leaving) return;
  armed = true;
  history.pushState({ lc: 1 }, '', here || location.href);
  here = location.href;
}

function closeTop() {
  if (peekOpen()) { closePeek(); return true; }
  const l = top();
  if (!l) return false;
  if (l.id === 'side') { document.getElementById('sheetBackdrop').click(); return true; }
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  return !l.isConnected || l.hidden || top() !== l;
}

function onBack() {
  if (!armed) return;
  armed = false;
  const closed = closeTop();
  if (inRoom()) {
    arm();
    if (!closed) askLeave();
  } else if (top()) arm();
  else if (!closed) { leaving = true; history.back(); setTimeout(() => { leaving = false; }, 600); }
}

const FOCUS = 'a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';
const openers = new WeakMap();
let last = null;
let keys = false;
function enter(l) {
  if (l.id === 'side') return;
  const box = boxOf(l);
  if (!box.hasAttribute('role')) { box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); }
  if (!box.hasAttribute('aria-label') && !box.hasAttribute('aria-labelledby')) {
    const h = box.querySelector('h1, h2, h3');
    if (h) { h.id ||= `lc-h${Math.random().toString(36).slice(2, 8)}`; box.setAttribute('aria-labelledby', h.id); }
  }
  if (!box.hasAttribute('tabindex')) box.tabIndex = -1;
  if (box.contains(document.activeElement)) return;
  openers.set(l, last);
  box.focus({ preventScroll: true });
}
function exit(l) {
  const o = openers.get(l);
  openers.delete(l);
  if (keys && o?.isConnected && !top() && (document.activeElement === document.body || !document.activeElement)) o.focus({ preventScroll: true });
}

function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) { e.stopImmediatePropagation(); return; }
  if (e.repeat && (e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('input, textarea')) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (e.isTrusted) keys = true;
  if (e.key !== 'Tab') return;
  const l = top();
  if (!l || l.id === 'side') return;
  const f = [...boxOf(l).querySelectorAll(FOCUS)].filter((x) => x.getClientRects().length);
  const i = f.indexOf(document.activeElement);
  const to = !f.length ? boxOf(l) : e.shiftKey ? (i <= 0 ? f[f.length - 1] : null) : (i < 0 || i === f.length - 1 ? f[0] : null);
  if (to) { e.preventDefault(); to.focus(); }
}

let said = 0;
function onOff(e) {
  const b = e.target.closest?.('button:disabled');
  if (!b || e.button > 0) return;
  b.animate?.([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '-2px' }, { translate: '0' }], { duration: 220 });
  ui('denied');
  const why = b.dataset.why || b.title || (b.id === 'startBtn' && document.getElementById('startWhy')?.textContent);
  if (why && Date.now() - said > 1500) { said = Date.now(); note(why); }
}

export function leaveTo(url) {
  if (!armed) { location.replace(url); return; }
  removeEventListener('popstate', onBack);
  addEventListener('popstate', () => location.replace(url), { once: true });
  setTimeout(() => location.replace(url), 500);
  history.back();
}

export function initManners() {
  addEventListener('popstate', onBack);
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', (e) => { keys = false; if (inRoom()) arm(); onOff(e); }, true);
  document.addEventListener('focusin', (e) => { if (!top()?.contains(e.target)) last = e.target; });
  let open = new Set(layers());
  const look = () => {
    const now = new Set(layers());
    for (const l of now) if (!open.has(l)) { enter(l); arm(); }
    for (const l of open) if (!now.has(l)) exit(l);
    open = now;
  };
  const mo = new MutationObserver(look);
  mo.observe(document.body, { childList: true });
  for (const id of ['modal', 'side']) { const x = document.getElementById(id); if (x) mo.observe(x, { attributes: true, attributeFilter: ['hidden', 'class'] }); }
}
