import { isBad, seemsBad, NEEDS, TELLS } from './roles.js';
import { alive, voters, seems, needOf, canPick } from './rules.js';

const noise = (x) => (Math.random() - 0.5) * x;
const memo = new WeakMap();
const SOLO = ['postmaster', 'harbourmaster', 'clerk'];

function guess(t) {
  const n = t.seats.length;
  const k = t.helpers + 1;
  const out = [];
  const go = (i, l) => { if (l.length === k) { out.push(l); return; } for (let j = i; j <= n - (k - l.length); j++) go(j + 1, [...l, j]); };
  if (n <= 15) go(0, []);
  else for (let q = 0; q < 1100; q++) { const l = new Set(); while (l.size < k) l.add(Math.floor(Math.random() * n)); out.push([...l]); }
  return out;
}
function noteOdds(t, w, x, at) {
  const ev = (id) => w.bad.has(at[id]);
  if (ev(x.by)) return 0.5;
  const fit = (ok) => (ok ? 0.8 : 0.24);
  if (x.k === 'netmender') return fit((ev(x.a[0]) === ev(x.a[1])) === x.v);
  if (x.k === 'cook') return fit(x.a.filter((id, i) => x.a.indexOf(id) === i && ev(id)).length === x.v);
  if (x.k === 'ferryman') return ev(x.a[0]) ? (x.v ? 0.72 : 0.3) : 0.5;
  if (x.k === 'harbourmaster' || x.k === 'lampkeeper') return fit(isBad(x.v) === ev(x.a[0]) && (x.v !== 'tide' || at[x.a[0]] === w.tide));
  if (x.k === 'clerk') return fit((at[x.a[0]] === w.tide) === x.v);
  if (x.k === 'postmaster') return Object.entries(t.claims).some(([id, r]) => r === x.v && id !== x.by && !ev(id)) ? 0.3 : 0.62;
  return 0.6;
}
function worlds(t) {
  const key = `${t.turned.length}:${t.day}:${t.stage === 'night'}:${t.board.length}:${t.answers.length}:${Object.keys(t.dead).length}:${Object.values(t.claims).join()}`;
  const old = memo.get(t);
  if (old?.key === key) return old.list;
  const sets = old?.n === t.seats.length && t.seats.length <= 15 ? old.sets : guess(t);
  const at = Object.fromEntries(t.seats.map((id, i) => [id, i]));
  const list = [];
  const live = new Set(alive(t).map((id) => at[id]));
  const dead = Object.entries(t.dead).map(([id, d]) => [at[id], d.how]);
  const pairs = Object.entries(t.claims).filter(([id, r], i, l) => SOLO.includes(r) && l.some(([b, q], j) => j > i && q === r && b !== id)).map(([id, r]) => Object.entries(t.claims).filter(([, q]) => q === r).map(([b]) => at[b]));
  for (const s of sets) {
    const bad = new Set(s);
    let base = 1;
    if (t.turned.some((x) => !bad.has(at[x.from]))) continue;
    for (const [i, how] of dead) if (bad.has(i)) base *= how === 'drown' ? 0.2 : 1;
    for (const l of pairs) if (l.filter((i) => !bad.has(i)).length > 1) base *= 0.25;
    for (const tide of s) {
      if (!live.has(tide)) continue;
      const w = { bad, tide };
      let p = base;
      for (const q of t.answers) {
        const ev = (id) => bad.has(at[id]);
        if (q.k === 'count' && q.live.filter(ev).length !== q.v) p = 0;
        else if (q.k === 'pair' && q.a.some(ev) !== q.v) p = 0;
        else if (q.k === 'three' && q.a.some((id) => at[id] === tide) !== q.v) p = 0;
        if (!p) break;
      }
      if (!p) continue;
      for (const x of t.board) p *= noteOdds(t, w, x, at);
      list.push([w, p]);
    }
  }
  memo.set(t, { key, list, sets, n: t.seats.length });
  return list;
}
export function belief(t, me, blind = false) {
  const at = Object.fromEntries(t.seats.map((id, i) => [id, i]));
  const good = me && !blind && !isBad(t.role[me]);
  const mine = good ? t.notes[me].filter((n) => !n.s && n.k !== 'postmaster').map((n) => ({ by: me, k: n.k, a: n.a, v: n.v })) : [];
  const own = good ? t.notes[me].filter((n) => n.s).map((n) => ({ by: me, k: n.k, a: n.a, v: n.v })) : [];
  const twin = good && t.role[me] === 'twin' ? at[t.seats.find((id) => id !== me && t.role[id] === 'twin')] : -1;
  const T = t.seats.map(() => 0);
  const E = t.seats.map(() => 0);
  let sum = 0;
  for (const [w, p0] of worlds(t)) {
    if (good && w.bad.has(at[me])) continue;
    if (twin >= 0 && w.bad.has(twin)) continue;
    let p = p0;
    for (const n of mine) p *= noteOdds(t, w, n, at) ** 1.4;
    for (const n of own) p *= noteOdds(t, w, n, at) ** 0.4;
    if (!p) continue;
    sum += p;
    T[w.tide] += p;
    for (const i of w.bad) E[i] += p;
  }
  const flat = 1 / Math.max(1, alive(t).length);
  return { tide: Object.fromEntries(t.seats.map((id, i) => [id, sum ? T[i] / sum : t.dead[id] ? 0 : flat])), bad: Object.fromEntries(t.seats.map((id, i) => [id, sum ? E[i] / sum : 0.3])) };
}
const top = (l, f) => l.slice().map((id) => [id, f(id)]).sort((a, b) => b[1] - a[1]).map(([id]) => id);

