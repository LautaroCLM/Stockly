import { describe, expect, it } from 'vitest';
import { soundForNewToasts } from './toastSounds';

describe('soundForNewToasts', () => {
  it('suena según el tono del aviso nuevo', () => {
    expect(soundForNewToasts([{ id: 1, tone: 'success' }], new Set())).toBe('success');
    expect(soundForNewToasts([{ id: 2, tone: 'error' }], new Set())).toBe('error');
  });
  it('los informativos y los ya escuchados no suenan', () => {
    expect(soundForNewToasts([{ id: 3, tone: 'info' }], new Set())).toBeNull();
    expect(soundForNewToasts([{ id: 1, tone: 'success' }], new Set([1]))).toBeNull();
  });
  it('si llegan varios juntos, suena solo el más nuevo', () => {
    expect(soundForNewToasts([{ id: 1, tone: 'success' }, { id: 2, tone: 'error' }], new Set())).toBe('error');
  });
});
