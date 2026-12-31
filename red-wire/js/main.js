import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, addStrings } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat, duckWhile } from '../../shared/audio.js';
import { burst, slam, move, shake, word, flash, fireworks, smoke, boom, clearSlam } from '../../shared/juice.js';
import { opt, buzz, clockwork, rulesList, awards } from '../../shared/quick.js';
import * as R from './rules.js';
import { body, note, finBody, press, value, page, say, clue, gly } from './view.js';
import { sfx } from './fx.js';

addStrings({
  zh: { hurry_t: '给 {name} 60 秒', hurry_sent: '{name} 只剩 60 秒', hurry_you: '房主催你了：只剩 60 秒' },
  en: { hurry_t: 'Give {name} 60 seconds', hurry_sent: '{name} has 60 seconds left', hurry_you: 'The host hurried you: 60 seconds left' },
});
const ui = { no: -1, cur: 0, inp: {}, tab: null, holder: '', sec: -1, said: '', busy: 0 };
const T = clockwork();
let K;

let hushed = false;
const hush = (on) => { if (hushed === on) return; hushed = on; duckWhile('rw', on, on ? 0 : 0.4); };
const mine = (pub = K.app.pub) => pub?.teams?.find((x) => x.ids.includes(K.me())) || null;
const fmt = (ms) => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const left = (x) => (x.clock < 0 ? -1 : Math.max(0, x.state === 'live' ? x.clock - (performance.now() - K.app.recvAt) : x.clock));
const name = (id) => K.rawName(K.P(id));
const tn = (x) => t('team', { n: x.k + 1 });

