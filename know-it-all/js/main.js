import './strings.js';
import { createGame, $, $$, esc, setHtml } from '../../shared/kit.js';
import { t, getLang } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { setMood, setHeat } from '../../shared/audio.js';
import { burst, wave, slam, move, shake, fireworks, stream } from '../../shared/juice.js';
import * as R from './rules.js';
import { load } from './bank/index.js';
import { sfx, buzz } from './fx.js';

const GOLD = '#f6e3b0';
const ui = { key: '', v: null, step: 0, timers: [], off: [], opened: -1, lockAt: -1e4 };
let K;
const MODE_IC = { classic: 'trophy', teams: 'flag', quick: 'bolt', survivor: 'heart' };
const LET = ['A', 'B', 'C', 'D'];
const lampSvg = '<svg class="lp" viewBox="0 0 60 60" aria-hidden="true"><path class="gl" d="M30 4C18 4 11 13 11 23C11 32 19 36 20 44H40C41 36 49 32 49 23C49 13 42 4 30 4Z"/><path class="fil" d="M23 26Q26 18 30 26T37 26M23 26V43M37 26V43"/><path class="cap" d="M20 46H40V50H20ZM22 52H38V56H22Z"/></svg>';
const seg = (key, vals, cur, label, host) => `<div class="opt-r ${host ? '' : 'ro'}">${vals.map((v) => `<button data-set="${key}" data-v='${JSON.stringify(v)}' class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${esc(label(v))}</button>`).join('')}</div>`;
const group = (h, body, d = '') => `<div class="opt"><div class="opt-h">${esc(h)}${d ? `<small>${esc(d)}</small>` : ''}</div>${body}</div>`;
const SEEN = 'kq-seen';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '[]'); } catch { return []; } };

const game = {
  id: 'know-it-all', prefix: 'kq', rules: R,
  facts: () => [['people', t('f_players')], ['clock', t('f_mins')], ['mic', t('f_voice')]],
  how: () => [[`<span class="hl on">${lampSvg}</span>`, t('h1'), t('h1b')], [ic('people'), t('h2'), t('h2b')], ['<span class="hnum">1889</span>', t('h3'), t('h3b')], [ic('coin'), t('h4'), t('h4b')]],
  setup: (st, host) => {
    if (host) load(R.wantKeys(st)).catch(() => {});
    return `<h2>${esc(t('k_settings'))}</h2><div class="modes ${host ? '' : 'ro'}">${R.MODES.map((m) => `<button data-set="mode" data-v='"${m}"' class="${st.mode === m ? 'on' : ''}" aria-pressed="${st.mode === m}">${ic(MODE_IC[m])}<b>${esc(t('m_' + m))}</b><small>${esc(t(`m_${m}_d`))}</small></button>`).join('')}</div>${game.settings(st, host)}`;
  },
  settings: (st, host) => `${st.mode === 'teams' ? group(t('teams'), seg('teams', R.TEAMS, st.teams, (n) => t('teamsN', { n }), host)) : ''}
    ${group(t('packs'), `<div class="opt-r ${host ? '' : 'ro'}"><button data-set="shared" data-v="${!st.shared}" class="${st.shared ? 'on' : ''}" aria-pressed="${st.shared}">${esc(t('p_shared'))}</button>${R.PACKS.map((p) => `<button data-set="pack" data-v='"${p}"' class="${st.packs.includes(p) ? 'on' : ''}" aria-pressed="${st.packs.includes(p)}">${esc(t('p_' + p))}</button>`).join('')}</div>`, t('packs_d'))}
    ${group(t('level'), seg('level', R.LEVELS, st.level, (v) => t('lv_' + v), host))}
    ${group(t('timer'), seg('timer', R.TIMERS, st.timer, (v) => (v ? t('sec', { n: v }) : t('off')), host))}`,
  rulesHtml: () => `<h3>${esc(t('k_howT'))}</h3><ul>${[1, 2, 3, 4].map((i) => `<li><b>${esc(t('h' + i))}.</b> ${esc(t(`h${i}b`))}</li>`).join('')}</ul>${R.MODES.map((m) => `<h3>${esc(t('m_' + m))}</h3><p>${esc(t(`m_${m}_d`))}</p>`).join('')}`,
  waitingFor: (pub) => pub.wait?.filter((id) => !K.P(id)?.bot && id !== K.me()),
  hideTimer: (pub) => pub.stage === 'reveal' || (pub.stage === 'cat' && !pub.wager) || pub.open > 0,
  tick: () => { if (K.app.pub.wait?.includes(K.me())) sfx.tick(); },
  reset: () => { clearTimers(); Object.assign(ui, { key: '', v: null, vFor: null, step: 0, opened: -1 }); },
  describe(e) {
    if (e.k === 'start') return t('lg_start', { n: e.q });
    if (e.k === 'ask') return t('c_' + e.cat);
    if (e.k === 'reveal') return e.one ? t('lg_one', { name: K.nm(e.one) }) : t('lg_reveal', { n: e.q, of: e.of });
    if (e.k === 'out' || e.k === 'risen') return t('lg_' + e.k, { name: K.nm(e.pid) });
    return e.k === 'over' ? t('lg_over') : '';
  },
  render, events, results, logOf: (pub) => pub.log,
  actions: {
    start: () => { const h = K.app.host; if (!h) return; h.state.seen = seen(); load(R.wantKeys(h.state.settings)).then(() => { K.hostAct('start'); try { localStorage.setItem(SEEN, JSON.stringify(h.state.seen.slice(-1200))); } catch { /* storage full */ } }).catch(() => K.toast(t('k_noConn'))); },
    pick: (b) => pick(Number(b.dataset.i), b),
    lockn: () => pick(ui.v, $('.kq-num')),
    nm1: () => bump(-1), np1: () => bump(1),
    stake: (b) => { K.act('stake', { n: Number(b.dataset.n) }); sfx.stake(Number(b.dataset.n)); },
    back: (b) => { K.act('back', { pid: b.dataset.pid || null }); sfx.back(); if (K.modalTag() === 'back') K.closeModal(); },
    openback: () => backSheet(),
    nextq: () => { K.act('ready'); sfx.tap(); },
  },
};
K = createGame(game);

