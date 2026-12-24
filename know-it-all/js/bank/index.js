export const CATS = ['world', 'food', 'screen', 'music', 'science', 'body', 'animals', 'history', 'sport', 'tech', 'words', 'odd'];
export const PACKS = ['us', 'china', 'taiwan', 'late'];
const LOAD = {
  world: () => import('./world.js'), food: () => import('./food.js'), screen: () => import('./screen.js'), music: () => import('./music.js'),
  science: () => import('./science.js'), body: () => import('./body.js'), animals: () => import('./animals.js'), history: () => import('./history.js'),
  sport: () => import('./sport.js'), tech: () => import('./tech.js'), words: () => import('./words.js'), odd: () => import('./odd.js'),
  us: () => import('./us.js'), china: () => import('./china.js'), taiwan: () => import('./taiwan.js'), late: () => import('./late.js'),
};
const have = new Map();

export function parse(cat, text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line, i) => {
    const f = line.split('|');
    const id = `${cat}:${i}`;
    if (f[0] === 'n') {
      const [ans, min, max, step] = f.slice(4, 8).map(Number);
      return { id, cat, type: 'n', d: Number(f[1]), en: { q: f[2], u: f[8], fact: f[10] }, zh: { q: f[3], u: f[9], fact: f[11] }, ans, min, max, step };
    }
    return { id, cat, type: 'c', d: Number(f[1]), en: { q: f[2], o: f[3].split(';'), fact: f[6] }, zh: { q: f[4], o: f[5].split(';'), fact: f[7] } };
  });
}
export async function load(keys) {
  await Promise.all(keys.filter((k) => !have.has(k)).map(async (k) => { have.set(k, parse(k, (await LOAD[k]()).default)); }));
  return true;
}
export const ready = (keys) => keys.every((k) => have.has(k));
export const pool = (keys) => keys.flatMap((k) => have.get(k) || []);
export const inject = (k, list) => have.set(k, list);
