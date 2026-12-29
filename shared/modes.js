import { addStrings, t } from './i18n.js';
import { ic } from './icons.js';
import { sheet, note, ui } from './paper.js';
import { avSvg } from './avatars.js';
import { qrSvg } from './qr.js';

addStrings({
  zh: { pp_give: '把手机交给 {name}', pp_sub: '其他人先别看', pp_iam: '我是 {name}', pp_turn: '轮到 {name}', pp_add: '加一个人', pp_ph: '名字', pp_ok: '加入', md_pass: '一机传着玩', md_screen: '大屏模式', md_screenD: '在电视或电脑上输入房间号。大屏只显示牌局，不占座位，也看不到任何人的秘密。', md_join: '连接', md_len: '房间号是 5 位', md_on: '大屏已连接', md_scan: '扫码加入', md_code: '房间号' },
  en: { pp_give: 'Pass the phone to {name}', pp_sub: 'Everyone else, look away', pp_iam: 'I’m {name}', pp_turn: '{name}’s turn', pp_add: 'Add a player', pp_ph: 'Name', pp_ok: 'Add', md_pass: 'Pass & play', md_screen: 'Big screen', md_screenD: 'Type the room code on a TV or laptop. The big screen only shows the table: it takes no seat and never shows anyone’s secrets.', md_join: 'Connect', md_len: 'Room codes are 5 characters', md_on: 'Big screen connected', md_scan: 'Scan to join', md_code: 'Room code' },
});

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);

export function coverUp(root, { name, avatar, onTake }) {
  const el = document.createElement('div');
  el.className = 'kt-cover over';
  el.innerHTML = `<div class="kc-in">${avatar}<h2>${esc(t('pp_give', { name }))}</h2><p>${ic('eye')}${esc(t('pp_sub'))}</p><button type="button" class="lc-btn big primary">${esc(t('pp_iam', { name }))}</button></div>`;
  root.append(el);
  ui('rustle');
  const at = Date.now();
  const b = el.querySelector('button');
  b.addEventListener('click', () => { if (Date.now() - at < 300) return; ui('pop'); onTake(); });
  b.focus({ preventScroll: true });
  return el;
}

export const screenUrl = () => { const u = new URL(location.href); u.searchParams.set('screen', '1'); history.replaceState(null, '', u); };
export function joinTag(table, code) {
  const top = document.querySelector(`${table} .sh-top`);
  if (!top) return;
  const el = top.querySelector('.scr-join') || document.createElement('div');
  el.className = 'scr-join';
  el.innerHTML = `<span>${esc(t('md_scan'))}<b>${esc(code)}</b></span>${qrSvg(`${location.origin}${location.pathname}?room=${code}`)}`;
  top.firstElementChild.after(el);
}
export function askName(onName) {
  const s = sheet(`<h2>${esc(t('pp_add'))}</h2><form class="sh-row"><input class="lc-input grow" maxlength="14" autocomplete="off" placeholder="${esc(t('pp_ph'))}"><button class="lc-btn primary" type="submit">${esc(t('pp_ok'))}</button></form>`);
  const i = s.el.querySelector('input');
  i.focus();
  s.el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const n = i.value.trim(); if (!n) { i.focus(); return; } s.close(); ui('pop'); onName(n); });
}

export function homeModes({ onPass, onScreen, pass = true }) {
  const row = document.querySelector('#codeIn')?.closest('.sh-row, form, div');
  if (row) {
    const d = document.createElement('div');
    d.className = 'th-modes';
    d.innerHTML = `<button type="button" class="lc-btn small ghost" data-md="pass" ${pass ? '' : 'hidden'}></button><button type="button" class="lc-btn small ghost" data-md="screen"></button>`;
    row.after(d);
    const [a, b] = d.children;
    const label = () => { a.innerHTML = `${ic('phone')}${esc(t('md_pass'))}`; b.innerHTML = `${ic('expand')}${esc(t('md_screen'))}`; };
    label();
    new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    a.addEventListener('click', () => onPass());
    b.addEventListener('click', () => {
      const s = sheet(`<h2>${esc(t('md_screen'))}</h2><p>${esc(t('md_screenD'))}</p><form class="sh-row"><input class="lc-input lc-code grow" maxlength="5" autocapitalize="characters" autocomplete="off" placeholder="${esc(t('md_code'))}"><button class="lc-btn primary" type="submit">${esc(t('md_join'))}</button></form>`);
      const i = s.el.querySelector('input');
      i.value = document.querySelector('#codeIn').value;
      i.focus();
      s.el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const code = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) { note(t('md_len')); return; } s.close(); onScreen(code); });
    });
  }
}
export function passButton(after, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lc-btn small primary pass-only md-add';
  b.innerHTML = `${ic('plus')}${esc(t('pp_add'))}`;
  b.addEventListener('click', onClick);
  after?.after(b);
}

