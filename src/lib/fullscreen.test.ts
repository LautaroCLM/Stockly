import { describe, expect, it } from 'vitest';
import { isFullscreenViewport } from './fullscreen';

const base = { innerWidth: 1920, innerHeight: 1080, screenWidth: 1920, screenHeight: 1080, hasFullscreenElement: false };

describe('isFullscreenViewport', () => {
  it('F11 real: el contenido mide igual que la pantalla', () => {
    expect(isFullscreenViewport(base)).toBe(true);
  });
  it('tolera diferencias de un par de píxeles por la escala de pantalla', () => {
    expect(isFullscreenViewport({ ...base, innerHeight: 1079, innerWidth: 1919 })).toBe(true);
  });
  it('ventana maximizada (con barra de tareas y título): no es pantalla completa', () => {
    expect(isFullscreenViewport({ ...base, innerHeight: 940 })).toBe(false);
  });
  it('ventana común: no es pantalla completa', () => {
    expect(isFullscreenViewport({ ...base, innerWidth: 1200, innerHeight: 800 })).toBe(false);
  });
  it('la API de pantalla completa del navegador también cuenta', () => {
    expect(isFullscreenViewport({ ...base, innerHeight: 700, hasFullscreenElement: true })).toBe(true);
  });
  it('sin datos de pantalla no se activa', () => {
    expect(isFullscreenViewport({ ...base, screenWidth: 0, screenHeight: 0 })).toBe(false);
  });
});
