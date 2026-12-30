import { burst } from '../../shared/party/moves.js';
import { t, addStrings } from '../../shared/party/i18n.js';
import { esc, patch, avatar, pop } from '../../shared/party/ui.js';

import { ic, die, RPS_ART as RPS } from '../../shared/party/art.js';

export const MINI_ICON = { react: ic('bolt'), taps: ic('hand'), rps: RPS.r, dice: die(5) };
const st = { key: '', sent: false, green: false, t0: 0, taps: 0, timers: [] };

const clear = () => { st.timers.forEach(clearTimeout); st.timers = []; };

export const miniName = (type) => t('mi_' + type);

export function miniTitle(c) {
  const m = c.g.mini;
  if (m.phase === 'result' || m.phase === 'done') return t('mi_tLoser', { name: c.name(m.loser) });
  return `${miniName(m.type)}${m.round > 1 ? ' · ' + t('mi_round', { n: m.round }) : ''}`;
}

function keyOf(m) { return `${m.type}:${m.round}:${m.goAt}:${m.phase}`; }

function sendOnce(c, a) {
  if (st.sent) return;
  st.sent = true;
  c.send({ a: 'mini', m: a });
}

function setupReact(c, m, el) {
  const pad = el.querySelector('#miniPad');
  if (!pad || pad._wired) return;
  pad._wired = true;
  const wait = m.goAt - c.now();
  const go = () => {
    requestAnimationFrame(() => {
      if (!pad.isConnected) return;
      st.green = true;
      st.t0 = performance.now();
      pad.classList.add('go');
      pad.querySelector('b').textContent = t('mi_tapNow');
      c.buzz(40);
    });
  };
  if (wait <= 0) go();
  else st.timers.push(setTimeout(go, wait));
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (st.sent) return;
    if (!st.green) {
      pad.classList.add('foul');
      pad.querySelector('b').textContent = t('mi_foul');
      c.sfx('bad');
      sendOnce(c, { a: 'react', ms: -1 });
      return;
    }
    const ms = Math.round(performance.now() - st.t0);
    pad.querySelector('b').textContent = `${ms} ms`;
    pad.classList.add('done');
    c.sfx('tap');
    sendOnce(c, { a: 'react', ms });
  });
}

function setupTaps(c, m, el) {
  const pad = el.querySelector('#miniPad');
  if (!pad || pad._wired) return;
  pad._wired = true;
  const lab = pad.querySelector('b');
  const toGo = m.goAt - c.now();
  const toEnd = m.endAt - c.now();
  for (let k = 3; k >= 1; k--) {
    const at = toGo - k * 1000;
    if (at > -1) st.timers.push(setTimeout(() => { if (!st.green) lab.textContent = String(k); }, Math.max(0, at)));
  }
  st.timers.push(setTimeout(() => { if (!pad.isConnected) return; st.green = true; pad.classList.add('go'); lab.textContent = t('mi_tapTap'); c.buzz(40); }, Math.max(0, toGo)));
  st.timers.push(setTimeout(() => { if (!pad.isConnected) return; st.green = false; pad.classList.remove('go'); pad.classList.add('done'); lab.textContent = `${st.taps}`; sendOnce(c, { a: 'taps', n: st.taps }); }, Math.max(0, toEnd)));
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!st.green || st.sent) return;
    st.taps++;
    lab.textContent = String(st.taps);
    c.sfx('tap');
    burst({ x: e.clientX, y: e.clientY }, { n: 5, size: 9, speed: 7, life: 380 });
  });
}

