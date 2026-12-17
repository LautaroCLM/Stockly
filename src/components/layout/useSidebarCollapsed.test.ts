import { describe, expect, it } from 'vitest';
import { isToggleSidebarKey } from './useSidebarCollapsed';

const key = (k: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({
  key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods,
});

describe('isToggleSidebarKey', () => {
  it('Ctrl+B y Cmd+B contraen o expanden el menú', () => {
    expect(isToggleSidebarKey(key('b', { ctrlKey: true }))).toBe(true);
    expect(isToggleSidebarKey(key('B', { ctrlKey: true }))).toBe(true);
    expect(isToggleSidebarKey(key('b', { metaKey: true }))).toBe(true);
  });

  it('la B sola o con otras combinaciones no hace nada', () => {
    expect(isToggleSidebarKey(key('b'))).toBe(false);
    expect(isToggleSidebarKey(key('b', { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(isToggleSidebarKey(key('b', { ctrlKey: true, altKey: true }))).toBe(false);
    expect(isToggleSidebarKey(key('k', { ctrlKey: true }))).toBe(false);
  });
});
