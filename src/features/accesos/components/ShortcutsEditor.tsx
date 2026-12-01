import React, { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowDown, ArrowUp, Loader2, Plus, X } from 'lucide-react';
import { ModalFrame } from '@/components/motion/ModalFrame';
import { Button } from '@/components/ui/Button';
import { NAV_ICONS } from '@/components/layout/navIcons';
import type { NavItem, RouteId } from '@/types';
import { MAX_SHORTCUTS, moveShortcut, selectableItems, toggleShortcut } from '../shortcutsLogic';

interface ShortcutsEditorProps {
  isOpen: boolean;
  onClose: () => void;
  /** Módulos que la persona ve en su menú. */
  available: NavItem[];
  /** Accesos que se muestran ahora (los propios o los del tipo de negocio). */
  current: RouteId[];
  /** Guarda la lista elegida; una lista vacía vuelve a los accesos por defecto. */
  onSave: (ids: RouteId[]) => Promise<{ ok: true } | { ok: false; message: string }>;
}

const ItemIcon: React.FC<{ item: NavItem }> = ({ item }) => {
  const Icon = NAV_ICONS[item.iconName];
  return Icon ? <Icon size={15} className="text-primary shrink-0" /> : null;
};

const EditorBody: React.FC<Omit<ShortcutsEditorProps, 'isOpen'>> = ({ onClose, available, current, onSave }) => {
  const [chosen, setChosen] = useState<RouteId[]>(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = selectableItems(available);
  const byId = new Map(items.map((i) => [i.id, i]));
  const rest = items.filter((i) => !chosen.includes(i.id));
  const full = chosen.length >= MAX_SHORTCUTS;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const save = async (ids: RouteId[]) => {
    setSaving(true);
    setError(null);
    const result = await onSave(ids);
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.message);
  };

  return (
    <ModalFrame ariaLabel="Personalizar accesos rápidos" onBackdropClick={() => !saving && onClose()} panelClassName="max-w-lg">
      <div className="p-4 px-6 border-b border-border bg-surface-2/50">
        <h2 className="text-base font-bold text-text-primary">Tus accesos rápidos</h2>
        <p className="text-xs text-text-muted">Elegí hasta {MAX_SHORTCUTS} módulos y ordenalos como quieras. Solo ves los que tenés habilitados.</p>
      </div>

      <div className="p-6 space-y-4 min-h-0 flex-1 overflow-y-auto">
        <section aria-label="Accesos elegidos" className="space-y-1.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">En el Dashboard ({chosen.length} de {MAX_SHORTCUTS})</h3>
          {chosen.length === 0 && <p className="text-xs text-text-muted">Ninguno elegido: se van a mostrar los habituales de tu tipo de negocio.</p>}
          {chosen.map((id, index) => {
            const item = byId.get(id);
            if (!item) return null;
            return (
              <div key={id} className="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 py-1.5">
                <ItemIcon item={item} />
                <span className="flex-1 text-xs font-semibold text-text-primary">{item.label}</span>
                <button type="button" aria-label={`Subir ${item.label}`} disabled={saving || index === 0} onClick={() => setChosen((c) => moveShortcut(c, id, 'up'))}
                  className="p-1 rounded text-text-muted hover:text-text-primary disabled:opacity-30"><ArrowUp size={14} /></button>
                <button type="button" aria-label={`Bajar ${item.label}`} disabled={saving || index === chosen.length - 1} onClick={() => setChosen((c) => moveShortcut(c, id, 'down'))}
                  className="p-1 rounded text-text-muted hover:text-text-primary disabled:opacity-30"><ArrowDown size={14} /></button>
                <button type="button" aria-label={`Quitar ${item.label}`} disabled={saving} onClick={() => setChosen((c) => toggleShortcut(c, id))}
                  className="p-1 rounded text-text-muted hover:text-danger"><X size={14} /></button>
              </div>
            );
          })}
        </section>

        <section aria-label="Módulos para agregar" className="space-y-1.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Agregar</h3>
          {full && <p className="text-xs text-text-muted">Llegaste al máximo de {MAX_SHORTCUTS}. Quitá uno para agregar otro.</p>}
          <div className="flex flex-wrap gap-1.5">
            {rest.map((item) => (
              <button key={item.id} type="button" disabled={saving || full} onClick={() => setChosen((c) => toggleShortcut(c, item.id))}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-surface-2 text-xs text-text-secondary hover:text-text-primary hover:border-border-active disabled:opacity-40">
                <Plus size={12} />{item.label}
              </button>
            ))}
          </div>
        </section>

        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </div>

      <div className="p-4 px-6 border-t border-border bg-surface-2/40 flex items-center justify-between gap-2.5">
        <Button variant="ghost" size="sm" disabled={saving} onClick={() => void save([])}>Restablecer</Button>
        <div className="flex gap-2.5">
          <Button variant="secondary" size="sm" disabled={saving} onClick={onClose}>Cancelar</Button>
          <Button variant="primary" size="sm" disabled={saving || chosen.length === 0} onClick={() => void save(chosen)} className="gap-1.5">
            {saving && <Loader2 size={14} className="animate-spin" />}<span>Guardar</span>
          </Button>
        </div>
      </div>
    </ModalFrame>
  );
};

export const ShortcutsEditor: React.FC<ShortcutsEditorProps> = ({ isOpen, ...rest }) => (
  <AnimatePresence>{isOpen && <EditorBody {...rest} />}</AnimatePresence>
);
