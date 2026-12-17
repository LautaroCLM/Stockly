import { isUltraModeActive } from '@/lib/liteMode';
import { playSound, type SoundSpec } from './engine';
import { readSoundsEnabled } from './uiSoundSettings';

/**
 * Sonidos de la interfaz del modo ultra: tonos senoidales muy cortos (menos de 0,2 s) con un leve
 * descenso de tono, para que se sientan como un "tic" suave y no como un pitido.
 */
export type UiSound = 'tap' | 'nav' | 'toggle' | 'open' | 'success' | 'error';

const UI_SOUNDS: Record<UiSound, SoundSpec> = {
  tap: {
    volume: 0.35,
    voices: [
      { frequency: 1500, glideTo: 1050, start: 0, duration: 0.05, gain: 0.22, type: 'sine', attack: 0.003 },
      { frequency: 3000, glideTo: 2100, start: 0, duration: 0.025, gain: 0.04, type: 'sine', attack: 0.003 },
    ],
  },
  nav: {
    volume: 0.35,
    voices: [
      { frequency: 820, glideTo: 600, start: 0, duration: 0.09, gain: 0.24, type: 'sine', attack: 0.003 },
      { frequency: 1640, glideTo: 1200, start: 0, duration: 0.04, gain: 0.05, type: 'sine', attack: 0.003 },
    ],
  },
  toggle: {
    volume: 0.35,
    voices: [{ frequency: 1250, glideTo: 1150, start: 0, duration: 0.035, gain: 0.18, type: 'sine', attack: 0.003 }],
  },
  // Ventana que se abre: dos tonos cortos que suben, como algo que "aparece"
  open: {
    volume: 0.35,
    voices: [
      { frequency: 520, glideTo: 700, start: 0, duration: 0.08, gain: 0.16, type: 'sine', attack: 0.004 },
      { frequency: 1040, glideTo: 1400, start: 0.03, duration: 0.09, gain: 0.07, type: 'sine', attack: 0.004 },
    ],
  },
  success: {
    volume: 0.35,
    voices: [
      { frequency: 660, start: 0, duration: 0.12, gain: 0.18, type: 'sine', attack: 0.003 },
      { frequency: 990, start: 0.07, duration: 0.16, gain: 0.16, type: 'sine', attack: 0.003 },
    ],
  },
  error: {
    volume: 0.35,
    voices: [
      { frequency: 330, glideTo: 320, start: 0, duration: 0.12, gain: 0.2, type: 'triangle', attack: 0.003 },
      { frequency: 247, glideTo: 240, start: 0.09, duration: 0.16, gain: 0.2, type: 'triangle', attack: 0.003 },
    ],
  },
};

export const isUiSound = (value: string): value is UiSound => Object.hasOwn(UI_SOUNDS, value);

/** El mismo sonido no se repite antes de este tiempo (doble click, ráfagas). */
const MIN_GAP_MS = 40;
const lastPlayed = new Map<UiSound, number>();

/** ¿Suenan ahora? Solo en modo ultra, con los sonidos encendidos y la pestaña a la vista. */
export const canPlayUiSounds = (): boolean =>
  isUltraModeActive() && readSoundsEnabled() && document.visibilityState === 'visible';

/** Reproduce un sonido de la interfaz si corresponde (`force` lo hace sonar igual, para "Probar"). */
export function playUiSound(sound: UiSound, options: { force?: boolean } = {}): void {
  if (!options.force && !canPlayUiSounds()) return;
  const now = performance.now();
  if (now - (lastPlayed.get(sound) ?? -Infinity) < MIN_GAP_MS) return;
  lastPlayed.set(sound, now);
  void playSound(UI_SOUNDS[sound]);
}
