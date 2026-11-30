import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SHORTCUT_GROUPS, isHelpKey } from './shortcutsHelp';

// Las pruebas corren sin navegador: se simula lo mínimo que usa la detección de campos de texto
class FakeElement {
  constructor(public tagName: string, public isContentEditable = false) {}
}
beforeAll(() => vi.stubGlobal('HTMLElement', FakeElement));
afterAll(() => vi.unstubAllGlobals());

const doc = (withDialog: boolean) => ({ querySelector: () => (withDialog ? {} : null) }) as unknown as Document;
const body = () => new FakeElement('BODY') as unknown as EventTarget;

describe('isHelpKey', () => {
  it('"?" suelto abre la ayuda', () => {
    expect(isHelpKey({ key: '?' }, body(), doc(false))).toBe(true);
  });
  it('no estorba al escribir en un campo de texto', () => {
    for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
      expect(isHelpKey({ key: '?' }, new FakeElement(tag) as unknown as EventTarget, doc(false)), tag).toBe(false);
    }
    expect(isHelpKey({ key: '?' }, new FakeElement('DIV', true) as unknown as EventTarget, doc(false))).toBe(false);
  });
  it('no abre si hay otra ventana abierta ni con Ctrl o Alt', () => {
    expect(isHelpKey({ key: '?' }, body(), doc(true))).toBe(false);
    expect(isHelpKey({ key: '?', ctrlKey: true }, body(), doc(false))).toBe(false);
    expect(isHelpKey({ key: '?', altKey: true }, body(), doc(false))).toBe(false);
  });
  it('otras teclas no la abren', () => {
    expect(isHelpKey({ key: 'a' }, body(), doc(false))).toBe(false);
  });
});

describe('SHORTCUT_GROUPS', () => {
  it('cada atajo tiene teclas y una descripción', () => {
    for (const group of SHORTCUT_GROUPS) {
      expect(group.items.length, group.title).toBeGreaterThan(0);
      for (const item of group.items) {
        expect(item.keys.length).toBeGreaterThan(0);
        expect(item.label.length).toBeGreaterThan(5);
      }
    }
  });
});
