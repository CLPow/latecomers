import { chooserHtml, betweenHtml, treeHtml, champText, fansHtml } from '../../shared/formats.js';
import { t } from '../../shared/i18n.js';
import { app, $, esc, setHtml, P, isHost, rawName, nm, av, hooks } from './state.js';

const K = { P, nm, rawName, av, isHost, me: () => app.me.key, sheetHead: (h) => `<h2>${esc(h)}</h2>`, seated: () => app.pub.players.filter((p) => !p.spectator && !p.fill) };
const close = () => `<div class="sh-actions"><button class="lc-btn primary" data-close>${esc(t('close'))}</button></div>`;

export const needsChoice = () => isHost() && K.seated().length > 4;
export function openChooser() {
  const st = app.pub.settings;
  hooks.modal(chooserHtml(K, ['boards', 'cup', 'all'], st.mode === 'rush' ? 'all' : st.seating, { text: { cup: 'fmCupMj', all: 'fmAllMj' } }), { tag: 'format', wide: true });
}
export function openTree() {
  if (app.pub?.cup) hooks.modal(treeHtml(K, app.pub) + close(), { tag: 'tree', wide: true });
}
export function renderBetween() {
  const pub = app.pub;
  const el = $('#between');
  el.hidden = false;
  if (!setHtml(el, betweenHtml(K, pub))) return;
  const b = el.querySelector('.cu-b i');
  b.style.animationDuration = '11000ms';
  b.style.animationDelay = `${pub.cup.left - 11000}ms`;
}
export const champLine = (c) => champText(K, c);
export const fansLine = (f) => fansHtml(K, f);
