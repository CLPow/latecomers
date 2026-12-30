import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, flash, fireworks, smoke } from '../../shared/juice.js';
import { formatRow } from '../../shared/formats.js';
import { artUrl } from '../../shared/stage.js';
import { waitKey } from '../../shared/tables.js';
import * as R from './rules.js';
import { ROLES, NEEDS, isBad, setOf, helpersFor, turnsFor, ferryFor } from './roles.js';
import { sfx, buzz, tellStory, hush } from './fx.js';

const GOLD = '#ffd58a';
const SEA = '#7fd8d0';
const RED = '#ff7a64';
const RING = 20;
const BOAT = '<svg class="boat" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 22h56l-8 13H13z"/><path d="M31 4v16h2V4zM34 6l15 13H34z"/></svg>';
const fresh0 = () => ({ view: null, ev: {}, mode: '', sel: [], seen: '', role: null, notes: {}, readNotes: 0, readMail: {}, mail: 0, chat: null, page: 0, tab: 'notes', cap: '', capKey: '', tk: '' });
const ui = { ...fresh0(), timers: [] };
let K;
const role = (r) => t('r_' + r);
const img = (r) => `<img src="${artUrl('lanterns-out', 'r-' + r)}" alt="" draggable="false">`;
const card = (r, cls = '', name = true) => `<span class="rc ${isBad(r) ? 'bad' : ''} ${cls}">${img(r)}${name ? `<b>${esc(role(r))}</b>` : ''}</span>`;
const back = `<span class="rc bk">${ic('fire')}</span>`;
const N = (id) => K.rawName(K.P(id));
const Ns = (ids) => ids.map(N).join(getLang() === 'zh' ? '、' : ', ');

const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const guide = (set = ROLES, extra = () => '') => [false, true].map((b) => `<h4 class="gh ${b ? 'bad' : ''}">${esc(t(b ? 'sideTide' : 'sideTown'))}</h4><div class="log-g">${set.filter((r) => isBad(r) === b).map((r) => `<div class="gr ${b ? 'bad' : ''}"><span class="gp">${img(r)}</span><span><b>${esc(role(r))}</b><small>${esc(t('d_' + r))}</small>${extra(r)}</span></div>`).join('')}</div>`).join('');
const townSize = (s) => { const n = Math.max(R.MIN, K.app.pub.players.filter((p) => !p.spectator).length); return n <= R.SIZE || s.seating === 'all' ? n : Math.ceil(n / Math.ceil(n / R.SIZE)); };

