import React, { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Wifi, WifiOff } from 'lucide-react';
import { useConnectionStatus } from '@/features/realtime/hooks/useConnectionStatus';
import type { ConnectionStatus } from '@/features/realtime/connectionStatus';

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

/** Barra fina de abajo, solo en pantalla completa: fecha, hora y estado de la conexión (como la barra de Windows). */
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
      className="fixed bottom-0 inset-x-0 z-30 h-7 px-4 flex items-center justify-between gap-4 bg-surface border-t border-border text-[11px] text-text-secondary select-none">
      <span className={`flex items-center gap-1.5 font-medium ${connection.className}`}>{connection.icon}{connection.label}</span>
      <span className="flex items-center gap-3 tabular-nums">
        <span>{formatStatusDate(now)}</span>
        <time dateTime={now.toISOString()} className="font-semibold text-text-primary">{timeFormat.format(now)}</time>
      </span>
    </div>
  );
};
