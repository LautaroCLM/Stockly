/** Lado más largo de un fondo propio: alcanza para pantallas Full HD y pesa unos 200 KB en WebP. */
export const MAX_SIDE = 1920;
/** Archivos más grandes que esto se rechazan antes de abrirlos (una foto de celular pesa 3 a 12 MB). */
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Medidas para que el lado más largo no pase de `max`, sin agrandar nunca la imagen. */
export function fitWithin(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export class BackgroundImageError extends Error {}

/**
 * Convierte la imagen elegida en un WebP liviano (máx. 1920 px), todo dentro del navegador:
 * la foto original no sale del equipo ni se sube a ningún lado.
 */
export async function resizeImageFile(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new BackgroundImageError('El archivo elegido no es una imagen.');
  if (file.size > MAX_INPUT_BYTES) throw new BackgroundImageError('La imagen es demasiado grande (máximo 25 MB).');

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new BackgroundImageError('No se pudo abrir la imagen. Probá con un JPG, PNG o WebP.');
  }
  const size = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new BackgroundImageError('El navegador no pudo procesar la imagen.');
  ctx.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
  if (!blob) throw new BackgroundImageError('El navegador no pudo procesar la imagen.');
  return blob;
}