export function roomModes({ app, who = () => [], table = '#table', open = false, pass = true, gap = () => 0, swap = () => {}, hold = () => false, create, join, lobby = '#lobby' }) {
  const $ = (q) => document.querySelector(q);
  let home = null;
  let next = null;
  let timer = 0;
  let cover = null;
  const hide = () => { clearTimeout(timer); next = null; cover?.remove(); cover = null; };
  const P = (id) => app.pub?.players.find((p) => p.id === id);
  const busy = () => hold() || !!document.querySelector('.lc-sheet-back');
  const take = (id) => { hide(); app.me.key = id; swap(id); app.host.look(id); };
  const md = {
    on: false,
    screen: false,
    begin(on) {
      md.on = !!on;
      home = app.me.key;
      document.body.classList.toggle('is-pass', md.on);
      if (md.on && !$('.md-add')) {
        passButton($(`${lobby} [data-action=addbot], ${lobby} #addBotBtn`), () => askName((name) => app.host?.act({ a: 'seat', name })));
      }
    },
    end() {
      if (md.screen) { location.href = location.pathname; return; }
      if (md.on && home) app.me.key = home;
      md.on = false;
      hide();
      document.body.classList.remove('is-pass');
    },
    watch(on, code) {
      md.screen = !!on;
      document.body.classList.toggle('is-screen', md.screen);
      if (!md.screen) return;
      app.me = { ...app.me, key: '#screen' };
      screenUrl();
      joinTag(table, code);
    },
    joinMsg: (m) => (md.screen ? { t: 'screen' } : m),
    seen(pub, prev) {
      if (app.role === 'host' && prev && (pub.screens || 0) > (prev.screens || 0)) note(t('md_on'));
      if (!md.on || !pub.pass) return;
      if (!pub.pass.includes(app.me.key)) { take(pub.pass[0]); return; }
      const w = pub.pass.filter((id) => who(pub).includes(id));
      if (!w.length || w.includes(app.me.key)) { if (!cover || !w.includes(next)) hide(); return; }
      const at = pub.pass.indexOf(app.me.key);
      const id = [...pub.pass.slice(at + 1), ...pub.pass.slice(0, at)].find((x) => w.includes(x));
      if (id === next) return;
      clearTimeout(timer);
      next = id;
      const go = () => {
        const p = P(id);
        if (!p) return;
        if (busy()) { timer = setTimeout(go, 250); return; }
        if (open) { take(id); note(t('pp_turn', { name: p.name })); return; }
        cover?.remove();
        cover = coverUp(document.body, { name: p.name, avatar: `<span class="lc-avatar" style="--c:${esc(p.color)}">${avSvg(p.emoji || p.avatar)}</span>`, onTake: () => take(id) });
      };
      timer = setTimeout(go, 450 + gap(pub));
    },
    boot() {
      const room = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (!room || !params.has('screen')) return false;
      join(room, true);
      return true;
    },
  };
  homeModes({ onPass: () => create(true), onScreen: (code) => join(code, true), pass });
  return md;
}

export function createLocal(code, h) {
  queueMicrotask(() => h.onReady(code));
  return { send() {}, broadcast() {}, destroy() {}, failover() {}, debug: () => ({}) };
}
export const SEAT_COLORS = ['#1b4a82', '#8e1f23', '#17694c', '#8a5f16', '#5b2a6e', '#0d5f62', '#96400d', '#4a4f58'];
