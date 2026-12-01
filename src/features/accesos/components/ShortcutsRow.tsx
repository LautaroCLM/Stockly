import React, { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { NAV_ICONS } from '@/components/layout/navIcons';
import type { NavItem, RouteId } from '@/types';
import { toBusinessType } from '@/features/companies/businessTypes';
import type { ShortcutsState } from '../hooks/useShortcuts';
import { resolveShortcuts, selectableItems } from '../shortcutsLogic';
import { ShortcutsEditor } from './ShortcutsEditor';

interface ShortcutsRowProps {
  /** Módulos que la persona ve en su menú (permisos y ocultos ya aplicados). */
  available: NavItem[];
  businessType: unknown;
  shortcuts: ShortcutsState;
  onNavigate: (route: RouteId) => void;
}

/** Fila de accesos rápidos del Dashboard: botones a los módulos que más usa la persona. */
export const ShortcutsRow: React.FC<ShortcutsRowProps> = ({ available, businessType, shortcuts, onNavigate }) => {
  const [editing, setEditing] = useState(false);
  const items = useMemo(
    () => resolveShortcuts(shortcuts.stored, available, toBusinessType(businessType)),
    [shortcuts.stored, available, businessType]
  );
  if (selectableItems(available).length === 0) return null;

  return (
    <section aria-label="Accesos rápidos" className="flex flex-wrap items-center gap-2">
      {items.map((item) => {
        const Icon = NAV_ICONS[item.iconName];
        return (
          <button key={item.id} type="button" onClick={() => onNavigate(item.id)}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:text-text-primary hover:border-border-active hover:bg-surface-2 transition-colors">
            {Icon && <Icon size={15} className="text-primary" />}{item.label}
          </button>
        );
      })}
      <button type="button" onClick={() => setEditing(true)} aria-label="Personalizar accesos rápidos" title="Personalizar accesos rápidos"
        className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl text-[11px] text-text-muted hover:text-text-primary">
        <SlidersHorizontal size={13} /><span className="hidden sm:inline">Personalizar</span>
      </button>
      <ShortcutsEditor isOpen={editing} onClose={() => setEditing(false)} available={available}
        current={items.map((i) => i.id)} onSave={(ids) => shortcuts.save(ids)} />
    </section>
  );
};