function playHtml(c, m) {
  const mine = m.alive.includes(c.me);
  const done = m.done.includes(c.me);
  if (c.display) return `<div class="miniintro"><div class="mi">${MINI_ICON[m.type]}</div><div class="mn">${esc(miniName(m.type))}</div><div class="hint">${t('mi_how_' + m.type)}</div><div class="hint">${t('everyoneIn', { n: m.done.length, m: m.alive.length })}</div></div>`;
  if (!mine) return `<div class="big-msg">${t('mi_safe')}</div><div class="hint">${t('everyoneIn', { n: m.done.length, m: m.alive.length })}</div>`;
  if (m.type === 'react') return `<div class="minipad react" id="miniPad"><b>${t('mi_wait')}</b><small>${t('mi_how_react')}</small></div>`;
  if (m.type === 'taps') return `<div class="minipad taps" id="miniPad"><b>${t('mi_ready')}</b><small>${t('mi_how_taps')}</small></div>`;
  if (m.type === 'rps') {
    if (done) return `<div class="big-msg">${t('mi_thrown')}</div><div class="hint">${t('everyoneIn', { n: m.done.length, m: m.alive.length })}</div>`;
    return `<div class="big-msg">${t('mi_throw')}</div><div class="rpsrow ctl">${Object.entries(RPS).map(([k, e]) => `<button class="btn" data-a="mi:throw:${k}"><span>${e}</span>${t('mi_rps_' + k)}</button>`).join('')}</div>`;
  }
  if (done) {
    const d = m.sub?.[c.me];
    return `<div class="dice">${d ? `${die(d[0], 'big roll')}${die(d[1], 'big roll')}` : ''}</div><div class="big-msg">${d ? d[0] + d[1] : ''}</div><div class="hint">${t('everyoneIn', { n: m.done.length, m: m.alive.length })}</div>`;
  }
  return `<div class="dice idle">${die(3, 'big')}${die(4, 'big')}</div><div class="actions ctl"><button class="btn big gold" data-a="mi:roll">${ic('dice')}${t('mi_roll')}</button></div>`;
}

function revealHtml(c, m) {
  const L = m.last;
  if (!L) return '';
  if (m.type === 'rps') {
    const by = { r: [], p: [], s: [] };
    for (const x of L.alive) by[L.sub[x]].push(x);
    return `<div class="rpsres">${Object.entries(by).filter(([, v]) => v.length).map(([k, v]) => `<div class="${m.alive.includes(v[0]) ? 'lose' : ''}"><span>${RPS[k]}</span>${v.map((x) => esc(c.name(x))).join(t('sep'))}</div>`).join('')}</div><div class="hint">${m.alive.length === L.alive.length ? t('mi_again') : t('mi_cont', { n: m.alive.length })}</div>`;
  }
  return `<div class="hint">${t('mi_tieDice', { names: esc(m.alive.map(c.name).join(t('sep'))) })}</div>${rankHtml(c, m, L)}`;
}

function rankHtml(c, m, L) {
  if (!L) return '';
  const val = (x) => {
    const v = L.sub[x];
    if (m.type === 'react') return v < 0 ? t('mi_foulShort') : v >= 5000 ? '—' : `${v} ms`;
    if (m.type === 'taps') return String(v);
    if (m.type === 'dice') return `${die(v[0])}${die(v[1])} ${v[0] + v[1]}`;
    return RPS[v];
  };
  const score = (x) => {
    const v = L.sub[x];
    if (m.type === 'react') return v < 0 ? 1e9 : v;
    if (m.type === 'taps') return -v;
    if (m.type === 'dice') return -(v[0] + v[1]);
    return 0;
  };
  const rows = [...L.alive].sort((a, b) => score(a) - score(b));
  return `<div class="ptlist minirank">${rows.map((x) => `<div class="${x === m.loser ? 'lose' : ''}">${avatar(c.P(x))}<span class="nm">${esc(c.name(x))}</span><span class="pt">${val(x)}</span></div>`).join('')}</div>`;
}

export function renderMini(c, s) {
  const m = c.g.mini;
  const k = keyOf(m);
  if (k !== st.key) {
    clear();
    st.key = k;
    st.sent = false;
    st.green = false;
    st.taps = 0;
  }
  if (m.phase === 'intro') {
    c.timer(m.deadline, 3000);
    const changed = patch(s.top, `<div class="miniintro"><div class="mi">${MINI_ICON[m.type]}</div><div class="mn">${esc(miniName(m.type))}</div><div class="hint">${t('mi_how_' + m.type)}</div><div class="hint">${t('mi_loserDoes')}</div></div>`);
    if (changed) pop(s.top.firstChild);
    patch(s.mid, '');
    return;
  }
  if (m.phase === 'play') {
    c.timer(m.type === 'rps' || m.type === 'dice' ? m.deadline : 0, 12000);
    patch(s.top, playHtml(c, m));
    if (m.type === 'react' && m.alive.includes(c.me)) setupReact(c, m, s.top);
    if (m.type === 'taps' && m.alive.includes(c.me)) setupTaps(c, m, s.top);
    patch(s.mid, '');
    return;
  }
  c.timer(0);
  if (m.phase === 'reveal') {
    if (patch(s.top, `<div class="big-msg">${t('mi_round', { n: m.round - 1 })}</div>${revealHtml(c, m)}`)) pop(s.top.firstChild);
    patch(s.mid, '');
    return;
  }
  const html = `<div class="result-hero lose-hero">${avatar(c.P(m.loser), 'ts-av')}<div class="rh">${t('mi_loserIs', { name: esc(c.name(m.loser)) })}</div><div class="rs">${t('mi_punish')}</div></div>${rankHtml(c, m, m.last)}`;
  if (patch(s.top, html)) { pop(s.top.firstChild); if (m.loser === c.me) c.buzz([120, 60, 200]); }
  patch(s.mid, '');
}

