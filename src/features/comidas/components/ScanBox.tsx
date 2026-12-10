import React, { forwardRef, useState } from 'react';
import { ScanBarcode } from 'lucide-react';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';

interface Props {
  /** Busca lo leído y lo suma al pedido. Devuelve un mensaje si no se pudo, o null si se agregó. */
  onScan: (text: string) => string | null;
}

/**
 * Campo del lector de códigos: el lector "escribe" el código y manda Enter. También sirve para
 * tipear un SKU o un nombre exacto. Si se agregó, se limpia y queda listo para el siguiente.
 */
export const ScanBox = forwardRef<HTMLInputElement, Props>(({ onScan }, ref) => {
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim() === '') return;
    const error = onScan(value);
    setMessage(error);
    if (!error) setValue('');
  };

  return (
    <form onSubmit={submit} className="space-y-1.5">
      <label className="relative block">
        <ScanBarcode size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" aria-hidden />
        <input ref={ref} type="text" value={value} autoComplete="off" spellCheck={false} maxLength={120}
          onChange={(e) => { setValue(e.target.value); if (message) setMessage(null); }}
          placeholder="Escaneá el código o escribí el SKU y apretá Enter" aria-label="Código de barras o SKU"
          aria-invalid={message !== null} className={`${CASH_FIELD_CLASS} pl-9`} />
      </label>
      {message && <p role="alert" className="text-xs text-danger">{message}</p>}
    </form>
  );
});
ScanBox.displayName = 'ScanBox';
