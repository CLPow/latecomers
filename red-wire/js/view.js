import { esc } from '../../shared/kit.js';
import { t } from '../../shared/i18n.js';
import { ic } from '../../shared/icons.js';
import { avSvg } from '../../shared/avatars.js';

const EMB = ['🗝', '⚓', '🌹', '💎', '🔔', '🕯'];
const ANI = ['🐺', '🐍', '🦉', '🦇', '🐉', '🦁', '🐎', '🕷'];
const ITEM = ['gear', 'star', 'moon'];
const TAG = [0, 1, 2, 4];
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const L = (n) => 'ABCD'[n % 4] + (Math.floor(n / 4) + 1);
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

export const emb = (i) => `<i class="em">${avSvg(EMB[i])}</i>`;
const ani = (i) => `<i class="em">${avSvg(ANI[i])}</i>`;
const dot = (c) => `<i class="lp c${c}"></i>`;
const lamp = (c) => `<span class="lampy"><i class="bulb c${c}"></i><b>${esc(cap(t('lamp', { c: t('c' + c) })))}</b></span>`;
const marks = (p) => `<span class="mk">${p.map((x) => `<i class="${x ? 'l' : 's'}"></i>`).join('')}</span>`;
const saidMarks = (p) => p.map((x) => t(x ? 'long' : 'short')).join(' ');
const walk = (x, y) => (x ? t(x > 0 ? 'd_r' : 'd_l', { n: Math.abs(x) }) : t(y > 0 ? 'd_d' : 'd_u', { n: Math.abs(y) }));
const sign = (n) => (n > 0 ? `+${n}` : `−${-n}`);

const GLY = {
  wires: '<path d="M5 3v18M12 3v18M19 3v18"/>', dial: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12l4-5"/>', toggles: '<rect x="3" y="4" width="7" height="16" rx="3"/><rect x="14" y="4" width="7" height="16" rx="3"/><path d="M6.5 8v3M17.500 13v3"/>',
  weights: '<path d="M12 4v16M6 20h12M4 8h16M4 8l-2 6h5zM20 8l-3 6h5z"/>', mouse: '<path d="M4 16c0-6 5-8 9-8 4 0 7 3 7 6 0 2-1 2-3 2zM4 16c-2 0-2 4 1 4"/><circle cx="16" cy="12" r=".8"/>', codes: '<rect x="3" y="4" width="8" height="6"/><rect x="13" y="4" width="8" height="6"/><rect x="3" y="14" width="8" height="6"/><rect x="13" y="14" width="8" height="6"/>',
  tape: '<path d="M3 7h18v10H3zM6 12h5M14 12h1M18 12h.5"/>', gauges: '<path d="M3 17a9 9 0 0 1 18 0zM12 17l4-5"/>', faces: '<circle cx="12" cy="9" r="4.500"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', wind: '<circle cx="12" cy="7" r="4"/><path d="M12 11v10M12 17h4"/>', fin: '<path d="M4 5l11 11M4 19L15 8"/><circle cx="18" cy="18" r="2.500"/><circle cx="18" cy="6" r="2.500"/>',
};
export const gly = (k) => `<svg class="gl" viewBox="0 0 24 24" aria-hidden="true">${GLY[k]}</svg>`;

function face([hat, gl, mo, bow], i) {
  const skin = ['#e8b990', '#b97a4e', '#8a5534', '#f0cba6', '#d49a6a', '#6f4329'][i % 6];
  return `<svg viewBox="0 0 80 88" aria-hidden="true"><path d="M8 88c2-17 15-21 32-21s30 4 32 21z" fill="#26303c"/><path d="M31 58h18v12l-9 7-9-7z" fill="${skin}"/><path d="M40 77l-8-9-5 4 7 16h12l7-16-5-4z" fill="#f4ead6"/><ellipse cx="40" cy="42" rx="19" ry="23" fill="${skin}"/>${hat ? '<path d="M14 27h52v5H14z" fill="#16120f"/><path d="M24 5h32l2 23H22z" fill="#241d19"/><path d="M22 21h36v5H22z" fill="#b3262b"/>' : '<path d="M20 38c-3-18 8-24 20-24s23 6 20 24c-3-9-6-13-11-14-9 4-21 3-24 3-3 2-4 6-5 11z" fill="#2b1d14"/>'}<g fill="#1c1512"><circle cx="32" cy="42" r="2.400"/><circle cx="48" cy="42" r="2.400"/></g>${gl ? '<g fill="rgba(255,255,255,.28)" stroke="#120d0a" stroke-width="2.600"><circle cx="31.500" cy="42" r="7.500"/><circle cx="48.500" cy="42" r="7.500"/><path d="M39 42h2" /></g>' : ''}<path d="M40 44l-3 7h5" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.600"/>${mo ? '<path d="M40 53c-4-3-12-2-15 4 6 1 12 1 15-2 3 3 9 3 15 2-3-6-11-7-15-4z" fill="#2b1d14"/>' : ''}<path d="M34 ${mo ? 60 : 57}h12" stroke="#7a3a2c" stroke-width="2" stroke-linecap="round"/>${bow ? '<path d="M40 74l-12-6v13zM40 74l12-6v13z" fill="#d0282c" stroke="#5e0f12" stroke-width="1.500"/><circle cx="40" cy="74" r="3" fill="#8d1519"/>' : ''}</svg>`;
}
const bit = (cls, i, on, html, label = '') => `<button class="${cls} ${on ? 'on' : ''}" data-action="rwin" data-i="${i}" ${label ? `aria-label="${esc(label)}"` : ''} aria-pressed="${!!on}">${html}</button>`;
const step = (n) => `<div class="stp"><button data-action="rwin" data-i="-" aria-label="−1">−</button><b class="${n ? '' : 'no'}">${n || 0}</b><button data-action="rwin" data-i="+" aria-label="+1">+</button></div>`;
const valves = (v, inp, cls) => `<div class="${cls}">${v.b.map((c) => bit(`vb c${c}`, c, inp.v === c, `<i class="lp c${c}"></i><b>${esc(cap(t('c' + c)))}</b>`)).join('')}</div>`;

