import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang, onLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { slam, move, flash, shake, sparks, burst, fly, word } from '../../shared/juice.js';
import { soundRows } from '../../shared/fxmenu.js';
import * as R from './rules.js';
import { LIBRARY } from './library.js';
import { need, x, img, onData } from './data.js';
import * as A from './stage-audio.js';
import { sfx, buzz } from './fx.js';

const local = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };
const FRESH = () => ({ page: 0, vote: {}, q: 0, lineKey: '', stepKey: '', seen: 0, tab: 'people', lf: 'all', find: '', f: {}, claim: {}, book: 0, found: null, handled: new Set(), first: 0, th: null, pk: null, lk: {}, cf: null, won: false, over: false });
const ui = FRESH();
let K;
let size = local.get('vc-size', 1);
const LIVE = ['scene', 'end', 'replay'];
const app = () => K.app;
const cid = () => app().pub?.settings.case || R.byId().id;
const lib = () => R.byId(cid());
const pack = () => need(cid(), 'pack');
const tbl = () => { const p = app().pub; return p.tables?.find((q) => q.id === app().priv.tb) || p.tables?.[0]; };
const castOf = (r) => { const p = pack(); return p.cast.find((c) => c.id === r) || (p.narrator.id === r ? p.narrator : p.victim); };
const cname = (r) => x(castOf(r)?.name);
const place = (id) => x(pack().places.find((q) => q.id === id)?.name);
const pidRole = (id) => Object.keys(tbl()?.seats || {}).find((r) => tbl().seats[r] === id);
const whoIs = (id) => { const r = pidRole(id); return r ? cname(r) : K.nm(id); };
const face = (r, cls = '') => `<span class="fc ${cls}">${img(cid(), `who-${r}`)}</span>`;
const myRole = () => app().priv.role;
const N = () => lib().acts || 2;
const v2 = () => !!lib().proofs;
const askable = (r) => { const p = tbl().seats[r]; return !p || !!K.P(p)?.bot; };
const inPlay = () => !!myRole() || (!!app().pub.det && !!tbl()?.room?.includes(K.me()));
const members = (q) => (app().pub.det ? q.room || [] : Object.values(q.seats).filter(Boolean));
const actData = (a) => need(cid(), 'act-' + a);
const proofOf = (id) => { for (let a = 1; a <= Math.min(N(), app().pub.act); a++) { const p = actData(a)?.proofs?.find((q) => q.id === id); if (p) return p; } return null; };
const lockList = () => Array.from({ length: Math.min(N(), app().pub.act) }, (_, i) => actData(i + 1)?.locks || []).flat();
const openLocks = () => lockList().filter((k) => !tbl().locks?.[k.id]);
const nkey = () => `vc-n-${app().pub.code}-${app().pub.round}-${cid()}`;
const notes = () => local.get(nkey(), { pin: [], sus: {}, text: '' });
const saveNotes = (f) => { const n = notes(); f(n); local.set(nkey(), n); };
const seg = (k, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const btn = (a, label, { cls = '', icon = '', data = '', off = false } = {}) => `<button class="lc-btn ${cls}" data-action="${a}" ${data} ${off ? 'disabled' : ''}>${icon ? ic(icon) : ''}<span>${esc(label)}</span></button>`;
const played = () => local.get('vc-played', []);

function coverHtml(c, big = false) {
  const tags = [t('pl_' + c.place), ...c.types.map((k) => t('ty_' + k)), ...c.moods.slice(0, 2).map((k) => t('mo_' + k))];
  return `<span class="cv" style="--ac:${c.accent}">${img(c.id, 'cover')}${played().includes(c.id) ? `<em>${esc(t('played'))}</em>` : ''}</span><span class="ci"><b>${esc(x(c.title))}</b><span class="hk">${esc(x(c.hook))}</span><small>${esc(x(c.setting))}</small><small>${esc([t('people', { a: c.min, b: c.max }), t('mins', { n: c.minutes }), t('d' + c.difficulty), t('sc' + c.scare)].join(' · '))}</small>${big ? `<small>${esc(t('notes'))}: ${esc(x(c.notes))}</small>` : ''}<span class="tgs">${tags.map((g) => `<i>${esc(g)}</i>`).join('')}</span></span>`;
}
const FILTER = { place: (c) => [c.place], type: (c) => [...c.types, ...c.moods], len: (c) => [c.minutes > 30 ? 'long' : 'short'], size: (c) => Array.from({ length: c.max - c.min + 1 }, (_, i) => c.min + i) };
function library() {
  const host = K.isHost();
  const pick = (k, label, name) => { const vals = [...new Set(LIBRARY.flatMap(FILTER[k]))].sort((a, b) => (a > b ? 1 : -1)); return `<div class="flt"><b>${esc(label)}</b><div>${[null, ...vals].map((v) => `<button data-action="filter" data-k="${k}" data-x='${JSON.stringify(v)}' class="${(ui.f[k] ?? null) === v ? 'on' : ''}">${esc(v === null ? t('all') : name(v))}</button>`).join('')}</div></div>`; };
  const list = LIBRARY.filter((c) => Object.entries(ui.f).every(([k, v]) => v == null || FILTER[k](c).includes(v)));
  return `${K.sheetHead(t('library'))}${pick('place', t('f_where'), (v) => t('pl_' + v))}${pick('type', t('f_type'), (v) => t((['deduction', 'emotion', 'comedy', 'scary'].includes(v) ? 'ty_' : 'mo_') + v))}${pick('len', t('f_len'), (v) => t('len_' + v))}${pick('size', t('f_size'), (v) => t('sizeN', { n: v }))}
    <div class="shelf">${list.map((c) => `<div class="bk ${c.id === cid() ? 'on' : ''}">${coverHtml(c, true)}${host ? btn('choose', t(c.id === cid() ? 'chosen' : 'pick'), { cls: c.id === cid() ? 'ghost' : 'primary', data: `data-id="${c.id}"` }) : ''}</div>`).join('') || `<p class="muted">${esc(t('none'))}</p>`}</div>`;
}

const game = {
  id: 'velvet-case', prefix: 'vc', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['sound', t('f_voice')]],
  how: () => [['book', 1], ['target', 2], ['chat', 3], ['eye', 4]].map(([i, n]) => [`<span class="hs">${ic(i)}</span>`, t('h' + n), t(`h${n}b`)]),
  pick: (s, host) => `<button class="bk1" data-action="library">${img(s.case, 'cover')}<span><small>${esc(t('pickT'))}</small><b>${esc(x(R.byId(s.case).title))}</b><small>${esc(x(R.byId(s.case).setting))}</small></span><em>${esc(t(host ? 'change' : 'look'))}</em></button>`,
  setup: (s, host) => `<div class="pickd">${coverHtml(R.byId(s.case), true)}</div>${btn('library', t(host ? 'change' : 'library'), { cls: 'wide', icon: 'book' })}${game.settings(s, host)}<p class="muted sm">${esc(t('split'))}</p>`,
  settings: (s, host) => group(t('mode'), seg('mode', R.MODES, s.mode, (v) => t('mode_' + v), host), t('mode_d')) + group(t('sound'), seg('sound', R.SOUND, s.sound, (v) => t(v), host), t('sound_d')) + group(t('timer'), seg('timer', R.TIMERS, s.timer, (v) => t(v), host), t('timer_d')),
  rulesHtml: () => `<ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul><p>${esc(t('split'))}</p>`,
  waitingFor: (pub) => (['cast', 'read', 'search', 'talk', 'prove', 'vote'].includes(pub.stage) ? waiting(pub) : []),
  waitKey: (pub) => pub.stage + pub.step,
  hideTimer: (pub) => [...LIVE, 'count'].includes(pub.stage),
  tick: () => sfx.tick(),
  reset: () => { clearTimeout(ui.t1); clearTimeout(ui.t2); Object.assign(ui, FRESH()); A.closeCase(); $('#game').innerHTML = ''; document.body.removeAttribute('data-place'); },
  logOf: () => (pack() ? (app().priv.log || []).map((e) => ({ ...e, k: 'v_' + e.k })) : []),
  describe: (e) => (pack() ? entry({ ...e, k: e.k.replace(/^v_/, '') })?.text : ''),
  render, events, results,
  preview: () => '',
  actions: {
    library: () => K.modal(library(), { tag: 'library', wide: true, cls: 'vc-lib' }),
    filter: (b) => { ui.f[b.dataset.k] = JSON.parse(b.dataset.x); sfx.ui('tap'); refresh('library'); },
    choose: (b) => { K.hostAct('settings', { patch: { case: b.dataset.id } }); sfx.take(); K.closeModal(); },
    role: (b) => { K.act('role', { r: b.dataset.r }); sfx.take(); },
    ready: () => { K.act('ready'); sfx.ui('tap'); },
    page: (b) => { ui.page = Math.max(0, ui.page + Number(b.dataset.d)); sfx.page(); body(true); },
    size: () => { size = (size + 1) % 3; local.set('vc-size', size); sfx.ui('tap'); document.body.dataset.sub = size; fitAll(); },
    pause: () => { K.act('pause'); sfx.ui('tap'); }, skip: () => { K.act('skip'); sfx.ui('tap'); },
    again: () => { const l = curLine(); if (l) { A.speak(l.id, { solo: true }); if (l.on) A.cue(l.on, { solo: true }); } },
    search: (b) => { if (!(app().priv.picks > 0)) { move(b, 'shake'); K.toast(t('err_no_picks')); return; } ui.from = b; K.act('search', { at: b.dataset.p }); sfx.place(); },
    clue: (b) => openClue(b.dataset.c),
    show: (b) => { K.act('show', { c: b.dataset.c }); K.closeModal(); },
    book: () => { K.modal(`${K.sheetHead(t('book'))}<div class="bookall">${pages().map((p) => `<section>${p}</section>`).join('')}</div>`, { tag: 'book', wide: true, cls: 'vc-sheet' }); },
    clues: () => K.modal(cluesHtml(), { tag: 'clues', wide: true, cls: 'vc-sheet' }),
    file: () => K.modal(fileHtml(), { tag: 'file', wide: true, cls: 'vc-sheet' }),
    tab: (b) => { ui.tab = b.dataset.x; refresh('file'); sfx.page(); },
    sus: (b) => { saveNotes((n) => { n.sus[b.dataset.r] = ((n.sus[b.dataset.r] || 0) + 1) % 4; }); refresh('file'); sfx.write(); },
    log: () => { K.modal(logHtml(), { tag: 'vlog', wide: true, cls: 'vc-sheet' }); ui.seen = app().priv.log?.length || 0; badge(); toEnd(); },
    lf: (b) => { ui.lf = b.dataset.x; refresh('vlog'); toEnd(); }, newest: () => toEnd(true),
    pin: (b) => { const k = Number(b.dataset.i); saveNotes((n) => { n.pin = n.pin.includes(k) ? n.pin.filter((v) => v !== k) : [...n.pin, k]; }); refresh('vlog'); sfx.write(); },
    hear: (b) => { A.speak(b.dataset.id, { solo: true }); if (b.dataset.on) A.cue(b.dataset.on, { solo: true }); },
    claim: () => { const c = app().priv; const last = [...(c.log || [])].reverse().find((e) => e.k === 'line' && lineById(e.id)?.time); ui.claim = { who: myRole(), pl: null, at: ui.claim.at || (last && lineById(last.id).time) || '21:00' }; K.modal(claimHtml(), { tag: 'claim', cls: 'vc-sheet' }); },
    cset: (b) => { ui.claim[b.dataset.k] = b.dataset.x; sfx.ui('tap'); refresh('claim'); },
    ctime: (b) => { const [h, m] = ui.claim.at.split(':').map(Number); const v = (h * 60 + m + Number(b.dataset.d) + 1440) % 1440; ui.claim.at = `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; sfx.ui('tap'); refresh('claim'); },
    csay: () => { if (!ui.claim.pl) { move($('.cl-pl'), 'shake'); return; } K.act('claim', { who: ui.claim.who, pl: ui.claim.pl, at: ui.claim.at }); sfx.write(); K.closeModal(); },
    note: () => { ui.to = ''; K.modal(noteHtml(), { tag: 'note', cls: 'vc-sheet' }); if (!('ontouchstart' in window)) $('#vnote')?.focus(); },
    to: (b) => { ui.draft = $('#vnote').value; ui.to = b.dataset.x; refresh('note'); $('#vnote').value = ui.draft; },
    nsend: () => { const v = $('#vnote').value.trim(); if (!v) { move($('#vnote'), 'shake'); return; } K.act('note', { text: v, ...(ui.to ? { to: ui.to } : {}) }); sfx.write(); K.closeModal(); },
    asks: () => K.modal(askHtml(), { tag: 'ask', cls: 'vc-sheet' }),
    asked: (b) => { K.act('question', { r: b.dataset.r, i: Number(b.dataset.i) }); sfx.ui('tap'); K.closeModal(); },
    sound: () => K.modal(soundHtml(), { tag: 'vsound', cls: 'vc-sheet' }),
    spk: () => { ui.spk = !A.speakerOn(); local.set('vc-spk', { code: app().pub.code, on: ui.spk }); A.speaker(ui.spk); ui.stepKey = ''; stageAudio(); refresh('vsound'); },
    opt: (b) => { ui.vote[b.dataset.q] = b.dataset.x; sfx.ui('tap'); const n = pack().questions.length; if (ui.q < n) ui.q++; body(true); },
    qgo: (b) => { ui.q = Number(b.dataset.i); sfx.ui('tap'); body(true); },
    lock: () => { K.act('vote', ui.vote); sfx.vote(); buzz(30); },
    revote: () => { ui.q = 0; ui.edit = true; body(true); },
    honest: () => { K.act('honest'); sfx.ui('stamp'); },
    theory: (b) => { ui.th = { p: b.dataset.p, x: null, cards: [] }; sfx.page(); body(true); },
    thback: () => { ui.th = null; sfx.ui('tap'); body(true); },
    thans: () => K.modal(ansHtml(), { tag: 'ans', cls: 'vc-sheet' }),
    thx: (b) => { ui.th.x = b.dataset.x; sfx.ui('tap'); K.closeModal(); body(); dock(app().pub, app().priv); },
    thcards: () => { ui.pk = { for: 'th', max: proofOf(ui.th.p).need, sel: [...ui.th.cards], a: app().pub.act }; K.modal(evidHtml(), { tag: 'evid', wide: true, cls: 'vc-sheet' }); },
    thhint: () => { K.act('hint', { id: ui.th.p }); sfx.page(); },
    thgo: () => { const h = ui.th; if (!h.x) { move($('.th-a'), 'shake'); return; } if (h.cards.length !== proofOf(h.p).need) { move($('.th-s'), 'shake'); return; } K.act('propose', { p: h.p, x: h.x, cards: h.cards }); sfx.place(); },
    thpass: () => { K.act('propose', { p: ui.th.p }); sfx.ui('tap'); },
    second: (b) => { K.act('second', { v: Number(b.dataset.v) }); sfx.ui('tap'); },
    press: () => { ui.pk = null; K.modal(pressHtml(), { tag: 'press', wide: true, cls: 'vc-sheet' }); },
    pressl: (b) => { ui.pk = { for: 'press', max: 1, sel: [], line: b.dataset.l, a: app().pub.act }; sfx.ui('tap'); K.modal(evidHtml(), { tag: 'evid', wide: true, cls: 'vc-sheet' }); },
    evact: (b) => { ui.pk.a = Number(b.dataset.a); refresh('evid'); $('.kit-sheet .lc-sheet').scrollTop = 0; },
    ev: (b) => { const k = ui.pk; const c = b.dataset.c; if (k.sel.includes(c)) k.sel = k.sel.filter((y) => y !== c); else { k.sel.push(c); if (k.sel.length > k.max) k.sel.shift(); } sfx.ui('tap'); refresh('evid'); },
    evok: () => { const k = ui.pk; if (!k.sel.length) return; if (k.for === 'press') K.act('press', { l: k.line, c: k.sel[0] }); else ui.th.cards = [...k.sel]; K.closeModal(); sfx.show(); if (k.for === 'th') { body(); dock(app().pub, app().priv); } },
    locks: () => K.modal(locksHtml(), { tag: 'locks', cls: 'vc-sheet' }),
    lkey: (b) => { const v = (ui.lk[b.dataset.k] ||= []); if (b.dataset.v === '<') v.pop(); else if (v.length < Number(b.dataset.n) && (b.dataset.o !== '1' || !v.includes(b.dataset.v))) v.push(b.dataset.v); sfx.ui('tap'); refresh('locks'); },
    ltry: (b) => { const k = lockList().find((q) => q.id === b.dataset.k); const v = ui.lk[k.id] || []; if (v.length !== k.len) { move(b, 'shake'); return; } K.act('unlock', { k: k.id, v: v.join(k.kind === 'code' ? '' : ',') }); ui.lk[k.id] = []; sfx.place(); refresh('locks'); },
    lhint: (b) => { K.act('hint', { id: b.dataset.k }); sfx.page(); },
    cfend: () => { K.closeModal(); },
    late: () => lateSheet(), taker: (b) => { K.act('take', { tb: Number(b.dataset.tb), r: b.dataset.r }); K.closeModal(); sfx.take(); },
    newcase: () => { K.hostAct('lobby'); },
  },
};
game.pass = false;
K = createGame(game);
document.body.dataset.sub = size;
document.addEventListener('input', (e) => {
  if (e.target.id === 'vamb') { A.setAmbience(e.target.value / 100); e.target.style.setProperty('--v', `${e.target.value}%`); e.target.parentNode.querySelector('b').textContent = e.target.value; }
  if (e.target.id === 'vfind') { ui.find = e.target.value; setHtml($('.lg-list'), logList()); }
  if (e.target.id === 'vtext') saveNotes((n) => { n.text = e.target.value.slice(0, 4000); });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'vnote') game.actions.nsend(); });
onData(() => { if (app().pub && app().pub.phase !== 'lobby') { render(app().pub, app().priv, {}); ['vlog', 'file', 'clues', 'clue', 'book', 'ask', 'late', 'evid', 'press', 'locks', 'ans', 'confront'].forEach(refresh); if (app().pub.phase === 'over') results(app().pub); } });
onLang(() => setTimeout(() => { ['library', 'file', 'vlog', 'clues', 'claim', 'note', 'ask', 'vsound', 'clue', 'evid', 'press', 'locks', 'ans', 'confront'].forEach(refresh); ui.stepKey = ''; }, 0));

function refresh(tag) {
  if (K.modalTag() !== tag) return;
  const html = { library, file: fileHtml, vlog: logHtml, clues: cluesHtml, claim: claimHtml, note: noteHtml, ask: askHtml, vsound: soundHtml, clue: () => clueSheet(ui.open), late: lateHtml, evid: evidHtml, press: pressHtml, locks: locksHtml, ans: ansHtml, confront: confrontHtml }[tag]?.();
  const el = $('.kit-sheet .lc-sheet');
  if (html == null || !el || (tag === 'file' && document.activeElement?.id === 'vtext')) return;
  const y = el.scrollTop; const list = $('.lg-list', el)?.scrollTop;
  setHtml(el, html);
  el.scrollTop = y;
  if (list != null) $('.lg-list', el).scrollTop = list;
}
function waiting(pub) {
  const out = [];
  for (const q of pub.tables || []) for (const id of pub.stage === 'cast' ? q.room || [] : members(q)) {
    const p = id && K.P(id);
    if (!p || p.bot || !p.on) continue;
    if (pub.stage === 'prove') { if (!q.prop?.yes.includes(id) && proofsLeft(q).length) out.push(id); } else if (pub.stage === 'vote' ? !q.voted?.includes(id) : !pub.ready?.[id]) out.push(id);
  }
  return out;
}

const proofsLeft = (q) => (lib().proofs || []).filter((p) => p[1] === app().pub.act && !q.proofs[p[0]]?.end);
function sceneNow() {
  const p = app().pub;
  if (p.stage === 'end') { const e = need(cid(), 'end'); const want = lib().ends[tbl().end]?.id; return e?.scenes.find((q) => q.id === want); }
  return p.act > N() + 1 ? null : need(cid(), `act-${p.act}`)?.scenes.find((q) => q.id === p.ref);
}
const curLine = () => { const p = app().pub; if (p.stage === 'replay') return need(cid(), 'end') && { ...need(cid(), 'end').replay[p.line], id: `R-${p.line + 1}` }; return sceneNow()?.lines[p.line]; };
function lineById(id) {
  const p = app().pub;
  for (const b of tbl()?.broke || []) { const l = need(cid(), 'broke-' + b)?.lines.find((q) => q.id === id); if (l) return l; }
  for (let a = 0; a <= N() + 1; a++) if (a <= p.act || p.phase === 'over') { const l = need(cid(), `act-${a}`)?.scenes.flatMap((s) => s.lines).find((q) => q.id === id); if (l) return l; }
  if (p.act >= N() + 2 || p.phase === 'over') return need(cid(), 'end')?.scenes.flatMap((s) => s.lines).find((q) => q.id === id);
  return null;
}

function entry(e) {
  const c = (id) => x(need(cid(), 'card-' + id)?.name) || '…';
  const nm = e.by && whoIs(e.by);
  if (e.k === 'line') { const l = lineById(e.id); return l ? { g: 'story', who: l.by, name: cname(l.by), text: x(l.text), id: l.id, on: l.on, time: l.time } : null; }
  if (e.k === 'found') return { g: 'clue', icon: 'eye', text: t('e_found', { p: place(e.at), c: c(e.c) }), c: e.c, own: 1 };
  if (e.k === 'shown') return { g: 'clue', icon: 'hand', text: t('e_shown', { name: nm, c: c(e.c) }), c: e.c };
  if (e.k === 'surfaced') return { g: 'clue', icon: 'spark', text: t('e_surfaced', { c: e.c.map(c).join(getLang() === 'zh' ? '、' : ', ') }), c: e.c.length === 1 ? e.c[0] : null };
  if (e.k === 'claim') return { g: 'said', who: pidRole(e.by), text: t('e_claim', { name: nm, at: e.at, who: e.who === pidRole(e.by) ? t('selfOf') : cname(e.who), p: place(e.pl) }) };
  if (e.k === 'note') return { g: 'said', who: pidRole(e.by), text: t('e_note', { name: nm, x: e.x }) };
  if (e.k === 'whisper') return { g: 'said', who: pidRole(e.by), own: 1, text: e.by === K.me() ? t('e_whisperTo', { name: whoIs(e.to), x: e.x }) : t('e_whisperBy', { name: nm, x: e.x }) };
  if (e.k === 'told') return { g: 'said', who: e.r, text: t('e_told', { who: cname(e.r), x: second(x(need(cid(), `tell-${e.r}-${e.act}`)?.text)) }) };
  if (e.k === 'asked') { const q = pack().ask[e.r]?.[e.q - 1]; return { g: 'said', who: e.r, id: `W-${e.r}-${e.q}`, text: `${x(q?.q)} — ${t('e_ans', { who: cname(e.r), x: x(need(cid(), `answer-${e.r}-${e.q}`)?.text) })}` }; }
  if (e.k === 'proved' || e.k === 'failed') { const d = need(cid(), 'proof-' + e.p); return { g: 'story', icon: e.k === 'proved' ? 'check' : 'x', id: `Q-${e.p}`, text: t('e_' + e.k, { x: x(d?.text) || '…' }), good: e.k === 'proved' }; }
  if (e.k === 'wrong') return { g: 'story', icon: 'warn', text: t(e.half ? 'e_half' : 'e_wrong', { n: e.left }) };
  if (e.k === 'opened') { const k = lockList().find((q) => q.id === e.lk); return { g: 'clue', icon: 'lock', text: t(e.late ? 'e_late' : 'e_opened', { name: nm || '', x: x(k?.name) || '…' }) }; }
  if (e.k === 'broke') { const d = need(cid(), 'broke-' + e.b); const l = lineById(e.l); return { g: 'said', who: l?.by, id: d?.lines[0].id, text: `${t('e_broke', { who: l ? cname(l.by) : '…', c: c(e.c) })} ${(d?.lines || []).map((q) => `“${x(q.text)}”`).join(' ')}` }; }
  if (e.k === 'pressed') { const l = lineById(e.l); return { g: 'said', who: l?.by, text: t('e_pressed', { who: l ? cname(l.by) : '…', c: c(e.c) }) }; }
  if (e.k === 'counted') return { g: 'story', icon: 'flag', text: t('e_counted') };
  return null;
}
const second = (s) => s;

function pages() {
  const r = myRole();
  const d = r && need(cid(), 'role-' + r);
  if (!d) return [`<p>${esc(t(r ? 'loading' : 'watching'))}</p>`];
  const c = castOf(r);
  const act = Math.max(1, Math.min(N(), app().pub.act));
  const all = app().pub.stage !== 'read';
  const out = [];
  for (let a = 1; a <= act; a++) {
    if (!all && a !== act) continue;
    const A1 = d.acts[a - 1];
    if (a === 1) out.push(`<div class="pgw">${face(r, 'big')}<div><small>${esc(t('who'))}</small><h3>${esc(x(c.name))}</h3><p>${esc(x(c.role))}</p></div></div><p class="q">${esc(x(c.line))}</p><p class="mk ${d.culprit ? 'bad' : ''}">${ic(d.culprit ? 'skull' : 'shield')}${esc(t(d.culprit ? 'culprit' : 'innocent'))}</p><h4>${esc(t('goals'))}</h4><ul>${d.goals.map((g) => `<li>${esc(x(g))}</li>`).join('')}</ul>`);
    A1.pages.forEach((p, i) => out.push(`${i ? '' : `<h4>${esc(t(a === 1 ? 'tonight' : 'since'))}</h4>`}<p class="tx">${esc(x(p))}</p>`));
    out.push(`<h4>${ic('lock')}${esc(t('hide'))}</h4><p class="tx">${esc(x(A1.hide))}</p><h4>${ic('eye')}${esc(t('tell'))}</h4><p class="tx">${esc(x(A1.tell))}</p>`);
  }
  return out;
}

function render(pub, priv, { fresh, prev } = {}) {
  if (!pack()) { setHtml($('#game'), `<div class="vc-load"><i></i><p>${esc(t('loading'))}</p></div>`); need(cid(), 'pack'); A.openCase(cid(), getLang()); return; }
  if (!ui.opened) {
    ui.opened = true;
    const s = local.get('vc-spk', null);
    A.speaker(s && s.code === pub.code ? s.on : pub.settings.sound !== 'together' || K.isHost());
  }
  A.openCase(cid(), getLang());
  document.body.style.setProperty('--ac', lib().accent);
  if (pub.phase === 'over') { stageAudio(); return; }
  if (!$('.vc')) $('#game').innerHTML = '<div class="vc"><div class="vc-art"></div><div class="vc-body"></div><div class="vc-dock"></div></div>';
  const key = `${pub.step}`;
  if (ui.first !== key) { Object.assign(ui, { first: key, page: 0, q: 0, edit: false }); ui.th = null; ui.pk = null; if (pub.stage === 'vote') ui.vote = { ...(priv.vote || {}) }; if (!fresh && prev) enter(pub); }
  title(pub, priv);
  backdrop(pub);
  body();
  dock(pub, priv);
  stageAudio();
  playLine(pub, prev);
  if (priv.free?.length && !ui.offered && pub.act <= N()) { ui.offered = true; lateSheet(); }
  if (K.modalTag() && ['vlog', 'file', 'clues', 'ask', 'locks', 'press'].includes(K.modalTag())) refresh(K.modalTag());
}
const lateHtml = () => `${K.sheetHead(t('late'))}<p class="muted">${esc(t('lateD'))}</p><div class="cs">${(app().priv.free || []).map(([tb, r]) => `<button data-action="taker" data-tb="${tb}" data-r="${r}">${face(r)}<b>${esc(cname(r))}</b><small>${esc(x(castOf(r).role))}${app().pub.tables.length > 1 ? ` · ${esc(t('tableN', { n: tb }))}` : ''}</small></button>`).join('')}</div><div class="sh-actions">${`<button class="lc-btn ghost" data-close>${esc(t('watch'))}</button>`}</div>`;
function lateSheet() { K.modal(lateHtml(), { tag: 'late', cls: 'vc-sheet' }); }

const actName = (a) => (a === 0 ? t('act0') : a === N() + 1 ? t('act3') : a > N() ? t('act4') : t('act', { n: a }));
function title(pub, priv) {
  const act = actName(pub.act);
  const sc = pub.stage === 'scene' || pub.stage === 'end' ? x(sceneNow()?.title) : '';
  $('#phaseTitle').textContent = sc || t('k_' + pub.stage);
  $('#phaseSub').textContent = pub.stage === 'cast' ? t('s_cast') : pub.stage === 'search' && inPlay() ? (priv.picks ? t('s_search', { n: priv.picks }) : t('s_searchD')) : ['read', 'talk', 'prove', 'vote'].includes(pub.stage) && inPlay() ? t('s_' + pub.stage) : `${x(lib().title)} · ${act}`;
}
function here(pub) {
  if (['scene', 'end'].includes(pub.stage)) return sceneNow()?.place;
  if (pub.stage === 'replay') return curLine()?.where;
  const a = need(cid(), `act-${Math.min(pub.act, N() + 1)}`);
  return pub.stage === 'cast' ? pack().places[0].id : a?.scenes[a.scenes.length - 1]?.place || pack().places[0].id;
}
const artPlace = (p) => (pack().places.some((q) => q.id === p) ? p : pack().places[0].id);
function backdrop(pub) {
  const p = here(pub);
  if (!p) return;
  const k = artPlace(p);
  if (ui.art === k && $('.vc-art img')) return;
  ui.art = k;
  document.body.dataset.place = k;
  const el = $('.vc-art');
  el.insertAdjacentHTML('beforeend', img(cid(), `p-${k}`, 'in'));
  while (el.children.length > 2) el.firstChild.remove();
  setTimeout(() => { while (el.children.length > 1) el.firstChild.remove(); }, 1300);
}
function enter(pub) {
  if (K.modalTag() && !['menu', 'vsound', 'vlog', 'file'].includes(K.modalTag())) K.closeModal();
  if (['read', 'search', 'talk', 'prove', 'vote'].includes(pub.stage)) { move($('.vc-body'), 'pop'); sfx.page(); if (myRole()) buzz(20); }
}

function stageAudio() {
  const p = app().pub;
  const k = `${p.phase}${p.step}:${LIVE.includes(p.stage) ? p.line : ''}:${getLang()}:${!!sceneNow()}`;
  if (ui.stepKey === k) return;
  ui.stepKey = k;
  if (p.phase === 'over') { A.setPlace(here(p) || '', { music: '', tension: 1 }); A.quietPhase(''); return; }
  const sc = sceneNow();
  const ten = LIVE.includes(p.stage) ? (sc?.tension[p.line] ?? 4) : { cast: 1, read: 2, search: 2, talk: 3, prove: 4, vote: 5, count: 5 }[p.stage];
  const music = p.stage === 'vote' ? 'vote' : p.stage === 'replay' ? 'reveal' : ['read', 'search', 'talk', 'prove'].includes(p.stage) ? `act${Math.min(N() > 2 ? 3 : 2, p.act)}` : '';
  A.setPlace(here(p), { music, tension: ten, act: p.act, line: LIVE.includes(p.stage) ? curLine()?.id : '' });
  A.quietPhase(p.stage === 'talk' ? (p.settings.sound === 'together' ? '' : 'talk') : ['read', 'search'].includes(p.stage) ? p.stage : p.stage === 'prove' ? 'talk' : '');
  document.body.dataset.ten = ten;
}
function playLine(pub) {
  const k = `${pub.step}:${pub.line}`;
  if (!LIVE.includes(pub.stage)) { if (ui.lineKey) { ui.lineKey = ''; A.hush(); } return; }
  const l = curLine();
  if (!l || ui.lineKey === k) return;
  ui.lineKey = k;
  const c = l.on || l.cue;
  if (c && A.cueAfter(c)) A.speak(l.id, { delay: 120 }).then(() => { if (ui.lineKey === k) A.cue(c); });
  else { if (c) A.cue(c); A.speak(l.id, { delay: c ? A.cueLead(c) : 120 }); }
  if (['fuse-pop', 'glass-set', 'bowl-down', 'mudslide'].includes(l.on)) { shake(l.on === 'mudslide' ? 0.8 : 0.4); }
  const sc = sceneNow();
  const nx = pub.stage === 'replay' ? need(cid(), 'end').replay.slice(pub.line + 1, pub.line + 3).map((r, i) => ({ id: `R-${pub.line + 2 + i}`, on: r.cue })) : sc.lines.slice(pub.line + 1, pub.line + 4);
  A.preload(nx.map((q) => q.id), nx.map((q) => q.on).filter(Boolean));
}

const HTML = {
  cast(pub) {
    const q = tbl(); const m = K.me();
    return `<div class="cs six">${lib().cast.map(({ id, flex }) => { const c = castOf(id); const p = q.seats[id]; const mine = p === m; return `<button data-action="role" data-r="${id}" class="${mine ? 'me' : p ? 'got' : ''}" ${p && !mine ? 'disabled' : ''}>${face(id)}<b>${esc(x(c.name))}</b><small>${esc(x(c.role))}</small><span class="ln">${esc(x(c.line))}</span>${p ? `<em>${esc(mine ? t('you') : K.nm(p))}</em>` : flex ? `<em class="fx">${esc(t('flexR'))}</em>` : ''}</button>`; }).join('')}</div>`;
  },
  scene(pub) {
    const sc = sceneNow(); const l = curLine();
    if (!l) return `<p class="vc-wait">${esc(t('loading'))}</p>`;
    return `<div class="sc ${l.far ? 'far' : ''}"><div class="sc-who" data-by="${l.by}">${face(l.by, 'big')}<b>${esc(cname(l.by))}</b><small>${esc(x(castOf(l.by).role))}</small></div>${l.time ? `<div class="sc-time">${esc(l.time)}</div>` : ''}<p class="sub">${esc(x(l.text))}</p><div class="dots">${sc.lines.map((_, i) => `<i class="${i < pub.line ? 'd' : i === pub.line ? 'n' : ''}"></i>`).join('')}</div></div>`;
  },
  replay(pub) {
    const e = need(cid(), 'end'); const r = e?.replay[pub.line];
    if (!r) return `<p class="vc-wait">${esc(t('loading'))}</p>`;
    const lie = r.lie && lineById(r.lie);
    const ids = [].concat(r.proof || []);
    return `<div class="rp"><div class="rp-t ${e.replay.length > 7 ? 'many' : ''}">${e.replay.map((q, i) => `<i class="${i < pub.line ? 'd' : i === pub.line ? 'n' : ''}"><b>${esc(q.at)}</b></i>`).join('')}</div><div class="rp-m"><strong>${esc(r.at)}</strong><span class="rp-w">${r.who.map((w) => face(w)).join('')}</span></div><p class="sub">${esc(x(r.text))}</p>${lie ? `<div class="rp-l"><span>${esc(cname(lie.by))}: “${esc(x(lie.text))}”</span><b></b></div>` : ''}${ids.length ? `<div class="rp-p">${ids.slice(0, 3).map((c) => `<button data-action="clue" data-c="${c}">${ic('eye')}${esc(x(need(cid(), 'card-' + c)?.name) || '…')}</button>`).join('')}</div>` : ''}</div>`;
  },
  read(pub, priv) {
    if (!priv.role) return watchHtml(pub);
    const p = pages(); ui.page = Math.min(ui.page, p.length - 1);
    return `<article class="bkp fit" data-page="${ui.page}"><div class="in">${p[ui.page]}</div></article>`;
  },
  search(pub, priv) {
    const q = tbl();
    const cards = (priv.cards || []).filter((c) => !q.shown.includes(c));
    return `<div class="pls n${pack().places.length}">${pack().places.map((p) => { const n = q.open?.[p.id] || 0; const shut = p.opens > pub.act; return `<button data-action="search" data-p="${p.id}" class="${n ? '' : 'no'}" ${n ? '' : 'disabled'}>${img(cid(), `p-${p.id}`)}<b>${esc(x(p.name))}</b><small>${esc(shut ? t('opensN', { n: p.opens }) : n ? t('leftN', { n }) : t('emptyP'))}</small></button>`; }).join('')}</div><div class="hand h${cards.length}">${cards.length ? cards.map((c) => chip(c)).join('') : `<p>${esc(t(priv.role ? 'noneMine' : inPlay() ? 'detS' : 'watching'))}</p>`}${inPlay() && v2() && openLocks().length ? lockBtn() : ''}</div>`;
  },
  prove() { return proveHtml(); },
  talk(pub, priv) {
    const list = (priv.log || []).map((e) => [e, entry(e)]).filter(([e, v]) => v && e.k !== 'line').slice(-9);
    const cards = (priv.cards || []).filter((c) => !tbl().shown.includes(c));
    const open = Object.keys(lib().asks).filter(askable);
    return `<div class="tk"><button class="feed" data-action="log" aria-label="${esc(t('logT'))}">${list.length ? list.map(([e, v]) => `<span class="fe ${v.own ? 'own' : ''}" data-e="${e.i}">${v.who ? face(v.who, 'xs') : `<i>${ic(v.icon || 'chat')}</i>`}<span>${esc(v.text)}</span></span>`).join('') : `<span class="fe0">${esc(t('feed0'))}</span>`}</button>
      ${cards.length ? `<div class="hand h${cards.length}">${cards.map((c) => chip(c)).join('')}</div>` : ''}${inPlay() ? `<div class="tk-a ${v2() ? 'two' : ''}">${v2() ? btn('press', t('press'), { icon: 'bolt', cls: 'hot' }) + (openLocks().length ? lockBtn() : '') : ''}${priv.role ? btn('claim', t('claim'), { icon: 'clock' }) : ''}${priv.role || members(tbl()).length > 1 ? btn('note', t('note'), { icon: 'pencil' }) : ''}${open.length ? btn('asks', t('ask', { name: cname(open[0]) }), { icon: 'question' }) : ''}</div>` : ''}</div>`;
  },
  vote(pub, priv) {
    const qs = pack().questions; const n = qs.length; const q = tbl();
    if (!inPlay()) return watchHtml(pub);
    if (priv.vote && !ui.edit) return `<div class="vt-done ${qs.length > 4 ? 'many' : ''}"><h3>${esc(t('yourV'))}</h3>${qs.map((k) => `<div><small>${esc(x(k.text))}</small><b>${esc(optName(k, priv.vote[k.id]))}</b></div>`).join('')}<p>${esc(t('votedN', { a: q.voted?.length || 0, b: members(q).length }))}</p></div>`;
    if (ui.q >= n) return `<div class="vt-done ${qs.length > 4 ? 'many' : ''}"><h3>${esc(t('yourV'))}</h3>${qs.map((k, i) => `<button data-action="qgo" data-i="${i}"><small>${esc(x(k.text))}</small><b>${esc(optName(k, ui.vote[k.id]))}</b></button>`).join('')}</div>`;
    const k = qs[ui.q];
    const o = k.options === 'cast' ? pack().cast.filter((c) => !c.flex || q.seats[c.id] || true).map((c) => [c.id, c.name]) : k.options;
    return `<div class="vq ${k.options === 'cast' ? 'c' : ''}"><small>${esc(t('qN', { a: ui.q + 1, b: n }))}</small><h3>${esc(x(k.text))}</h3><div>${o.map(([id, name]) => `<button data-action="opt" data-q="${k.id}" data-x="${id}" class="${ui.vote[k.id] === id ? 'on' : ''}">${k.options === 'cast' ? face(id) : ''}<b>${esc(x(name))}</b></button>`).join('')}</div></div>`;
  },
  count(pub) {
    const q = tbl(); const ta = q.tally || {}; const max = Math.max(1, ...Object.values(ta));
    return `<div class="cn">${lib().cast.map(({ id }) => `<div class="${ta[id] === max && ta[id] ? 'top' : ''}">${face(id)}<b>${esc(cname(id))}</b><span class="st">${Array.from({ length: Math.min(8, ta[id] || 0) }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span><small>${esc(ta[id] ? t('votesFor', { n: ta[id] }) : '–')}</small></div>`).join('')}</div>`;
  },
};
HTML.end = HTML.scene;
const lockBtn = () => btn('locks', openLocks().length > 1 ? t('locksN', { n: openLocks().length }) : x(openLocks()[0].name), { icon: 'lock' });
const tries = (p) => `<span class="tr" aria-label="${esc(t('triesN', { n: R.TRIES - (tbl().proofs[p]?.n || 0) }))}">${Array.from({ length: R.TRIES }, (_, i) => `<i class="${i < R.TRIES - (tbl().proofs[p]?.n || 0) ? 'y' : ''}"></i>`).join('')}</span>`;
const small = (c) => `<button class="ch" data-action="clue" data-c="${c}">${img(cid(), `c-${c}`)}<b>${esc(x(need(cid(), 'card-' + c)?.name) || '…')}</b></button>`;
function proveHtml() {
  const q = tbl(); const d = actData(app().pub.act);
  if (!d) return `<p class="vc-wait">${esc(t('loading'))}</p>`;
  if (!inPlay()) return watchHtml(app().pub);
  if (q.prop) {
    const p = proofOf(q.prop.p); const mine = q.prop.by === K.me();
    return `<div class="thb pr-op"><small>${esc(t(q.prop.x ? 'propBy' : 'passBy', { name: whoIs(q.prop.by) }))}</small><h3>${esc(x(p.text))}</h3>${q.prop.x ? `<p class="th-x">${esc(optName(p, q.prop.x))}</p><div class="hand h${q.prop.cards.length}">${q.prop.cards.map(small).join('')}</div>` : `<p class="muted">${esc(t('passD'))}</p>`}<div class="th-v">${members(q).filter((id) => !K.P(id)?.bot).map((id) => `<span class="${q.prop.yes.includes(id) ? 'y' : q.prop.no.includes(id) ? 'n' : ''}">${esc(K.nm(id))}</span>`).join('')}</div>${mine ? `<p class="muted">${esc(t('propWait'))}</p>` : ''}</div>`;
  }
  const h = ui.th && !q.proofs[ui.th.p]?.end ? ui.th : (ui.th = null);
  if (h) {
    const p = proofOf(h.p);
    return `<div class="thb"><h3>${esc(x(p.text))}</h3><button class="th-a ${h.x ? 'on' : ''}" data-action="thans"><small>${esc(t('thAns'))}</small><b>${esc(h.x ? optName(p, h.x) : t('thAns0'))}</b></button><button class="th-s ${h.cards.length === p.need ? 'on' : ''}" data-action="thcards"><small>${esc(t('thProof', { n: p.need }))}</small><span>${Array.from({ length: p.need }, (_, i) => (h.cards[i] ? `<i>${img(cid(), `c-${h.cards[i]}`)}<b>${esc(x(need(cid(), 'card-' + h.cards[i])?.name) || '…')}</b></i>` : `<i class="e">${ic('plus')}</i>`)).join('')}</span></button>${q.hints.includes(h.p) ? `<p class="th-h">${esc(x(p.hint))}</p>` : ''}</div>`;
  }
  return `<div class="thb list n${d.proofs.length}">${d.proofs.map((p) => { const st = q.proofs[p.id]; return st?.end ? `<div class="tq ${st.end}">${ic(st.end === 'ok' ? 'check' : 'x')}<span><small>${esc(x(p.text))}</small><b>${esc(x(need(cid(), 'proof-' + p.id)?.text) || '…')}</b></span></div>` : `<button class="tq" data-action="theory" data-p="${p.id}">${ic('question')}<span><b>${esc(x(p.text))}</b><small>${esc(t('needN', { n: p.need }))}</small></span>${tries(p.id)}</button>`; }).join('')}</div>`;
}
const ansHtml = () => { const p = ui.th && proofOf(ui.th.p); if (!p) return ''; const o = p.options === 'cast' ? pack().cast.map((c) => [c.id, c.name]) : p.options; return `${K.sheetHead(t('thAns'))}<p class="ev-q">${esc(x(p.text))}</p>${o.map(([id, name]) => `<button class="aq ${ui.th.x === id ? 'on' : ''}" data-action="thx" data-x="${id}">${p.options === 'cast' ? face(id, 'xs') : ''}${esc(x(name))}</button>`).join('')}`; };
function evidHtml() {
  const k = ui.pk; if (!k) return '';
  const l = k.line && lineById(k.line); const at = Object.fromEntries(lib().cards.map((c) => [c[0], c[2]]));
  const all = lib().cards.map((c) => c[0]).filter((c) => tbl().shown.includes(c));
  const list = all.filter((c) => k.a === 0 || at[c] === k.a);
  return `${K.sheetHead(t(k.for === 'press' ? 'pickOne' : 'pickN', { n: k.max }))}${l ? `<p class="ev-q">${face(l.by, 'xs')}<span>“${esc(x(l.text))}”</span></p>` : `<p class="ev-q">${esc(x(proofOf(ui.th?.p)?.text))}</p>`}<div class="lg-f">${[0, ...Array.from({ length: app().pub.act }, (_, i) => i + 1)].filter((a) => a <= N()).map((a) => `<button data-action="evact" data-a="${a}" class="${k.a === a ? 'on' : ''}">${esc(a ? t('act', { n: a }) : t('all'))}</button>`).join('')}</div><div class="evs">${list.map((c) => { const d = need(cid(), 'card-' + c); return `<button class="ev ${k.sel.includes(c) ? 'on' : ''}" data-action="ev" data-c="${c}">${img(cid(), `c-${c}`)}<span><b>${esc(x(d?.name) || '…')}</b><small>${esc(d ? place(d.at) : '')}</small><em>${esc(x(d?.text))}</em></span></button>`; }).join('') || `<p class="muted">${esc(t('noClue'))}</p>`}</div><div class="ev-b"><button class="lc-btn primary" data-action="evok" ${k.sel.length ? '' : 'disabled'}><span>${esc(k.for === 'press' ? t('pressGo') : t('useN', { a: k.sel.length, b: k.max }))}</span></button></div>`;
}
function said() {
  const cast = new Set(pack().cast.map((c) => c.id)); const seen = new Set();
  return (app().priv.log || []).filter((e) => e.k === 'line' && !seen.has(e.id) && seen.add(e.id)).map((e) => lineById(e.id)).filter((l) => l && cast.has(l.by));
}
function pressHtml() {
  const q = tbl(); const gone = new Set((app().priv.log || []).filter((e) => e.k === 'broke').map((e) => e.l)); const list = said();
  return `${K.sheetHead(t('press'))}<p class="muted sm">${esc(t('pressD'))}</p><p class="pr-n">${esc(t('pressN', { n: q.press }))}</p>${pack().cast.map((c) => { const m = list.filter((l) => l.by === c.id); return m.length ? `<div class="ak">${face(c.id)}<b>${esc(x(c.name))}</b></div>${m.map((l) => `<button class="aq st ${gone.has(l.id) ? 'done cut' : ''}" data-action="pressl" data-l="${l.id}" ${q.press ? '' : 'disabled'}>“${esc(x(l.text))}”</button>`).join('')}` : ''; }).join('')}`;
}
function locksHtml() {
  const q = tbl();
  return `${K.sheetHead(t('locks'))}${lockList().map((k) => { const v = ui.lk[k.id] || []; const o = q.locks?.[k.id]; const code = k.kind === 'code';
    return `<section class="lk ${o ? 'open' : ''}"><h4>${ic('lock')}${esc(x(k.name))}<small>${esc(place(k.at))}</small></h4><p>${esc(x(k.text))}</p>${o ? `<p class="ok">${esc(t('isOpen'))}</p><div class="cg">${lib().locks.find((y) => y[0] === k.id)[6].map(small).join('')}</div>` : `<div class="lk-v">${Array.from({ length: k.len }, (_, i) => `<i>${esc(code ? v[i] || '' : i + 1)}</i>`).join('')}</div>${code ? `<div class="lk-p">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '<', 0].map((d) => `<button data-action="lkey" data-k="${k.id}" data-n="${k.len}" data-v="${d}" ${d === '<' ? `aria-label="${esc(t('undo'))}"` : ''}>${d === '<' ? '⌫' : d}</button>`).join('')}<button class="go" data-action="ltry" data-k="${k.id}">${esc(t('tryIt'))}</button></div>` : `<div class="lk-o">${k.items.map(([id, name]) => `<button data-action="lkey" data-k="${k.id}" data-n="${k.len}" data-o="1" data-v="${id}" class="${v.includes(id) ? 'on' : ''}"><i>${v.includes(id) ? v.indexOf(id) + 1 : ''}</i>${esc(x(name))}</button>`).join('')}</div><div class="sh-actions"><button class="lc-btn ghost" data-action="lkey" data-k="${k.id}" data-v="<">${esc(t('undo'))}</button><button class="lc-btn primary" data-action="ltry" data-k="${k.id}">${esc(t('tryIt'))}</button></div>`}${q.hints.includes(k.id) ? `<p class="th-h">${esc(x(k.hint))}</p>` : `<button class="lk-h" data-action="lhint" data-k="${k.id}">${esc(t('hint'))}</button>`}`}</section>`; }).join('')}`;
}
function confrontHtml() {
  const c = ui.cf; if (!c) return '';
  const l = lineById(c.l); const d = need(cid(), 'broke-' + c.b); const cur = d?.lines[Math.max(0, c.i)];
  if (!l || !d) return `<p class="vc-wait">${esc(t('loading'))}</p>`;
  return `<div class="cf"><div class="cf-w">${face(c.i < 0 ? l.by : cur.by, 'big')}<b>${esc(cname(c.i < 0 ? l.by : cur.by))}</b></div><p class="cf-l"><span>“${esc(x(l.text))}”</span></p><p class="cf-s">${c.i < 0 ? '' : esc(x(cur.text))}</p>${c.done ? `${d.gives.length ? `<div class="cg">${d.gives.map(small).join('')}</div>` : ''}<div class="sh-actions"><button class="lc-btn primary" data-action="cfend">${esc(t('k_ok'))}</button></div>` : ''}</div>`;
}
async function confront(e) {
  const my = (ui.cf = { b: e.b, l: e.l, i: -1 }); const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  K.modal(confrontHtml(), { tag: 'confront', cls: 'vc-sheet vc-cf', onClose: () => { if (ui.cf === my) { ui.cf = null; A.hush(); } } });
  const card = need(cid(), 'card-' + e.c); if (card) A.cue(card.cue);
  await wait(900);
  for (let i = 0; i < 20 && !need(cid(), 'broke-' + e.b); i++) await wait(250);
  const d = need(cid(), 'broke-' + e.b);
  if (ui.cf !== my || !d) return;
  sfx.vote(); shake(0.6); buzz(60);
  for (let i = 0; i < d.lines.length; i++) {
    if (ui.cf !== my) return;
    my.i = i; refresh('confront');
    await Promise.all([A.speak(d.lines[i].id, { delay: 150 }), wait(1300 + x(d.lines[i].text).length * (getLang() === 'zh' ? 150 : 42))]);
    await wait(250);
  }
  if (ui.cf === my) { my.done = 1; refresh('confront'); }
}
const optName = (k, id) => (id ? (k.options === 'cast' ? cname(id) : x(k.options.find(([o]) => o === id)?.[1])) : '–');
const watchHtml = (pub) => `<div class="vc-wait"><p>${esc(t('watching'))}</p>${app().priv.free?.length ? btn('late', t('take'), { cls: 'primary' }) : ''}</div>`;
const chip = (c) => { const d = need(cid(), 'card-' + c); return `<button class="ch" data-action="clue" data-c="${c}">${img(cid(), `c-${c}`)}<b>${esc(x(d?.name) || '…')}</b></button>`; };

function body(anim) {
  const { pub, priv } = app();
  const el = $('.vc-body');
  if (!el) return;
  if (el.dataset.s !== pub.stage) { el.dataset.s = pub.stage; el._h = null; }
  const was = el.innerHTML;
  setHtml(el, HTML[pub.stage]?.(pub, priv) || '');
  if (el.innerHTML !== was) {
    fitAll();
    if (anim) move(el.firstElementChild, 'pop');
    if (LIVE.includes(pub.stage)) { const s = $('.sub', el); s?.animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
  }
  if (anim) dock(pub, priv);
}
const txK = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tx')) || 1;
function fitAll() {
  $$('.vc .fit').forEach((el) => { const n = $('.in', el); let f = Math.round((document.body.dataset.sub === '2' ? 20 : 18) * txK()); n.style.fontSize = f + 'px'; while (f > 13 && n.scrollHeight > el.clientHeight - 24) { f -= 0.5; n.style.fontSize = f + 'px'; } });
  $$('.vc .sub').forEach((s) => { let f = [20, 24, 29][size] * (innerWidth > 1100 ? 1.25 : 1) * txK(); s.style.fontSize = f + 'px'; const box = s.parentElement; while (f > 15 && (box.scrollHeight > box.clientHeight + 1)) { f -= 1; s.style.fontSize = f + 'px'; } });
  const shrink = (box, vars, min) => { if (!box) return; let f = 1; box.style.setProperty('--k', f); const over = () => box.scrollHeight > box.clientHeight + 1 || [...box.querySelectorAll(vars)].some((e) => e.scrollHeight > e.clientHeight + 2); while (f > min && over()) { f -= 0.04; box.style.setProperty('--k', f); } };
  shrink($('.vc .vq'), 'button', 0.7);
  shrink($('.vc .vt-done'), 'i.none', 0.7);
  shrink($('.vc .thb'), '.tq', 0.7);
  const fd = $('.vc .feed'); if (fd) while (fd.children.length > 1 && fd.firstElementChild.offsetTop < 6) fd.firstElementChild.remove();
}
addEventListener('resize', () => setTimeout(fitAll, 60));
function badge() { const b = $('.vc-dock [data-action="log"] em'); const n = Math.max(0, (app().priv.log?.filter((e) => e.k !== 'line').length || 0) - (ui.seenN || 0)); if (b) { b.textContent = n > 9 ? '9+' : n; b.hidden = !n; } }
function dock(pub, priv) {
  const me = K.me(); const on = pub.ready?.[me]; const w = waiting(pub);
  let main = '';
  const live = LIVE.includes(pub.stage);
  const q0 = tbl();
  if (pub.stage === 'prove' && inPlay()) {
    if (q0.prop) main = q0.prop.by === me ? `<div class="ctl">${btn('second', t('takeBack'), { data: 'data-v="0"' })}</div>` : `<div class="ctl">${btn('second', t('notSure'), { data: 'data-v="0"', cls: q0.prop.no.includes(me) ? 'ghost' : '' })}${btn('second', t('agree'), { data: 'data-v="1"', cls: q0.prop.yes.includes(me) ? 'ghost' : 'primary', icon: 'check' })}</div>`;
    else if (ui.th) main = `<div class="ctl">${btn('thback', t('back'), { cls: 'ghost' })}${q0.hints.includes(ui.th.p) ? btn('thpass', t('giveUp'), {}) : btn('thhint', t('hint'), {})}${btn('thgo', t(members(q0).length > 1 ? 'propose' : 'proveIt'), { cls: 'primary', icon: 'check' })}</div>`;
    else main = `<div class="ctl">${btn('press', t('press'), { icon: 'bolt' })}</div>`;
  } else
  if (live) main = `<div class="ctl">${btn('pause', t(pub.paused ? 'resume' : 'pause'), { icon: pub.paused ? 'play' : 'hourglass' })}${btn('again', t('again'), { icon: 'rotate' })}${btn('skip', pub.skips ? t('skipN', { n: pub.skips }) : t('skip'), { icon: 'skip' })}</div>`;
  else if (pub.stage === 'read' && priv.role) { const n = pages().length; const last = ui.page >= n - 1; main = `<div class="ctl">${btn('page', t('prev'), { icon: 'up', cls: 'sq l', data: 'data-d="-1"', off: ui.page === 0 })}${last || on ? btn('ready', on ? (w.length ? t('waitN', { n: w.length }) : t('unready')) : t('readyR'), { cls: on ? 'ghost' : 'primary' }) : btn('page', `${t('next')} ${ui.page + 1}/${n}`, { cls: 'primary', data: 'data-d="1"' })}</div>`; }
  else if (pub.stage === 'vote' && inPlay()) main = priv.vote && !ui.edit ? `<div class="ctl">${btn('revote', t('change2'), { cls: 'ghost' })}</div>` : ui.q >= pack().questions.length ? `<div class="ctl">${btn('lock', t('lock'), { cls: 'primary', icon: 'lock' })}</div>` : `<div class="ctl">${btn('qgo', t('back'), { cls: 'ghost', data: `data-i="${Math.max(0, ui.q - 1)}"`, off: ui.q === 0 })}</div>`;
  else if (['cast', 'search', 'talk'].includes(pub.stage) && (inPlay() || pub.stage === 'cast') && K.P(me) && !K.P(me).spectator) { const lab = { cast: 'any', search: 'readyS', talk: 'readyT' }[pub.stage]; main = `<div class="ctl">${btn('ready', on ? (w.length ? t('waitN', { n: w.length }) : t('unready')) : t(lab), { cls: on ? 'ghost' : pub.stage === 'search' && priv.picks ? '' : 'primary' })}</div>`; } else if (priv.free?.length) main = `<div class="ctl">${btn('late', t('take'), { cls: 'primary' })}</div>`;
  const tab = (a, i, label, extra = '') => `<button data-action="${a}">${ic(i)}<span>${esc(label)}</span>${extra}</button>`;
  const tabs = pub.stage === 'cast' ? '' : `<nav>${priv.role ? tab('book', 'book', t('book')) : ''}${tab('clues', 'eye', t('clues'), tbl().shown.length ? `<u>${tbl().shown.length}</u>` : '')}${tab('file', 'people', t('file'))}${tab('log', 'chat', t('logT'), '<em hidden></em>')}${live ? tab('size', 'pencil', t('aa')) : ''}${tab('sound', 'sound', t('snd'))}</nav>`;
  setHtml($('.vc-dock'), main + tabs);
  if (K.modalTag() === 'vlog') ui.seenN = app().priv.log?.filter((e) => e.k !== 'line').length || 0;
  badge();
}

function clueSheet(c) {
  const d = need(cid(), 'card-' + c); const q = tbl(); const mine = app().priv.cards?.includes(c); const shown = q.shown.includes(c);
  const by = shown && (app().priv.log || []).find((e) => e.k === 'shown' && e.c === c)?.by;
  return `<div class="clue"><div class="cl-a">${img(cid(), `c-${c}`)}</div><h2>${esc(x(d?.name) || '…')}</h2><small>${esc(d ? t('atP', { p: place(d.at) }) : '')}</small><p>${esc(x(d?.text))}</p><em>${esc(shown ? (by ? t('shownBy', { name: whoIs(by) }) : t('on_table')) : t('hidden'))}</em><div class="sh-actions">${mine && !shown ? `<button class="lc-btn primary" data-action="show" data-c="${c}">${ic('hand')}<span>${esc(t('showAll'))}</span></button><button class="lc-btn ghost" data-close>${esc(t('keep'))}</button>` : `<button class="lc-btn primary" data-close>${esc(t('k_ok'))}</button>`}</div></div>`;
}
function openClue(c) {
  ui.open = c;
  const back = K.modalTag();
  K.modal(clueSheet(c), { tag: 'clue', cls: 'vc-sheet vc-clue', onClose: back === 'clues' ? () => setTimeout(() => { if (!K.modalTag()) game.actions.clues(); }, 0) : null });
  if (tbl().shown.includes(c)) { const d = need(cid(), 'card-' + c); if (d) A.cue(d.cue, { solo: true, vol: 0.7 }); }
}
const cluesHtml = () => { const q = tbl(); const mine = (app().priv.cards || []).filter((c) => !q.shown.includes(c)); return `${K.sheetHead(t('clues'))}${mine.length ? `<h4>${ic('lock')}${esc(t('mine'))}</h4><div class="cg">${mine.map(chip).join('')}</div>` : ''}<h4>${esc(t('on_table'))}</h4>${q.shown.length ? `<div class="cg">${[...q.shown].map(chip).join('')}</div>` : `<p class="muted">${esc(t('noClue'))}</p>`}`; };
function logList() {
  const n = notes(); const f = ui.find.trim().toLowerCase(); let act = -1;
  const steps = R.steps(lib(), app().pub.det);
  const rows = (app().priv.log || []).map((e) => {
    const v = entry(e); if (!v) return '';
    if (ui.lf === 'pin' ? !n.pin.includes(e.i) : ui.lf !== 'all' && v.g !== ui.lf) return '';
    if (f && !`${v.name || ''} ${v.text}`.toLowerCase().includes(f)) return '';
    const a = steps[e.st]?.act ?? 0; let h = '';
    if (a !== act) { act = a; h = `<h4>${esc(actName(a))}</h4>`; }
    return `${h}<div class="lg ${v.own ? 'own' : ''}">${v.who ? face(v.who, 'xs') : `<i>${ic(v.icon || 'chat')}</i>`}<p>${v.name ? `<b>${esc(v.name)}${v.time ? ` · ${esc(v.time)}` : ''}</b>` : ''}${esc(v.text)}</p>${v.id ? `<button data-action="hear" data-id="${v.id}" ${v.on ? `data-on="${v.on}"` : ''} aria-label="${esc(t('again'))}">${ic('play')}</button>` : v.c ? `<button data-action="clue" data-c="${v.c}" aria-label="${esc(t('clues'))}">${ic('eye')}</button>` : ''}<button data-action="pin" data-i="${e.i}" class="${n.pin.includes(e.i) ? 'on' : ''}" aria-label="${esc(t(n.pin.includes(e.i) ? 'unpin' : 'pin'))}">${ic('star')}</button></div>`;
  }).join('');
  return rows || `<p class="muted">${esc(t('log0'))}</p>`;
}
function logHtml() {
  ui.seenN = app().priv.log?.filter((e) => e.k !== 'line').length || 0;
  const rec = Array.from({ length: N() }, (_, i) => i + 1).filter((a) => a <= app().pub.act).flatMap((a) => need(cid(), `act-${a}`)?.recap || []);
  return `${K.sheetHead(t('logT'))}<div class="lg-f">${['all', 'story', 'clue', 'said', 'pin'].map((k) => `<button data-action="lf" data-x="${k}" class="${ui.lf === k ? 'on' : ''}">${esc(t('lf_' + k))}</button>`).join('')}</div><input id="vfind" class="lc-input" placeholder="${esc(t('find'))}" value="${esc(ui.find)}">${rec.length && ui.lf === 'all' && !ui.find ? `<details class="rc" ${app().pub.act >= 2 && app().pub.act <= N() ? 'open' : ''}><summary>${esc(t('recap'))}</summary><ul>${rec.map((r) => `<li>${esc(x(r))}</li>`).join('')}</ul></details>` : ''}<div class="lg-list">${logList()}</div><button class="lc-btn small ghost lg-n" data-action="newest">${ic('up')}<span>${esc(t('newest'))}</span></button>`;
}
document.addEventListener('scroll', (e) => { if (e.target.classList?.contains('lg-list')) { const l = e.target; const b = $('.lg-n'); if (b) b.hidden = l.scrollTop + l.clientHeight > l.scrollHeight - 40; } }, true);
const toEnd = (smooth) => { const l = $('.lg-list'); l?.scrollTo({ top: l.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }); };
function claims() {
  const out = [];
  for (const e of app().priv.log || []) {
    if (e.k === 'claim') out.push({ at: e.at, who: e.who, pl: e.pl, by: pidRole(e.by) });
    if (e.k === 'line') { const l = lineById(e.id); if (l?.claim) out.push({ at: l.claim[2], who: l.claim[0], pl: l.claim[1], by: l.by }); else if (l?.time) out.push({ at: l.time, ev: x(l.text), by: l.by }); }
  }
  const late = (a) => (a < '06:00' ? '~' : '') + a;
  return out.sort((a, b) => (late(a.at) < late(b.at) ? -1 : 1));
}
function fileHtml() {
  const n = notes(); const cs = claims();
  const tabs = `<div class="lg-f">${['people', 'time', 'notes'].map((k) => `<button data-action="tab" data-x="${k}" class="${ui.tab === k ? 'on' : ''}">${esc(t('ft_' + k))}</button>`).join('')}</div>`;
  let b = '';
  if (ui.tab === 'people') b = pack().cast.map((c) => { const p = tbl().seats[c.id]; const s = n.sus[c.id] || 0; const said = cs.filter((q) => q.who === c.id && !q.ev); return `<div class="pr">${face(c.id)}<div><b>${esc(x(c.name))}</b><small>${esc(x(c.role))}${app().pub.det ? '' : ` · ${esc(p ? (K.P(p)?.bot ? t('bots') : t('taken', { name: K.nm(p) })) : t('free'))}`}</small>${said.map((q) => `<span>${esc(q.at)} ${esc(place(q.pl))}${q.by !== c.id ? ` <i>(${esc(cname(q.by))})</i>` : ''}</span>`).join('') || `<span class="muted">${esc(t('said0'))}</span>`}</div><button data-action="sus" data-r="${c.id}" class="su s${s}">${'●'.repeat(s) || '○'}<small>${esc(t('sus' + s))}</small></button></div>`; }).join('');
  if (ui.tab === 'time') b = cs.length ? `<div class="tl">${cs.map((q) => `<div><b>${esc(q.at)}</b>${q.ev ? `<p>${esc(q.ev)}</p>` : `${face(q.who, 'xs')}<p>${esc(cname(q.who))} · ${esc(place(q.pl))}${q.by && q.by !== q.who ? ` <i>(${esc(cname(q.by))})</i>` : ''}</p>`}</div>`).join('')}</div>` : `<p class="muted">${esc(t('time0'))}</p>`;
  if (ui.tab === 'notes') b = `<textarea id="vtext" class="lc-input" placeholder="${esc(t('notesPh'))}">${esc(n.text)}</textarea>`;
  return `${K.sheetHead(t('file'))}${tabs}<div class="fl">${b}</div>`;
}
const opts = (k, list, cur) => `<div class="cl-o ${k === 'pl' ? 'cl-pl' : ''}">${list.map(([id, name]) => `<button data-action="cset" data-k="${k}" data-x="${id}" class="${cur === id ? 'on' : ''}">${k === 'who' ? face(id, 'xs') : ''}${esc(name)}</button>`).join('')}</div>`;
const claimHtml = () => { const c = ui.claim; return `${K.sheetHead(t('claimT'))}<p class="muted sm">${esc(t('claimD'))}</p><h4>${esc(t('cWho'))}</h4>${opts('who', pack().cast.map((q) => [q.id, x(q.name)]), c.who)}<h4>${esc(t('cWhere'))}</h4>${opts('pl', pack().places.map((q) => [q.id, x(q.name)]), c.pl)}<h4>${esc(t('cWhen'))}</h4><div class="cl-t">${[-30, -5].map((d) => `<button data-action="ctime" data-d="${d}">−${-d}</button>`).join('')}<b>${esc(c.at)}</b>${[5, 30].map((d) => `<button data-action="ctime" data-d="${d}">+${d}</button>`).join('')}</div><div class="sh-actions">${btn('csay', t('say'), { cls: 'primary' })}</div>`; };
const noteHtml = () => { const others = Object.entries(tbl().seats).filter(([, id]) => id && id !== K.me() && !K.P(id)?.bot); return `${K.sheetHead(t('note'))}<div class="cl-o"><button data-action="to" data-x="" class="${ui.to ? '' : 'on'}">${esc(t('toAll'))}</button>${others.map(([r, id]) => `<button data-action="to" data-x="${esc(id)}" class="${ui.to === id ? 'on' : ''}">${face(r, 'xs')}${esc(cname(r))}</button>`).join('')}</div><p class="muted sm">${esc(ui.to ? t('pmD') : t('claimD'))}</p><input id="vnote" class="lc-input" maxlength="140" autocomplete="off" placeholder="${esc(t('notePh'))}"><div class="sh-actions">${btn('nsend', t('send'), { cls: 'primary' })}</div>`; };
const askHtml = () => { const q = tbl(); return `${K.sheetHead(t('askT'))}<p class="muted sm">${esc(t('askD'))}</p>${Object.entries(lib().asks).filter(([r]) => askable(r)).map(([r, acts]) => `<div class="ak">${face(r)}<b>${esc(cname(r))}</b></div>${acts.map((a, i) => (a <= app().pub.act ? `<button class="aq ${q.asked.includes(`${r}-${i + 1}`) ? 'done' : ''}" data-action="asked" data-r="${r}" data-i="${i}" ${q.asked.includes(`${r}-${i + 1}`) ? 'disabled' : ''}>${esc(x(pack().ask[r][i].q))}</button>` : '')).join('')}`).join('')}`; };
const soundHtml = () => `${K.sheetHead(t('snd'))}<div class="opt"><div class="opt-h">${esc(t('spk'))}<small>${esc(t('spk_d'))}</small></div><div class="opt-r"><button data-action="spk" class="${A.speakerOn() ? 'on' : ''}">${esc(t(A.speakerOn() ? 'on' : 'offS'))}</button></div></div><div class="lc-fxset"><label class="lc-vol"><span>${ic('house')}${esc(t('amb'))}</span><input id="vamb" type="range" min="0" max="100" step="5" value="${Math.round(A.ambience() * 100)}" style="--v:${Math.round(A.ambience() * 100)}%"><b>${Math.round(A.ambience() * 100)}</b></label>${soundRows()}</div>`;

function events(evs, pub, { fresh } = {}) {
  if (!pack() || pub.phase !== 'play') return;
  const log = app().priv.log || [];
  const from = ui.logAt ?? log.length;
  ui.logAt = log.length;
  if (fresh) { ui.seenN = log.filter((e) => e.k !== 'line').length; badge(); return; }
  for (const e of log.slice(from)) {
    if (e.k !== 'line') A.stir();
    if (e.k === 'found' && e.by === K.me()) { buzz([12, 40, 12]); sfx.take(); openClue(e.c); const s = $('.vc-clue .cl-a'); move(s, 'pop'); }
    if (e.k === 'shown' && pub.det && e.by === K.me()) { buzz(12); sfx.take(); openClue(e.c); move($('.vc-clue .cl-a'), 'pop'); }
    else if (e.k === 'shown') { sfx.show(); const d = need(cid(), 'card-' + e.c); const go = (v) => v && setTimeout(() => A.cue(v.cue), 380); if (d) go(d); else setTimeout(() => go(need(cid(), 'card-' + e.c)), 700); if (e.by !== K.me() && !K.modalTag()) openClueQuiet(e.c); }
    if (e.k === 'asked') A.speak(`W-${e.r}-${e.q}`);
    if (e.k === 'claim' || e.k === 'note' || e.k === 'told' || e.k === 'whisper') { sfx.write(); if (e.k === 'whisper' && e.to === K.me()) { buzz(40); K.toast(entry(e).text); } }
    if (e.k === 'surfaced') sfx.show();
    if (e.k === 'proved' || e.k === 'failed') { ui.th = null; if (K.modalTag()) K.closeModal(); if (e.k === 'proved') { sfx.vote(); sfx.ui('success'); burst({ x: innerWidth / 2, y: innerHeight * 0.4 }, { n: 22 }); } else sfx.drop(0); need(cid(), 'proof-' + e.p); A.speak(`Q-${e.p}`, { delay: 700 }); }
    if (e.k === 'wrong') { sfx.drop(2); shake(0.35); K.toast(entry(e).text); if (ui.th) ui.th.cards = []; body(); dock(pub, app().priv); }
    if (e.k === 'opened' && !e.late) { const k = lockList().find((q) => q.id === e.lk); if (k) A.cue(k.cue); sfx.ui('success'); buzz(30); if (e.by === K.me()) { if (K.modalTag() === 'locks') { refresh('locks'); const el = $('.lk.open:last-of-type'); if (el) move(el, 'pop'); } } else K.toast(entry(e).text); }
    if (e.k === 'broke') confront(e);
    if (e.k === 'pressed') { sfx.drop(0); if (e.by === K.me()) K.toast(t('pressNo', { n: tbl().press })); }
    const row = $(`.fe[data-e="${e.i}"]`); if (row) move(row, 'pop');
  }
  if (evs.some((e) => e.k === 'step') && pub.stage === 'count') countShow(pub);
}
function openClueQuiet(c) { const d = $('.vc-dock [data-action="clues"]'); if (d) { fly(`<div class="ch fl">${img(cid(), `c-${c}`)}</div>`, { x: innerWidth / 2, y: innerHeight * 0.4 }, d, { dur: 700, arc: 40 }); setTimeout(() => move(d, 'pop'), 700); } }
function countShow(pub) {
  const q = tbl();
  Object.values(q.tally || {}).flatMap((n) => Array(Math.min(8, n)).fill(0)).forEach((_, i) => { ui.t1 = setTimeout(() => sfx.drop(i), 500 + i * 420); });
  ui.t2 = setTimeout(() => { const el = $('.cn .top'); if (el) { shake(0.5); sparks(el, { n: 20 }); sfx.vote(); } }, 4200);
}

function results(pub, { fresh } = {}) {
  if (fresh) ui.won = true;
  const e = need(cid(), 'end'); const el = $('#results');
  if (!e || !pack()) { setHtml(el, `<p class="vc-wait">${esc(t('loading'))}</p>`); return; }
  const p = new Set(played()); p.add(cid()); local.set('vc-played', [...p]);
  const q = tbl(); const won = q.end === 'caught'; const bad = e.answers.who; const me = K.me();
  const rows = (pub.det ? q.room.map((id) => [null, id]) : Object.entries(q.seats).filter(([, id]) => id)).map(([r, id]) => ({ r, id, p: K.P(id) })).filter((v) => v.p).sort((a, b) => b.p.score - a.p.score);
  const role = pidRole(me);
  const long = v2(); const answers = `<div class="vr-a">${pack().questions.slice(1).map((k) => `<p><small>${esc(x(k.text))}</small>${esc(optName(k, e.answers[k.id]))}</p>`).join('')}</div>`;
  setHtml(el, `<div class="res-side vr-h"><div class="vr-c">${face(bad, 'big')}<div><small>${esc(t('wasIt'))}</small><h2>${esc(cname(bad))}</h2><b class="${won ? 'ok' : 'no'}">${esc(t(won ? 'overW' : 'overL'))}</b></div></div>${q.grade ? `<div class="vr-g g${q.grade.g}"><b>${q.grade.g}</b><span><strong>${esc(t('gr_' + q.grade.g))}</strong><small>${esc(t('grD', { a: q.grade.proofs, b: lib().proofs.length, c: q.grade.broke, d: q.grade.locks }))}</small></span></div>` : ''}${long ? '' : answers}</div>
    <div class="scroll">${long ? answers : ''}<div class="res-list">${rows.map(({ r, id, p: pl }) => `<div class="res-row ${id === me ? 'me' : ''}">${r ? face(r, 'xs') : `<span class="fc xs">${K.av?.(id) || ''}</span>`}<span class="who"><b>${esc(r ? cname(r) : K.nm(id))}</b><small>${esc(r ? (pl.bot ? t('bots') : K.nm(id)) : t('mode_detective'))}</small></span>${r !== bad ? `<span class="rt">${pack().questions.map((k) => `<i class="${q.votes?.[id]?.[k.id] === e.answers[k.id] ? 'y' : ''}"></i>`).join('')}</span>` : `<span class="rt">${ic('skull')}</span>`}<span class="sc">${pl.score}</span></div>`).join('')}</div>
    <h4>${esc(t('liesT'))}</h4>${e.lies.map((l) => { const s = lineById(l.line); return `<div class="ly">${face(l.by, 'xs')}<p><s>${esc(x(s?.text))}</s>${esc(x(l.truth))}</p><button data-action="hear" data-id="${l.line}" aria-label="${esc(t('hearLie'))}">${ic('play')}</button></div>`; }).join('')}</div>
    <div class="sh-actions">${K.isHost() ? btn('newcase', t('another'), { cls: 'big primary', icon: 'book' }) : `<p class="muted">${esc(t('k_waitNext'))}</p>`}</div>`);
  if (!ui.won || ui.over) return;
  ui.over = true;
  if (won) { sfx.ui('success'); burst({ x: innerWidth / 2, y: innerHeight * 0.3 }, { n: 30 }); }
}
window.__vc = { A, ui, refresh };
K.boot();