const clearTimers = () => { ui.timers.forEach(clearTimeout); ui.timers = []; };
const later = (ms, fn) => ui.timers.push(setTimeout(fn, ms));
const spec = () => { const p = K.P(K.me()); return !p || p.spectator; };
const txt = (pub) => pub.q[getLang()] || pub.q.en;
const fmt = (n, pub) => { const u = txt(pub).u; const year = !u && pub.q.max <= 2100 && pub.q.min >= 0 && pub.q.max > 1000; return `${year ? n : Number(n).toLocaleString(getLang() === 'zh' ? 'zh-CN' : 'en-US')}${u ? ' ' + u : ''}`; };

function build() {
  if ($('.kq')) return;
  $('#game').innerHTML = '<div class="kq"><div class="kq-top"></div><div class="kq-body"></div><div class="kq-foot"></div><div class="kq-crew crew"></div></div>';
}
function pick(v, el) {
  if (v == null) return;
  if (K.act('pick', { v })) return;
  sfx.pick();
  buzz(18);
  if (el) { move(el, 'pop'); wave(el, { color: GOLD, size: 90 }); }
}
function bump(d) {
  const q = K.app.pub.q;
  setNum(Math.max(q.min, Math.min(q.max, Math.round((ui.v + d * q.step) * 1e4) / 1e4)));
}
function setNum(v) {
  ui.v = v;
  const r = $('#kqR');
  if (r) r.value = String(v);
  const b = $('#kqV');
  if (b) b.textContent = fmt(v, K.app.pub);
  sfx.slide(v);
}
function backSheet() {
  const cur = K.P(K.me())?.back;
  K.modal(`${K.sheetHead(t('backT'))}<p>${esc(t('backD'))}</p><div class="kq-bk"><button data-action="back" data-pid="" class="${cur ? '' : 'on'}">${ic('x')}<span>${esc(t('noBack'))}</span></button>${K.ranked().filter((p) => p.id !== K.me()).map((p) => `<button data-action="back" data-pid="${esc(p.id)}" class="${cur === p.id ? 'on' : ''}">${K.av(p, 'xs')}<span>${esc(K.rawName(p))}</span></button>`).join('')}</div>`, { tag: 'back' });
}

