const ROOT = new URL('../', import.meta.url).href;
export function logo(game) {
  const id = game === 'party-pit' ? 'hub' : game;
  return `<img class="logo-img" src="${ROOT}${id}/art/hero.webp" alt="" width="700" height="700" decoding="async" draggable="false">`;
}
