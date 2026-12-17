import React, { useSyncExternalStore } from 'react';
import { Minus, Plus, RotateCcw, Type } from 'lucide-react';
import {
  DEFAULT_UI_SCALE, UI_SCALE_STEPS, readUiScale, stepUiScale, subscribeToUiScale, writeUiScale,
} from '@/lib/uiScale/uiScale';

const STEP_BUTTON =
  'w-10 h-10 rounded-full border border-border bg-surface-2 flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-primary/50 disabled:opacity-40 disabled:pointer-events-none transition-colors';

/** Tamaño de la interfaz en este equipo: agranda textos y botones para leer mejor (como el zoom del navegador). */
export const UiScaleCard: React.FC = () => {
  const scale = useSyncExternalStore(subscribeToUiScale, readUiScale);
  const isMin = scale === UI_SCALE_STEPS[0];
  const isMax = scale === UI_SCALE_STEPS[UI_SCALE_STEPS.length - 1];

  return (
    <section className="space-y-1.5" aria-label="Accesibilidad">
      <h2 className="px-1 text-tiny font-semibold tracking-wider uppercase text-text-muted">Accesibilidad · solo en este equipo</h2>
      <div className="rounded-xl border border-border bg-surface p-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex items-start gap-3 flex-1 min-w-[14rem]">
          <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-primary/10 border-primary/25 text-primary"><Type size={16} /></span>
          <div className="min-w-0">
            <p className="text-sm text-text-primary">Tamaño de la interfaz</p>
            <p className="text-small text-text-muted">
              Agranda o achica textos, botones y tarjetas para leer más cómodo. El cambio se ve al instante.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Tamaño de la interfaz">
          <button type="button" className={STEP_BUTTON} onClick={() => writeUiScale(stepUiScale(scale, -1))} disabled={isMin}
            aria-label="Achicar la interfaz" title="Achicar">
            <Minus size={16} />
          </button>
          <output aria-live="polite" className="w-16 text-center text-lg font-bold tabular-nums text-text-primary">{scale}%</output>
          <button type="button" className={STEP_BUTTON} onClick={() => writeUiScale(stepUiScale(scale, 1))} disabled={isMax}
            aria-label="Agrandar la interfaz" title="Agrandar">
            <Plus size={16} />
          </button>
          {scale !== DEFAULT_UI_SCALE && (
            <button type="button" onClick={() => writeUiScale(DEFAULT_UI_SCALE)}
              className="ml-1 flex items-center gap-1 text-small text-text-muted hover:text-text-primary">
              <RotateCcw size={12} /> 100%
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
