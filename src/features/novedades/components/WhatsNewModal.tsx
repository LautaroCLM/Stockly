import React, { useEffect } from 'react';
import { Bug, Sparkles, TrendingUp, type LucideIcon } from 'lucide-react';
import { ModalFrame } from '@/components/motion/ModalFrame';
import { Button } from '@/components/ui/Button';
import { formatDateShort } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { Release, ReleaseItemKind } from '../types';

const KIND_STYLE: Record<ReleaseItemKind, { icon: LucideIcon; label: string; tone: string }> = {
  new: { icon: Sparkles, label: 'Nuevo', tone: 'bg-primary/15 text-primary' },
  improved: { icon: TrendingUp, label: 'Mejora', tone: 'bg-success/15 text-success' },
  fixed: { icon: Bug, label: 'Arreglo', tone: 'bg-warning/15 text-warning' },
};

const ReleaseSection: React.FC<{ release: Release; showHeading: boolean }> = ({ release, showHeading }) => (
  <section aria-label={release.title} className="space-y-3">
    {showHeading && (
      <div className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-1.5">
        <h3 className="text-sm font-bold text-text-primary">{release.title}</h3>
        <span className="text-[11px] text-text-muted shrink-0">{formatDateShort(release.date)}</span>
      </div>
    )}
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {release.items.map((item) => {
        const style = KIND_STYLE[item.kind];
        const Icon = style.icon;
        return (
          <li key={item.title} className="flex gap-3 rounded-xl border border-border bg-surface-2/60 p-3">
            <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', style.tone)}>
              <Icon size={16} aria-hidden />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-text-primary">
                {item.title}
                <span className="sr-only"> ({style.label})</span>
              </p>
              <p className="text-xs text-text-secondary leading-relaxed">{item.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);

interface WhatsNewModalProps {
  /** Novedades sin ver, de la más nueva a la más vieja. */
  releases: Release[];
  onClose: () => void;
}

/** Cartel grande que aparece una vez, al abrir Stockly ya actualizado. */
export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ releases, onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const [latest] = releases;
  if (!latest) return null;
  const single = releases.length === 1;

  return (
    <ModalFrame ariaLabel="Novedades de Stockly" onBackdropClick={onClose} panelClassName="max-w-3xl">
      <div className="relative px-6 pt-6 pb-5 border-b border-border bg-gradient-to-br from-primary/20 via-surface-2/60 to-surface">
        <div className="flex items-center gap-3">
          <img src="/stockly.png" alt="" className="w-11 h-11 rounded-xl shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">Stockly se actualizó</p>
            <h2 className="text-lg font-bold text-text-primary leading-tight">
              {single ? latest.title : 'Todo lo nuevo desde tu última actualización'}
            </h2>
          </div>
        </div>
        {single && <p className="mt-2 text-xs text-text-muted">Publicado el {formatDateShort(latest.date)}</p>}
      </div>

      <div className="p-6 space-y-6 min-h-0 flex-1 overflow-y-auto">
        {releases.map((r) => <ReleaseSection key={r.id} release={r} showHeading={!single} />)}
      </div>

      <div className="px-6 py-4 border-t border-border bg-surface-2/50 flex items-center justify-between gap-3">
        <p className="text-[11px] text-text-muted">Este aviso aparece una sola vez por actualización.</p>
        <Button variant="primary" size="lg" onClick={onClose} autoFocus>Entendido</Button>
      </div>
    </ModalFrame>
  );
};
