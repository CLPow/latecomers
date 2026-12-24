export function mark(id, q, a) {
  let h = 2166136261;
  for (const c of `${id}/${q}/${a}/velvet`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}
