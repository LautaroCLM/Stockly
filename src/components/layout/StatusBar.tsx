import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Wifi, WifiOff } from 'lucide-react';
import { useConnectionStatus } from '@/features/realtime/hooks/useConnectionStatus';
import type { ConnectionStatus } from '@/features/realtime/connectionStatus';
import { CHIP } from './headerChip';

const CLOCK_REFRESH_MS = 10_000;

const timeFormat = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
const dateFormat = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });

/** "lunes 30 de noviembre" con la primera letra en mayúscula. */
export const formatStatusDate = (date: Date): string => {
  const text = dateFormat.format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const CONNECTION: Record<ConnectionStatus, { label: string; className: string; icon: React.ReactNode }> = {
  online: { label: 'Conectado', className: 'text-emerald-400', icon: <Wifi size={14} /> },
  connecting: { label: 'Conectando…', className: 'text-text-muted', icon: <Loader2 size={14} className="animate-spin" /> },
  degraded: { label: 'Sin actualización en vivo', className: 'text-warning', icon: <AlertTriangle size={14} /> },
  offline: { label: 'Sin conexión', className: 'text-danger', icon: <WifiOff size={14} /> },
};

const PILL = `${CHIP} h-9 px-3.5 rounded-full flex items-center gap-1.5 pointer-events-auto`;

/**
 * Solo en pantalla completa (F11): estado de la conexión abajo a la izquierda y fecha y hora abajo a
 * la derecha, en pastillas flotantes como las del encabezado. Va al pie de la columna del contenido
 * (pegada abajo al bajar la página), así no pisa el menú lateral ni la isla.
 */
export const StatusBar: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  const status = useConnectionStatus();
  const connection = CONNECTION[status];

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), CLOCK_REFRESH_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div role="status" aria-label="Barra de estado"
      className="sticky bottom-3 z-30 mt-auto px-4 lg:px-6 pb-3 flex items-center justify-between gap-3 text-small select-none pointer-events-none">
      <span className={`${PILL} font-medium ${connection.className}`}>{connection.icon}{connection.label}</span>
      <span className={`${PILL} gap-3 tabular-nums text-text-secondary`}>
        <span>{formatStatusDate(now)}</span>
        <time dateTime={now.toISOString()} className="font-semibold text-text-primary">{timeFormat.format(now)}</time>
      </span>
    </div>
  );
};
