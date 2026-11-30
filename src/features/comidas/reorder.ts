export type Direction = 'up' | 'down';

/** Lista de ids con `id` un lugar más arriba o abajo. Devuelve null si ya está en el borde (o no está). */
export function moveId(ids: readonly string[], id: string, direction: Direction): string[] | null {
  const from = ids.indexOf(id);
  const to = direction === 'up' ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return null;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