const game = {
  id: 'lanterns-out', prefix: 'lo', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hc">${card('cook', '', false)}${card('tide', '', false)}</span>`, t('h1'), t('h1b')], [ic('moon'), t('h2'), t('h2b')], [ic('sun'), t('h3'), t('h3b')], [ic('fire'), t('h4'), t('h4b')]],
  setup: (s, host) => { const n = townSize(s); return `<h2>${esc(t('preset'))}</h2><div class="modes lop ${host ? '' : 'ro'}">${R_PRESETS.map((x) => `<button data-set="preset" data-v='"${x}"' class="${s.preset === x ? 'on' : ''}" aria-pressed="${s.preset === x}"><b>${esc(t('p_' + x))}</b><small>${esc(t(`p_${x}_d`))}</small></button>`).join('')}</div><p class="mct">${ic('moon')} ${esc(t('cast', { n, m: helpersFor(n) }))}${turnsFor(n) ? `. ${esc(t('turnsN'))}` : ''}</p>${game.settings(s, host)}<h2>${esc(t('b_roles'))}</h2>${guide(setOf(n, s.preset))}`; },
  formats: () => ({ list: ['boards', 'all'], size: R.SIZE, text: { all: 'fa_d' } }),
  settings: (s, host) => `${group(t('sound'), seg('sound', ['apart', 'together'], s.sound, (v) => t(v), host), t('sound_d'))}${group(t('council'), seg('council', [true, false], s.council, (v) => t(v ? 'on' : 'offS'), host), t('council_d'))}${group(t('covers'), seg('covers', [true, false], s.covers, (v) => t(v ? 'on' : 'offS'), host), t('covers_d'))}${formatRow(['boards', 'all'], s.seating, host, R.SIZE)}${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}`,
  rulesHtml: () => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul>${guide(table()?.set)}<h3>${esc(t('council'))}</h3><p>${esc(t('council_d'))}</p><p>${esc(t('turnsN'))}</p>`,
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => !['deal', 'night', 'day', 'vote'].includes(table()?.stage),
  tick: () => { if (table()?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { stop(); clearTimeout(ui.heirT); hush(); Object.assign(ui, fresh0()); $('#game').innerHTML = ''; },
  describe(e) {
    const name = e.pid && N(e.pid);
    const of = e.of && N(e.of);
    if (e.k === 'deal') return t('l_deal', { n: e.q });
    if (e.k === 'night' || e.k === 'day') return t('l_' + e.k, { n: e.d });
    if (e.k === 'dawn' || e.k === 'dusk') return e.ids.length ? t(e.k === 'dawn' ? 'l_dawn1' : 'l_dusk', { names: Ns(e.ids) }) : t(e.k === 'dawn' ? 'l_dawn0' : 'l_dusk0');
    if (e.k === 'voted') return t('l_voted', { name, n: e.y });
    if (e.k === 'note' || e.k === 'claim') return t('l_' + e.k, { name, r: role(e.r) });
    if (e.k === 'talk') return t('l_' + e.w, { name, of });
    if (e.k === 'clerk') return t(e.v ? 'l_clerk1' : 'l_clerk0', { name, of });
    if (e.k === 'win') return t('l_' + e.side);
    return ['accuse', 'whisper', 'sub', 'sit'].includes(e.k) ? t('l_' + e.k, { name, of }) : '';
  },
  passSolo: (pub, m) => ['say', 'share', 'claim', 'whisper', 'inspect'].includes(m.a),
  render, events, results,
  actions: {
    seat: (b) => tapSeat(b.dataset.id),
    look: () => { const T = table(); const k = `${K.app.pub.round}:${T.id}`; const on = ui.seen !== k + '!'; ui.seen = on ? k + '!' : k; if (on) sfx.flip(); else sfx.tap(); redraw(); },
    seen: () => { K.act('seen'); sfx.done(); redraw(); },
    pick: () => { if (!send('pick', { to: ui.sel })) { sfx.done(); ui.sel = []; } },
    ballot: (b) => { if (!send('ballot', { i: Number(b.dataset.i) })) sfx.done(); },
    acc: () => { ui.mode = 'acc'; ui.sel = []; sfx.ui('tap'); redraw(); }, insp: () => { ui.mode = 'insp'; ui.sel = []; sfx.ui('tap'); redraw(); }, nomode: () => { ui.mode = ''; ui.sel = []; sfx.ui('tap'); redraw(); },
    go: () => { const m = ui.mode; const of = ui.sel[0]; ui.mode = ''; ui.sel = []; send(m === 'acc' ? 'accuse' : 'inspect', { of }); redraw(); },
    accuse1: (b) => { K.closeModal(); ui.mode = 'acc'; ui.sel = [b.dataset.id]; redraw(); },
    ready: () => { K.act('ready'); sfx.ui('tap'); },
    yes: () => { if (!send('vote', { yes: true })) sfx.vote(true); }, no: () => { if (!send('vote', { yes: false })) sfx.vote(false); },
    trust: (b) => { K.act('say', { k: 'trust', of: b.dataset.id }); K.closeModal(); }, doubt: (b) => { K.act('say', { k: 'doubt', of: b.dataset.id }); K.closeModal(); },
    mark: (b) => { ui.notes[b.dataset.id] = b.dataset.n; K.closeModal(); sfx.tap(); redraw(); },
    mine: () => { sfx.flip(); mineSheet(); }, tell: (b) => { if (!K.act('share', { i: Number(b.dataset.i) })) sfx.tap(); }, claim: (b) => { K.act('claim', { r: b.dataset.r || '' }); sfx.tap(); },
    book: () => { sfx.page(); bookSheet(); }, tab: (b) => { ui.tab = b.dataset.t; sfx.ui('tap'); sheets(true); },
    chat: (b) => chatSheet(b.dataset.to), sendmsg: () => sendMsg(),
    replay: () => { ui.page = 0; sfx.page(); replaySheet(); }, page: (b) => { ui.page += Number(b.dataset.d); sfx.page(); replaySheet(); },
    tables: () => tablesSheet(), view: (b) => { ui.view = Number(b.dataset.t); K.closeModal(); redraw(); },
  },
};
const R_PRESETS = ['auto', 'first', 'harbour', 'full'];
K = createGame(game);

const stop = () => { ui.timers.forEach(clearTimeout); ui.timers = []; };
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const mineT = () => K.app.pub?.tables?.find((x) => x.seats.includes(K.me()));
const table = () => { const p = K.app.pub; if (!p?.tables) return null; return p.tables.find((x) => x.id === ui.view) || mineT() || p.tables[0]; };
const playing = (T) => T.seats.includes(K.me());
const priv = () => K.app.priv || {};
const redraw = () => K.app.pub?.phase === 'play' && render(K.app.pub);
const send = (a, x = {}) => { const e = K.act(a, { tid: table().tid, ...x }); if (!e) buzz(12); return e; };
const living = (T) => T.seats.filter((id) => !T.dead[id]);
const upNow = (T) => playing(T) && !T.dead[K.me()];
const canAcc = (T) => T.stage === 'day' && upNow(T) && T.accs < T.cap && !T.accusers.includes(K.me());
const canInsp = (T) => T.stage === 'day' && upNow(T) && priv().role === 'clerk' && !priv().used;
const over = (T) => ['end', 'done'].includes(T.stage);
const picking = (T) => T.stage === 'night' && upNow(T) && !priv().picks && priv().need;
const unread = (to) => (priv().mail || []).filter((m) => m.from !== K.me() && roomOf(m) === to && m.n > (ui.readMail[to] || 0)).length;
const roomOf = (m) => (m.to === 'tide' || m.to === 'dead' ? m.to : m.from === K.me() ? m.to : m.from);
const qText = (q) => t('a_' + q.k, { a: q.a?.[0] && N(q.a[0]), b: q.a?.[1] && N(q.a[1]), c: q.a?.[2] && N(q.a[2]) });
const aText = (q) => t(`v_${q.k}${typeof q.v === 'boolean' ? Number(q.v) : ''}`, { n: q.v, a: q.a?.[0] && N(q.a[0]), b: q.a?.[1] && N(q.a[1]), c: q.a?.[2] && N(q.a[2]) });
const noteText = (n) => t(`n_${n.k}${typeof n.v === 'boolean' ? Number(n.v) : ''}`, { a: n.a?.[0] && N(n.a[0]), b: n.a?.[1] && N(n.a[1]), n: n.v, r: typeof n.v === 'string' ? role(n.v) : '' });
const faces = (ids) => ids.map((id) => K.av(K.P(id), 'xs')).join('');

function tapSeat(id) {
  const T = table();
  const me = K.me();
  if (picking(T)) {
    const pv = priv();
    if (T.dead[id] || (id === me && NEEDS[pv.role])) { buzz(8); return; }
    ui.sel = ui.sel.includes(id) ? ui.sel.filter((x) => x !== id) : [...ui.sel, id].slice(-pv.need);
    sfx.pick(panOf(id));
    redraw();
    return;
  }
  if (ui.mode && upNow(T)) {
    if (id === me || T.dead[id] || (ui.mode === 'acc' && T.accused.includes(id))) { buzz(8); return; }
    ui.sel = [id];
    sfx.pick(panOf(id));
    redraw();
    return;
  }
  if (over(T) || T.stage === 'deal') return;
  if (id === me && playing(T)) game.actions.mine(); else seatSheet(T, id);
}

const act2 = (cls, a, icon, label, x = '') => `<button class="lc-btn ${cls}" data-action="${a}" ${x}>${icon ? ic(icon) : ''}<span>${esc(label)}</span></button>`;
function seatSheet(T, id) {
  const me = K.me();
  const by = (v) => T.seats.filter((x) => T.marks[x]?.[id] === v);
  const line = (icon, l) => (l.length ? `<p class="ml">${ic(icon)} <span>${faces(l)}</span></p>` : '');
  const other = playing(T) && id !== me;
  const talk = ['day', 'vote', 'voted', 'dusk'].includes(T.stage);
  const said = T.board.filter((n) => n.by === id);
  const dq = `data-id="${esc(id)}"`;
  const wh = other && !!T.dead[id] === !!T.dead[me];
  K.modal(`${K.sheetHead(N(id))}<div class="ss">${T.claims[id] ? `<div class="cl1">${card(T.claims[id], '', false)}<b>${esc(t('claimed', { r: role(T.claims[id]) }))}</b></div>` : ''}${said.map((n) => `<p class="nn"><em>${esc(t('nightN', { n: n.d }))}</em>${esc(noteText(n))}</p>`).join('')}${line('check', by(1))}${line('eye', by(-1))}${other && talk ? `<small>${esc(t('spoke'))}</small><div class="two2">${act2('trust', 'trust', 'check', t('trust'), dq)}${act2('doubt', 'doubt', 'eye', t('doubt'), dq)}</div>` : ''}${wh || canAcc(T) ? `<div class="two2">${wh && talk ? act2('ghost', 'chat', 'chat', t('whisper'), `data-to="${esc(id)}"`) : ''}${other && canAcc(T) && !T.dead[id] && !T.accused.includes(id) ? act2('danger', 'accuse1', 'hand', t('accuse'), dq) : ''}</div>` : ''}${other ? `<small>${esc(t('noteT'))}</small><div class="two2 n3">${['ok', 'bad', 'no'].map((n) => `<button class="lc-btn ghost ${(ui.notes[id] || 'no') === n ? 'on' : ''}" data-action="mark" data-n="${n}" ${dq}>${n === 'no' ? '' : `<i class="nt ${n}"></i>`}<span>${esc(t('m_' + n))}</span></button>`).join('')}</div>` : ''}</div>`, { tag: 'seat' });
}
function mineHtml(T) {
  const pv = priv();
  const can = ['day', 'vote', 'voted', 'dusk'].includes(T.stage);
  const pals = Object.entries(pv.pals || {});
  const chip = (id, x) => `<span class="kp">${K.av(K.P(id), 'xs')}<b>${esc(N(id))}</b>${x ? `<small>${esc(x)}</small>` : ''}</span>`;
  const notes = pv.notes.map((n, i) => `<div class="nr ${n.c ? 'cv' : ''}"><span><em>${esc(t('nightN', { n: n.d }))}</em>${esc(noteText(n))}${n.c ? `<small>${esc(t('coverT'))}</small>` : ''}</span>${n.s ? `<i>${esc(t('told'))}</i>` : `<button class="lc-btn small primary" data-action="tell" data-i="${i}" ${can ? '' : 'disabled'}>${esc(t('tell'))}</button>`}</div>`).reverse().join('');
  const claims = T.set.filter((r) => r !== 'fogbound' && !isBad(r));
  return `<div class="mr">${card(pv.role, '', false)}<div><b class="${pv.bad ? 'bad' : ''}">${esc(role(pv.role))}</b><em>${esc(t(pv.bad ? 'sideTide' : 'sideTown'))}</em><p>${esc(t('d_' + pv.role))}</p>${pv.cover ? `<p class="cvt">${esc(t('coverD', { r: role(pv.cover) }))}</p>` : ''}</div></div>${pals.length ? `<h4>${esc(t('palsT'))}</h4><div class="kps">${pals.map(([id, r]) => chip(id, role(r))).join('')}</div>` : ''}${pv.twin ? `<h4>${esc(t('twinT'))}</h4><div class="kps">${chip(pv.twin)}</div>` : ''}${pv.rooms.length ? `<div class="two2">${pv.rooms.map((r) => act2('ghost', 'chat', 'chat', t(r + 'Room') + (unread(r) ? ` · ${unread(r)}` : ''), `data-to="${r}"`)).join('')}</div>` : ''}<h4>${esc(t('notesT'))}</h4>${notes || `<p class="note">${esc(t('noNotes'))}</p>`}<h4>${esc(t('claimT'))}<small>${esc(t('claimD'))}</small></h4><div class="cls">${claims.map((r) => `<button data-action="claim" data-r="${r}" class="${T.claims[K.me()] === r ? 'on' : ''}" ${can ? '' : 'disabled'}><span class="gp">${img(r)}</span>${esc(role(r))}</button>`).join('')}<button data-action="claim" data-r="" ${can && T.claims[K.me()] ? '' : 'disabled'}>${esc(t('claimNo'))}</button></div>`;
}
function mineSheet() {
  const T = table();
  if (!priv().role || !playing(T)) return;
  K.modal(`${K.sheetHead(t('myCard'))}<p class="sec">${ic('lock')}${esc(t('secret'))}</p><div class="ss mysh"></div>`, { tag: 'mine', wide: true });
  sheets(true);
}
function bookHtml(T) {
  const tabs = `<div class="tabs">${['notes', 'votes', 'roles'].map((x) => `<button data-action="tab" data-t="${x}" class="${ui.tab === x ? 'on' : ''}">${esc(t('b_' + x))}</button>`).join('')}</div>`;
  if (ui.tab === 'roles') return tabs + guide(T.set, (r) => { const l = T.seats.filter((id) => T.claims[id] === r); return l.length ? `<span class="cb2">${faces(l)}</span>` : ''; });
  if (ui.tab === 'votes') return tabs + (T.days.slice().reverse().map((v) => `<div class="vr2 ${v.how}"><b>${esc(t('dayN', { n: v.d }))}</b><span>${K.av(K.P(v.by), 'xs')}${ic('hand')}${K.av(K.P(v.of), 'xs')} ${esc(N(v.of))}</span><strong>${v.yes.length}</strong><p>${faces(v.yes)}</p></div>`).join('') || `<p class="note">${esc(t('noVotes'))}</p>`);
  const rows = [...T.answers.map((a) => [a.d, 1, `<div class="nr st"><span><em>${esc(t('nightN', { n: a.d }))} · ${esc(t('storyteller'))}</em>${esc(aText(a))}</span></div>`]), ...T.board.map((n) => [n.d, 0, `<div class="nr"><span class="nf">${K.av(K.P(n.by), 'xs')}</span><span><em>${esc(t('nightN', { n: n.d }))} · ${esc(t('saysR', { name: N(n.by), r: role(n.k) }))}</em>${esc(noteText(n))}</span></div>`])].sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  return tabs + (rows.map((x) => x[2]).join('') || `<p class="note">${esc(t('noBoard'))}</p>`);
}
function bookSheet() {
  K.modal(`${K.sheetHead(t('book'))}<div class="ss bksh"></div>`, { tag: 'book', wide: true });
  sheets(true);
}
function chatSheet(to) {
  const room = to === 'tide' || to === 'dead';
  ui.chat = to;
  K.modal(`${K.sheetHead(room ? t(to + 'Room') : t('whisTo', { name: N(to) }))}<p class="sec">${ic(room ? 'lock' : 'eye')}${esc(t(room ? to + 'Room_d' : 'whisD'))}</p><div class="msgs"></div><form class="mf"><input maxlength="140" enterkeyhint="send" autocomplete="off" aria-label="${esc(t('typeHere'))}" placeholder="${esc(t('typeHere'))}"><button class="lc-btn primary" type="submit">${esc(t('send'))}</button></form>`, { tag: 'chat', cls: 'chatsh', onClose: () => { ui.chat = null; } });
  $('.mf').addEventListener('submit', (e) => { e.preventDefault(); sendMsg(); });
  sheets(true);
  if (!matchMedia('(pointer: coarse)').matches) $('.mf input').focus();
}
function sendMsg() {
  const i = $('.mf input');
  const x = i?.value.trim();
  if (!x) return;
  if (!K.act('whisper', { to: ui.chat, x })) { i.value = ''; sfx.whisper(); }
}
function sheets(force) {
  const T = table();
  const tag = K.modalTag();
  if (!T) return;
  if (tag === 'mine') { if (!priv().role) return; ui.readNotes = priv().notes.length; setHtml($('.mysh'), mineHtml(T)); } else if (tag === 'book') setHtml($('.bksh'), bookHtml(T)); else if (tag === 'chat' && ui.chat) {
    const l = (priv().mail || []).filter((m) => roomOf(m) === ui.chat);
    ui.readMail[ui.chat] = l.at(-1)?.n || 0;
    const el = $('.msgs');
    if (setHtml(el, l.map((m) => `<p class="${m.from === K.me() ? 'me' : ''}">${m.from === K.me() ? '' : `<b>${esc(N(m.from))}</b>`}<span>${esc(m.x)}</span></p>`).join('') || `<p class="note">${esc(t('noMail'))}</p>`) || force) el.scrollTop = el.scrollHeight;
  }
}
function replaySheet() {
  const T = table();
  const s = T.story || [];
  if (!s.length) return;
  ui.page = Math.max(0, Math.min(s.length - 1, ui.page));
  const x = s[ui.page];
  const li = (icon, h, cls = '') => `<li class="${cls}">${ic(icon)}<span>${h}</span></li>`;
  const acts = x.acts.map((a) => `<div class="ar ${isBad(a.r) ? 'bad' : ''}"><span class="gp">${img(a.r)}</span><span><b>${esc(N(a.by))}</b> <em>${esc(role(a.r))}${a.as ? ` (${esc(t('rp_thinks', { r: role(a.as) }))})` : ''}</em>${a.to?.length ? `<small>${esc(t('rp_to', { names: Ns(a.to) }))}</small>` : ''}${a.n ? `<small class="${a.lie ? 'lie' : ''}">${esc(noteText(a.n))}${a.lie ? ` <i>${esc(t('rp_lie'))}</i>` : ''}</small>` : ''}</span></div>`).join('');
  const tail = [li(x.drown.length ? 'moon' : 'fire', esc(x.drown.length ? t('rp_drown', { names: Ns(x.drown) }) : t('rp_none')), x.drown.length ? 'bad' : ''),
    x.safe.length ? li('shield', esc(t('rp_safe', { names: Ns(x.safe) }))) : '', x.hoarse?.length ? li('mic', esc(t('rp_hoarse', { names: Ns(x.hoarse) }))) : '', x.ask ? li('question', `${esc(t('rp_ask'))} ${esc(aText(x.ask))}`) : '',
    ...(x.clerk || []).map((c) => li('search', `${esc(t(c.v ? 'l_clerk1' : 'l_clerk0', { name: N(c.by), of: N(c.of) }))}${c.lie ? ` <i>${esc(t('rp_lie'))}</i>` : ''}`)),
    x.ferry ? li('flag', esc(x.ferry.length ? t('rp_ferry', { names: Ns(x.ferry) }) : t('rp_ferry0'))) : '', x.heir ? li('moon', esc(t('rp_heir', { name: N(x.heir) })), 'bad') : ''].join('');
  K.modal(`${K.sheetHead(t('nightN', { n: x.d }))}<div class="rpl">${acts}<ul>${tail}</ul></div><div class="two2 pgr">${act2('ghost', 'page', '', t('prev'), `data-d="-1" ${ui.page ? '' : 'disabled'}`)}${act2('primary', 'page', '', t('next'), `data-d="1" ${ui.page < s.length - 1 ? '' : 'disabled'}`)}</div>`, { tag: 'replay', wide: true });
}

function plan(n, W, H) {
  let best = null;
  for (const b of [1, 3, 5, 7]) for (let s = 1; s <= 8; s++) {
    const top = n - b - 2 * s;
    if (top < 1 || Math.abs(top - b) > 4 || (n > 5 && top < 2)) continue;
    const w = Math.min(W / Math.max(b, top), W * 0.26);
    const h = H / (s + 2);
    const v = Math.min(w / 66, h / 64, (W - 2 * w) / 150, (s * h) / 96);
    if (!best || v > best.v) best = { v, b, s, top, key: `${b}.${s}.${top}` };
  }
  return best;
}
function spots({ b, s, top }) {
  const l = [];
  const mid = (b - 1) / 2;
  const X = (f) => `calc(var(--sw) / 2 + (100% - var(--sw)) * ${f.toFixed(4)})`;
  const across = (j, n) => X(n === 1 ? 0.5 : n === 2 ? [0.2, 0.8][j] : j / (n - 1));
  const side = (r) => `calc(var(--sh) + (100% - var(--sh) * 2) * ${((r - 0.5) / s).toFixed(4)})`;
  const up = 'calc(var(--sh) / 2)';
  const down = 'calc(100% - var(--sh) / 2)';
  for (let j = mid; j >= 0; j--) l.push([across(j, b), down]);
  for (let r = s; r >= 1; r--) l.push([X(0), side(r)]);
  for (let j = 0; j < top; j++) l.push([across(j, top), up]);
  for (let r = 1; r <= s; r++) l.push([X(1), side(r)]);
  for (let j = b - 1; j > mid; j--) l.push([across(j, b), down]);
  return { l, w: `min(${Math.min(100 / Math.max(b, top), 26).toFixed(2)}%, 132px)`, h: `min(${(s === 1 ? 30 : 100 / (s + 2)).toFixed(2)}%, 112px)` };
}
function ringOrder(T) { const i = Math.max(0, T.seats.indexOf(K.me())); return [...T.seats.slice(i), ...T.seats.slice(0, i)]; }
function ring(T) {
  const el = $('.lo-mid');
  const n = T.seats.length;
  const P0 = n <= RING ? plan(n, el.clientWidth || 340, el.clientHeight || 330) : null;
  const key = `${T.id}|${T.seats.join()}|${P0?.key}`;
  if (el.dataset.k !== key) {
    el.dataset.k = key;
    el._h = null;
    if (P0) {
      const s = spots(P0);
      el.innerHTML = `<div class="ring" style="--sw:${s.w};--sh:${s.h}">${ringOrder(T).map((id, i) => `<button class="seat vt" data-action="seat" data-id="${esc(id)}" data-pid="${esc(id)}" style="left:${s.l[i][0]};top:${s.l[i][1]}"><span class="si"></span></button>`).join('')}<div class="mc"></div></div>`;
    } else el.innerHTML = `<div class="crowd"><div class="mc"></div><div class="cg">${T.seats.map((id) => `<button class="seat vt" data-action="seat" data-id="${esc(id)}" data-pid="${esc(id)}"><span class="si"></span></button>`).join('')}</div></div>`;
  }
  $$('.seat', el).forEach((b) => seat(T, b));
  setHtml($('.mc', el), centre(T));
}
function seat(T, b) {
  const id = b.dataset.id;
  const p = K.P(id);
  const me = K.me();
  const d = T.dead[id];
  const pv = priv();
  const dying = (T.stage === 'dawn' && T.dawn?.drown.includes(id)) || (T.stage === 'dusk' && T.dusk?.ids.includes(id));
  const sel = ui.sel.includes(id) || (T.stage === 'night' && pv.picks?.includes(id));
  const pk = picking(T);
  const can = !d && (pk ? id !== me || !NEEDS[pv.role] : ui.mode ? id !== me && !(ui.mode === 'acc' && T.accused.includes(id)) : false);
  const v = T.stage === 'voted' ? T.vote.yes.includes(id) : null;
  const at = T.stage === 'voted' ? (T.seats.indexOf(id) - T.seats.indexOf(T.vote.of) + T.seats.length) % T.seats.length : 0;
  const blk = T.block.find((x) => x.id === id);
  const pal = pk && pv.bad && pv.pals?.[id];
  const tk = T.talk[id];
  const wh = T.whis[id];
  const mail = unread(id);
  const cls = ['seat vt', d && !dying ? 'dead' : '', dying ? (T.stage === 'dawn' ? 'dying' : 'ferry') : '', id === me ? 'me' : '', p?.on || p?.bot ? '' : 'off', can ? 'can' : (pk || ui.mode) && !sel ? 'dim' : '', sel ? 'sel' : '', ['vote', 'voted'].includes(T.stage) ? (T.vote.of === id ? 'acc' : T.vote.by === id ? 'by' : '') : '', blk ? 'blk' : '', v ? 'up' : '', T.role ? '' : ''].filter(Boolean).join(' ');
  if (b.className !== cls) b.className = cls;
  b.style.setProperty('--d', `${700 + at * R.sweepMs(T.seats.length)}ms`);
  b.setAttribute('aria-label', K.rawName(p));
  const c = T.claims[id];
  setHtml(b.firstElementChild, `<span class="ln">${K.av(p, 'xs')}${c ? `<i class="cm">${img(c)}</i>` : ''}</span><b class="nm">${esc(K.rawName(p))}</b>${blk && T.stage !== 'dusk' ? `<i class="bk2">${BOAT}<em>${blk.n}</em></i>` : ''}${v != null ? `<i class="vo ${v ? 'y' : 'n'}">${ic(v ? 'fire' : 'x')}</i>` : ''}${d?.token ? '<i class="tkn"></i>' : ''}${T.hoarse.includes(id) && !['night', 'dusk'].includes(T.stage) ? `<i class="ho">${ic('mic')}</i>` : ''}${T.wait.includes(id) && ['night', 'vote'].includes(T.stage) ? '<i class="wt"></i>' : ''}${T.stage === 'day' && T.ready.includes(id) ? `<i class="rd">${ic('check')}</i>` : ''}${pal ? `<i class="kn">${ic('moon')}</i>` : ''}${ui.notes[id] && ui.notes[id] !== 'no' ? `<i class="nt ${ui.notes[id]}"></i>` : ''}${mail ? `<i class="ml2">${ic('chat')}</i>` : ''}${tk || wh ? `<i class="tb ${tk?.k || 'wh'}">${ic(tk ? { trust: 'check', doubt: 'eye', note: 'book', claim: 'people' }[tk.k] : 'chat')}${tk?.of || wh ? K.av(K.P(tk?.of || wh), 'xs') : ''}</i>` : ''}`);
}
const cap = () => (ui.cap ? `<p class="cap">${esc(t('st_' + ui.cap))}</p>` : '');
function centre(T) {
  const wait = T.wait.length ? `<small>${esc(t('waitN', { n: T.wait.length }))}</small>` : '';
  switch (T.stage) {
    case 'night': return `<span class="orb moon">${ic('moon')}</span><h3>${esc(t('nightN', { n: T.day }))}</h3>${wait}${cap()}`;
    case 'dawn': { const l = T.dawn.drown; return `<span class="orb sun">${ic('sun')}</span><h3 class="late ${l.length ? 'red' : ''}">${esc(l.length > 1 ? t('dawnMany', { n: l.length }) : l.length ? t('dawnOne', { name: N(l[0]) }) : t('dawnNone'))}</h3>${cap()}`; }
    case 'day': { const n = T.board.at(-1); return `<h3>${esc(t('dayN', { n: T.day }))}</h3>${n && n.d === T.day ? `<button class="last" data-action="book">${K.av(K.P(n.by), 'xs')}<span>${esc(noteText(n))}</span></button>` : T.accs || ui.cap !== 'last' ? `<p class="cap">${esc(t(upNow(T) ? 'dayMe' : 'dayWatch'))}</p>` : cap()}`; }
    case 'vote': return `<div class="duel">${K.av(K.P(T.vote.by), 'xs')}${ic('hand')}${K.av(K.P(T.vote.of))}</div>${wait}${cap()}`;
    case 'voted': { const y = T.vote.yes.length; const ms = 700 + R.sweepMs(T.seats.length) * T.seats.length; return `<strong class="cnt" style="--d:${ms}ms">${y}</strong><p class="st s-${T.vote.how}" style="--d:${ms + 300}ms">${esc(t('how_' + T.vote.how, { n: y }))}</p>`; }
    case 'dusk': { const D = T.dusk; if (!D.ids.length) return `${BOAT}<h3>${esc(t('duskNone'))}</h3>${cap()}`; return `<span class="bt">${BOAT}</span><h3>${esc(t('duskGo', { names: Ns(D.ids) }))}</h3><div class="stk">${ui.cap.startsWith('ferry') ? cap() : ''}<p class="st ${D.tide ? 's-tide' : 's-calm'}" style="--d:${DUSK}ms">${esc(t(D.turned ? 'duskTurn' : D.tide ? 'duskTide' : 'duskCalm'))}</p></div>`; }
    default: return '';
  }
}
const DUSK = 4600;

function dealHtml(T) {
  const pv = priv();
  if (!playing(T)) return `<div class="dl"><p class="kw">${esc(t('dayWatch'))}</p></div>`;
  const up = ui.seen === `${K.app.pub.round}:${T.id}!`;
  const know = pv.pals && Object.keys(pv.pals).length ? [t('palsT'), Object.entries(pv.pals).map(([id, r]) => [id, role(r)])] : pv.twin ? [t('twinT'), [[pv.twin, '']]] : null;
  return `<div class="dl ${up ? 'up' : ''}"><button class="dc" data-action="look" aria-label="${esc(t('look'))}">${up ? card(pv.role) : back}</button>${up ? `<div class="dt"><b class="${pv.bad ? 'bad' : ''}">${esc(t(pv.bad ? 'sideTide' : 'sideTown'))}</b><p>${esc(t('d_' + pv.role))}</p>${know ? `<div class="kw"><span>${esc(know[0])}</span><div>${know[1].slice(0, 8).map(([id, r]) => `<span class="kp">${K.av(K.P(id), 'xs')}<b>${esc(N(id))}</b>${r ? `<small>${esc(r)}</small>` : ''}</span>`).join('')}</div></div>` : ''}</div>` : `<div class="dt"><p class="kw">${esc(t('look'))}</p>${cap()}</div>`}</div>`;
}
const cols = (n) => (n <= 6 ? 'a' : n <= 9 ? 'b' : n <= 12 ? 'c' : n <= 24 ? 'd' : 'e');
function endHtml(T) {
  const r = T.res;
  const l = T.seats.slice().sort((a, b) => isBad(T.role[b]) - isBad(T.role[a]) || (T.role[b] === 'tide') - (T.role[a] === 'tide'));
  return `<div class="ed ${r.side}"><h3>${esc(t(r.side === 'town' ? 'winTown' : 'winTide'))}</h3><p>${esc(t(r.side === 'town' ? 'winTown_d' : 'winTide_d'))}</p><div class="rs g${cols(l.length)}">${l.map((id, i) => `<span class="rr ${isBad(T.role[id]) ? 'bad' : ''} ${T.dead[id] ? 'out' : ''} ${id === K.me() ? 'me' : ''}" style="--i:${i}">${img(T.was[id] || T.role[id])}${K.av(K.P(id), 'xs')}<b>${esc(N(id))}</b><small>${esc(role(T.was[id] || T.role[id]))}</small></span>`).join('')}</div></div>`;
}
function topHtml(T) {
  const n = living(T).length;
  return `<div class="tp"><span title="${esc(t('aliveN', { n }))}">${ic('fire')}<b>${n}</b></span><span class="tide">${ic('moon')}<b>${esc(T.turned.length ? t('turnedS') : t('helpersN', { n: T.helpers }))}</b></span></div><button class="lgb" data-action="book">${ic('book')}<span>${esc(t('book'))}</span></button>`;
}
function sayHtml(T) {
  const me = K.me();
  const pv = priv();
  const B = (x, cls = '') => `<b class="${cls}">${esc(x)}</b>`;
  const S = (x) => (x ? `<small>${esc(x)}</small>` : '');
  if (T.stage === 'night') {
    if (!playing(T)) return '';
    if (T.dead[me]) return B(!T.asks ? t('deadNight') : pv.ballot == null ? t('q_council') : t('doneNight'));
    if (pv.picks) return B(t('doneNight'));
    const q = NEEDS[pv.role] && !(pv.role === 'tide' && T.day < 2) ? pv.role : 'dream';
    return B(t('q_' + q, { n: pv.need })) + (q === 'dream' ? S(t('q_dream_d')) : '');
  }
  if (T.stage === 'dawn') { const D = T.dawn; const x = [D.hoarse.length ? t('hoarseN', { names: Ns(D.hoarse) }) : '', D.dream ? t('dreamN', { name: N(D.dream) }) : ''].filter(Boolean).join(' · '); return D.ask != null ? `<span class="ans">${S(t('askedT'))}${B(aText(T.answers[D.ask]))}${S(x)}</span>` : x ? `<span class="ans q">${S(x)}</span>` : ''; }
  if (T.stage === 'day') {
    if (ui.mode) return B(t('accuseWho'));
    if (playing(T) && T.dead[me]) return B(t(T.dead[me].token ? 'dayDead' : 'dayDead0', { n: 1 }));
    const live = living(T).filter((id) => !K.P(id)?.bot);
    return B(T.block.length ? t('blockN', { name: Ns(T.block.map((x) => x.id)), n: T.block[0].n }) : t('blockNo')) + S(`${t('accLeft', { n: T.cap - T.accs })}${live.length > 1 ? ` · ${t('doneN', { a: live.filter((id) => T.ready.includes(id)).length, n: live.length })}` : ''}`);
  }
  if (T.stage === 'vote' || T.stage === 'voted') { const full = T.block.length >= ferryFor(living(T).length) && T.stage === 'vote'; return B(T.vote.of === me ? t('voteMe', { name: N(T.vote.by) }) : t('voteQ', { name: N(T.vote.by), of: N(T.vote.of) })) + S(full ? t('voteLead', { n: T.block.at(-1).n }) : t('voteNeed', { n: T.vote.need })); }
  return '';
}
const btn = (cls, a, label, x = '') => `<button class="lc-btn ${cls}" data-action="${a}" ${x}>${label}</button>`;
function barHtml(T, pub) {
  const me = K.me();
  const pv = priv();
  if (!playing(T)) return mineT() ? btn('primary wide', 'view', esc(t('mine')), `data-t="${mineT().id}"`) : pub.tables.length > 1 ? btn('ghost wide', 'tables', esc(t('tables'))) : `<p class="note">${esc(t('seatSoon'))}</p>`;
  const wait = `<p class="note">${T.wait.length ? esc(t('waitN', { n: T.wait.length })) : ''}</p>`;
  if (T.stage === 'deal') { const ok = ui.seen.startsWith(`${pub.round}:${T.id}`); return T.wait.includes(me) ? btn('big primary wide', ok ? 'seen' : 'look', esc(t(ok ? 'gotit' : 'turnCard'))) : wait; }
  if (T.stage === 'night') {
    if (T.dead[me]) return T.asks && pv.ballot == null ? `<div class="qs3">${T.asks.map((q, i) => btn('ghost', 'ballot', `<span>${esc(qText(q))}</span>`, `data-i="${i}"`)).join('')}</div>` : '';
    if (pv.picks || !pv.need) return '';
    const left = pv.need - ui.sel.length;
    return btn('big primary wide', 'pick', esc(left ? t('confirmN', { n: left }) : t('confirm')), left ? 'disabled' : '');
  }
  if (T.stage === 'day') {
    if (T.dead[me]) return '';
    if (ui.mode) return `<div class="rx">${btn('ghost', 'nomode', esc(t('cancel')))}${btn('danger', 'go', esc(ui.sel[0] ? t(ui.mode === 'acc' ? 'accuseGo' : 'stampGo', { name: N(ui.sel[0]) }) : t('accuseWho')), ui.sel[0] ? '' : 'disabled')}</div>`;
    const rd = T.ready.includes(me);
    return `<div class="rx ${canInsp(T) ? 'r3' : ''}">${btn('danger', 'acc', `<span>${esc(t(T.accusers.includes(me) ? 'noAcc' : 'accuse'))}</span>`, canAcc(T) ? '' : 'disabled')}${canInsp(T) ? btn('ghost', 'insp', esc(t('stampIt'))) : ''}${btn(rd ? 'ghost' : 'yes', 'ready', esc(t(rd ? 'undone' : 'done')))}</div>`;
  }
  if (T.stage === 'vote') {
    if (pv.vote != null) return `<p class="note">${esc(t('votedMe'))}</p>`;
    if (T.hoarse.includes(me) && !T.dead[me]) return `<p class="note">${esc(t('cantHoarse'))}</p>`;
    if (T.dead[me] && !T.dead[me].token) return `<p class="note">${esc(t('cantSpent'))}</p>`;
    return `<div class="rx">${btn('no', 'yes', `${ic('fire')}<span>${esc(t(T.vote.of === me ? 'yesMe' : 'yes'))}</span>`)}${btn('yes', 'no', `${ic('x')}<span>${esc(t('no'))}</span>`)}</div>${T.dead[me] ? `<p class="note"><small>${esc(t('lastVote'))}</small></p>` : ''}`;
  }
  if (T.stage === 'end') { const rd = T.ready.includes(me); return `<div class="rx">${btn('ghost', 'replay', `${ic('book')}<span>${esc(t('replay'))}</span>`)}${btn('primary', 'ready', esc(t(rd ? 'nextWait' : 'toScore')), rd ? 'disabled' : '')}</div>`; }
  if (T.stage === 'done') return `<div class="rx r1">${btn('ghost', 'replay', `${ic('book')}<span>${esc(t('replay'))}</span>`)}</div>`;
  return '';
}
function meHtml(T) {
  if (!playing(T)) return `<p class="note">${esc(t('watching', { n: T.id }))}</p>`;
  const pv = priv();
  if (!pv.role) return '';
  const n = Math.max(0, pv.notes.length - ui.readNotes) + pv.rooms.reduce((a, r) => a + unread(r), 0);
  return `<button class="mc2" data-action="mine">${back}<b>${esc(n ? t('newN', { n }) : t('myCard'))}</b>${n ? `<i class="bdg">${n}</i>` : ic('eye')}</button>`;
}
function tablesSheet() {
  K.modal(`${K.sheetHead(t('tables'))}<div class="tbs">${K.app.pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><span class="tn"><b>${esc(t('table', { n: T.id }))}</b><small>${esc(t('dayN', { n: T.day }))} · ${esc(t('aliveN', { n: living(T).length }))}</small></span><span class="ta">${faces(T.seats)}</span></button>`).join('')}</div>`, { tag: 'tables', wide: true });
}

