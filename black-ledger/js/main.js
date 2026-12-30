import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, flash, fireworks } from '../../shared/juice.js';
import { formatRow } from '../../shared/formats.js';
import { artUrl } from '../../shared/stage.js';
import { waitKey } from '../../shared/tables.js';
import * as R from './rules.js';
import { ROLES, isBad, moleCount, TRIES } from './roles.js';
import { sfx, buzz } from './fx.js';

const GOLD = '#f6e3b0';
const RED = '#ff7a64';
const ui = { view: null, ev: {}, sel: null, pair: [], peek: false, seen: null, notes: {}, timers: [], hide: 0, tk: '' };
let K;
const role = (r) => t('r_' + r);
const img = (r) => `<img src="${artUrl('black-ledger', 'r-' + r)}" alt="" draggable="false">`;
const card = (r, cls = '', name = true) => `<span class="rc ${isBad(r) ? 'bad' : ''} ${cls}">${img(r)}${name ? `<b>${esc(role(r))}</b>` : ''}</span>`;
const back = `<span class="rc bk">${ic('book')}</span>`;

const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const guide = () => `<div class="blg">${ROLES.map((r) => `<div class="gr ${isBad(r) ? 'bad' : ''}"><span class="gp">${img(r)}</span><span><b>${esc(role(r))}</b><small>${esc(t('d_' + r))}</small></span></div>`).join('')}</div>`;

