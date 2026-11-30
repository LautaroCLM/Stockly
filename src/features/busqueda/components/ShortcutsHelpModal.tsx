import React, { useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { Keyboard, X } from 'lucide-react';
import { ModalFrame } from '@/components/motion/ModalFrame';
import { SHORTCUT_GROUPS, isHelpKey } from '../shortcutsHelp';

const KEY = 'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1.5 rounded-md border border-border bg-surface-2 text-[11px] font-semibold text-text-primary';

interface Props {
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

/** Ayuda de atajos de teclado: se abre con "?" en cualquier pantalla (fuera de un campo de texto). */
export const ShortcutsHelpModal: React.FC<Props> = ({ isOpen, setOpen }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isHelpKey(e, e.target)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape' && isOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <ModalFrame ariaLabel="Atajos de teclado" onBackdropClick={() => setOpen(false)} panelClassName="max-w-lg">
          <div className="p-4 px-6 border-b border-border flex items-center justify-between bg-surface-2/60">
            <div className="flex items-center gap-2">
              <Keyboard size={18} className="text-primary" />
              <h2 className="text-sm font-bold text-text-primary">Atajos de teclado</h2>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar" className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2">
              <X size={18} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-5">
            {SHORTCUT_GROUPS.map((group) => (
              <section key={group.title} className="space-y-2">
                <h3 className="text-[10px] font-semibold tracking-wider uppercase text-text-muted">{group.title}</h3>
                <ul className="space-y-1.5">
                  {group.items.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-4 text-xs">
                      <span className="text-text-secondary">{item.label}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        {item.keys.map((k, i) => (
                          <React.Fragment key={k}>
                            {i > 0 && <span className="text-text-muted">+</span>}
                            <kbd className={KEY}>{k}</kbd>
                          </React.Fragment>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </ModalFrame>
      )}
    </AnimatePresence>
  );
};
