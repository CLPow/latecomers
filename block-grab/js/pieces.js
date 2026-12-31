const RAW = {
  a: '#', b: '##', c: '###', d: '#./##', e: '####', f: '#../###', g: '.#./###', h: '##/##', i: '##./.##',
  j: '#####', k: '#.../####', l: '##/##/#.', m: '#../##./.##', o: '#../#../###', p: '##./.#./.##', q: '.#./###/.#.', r: '#.#/###', s: '.#../####', u: '###/.#./.#.', v: '.##/##./.#.', w: '##../.###',
};
export const PIECES = Object.keys(RAW);
export const STANDARD = ['a', 'b', 'c', 'd', 'f', 'g', 'h', 'i', 'k', 'l', 'm', 'o'];
const norm = (cs) => { const x0 = Math.min(...cs.map((c) => c[0])); const y0 = Math.min(...cs.map((c) => c[1])); return cs.map(([x, y]) => [x - x0, y - y0]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
export const ORI = {};
export const TURNS = {};
for (const [id, raw] of Object.entries(RAW)) {
  const base = raw.split('/').flatMap((r, y) => [...r].map((ch, x) => (ch === '#' ? [x, y] : null)).filter(Boolean));
  const seen = [];
  ORI[id] = [];
  TURNS[id] = [];
  for (let f = 0; f < 2; f++) {
    let cs = f ? base.map(([x, y]) => [-x, y]) : base;
    for (let r = 0; r < 4; r++) {
      const q = norm(cs);
      const key = q.join(';');
      let i = seen.indexOf(key);
      if (i < 0) { i = seen.push(key) - 1; ORI[id].push({ cells: q, w: Math.max(...q.map((c) => c[0])) + 1, h: Math.max(...q.map((c) => c[1])) + 1 }); }
      TURNS[id].push(i);
      cs = cs.map(([x, y]) => [-y, x]);
    }
  }
}
export const sizeOf = (id) => ORI[id][0].cells.length;
export const cellsAt = (id, o, at, w) => ORI[id][o].cells.map(([x, y]) => at + y * w + x);

export function maskOf(cells, w, team, flags) {
  const n = w * w;
  const own = team + 1;
  const shut = new Uint8Array(n);
  const hook = new Uint8Array(n);
  for (let c = 0; c < n; c++) {
    if (!cells[c]) continue;
    shut[c] = 1;
    if (cells[c] !== own) continue;
    const x = c % w;
    if (x) shut[c - 1] = 1;
    if (x < w - 1) shut[c + 1] = 1;
    if (c >= w) shut[c - w] = 1;
    if (c < n - w) shut[c + w] = 1;
    if (x && c >= w) hook[c - w - 1] = 1;
    if (x < w - 1 && c >= w) hook[c - w + 1] = 1;
    if (x && c < n - w) hook[c + w - 1] = 1;
    if (x < w - 1 && c < n - w) hook[c + w + 1] = 1;
  }
  for (const f of flags) hook[f] = 1;
  for (let c = 0; c < n; c++) if (shut[c]) hook[c] = 0;
  return { w, shut, hook };
}
export function fits({ w, shut, hook }, id, o, at) {
  const p = ORI[id]?.[o];
  if (!p || !Number.isInteger(at) || at < 0) return false;
  const x0 = at % w;
  const y0 = Math.floor(at / w);
  if (x0 + p.w > w || y0 + p.h > w) return false;
  let ok = false;
  for (const [x, y] of p.cells) { const c = at + y * w + x; if (shut[c]) return false; if (hook[c]) ok = true; }
  return ok;
}
export function movesOf(mask, id) {
  const { w, hook } = mask;
  const out = [];
  const seen = new Set();
  for (let c = 0; c < hook.length; c++) {
    if (!hook[c]) continue;
    ORI[id].forEach((p, o) => {
      for (const [x, y] of p.cells) {
        const x0 = c % w - x;
        const y0 = Math.floor(c / w) - y;
        if (x0 < 0 || y0 < 0) continue;
        const at = y0 * w + x0;
        const key = at * 8 + o;
        if (seen.has(key)) continue;
        seen.add(key);
        if (fits(mask, id, o, at)) out.push([o, at]);
      }
    });
  }
  return out;
}
