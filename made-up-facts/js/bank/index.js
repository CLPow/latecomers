import nature from './nature.js';
import history from './history.js';
import world from './world.js';
import life from './life.js';

const cut = (x) => x.split(';').map((v) => v.trim());
let n = 0;
export const FACTS = [nature, history, world, life].flatMap((raw, k) => raw.trim().split('\n').map((line, i) => {
  const [t, q, a, d, zq, za, zd, note] = line.trim().split('|');
  const [en, zh] = note.split('~');
  n++;
  return { id: 'nhwl'[k] + (i + 1), t, en: { q, a, d: cut(d), n: en }, zh: { q: zq, a: za, d: cut(zd), n: zh } };
}));
export const TOPICS = { nature: ['animal', 'nature', 'space'], history: ['history', 'people', 'invention'], world: ['place', 'custom', 'record'], life: ['food', 'work', 'science', 'word'] };
export const count = n;