function waitLine(pub) {
  const w = pub.wait.filter((id) => id !== K.me());
  return !w.length ? '' : w.length === 1 ? t('waitOne', { name: K.nm(w[0]) }) : t('waitN', { n: w.length });
}
const canBack = (pub) => ['classic', 'quick'].includes(pub.settings.mode) && K.seated().length > 1 && !spec();
function backBtn(pub) {
  if (!canBack(pub)) return '';
  const b = K.P(K.me())?.back;
  return `<button class="lc-btn ${b ? '' : 'ghost'} kq-back" data-action="openback">${b ? K.av(K.P(b), 'xs') : ic('people')}<span>${esc(b ? t('backing', { name: K.nm(b) }) : t('backT'))}</span></button>`;
}

function topHtml(pub) {
  const cat = `<span class="kq-cat c-${pub.cat}">${esc(t('c_' + pub.cat))}</span><span class="kq-d" aria-label="${pub.d}">${'◆'.repeat(pub.d)}${'◇'.repeat(3 - pub.d)}</span>`;
  if (pub.stage === 'cat') return '';
  const q = txt(pub).q;
  return `<div class="kq-meta">${cat}</div><h2 class="kq-q ${[...q].length > (getLang() === 'zh' ? 26 : 62) ? 'long' : ''}">${esc(q)}</h2>`;
}
function bodyHtml(pub, priv) {
  if (pub.stage === 'cat') {
    return `<div class="kq-card">${pub.first && ['classic', 'teams'].includes(pub.settings.mode) ? `<small>${esc(t('r' + pub.r))}</small>` : ''}<b class="c-${pub.cat}">${esc(t('c_' + pub.cat))}</b><span class="kq-d">${'◆'.repeat(pub.d)}${'◇'.repeat(3 - pub.d)}</span></div>`;
  }
  const s = pub.show;
  if (pub.type === 'c') {
    return `<div class="kq-opts ${pub.stage}">${txt(pub).o.map((o, i) => {
      const mine = priv.v === i || s?.picks[K.me()] === i;
      const pickers = s && ui.step >= 1 ? Object.entries(s.picks).filter(([, v]) => v === i).map(([id]) => K.P(id)).filter(Boolean) : priv.mates ? priv.mates.filter(([, v]) => v === i).map(([id]) => K.P(id)).filter(Boolean) : [];
      const dark = s && ui.off.includes(i);
      const win = s && ui.step >= 3 && i === s.right;
      return `<button class="kq-o ${mine ? 'mine' : ''} ${dark ? 'dark' : ''} ${win ? 'win' : ''}" data-action="pick" data-i="${i}" ${pub.stage !== 'ask' || ui.opened !== pub.i || (priv.v != null && pub.settings.mode !== 'teams') || spec() ? 'aria-disabled="true"' : ''}>${lampSvg}<i class="lt">${LET[i]}</i><span class="ot">${esc(o)}</span><span class="pk">${pickers.slice(0, 5).map((p) => K.av(p, 'xs')).join('')}${pickers.length > 5 ? `<em>+${pickers.length - 5}</em>` : ''}</span></button>`;
    }).join('')}</div>`;
  }
  const q = pub.q;
  if (pub.stage === 'ask') {
    const v = priv.v ?? ui.v;
    const lockedIn = priv.v != null && pub.settings.mode !== 'teams';
    return `<div class="kq-num ${lockedIn ? 'lk' : ''}"><b id="kqV">${esc(fmt(v, pub))}</b><div class="kq-sl"><button class="lc-btn" data-action="nm1" aria-label="−" ${lockedIn ? 'disabled' : ''}>${ic('minus')}</button><input id="kqR" type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${v}" ${lockedIn || spec() ? 'disabled' : ''} aria-label="${esc(t('slide'))}"><button class="lc-btn" data-action="np1" aria-label="+" ${lockedIn ? 'disabled' : ''}>${ic('plus')}</button></div><div class="kq-ends"><span>${esc(fmt(q.min, pub))}</span><span>${esc(fmt(q.max, pub))}</span></div></div>`;
  }
  const pos = (v) => ((v - q.min) / (q.max - q.min)) * 100;
  const list = Object.entries(s.picks).map(([id, v]) => ({ id, v, p: K.P(id) })).filter((x) => x.p).sort((a, b) => a.v - b.v);
  const show = list.length > 14 ? list.filter((x) => x.id === K.me() || s.hits.includes(x.id)).slice(0, 8) : list;
  const lanes = [];
  return `<div class="kq-line ${ui.step >= 3 ? 'in' : ''}">${show.map((x) => { let k = 0; while (lanes[k] != null && pos(x.v) - lanes[k] < 11) k++; if (k > 3) k = 3; lanes[k] = pos(x.v); return `<span class="ln ${ui.step >= 3 && s.hits.includes(x.id) ? 'hit' : ''} ${x.id === K.me() ? 'me' : ''}" data-ln="${esc(x.id)}" style="left:${pos(x.v)}%;--k:${k}">${K.av(x.p, 'xs')}</span>`; }).join('')}${list.length > 14 ? list.map((x) => `<i class="dt" style="left:${pos(x.v)}%"></i>`).join('') : ''}<div class="bar"></div><span class="ans" style="left:${ui.step >= 2 ? pos(s.right) : 0}%"><b>${ui.step >= 3 ? esc(fmt(s.right, pub)) : '?'}</b></span><div class="kq-ends"><span>${esc(fmt(q.min, pub))}</span><span>${esc(fmt(q.max, pub))}</span></div></div>`;
}