export function miniAct(c, a) {
  const [, kind, v] = a.split(':');
  if (kind === 'throw') { c.sfx('tap'); sendOnce(c, { a: 'throw', v }); return true; }
  if (kind === 'roll') { c.sfx('spin'); sendOnce(c, { a: 'roll' }); return true; }
  return false;
}

export function miniSeat(m, id) {
  if (!m.ids.includes(id)) return '';
  if (m.phase === 'result' || m.phase === 'done') return id === m.loser ? 'out-now' : '';
  if (!m.alive.includes(id)) return 'dead';
  return m.done.includes(id) ? 'voted' : '';
}

addStrings({
  zh: {
    mi_react: '反应',
    mi_taps: '手速',
    mi_rps: '石头剪刀布',
    mi_dice: '骰子',
    mi_how_react: '变绿才点。最慢的、偷跑的，输。',
    mi_how_taps: '倒数后狂点 5 秒，点最少的输。',
    mi_how_rps: '大家一起出拳，每轮输的人继续，直到剩下最后一个。',
    mi_how_dice: '摇两颗骰子，点数最小的人输，平手再摇。',
    mi_loserDoes: '输的人要还债：真心话或大冒险',
    mi_round: '第 {n} 轮',
    mi_wait: '等绿灯…',
    mi_tapNow: '点！',
    mi_foul: '偷跑',
    mi_foulShort: '偷跑',
    mi_ready: '准备…',
    mi_tapTap: '快',
    mi_safe: '这次不是你',
    mi_throw: '出拳！',
    mi_thrown: '已出拳，等其他人…',
    mi_rps_r: '石头',
    mi_rps_p: '布',
    mi_rps_s: '剪刀',
    mi_roll: '摇！',
    mi_again: '平手，再来',
    mi_cont: '输的 {n} 人继续',
    mi_tieDice: '最小点数平手：{names} 再摇一次',
    mi_tLoser: '{name} 输了',
    mi_loserIs: '{name} 输了',
    mi_punish: '真心话还是大冒险？',
    td_picker: '谁来接受挑战',
    td_pickMini: '小游戏决定',
    td_pickWheel: '转盘随机',
    td_minis: '小游戏',
    td_source: '题目',
    td_srcPlayers: '大家现场出题',
    td_srcDeck: 'App 出题',
    td_sourceSub: '现场出题：大家用语音或当面商量，不限时',
  },
  en: {
    mi_react: 'Reflex',
    mi_taps: 'Fast Hands',
    mi_rps: 'Rock Paper Scissors',
    mi_dice: 'Dice',
    mi_how_react: 'Tap when it turns green. Slowest loses. So does anyone early.',
    mi_how_taps: 'Five seconds. Fewest taps loses.',
    mi_how_rps: 'Everyone throws at once. Each round’s losers play on until one is left.',
    mi_how_dice: 'Roll two dice. Lowest total loses; ties roll again.',
    mi_loserDoes: 'The loser pays: truth or dare',
    mi_round: 'Round {n}',
    mi_wait: 'Wait for green…',
    mi_tapNow: 'NOW',
    mi_foul: 'Too early',
    mi_foulShort: 'Jumped',
    mi_ready: 'Get ready…',
    mi_tapTap: 'FASTER',
    mi_safe: 'Not you, this time',
    mi_throw: 'Throw!',
    mi_thrown: 'Thrown. Waiting for others…',
    mi_rps_r: 'Rock',
    mi_rps_p: 'Paper',
    mi_rps_s: 'Scissors',
    mi_roll: 'Roll!',
    mi_again: 'Even. Again',
    mi_cont: '{n} losers play on',
    mi_tieDice: 'Tie for lowest: {names} roll again',
    mi_tLoser: '{name} lost',
    mi_loserIs: '{name} lost',
    mi_punish: 'Truth or dare?',
    td_picker: 'Who takes the challenge',
    td_pickMini: 'Mini-game decides',
    td_pickWheel: 'Random wheel',
    td_minis: 'Mini-games',
    td_source: 'Questions',
    td_srcPlayers: 'Players decide',
    td_srcDeck: 'App cards',
    td_sourceSub: 'Players decide: talk it over on voice or face to face, no timer',
  },
});