function render(pub) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  const pv = priv();
  if (!$('.lo')) { $('#game')._h = null; $('#game').innerHTML = '<div class="lo"><div class="lo-top"></div><div class="lo-mid"></div><div class="lo-say"></div><div class="lo-bar"></div><div class="lo-me"></div></div>'; }
  const tk = `${pub.round}:${T.id}:${T.stage}:${T.day}:${T.accs}`;
  if (tk !== ui.tk) { ui.tk = tk; ui.sel = []; ui.mode = ''; if (ui.capKey !== `${T.id}:${T.stage}:${T.day}`) ui.cap = ''; if (T.stage === 'deal') { ui.notes = {}; ui.readNotes = 0; ui.role = null; ui.heir = false; } }
  if (ui.mode === 'acc' && !canAcc(T)) ui.mode = '';
  $('#phaseTitle').textContent = over(T) || !T.day ? t('gameName') : t(['night', 'dawn'].includes(T.stage) ? 'nightN' : 'dayN', { n: T.day });
  $('#phaseSub').textContent = pub.tables.length > 1 ? t('table', { n: T.id }) : t('p_' + T.preset);
  const need = playing(T) && T.stage !== 'day' && T.wait.includes(K.me());
  $('.lo').className = `lo s-${T.stage} ${['night', 'dawn', 'dusk'].includes(T.stage) ? 'dark' : ''} ${playing(T) ? '' : 'watch'} ${need ? 'need' : ''} ${T.dead[K.me()] ? 'ghost' : ''}`;
  setHtml($('.lo-top'), topHtml(T));
  setHtml($('.lo-say'), sayHtml(T));
  setHtml($('.lo-bar'), barHtml(T, pub));
  setHtml($('.lo-me'), meHtml(T));
  if (T.stage === 'deal' || over(T)) { delete $('.lo-mid').dataset.k; setHtml($('.lo-mid'), T.stage === 'deal' ? dealHtml(T) : endHtml(T)); } else ring(T);
  document.body.classList.toggle('sh-my-turn', need);
  sheets();
  const top = pv.mail?.at(-1);
  if (top && top.n > ui.mail) {
    if (ui.mail && top.from !== K.me() && ui.chat !== roomOf(top)) { sfx.whisper(); if (top.to !== 'tide') K.toast(`${N(top.from)}: ${top.x}`); }
    ui.mail = top.n;
  } else if (!ui.mail) ui.mail = 0.5;
  if (ui.role && pv.role === 'tide' && ui.role !== 'tide') ui.heir = true;
  if (ui.heir && T.stage === 'dusk') { ui.heir = false; ui.heirT = setTimeout(() => { slam(t('youTide'), { sub: t('youTide_d'), color: SEA, ms: 2600, art: img('tide') }); sfx.turned(); buzz([60, 40, 60]); }, DUSK + 3200); }
  if (pv.role) ui.role = pv.role;
}