function headline(pub) {
  const s = pub.show;
  const mine = K.me();
  const p = K.P(mine);
  const hit = s.hits.includes(mine);
  const ans = pub.settings.mode === 'teams' ? s.teams?.some((x) => x.t === p?.team) : s.picks[mine] != null;
  const pts = pub.settings.mode === 'teams' ? s.teams?.find((x) => x.t === p?.team)?.n || 0 : pub.settings.mode === 'survivor' ? 0 : s.pts[mine] || 0;
  const n = s.hits.length;
  const answered = Object.keys(s.picks).length;
  let line;
  if (pub.type === 'n') line = n ? t('closest', { name: s.hits.slice(0, 2).map(K.nm).join(', ') }) : t('none');
  else if (pub.settings.mode === 'teams') { const w = s.teams?.filter((x) => x.hit) || []; line = w.length ? w.map((x) => t('teamWin', { team: t('t' + x.t) })).join(' · ') : t('none'); } else line = n === 0 ? t('none') : n === 1 && answered > 1 ? t('only', { name: s.hits[0] === mine ? t('k_you') : K.nm(s.hits[0]) }) : n === answered && n > 1 ? t('all') : t('nRight', { n });
  const extra = s.risen?.length ? t('risen', { name: K.nm(s.risen[0]) }) : s.out?.length ? t('out', { name: s.out.slice(0, 2).map(K.nm).join(', ') }) : s.back?.some(([a]) => a === mine) ? t('backWin', { name: K.nm(p.back) }) : s.run?.[mine] ? t('streak', { n: s.run[mine] }) : line;
  return { b: spec() ? line : !ans ? t('noAns') : pub.type === 'n' && !hit ? line : pub.type === 'n' && s.picks[mine] === s.right ? t('exact') : t(hit ? 'right' : 'wrong'), pts, extra, good: hit };
}

