import * as R from '../js/rules.js';
import * as C from '../js/codec.js';
import { runKit } from '../../tools/sim-kit.js';

const tone = (ms, hz) => { const f = new Float32Array((ms * 16) & ~1); for (let i = 0; i < f.length; i++) f[i] = Math.sin((i / 16000) * hz * 6.283) * 0.6; return f; };
const D = [C.encode(tone(900, 300)), C.encode(tone(3000, 700))];
const human = (R, s, p, pub, pv, now) => {
  const r = Math.random();
  if (pub.stage === 'record' && !pv.sent) { if (r < 0.03) R.act(s, p.id, { a: 'take', d: D[Math.floor(Math.random() * 2)], sim: 200 * Math.random() }, now); else if (r < 0.034) R.act(s, p.id, { a: 'take', d: ['', '<script>', 'A'.repeat(90000)][Math.floor(Math.random() * 3)] }, now); else if (r < 0.037) R.act(s, p.id, { a: 'sit' }, now); }
  if ((pub.stage === 'vote' || pub.stage === 'final') && (r < 0.002 || (r < 0.1 && pub.wait.includes(p.id)))) { const t = pub.tables[Math.floor(Math.random() * pub.tables.length)]; const x = t.takes[Math.floor(Math.random() * t.takes.length)]; R.act(s, p.id, { a: 'vote', id: x.id, k: Math.random() < 0.5 ? 'b' : 'w' }, now); }
  if (pub.stage === 'reveal' && r < 0.1) R.act(s, p.id, { a: 'ready' }, now);
};
const probe = (ok, s, pub, pv, p) => {
  ok(!JSON.stringify(s).includes(D[0].slice(40, 90)), 'audio inside the saved state');
  const m = R.media(s);
  ok(Object.keys(m).length <= s.players.length + 4, 'old audio kept');
  if (pub.stage === 'vote' || pub.stage === 'final') {
    ok(!JSON.stringify(pub.tables).includes('"by"'), 'names leak before the vote');
    for (const g of s.groups) ok(g.takes.length <= R.GROUP && (g.takes.length >= 2 || s.groups.length === 1), 'group size ' + g.takes.length);
    const v = s.votes[p.id];
    if (v) { ok(v.b !== s.takes[p.id]?.id || !v.b, 'voted for own'); ok(!v.b || v.b !== v.w, 'same take twice'); }
    ok(s.groups.flatMap((g) => g.takes).filter((x) => !x.bot).every((x) => !P(s, x.by) || m[x.id]), 'missing audio');
  }
  if (pub.stage === 'reveal' && s.out.takes.length > 1) ok(!!s.out.win, 'no winner');
};
const P = R.P;
const run = runKit(R, { modes: { normal: {}, timed: { timer: 30, rounds: 5 } }, sizes: (process.argv[3] || '3,5,8,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe, stuckMs: 300000 });
run.ok(new Set(R.SOUNDS.map((x) => x.id)).size === R.SOUNDS.length && R.SOUNDS.every((x) => x.zh && x.en && (x.f || x.y)), 'sound list');
const f = tone(2000, 440);
const g = C.decode(C.encode(f));
let e = 0; let q = 0;
f.forEach((x, i) => { e += (x - g[i]) ** 2; q += x * x; });
run.ok(10 * Math.log10(q / e) > 20, 'codec quality');
run.ok(D.every(C.valid) && C.encode(tone(9000, 200)).length <= C.MAX_LEN, 'codec length');
run.ok(C.tidy(new Float32Array(16000)) === null, 'silence is refused');
console.log('sounds', R.SOUNDS.length, 'longest take', D[1].length, 'bytes');
run.done();
