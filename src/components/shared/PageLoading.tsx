import React from 'react';
import { Loader2 } from 'lucide-react';

/** Mientras se descarga una pantalla que todavía no se abrió (suele durar una fracción de segundo). */
export const PageLoading: React.FC = () => (
  <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-24 text-sm text-text-muted">
    <Loader2 size={16} className="animate-spin" />
    <span>Cargando…</span>
  </div>
);