const BODY = {
  wires: (v, inp) => `<div class="ws">${v.w.map((c, i) => bit(`wr c${c}`, i, inp.v === i, `<i class="ln"></i><b>${esc(cap(t('c' + c)))}</b><em>${i + 1}</em>`)).join('')}</div>`,
  dial: (v, inp) => `<div class="two"><div class="plate">${emb(v.e)}<b>${esc(cap(t('e' + v.e)))}</b></div>${lamp(v.l)}</div><div class="dl" style="--n:${inp.n || 0}"><i></i></div>${step(inp.n)}`,
  toggles: (v, inp) => `<div class="tag">${v.c}${v.n}</div><div class="tg">${(inp.s || [0, 0, 0, 0, 0]).map((x, i) => bit('sw', i, x, `<i></i><b>${esc(t(x ? 'up' : 'down'))}</b><em>${i + 1}</em>`)).join('')}</div>`,
  weights: (v, inp) => `${lamp(v.l)}<div class="an">${v.p.map((x, i) => { const at = (inp.o || []).indexOf(i); return bit('ak', i, at >= 0, `${ani(x)}<b>${esc(cap(t('a' + x)))}</b>${at >= 0 ? `<em>${at + 1}</em>` : ''}`); }).join('')}</div>`,
  mouse: (v, inp) => `<div class="side"><div class="plate sm">${emb(v.e)}<b>${esc(cap(t('e' + v.e)))}</b></div>${lamp(v.l)}</div><div class="gr">${seq(16).map((i) => bit(`gc ${i === v.at ? 'at' : ''}`, i, inp.v === i, i === v.at ? '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 27c0-9 7-14 14-14 8 0 13 6 13 12 0 3-2 4-5 4H11c-2 0-3-1-3-2z" fill="#c9ccd3"/><circle cx="17" cy="13" r="5" fill="#e9a5ad" stroke="#c9ccd3" stroke-width="2"/><circle cx="29" cy="22" r="1.700" fill="#111"/><path d="M8 27C2 28 3 35 9 35" fill="none" stroke="#e9a5ad" stroke-width="2.200" stroke-linecap="round"/></svg>' : `<b>${L(i)}</b>`, L(i))).join('')}</div>`,
  codes: (v, inp) => `<div class="cd">${v.c.map((c, i) => bit('cp', i, inp.v === i, `<b>${c}</b>`)).join('')}</div>`,
  tape: (v, inp) => `<div class="tp">${marks(v.p)}<b>${esc(cap(saidMarks(v.p)))}</b></div>${valves(v, inp, 'vs')}`,
  gauges: (v, inp) => `${lamp(v.l)}<div class="gs">${v.g.map((n, i) => `<div class="gg" style="--n:${n}"><i></i><b>${n}</b><small>${esc(t(['left', 'mid', 'right'][i]))}</small></div>`).join('')}</div>${valves(v, inp, 'vs')}`,
  faces: (v, inp) => `<div class="fc">${v.f.map((f, i) => bit('fa', i, inp.v === i, face(f, i), `${i + 1}: ${[t('hat' + f[0]), t('gl' + f[1]), t('mo' + f[2]), t('bow' + f[3])].join(', ')}`)).join('')}</div>`,
  wind: (v, inp) => `<div class="it">${v.i.map((x) => `<i class="i${x}">${ic(ITEM[x])}</i>`).join('')}</div><div class="wk" style="--n:${inp.n || 0}"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 26c-6-14-24-14-24 0s18 12 24 0zM30 26c6-14 24-14 24 0s-18 12-24 0z" fill="none" stroke="#e2c684" stroke-width="6"/><path d="M26 28h8v28h-8z" fill="#b98f45"/></svg></div>${step(inp.n)}`,
};
export const body = (k, v, inp) => BODY[k](v, inp || {});
export const note = (k, v) => t('n_' + k, k === 'mouse' ? { c: L(v.at), e: t('e' + v.e) } : undefined);
export const finBody = (w, inp) => `<div class="ws fin">${w.map((x, i) => bit(`wr c0 ${x.s ? 'str' : ''} ${x.t ? 'thk' : ''}`, i, inp.v === i, `<i class="ln"></i>${x.k ? '<svg class="kn" viewBox="0 0 40 30" aria-hidden="true"><path d="M20 15C8-2-4 18 12 20c14 2 22-18 26-6 3 9-12 12-18 1z" fill="none" stroke="#5c0c10" stroke-width="9"/><path d="M20 15C8-2-4 18 12 20c14 2 22-18 26-6 3 9-12 12-18 1z" fill="none" stroke="#f0434a" stroke-width="5"/></svg>' : ''}<span class="tk">${emb(TAG[x.g])}</span><em>${i + 1}</em>`, [i + 1, t('f_s' + x.s), t('f_k' + x.k), t('f_t' + x.t), t('e' + TAG[x.g])].join(', '))).join('')}</div>`;

