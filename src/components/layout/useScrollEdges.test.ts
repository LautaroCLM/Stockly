import { describe, expect, it } from 'vitest';
import { edgeFadeMask } from './useScrollEdges';

describe('edgeFadeMask', () => {
  it('esfuma solo el lado donde queda contenido', () => {
    expect(edgeFadeMask({ up: false, down: true })).toMatch(/^linear-gradient\(to bottom, black,.*transparent\)$/);
    expect(edgeFadeMask({ up: true, down: false })).toMatch(/^linear-gradient\(to bottom, transparent,.*black\)$/);
  });
});
