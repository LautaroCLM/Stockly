import React from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface PlatformDialogProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  isBusy: boolean;
  error: string | null;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  onConfirm?: () => void;
  children: React.ReactNode;
}

/** Ventana de los diálogos del panel de plataforma. */
export const PlatformDialog: React.FC<PlatformDialogProps> = ({
  title, subtitle, onClose, isBusy, error, confirmLabel, confirmVariant = 'primary', onConfirm, children,
}) =>
  createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="fixed inset-0 -z-10" onClick={() => !isBusy && onClose()} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="platform-dialog-title"
        className="relative w-full max-w-md bg-surface border border-border rounded-2xl shadow-2xl flex flex-col max-h-[calc(100dvh-1.5rem)] my-auto overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-border flex items-start justify-between gap-3 bg-surface-2/40">
          <div className="min-w-0">
            <h3 id="platform-dialog-title" className="text-sm font-bold text-text-primary">{title}</h3>
            {subtitle && <p className="text-xs text-text-muted truncate">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} disabled={isBusy} aria-label="Cerrar">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {children}
          {error && (
            <p role="alert" className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>
        {onConfirm && (
          <div className="p-4 sm:p-5 border-t border-border flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={isBusy}>Cancelar</Button>
            <Button variant={confirmVariant} onClick={onConfirm} disabled={isBusy}>
              {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              {confirmLabel ?? 'Confirmar'}
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
