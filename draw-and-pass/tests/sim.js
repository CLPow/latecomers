import * as R from '../js/rules.js';
import { doodle } from '../js/doodles.js';
import { goodInk } from '../../shared/ink.js';
import { runKit } from '../../tools/sim-kit.js';

const human = (R, s, p, pub, pv, now) => {
  const r = Math.random();
  const j = pv.job;
  if (j && r < 0.12) R.act(s, p.id, { a: 'page', b: j.b, p: j.p, v: j.k === 'd' ? [doodle('cat'), '', '<b>', doodle('ufo')][Math.floor(Math.random() * 4)] : ['a big dog', '', 'x'.repeat(300), '一只狗'][Math.floor(Math.random() * 4)], i: j.sug && Math.random() < 0.5 ? j.sug[1] : undefined }, now);
  else if (j && r < 0.14) R.act(s, p.id, { a: 'more' }, now);
  if (pub.stage === 'album' && r < 0.1) R.act(s, p.id, { a: 'react', b: pub.book.id, p: Math.floor(Math.random() * pub.book.pages.length), k: R.FACES[Math.floor(Math.random() * 3)] }, now);
  if (pub.stage === 'album' && r > 0.95) R.act(s, p.id, { a: 'ready' }, now);
  if (pub.stage === 'shelf') { if (r < 0.2) R.act(s, p.id, { a: 'open', b: Math.floor(Math.random() * 45) }, now); else if (r < 0.3 && pv.book) R.act(s, p.id, { a: 'react', b: pv.b, p: 1, k: 'heart' }, now); else if (r > 0.9) R.act(s, p.id, { a: 'ready' }, now); }
};
const probe = (ok, s, pub, pv, p) => {
  if (pub.stage === 'make') {
    const held = s.books.filter((b) => b.holder).map((b) => b.holder);
    ok(new Set(held).size === held.length, 'one person holds two books');
    ok(!JSON.stringify(pub).includes('"pages":['), 'pages leak');
    ok(s.books.every((b) => new Set(b.by).size === b.by.length && b.pages.length <= s.len && b.pages.every((x, i) => x.k === R.kindOf(i))), 'book shape');
    if (pv.job) ok(pv.job.p === 0 || !s.books[pv.job.b].by.includes(p.id), 'same person twice in a book');
  }
  ok(s.players.every((x) => x.score >= 0), 'negative score');
};
const run = runKit(R, { modes: { normal: {}, short: { pages: 4, timer: 60 }, long: { pages: 8 } }, sizes: (process.argv[3] || '3,5,9,40').split(',').map(Number), games: Number(process.argv[2] || 3), human, probe, stuckMs: 240000 });
for (const x of [...R.PHRASES, ...R.GUESSES]) run.ok(x.zh && x.en && x.en.length <= R.TEXT, 'phrase ' + x.zh);
run.ok(new Set(R.PHRASES.map((x) => x.zh)).size === R.PHRASES.length, 'phrase twice');
for (const k of ['cat', 'fish', 'person', 'house', 'sun', 'bird', 'car', 'ghost', 'tree', 'robot', 'bowl', 'computer', 'boat', 'bear', 'ufo', 'heart']) run.ok(goodInk(doodle(k)) && doodle(k).length < 2500, 'doodle ' + k + doodle(k).length);
const now0 = 1e6;
const s = R.newGame('h');
for (let i = 0; i < 40; i++) R.addPlayer(s, { id: i ? 'q' + i : 'h', name: 'x'.repeat(20), emoji: 'x', color: '#000000' });
s.settings.pages = 8;
R.startGame(s, now0);
const cap = R.inkCap(s);
const fat = '0' + '1' + '++'.repeat(Math.floor((cap - 2) / 2));
for (let g = 0; g < 4000 && s.stage === 'make'; g++) for (const p of s.players) { const j = R.privateView(s, p.id).job; if (j) R.act(s, p.id, { a: 'page', b: j.b, p: j.p, v: j.k === 'd' ? fat : '一'.repeat(60) }, now0 + g); }
run.ok(s.stage === 'album', 'full room reaches the album');
run.ok(JSON.stringify(s).length < 880000, 'save size ' + JSON.stringify(s).length);
console.log('phrases', R.PHRASES.length, 'cap40', cap, 'save', JSON.stringify(s).length);
run.done();
