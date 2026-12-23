import { setMood, setHeat } from '../../shared/audio.js';
import { burst, sparks, smoke, wave, stream, zap, flash, shake, move, word, slam, glow, fly, boom, toys, win as bigWin, pt } from '../../shared/juice.js';
import { ic, GART } from './art.js';
import { t } from './i18n.js';
import { $, esc } from './ui.js';
import { sfx } from './fx.js';

export { slam, word, move, burst, wave, setMood, setHeat };

const GOLD = '#ffcf3f';
const RED = '#f43f5e';
const GREEN = '#1fbf80';
const VIOLET = '#8a63ff';

const stage = () => $('#stage');
const q = (s) => stage()?.querySelector(s);
const seatOf = (id) => (id ? q(`.seat[data-pid="${CSS.escape(id)}"], .pl[data-pid="${CSS.escape(id)}"], .br[data-pid="${CSS.escape(id)}"]`) : null);
const face = (id) => { const s = seatOf(id); return s?.querySelector('.av') || s; };
const hub = () => q('.bomb-core') || q('.ring-center') || q('.drawwrap') || q('.wheel-wrap') || q('.prompt') || q('.tdcard') || stage();
const added = (a, b) => { const s = new Set(a || []); return (b || []).filter((x) => !s.has(x)); };
let token = 0;
const later = (fn, ms) => { const k = token; setTimeout(() => { if (k === token && !document.hidden) fn(); }, ms); };
const chipHtml = (s, color) => `<span class="fly-chip" style="--fc:${color}">${s}</span>`;
const token$ = (s, color) => `<span class="fly-token" style="--fc:${color}">${s}</span>`;

function tickSeat(id, color = GREEN) {
  const s = seatOf(id);
  if (!s) return;
  move(s, 'pop', { ms: 300 });
  wave(s.querySelector('.av') || s, { color, size: 60, width: 8, life: 18 });
}

function spotlight(id, mine) {
  const s = seatOf(id);
  if (!mine) sfx('turnOther');
  if (!s) return;
  move(s, 'pop', { ms: 420 });
  wave(s.querySelector('.av') || s, { color: GOLD, size: 110, width: 12 });
}

function dealTo(ids) {
  const from = hub();
  const gap = Math.min(55, 700 / Math.max(1, ids.length));
  sfx('deal', ids.length);
  ids.forEach((id, i) => {
    const to = face(id);
    if (to) fly('<span class="fly-card"></span>', from, to, { dur: 360, delay: i * gap, spin: 360, arc: 40, from: 1.3, scale: 0.6, onLand: (p) => { move(seatOf(id), 'thud', { ms: 260 }); burst(p, { n: 4, speed: 3, size: 5, life: 20, colors: ['#ffffff', GOLD] }); } });
  });
}

function ballot(id) {
  const to = q('.ring-center') || hub();
  tickSeat(id);
  fly(`<span class="fly-ballot">${ic('check')}</span>`, face(id), to, { dur: 380, arc: 60, spin: 200, scale: 0.7, onLand: (p) => { sfx('ballot'); wave(p, { color: '#ffffff', size: 70, width: 9, life: 16 }); } });
}

function countVotes(last) {
  const list = Object.entries(last?.votes || {}).filter(([, tg]) => tg && tg !== 'x');
  const gap = Math.min(60, 800 / Math.max(1, list.length));
  list.forEach(([v, tg], i) => {
    const to = face(tg);
    const from = face(v);
    if (to && from) fly(token$(ic('check'), RED), from, to, { dur: 420, delay: i * gap, arc: 70, scale: 0.75, onLand: () => { sfx('count'); move(seatOf(tg), 'hit', { ms: 220 }); } });
  });
  return Math.min(1300, 420 + list.length * gap);
}

function versus(ids) {
  sfx('tie');
  shake(0.45);
  const els = ids.map(face).filter(Boolean);
  for (let i = 0; i < els.length - 1; i++) zap(els[i], els[i + 1], { color: GOLD, width: 9 });
  els.forEach((e) => { wave(e, { color: RED, size: 120 }); move(e.matches('.br') ? e.querySelector('.av') : e, 'wobble'); });
  word(q('.ring-center') || hub(), 'PK', { color: RED, size: 84, ms: 1000 });
}