function footHtml(pub, priv) {
  const me = K.P(K.me());
  if (pub.stage === 'cat') {
    if (pub.wager && !spec()) {
      const sc = me?.score || 0;
      return `<p class="kq-say"><b>${esc(priv.stake != null ? t('stakeOk', { n: priv.stake }) : t('stakeT'))}</b> ${esc(priv.stake != null ? waitLine(pub) : t('stakeD'))}</p><div class="kq-stk">${R.STAKES.map((n) => `<button class="lc-btn ${priv.stake === n ? 'primary' : ''}" data-action="stake" data-n="${n}" ${n > 50 && n > Math.max(50, sc) ? 'disabled' : ''}>${n}</button>`).join('')}</div>${backBtn(pub)}`;
    }
    return backBtn(pub) || `<p class="kq-say">${esc(t('getReady'))}</p>`;
  }
  if (pub.stage === 'ask') {
    if (spec()) return `<p class="kq-say">${esc(t('watch'))}</p>`;
    const g = me?.lives === 0 ? `<p class="kq-say">${esc(t('ghost', { n: 3 - (me.ghost || 0) }))}</p>` : '';
    if (ui.opened !== pub.i) return `<p class="kq-say">${esc(t('readIt'))}</p>`;
    if (priv.v != null && !(pub.settings.mode === 'teams' && pub.type === 'n')) return `<p class="kq-say ok">${ic('check')}<b>${esc(t('locked'))}</b> ${esc(waitLine(pub))}</p>`;
    if (pub.type === 'n') return `${g}<button class="lc-btn big primary" data-action="lockn">${ic('lock')}<span>${esc(t(priv.v != null ? 'locked' : 'lock'))}</span></button>`;
    return g || `<p class="kq-say">${esc(t('pickOne'))}</p>`;
  }
  const s = pub.show;
  const done = ui.step >= 3;
  const h = headline(pub);
  const ready = pub.done.includes(K.me());
  return `<div class="kq-res ${done ? 'in' : ''} ${h.good ? 'good' : ''}"><div class="v"><b>${esc(h.b)}</b>${h.pts ? `<span>${h.pts > 0 ? '+' : ''}${h.pts}</span>` : ''}</div><small>${esc(h.extra === h.b ? '' : h.extra)}</small><p>${esc(s[getLang()] || s.en)}</p></div>${spec() ? '' : `<button class="lc-btn big primary" data-action="nextq" ${ready || !done ? 'disabled' : ''}>${esc(ready ? t('nextWait') : t('next'))}</button>`}`;
}

function crewHtml(pub) {
  const s = pub.show;
  const done = pub.stage === 'reveal' && ui.step >= 3;
  const hush = pub.stage === 'reveal' && !done;
  const surv = pub.settings.mode === 'survivor';
  const gain = (p) => (pub.settings.mode === 'teams' ? s.teams?.find((x) => x.t === p.team)?.n || 0 : s.pts[p.id] || 0);
  const hearts = (p) => { const n = (p.lives || 0) + (hush && s.lost?.includes(p.id) ? 1 : 0) - (hush && s.risen?.includes(p.id) ? 1 : 0); return n > 0 ? '♥'.repeat(n) : '☾'; };
  return K.crew($('.kq-crew'), {
    sort: (a, b) => (done ? gain(b) - gain(a) : 0) || b.score - a.score,
    cls: (p) => `${pub.stage === 'ask' && pub.done.includes(p.id) ? 'lk' : ''} ${done && s.hits.includes(p.id) ? 'lk' : ''} ${surv && !p.lives ? 'off' : ''}`,
    badge: (p) => (pub.stage === 'ask' && pub.done.includes(p.id) ? `<i class="ok">${ic('check')}</i>` : p.run && !hush ? `<i class="ok o">${ic('fire')}</i>` : ''),
    sub: (p) => (surv ? `<span class="hp">${hearts(p)}</span>` : done && gain(p) ? (gain(p) > 0 ? '+' : '') + gain(p) : hush ? Math.max(0, p.score - gain(p)) : p.score),
  });
}

function paint(pub, priv) {
  setHtml($('.kq-top'), topHtml(pub));
  setHtml($('.kq-body'), bodyHtml(pub, priv));
  setHtml($('.kq-foot'), footHtml(pub, priv));
  setHtml($('.kq-crew'), crewHtml(pub));
  const r = $('#kqR');
  if (r && !r._on) { r._on = true; r.addEventListener('input', () => setNum(Number(r.value))); }
}