const game = {
  id: 'red-wire', prefix: 'rw', rules: R, pass: false,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="rw-h">${ic('bomb')}</span>`, t('h1'), t('h1b')], [`<span class="rw-h pg">${ic('book')}</span>`, t('h2'), t('h2b')], ['<span class="rw-h s"><b>1</b><b>2</b></span>', t('h3'), t('h3b')], [`<span class="rw-h wr">${gly('fin')}</span>`, t('h4'), t('h4b')]],
  setup: (st, host) => `<h2>${esc(t('k_settings'))}</h2>${game.settings(st, host)}`,
  settings: (st, host) => opt(t('set_level'), t('set_level_d'), 'level', R.LEVELS, st.level, (v) => t(v === 'normal' ? 'normal_l' : v), host) + opt(t('set_clock'), '', 'clock', R.CLOCKS, st.clock, (v) => t(v), host),
  rulesHtml: () => rulesList(4, [t('r_time'), t('r_match'), t('r_teams'), t('r_bots')]),
  waitingFor: (pub) => (pub.stage === 'bomb' && pub.settings.clock === 'off' && pub.teams.some((x) => x.state === 'live' && x.clock < 0) ? pub.wait.filter((id) => !K.P(id)?.bot && id !== K.me()) : null),
  waitKey: (pub) => pub.teams.map((x) => `${x.solved}${x.miss}`).join(),
  hideTimer: () => true,
  reset: () => { T.clear(); hush(false); Object.assign(ui, { no: -1, cur: 0, inp: {}, tab: null, holder: '', sec: -1, said: '' }); },
  describe: (e) => { const k = `lg_${e.k}`; const s = t(k, { name: e.pid ? K.nm(e.pid) : '', n: e.no }); return s === k || e.k === 'light' ? '' : s; },
  render, events, results,
  actions: {
    ready: () => { if (K.act('ready')) return; sfx.ready(); buzz(20); },
    rwlook: (b) => { const p = Number(b.dataset.p); if (ui.cur === p) return; ui.cur = p; sfx.tap(); K.act('look', { p }); redo(); },
    rwtab: (b) => { ui.tab = b.dataset.p; sfx.page(); redo(); },
    rwask: () => { if (!K.app.priv.fin && K.app.priv.cur !== ui.cur) K.act('look', { p: ui.cur }); if (K.act('ask')) return; sfx.tap(); },
    rwin: (b) => {
      const el = b.closest('[data-pn]');
      const q = shown(el?.dataset.pn);
      if (!q) return;
      if (q.p !== 'f' && K.app.priv.role === 'hold' && ui.cur !== q.p) { ui.cur = q.p; K.act('look', { p: q.p }); }
      sfx[press(q.k, (ui.inp[q.p] ||= {}), b.dataset.i)]();
      buzz(12);
      redo();
    },
    rwgo: (b) => {
      const q = shown(b.closest('[data-pn]')?.dataset.pn);
      const v = q && value(q.k, ui.inp[q.p]);
      if (v == null || performance.now() - ui.busy < 350) return;
      ui.busy = performance.now();
      const hold = K.app.priv.role === 'hold';
      if (K.act(hold ? 'try' : 'tell', { p: q.p, v, no: K.app.pub.no })) return;
      if (q.k === 'fin' && hold) sfx.snip(); else sfx.press();
      buzz(30);
    },
  },
};
K = createGame(game);
const redo = () => render(K.app.pub, K.app.priv, { redraw: true });

function shown(p) {
  const v = K.app.priv;
  if (p == null) return null;
  if (v.role === 'hold') return p === 'f' ? (v.fin ? { p: 'f', k: 'fin', w: v.fin } : null) : { p: Number(p), ...v.panels[p] };
  const b = v.bot;
  return !b ? null : p === 'f' ? (b.fin ? { p: 'f', k: 'fin', w: b.fin } : null) : b.face ? { p: Number(p), ...b.face } : null;
}
const segs = (x) => `<span class="sg">${Array.from({ length: x.of }, (_, i) => `<i class="${i < x.solved ? 'on' : ''}"></i>`).join('')}<i class="w ${x.state === 'safe' ? 'on' : x.state === 'boom' ? 'bad' : ''}"></i></span>`;
const cracks = (x) => (x.miss ? `<span class="ck2" title="${esc(t('crackN', { n: x.miss }))}">${ic('bolt').repeat(Math.min(3, x.miss))}${x.miss > 3 ? `<b>${x.miss}</b>` : ''}</span>` : '');
const clk = (x) => `<b class="ckk" data-clk="${x.k}">${x.clock < 0 ? '∞' : fmt(left(x))}</b>`;

function topHtml(pub, x) {
  const race = pub.teams.length > 1 ? `<div class="race">${pub.teams.map((q) => `<span class="${q.k === x.k ? 'me' : ''} ${q.state}"><em>${q.k + 1}</em>${segs(q)}</span>`).join('')}</div>` : '';
  const crew = x.ids.filter((id) => K.P(id)).slice(0, 6);
  return `<div class="top"><div class="clk">${ic('bomb')}${clk(x)}</div>${cracks(x)}<span class="mates">${crew.map((id) => `<span class="vt ${id === x.holder ? 'h' : ''}" data-pid="${esc(id)}" title="${esc(K.nm(id))}">${K.av(K.P(id), 'xs')}</span>`).join('')}</span></div>${race}`;
}
function goBtn(q, on, plan) {
  const hold = K.app.priv.role === 'hold';
  const v = value(q.k, ui.inp[q.p]);
  return `<button class="lc-btn primary go ${q.k === 'fin' ? 'cut' : ''}" data-action="rwgo" ${v == null || plan ? 'disabled' : ''}>${esc(plan ? t('told', { name: name(on) }) : hold ? t('g_' + q.k) : `${t('tell')}: ${t('g_' + q.k)}`)}</button>`;
}
function panelHtml(q, { done, on, plan, holder }) {
  const f = q.k === 'fin';
  return `<section class="pn k-${q.k} ${done ? 'dn' : ''} ${on ? 'on' : ''}" data-pn="${q.p}"><header><h3>${gly(q.k)}${esc(t('k_' + q.k))}</h3><small>${esc(f ? t('n_fin') : note(q.k, q.v))}</small><i class="led"></i></header><div class="bd">${f ? finBody(q.w, ui.inp.f || {}) : body(q.k, q.v, ui.inp[q.p])}</div><footer>${done ? `<span class="okk">${ic('check')}</span>` : goBtn(q, holder, plan)}</footer></section>`;
}
const sayHtml = (k, l) => l.map((q) => `<p class="bub"><span class="vt" data-pid="${esc(q.by)}">${K.av(K.P(q.by), 'xs')}</span><span>${esc(say(k, q))}</span></p>`).join('');

function holdHtml(pub, x, v) {
  const fin = !!v.fin;
  const n = v.panels.length;
  const strip = Array.from({ length: n }, (_, i) => `<button class="tb ${v.done[i] ? 'dn' : ''} ${!fin && i === ui.cur ? 'on' : ''}" data-action="rwlook" data-p="${i}" ${fin || v.done[i] ? 'disabled' : ''} aria-label="${esc(t('k_' + v.panels[i].k))}">${gly(v.panels[i].k)}<i class="led"></i></button>`).join('') + `<span class="tb fn ${fin ? 'on' : ''}">${gly('fin')}<i class="led"></i></span>`;
  const k = fin ? 'f' : v.panels[ui.cur].k;
  const sync = fin || v.cur === ui.cur;
  const bots = x.ids.some((id) => id !== K.me() && K.P(id)?.bot);
  const said = sync ? v.said : [];
  const full = said.length >= 2 && !fin;
  const notes = `<div class="nt ${said.length ? 'has' : ''}">${sayHtml(k, said)}${full || !bots ? (said.length || bots ? '' : `<p class="mut">${esc(t('others'))}</p>`) : v.asked && sync ? `<p class="mut">${esc(t('asking'))}</p>` : said.length ? '' : `<button class="lc-btn small ghost" data-action="rwask">${ic('chat')}${esc(t('ask'))}</button>`}</div>`;
  const pn = fin ? panelHtml({ p: 'f', k: 'fin', w: v.fin }, { on: true }) : v.panels.map((q, i) => panelHtml({ p: i, ...q }, { done: v.done[i], on: i === ui.cur })).join('');
  return `<div class="case ${fin ? 'fin' : ''}" style="--m:${n}"><nav class="strip">${strip}</nav><div class="pns">${pn}</div>${notes}</div>`;
}
function bookHtml(pub, x, v) {
  const b = v.bot;
  const pages = v.pages || [];
  const tabs = [...(b ? ['bomb'] : []), ...pages.map((q) => String(q.p)), 'fin'];
  if (!tabs.includes(ui.tab)) ui.tab = v.clue ? (b ? 'bomb' : 'fin') : b ? 'bomb' : String(pages.find((q) => !q.done)?.p ?? pages[0]?.p ?? 'fin');
  const strip = tabs.map((k) => {
    const q = pages.find((z) => String(z.p) === k);
    return `<button class="tb ${k === ui.tab ? 'on' : ''} ${q?.done ? 'dn' : ''} ${k === 'fin' ? `fn ${v.clue ? 'new' : 'shut'}` : ''} ${k === 'bomb' ? 'bm' : ''} ${b && (b.p === 'f' ? k === 'fin' : k === String(b.cur)) ? 'cur' : ''}" data-action="rwtab" data-p="${k}" aria-label="${esc(k === 'bomb' ? t('bombTab') : k === 'fin' ? t('lastPage') : t('k_' + q.k))}">${k === 'bomb' ? ic('bomb') : gly(q ? q.k : 'fin')}</button>`;
  }).join('');
  const q = pages.find((z) => String(z.p) === ui.tab) || (ui.tab === 'bomb' && b && b.p !== 'f' ? pages.find((z) => z.p === b.cur) : null);
  const sheet = (ui.tab === 'fin' || (ui.tab === 'bomb' && v.clue)) ? `<article class="pg fn"><h3>${gly('fin')}${esc(t('lastPage'))}</h3>${v.clue ? `<p>${esc(t('p_fin'))}</p>${v.clue.map((c) => `<p class="r">${esc(clue(c))}</p>`).join('')}` : `<div class="seal">${ic('lock')}<p>${esc(t('sealed'))}</p></div>`}</article>`
    : q ? `<article class="pg ${q.done ? 'dn' : ''}"><h3>${gly(q.k)}${esc(t('k_' + q.k))}${q.done ? `<em>${ic('check')}${esc(t('solvedP'))}</em>` : ''}</h3><div class="sts ${q.a && q.b ? 'both' : ''}">${['a', 'b'].filter((z) => q[z]).map((z, i, l) => `<section><h4>${esc(q.k === 'codes' || q.k === 'faces' ? t('bothTrue') : l.length > 1 ? t('step', { n: z === 'a' ? 1 : 2 }) : t(z === 'a' ? 's1only' : 's2only'))}</h4>${page(q.k, z, q[z])}</section>`).join('')}</div></article>` : '';
  let bomb = '';
  if (b) {
    const f = shown(b.p === 'f' ? 'f' : b.cur);
    bomb = `<div class="case bot ${b.p === 'f' ? 'fin' : ''} ${f ? '' : 'wt'}"><p class="see"><span class="vt" data-pid="${esc(x.holder)}">${K.av(K.P(x.holder), 'xs')}</span>${esc(t(f ? 'sees' : 'looking', { name: name(x.holder) }))}</p><div class="pns">${f ? panelHtml(f, { on: true, plan: b.plan, holder: x.holder }) : ''}</div>${b.said.length ? `<div class="nt has">${sayHtml(b.p === 'f' ? 'f' : pubKind(b), b.said)}</div>` : ''}</div>`;
  }
  return `<div class="book ${b ? 'wb' : ''} ${ui.tab === 'bomb' ? 'sb' : 'sp'}"><nav class="strip">${strip}</nav>${bomb}${sheet}</div>`;
}
const pubKind = (b) => b.face?.k || K.app.priv.pages?.find((z) => z.p === b.cur)?.k || 'faces';

function raceHtml(pub, x) {
  const list = pub.teams.slice().sort((a, b) => b.safe - a.safe || b.secs - a.secs || b.solved - a.solved);
  return `<div class="board" style="--n:${list.length}">${list.map((q) => `<div class="tm ${q.state} ${x && q.k === x.k ? 'me' : ''}"><span class="vt" data-pid="${esc(q.holder)}">${K.P(q.holder) ? K.av(K.P(q.holder)) : ''}</span><div><b>${esc(pub.teams.length > 1 ? tn(q) : name(q.holder))}</b><small>${esc(pub.teams.length > 1 ? name(q.holder) : x ? t('yourTeam') : t('bombN', { n: pub.no + 1, m: pub.bombs }))}</small></div><div class="hs">${Array.from({ length: pub.bombs }, (_, i) => `<i class="${q.hist[i] === 1 ? 'on' : q.hist[i] === 0 ? 'bad' : ''}">${ic(q.hist[i] === 0 ? 'fire' : q.hist[i] === 1 ? 'check' : 'bomb')}</i>`).join('')}</div>${segs(q)}${q.state === 'boom' ? `<b class="ckk bad">${esc(t('boomT'))}</b>` : clk(q)}${cracks(q)}</div>`).join('')}</div>`;
}
function render(pub, priv = {}, { redraw: re } = {}) {
  void re;
  if (pub.phase !== 'play' || !pub.teams) return;
  const me = K.me();
  const x = mine(pub);
  if (ui.no !== pub.no || (x && ui.holder !== x.holder)) Object.assign(ui, { no: pub.no, holder: x?.holder || '', inp: {}, tab: null, cur: priv.cur || 0, said: '' });
  if (priv.role === 'hold' && priv.done && !priv.fin && priv.done[ui.cur]) ui.cur = priv.done[priv.cur] ? priv.done.findIndex((d) => !d) : priv.cur;
  $('#phaseTitle').textContent = t('bombN', { n: pub.no + 1, m: pub.bombs });
  const hold = !!x && x.holder === me;
  $('#phaseSub').textContent = !x ? '' : hold ? t(pub.stage === 'bomb' ? 'subHold' : 'youHold') : t('subRead', { name: name(x.holder) });
  document.body.classList.toggle('sh-my-turn', hold && pub.stage === 'bomb' && x.state === 'live');
  let html;
  if (pub.stage === 'brief') {
    const h = x ? K.P(x.holder) : null;
    const wait = pub.players.filter((p) => !p.bot && !p.spectator && p.on && !pub.ready.includes(p.id)).length;
    html = x ? `<div class="mid brief"><div class="who ${hold ? 'me' : ''}">${K.av(h)}<span>${ic('bomb')}</span></div><h2>${esc(hold ? t('youHold') : t('holds', { name: name(x.holder) }))}</h2><p>${esc(t(hold ? 'youHoldD' : 'holdsD'))}</p>${pub.teams.length > 1 ? `<div class="tms"><b>${esc(tn(x))}</b>${x.ids.filter((id) => K.P(id)).map((id) => `<span class="vt" data-pid="${esc(id)}">${K.av(K.P(id), 'xs')}</span>`).join('')}</div>` : ''}${pub.ready.includes(me) ? `<p class="mut">${esc(t('waitN', { n: wait }))}</p>` : `<button class="lc-btn big primary" data-action="ready">${ic('check')}${esc(t('imReady'))}</button>`}</div>` : `<div class="mid">${raceHtml(pub, x)}</div>`;
  } else if (pub.stage === 'after' || !x || x.state === 'safe' || x.state === 'boom') {
    const ok = x?.state === 'safe';
    html = `<div class="mid ${x ? x.state : 'wall'}">${x ? `<div class="end ${ok ? 'ok' : 'bad'}"><i>${ic(ok ? 'shield' : 'fire')}</i><h2>${esc(t(ok ? 'defused' : 'boomT'))}</h2><p>${esc(ok ? (pub.settings.clock === 'off' ? t('allSolved') : t('defusedD', { t: fmt(x.clock) })) : t('why_' + (x.why || 'time')))}</p></div>` : ''}${pub.teams.length > 1 || !x ? raceHtml(pub, x) : ''}${x && pub.stage === 'after' ? (pub.ready.includes(me) ? '' : `<button class="lc-btn big primary" data-action="ready">${esc(t('k_ok'))}</button>`) : x && pub.teams.length > 1 ? `<p class="mut">${esc(t('waitTeams'))}</p>` : ''}</div>`;
  } else if (x.state === 'cut') html = `<div class="mid hush"><i>${gly('fin')}</i><p>${esc(hold ? t('hush') : t('cutting', { name: name(x.holder) }))}</p></div>`;
  else html = topHtml(pub, x) + (priv.role === 'hold' && priv.panels ? holdHtml(pub, x, priv) : priv.pages ? bookHtml(pub, x, priv) : '');
  const g = $('#game');
  if (!$('.rwr', g)) { g._h = null; g.innerHTML = '<div class="rwr"></div>'; }
  const el = $('.rwr', g);
  el.className = `rwr s-${pub.stage} ${x ? x.state : 'wall'} ${hold ? 'hold' : 'read'}`;
  setHtml(el, html);
  const n = JSON.stringify([ui.no, priv.said || priv.bot?.said || []]);
  if (ui.said && n !== ui.said && n.length > ui.said.length) sfx.read();
  ui.said = n;
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if ((mine(pub) || pub.teams[0])?.state !== 'cut') hush(false);
  if (fresh) { setMood('play'); setHeat(0.2); return; }
  const me = mine(pub);
  if (pub.stage === 'brief' && prev?.stage !== 'brief') { setHeat(0.2); sfx.press(); }
  if (pub.stage === 'bomb' && prev?.stage !== 'bomb') { sfx.start(); buzz([20, 60, 20]); }
  for (const x of pub.teams) {
    const was = prev?.no === pub.no ? prev?.teams?.find((q) => q.k === x.k) : null;
    if (!was) continue;
    const own = me ? x.k === me.k : pub.teams.length === 1;
    if (!own) { if (was.state !== x.state && (x.state === 'safe' || x.state === 'boom')) sfx.far(x.state === 'safe'); if (x.rush && !was.rush && me?.state === 'live') continue; continue; }
    if (x.solved > was.solved) {
      sfx.fix();
      buzz(35);
      const el = $('.top .clk') || $('.board');
      if (el) burst(el, { n: 16, speed: 7 });
      if (x.solved === x.of && x.state === 'live') { sfx.seal(); slam(t('allSolved'), { sub: t('k_fin'), color: '#ff6a5e', ms: 1300 }); }
    }
    if (x.miss > was.miss && x.state !== 'boom') {
      sfx.crack();
      shake(0.7);
      buzz([60, 40, 90]);
      flash('#ff3a2c', 0.35);
      const at = $('.top .clk') || $('.board');
      if (at) { move(at, 'hit'); word(at, pub.settings.clock === 'off' ? t('crackN', { n: x.miss }) : t('minus'), { color: '#ff8a7a', size: 34 }); }
      if (pub.settings.clock !== 'off' && matchMedia('(prefers-reduced-motion: reduce)').matches) K.toast(t('minus'));
    }
    if (x.rush && !was.rush) K.toast(t('rush'));
    if (was.holder !== x.holder && x.state === 'live') { if (x.holder === K.me()) { slam(t('newHold'), { color: '#ffd23f', ms: 1500 }); buzz([40, 40, 40]); } else K.toast(t('newHoldO', { name: name(x.holder) })); }
    if (x.state !== was.state) {
      if (x.state === 'cut') { clearSlam(); hush(true); if (x.holder !== K.me()) sfx.snip(); setHeat(0); }
      if (x.state === 'safe') { hush(false); sfx.safe(); setHeat(0.1); fireworks(3); buzz([30, 40, 30, 40, 80]); }
      if (x.state === 'boom') {
        hush(false);
        sfx.boom();
        setHeat(0.1);
        const c = { x: innerWidth / 2, y: innerHeight / 2 };
        boom(c, { power: 1.4 });
        smoke(c, { n: 26, color: '#1d1512', size: 80, speed: 9, life: 90 });
        shake(1);
        buzz([120, 60, 200]);
        slam(t('boomT'), { sub: t('why_' + (x.why || 'time')), color: '#ff6a3c', ms: 1500 });
      }
    }
  }
}
setInterval(() => {
  const pub = K.app.pub;
  if (pub?.phase !== 'play' || pub.stage !== 'bomb') return;
  $$('[data-clk]').forEach((el) => {
    const x = pub.teams.find((q) => q.k === Number(el.dataset.clk));
    if (!x || x.clock < 0) return;
    const ms = left(x);
    const s = fmt(ms);
    if (el.textContent !== s) el.textContent = s;
    el.classList.toggle('low', ms <= 30000 && x.state === 'live');
  });
  const x = mine(pub) || (pub.teams.length === 1 ? pub.teams[0] : null);
  if (!x || x.state !== 'live') return;
  const ms = left(x);
  const half = x.clock >= 0 && ms <= 10000 ? 500 : 1000;
  const s = x.clock < 0 ? Math.floor(performance.now() / 1000) : Math.ceil(ms / half) * half;
  if (s === ui.sec) return;
  ui.sec = s;
  if (document.hidden) return;
  if (x.clock < 0) { sfx.tick(0.08); return; }
  if (ms > 30000) { sfx.tick(0.12); setHeat(0.25 + 0.3 * (1 - Math.min(1, ms / 180000))); } else { sfx.beat(0.35 + 0.4 * (1 - ms / 30000)); setHeat(0.7 + 0.3 * (1 - ms / 30000)); }
}, 120);

function results(pub, { fresh }) {
  T.clear();
  hush(false);
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const many = r.teams.length > 1;
  const top = r.teams[0];
  const badge = (q) => `<div class="hs">${q.hist.map((h) => `<i class="${h ? 'on' : 'bad'}">${ic(h ? 'check' : 'fire')}</i>`).join('')}</div>`;
  const folk = (q, n = 6) => q.ids.filter((id) => K.P(id)).slice(0, n).map((id) => `<span class="fk vt" data-pid="${esc(id)}">${K.av(K.P(id))}<small>${esc(K.rawName(K.P(id)))}</small></span>`).join('');
  const wins = many ? r.teams.filter((q) => q.ids.length && r.win.includes(q.ids[0])) : [];
  const head = many ? (!wins.length ? t('over0') : wins.length > 1 ? t('overTie') : t('overWin', { n: wins[0].k + 1 })) : t('overOne', { n: top?.safe || 0 });
  const sub = many ? t('overOne', { n: top.safe }) : top?.safe === 3 ? t('overD') : top?.safe ? '' : t('over0');
  const list = many ? `<div class="lc-card rw-tl">${r.teams.map((q, i) => `<div class="res-row ${q.ids.includes(K.me()) ? 'me' : ''} ${wins.includes(q) ? 'win' : ''}"><span class="rk">${i + 1}</span><span class="who"><b>${esc(t('team', { n: q.k + 1 }))}</b>${q.ids.filter((id) => K.P(id)).slice(0, 6).map((id) => K.av(K.P(id), 'xs')).join('')}</span><span class="sc">${badge(q)}</span></div>`).join('')}</div>` : '';
  setHtml($('#results'), `<div class="res-side rw-fin"><div class="fks">${top ? folk(top) : ''}</div>${top ? badge(top) : ''}<div class="sh-hero"><h2>${esc(head)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${K.againBtns()}</div><div class="scroll">${awards(K, r.awards, (k) => r.val[k])}${list}</div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = '';
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (K.app.screen ? top?.safe >= (many ? 1 : 2) : r.win.includes(K.me())) { sfx.win(); fireworks(4); } else sfx.lose();
}

let sx = null;
document.addEventListener('pointerdown', (e) => { sx = e.target.closest?.('.pg') ? [e.clientX, e.clientY] : null; });
document.addEventListener('pointerup', (e) => {
  if (!sx) return;
  const dx = e.clientX - sx[0];
  const dy = e.clientY - sx[1];
  sx = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const l = $$('.book .strip .tb');
  l[l.findIndex((b) => b.classList.contains('on')) + (dx < 0 ? 1 : -1)]?.click();
});
document.addEventListener('keydown', (e) => {
  const pub = K.app.pub;
  if (pub?.phase !== 'play' || pub.stage !== 'bomb' || K.covered() || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const l = $$('.rwr .strip button.tb:not(:disabled)');
  if (l.length) { e.preventDefault(); l[(l.findIndex((b) => b.classList.contains('on')) + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length].click(); }
});
K.boot();