const seatEl = (id) => $(`.seat[data-pid="${CSS.escape(id)}"]`);
const panOf = (id) => { const r = seatEl(id)?.getBoundingClientRect(); return r ? Math.max(-0.7, Math.min(0.7, ((r.left + r.width / 2) / innerWidth - 0.5) * 1.4)) : 0; };
const pickLine = (T, l) => l[(T.day + T.id + (K.app.pub.round || 0)) % l.length];
function tell(T, keys, wait = 0) {
  const k = `${T.id}:${T.stage}:${T.day}`;
  const loud = K.app.pub.settings.sound !== 'together' || K.isHost();
  later(wait, () => tellStory(getLang(), keys, loud, (x) => { const N0 = table(); if (!N0 || `${N0.id}:${N0.stage}:${N0.day}` !== k) return; ui.cap = x; ui.capKey = k; redraw(); }));
}
function events(_, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  const old = ui.ev[T.id];
  ui.ev = { ...ui.ev, [T.id]: T.log.at(-1)?.n || 0 };
  if (fresh) { setMood('play'); setHeat(0.15); if (T.stage === 'deal') { sfx.deal(); tell(T, [pickLine(T, ['deal', 'deal2'])], 1400); } return; }
  if (old == null) return;
  for (const e of T.log.filter((x) => x.n > old).slice(-4)) one(e, T);
  const pT = prev?.tables?.find((x) => x.id === T.id);
  if (T.stage !== 'day' && T.wait.includes(K.me()) && pT && pT.tid !== T.tid && T.stage !== 'night') { sfx.turn(); buzz(28); }
  const n = living(T).length;
  setHeat(over(T) || T.stage === 'deal' ? 0 : ['vote', 'voted', 'dusk'].includes(T.stage) ? (n <= 5 ? 1 : 0.7) : T.stage === 'dawn' ? 0.5 : n <= 4 ? 0.6 : 0.2);
}
function one(e, T) {
  const me = K.me();
  const pan = e.pid ? panOf(e.pid) : 0;
  if (e.k === 'deal') sfx.deal(); else if (e.k === 'night') { stop(); if (K.modalTag() === 'seat') K.closeModal(); sfx.night(); tell(T, [T.day === 1 ? 'night1' : pickLine(T, ['night2', 'night3', 'night4'])], 900); } else if (e.k === 'dawn') {
    stop();
    ui.readNotes = Math.min(ui.readNotes, priv().notes?.length || 0);
    sfx.dawn();
    const D = T.dawn;
    if (!D) return;
    const l = [D.drown.length > 1 ? 'many' : pickLine(T, D.drown.length ? ['one1', 'one2', 'one3'] : ['none1', 'none2'])];
    if (D.ask != null) l.push('council');
    tell(T, l, 500);
    later(1700, () => { if (D.drown.length) { sfx.lamp(); shake(0.35); D.drown.forEach((id) => { const s = seatEl(id); if (s) smoke(s, { n: 9, color: '#5d7a80' }); }); if (D.drown.includes(me)) { flash('#0b3a44', 0.4, 700); buzz([80, 60, 120]); } } else { sfx.safe(); $$('.seat .ln').slice(0, 14).forEach((s, i) => move(s, 'pop', { delay: i * 40 })); } });
    if (D.ask != null) later(6300, () => { sfx.council(); wave('.lo-say', { color: SEA, size: 240 }); });
  } else if (e.k === 'day') { sfx.ui('pop'); if (living(T).length === 3) tell(T, ['last'], 300); } else if (e.k === 'accuse') {
    stop();
    if (['seat', 'mine', 'book'].includes(K.modalTag())) K.closeModal();
    sfx.accuse();
    slam(N(e.of), { sub: t('l_accuse', { name: N(e.pid), of: N(e.of) }), color: RED, ms: 1300, rays: false });
    tell(T, [T.accs % 2 ? 'accuse1' : 'accuse2'], 900);
  } else if (e.k === 'voted') {
    const n = T.seats.length;
    const ms = 700 + R.sweepMs(n) * n;
    later(700, () => sfx.sweep(e.y, Math.max(60, Math.min(170, (R.sweepMs(n) * n) / Math.max(1, Math.min(14, e.y))))));
    later(ms + 300, () => { const go = e.how === 'block'; sfx.verdict(go); if (go) { shake(0.4); wave('.mc', { color: RED, size: 240 }); } });
  } else if (e.k === 'dusk') {
    stop();
    if (K.modalTag() === 'seat') K.closeModal();
    const D = T.dusk;
    if (!D) return;
    if (!D.ids.length) { sfx.empty(); tell(T, ['stay'], 500); return; }
    sfx.ferry();
    tell(T, [pickLine(T, ['ferry1', 'ferry2'])], 400);
    later(DUSK, () => { if (D.tide) { sfx.got(); shake(0.7); flash('#8ff0e4', 0.3); burst('.mc', { n: 34, colors: [SEA, '#d9fffa', GOLD] }); } else sfx.calm(); });
    if (D.turned) { later(DUSK + 1200, sfx.turned); tell(T, ['turned'], DUSK + 900); } else if (!D.tide) tell(T, ['calm'], DUSK + 500);
  } else if (e.k === 'note') sfx.note(pan); else if (e.k === 'claim') { if (e.pid !== me) sfx.claim(pan); } else if (e.k === 'whisper') { if (e.pid !== me && e.of !== me && T.seats.length <= 12) sfx.whisper(); } else if (e.k === 'clerk') { sfx.clerk(e.v); slam(t(e.v ? 'n_clerk1' : 'n_clerk0', { a: N(e.of) }), { sub: `${N(e.pid)} · ${role('clerk')}`, color: e.v ? RED : GOLD, ms: 2200, art: img('clerk') }); } else if (e.k === 'talk') { if (e.of === me || T.seats.length <= 12) sfx.talk(pan); if (e.of === me && e.w === 'doubt') buzz(14); } else if (e.k === 'win') {
    stop();
    K.closeModal();
    const w = T.res?.win.includes(me);
    if (w) { sfx.win(); fireworks(3); } else sfx.lose();
    later(120, () => slam(t(e.side === 'town' ? 'winTown' : 'winTide'), { sub: playing(T) ? t(w ? 'youWin' : 'youLose') : '', color: e.side === 'town' ? GOLD : SEA, ms: 1700 }));
    tell(T, [e.side === 'town' ? 'town' : 'tide'], 1900);
  }
}

function results(pub, { fresh }) {
  stop();
  hush();
  document.body.classList.remove('sh-my-turn');
  const list = K.ranked();
  const tie = list.length > 1 && list[0].score === list[1].score;
  const aw = Object.entries(pub.result.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(N(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  const side = pub.result.last.length === 1 && pub.result.last[0].side;
  setHtml($('#results'), `<div class="res-side">${K.podium(list)}<div class="sh-hero"><h2>${esc(side ? t(side === 'town' ? 'overTown' : 'overTide') : tie ? t('overTie') : t('overT', { name: K.rawName(list[0]) }))}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(list)}</div></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('p_' + pub.settings.preset);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (list[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else if (K.P(K.me())) sfx.lose();
}

document.addEventListener('keydown', (e) => {
  if (K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key.toLowerCase() === 'b') { game.actions.book(); return; }
  if (e.key.toLowerCase() === 'r') { game.actions.mine(); return; }
  const n = Number(e.key);
  const b = n ? $$('.lo-bar button')[n - 1] : null;
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});
let rs = 0;
addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(redraw, 120); });
for (const r of ROLES) new Image().src = artUrl('lanterns-out', 'r-' + r);
K.boot();
