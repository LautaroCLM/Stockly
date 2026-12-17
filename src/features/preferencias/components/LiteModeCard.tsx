import React, { useSyncExternalStore } from 'react';
import { Gauge } from 'lucide-react';
import { UltraSoundsToggle } from './UltraSoundsToggle';
import { BackgroundPicker } from './BackgroundPicker';
import {
  isLiteActive, isWeakDevice, readDeviceInfo, readLiteSetting, subscribeToLiteMode, writeLiteSetting, type LiteSetting,
} from '@/lib/liteMode';

const OPTIONS: { value: LiteSetting; label: string; help: string }[] = [
  { value: 'auto', label: 'Automático', help: 'Se activa solo en equipos con poca memoria o procesador.' },
  { value: 'on', label: 'Siempre liviano', help: 'Sin desenfoques, sombras ni animaciones.' },
  { value: 'off', label: 'Normal', help: 'Todos los efectos visuales.' },
  { value: 'ultra', label: 'Ultra', help: 'Animaciones elásticas y sonidos suaves al presionar.' },
];

/** Efectos visuales de este equipo: liviano para equipos viejos, normal, o ultra con animaciones y sonidos. */
export const LiteModeCard: React.FC = () => {
  const setting = useSyncExternalStore(subscribeToLiteMode, readLiteSetting);
  const weak = isWeakDevice(readDeviceInfo());
  const active = isLiteActive(setting, weak);

  return (
    <section className="space-y-1.5" aria-label="Rendimiento">
      <h2 className="px-1 text-[10px] font-semibold tracking-wider uppercase text-text-muted">Rendimiento · solo en este equipo</h2>
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div className="flex items-start gap-3">
          <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-primary/10 border-primary/25 text-primary"><Gauge size={16} /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-text-primary">Efectos visuales</p>
            <p className="text-[11px] text-text-muted">
              Si la app va lenta en este equipo, elegí liviano: quita desenfoques, sombras y animaciones.
              El modo liviano ahora está <strong className="text-text-secondary">{active ? 'activado' : 'desactivado'}</strong>
              {setting === 'auto' && (weak ? ' (este equipo se detectó como justo de recursos).' : ' (este equipo anda bien con todos los efectos).')}
            </p>
          </div>
        </div>
        <div role="radiogroup" aria-label="Efectos visuales" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {OPTIONS.map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={setting === o.value} onClick={() => writeLiteSetting(o.value)}
              className={`text-left rounded-lg border p-2.5 transition-colors ${setting === o.value ? 'border-primary bg-primary/10' : 'border-border bg-surface-2 hover:border-primary/50'}`}>
              <span className="block text-xs font-semibold text-text-primary">{o.label}</span>
              <span className="block text-[11px] text-text-muted leading-snug">{o.help}</span>
            </button>
          ))}
        </div>
        {setting === 'ultra' && (
          <>
            <UltraSoundsToggle />
            <BackgroundPicker />
          </>
        )}
      </div>
    </section>
  );
};