const game = {
  id: 'black-ledger', prefix: 'bl', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hc">${card('runner', '', false)}${card('mole', '', false)}</span>`, t('h1'), t('h1b')], [ic('people'), t('h2'), t('h2b')], [ic('gift'), t('h3'), t('h3b')], [ic('trophy'), t('h4'), t('h4b')]],
  setup: (s, host) => { const n = Math.max(R.MIN, K.app.pub.players.filter((p) => !p.spectator).length); const m = n <= R.SIZE || s.seating === 'all' ? n : Math.ceil(n / Math.ceil(n / R.SIZE)); return `<h2>${esc(t('preset'))}</h2><div class="modes blp ${host ? '' : 'ro'}">${R.PRESETS.map((x) => `<button data-set="preset" data-v='"${x}"' class="${s.preset === x ? 'on' : ''}" aria-pressed="${s.preset === x}"><b>${esc(t('p_' + x))}</b><small>${esc(t(`p_${x}_d`))}</small></button>`).join('')}</div><p class="mct">${ic('skull')} ${esc(t('moles', { n: m, m: moleCount(m, s.preset) }))}</p>${game.settings(s, host)}<h2>${esc(t('k_rules'))}</h2>${guide()}`; },
  formats: () => ({ list: ['boards', 'all'], size: R.SIZE, text: { all: 'fa_d' } }),
  settings: (s, host) => `${group(t('audit'), seg('audit', [true, false], s.audit, (v) => t(v ? 'on' : 'offS'), host), t('audit_d'))}${group(t('nights'), seg('nights', R.NIGHTS, s.nights, (n) => t('nightsN', { n }), host))}${formatRow(['boards', 'all'], s.seating, host, R.SIZE)}${group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}`,
  rulesHtml: () => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul>${guide()}<h3>${esc(t('audit'))}</h3><p>${esc(t('audit_d'))}</p>`,
  clock: () => { const T = table(); return T?.left ? T : null; },
  waitKey,
  logOf: (pub) => (pub.phase === 'play' ? table()?.log : null),
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: () => ['end', 'done', 'count', 'voted', 'hunt', 'audited'].includes(table()?.stage),
  tick: () => { if (table()?.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { stop(); Object.assign(ui, { view: null, ev: {}, sel: null, pair: [], peek: false, seen: null, notes: {}, tk: '' }); $('#game').innerHTML = ''; },
  describe(e) {
    const name = e.pid && K.nm(e.pid);
    if (e.k === 'deal') return t('l_deal', { n: e.d });
    if (e.k === 'prop') return t('l_prop', { name, n: e.q });
    if (e.k === 'voted') return t(e.ok ? 'l_votedY' : 'l_votedN', { y: e.y, n: e.q });
    if (e.k === 'go') return t('l_go', { n: e.q });
    if (e.k === 'count') return t(e.ok ? 'l_countY' : 'l_countN', { n: e.j, f: e.f });
    if (e.k === 'audit') return t(e.same ? 'l_same' : 'l_diff', { a: K.nm(e.a), b: K.nm(e.b) });
    if (e.k === 'hunt') return t(e.ok ? 'l_huntY' : 'l_huntN', { name, of: K.nm(e.of) });
    if (e.k === 'talk') return t('l_' + e.w, { name, of: K.nm(e.of) });
    if (e.k === 'win') return t('l_' + e.side);
    return ['forced', 'asks', 'hunts', 'sub', 'sit'].includes(e.k) ? t('l_' + e.k, { name }) : '';
  },
  passSolo: (pub, m) => m.a === 'say',
  render, events, results,
  actions: {
    seat: (b) => tapSeat(b.dataset.id), propose: () => send('propose'), yes: () => { if (!send('vote', { yes: true })) sfx.vote(); }, no: () => { if (!send('vote', { yes: false })) sfx.vote(); },
    good: () => { if (!send('run', { cut: false })) sfx.hand(); }, cut: () => { if (!send('run', { cut: true })) sfx.hand(); },
    audit: () => { send('audit', { x: ui.pair[0], y: ui.pair[1] }); ui.pair = []; }, accuse: () => { send('accuse', { id: ui.sel }); ui.sel = null; },
    seen: () => { K.act('seen'); ui.peek = false; sfx.ui('tap'); redraw(); }, ready: () => { K.act('ready'); sfx.ui('tap'); },
    peek: () => peek(!ui.peek), ledger: () => { sfx.page(); ledgerSheet(); },
    trust: (b) => { K.act('say', { k: 'trust', of: b.dataset.id }); K.closeModal(); }, doubt: (b) => { K.act('say', { k: 'doubt', of: b.dataset.id }); K.closeModal(); },
    note: (b) => { ui.notes[b.dataset.id] = b.dataset.n; K.closeModal(); sfx.tap(); redraw(); },
    tables: () => tablesSheet(), view: (b) => { ui.view = Number(b.dataset.t); K.closeModal(); redraw(); },
  },
};
K = createGame(game);

const stop = () => { ui.timers.forEach(clearTimeout); ui.timers = []; clearTimeout(ui.hide); };
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const mineT = () => K.app.pub?.tables?.find((x) => x.seats.includes(K.me()));
const table = () => { const p = K.app.pub; if (!p?.tables) return null; return p.tables.find((x) => x.id === ui.view) || mineT() || p.tables[0]; };
const playing = (T) => T.seats.includes(K.me());
const priv = () => K.app.priv || {};
const redraw = () => K.app.pub && render(K.app.pub);
const send = (a, x = {}) => { const e = K.act(a, { tid: table().tid, ...x }); if (!e) buzz(12); return e; };
const lead = (T) => T.lead === K.me();
const last = (T) => T.tries >= TRIES - 1;
function peek(on) {
  ui.peek = on;
  clearTimeout(ui.hide);
  if (on) { sfx.flip(); ui.seen = `${K.app.pub.round}:${table().night}`; if (table().stage !== 'deal') ui.hide = setTimeout(() => { ui.peek = false; redraw(); }, 7000); } else sfx.tap();
  redraw();
}

function tapSeat(id) {
  const T = table();
  const me = K.me();
  if (playing(T) && T.stage === 'pick' && lead(T)) { if (!send('pick', { id })) sfx.tap(); return; }
  if (playing(T) && T.stage === 'audit' && T.asker === me) { if (id === me) return; ui.pair = ui.pair.includes(id) ? ui.pair.filter((x) => x !== id) : [...ui.pair, id].slice(-2); sfx.tap(); redraw(); return; }
  if (playing(T) && T.stage === 'guess' && priv().bad) { if (priv().knows[id] || id === me) return; ui.sel = id; send('point', { id }); sfx.tap(); redraw(); return; }
  if (!['end', 'done'].includes(T.stage)) seatSheet(T, id);
}
const faces = (ids) => ids.map((id) => K.av(K.P(id), 'xs')).join('');
function seatSheet(T, id) {
  const me = K.me();
  const by = (v) => T.seats.filter((x) => T.marks[x]?.[id] === v);
  const line = (k, l) => (l.length ? `<p class="ml">${esc(t(k))} <span>${faces(l)}</span></p>` : '');
  const ran = T.jobs.map((j, i) => [i, j]).filter(([, j]) => j.crew?.includes(id));
  const mine = playing(T) && id !== me;
  K.modal(`${K.sheetHead(K.nm(id))}<div class="ss"><p class="ml">${esc(ran.length ? t('rec') : t('recNone'))} ${ran.map(([i, j]) => `<span class="jt ${j.ok ? 'ok' : 'no'}">${i + 1}${ic(j.ok ? 'check' : 'x')}</span>`).join('')}</p>${line('trustBy', by(1))}${line('doubtBy', by(-1))}${mine ? `<small>${esc(t('spoke'))}</small><div class="two2"><button class="lc-btn trust" data-action="trust" data-id="${esc(id)}">${ic('check')}<span>${esc(t('trust'))}</span></button><button class="lc-btn doubt" data-action="doubt" data-id="${esc(id)}">${ic('eye')}<span>${esc(t('doubt'))}</span></button></div><small>${esc(t('noteT'))}</small><div class="two2 n3">${['ok', 'bad', 'no'].map((n) => `<button class="lc-btn ghost ${(ui.notes[id] || 'no') === n ? 'on' : ''}" data-action="note" data-n="${n}" data-id="${esc(id)}">${n === 'no' ? '' : `<i class="nt ${n}"></i>`}<span>${esc(t('n_' + n))}</span></button>`).join('')}</div>` : ''}</div>`, { tag: 'seat' });
}
function ledgerSheet() {
  const T = table();
  const rows = T.hist.map((h) => {
    const no = T.seats.filter((id) => !h.yes.includes(id));
    const aud = T.audits.find((a) => a.job === h.job && h.fails != null);
    return `<div class="lr ${h.fails == null ? (h.ok ? '' : 'ref') : T.jobs[h.job].ok ? 'ok' : 'no'}"><div class="lh"><b>${esc(t('jobN', { n: h.job + 1 }))}</b><span>${esc(t('lgLead'))} ${K.av(K.P(h.lead), 'xs')}</span><em>${esc(h.forced ? t('lgForced') : t('lgYes', { y: h.yes.length, n: no.length }))}</em>${h.fails == null ? '' : `<strong>${esc(T.jobs[h.job].ok ? t('ok') : t('lost'))}${h.fails ? ` · ${h.fails}` : ''}</strong>`}</div><div class="lc2">${h.crew.map((id) => `<span class="${h.cut?.includes(id) ? 'cutter' : ''}">${K.av(K.P(id), 'xs')}</span>`).join('')}</div>${h.forced || !no.length ? '' : `<p class="ml sm">${esc(t('lgNo'))} <span>${faces(no)}</span></p>`}${h.cut?.length ? `<p class="ml sm red">${esc(t('lgCut'))} ${esc(h.cut.map(K.nm).join(', '))}</p>` : ''}${aud ? `<p class="ml sm au">${esc(t('lgAudit', { name: K.nm(aud.by), a: K.nm(aud.a), b: K.nm(aud.b) }))}: <b>${esc(t(aud.same ? 'same' : 'diff'))}</b></p>` : ''}</div>`;
  }).reverse().join('');
  K.modal(`${K.sheetHead(t('ledger'))}<div class="lg">${rows || `<p class="note">${esc(t('noRows'))}</p>`}</div>`, { tag: 'ledger', wide: true });
}

function topHtml(T) {
  return `<div class="jobs">${T.jobs.map((j, i) => `<span class="jb ${j.ok === true ? 'ok' : j.ok === false ? 'no' : i === T.job ? 'now' : ''}" title="${esc(t('jobNeed', { n: j.need }))}"><b>${j.ok == null ? j.q : ic(j.ok ? 'check' : 'x')}</b>${j.need > 1 && j.ok == null ? `<i>${j.need}${ic('x')}</i>` : ''}</span>`).join('')}</div><button class="lgb" data-action="ledger">${ic('book')}<span>${esc(t('ledger'))}</span></button>`;
}
function seatHtml(T, id) {
  const p = K.P(id);
  const me = K.me();
  const pv = priv();
  const mine = playing(T);
  const picks = mine && T.stage === 'pick' && lead(T);
  const asks = mine && T.stage === 'audit' && T.asker === me;
  const hunts = mine && T.stage === 'guess' && pv.bad;
  const on = T.crew.includes(id) && ['pick', 'vote', 'voted', 'run'].includes(T.stage);
  const k = ui.peek && mine && T.stage !== 'deal' ? pv.knows?.[id] : hunts && pv.knows?.[id] ? 'mole' : '';
  const tk = T.talk[id];
  const v = T.votes?.[id];
  const can = (asks && id !== me) || (hunts && !pv.knows?.[id] && id !== me) || picks;
  const cls = [on ? 'crew' : '', T.lead === id && !['guess', 'audit', 'audited'].includes(T.stage) ? 'lead' : '', id === me ? 'me' : '', p?.on || p?.bot ? '' : 'off', can ? 'can' : '', ui.pair.includes(id) && asks ? 'sel' : '', hunts && ui.sel === id ? 'sel' : '', k ? 'k-' + k : ''].join(' ');
  const hint = hunts ? Object.values(pv.point || {}).filter((x) => x === id).length : 0;
  return `<button class="seat vt ${cls}" data-action="seat" data-id="${esc(id)}" data-pid="${esc(id)}">${K.av(p, 'xs')}<b class="nm">${esc(K.rawName(p))}</b>${on ? `<i class="cr">${ic('gift')}</i>` : ''}${T.lead === id ? `<i class="ld">${ic('flag')}</i>` : ''}${v == null ? '' : `<i class="vo ${v ? 'y' : 'n'}" style="--i:${T.seats.indexOf(id)}">${ic(v ? 'check' : 'x')}</i>`}${T.wait.includes(id) ? '<i class="wt"></i>' : ''}${k ? `<i class="kn">${ic(k === 'mole' ? 'skull' : 'question')}</i>` : ''}${ui.notes[id] && ui.notes[id] !== 'no' ? `<i class="nt ${ui.notes[id]}"></i>` : ''}${hint ? `<i class="pt">${hint}</i>` : ''}${tk && !['voted', 'run'].includes(T.stage) ? `<i class="tb ${tk.k}">${ic(tk.k === 'trust' ? 'check' : 'eye')}${K.av(K.P(tk.of), 'xs')}</i>` : ''}</button>`;
}
const cols = (n) => (n <= 6 ? 'a' : n <= 9 ? 'b' : n <= 12 ? 'c' : n <= 24 ? 'd' : 'e');
const seatsHtml = (T) => `<div class="seats g${cols(T.seats.length)}">${T.seats.map((id) => seatHtml(T, id)).join('')}</div>`;
function knowsHtml(pv) {
  const l = Object.keys(pv.knows || {});
  if (!l.length) return `<p class="kw">${esc(t('kn_none'))}</p>`;
  const k = pv.role === 'lookout' ? 'kn_maybe' : pv.bad ? 'kn_pals' : 'kn_mole';
  return `<div class="kw"><span>${esc(t(k))}</span><div>${l.slice(0, 14).map((id) => `<span class="kp">${K.av(K.P(id), 'xs')}${l.length <= 6 ? `<b>${esc(K.rawName(K.P(id)))}</b>` : ''}</span>`).join('')}</div></div>`;
}
function midHtml(T, pub) {
  const pv = priv();
  if (T.stage === 'deal' && playing(T)) return `<div class="dl ${ui.peek ? 'up' : ''}"><button class="dc" data-action="peek" aria-label="${esc(t('look'))}">${ui.peek ? card(pv.role) : back}</button>${ui.peek ? `<div class="dt"><b class="${pv.bad ? 'bad' : ''}">${esc(t(pv.bad ? 'sideBad' : 'sideGood'))}</b><p>${esc(t('d_' + pv.role))}</p>${knowsHtml(pv)}</div>` : `<p class="kw">${esc(t('look'))}</p>`}</div>`;
  if (T.stage === 'count') {
    const s = T.show;
    const gap = R.flipMs(s.q);
    const good = s.q - s.fails;
    return `<div class="ct ${s.ok ? 'ok' : 'no'} q${s.q > 7 ? 'm' : s.q > 4 ? 's' : ''}" style="--end:${900 + gap * s.q + 1500}ms"><h3>${esc(t('countT', { n: T.job + 1 }))}</h3><div class="cv">${Array.from({ length: s.q }, (_, i) => `<span class="cd ${i < good ? 'g' : 'b'}" style="--d:${900 + gap * i + (i === s.q - 1 ? 1100 : 0)}ms"><i class="cb">${ic('book')}</i><i class="cf2">${ic(i < good ? 'check' : 'x')}<em>${esc(t(i < good ? 'delivered' : 'cutDone'))}</em></i></span>`).join('')}</div><strong class="st">${esc(t(s.ok ? 'ok' : 'lost'))}</strong><p>${esc(s.fails ? t(s.ok ? 'enough' : 'fails', { n: s.fails }) : t('clean'))}</p></div>`;
  }
  if (T.stage === 'audited') { const a = T.audits.at(-1); return `<div class="au2 ${a.same ? 'same' : 'diff'}"><div><span>${K.av(K.P(a.a))}<b>${esc(K.nm(a.a))}</b></span><i>${a.same ? '=' : '≠'}</i><span>${K.av(K.P(a.b))}<b>${esc(K.nm(a.b))}</b></span></div><strong class="st">${esc(t(a.same ? 'same' : 'diff'))}</strong></div>`; }
  if (T.stage === 'hunt') { const h = T.hunt; return `<div class="hu ${h.hit ? 'no' : 'ok'}"><p>${esc(h.of === K.me() ? t('huntMe') : t('huntQ', { name: K.nm(h.of) }))}</p><div class="hx"><span class="ha">${K.av(K.P(h.of))}</span><span class="hr">${h.hit ? card('bookkeeper') : back}</span></div><strong class="st">${esc(t(h.hit ? 'huntHit' : 'huntMiss'))}</strong></div>`; }
  if (T.stage === 'end' || T.stage === 'done') return endHtml(T);
  return seatsHtml(T);
}
function endHtml(T) {
  const r = T.res;
  if (!r) return '';
  const l = T.seats.slice().sort((a, b) => isBad(T.role[a]) - isBad(T.role[b]) || (T.role[a] === 'runner') - (T.role[b] === 'runner') || (T.role[a] === 'mole') - (T.role[b] === 'mole'));
  return `<div class="ed ${r.side}"><h3>${esc(t(r.side === 'good' ? 'winGood' : 'winBad'))}</h3><p>${esc(t(r.why === 'jobs' ? 'why_jobs_' + r.side : 'why_' + r.why))}</p><div class="rs g${cols(l.length)}">${l.map((id, i) => `<span class="rr ${isBad(T.role[id]) ? 'bad' : ''} ${id === K.me() ? 'me' : ''}" style="--i:${i}">${img(T.role[id])}${K.av(K.P(id), 'xs')}<b>${esc(K.rawName(K.P(id)))}</b><small>${esc(role(T.role[id]))}</small></span>`).join('')}</div></div>`;
}
function sayHtml(T) {
  const me = K.me();
  const q = T.jobs[T.job]?.q;
  const L = (k, x) => `<b>${esc(t(k, x))}</b>`;
  const pv = priv();
  const mine = playing(T);
  const no = T.stage === 'pick' || T.stage === 'vote' ? `<small>${esc(last(T) ? t('tryLast') : t('tryN', { n: T.tries + 1 }))}${T.jobs[T.job].need > 1 ? ` · ${esc(t('jobNeed', { n: T.jobs[T.job].need }))}` : ''}</small>` : '';
  switch (T.stage) {
    case 'pick': return (mine && lead(T) ? L('leadMe', { n: q }) : L('leadOf', { name: K.nm(T.lead), n: q })) + no;
    case 'vote': return L('voteQ', { name: K.nm(T.lead), n: T.crew.length }) + no;
    case 'voted': { const h = T.hist.at(-1); return L(h.ok ? 'votedYes' : 'votedNo', { y: h.yes.length }); }
    case 'run': return mine && T.crew.includes(me) ? L('runMe') : L('runOf', { n: T.crew.length });
    case 'audit': return mine && T.asker === me ? L('auditMe') : L('auditOf', { name: K.nm(T.asker) });
    case 'guess': return mine && pv.role === 'cleaner' ? L('guessMe') : mine && pv.bad ? L('guessPal') : L('guessOf', { name: K.nm(T.hunter) });
    default: return '';
  }
}
const btn = (cls, a, label, x = '') => `<button class="lc-btn ${cls}" data-action="${a}" ${x}>${label}</button>`;
function barHtml(T, pub) {
  const me = K.me();
  const pv = priv();
  if (!playing(T)) return mineT() ? btn('primary wide', 'view', esc(t('mine')), `data-t="${mineT().id}"`) : pub.tables.length > 1 ? btn('ghost wide', 'tables', esc(t('tables'))) : `<p class="note">${esc(t('seatSoon'))}</p>`;
  const wait = `<p class="note">${T.wait.length ? esc(t('waitN', { n: T.wait.length })) : ''}</p>`;
  if (T.stage === 'deal') { const ok = ui.seen === `${pub.round}:${T.night}`; return T.wait.includes(me) ? btn('big primary wide', ok ? 'seen' : 'peek', esc(t(ok ? 'gotit' : 'turnCard'))) : wait; }
  if (T.stage === 'pick' && lead(T)) { const n = T.jobs[T.job].q; return btn('big primary wide', 'propose', esc(t(last(T) ? 'sendLast' : 'send', { a: T.crew.length, n })), T.crew.length === n ? '' : 'disabled'); }
  if (T.stage === 'vote') return pv.vote == null ? `<div class="rx">${btn('yes', 'yes', `${ic('check')}<span>${esc(t('yes'))}</span>`)}${btn('no', 'no', `${ic('x')}<span>${esc(t('no'))}</span>`)}</div>` : `<p class="note">${esc(t('votedMe'))}<small>${T.wait.length ? esc(t('waitN', { n: T.wait.length })) : ''}</small></p>`;
  if (T.stage === 'run') return T.crew.includes(me) ? (pv.play ? `<p class="note">${esc(t('runDone'))}<small>${T.wait.length ? esc(t('waitN', { n: T.wait.length })) : ''}</small></p>` : `<div class="rx run">${btn('yes', 'good', `${ic('gift')}<span>${esc(t('deliver'))}</span>`)}${btn('no', 'cut', `${ic('x')}<span>${esc(t('cut'))}</span>`)}</div>`) : wait;
  if (T.stage === 'audit' && T.asker === me) return btn('big primary wide', 'audit', esc(t('ask')), ui.pair.length === 2 ? '' : 'disabled');
  if (T.stage === 'guess' && pv.role === 'cleaner') return btn('big danger wide', 'accuse', esc(ui.sel ? t('name1', { name: K.nm(ui.sel) }) : t('guessMe')), ui.sel ? '' : 'disabled');
  if (T.stage === 'end') { const rd = T.ready?.includes(me); return `<div class="rx">${btn('ghost', 'ledger', `${ic('book')}<span>${esc(t('openLedger'))}</span>`)}${btn('primary', 'ready', esc(rd ? t('nextWait') : t(T.night >= pub.settings.nights ? 'last' : 'nextNight')), rd ? 'disabled' : '')}</div>`; }
  if (T.stage === 'done') return `<p class="note">${esc(t('done'))}</p>`;
  return T.stage === 'pick' ? '' : wait;
}
function meHtml(T) {
  if (!playing(T)) return `<p class="note">${esc(t('watching', { n: T.id }))}</p>`;
  const pv = priv();
  if (!pv.role) return '';
  return `<button class="mc2 ${ui.peek ? 'up' : ''}" data-action="peek" aria-pressed="${ui.peek}">${ui.peek ? card(pv.role, '', false) : back}<span>${ui.peek ? `<b class="${pv.bad ? 'bad' : ''}">${esc(role(pv.role))}</b><small>${esc(t('d_' + pv.role))}</small>` : `<b>${esc(t('look'))}</b>`}</span>${ic('eye')}</button>`;
}
function tablesSheet() {
  const pub = K.app.pub;
  K.modal(`${K.sheetHead(t('tables'))}<div class="tbs">${pub.tables.map((T) => `<button data-action="view" data-t="${T.id}" class="${T === table() ? 'on' : ''}"><span class="tn"><b>${esc(t('table', { n: T.id }))}</b><small>${T.won} : ${T.lost}</small></span><span class="ta">${faces(T.seats)}</span></button>`).join('')}</div>`, { tag: 'tables', wide: true });
}

function render(pub) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  if (!$('.bl')) { $('#game')._h = null; $('#game').innerHTML = '<div class="bl"><div class="bl-top"></div><div class="bl-mid"></div><div class="bl-say"></div><div class="bl-bar"></div><div class="bl-me"></div></div>'; }
  const tk = `${T.id}:${T.stage}:${T.night}:${T.job}:${T.tries}`;
  if (tk !== ui.tk) { if (T.stage === 'deal') ui.notes = {}; if (T.stage === 'deal' || ui.tk.includes(':deal:')) ui.peek = false; ui.tk = tk; ui.pair = []; ui.sel = null; }
  $('#phaseTitle').textContent = ['end', 'done'].includes(T.stage) ? t('gameName') : t('jobN', { n: T.job + 1 });
  $('#phaseSub').textContent = pub.tables.length > 1 ? t('table', { n: T.id }) : pub.settings.nights > 1 ? t('nightN', { n: T.night, m: pub.settings.nights }) : t('p_' + pub.settings.preset);
  const need = T.wait.includes(K.me());
  $('.bl').className = `bl s-${T.stage} ${playing(T) ? '' : 'watch'} ${need ? 'need' : ''}`;
  setHtml($('.bl-top'), topHtml(T));
  setHtml($('.bl-mid'), midHtml(T, pub));
  setHtml($('.bl-say'), sayHtml(T));
  setHtml($('.bl-bar'), barHtml(T, pub));
  setHtml($('.bl-me'), meHtml(T));
  document.body.classList.toggle('sh-my-turn', need);
}

const seatEl = (id) => $(`.seat[data-pid="${CSS.escape(id)}"]`);
const panOf = (id) => { const r = seatEl(id)?.getBoundingClientRect(); return r ? Math.max(-0.7, Math.min(0.7, ((r.left + r.width / 2) / innerWidth - 0.5) * 1.4)) : 0; };
function events(_, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  const T = table();
  if (!T) return;
  const old = ui.ev[T.id];
  ui.ev = { ...ui.ev, [T.id]: T.log.at(-1)?.n || 0 };
  if (fresh) { setMood('play'); setHeat(0.15); if (T.stage === 'deal' && T.night === 1) sfx.deal(); return; }
  if (old == null) return;
  for (const e of T.log.filter((x) => x.n > old).slice(-4)) one(e, T);
  const pT = prev?.tables?.find((x) => x.id === T.id);
  if (pT && T.crew.length > pT.crew.length && T.stage === 'pick') { const id = T.crew.find((x) => !pT.crew.includes(x)); sfx.pick(panOf(id)); const s = seatEl(id); if (s) move(s, 'pop'); }
  if (T.wait.includes(K.me()) && pT && !(pT.wait || []).includes(K.me())) { sfx.turn(); buzz(28); }
  const edge = T.won + 1 >= T.goal || T.lost + 1 >= T.goal;
  setHeat(['end', 'done', 'deal'].includes(T.stage) ? 0 : ['guess', 'hunt'].includes(T.stage) ? 1 : T.stage === 'run' || T.stage === 'count' ? (edge ? 1 : 0.7) : edge ? 0.6 : 0.25);
}
function one(e, T) {
  const me = K.me();
  const pan = e.pid ? panOf(e.pid) : 0;
  if (e.k === 'deal') sfx.deal(); else if (e.k === 'prop') { sfx.prop(); later(60, () => T.crew.forEach((id) => { const s = seatEl(id); if (s) move(s, 'pop'); })); } else if (e.k === 'voted') {
    sfx.votes(e.q, e.ok);
    later(950, () => { if (e.ok) wave('.bl-say', { color: GOLD, size: 240 }); else shake(0.3); });
  } else if (e.k === 'forced') { slam(t('tryLast'), { color: RED, ms: 1300, rays: false }); shake(0.3); } else if (e.k === 'go') sfx.go(); else if (e.k === 'count') {
    const s = T.show;
    if (!s) return;
    const gap = R.flipMs(s.q);
    for (let i = 0; i < s.q; i++) {
      const end = i === s.q - 1;
      if (end) later(900 + gap * i, () => sfx.roll());
      later(900 + gap * i + (end ? 1100 : 0), () => { if (i < s.q - s.fails) sfx.good(i); else { sfx.bad(); shake(0.45); flash('#b3261a', 0.16); burst($$('.cd')[i], { n: 16, colors: [RED, '#7a2016'] }); } });
    }
    later(900 + gap * s.q + 1500, () => { if (s.ok) { sfx.ok(); burst('.ct .st', { n: 30 }); wave('.ct .st', { color: GOLD, size: 260 }); } else { sfx.lost(); shake(0.7); buzz([40, 40, 60]); } });
  } else if (e.k === 'asks') sfx.asks(); else if (e.k === 'audit') { sfx.audit(); later(800, () => wave('.au2 .st', { color: e.same ? GOLD : RED, size: 220 })); } else if (e.k === 'hunts') { sfx.hunts(); slam(role('cleaner'), { sub: K.nm(e.pid), color: RED, ms: 1900, tone: 'light', art: img('cleaner') }); } else if (e.k === 'hunt') {
    sfx.hunt();
    later(2500, () => { if (e.ok) { sfx.lost(); shake(0.8); flash('#b3261a', 0.3); } else { sfx.ok(); burst('.hx', { n: 34 }); } });
  } else if (e.k === 'talk') { if (e.of === me) { sfx.talk(pan); if (e.w === 'doubt') buzz(14); } else if (T.seats.length <= 12) sfx.talk(pan); } else if (e.k === 'win') {
    const w = T.res?.win.includes(me);
    if (w) { sfx.win(); fireworks(3); } else sfx.lose();
    later(120, () => slam(t(e.side === 'good' ? 'winGood' : 'winBad'), { sub: playing(T) ? t(w ? 'youWin' : 'youLose') : '', color: e.side === 'good' ? GOLD : RED, ms: 1700 }));
  }
}

function results(pub, { fresh }) {
  stop();
  document.body.classList.remove('sh-my-turn');
  const list = K.ranked();
  const tie = list.length > 1 && list[0].score === list[1].score;
  const aw = Object.entries(pub.result.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  const one1 = pub.result.last.length === 1 && pub.result.last[0].side;
  setHtml($('#results'), `<div class="res-side">${K.podium(list)}<div class="sh-hero"><h2>${esc(one1 && pub.settings.nights === 1 ? t(one1 === 'good' ? 'winGood' : 'winBad') : tie ? t('overTie') : t('overT', { name: K.rawName(list[0]) }))}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(list)}</div></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('p_' + pub.settings.preset);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (list[0]?.score === K.P(K.me())?.score) { sfx.win(); fireworks(4); } else if (K.P(K.me())) sfx.lose();
}

document.addEventListener('keydown', (e) => {
  if (K.covered() || K.app.pub?.phase !== 'play' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key.toLowerCase() === 'l') { game.actions.ledger(); return; }
  if (e.key.toLowerCase() === 'r') { if (priv().role) peek(!ui.peek); return; }
  const n = Number(e.key);
  const b = n ? $$('.bl-bar button')[n - 1] : null;
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});
for (const r of ROLES) new Image().src = artUrl('black-ledger', 'r-' + r);
K.boot();
