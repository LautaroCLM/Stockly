import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearActiveCompanyId, pickActiveCompany, readSavedCompanyId, saveActiveCompanyId } from './activeCompanyStorage';
import type { Company } from '@/types';

const company = (id: string) => ({ id, name: id }) as Company;
const list = [company('a'), company('b'), company('c')];

describe('pickActiveCompany', () => {
  it('prioriza la empresa preferida, después la guardada y si no la primera', () => {
    expect(pickActiveCompany(list, 'c', 'b')?.id).toBe('c');
    expect(pickActiveCompany(list, undefined, 'b')?.id).toBe('b');
    expect(pickActiveCompany(list)?.id).toBe('a');
  });

  it('ignora ids que el servidor no confirmó para el usuario', () => {
    expect(pickActiveCompany(list, 'ajena', 'otra-ajena')?.id).toBe('a');
  });

  it('devuelve null si el usuario no tiene empresas', () => {
    expect(pickActiveCompany([], 'a')).toBeNull();
  });
});

describe('empresa recordada por usuario', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('recuerda la última empresa de cada usuario por separado', () => {
    saveActiveCompanyId('u1', 'test');
    saveActiveCompanyId('u2', 'baupi');
    expect(readSavedCompanyId('u1')).toBe('test');
    expect(readSavedCompanyId('u2')).toBe('baupi');
    expect(readSavedCompanyId('u3')).toBeNull();
  });
  it('usa la clave vieja como respaldo y la descarta al guardar', () => {
    store.set('stockly_active_company_id_v1', 'vieja');
    expect(readSavedCompanyId('u1')).toBe('vieja');
    saveActiveCompanyId('u1', 'nueva');
    expect(store.has('stockly_active_company_id_v1')).toBe(false);
    expect(readSavedCompanyId('u1')).toBe('nueva');
  });
  it('si se borra solo se borra la de ese usuario', () => {
    saveActiveCompanyId('u1', 'test');
    saveActiveCompanyId('u2', 'baupi');
    clearActiveCompanyId('u1');
    expect(readSavedCompanyId('u1')).toBeNull();
    expect(readSavedCompanyId('u2')).toBe('baupi');
  });
  it('al volver a entrar se elige la guardada y no la primera', () => {
    saveActiveCompanyId('u1', 'b');
    expect(pickActiveCompany(list, undefined, readSavedCompanyId('u1'))?.id).toBe('b');
  });
  it('si localStorage está bloqueado no rompe', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } });
    expect(() => saveActiveCompanyId('u1', 'a')).not.toThrow();
    expect(readSavedCompanyId('u1')).toBeNull();
  });
});