function knockout(id, color = RED) {
  const s = seatOf(id);
  const p = pt(s || hub());
  shake(0.8);
  flash('#ffffff', 0.3, 200);
  smoke(p, { n: 14, color: '#5a4b8c', size: 48, speed: 5 });
  burst(p, { n: 28, colors: [color, '#ffffff', GOLD], kinds: ['cube', 'shard', 'ball'], speed: 12 });
  wave(p, { color, size: 190, width: 24 });
  if (s) move(s, 'hit', { ms: 520 });
}

export function outReveal(c, roleName) {
  const g = c.g;
  const out = g.last?.out || [];
  if (!out.length) { sfx('near'); move(q('.ring-center'), 'wobble'); return; }
  out.forEach((id, i) => later(() => {
    const o = g.out.find((x) => x.id === id);
    const role = o?.role;
    const good = role && role !== 'civ';
    sfx(!role ? 'out' : good ? 'caught' : 'wrong');
    knockout(id, good ? GREEN : RED);
    if (i === 0) slam(role ? roleName(role) : t('fx_out'), { sub: out.map((x) => c.name(x)).join('、') + (role ? ` ${t('uc_outShort')}` : ''), art: role === 'civ' ? ic('people') : role ? GART.undercover : ic('door'), color: good ? '#0f9d6b' : RED, ms: 1200 });
    if (good) later(() => toys(seatOf(id), { n: 46 }), 220);
  }, i * 260));
}

function undercover(p, g, c) {
  const fresh = !p || p.phase !== g.phase;
  if (g.phase === 'deal' && fresh) later(() => dealTo(g.ids), 350);
  if (p?.phase === 'deal') added(p.ready, g.ready).forEach((id) => { sfx('ready'); tickSeat(id); });
  const at = g.turn ? `${g.phase}${g.round}:${g.turn.i}` : '';
  const was = p?.turn ? `${p.phase}${p.round}:${p.turn.i}` : '';
  if (at && at !== was) { const id = g.turn.order[g.turn.i]; spotlight(id, id === c.me); }
  const row = g.clues?.[g.clues.length - 1];
  const old = p?.clues?.length === g.clues?.length ? p.clues[p.clues.length - 1] : {};
  for (const id of Object.keys(row || {})) if (p && id !== 'pk' && !old?.[id]) { sfx('bubble'); fly(chipHtml(esc(row[id]), '#6a4dff'), face(id), q('.ring-center') || hub(), { dur: 420, arc: 50, onLand: (z) => wave(z, { color: VIOLET, size: 90, width: 10 }) }); }
  if (p) added(p.readyVote, g.readyVote).forEach((id) => { sfx('ready'); tickSeat(id); });
  if (p && !fresh && (g.phase === 'discuss' || g.phase === 'pkfree') && g.deadline > p.deadline + 1000) { sfx('ready'); word(q('.big-timer'), `+1 ${t('uc_min')}`, { color: GREEN, size: 34 }); }
  if (fresh && g.phase === 'reveal') countVotes(g.last);
  if (fresh && g.phase === 'pkintro') { const ms = countVotes(g.last); later(() => versus(g.pk?.ids || []), ms); }
  if (fresh && g.phase === 'guess') { sfx('reveal'); slam(t('uc_tGuess'), { sub: g.guessers.map(c.name).join('、'), art: GART.undercover, color: '#6a4dff', ms: 1150 }); g.guessers.forEach((id) => wave(face(id), { color: RED, size: 140 })); }
}

