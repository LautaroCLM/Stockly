import { describe, expect, it } from 'vitest';
import { DEFAULT_UI_SCALE, parseUiScale, stepUiScale } from './uiScale';

describe('tamaño de la interfaz', () => {
  it('lee solo pasos conocidos; lo demás vuelve al 100%', () => {
    expect(parseUiScale('125')).toBe(125);
    expect(parseUiScale(null)).toBe(DEFAULT_UI_SCALE);
    expect(parseUiScale('130')).toBe(DEFAULT_UI_SCALE);
    expect(parseUiScale('abc')).toBe(DEFAULT_UI_SCALE);
  });
  it('sube y baja de a un paso sin pasarse de los extremos', () => {
    expect(stepUiScale(100, 1)).toBe(110);
    expect(stepUiScale(110, -1)).toBe(100);
    expect(stepUiScale(150, 1)).toBe(150);
    expect(stepUiScale(90, -1)).toBe(90);
  });
});
