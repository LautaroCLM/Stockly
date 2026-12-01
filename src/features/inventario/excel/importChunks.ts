/** Productos por tanda: la base tarda más que proporcionalmente con tandas grandes, y pasados ~8 s corta la operación. */
export const IMPORT_CHUNK_SIZE = 500;

/** Parte la lista en tandas del tamaño pedido, conservando el orden. */
export function splitIntoChunks<T>(items: readonly T[], size: number = IMPORT_CHUNK_SIZE): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

/**
 * Clave de reintento de una tanda, derivada de la clave del archivo: los últimos 8 dígitos del UUID pasan a ser
 * el número de tanda. Mismo archivo y misma tanda dan la misma clave, así un reintento no suma el stock dos veces.
 */
export function chunkIdempotencyKey(baseKey: string, index: number): string {
  const suffix = index.toString(16).padStart(8, '0');
  return `${baseKey.slice(0, baseKey.length - 8)}${suffix}`;
}
