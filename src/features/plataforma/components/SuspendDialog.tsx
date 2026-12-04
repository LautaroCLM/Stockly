import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { PlatformDialog } from './PlatformDialog';

export interface SuspendTarget {
  kind: 'company' | 'user';
  id: string;
  name: string;
  /** true = suspender; false = reactivar. */
  suspend: boolean;
}

interface SuspendDialogProps {
  target: SuspendTarget;
  onClose: () => void;
  onConfirm: (target: SuspendTarget, reason: string) => Promise<string | null>;
}

const CONFIRM_WORD = 'SUSPENDER';

/** Confirmación de baja (suspensión) o reactivación de una empresa o un usuario. */
export const SuspendDialog: React.FC<SuspendDialogProps> = ({ target, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [typed, setTyped] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isCompany = target.kind === 'company';

  const submit = async () => {
    if (target.suspend && typed.trim().toUpperCase() !== CONFIRM_WORD) {
      setError(`Escribí ${CONFIRM_WORD} para confirmar.`);
      return;
    }
    setIsBusy(true);
    setError(null);
    const failure = await onConfirm(target, reason.trim());
    setIsBusy(false);
    if (failure) setError(failure);
    else onClose();
  };

  const title = target.suspend
    ? isCompany ? 'Suspender empresa' : 'Suspender usuario'
    : isCompany ? 'Reactivar empresa' : 'Reactivar usuario';

  return (
    <PlatformDialog
      title={title}
      subtitle={target.name}
      onClose={onClose}
      isBusy={isBusy}
      error={error}
      confirmLabel={target.suspend ? 'Suspender' : 'Reactivar'}
      confirmVariant={target.suspend ? 'danger' : 'primary'}
      onConfirm={() => void submit()}
    >
      {target.suspend ? (
        <>
          <div className="flex gap-2.5 text-xs text-text-secondary bg-danger/10 border border-danger/20 rounded-lg p-3">
            <AlertTriangle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
            <p>
              {isCompany
                ? 'Nadie de la empresa va a poder entrar ni operar hasta que la reactives. Los datos no se borran.'
                : 'La persona va a ver un cartel de cuenta suspendida y no va a poder usar ninguna empresa hasta que la reactives. Sus datos no se borran.'}
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-text-secondary">Motivo (opcional, queda en la auditoría)</span>
            <textarea
              value={reason}
              maxLength={300}
              onChange={(event) => setReason(event.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-surface-2 border border-border text-text-primary min-h-[64px]"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-text-secondary">Escribí {CONFIRM_WORD} para confirmar</span>
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-surface-2 border border-border text-text-primary"
              autoComplete="off"
            />
          </label>
        </>
      ) : (
        <p className="text-xs text-text-secondary">
          {isCompany
            ? 'La empresa vuelve a tener acceso (si su mensualidad está al día o es exenta).'
            : 'La persona vuelve a tener acceso a sus empresas.'}
        </p>
      )}
    </PlatformDialog>
  );
};
