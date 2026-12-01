import { describe, expect, it, vi } from 'vitest';
import { runClearInventory, type ClearBatch } from './clearInventoryApi';

const batch = (b: Partial<ClearBatch>): ClearBatch => ({ deleted: 0, deactivated: 0, reactivated: 0, remaining: 0, ...b });

describe('vaciar el inventario en tandas', () => {
  it('repite hasta que no queda nada y suma los totales', async () => {
    const run = vi.fn()
      .mockResolvedValueOnce(batch({ deleted: 500, remaining: 700 }))
      .mockResolvedValueOnce(batch({ deleted: 500, remaining: 200 }))
      .mockResolvedValueOnce(batch({ deleted: 150, deactivated: 0, remaining: 50 }))
      .mockResolvedValueOnce(batch({ deactivated: 50, remaining: 0 }));
    const progress: [number, number][] = [];
    const totals = await runClearInventory(run, (d, t) => progress.push([d, t]));
    expect(totals).toEqual({ deleted: 1150, deactivated: 50, reactivated: 0 });
    expect(run).toHaveBeenCalledTimes(4);
    expect(progress[0]).toEqual([500, 1200]);
    expect(progress.at(-1)).toEqual([1200, 1200]);
  });

  it('con la base vacía termina en una sola llamada', async () => {
    const run = vi.fn().mockResolvedValue(batch({}));
    expect(await runClearInventory(run, () => undefined)).toEqual({ deleted: 0, deactivated: 0, reactivated: 0 });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('corta si una tanda no avanza, en vez de repetir sin fin', async () => {
    const run = vi.fn().mockResolvedValue(batch({ remaining: 10 }));
    await expect(runClearInventory(run, () => undefined)).rejects.toThrow('se detuvo');
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('si una tanda falla, el error sale tal cual', async () => {
    const run = vi.fn().mockResolvedValueOnce(batch({ deactivated: 500, remaining: 500 })).mockRejectedValueOnce(new Error('El nombre escrito no coincide con el de la empresa.'));
    await expect(runClearInventory(run, () => undefined)).rejects.toThrow('no coincide');
  });
});
