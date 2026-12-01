import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import { buildWorkbook, saveXlsxBlob } from '@/features/inventario/excel/excelIO';
import { buildBackupSheets } from './backupFetchers';
import { BACKUP_OPTIONS, backupFileName, type BackupOptionId, type BackupPeriod } from './backupOptions';

export type BackupState =
  | { status: 'idle' }
  | { status: 'running'; done: number; total: number; label: string }
  | { status: 'done'; message: string }
  | { status: 'error'; message: string };

const labelOf = (id: string) => BACKUP_OPTIONS.find((o) => o.id === id)?.label ?? id;

/** Arma el respaldo en esta PC (lee con los permisos del administrador), lo guarda como Excel y deja constancia en la auditoría. */
export function useBackup(companyId: string, companyName: string) {
  const [state, setState] = useState<BackupState>({ status: 'idle' });

  const run = useCallback(async (selected: readonly BackupOptionId[], period: BackupPeriod) => {
    if (selected.length === 0) return;
    setState({ status: 'running', done: 0, total: selected.length, label: 'Preparando…' });
    try {
      const sheets = await buildBackupSheets(companyId, selected, period, (done, total, id) =>
        setState({ status: 'running', done, total, label: id === 'listo' ? 'Armando el archivo…' : `Leyendo ${labelOf(id).toLowerCase()}…` }));
      const blob = await buildWorkbook(sheets);
      const outcome = await saveXlsxBlob(blob, backupFileName(companyName));
      if (outcome === 'cancelled') {
        setState({ status: 'idle' });
        return;
      }
      // La constancia es parte del respaldo: si no se pudo registrar, se avisa (el archivo ya se guardó)
      const { error } = await supabase.rpc('log_backup_download', { p_company_id: companyId, p_sheets: [...selected], p_period: period });
      const rows = sheets.reduce((sum, s) => sum + s.table.rows.length, 0);
      const base = `Respaldo guardado: ${sheets.length} hojas y ${rows.toLocaleString('es-AR')} filas.`;
      setState({ status: 'done', message: error ? `${base} No se pudo dejar constancia en la auditoría.` : base });
    } catch (err) {
      setState({ status: 'error', message: toUserMessage(err, 'No se pudo armar el respaldo.') });
    }
  }, [companyId, companyName]);

  return { state, run, reset: () => setState({ status: 'idle' }) };
}
