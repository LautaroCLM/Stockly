import { describe, expect, it } from 'vitest';
import { displayNameFor, initialsFor } from './userIdentity';

describe('identidad del perfil', () => {
  it('usa el nombre, o la parte del email antes de la @', () => {
    expect(displayNameFor('Ana Pérez', 'ana@x.com')).toBe('Ana Pérez');
    expect(displayNameFor(undefined, 'ana@x.com')).toBe('ana');
    expect(displayNameFor()).toBe('Usuario');
  });
  it('toma hasta dos iniciales', () => {
    expect(initialsFor('Administrador Demo Local')).toBe('AD');
    expect(initialsFor('ana')).toBe('A');
    expect(initialsFor('')).toBe('US');
  });
});
