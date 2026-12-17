import React from 'react';
import { WifiOff, AlertTriangle } from 'lucide-react';
import { useConnectionStatus } from '@/features/realtime/hooks/useConnectionStatus';
import type { ConnectionStatus } from '@/features/realtime/connectionStatus';
import { CHIP } from './headerChip';

const STATUS_META: Record<
  Exclude<ConnectionStatus, 'online' | 'connecting'>,
  { label: string; title: string; className: string; icon: React.ReactNode }
> = {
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
 * Aviso del encabezado cuando la conexión falla. Con todo bien no se muestra nada (el estado
 * "Conectado" está en la barra de abajo de la pantalla completa, F11): solo aparece si hay un
 * problema, porque sin conexión las operaciones no se pueden guardar.
 */
export const ConnectionBadge: React.FC = () => {
  const status = useConnectionStatus();
  if (status === 'online' || status === 'connecting') return null;
  const meta = STATUS_META[status];

  return (
    <div role="status" title={meta.title}
      className={`${CHIP} h-10 px-3.5 rounded-full flex items-center gap-2 text-[11px] font-medium shrink-0 ${meta.className}`}>
      {meta.icon}
      <span className="hidden sm:inline">{meta.label}</span>
    </div>
  );
};
