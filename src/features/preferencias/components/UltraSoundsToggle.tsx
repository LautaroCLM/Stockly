import React, { useSyncExternalStore } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { playUiSound } from '@/lib/sounds/ui';
import { readSoundsEnabled, subscribeToSounds, writeSoundsEnabled } from '@/lib/sounds/uiSoundSettings';

/** Interruptor de los sonidos del modo ultra, con un botón para escucharlos antes de decidir. */
export const UltraSoundsToggle: React.FC = () => {
  const enabled = useSyncExternalStore(subscribeToSounds, readSoundsEnabled);
  const Icon = enabled ? Volume2 : VolumeX;

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 p-2.5">
      <Icon size={16} className={enabled ? 'text-primary' : 'text-text-muted'} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-text-primary">Sonidos al presionar</p>
        <p className="text-[11px] text-text-muted">Un "tic" suave en cada botón. Solo en modo ultra.</p>
      </div>
      <button type="button" data-sound="none" onClick={() => playUiSound('success', { force: true })}
        className="text-[11px] font-medium text-text-secondary hover:text-text-primary px-2 py-1 rounded-md hover:bg-surface">
        Probar
      </button>
      <button type="button" role="switch" aria-checked={enabled} aria-label="Sonidos al presionar"
        onClick={() => writeSoundsEnabled(!enabled)}
        className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${enabled ? 'bg-primary' : 'bg-border'}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ease-out ${enabled ? 'translate-x-4' : ''}`} />
      </button>
    </div>
  );
};