function bomb(p, g, c) {
  const span = g.hi - g.lo - 1;
  const hot = 1 - Math.min(1, Math.log(span + 1) / Math.log(g.set.max + 1));
  setHeat(g.phase === 'boom' ? 0 : hot);
  const core = q('.bomb-core');
  const log = p && p.round === g.round ? g.log.slice(p.log.length) : p ? g.log : [];
  const last = log[log.length - 1];
  const from = last && face(last.id);
  const hitBoom = g.phase === 'boom' && p?.phase !== 'boom';
  const blast = () => {
    const at = q('.bomb-core') || core;
    sfx('boom');
    boom(at, { color: '#ff7a1f', power: 1.25 });
    word(at, String(g.bomb), { color: RED, size: 96, ms: 1200, rise: 90 });
    const s = seatOf(g.boom.id);
    if (s) later(() => { smoke(s, { n: 12, color: '#3a2d5c', size: 44 }); move(s, 'hit', { ms: 600 }); burst(s, { n: 18, colors: [RED, '#ffffff'], kinds: ['shard'], speed: 10 }); word(s, g.set.lives > 1 ? '−1' : t('fx_out'), { color: RED, size: 40, delay: 120 }); }, 140);
  };
  if (last && (last.k === 'n' || last.k === 'auto') && core) {
    const n = last.n ?? '…';
    const hide = hitBoom ? core.animate?.([{ filter: 'brightness(.35) saturate(.4)' }, { filter: 'none' }], { duration: 340 }) : null;
    void hide;
    sfx('toss');
    fly(token$(n, hitBoom ? RED : '#e8590c'), from, core, { dur: 340, arc: 90, spin: 360, from: 0.5, onLand: (z) => {
      if (hitBoom) { blast(); return; }
      sfx('clank', hot);
      move(core, 'thud', { ms: 300 });
      wave(z, { color: hot > 0.6 ? RED : GOLD, size: 150, width: 16 });
      sparks(q('.fuse') || z, { n: 8 + Math.round(hot * 22), color: '#ffd84a', speed: 8 + hot * 8 });
      if (hot > 0.6) { shake(0.25 + hot * 0.3); word(core, t('fx_close'), { color: RED, size: 30, ms: 800 }); }
    } });
  } else if (hitBoom) blast();
  else if (last && from) {
    const K = { skip: ['skip', 'bo_skip'], rev: ['rotate', 'bo_rev'], pick: ['hand', 'bo_pick'] }[last.k];
    if (K) {
      sfx('card');
      const to = last.k === 'pick' ? face(last.to) : core;
      fly(`<span class="fly-power">${ic(K[0])}</span>`, from, to, { dur: 420, flip: 360, arc: 80, trail: GOLD, onLand: (z) => { wave(z, { color: VIOLET, size: 140 }); burst(z, { n: 16, colors: [VIOLET, '#ffffff', GOLD] }); word(z, t(K[1]), { color: VIOLET, size: 38 }); if (last.k === 'rev') move(q('.ring-table'), 'spin', { ms: 520 }); } });
    }
  }
  if (g.phase === 'turn' && (!p || p.cur !== g.cur || p.log.length !== g.log.length || p.phase !== 'turn')) later(() => spotlight(g.cur, g.cur === c.me), last ? 300 : 60);
  if (p && p.round !== g.round) { sfx('ready'); move(core, 'drop'); }
}

let nearAt = 0;
function draw(p, g, c) {
  const fresh = !p || p.phase !== g.phase || p.turn !== g.turn;
  const board = q('.drawwrap');
  if (g.phase === 'choose' && fresh) { const to = face(g.drawer); sfx('turnOther'); if (to) fly(`<span class="fly-art">${GART.draw}</span>`, board, to, { dur: 520, spin: 360, arc: 80, scale: 0.5, onLand: () => tickSeat(g.drawer, GREEN) }); }
  if (g.phase === 'draw' && fresh) { sfx('draw'); move(board, 'pop'); wave(board, { color: GREEN, size: 260, width: 20 }); word(board, t('fx_go'), { color: GREEN, size: 64, ms: 800 }); }
  if (p && !fresh) {
    const had = new Set(p.got.map((x) => x.id));
    g.got.filter((x) => !had.has(x.id)).forEach((x) => {
      const s = seatOf(x.id);
      const me = x.id === c.me;
      sfx('guessed');
      stream(board, face(x.id) || board, { n: me ? 12 : 6, kind: 'star', color: GOLD });
      later(() => { burst(s, { n: me ? 34 : 18, colors: [GREEN, GOLD, '#ffffff'], kinds: ['star', 'ball'], speed: me ? 12 : 8 }); if (s) { move(s, 'pop'); glow(s, { color: GREEN }); word(s, `+${x.pts}`, { color: GREEN, size: 32 }); } }, 420);
      if (me) { flash('#9ff5cf', 0.35, 260); word(board, t('fx_correct'), { color: GREEN, size: 66, ms: 1100 }); toys(board, { n: 40 }); }
    });
    if (g.likes.up > p.likes.up) stream(q('.likes') || board, board, { n: 5, kind: 'ball', color: '#ff5f8f' });
    if (g.likes.down > p.likes.down) move(board, 'wobble', { ms: 300 });
  }
  const near = c.priv.close || 0;
  if (near && near !== nearAt && c.now() - near < 3000) { sfx('near'); move(q('.guessbar'), 'wobble'); word(q('.guessbar') || board, t('dr_close'), { color: '#e8590c', size: 32 }); }
  nearAt = near;
  if (g.phase === 'reveal' && fresh) {
    const w = q('.cv-word');
    sfx(g.got.length ? 'reveal' : 'bad');
    later(() => {
      move(w, 'pop', { ms: 520 });
      wave(w, { color: GREEN, size: 240, width: 22 });
      if (g.got.length) { burst(w, { n: 40, kinds: ['star', 'ball', 'cube'], speed: 13 }); g.got.slice(0, 8).forEach((x) => stream(w, face(x.id), { n: 4, kind: 'star', color: GOLD })); } else smoke(w, { n: 10 });
    }, 480);
  }
}

