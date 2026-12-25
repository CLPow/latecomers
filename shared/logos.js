const ROOT = new URL('../', import.meta.url).href;
const V = new URL(import.meta.url).search;
export function logo(game) {
  const id = game === 'latecomers' ? 'hub' : game;
  return `<img class="logo-img" src="${ROOT}${id}/art/hero.webp${V}" alt="" width="700" height="700" decoding="async" draggable="false">`;
}