export function night(t, me) {
  const r = seems(t, me);
  const n = needOf(t, me);
  const can = t.seats.filter((id) => canPick(t, me, id));
  const good = can.filter((id) => !isBad(t.role[id]));
  const fear = (id) => (TELLS.includes(t.claims[id]) ? 0.6 : 0) + t.board.filter((x) => x.by === id).length * 0.1 + (t.claims[id] === 'bellringer' ? 0.3 : 0) + noise(1);
  if (r === 'tide' && t.day > 1) { const b = belief(t, null, true); return top(good, (id) => fear(id) - b.bad[id] * 0.7).slice(0, n); }
  if (r === 'forger' || r === 'siren') return top(good.length ? good : can, fear).slice(0, n);
  const b = belief(t, me);
  if (r === 'netmender') return top(can, (id) => b.bad[id] * 0.6 + b.tide[id] + noise(0.5) - (t.notes[me].some((x) => x.a?.includes(id)) ? 0.15 : 0)).slice(0, 2);
  if (r === 'ferryman' || r === 'lampkeeper') return top(can, (id) => b.tide[id] + noise(0.3)).slice(0, n);
  if (r === 'bellringer') return top(can, (id) => (TELLS.includes(t.claims[id]) ? 0.5 : 0) - b.bad[id] + noise(0.6)).slice(0, n);
  return top(can.filter((id) => id !== me || can.length === 1), (id) => (NEEDS[r] ? 0 : isBad(t.role[me]) ? (isBad(t.role[id]) ? 0 : 0.2) : b.tide[id]) + noise(0.35)).slice(0, n);
}
export function ballot(t, me) {
  const bad = isBad(t.role[me]);
  const like = bad ? { lost: 4, lies: 3, count: 2, pair: 1, three: 0 } : { three: 4, pair: 3, count: 2, lies: 1.5, lost: 0 };
  return [0, 1, 2].sort((a, b) => like[t.asks[b].k] - like[t.asks[a].k] + noise(1.6))[0];
}
export function plan(s, t, now) {
  const bots = t.seats.filter((id) => s.players.find((p) => p.id === id)?.bot);
  const mix = bots.map((id) => [Math.random(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
  const out = [];
  let at = now + 1600;
  const gap = t.seats.length > 12 ? 700 : 1300;
  for (const id of mix) if (t.notes[id].some((n) => !n.s) && (t.dead[id] || Math.random() < (isBad(t.role[id]) ? 0.75 : t.day > 1 ? 0.92 : 0.7))) { out.push([at, 'share', id]); at += gap + Math.random() * 700; }
  const clerk = mix.find((id) => !t.dead[id] && seems(t, id) === 'clerk' && !t.used[id]);
  if (clerk && t.day > 1 && Math.random() < 0.55) { out.push([at, 'clerk', clerk]); at += 2200; }
  for (const id of mix.filter((x) => !t.dead[x]).slice(0, t.seats.length > 12 ? 4 : 3)) { out.push([at, 'talk', id]); at += gap; }
  const humans = t.seats.some((id) => { const p = s.players.find((x) => x.id === id); return p && !p.bot && p.on && !t.dead[id]; });
  at += humans ? 14000 : 1500;
  for (let i = 0; i < 4; i++) { out.push([at, 'accuse']); at += humans ? 9000 : 2500; }
  return out;
}
export const suspect = (t, me) => { const b = belief(t, me); return top(alive(t).filter((id) => id !== me), (id) => b.tide[id])[0]; };
export function talk(t, me) {
  const bad = isBad(t.role[me]);
  const b = belief(t, me, bad);
  const l = alive(t).filter((id) => id !== me);
  if (!l.length) return null;
  const s = top(l, (id) => b.tide[id] + b.bad[id] * 0.4 + noise(0.12) - (bad && isBad(t.role[id]) ? 0.5 : 0));
  return Math.random() < 0.72 ? { k: 'doubt', of: s[0] } : { k: 'trust', of: s.at(-1) };
}
export function accuse(s, t) {
  const live = alive(t);
  const who = live.filter((id) => s.players.find((p) => p.id === id)?.bot && !t.accusers.includes(id));
  const left = live.filter((id) => !t.accused.includes(id));
  let best = null;
  for (const by of who) {
    const bad = isBad(t.role[by]);
    const b = belief(t, by, bad);
    for (const of of left) {
      if (of === by || (bad && isBad(t.role[of]))) continue;
      const v = b.tide[of] * (bad ? 0.7 : 1) + b.bad[of] * 0.15 + noise(0.06);
      if (!best || v > best.v) best = { by, of, v };
    }
  }
  return best && best.v > (live.length <= 4 ? 0 : t.accs ? 1.35 : 1.1) / live.length ? best : null;
}
export function vote(t, me) {
  const of = t.vote.of;
  const live = alive(t);
  const bad = isBad(t.role[me]);
  const b = belief(t, me, bad);
  if (of === me) return false;
  if (bad) { if (t.role[of] === 'tide') return Math.random() < 0.08; if (isBad(t.role[of])) return Math.random() < 0.3; return Math.random() < (live.length <= 4 ? 0.9 : t.dead[me] ? 0.15 : 0.62); }
  const best = Math.max(...live.filter((id) => id !== me).map((id) => b.tide[id]));
  const p = b.tide[of];
  if (t.dead[me]) return (live.length <= 5 && p >= best * 0.9) || p > 0.55;
  if (live.length <= 4) return p >= best * 0.85;
  if (t.block.length && Math.min(...t.block.map((x) => b.tide[x.id])) > p * 1.15) return false;
  return p >= best * 0.72 && p > 1.1 / live.length + noise(0.05);
}
export { voters, seemsBad };