export function press(k, inp, i) {
  const n = Number(i);
  if (k === 'dial') { inp.n = i === '+' ? (inp.n || 0) % 12 + 1 : ((inp.n || 1) + 10) % 12 + 1; return 'wind'; }
  if (k === 'wind') { inp.n = Math.max(0, Math.min(24, (inp.n || 0) + (i === '+' ? 1 : -1))); return 'wind'; }
  if (k === 'toggles') { inp.s ||= [0, 0, 0, 0, 0]; inp.s[n] ^= 1; return 'flip'; }
  if (k === 'weights') { inp.o ||= []; const at = inp.o.indexOf(n); if (at >= 0) inp.o.splice(at, 1); else inp.o.push(n); return 'press'; }
  inp.v = n;
  return 'press';
}
export const value = (k, inp = {}) => (k === 'dial' || k === 'wind' ? inp.n || null : k === 'toggles' ? (inp.s ? inp.s.slice() : null) : k === 'weights' ? (inp.o?.length === 4 ? inp.o.slice() : null) : inp.v ?? null);

const cell = (a, b) => `<li>${a}<b>${b}</b></li>`;
const w = (i, s) => `${i}<span>${esc(s)}</span>`;
const big = (l) => `<ul class="bigs">${l.map((x) => `<li><b>${x}</b></li>`).join('')}</ul>`;
const p = (s, cls = '') => `<p class="${cls}">${esc(s)}</p>`;
const ul = (l, cls = '') => `<ul class="${cls}">${l.join('')}</ul>`;
const pair = (l) => l.map((c) => t('c' + c)).join(` ${t('or')} `);
const PAGE = {
  wires: { a: (d) => p(t('p_wires_a')) + ul(d.list.map((c, i) => cell(`<em>${i + 1}</em>${dot(c)}`, esc(cap(t('c' + c))))), 'one'), b: (d) => p(t('p_wires_many_' + d.many), 'r') + p(t('p_wires_one_' + d.one), 'r') },
  dial: { a: (d) => p(t('p_dial_a')) + ul(d.t.map(([e, n]) => cell(w(emb(e), t('e' + e)), n))), b: (d) => p(t('p_dial_b')) + ul(d.t.map(([c, n]) => cell(w(dot(c), t('c' + c)), sign(n)))) },
  toggles: { a: (d) => p(t('p_toggles_a')) + ul(d.t.map(([l, q]) => cell(`<strong>${l}</strong>`, q.map((x) => x + 1).join(', ')))), b: (d) => p(t('p_toggles_b1')) + p(t('p_toggles_odd', { n: d.odd + 1 }), 'r') + p(t('p_toggles_even', { n: d.even + 1 }), 'r') },
  weights: { a: (d) => p(t('p_weights_a')) + ul(d.t.map(([e, n]) => cell(w(ani(e), t('a' + e)), `${n} kg`))), b: (d) => p(cap(t('p_weights_up', { c: pair(d.up) })), 'r') + p(cap(t('p_weights_down', { c: pair(d.down) })), 'r') },
  mouse: { a: (d) => p(t('p_mouse_a')) + ul(d.t.map(([e, x, y]) => cell(w(emb(e), t('e' + e)), esc(walk(x, y))))) + p(t('p_mouse_n')), b: (d) => p(t('p_mouse_b')) + ul(d.t.map(([c, x, y]) => cell(w(dot(c), t('c' + c)), esc(walk(x, y))))) },
  codes: { a: (d) => p(t('p_codes_a')) + big(d.l), b: (d) => p(t('p_codes_b')) + big(d.n) },
  tape: { a: (d) => p(t('p_tape_a')) + ul(d.t.map(([m, c]) => cell(marks(m), esc(t('pl' + c))))), b: (d) => p(t('p_tape_b')) + ul(d.t.map(([c, x]) => cell(`<span>${esc(t('pl' + c))}</span>`, `${dot(x)}${esc(t('c' + x))}`))) },
  gauges: { a: (d) => p(t('p_gauges_a')) + ul(d.t.map(([c, i]) => cell(w(dot(c), t('c' + c)), esc(t(['left', 'mid', 'right'][i]))))), b: (d) => p(t('p_gauges_b')) + ul(d.r.map(([lo, hi, c]) => cell(`<strong>${lo}–${hi}</strong>`, `${dot(c)}${esc(t('c' + c))}`))) },
  faces: { a: (d) => p(t('p_faces_x')) + p(t('hat' + d.hat), 'r') + p(t('gl' + d.gl), 'r'), b: (d) => p(t('p_faces_x')) + p(t('mo' + d.mo), 'r') + p(t('bow' + d.bow), 'r') },
  wind: { a: (d) => p(t('p_wind_a')) + ul(d.t.map(([i, n]) => cell(w(ic(ITEM[i]), t('i' + i)), esc(t('turns', { n }))))), b: (d) => p(t('p_wind_b')) + ul(d.t.map(([i, n]) => cell(w(ic(ITEM[i]), t('i' + i)), esc(t('turns', { n }))))) + p(t('p_wind_m' + d.more, { n: d.by }), 'r') },
};
export const page = (k, part, d) => PAGE[k][part](d);