function render(pub, priv = {}, { redraw } = {}) {
  build();
  if (pub.phase !== 'play') return;
  const key = `${pub.turnId}`;
  const changed = ui.key !== key;
  ui.key = key;
  $('#phaseTitle').textContent = pub.total ? t('qOf', { n: pub.i + 1, m: pub.total }) : t('qN', { n: pub.i + 1 });
  $('#phaseSub').textContent = pub.settings.mode === 'teams' ? pub.teamScore.map((n, i) => `${t('t' + i)} ${n}`).join(' · ') : pub.settings.mode === 'classic' ? t('r' + pub.r) : t('m_' + pub.settings.mode);
  $('.kq').className = `kq s-${pub.stage} t-${pub.type} ${pub.stage === 'reveal' && ui.step < 3 ? 'tense' : ''}`;
  if (changed) {
    clearTimers();
    ui.off = [];
    ui.step = 0;
    if (pub.stage !== 'cat' && K.modalTag() === 'back') K.closeModal();
    if (pub.stage === 'ask') {
      if (ui.vFor !== pub.i) { ui.vFor = pub.i; ui.v = pub.type === 'n' ? pub.q.min + Math.round((pub.q.max - pub.q.min) / 2 / pub.q.step) * pub.q.step : null; }
      const open = () => { ui.opened = pub.i; const p2 = K.app.pub; if (p2?.stage === 'ask' && p2.i === pub.i) { paint(p2, K.app.priv); $('.kq').classList.add('open'); if (pub.type === 'c') sfx.lamps(); } };
      if (pub.open > 60) later(pub.open, open); else ui.opened = pub.i;
    }
  }
  document.body.classList.toggle('sh-my-turn', pub.wait.includes(K.me()) && (pub.stage === 'cat' || ui.opened === pub.i));
  if (pub.stage === 'ask' && ui.opened === pub.i) $('.kq').classList.add('open');
  if (pub.stage === 'reveal') { renderReveal(pub, priv, changed, redraw); return; }
  paint(pub, priv);
}

function renderReveal(pub, priv, changed, redraw) {
  const s = pub.show;
  const go = (step) => { ui.step = step; $('.kq').classList.toggle('tense', step < 3); paint(K.app.pub?.show ? K.app.pub : pub, K.app.priv); };
  if (!changed) { paint(pub, priv); return; }
  const wrong = pub.type === 'c' ? [0, 1, 2, 3].filter((i) => i !== s.right) : [];
  if (redraw || document.hidden || pub.late < 2500) { ui.off = wrong; ui.step = 3; paint(pub, priv); return; }
  go(0);
  later(250, () => { go(1); $$('.pk .lc-avatar, .ln .lc-avatar').slice(0, 12).forEach((el, i) => setTimeout(() => { move(el, 'pop'); sfx.other(); }, i * 60)); });
  later(900, () => { sfx.hush(); setHeat(1); });
  if (pub.type === 'c') {
    const picks = Object.values(s.picks);
    wrong.sort((a, b) => picks.filter((v) => v === a).length - picks.filter((v) => v === b).length || Math.random() - 0.5);
    [1500, 2250, 3250].forEach((ms, i) => later(ms, () => { ui.off = wrong.slice(0, i + 1); go(2); sfx.dark(i); shake(0.12 + i * 0.1); buzz(14); }));
    later(3900, () => { go(3); land(pub); });
  } else {
    later(1500, () => go(2));
    later(3000, () => { go(3); land(pub); });
  }
}
function land(pub) {
  const s = pub.show;
  const mine = K.me();
  const good = s.hits.includes(mine);
  const el = pub.type === 'c' ? $('.kq-o.win') : $('.ans b');
  if (el) { wave(el, { color: GOLD, size: 200 }); burst(el, { n: good ? 44 : 18, speed: 10, colors: [GOLD, '#fff1d0'] }); }
  if (good) { sfx.right(); buzz([20, 40, 40]); } else if (s.picks[mine] != null) sfx.wrong(); else sfx.right();
  const n = s.hits.length;
  if (n === 1 && Object.keys(s.picks).length > 2 && pub.type === 'c') { sfx.only(); slam(t('only', { name: s.hits[0] === mine ? t('k_you') : K.nm(s.hits[0]) }), { color: GOLD, ms: 1100, tone: 'light' }); }
  if (s.stake[mine] > 0 && el) { sfx.coins(); stream(el, $('.kq-crew .me') || '.kq-crew', { n: Math.min(12, 3 + s.stake[mine] / 20) }); }
  if (s.back.some(([a]) => a === mine)) later(500, sfx.coins);
  if (s.out?.length) later(700, () => { sfx.out(); slam(t('out', { name: s.out.slice(0, 2).map(K.nm).join(', ') }), { color: '#c2412f', ms: 1200, tone: 'light' }); });
  if (s.risen?.length) later(900, () => { sfx.risen(); slam(t('risen', { name: K.nm(s.risen[0]) }), { color: GOLD, ms: 1200, tone: 'light' }); });
  later(1500, () => setHeat(0.2));
}

