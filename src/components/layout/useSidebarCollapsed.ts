import { useCallback, useEffect, useState } from 'react';

/** Clave en localStorage: esta PC prefiere el menú lateral contraído (solo íconos). */
export const SIDEBAR_COLLAPSED_KEY = 'stockly.sidebar.collapsed';

const readStored = (): boolean => {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
};

const writeStored = (collapsed: boolean): void => {
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0');
  } catch {
    // Sin almacenamiento no se recuerda la elección; no rompe la app
  }
};

/** ¿La tecla es Ctrl+B (o Cmd+B)? Contrae o expande el menú lateral. */
export const isToggleSidebarKey = (e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>): boolean =>
  (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b';

/**
 * Menú lateral contraído en pantallas grandes. La elección queda guardada en esta PC
 * y Ctrl+B la alterna desde cualquier pantalla.
 */
export function useSidebarCollapsed(): { collapsed: boolean; toggle: () => void } {
  const [collapsed, setCollapsed] = useState(readStored);

  const toggle = useCallback(() => setCollapsed((c) => !c), []);

  useEffect(() => writeStored(collapsed), [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isToggleSidebarKey(e)) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return { collapsed, toggle };
}
