import { useEffect, useState } from 'react';

/** Imagen del QR de ARCA (data URL) para la dirección dada; null mientras se genera o si no hay. */
export function useArcaQr(qrUrl: string | null, width = 180): string | null {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    if (!qrUrl) return setQr(null);
    let alive = true;
    // La librería del QR se baja recién cuando hace falta (solo al mostrar una factura)
    import('qrcode')
      .then(({ default: QRCode }) => QRCode.toDataURL(qrUrl, { margin: 1, width, errorCorrectionLevel: 'M' }))
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(null));
    return () => { alive = false; };
  }, [qrUrl, width]);
  return qr;
}
