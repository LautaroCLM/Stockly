/**
 * Imagen de fondo propia, guardada solo en este equipo (IndexedDB del navegador).
 * Nunca se sube a Supabase: si se borran los datos del navegador, hay que elegirla de nuevo.
 */
const DB_NAME = 'stockly-ultra';
const STORE = 'backgrounds';
const KEY = 'custom';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir el almacenamiento local.'));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('No se pudo usar el almacenamiento local.'));
    });
  } finally {
    db.close();
  }
}

export const saveCustomImage = (blob: Blob): Promise<IDBValidKey> => run('readwrite', (s) => s.put(blob, KEY));

export async function loadCustomImage(): Promise<Blob | null> {
  try {
    const value: unknown = await run('readonly', (s) => s.get(KEY));
    return value instanceof Blob ? value : null;
  } catch {
    return null;
  }
}

export const deleteCustomImage = (): Promise<undefined> => run('readwrite', (s) => s.delete(KEY));
