import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { LogOut, SlidersHorizontal } from 'lucide-react';
import { popoverVariants } from '@/lib/motion';
import { CIRCLE } from './headerChip';
import { displayNameFor, initialsFor } from './userIdentity';

interface HeaderProfileMenuProps {
  userName?: string;
  userEmail?: string;
  isPreferencesActive: boolean;
  onOpenPreferences: () => void;
  onSignOut?: () => void;
}

const item = 'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-left transition-colors';

/** Círculo del perfil arriba a la derecha: muestra quién usa la app y abre sus preferencias o el cierre de sesión. */
export const HeaderProfileMenu: React.FC<HeaderProfileMenuProps> = ({
  userName, userEmail, isPreferencesActive, onOpenPreferences, onSignOut,
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const displayName = displayNameFor(userName, userEmail);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        aria-label={`Perfil: ${displayName}`} title={userEmail ? `${displayName} · ${userEmail}` : displayName}
        className={`${CIRCLE} !p-0.5`}>
        <span className="w-full h-full rounded-full bg-gradient-to-tr from-primary/40 to-surface-3 flex items-center justify-center text-xs font-bold text-text-primary">
          {initialsFor(displayName)}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <m.div role="menu" aria-label="Perfil" variants={popoverVariants} initial="hidden" animate="visible" exit="exit"
            className="glass-panel absolute right-0 mt-2 w-64 bg-surface border border-border rounded-2xl shadow-2xl shadow-black/50 z-50 overflow-hidden origin-top-right">
            <div className="px-4 py-3 border-b border-border">
              <p className="text-sm font-semibold text-text-primary truncate">{displayName}</p>
              <p className="text-[11px] text-text-muted truncate">{userEmail || 'Sesión activa'}</p>
            </div>
            <div className="p-1.5">
              <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenPreferences(); }}
                className={`${item} ${isPreferencesActive ? 'text-primary bg-primary/10' : 'text-text-secondary hover:text-text-primary hover:bg-surface-2'}`}>
                <SlidersHorizontal size={15} /> Mis preferencias
              </button>
              {onSignOut && (
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onSignOut(); }}
                  className={`${item} text-text-secondary hover:text-danger hover:bg-surface-2`}>
                  <LogOut size={15} /> Cerrar sesión
                </button>
              )}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
