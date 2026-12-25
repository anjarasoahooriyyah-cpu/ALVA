/** Photos du journal : réduites, chiffrées, gardées dans IndexedDB sur cet appareil uniquement. */
const DB = 'alva-journal';

function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>, name = DB): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('photos');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('photos', mode), request = f(tx.objectStore('photos'));
      tx.oncomplete = () => { resolve(request.result); db.close(); };
      tx.onerror = tx.onabort = () => { reject(tx.error); db.close(); };
    };
  });
}

async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('image'))), 'image/jpeg', 0.82));
}

export async function addPhoto(file: File, key: CryptoKey) {
  const bytes = await (await shrink(file)).arrayBuffer();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
  const id = crypto.randomUUID();
  await run('readwrite', (s) => s.put({ iv, data }, id));
  return id;
}

export async function readPhoto(id: string, key: CryptoKey): Promise<Blob | null> {
  const box = await run<{ iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer } | undefined>('readonly', (s) => s.get(id));
  if (!box) return null;
  return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, key, box.data)], { type: 'image/jpeg' });
}

export const removePhoto = (id: string) => run('readwrite', (s) => s.delete(id));
export const removeAllPhotos = () => run('readwrite', (s) => s.clear());

// Photos des créations : non chiffrées, dans une base séparée pour que « effacer le journal » ne les touche pas.
const CRAFT = 'alva-creations';
export async function addCraftPhoto(file: File) {
  const blob = await shrink(file), id = crypto.randomUUID();
  await run('readwrite', (s) => s.put(blob, id), CRAFT);
  return id;
}
export const readCraftPhoto = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id), CRAFT);
export const removeCraftPhoto = (id: string) => run('readwrite', (s) => s.delete(id), CRAFT);
