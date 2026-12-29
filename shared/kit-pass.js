import { addStrings } from './i18n.js';
import { ic } from './icons.js';
import { ui } from './paper.js';

addStrings({
  zh: { pp_give: '把手机交给 {name}', pp_sub: '其他人先别看', pp_iam: '我是 {name}', pp_turn: '轮到 {name}', pp_add: '加一个人', pp_ph: '名字', pp_ok: '加入' },
  en: { pp_give: 'Pass the phone to {name}', pp_sub: 'Everyone else, look away', pp_iam: 'I’m {name}', pp_turn: '{name}’s turn', pp_add: 'Add a player', pp_ph: 'Name', pp_ok: 'Add' },
});

export function passMode({ G, app, R, t, esc, av, rawName, P, modal, closeModal, sheetHead, onPub, toast, $, setHtml }) {
  let next = null;
  let timer = 0;
  let cover = null;
  const seats = () => app.pub?.pass || [];
  const need = (pub) => { const w = G.passWait ? G.passWait(pub) : pub.wait || []; return pub.phase === 'play' ? seats().filter((id) => w.includes(id)) : []; };
  const open = (pub) => (typeof G.passOpen === 'function' ? G.passOpen(pub) : !!G.passOpen);
  const pp = {
    on: false,
    begin(on) { pp.on = on; app.seat = null; document.body.classList.toggle('is-pass', on); hide(); },
    end() { pp.begin(false); },
    seat(id) { app.seat = id; },
    act(m) {
      const pub = app.pub;
      const who = app.seat || app.me.key;
      if (need(pub).includes(who) || G.passSolo?.(pub, m)) return app.host.as(who, m);
      let err = null;
      let good = false;
      for (const id of seats()) { if (app.host.state.phase !== 'play' || app.host.state.turnId !== pub.turnId) break; const e = app.host.as(id, m); if (e) err ||= e; else good = true; }
      return good ? null : err;
    },
    update(pub) {
      if (!app.seat || !pub.pass.includes(app.seat)) app.seat = pub.pass[0];
      app.priv = app.host?.priv(app.seat) || {};
      onPub(pub);
      if (pub.phase !== 'play') { hide(); return; }
      const w = need(pub);
      if (!w.length || w.includes(app.seat)) { if (!cover || !w.includes(next)) hide(); return; }
      const all = pub.pass;
      const at = all.indexOf(app.seat);
      const id = [...all.slice(at + 1), ...all.slice(0, at)].find((x) => w.includes(x));
      if (id === next) return;
      clearTimeout(timer);
      next = id;
      if (open(pub)) { timer = setTimeout(() => { take(id); toast(t('pp_turn', { name: rawName(P(id)) })); }, G.passGap || 500); return; }
      timer = setTimeout(() => ask(id), G.passGap || 450);
    },
    addSeat() {
      const c = modal(`${sheetHead(t('pp_add'))}<form class="sh-row"><input class="lc-input grow" maxlength="14" autocomplete="off" placeholder="${esc(t('pp_ph'))}"><button class="lc-btn primary" type="submit">${esc(t('pp_ok'))}</button></form>`, { tag: 'seat' });
      const i = $('input', c);
      i.focus();
      $('form', c).addEventListener('submit', (e) => { e.preventDefault(); const n = i.value.trim(); if (!n) { i.focus(); return; } closeModal(); app.host.act({ a: 'seat', name: n }); ui('pop'); });
    },
  };
  function hide() { clearTimeout(timer); next = null; cover?.remove(); cover = null; }
  function take(id) {
    hide();
    app.seat = id;
    app.priv = app.host?.priv(id) || {};
    if (!app.pub || app.pub.phase !== 'play') return;
    if (!open(app.pub)) { G.reset?.(); document.querySelector('#game')._h = null; }
    G.render(app.pub, app.priv, { fresh: true, redraw: true });
  }
  function ask(id) {
    const p = P(id);
    if (!p) return;
    closeModal();
    cover?.remove();
    cover = document.createElement('div');
    cover.className = 'kt-cover';
    $('#table').append(cover);
    setHtml(cover, `<div class="kc-in">${av(p)}<h2>${esc(t('pp_give', { name: rawName(p) }))}</h2><p>${ic('eye')}${esc(t('pp_sub'))}</p><button class="lc-btn big primary">${esc(t('pp_iam', { name: rawName(p) }))}</button></div>`);
    ui('rustle');
    const at = Date.now();
    $('button', cover).addEventListener('click', () => { if (Date.now() - at < 300) return; ui('pop'); take(id); });
    $('button', cover).focus({ preventScroll: true });
  }
  return pp;
}
