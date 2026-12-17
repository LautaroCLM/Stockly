import { useEffect, useRef } from 'react';
import { playUiSound, type UiSound } from '@/lib/sounds/ui';
import type { Toast } from './toastQueue';

const TONE_SOUND: Record<Toast['tone'], UiSound | null> = {
  success: 'success',
  error: 'error',
  info: null,
};

/** Sonido del aviso más nuevo que todavía no sonó (uno solo, aunque lleguen varios juntos). */
export function soundForNewToasts(toasts: Pick<Toast, 'id' | 'tone'>[], heard: ReadonlySet<number>): UiSound | null {
  const fresh = toasts.filter((t) => !heard.has(t.id));
  const latest = fresh[fresh.length - 1];
  return latest ? TONE_SOUND[latest.tone] : null;
}

/** En modo ultra, cada aviso nuevo suena según salió bien o mal (los informativos no suenan). */
export function useToastSounds(toasts: Toast[]): void {
  const heard = useRef(new Set<number>());
  useEffect(() => {
    const sound = soundForNewToasts(toasts, heard.current);
    heard.current = new Set(toasts.map((t) => t.id));
    if (sound) playUiSound(sound);
  }, [toasts]);
}
