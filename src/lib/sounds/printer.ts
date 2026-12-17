import { playSound, type SoundSpec } from './engine';

/** Momentos (s) en que la impresora empuja el papel; coinciden con los tirones de styles/ticketPrint.css. */
const FEED_STARTS = [0.18, 0.43, 0.68, 0.93] as const;

/**
 * Zumbido corto de impresora térmica (~1 s): cuatro tirones graves y apagados, sin agudos,
 * para que no tape el sonido de venta que suena justo antes.
 */
const PRINTER: SoundSpec = {
  volume: 0.1,
  sweep: { from: 500, to: 900, time: 0.2 },
  voices: FEED_STARTS.flatMap((start) => [
    { frequency: 96, start, duration: 0.15, gain: 0.35, type: 'sawtooth' as const, attack: 0.01, glideTo: 104 },
    { frequency: 192, start, duration: 0.12, gain: 0.08, type: 'square' as const, attack: 0.01 },
  ]),
};

export function playPrinterSound(): void {
  void playSound(PRINTER);
}
