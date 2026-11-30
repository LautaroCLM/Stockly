import { useCallback, useState } from 'react';
import { useToast } from '@/components/feedback/ToastProvider';
import type { NavSection, RouteId } from '@/types';
import { moveRoute, moveSection, type Direction } from '../menuOrder';
import type { MenuOrderState } from './useMenuOrder';

/** Subir y bajar grupos y módulos del menú, con aviso de confirmación y Deshacer. */
export function useMenuReorder(menuOrder: MenuOrderState, sections: readonly NavSection[]) {
  const { notify } = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const { order, save } = menuOrder;

  const apply = useCallback(async (next: string[] | null, message: string) => {
    if (!next) return;
    const previous = order;
    setIsBusy(true);
    const result = await save(next);
    setIsBusy(false);
    if (!result.ok) {
      notify({ message: result.message, tone: 'error' });
      return;
    }
    notify({ message, undo: { run: () => save(previous) } });
  }, [order, save, notify]);

  const moveRouteBy = useCallback((route: RouteId, direction: Direction) => {
    const label = sections.flatMap((s) => s.items).find((i) => i.id === route)?.label ?? 'El módulo';
    return apply(moveRoute(sections, route, direction), `${label} ${direction === 'up' ? 'subió' : 'bajó'} en tu menú`);
  }, [sections, apply]);

  const moveSectionBy = useCallback((title: string, direction: Direction) => {
    return apply(moveSection(sections, title, direction), `${title} ${direction === 'up' ? 'subió' : 'bajó'} en tu menú`);
  }, [sections, apply]);

  const reset = useCallback(() => apply([], 'Volviste al orden original del menú'), [apply]);

  return { moveRoute: moveRouteBy, moveSection: moveSectionBy, reset, isBusy };
}