export function wheelLand(c, id) {
  const wheel = q('.wheel-wrap');
  sfx('land');
  shake(0.5);
  move(wheel, 'thud');
  burst(q('.wheel-ptr') || wheel, { n: 36, speed: 13, kinds: ['star', 'ball', 'cube'] });
  wave(wheel, { color: GOLD, size: 330, width: 28 });
  slam(c.name(id), { sub: t('fx_picked'), art: `<span class="slam-av" style="--c:${esc(c.P(id)?.color || '#8a63ff')}">${esc(c.P(id)?.emoji || '')}</span>`, color: '#d6249f', ms: 1100 });
  stream(wheel, face(id), { n: 8, kind: 'star', color: GOLD });
}

function mini(p, m, c) {
  const pm = p?.mini;
  if (m.phase === 'intro' && (!pm || pm.phase !== 'intro')) { sfx('card'); burst(q('.miniintro .mi'), { n: 24, kinds: ['star', 'cube'], speed: 10 }); wave(q('.miniintro .mi'), { color: '#d6249f', size: 190 }); }
  if (pm && m.phase === 'play' && pm.phase === 'play') added(pm.done, m.done).forEach((id) => { sfx('ready'); tickSeat(id); });
  if (m.type === 'dice' && m.phase === 'play' && pm && !pm.done.includes(c.me) && m.done.includes(c.me)) { const d = q('.dice'); d?.querySelectorAll('.die').forEach((e, i) => move(e, 'spin', { ms: 560, delay: i * 70 })); sfx('dice'); later(() => { burst(d, { n: 20, speed: 9 }); shake(0.3); }, 380); }
  if (m.phase === 'reveal' && pm?.phase !== 'reveal') { sfx('slam'); stage()?.querySelectorAll('.rpsres > div, .minirank > div').forEach((e, i) => { move(e, 'drop', { ms: 420, delay: i * 70 }); }); shake(0.35); }
  if ((m.phase === 'result' || m.phase === 'done') && pm && pm.phase !== m.phase && pm.phase !== 'result') {
    const h = q('.lose-hero');
    sfx('bad');
    shake(0.7);
    smoke(h, { n: 16, color: '#7a5cb0', size: 56 });
    burst(h, { n: 24, colors: [RED, '#ffffff', '#d6249f'], kinds: ['shard', 'cube'], speed: 12 });
    move(h, 'hit', { ms: 560 });
    word(face(m.loser) || h, t('fx_lose'), { color: RED, size: 48 });
  }
}

