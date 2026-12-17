import { describe, expect, it } from 'vitest';
import { fitWithin } from './resizeImage';

describe('fitWithin', () => {
  it('achica manteniendo la proporción según el lado más largo', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1440, height: 1920 });
  });
  it('nunca agranda una imagen chica', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