const sep = () => (document.documentElement.lang.startsWith('zh') ? '，' : ', ');
const end = () => (document.documentElement.lang.startsWith('zh') ? '。' : '. ');
const rows = (d, f) => d.t.map(f).join(sep());
export function clue([k, v]) { return k === 'g' ? t('f_g', { e: t('e' + TAG[v]) }) : k === 'side' ? t('f_side_' + v) : t(`f_${k}${v}`); }
const SAY = {
  wires: { a: (d) => d.list.map((c, i) => `${i + 1} ${t('c' + c)}`).join(sep()), b: (d) => t('p_wires_many_' + d.many) + t('p_wires_one_' + d.one).replace(/^/, document.documentElement.lang.startsWith('zh') ? '' : ' ') },
  dial: { a: (d) => rows(d, ([e, n]) => `${t('e' + e)}: ${n}`), b: (d) => rows(d, ([c, n]) => `${t('c' + c)}: ${sign(n)}`) },
  toggles: { a: (d) => rows(d, ([l, q]) => `${l}: ${q.map((x) => x + 1).join(', ')} ${t('up')}`), b: (d) => (d.odd != null ? t('p_toggles_odd', { n: d.odd + 1 }) : t('p_toggles_even', { n: d.even + 1 })) },
  weights: { a: (d) => rows(d, ([e, n]) => `${t('a' + e)} ${n} kg`), b: (d) => t(d.up ? 'p_weights_up' : 'p_weights_down', { c: pair(d.up || d.down) }) },
  mouse: { a: (d) => rows(d, ([e, x, y]) => `${t('e' + e)}: ${walk(x, y)}`), b: (d) => rows(d, ([c, x, y]) => `${t('c' + c)}: ${walk(x, y)}`) },
  codes: { a: (d) => `${t('p_codes_a')} ${d.l.join(' ')}`, b: (d) => `${t('p_codes_b')} ${d.n.join(' ')}` },
  tape: { a: (d) => rows(d, ([m, c]) => `${saidMarks(m)}: ${t('pl' + c)}`), b: (d) => rows(d, ([c, x]) => `${t('pl' + c)}: ${t('c' + x)}`) },
  gauges: { a: (d) => rows(d, ([c, i]) => `${t('c' + c)}: ${t(['left', 'mid', 'right'][i])}`), b: (d) => d.r.map(([lo, hi, c]) => `${lo}–${hi}: ${t('c' + c)}`).join(sep()) },
  faces: { a: (d) => [t('hat' + d.hat), t('gl' + d.gl)].join(sep()), b: (d) => [t('mo' + d.mo), t('bow' + d.bow)].join(sep()) },
  wind: { a: (d) => rows(d, ([i, n]) => `${t('i' + i)}: ${t('turns', { n })}`), b: (d) => rows(d, ([i, n]) => `${t('i' + i)}: ${t('turns', { n })}`) + end() + t('p_wind_m' + d.more, { n: d.by }) },
};
export const say = (k, q) => cap(k === 'f' ? clue(q.d.st[0]) : SAY[k][q.part](q.d));
