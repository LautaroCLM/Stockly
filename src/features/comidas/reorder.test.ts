import { describe, expect, it } from 'vitest';
import { moveId } from './reorder';

describe('moveId', () => {
  it('sube y baja un lugar', () => {
    expect(moveId(['a', 'b', 'c'], 'b', 'up')).toEqual(['b', 'a', 'c']);
    expect(moveId(['a', 'b', 'c'], 'b', 'down')).toEqual(['a', 'c', 'b']);
  });
  it('en el borde o si no está, no hace nada', () => {
    expect(moveId(['a', 'b'], 'a', 'up')).toBeNull();
    expect(moveId(['a', 'b'], 'b', 'down')).toBeNull();
    expect(moveId(['a', 'b'], 'z', 'up')).toBeNull();
  });
});