function truth(p, g, c) {
  const fresh = !p || p.phase !== g.phase || p.round !== g.round;
  if (g.mini && g.phase === 'mini') mini(p, g.mini, c);
  if (g.phase === 'spin' && fresh) { move(q('.wheel-wrap'), 'pop'); spotlight(g.spinner, g.spinner === c.me); }
  if (g.phase === 'spinning' && fresh) { sfx('spin'); wave(q('.wheel-wrap'), { color: '#d6249f', size: 300 }); }
  if (g.phase === 'choose' && fresh) { spotlight(g.target, g.target === c.me); stage()?.querySelectorAll('.choose2 .btn').forEach((b, i) => move(b, 'drop', { delay: i * 90, ms: 460 })); }
  const card = q('.tdcard');
  const newCard = g.card && g.card.id !== p?.card?.id;
  if (card && (newCard || (fresh && g.phase === 'perform'))) {
    const tr = g.card.kind === 'truth';
    sfx('flip');
    move(card, 'flip', { ms: 620 });
    later(() => { burst(card, { n: 30, colors: [tr ? '#3f8cff' : '#ff4f7b', '#ffffff', GOLD], kinds: ['star', 'cube'], speed: 12 }); wave(card, { color: tr ? '#3f8cff' : '#ff4f7b', size: 300, width: 22 }); }, 300);
  } else if (fresh && g.phase === 'ask') { sfx('flip'); word(q('.spot-card'), t(g.kind === 'truth' ? 'td_truthK' : 'td_dareK'), { color: g.kind === 'truth' ? '#2f74e0' : RED, size: 54 }); burst(q('.spot-card'), { n: 22 }); }
  if (p && !fresh && g.phase === 'judge') added(p.judged, g.judged).forEach((id) => { sfx('ballot'); tickSeat(id, GOLD); });
  if (g.phase === 'verdict' && fresh) {
    const ok = !!g.verdict?.pass;
    const at = q('.big-msg') || card;
    sfx(ok ? 'good' : 'bad');
    word(card || at, t(ok ? 'fx_pass' : 'fx_fail'), { color: ok ? GREEN : RED, size: 72, ms: 1200, tilt: -9 });
    if (ok) { toys(card || at, { n: 56 }); stream(card || at, face(g.target), { n: 8, kind: 'star', color: GOLD }); } else { shake(0.7); smoke(card || at, { n: 18, color: '#7a5cb0', size: 60 }); move(seatOf(g.target), 'hit'); }
  }
}

function meld(p, g) {
  const fresh = !p || p.phase !== g.phase || p.round !== g.round;
  if (g.phase === 'answer' && fresh) { sfx('card'); move(q('.prompt'), 'flip', { ms: 560 }); burst(q('.prompt'), { n: 20, colors: ['#19b6e8', '#ff5f8f', '#ffffff'] }); }
  if (p && !fresh && g.phase === 'answer') added(p.answered, g.answered).forEach((id) => { tickSeat(id, '#19b6e8'); fly('<span class="fly-card blue"></span>', face(id), q('.prompt'), { dur: 380, spin: 180, arc: 50, scale: 0.5, onLand: () => { sfx('bubble'); move(q('.prompt'), 'thud', { ms: 240 }); } }); });
  if (g.phase === 'groups' && fresh) {
    const grps = [...(stage()?.querySelectorAll('.grp') || [])];
    const step = Math.min(350, 2400 / Math.max(1, grps.length));
    grps.forEach((e, i) => later(() => { sfx('bubble'); if (e.isConnected) wave(e, { color: '#19b6e8', size: 120, width: 12 }); }, 120 + i * step));
  }
  if (p && p.phase === 'groups' && g.phase === 'groups' && p.groups.length > g.groups.length) { sfx('star'); burst(q('.grp:last-child'), { n: 16 }); }
  if (g.phase === 'score' && fresh) {
    const herd = q('.grp.herd');
    if (herd) {
      const mem = [...herd.querySelectorAll('[data-mem]')].slice(0, 10);
      sfx('match');
      for (let i = 0; i < mem.length - 1; i++) later(() => { zap(mem[i], mem[i + 1], { color: '#7be3ff', width: 8 }); burst(mem[i + 1], { n: 6, speed: 5, size: 6 }); }, i * 70);
      later(() => {
        glow(herd, { color: '#19b6e8' });
        burst(herd, { n: 44, colors: ['#19b6e8', '#ff5f8f', '#ffffff', GOLD], kinds: ['star', 'ball'], speed: 14 });
        wave(herd, { color: '#19b6e8', size: 300, width: 26 });
        shake(0.45);
        word(herd, t('fx_match'), { color: '#0b86c4', size: 60, ms: 1200 });
        g.groups.find((x) => x.key === g.herd)?.ids.slice(0, 8).forEach((id) => stream(herd, face(id), { n: 3, kind: 'star', color: GOLD }));
      }, 160 + mem.length * 70);
    } else { sfx('near'); stage()?.querySelectorAll('.grp').forEach((e) => move(e, 'wobble')); }
    if (g.cowMoved && g.cow) later(() => fly('<span class="fly-emo">🐄</span>', p?.cow ? face(p.cow) || q('.prompt') : q('.grp.cow') || q('.prompt'), face(g.cow), { dur: 620, arc: 130, spin: 360, onLand: (z) => { sfx('near'); burst(z, { n: 18, colors: ['#ff8fc7', '#ffffff'] }); move(seatOf(g.cow), 'wobble'); } }), 900);
  }
}

