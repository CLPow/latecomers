import { isBad, TRIES } from './roles.js';

const memo = new WeakMap();
function combos(n, k) {
  const out = [];
  const go = (i, m, left) => { if (!left) { out.push(m); return; } for (let j = i; j <= n - left; j++) go(j + 1, m | (1 << j), left - 1); };
  go(0, 0, k);
  return out;
}
const WORLDS = {};
const bits = (x) => { let n = 0; for (let v = x; v; v &= v - 1) n++; return n; };
const choose = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
function worlds(t) {
  const n = t.seats.length;
  const key = `${t.night}:${t.hist.length}:${t.won + t.lost}:${t.audits.length}`;
  const old = memo.get(t);
  if (old?.key === key) return old.list;
  const k = t.moles;
  const at = Object.fromEntries(t.seats.map((id, i) => [id, i]));
  const mask = (ids) => ids.reduce((m, id) => m | (1 << at[id]), 0);
  const ran = t.hist.filter((h) => h.fails != null).map((h) => ({ m: mask(h.crew), f: h.fails, need: h.need }));
  const votes = t.hist.filter((h) => !h.forced && h.need === 1).map((h) => ({ m: mask(h.crew), yes: mask(h.yes) }));
  const aud = t.audits.map((a) => ({ a: 1 << at[a.a], b: 1 << at[a.b], same: a.same }));
  const list = [];
  for (const w of (WORLDS[`${n}:${k}`] ||= combos(n, k))) {
    let p = 1;
    for (const r of ran) {
      const c = bits(w & r.m);
      if (c < r.f) { p = 0; break; }
      const q = r.need > 1 ? 0.8 : c > 1 ? 0.45 : 0.72;
      p *= choose(c, r.f) * q ** r.f * (1 - q) ** (c - r.f);
    }
    if (!p) continue;
    for (const x of aud) if (((w & x.a) > 0) === ((w & x.b) > 0) !== x.same) { p = 0; break; }
    if (!p) continue;
    for (const v of votes) { const bad = bits(w & v.m); const up = bits(w & v.yes); const down = k - up; p *= bad ? 1.12 ** up * 0.9 ** down : 0.92 ** up * 1.1 ** down; }
    list.push([w, p]);
  }
  memo.set(t, { key, list });
  return list;
}
function crowdOdds(t) {
  const n = t.seats.length;
  const base = t.moles / n;
  const o = Object.fromEntries(t.seats.map((id) => [id, base / (1 - base)]));
  for (const h of t.hist) {
    if (h.fails == null) continue;
    const rate = h.fails / h.crew.length;
    for (const id of h.crew) o[id] *= rate ? Math.min(3, 0.45 + rate / base) : 0.4;
  }
  for (const a of t.audits) { const m = Math.sqrt(o[a.a] * o[a.b]); if (a.same) { o[a.a] = Math.sqrt(o[a.a] * m); o[a.b] = Math.sqrt(o[a.b] * m); } }
  return Object.fromEntries(t.seats.map((id) => [id, o[id] / (1 + o[id])]));
}
export function odds(t, me, blind = false) {
  const mine = t.role[me];
  if (!blind && (isBad(mine) || mine === 'bookkeeper')) return Object.fromEntries(t.seats.map((id) => [id, isBad(t.role[id]) ? 1 : 0]));
  if (t.seats.length > 12) return { ...crowdOdds(t), ...(blind ? {} : { [me]: 0 }) };
  const at = t.seats.indexOf(me);
  let sum = 0;
  const acc = t.seats.map(() => 0);
  for (const [w, p] of worlds(t)) { if (!blind && w & (1 << at)) continue; sum += p; for (let i = 0; i < acc.length; i++) if (w & (1 << i)) acc[i] += p; }
  return Object.fromEntries(t.seats.map((id, i) => [id, sum ? acc[i] / sum : 0.4]));
}
const noise = (x) => (Math.random() - 0.5) * x;
const clean = (t, o, crew, need) => { if (need === 1) return crew.reduce((p, id) => p * (1 - Math.min(0.98, o[id])), 1); const e = crew.reduce((p, id) => p + o[id], 0); return Math.max(0, Math.min(1, 1 - (e / need) * 0.75)); };

