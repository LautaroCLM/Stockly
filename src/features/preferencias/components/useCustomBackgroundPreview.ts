import { useCallback, useEffect, useState } from 'react';
import { loadCustomImage } from '@/lib/background/customImageStore';

/** Vista previa de la imagen propia guardada en este equipo (o null si no hay). `refresh` la vuelve a leer. */
export function useCustomBackgroundPreview(): { preview: string | null; refresh: () => void } {
  const [blob, setBlob] = useState<Blob | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    void loadCustomImage().then((b) => alive && setBlob(b));
    return () => { alive = false; };
  }, [version]);

  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    const url = blob ? URL.createObjectURL(blob) : null;
    setPreview(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [blob]);

  return { preview, refresh: useCallback(() => setVersion((v) => v + 1), []) };
}