const isNight = (g) => g.phase.startsWith('n-');
function wolf(p, g, c) {
  const fresh = !p || p.phase !== g.phase || p.day !== g.day;
  const at = pt(q('.ring-center') || hub());
  if (g.phase === 'deal' && fresh) later(() => { sfx('deal', g.seats.length); burst(q('.rolecard'), { n: 22, colors: [VIOLET, '#ffffff'], kinds: ['star'] }); move(q('.rolecard'), 'flip', { ms: 620 }); }, 300);
  if (isNight(g) && fresh) {
    if (!p || !isNight(p)) { sfx('night'); smoke(null, { n: 18, color: '#3a2488', size: 90, speed: 5 }); burst(null, { n: 34, colors: ['#ffffff', '#cbbcff', '#ffe9a0'], kinds: ['star'], speed: 11, gravity: 0.03, life: 90 }); } else { sfx('nightStep'); wave(q('.moon') || null, { color: '#b9a6ff', size: 170, width: 12 }); }
  }
  if (g.phase === 'dawn' && fresh) {
    sfx('day');
    wave(null, { color: GOLD, size: Math.min(innerWidth, 520), width: 40, life: 44 });
    const dead = g.lastDeaths || [];
    if (!dead.length) later(() => { sfx('star'); burst(q('.moon') || at, { n: 40, colors: ['#ffffff', '#bff5dc', GOLD], kinds: ['star', 'ball'], gravity: 0.05, life: 90 }); }, 1350);
    dead.forEach((id, i) => later(() => {
      sfx('death');
      knockout(id, VIOLET);
      word(seatOf(id) || q('.moon'), t('fx_dead'), { color: RED, size: 46 });
    }, 1350 + i * 320));
  }
  if (g.enlist && p?.enlist) added(p.enlist.cands, g.enlist.cands).forEach((id) => { sfx('ready'); tickSeat(id, GOLD); word(face(id), t('fx_run'), { color: '#e08a00', size: 28 }); });
  const turnKey = g.turn ? `${g.phase}${g.day}:${g.turn.i}` : '';
  if (turnKey && turnKey !== (p?.turn ? `${p.phase}${p.day}:${p.turn.i}` : '')) { const id = g.turn.order[g.turn.i]; spotlight(id, id === c.me); }
  if (g.phase === 'verdict' && fresh && g.lastVote) {
    const L = g.lastVote;
    const ms = countVotes(L);
    later(() => {
      const id = L.idiot || L.out[0];
      if (L.sheriff && id) { sfx('star'); fly(`<span class="fly-power">${ic('star', 'fill')}</span>`, at, face(id), { flip: 720, dur: 620, trail: GOLD, onLand: (z) => { sfx('good'); burst(z, { n: 30, kinds: ['star'], colors: [GOLD, '#ffffff'] }); tickSeat(id, GOLD); } }); } else if (L.idiot) { sfx('near'); toys(face(id), { n: 34 }); word(face(id), t('fx_idiot'), { color: '#e08a00', size: 40 }); } else if (id) { sfx('out'); knockout(id); word(seatOf(id) || at, t('fx_out'), { color: RED, size: 52 }); } else { sfx('near'); move(q('.ring-center'), 'wobble'); }
    }, ms);
  }
  if ((g.phase === 'pk' || g.phase === 's-pk') && p && p.phase !== g.phase) versus(g.turn?.order || []);
  const log = p ? g.log.slice(p.log.length) : [];
  for (const e of log) {
    if (e.k === 'shot') { sfx('shot'); zap(face(e.by) || at, face(e.id) || at, { color: GOLD, width: 10 }); fly(`<span class="fly-emo">🏹</span>`, face(e.by) || at, face(e.id) || at, { dur: 260, arc: 10, spin: 45, onLand: () => knockout(e.id, '#ff9340') }); }
    if (e.k === 'badge') { sfx('star'); if (e.id) fly(`<span class="fly-power">${ic('star', 'fill')}</span>`, face(p.badgeFrom) || at, face(e.id) || at, { flip: 720, dur: 620, trail: GOLD, onLand: (z) => burst(z, { n: 26, kinds: ['star'], colors: [GOLD, '#ffffff'] }) }); else burst(at, { n: 24, kinds: ['shard'], colors: [GOLD, '#b98b00'] }); }
  }
  if (g.phase === 'boom' && fresh) { sfx('boom'); boom(face(g.exploded) || at, { color: RED, power: 1.2 }); }
}

