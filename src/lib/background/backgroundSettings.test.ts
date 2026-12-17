import { describe, expect, it } from 'vitest';
import { DEFAULT_BACKGROUND, MAX_DIM, parseBackgroundSetting } from './backgroundSettings';

describe('parseBackgroundSetting', () => {
  it('sin nada guardado usa el valor por defecto', () => {
    expect(parseBackgroundSetting(null)).toEqual(DEFAULT_BACKGROUND);
  });
  it('lee un fondo de fábrica, el propio o ninguno', () => {
    expect(parseBackgroundSetting('{"choice":"leaves","dim":0.3}')).toEqual({ choice: 'leaves', dim: 0.3 });
    expect(parseBackgroundSetting('{"choice":"custom","dim":0.5}').choice).toBe('custom');
    expect(parseBackgroundSetting('{"choice":"none","dim":0}').choice).toBe('none');
  });
  it('un fondo que ya no existe o datos rotos vuelven al valor por defecto', () => {
    expect(parseBackgroundSetting('{"choice":"playa","dim":0.3}').choice).toBe('none');
    expect(parseBackgroundSetting('no es json')).toEqual(DEFAULT_BACKGROUND);
    expect(parseBackgroundSetting('[1,2]').choice).toBe('none');
  });
  it('el velo se limita entre 0 y el máximo', () => {
    expect(parseBackgroundSetting('{"choice":"leaves","dim":5}').dim).toBe(MAX_DIM);
    expect(parseBackgroundSetting('{"choice":"leaves","dim":-1}').dim).toBe(0);
    expect(parseBackgroundSetting('{"choice":"leaves","dim":"x"}').dim).toBe(DEFAULT_BACKGROUND.dim);
  });
});