export function pickCrew(t, me) {
  const n = t.seats.length;
  const k = t.jobs[t.job].q;
  const need = t.jobs[t.job].need;
  const others = t.seats.filter((id) => id !== me);
  if (isBad(t.role[me])) {
    const o = odds(t, me, true);
    const by = (l) => l.slice().sort((a, b) => o[a] + noise(0.2) - o[b] - noise(0.2));
    const pals = by(others.filter((id) => isBad(t.role[id])));
    const crew = [me, ...pals.slice(0, need - 1 + (Math.random() < 0.12 ? 1 : 0))].slice(0, k);
    return [...crew, ...by(others.filter((id) => !isBad(t.role[id])))].slice(0, k);
  }
  const o = odds(t, me);
  const pub = t.role[me] === 'bookkeeper' ? odds(t, me, true) : null;
  const fog = pub ? 0.55 : 0.12;
  const v = Object.fromEntries(others.map((id) => [id, (pub ? o[id] * 0.62 + pub[id] * 0.5 : o[id]) + noise(fog)]));
  return [me, ...others.sort((a, b) => v[a] - v[b])].slice(0, k);
}
export function vote(t, me) {
  const n = t.seats.length;
  const need = t.jobs[t.job].need;
  if (t.seats[t.lead] === me) return true;
  const on = t.crew.includes(me);
  if (isBad(t.role[me])) {
    const m = t.crew.filter((id) => isBad(t.role[id])).length;
    if (m >= need) return Math.random() < 0.86;
    return Math.random() < (t.job === 0 ? 0.5 : t.tries === TRIES - 2 ? 0.3 : 0.24);
  }
  const o = odds(t, me);
  if (t.role[me] === 'bookkeeper') { const m = t.crew.filter((id) => o[id] > 0.5).length; return m >= need ? Math.random() < (t.job === 0 ? 0.45 : 0.22) : Math.random() < 0.93; }
  const p = clean(t, o, t.crew, need);
  const best = clean(t, o, [me, ...t.seats.filter((id) => id !== me).sort((a, b) => o[a] - o[b])].slice(0, t.jobs[t.job].q), need);
  const bar = best * (t.job === 0 ? 0.5 : on ? 0.8 : 0.9) * (t.tries >= TRIES - 2 ? 0.75 : 1);
  return Math.random() < 0.06 ? p < bar : p + noise(0.08) >= bar;
}
export function sabotage(t, me) {
  const need = t.jobs[t.job].need;
  const pals = t.crew.filter((id) => isBad(t.role[id]));
  const ko = t.lost + 1 >= t.goal || t.won + 1 >= t.goal;
  if (pals.length < need) return false;
  if (need > 1) return pals.indexOf(me) < need || Math.random() < 0.5;
  if (pals[0] !== me) return ko && Math.random() < 0.2;
  if (ko) return true;
  return Math.random() < (t.crew.length === 2 ? 0.55 : 0.84);
}
export function audit(t, me) {
  const l = t.seats.filter((id) => id !== me);
  const o = odds(t, me, isBad(t.role[me]));
  const pairs = [];
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (!t.audits.some((a) => [a.a, a.b].includes(l[i]) && [a.a, a.b].includes(l[j]))) pairs.push([l[i], l[j]]);
  if (isBad(t.role[me])) { const bad = pairs.filter(([a, b]) => isBad(t.role[a]) === isBad(t.role[b])); const p = bad.length ? bad : pairs; return p[Math.floor(Math.random() * p.length)]; }
  return pairs.sort((x, y) => Math.abs(o[x[0]] + o[x[1]] - 1) - Math.abs(o[y[0]] + o[y[1]] - 1) + noise(0.1))[0];
}
export function hunt(t) {
  const good = t.seats.filter((id) => !isBad(t.role[id]));
  const v = Object.fromEntries(good.map((id) => [id, 0]));
  for (const h of t.hist) {
    const bad = h.crew.some((id) => isBad(t.role[id]));
    const w = h.job === 0 ? 0.5 : 1;
    if (!h.forced) for (const id of good) v[id] += h.yes.includes(id) === !bad ? w : -w * 1.2;
    if (v[h.lead] != null) v[h.lead] += bad ? -1.6 : 1.1;
  }
  const mean = good.reduce((a, id) => a + v[id], 0) / good.length;
  const dev = Math.sqrt(good.reduce((a, id) => a + (v[id] - mean) ** 2, 0) / good.length) || 1;
  const w = good.map((id) => Math.exp(((v[id] - mean) / dev) * 0.55));
  let x = Math.random() * w.reduce((a, y) => a + y, 0);
  return good.find((id, i) => (x -= w[i]) <= 0) || good[0];
}
export function talk(t, me) {
  const bad = isBad(t.role[me]);
  const o = odds(t, me, bad || t.role[me] === 'bookkeeper');
  const l = t.seats.filter((id) => id !== me).map((id) => [id, o[id] + noise(0.25) + (bad ? (isBad(t.role[id]) ? -0.3 : 0.15) : 0)]).sort((a, b) => a[1] - b[1]);
  return Math.random() < 0.5 && l[0][1] < 0.35 ? { k: 'trust', of: l[0][0] } : { k: 'doubt', of: l.at(-1)[0] };
}