function events(evs, pub, { fresh, prev }) {
  if (pub.phase !== 'play') return;
  if (fresh) { setMood('play'); setHeat(0.2); if (pub.i === 0) sfx.open(); }
  if (prev?.turnId !== pub.turnId || fresh) {
    if (pub.stage === 'cat') { if (pub.first && pub.i > 0 && pub.settings.mode !== 'quick') { sfx.round(); slam(t('r' + pub.r), { color: GOLD, ms: 1200 }); } else if (!fresh) sfx.cat(); move($('.kq-card'), 'pop'); }
    if (pub.stage === 'ask') sfx.ask();
  } else if (pub.done?.length > (prev?.done?.length || 0) && pub.stage === 'ask' && !pub.done.every((id) => prev.done.includes(id) || id === K.me())) { if (performance.now() - ui.lockAt > 600) { ui.lockAt = performance.now(); sfx.other(); } setHeat(pub.wait.length <= 2 ? 0.7 : 0.35); }
}

function results(pub, { fresh }) {
  clearTimers();
  document.body.classList.remove('sh-my-turn');
  const r = pub.result;
  const rk = K.ranked();
  const tie = rk.length > 1 && rk[0].score === rk[1].score;
  let title;
  let mine;
  let top = rk.length > 1 ? K.podium(rk) : `<div class="kq-solo">${rk[0]?.score ?? 0}</div>`;
  if (r.teams) {
    const m = Math.max(...r.teams);
    const w = r.teams.map((n, i) => [n, i]).filter(([n]) => n === m).map(([, i]) => i);
    title = w.length > 1 ? t('overTie') : t('overTeam', { team: t('t' + w[0]) });
    mine = w.includes(K.P(K.me())?.team);
    top = `<div class="kq-teams">${r.teams.map((n, i) => `<div class="t${i} ${w.includes(i) ? 'w' : ''}"><b>${n}</b><small>${esc(t('t' + i))}</small></div>`).join('')}</div>`;
  } else { title = rk.length === 1 ? t('solo', { n: rk[0].score }) : tie ? t('overTie') : t('overT', { name: K.rawName(rk[0]) }); mine = rk[0]?.score === K.P(K.me())?.score; }
  const aw = Object.entries(r.awards).filter(([, a]) => a && K.P(a.id)).map(([k, a]) => `<div class="aw">${K.av(K.P(a.id), 'xs')}<div><b>${esc(t('aw_' + k))}</b><small>${esc(K.nm(a.id))} · ${esc(t(`aw_${k}_d`, { n: a.n }))}</small></div></div>`).join('');
  setHtml($('#results'), `<div class="res-side">${top}<div class="sh-hero"><h2>${esc(title)}</h2></div>${K.againBtns()}</div><div class="scroll">${aw ? `<div class="aws">${aw}</div>` : ''}<div class="lc-card">${K.boardHtml(rk)}</div></div>`);
  $('#phaseTitle').textContent = t('gameName');
  $('#phaseSub').textContent = t('m_' + pub.settings.mode);
  setHeat(0);
  if (!fresh || document.hidden) return;
  if (mine) { sfx.win(); fireworks(4); } else if (K.P(K.me())) sfx.lose();
}

document.addEventListener('keydown', (e) => {
  const pub = K.app.pub;
  if (!pub || pub.phase !== 'play' || K.covered() || /TEXTAREA/.test(document.activeElement?.tagName) || (document.activeElement?.tagName === 'INPUT' && document.activeElement.type !== 'range')) return;
  const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
  if (i >= 0 && e.key.length === 1 && pub.stage === 'ask' && pub.type === 'c') $(`.kq-o[data-i="${i}"]:not([aria-disabled])`)?.click();
  if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('.kq-foot .primary:not(:disabled)')?.click();
});
document.addEventListener('click', (e) => { if (e.target.closest('.kq-o[aria-disabled]')) e.stopImmediatePropagation(); }, true);
K.boot();