const PLAY = { undercover, bomb, draw, truth, meld, wolf };
const tense = (pub) => {
  const g = pub.g;
  if (pub.game === 'bomb') return g.phase === 'boom' || g.hi - g.lo - 1 <= 12;
  if (pub.game === 'undercover') return ['vote', 'reveal', 'pk', 'pkintro', 'guess', 'point'].includes(g.phase);
  if (pub.game === 'wolf') return isNight(g) || ['vote', 'verdict', 'shoot', 'boom', 'point'].includes(g.phase);
  if (pub.game === 'truth') return g.phase === 'spinning' || g.phase === 'judge';
  return false;
};

let prev = null;
let prevKey = '';
export function after(c) {
  const key = `${c.pub.game}:${c.pub.played}:${c.pub.penaltyRun}`;
  if (key !== prevKey) { prevKey = key; prev = null; token++; }
  setMood(tense(c.pub) ? 'tension' : 'play');
  if (c.pub.game !== 'bomb') setHeat(tense(c.pub) ? 0.5 : 0.15);
  const g = structuredClone(c.g);
  const p = prev;
  prev = g;
  try { PLAY[c.pub.game]?.(p, g, c); } catch (e) { console.error(e); }
}

export function reset() { prev = null; prevKey = ''; token++; setHeat(0); }

export function finale(c, r) {
  reset();
  setMood('victory');
  sfx('win');
  const head = q('.result-hero .rh')?.textContent.trim() || '';
  if (r.penalty) { toys(null, { n: 60 }); return; }
  const wolfWin = r.game === 'wolf' && r.win === 'wolf';
  if (head) slam(head, { art: GART[r.game], color: wolfWin ? RED : '#e8387a', ms: 1200, sub: t('resultTitle') });
  if (r.game === 'wolf') later(() => sfx(wolfWin ? 'howl' : 'cock'), 900);
  later(() => { const p1 = q('.podium .p1 .pd-avs') || q('.result-hero'); bigWin(p1, GOLD); sfx('star'); }, 1650);
}

export function cheer(el) { burst(el, { n: 14, speed: 7 }); }

export function passFx(kind, el, v) {
  const at = el?.querySelector('.bomb-ico, .tdcard, .wordcard, .big-msg, .result-hero') || el;
  if (kind === 'boom') { sfx('boom'); boom(at, { color: '#ff7a1f', power: 1.25 }); shake(1, el); word(at, String(v ?? ''), { color: RED, size: 90 }); }
  if (kind === 'num') { sfx('clank', v); wave(el?.querySelector('.bomb-range'), { color: GOLD, size: 170 }); move(el?.querySelector('.bomb-range'), 'thud'); }
  if (kind === 'flip') { sfx('flip'); move(at, 'flip', { ms: 560 }); later(() => burst(at, { n: 22 }), 260); }
  if (kind === 'out') { sfx('out'); shake(0.7, el); burst(at, { n: 30, colors: [RED, '#ffffff', GOLD], kinds: ['cube', 'shard'], speed: 12 }); smoke(at, { n: 10 }); }
  if (kind === 'yes') { sfx('good'); toys(at, { n: 50 }); }
  if (kind === 'no') { sfx('bad'); shake(0.6, el); smoke(at, { n: 14 }); }
  if (kind === 'done') { sfx('win'); bigWin(at, GOLD); }
  if (kind === 'card') { sfx('card'); burst(at, { n: 12 }); }
}
