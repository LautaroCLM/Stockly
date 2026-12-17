import React from 'react';
import { Loader2, WifiOff, Zap, AlertTriangle } from 'lucide-react';
import { useConnectionStatus } from '@/features/realtime/hooks/useConnectionStatus';
import type { ConnectionStatus } from '@/features/realtime/connectionStatus';
import { CHIP } from './headerChip';

const STATUS_META: Record<
  ConnectionStatus,
  { label: string; title: string; className: string; icon: React.ReactNode }
> = {
  online: {
    label: 'En línea',
    title: 'Conectado: los cambios de otros usuarios aparecen al instante.',
    className: 'text-text-muted',
    icon: <Zap size={14} className="text-emerald-400" />,
  },
  connecting: {
    label: 'Conectando…',
    title: 'Estableciendo la conexión en vivo con el servidor.',
    className: 'text-text-muted',
    icon: <Loader2 size={14} className="animate-spin text-primary" />,
  },
  degraded: {
    label: 'Sin actualización en vivo',
    title: 'Hay internet, pero la conexión en vivo falló. Los datos se actualizan al volver a la pestaña o con "Actualizar".',
    className: 'text-warning',
    icon: <AlertTriangle size={12} className="text-warning" />,
  },
  offline: {
    label: 'Sin conexión',
    title: 'No hay internet. Las operaciones no se pueden guardar hasta recuperar la conexión.',
    className: 'text-danger',
    icon: <WifiOff size={12} className="text-danger" />,
  },
};

/**
 * Indicador del encabezado con el estado real de la conexión. Con todo bien es un círculo con el
 * rayito (el detalle está en el tooltip); si hay un problema se estira a pastilla con el texto.
 */
export const ConnectionBadge: React.FC = () => {
  const status = useConnectionStatus();
  const meta = STATUS_META[status];
  const quiet = status === 'online' || status === 'connecting';

  return (
    <div
      role="status"
      title={meta.title}
      aria-label={meta.label}
      className={`${CHIP} h-10 rounded-full flex items-center justify-center gap-2 text-[11px] shrink-0 ${
        quiet ? 'w-10' : 'px-3.5'
      } ${meta.className}`}
    >
      {meta.icon}
      {!quiet && <span>{meta.label}</span>}
    </div>
  );
};
