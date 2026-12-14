import type { RunPhotoInfo } from '../features/lgg/interactive/interactiveHelpers';

const DB_NAME = 'geolog_lgg_photos_db';
const DB_VERSION = 1;
const STORE_NAME = 'photo_drafts';
const SONDAJE_INDEX = 'by_sondaje';

export type PhotoDraftAction = 'upsert' | 'caption' | 'delete';

export interface PhotoDraftRecord {
  id: string;
  sondaje: string;
  runKey: string;
  action: PhotoDraftAction;
  caption: string;
  blob?: Blob;
  filename?: string;
  mimeType?: string;
  updatedAt: number;
}

export function makePhotoDraftId(sondaje: string, runKey: string): string {
  return `${sondaje.trim()}::${runKey}`;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openPhotoDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB no está disponible en este entorno.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      let store: IDBObjectStore;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      } else {
        store = req.transaction!.objectStore(STORE_NAME);
      }
      if (!store.indexNames.contains(SONDAJE_INDEX)) {
        store.createIndex(SONDAJE_INDEX, 'sondaje', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IndexedDB de fotos.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Error en transacción IndexedDB.'));
    tx.onabort = () => reject(tx.error ?? new Error('Transacción IndexedDB abortada.'));
  });
}

function getAllBySondaje(store: IDBObjectStore, sondaje: string): Promise<PhotoDraftRecord[]> {
  return new Promise((resolve, reject) => {
    const idx = store.index(SONDAJE_INDEX);
    const req = idx.getAll(sondaje.trim());
    req.onsuccess = () => resolve((req.result as PhotoDraftRecord[]) || []);
    req.onerror = () => reject(req.error ?? new Error('Error leyendo borradores de fotos.'));
  });
}

export async function getSondajePhotoDrafts(sondaje: string): Promise<PhotoDraftRecord[]> {
  const clean = sondaje.trim();
  if (!clean || !hasIndexedDb()) return [];
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const items = await getAllBySondaje(tx.objectStore(STORE_NAME), clean);
    await txDone(tx);
    return items.sort((a, b) => a.updatedAt - b.updatedAt);
  } finally {
    db.close();
  }
}

export async function hasSondajePhotoDrafts(sondaje: string): Promise<boolean> {
  const drafts = await getSondajePhotoDrafts(sondaje);
  return drafts.length > 0;
}

export async function upsertPhotoDraft(
  sondaje: string,
  runKey: string,
  file: Blob,
  caption: string,
  filename?: string
): Promise<PhotoDraftRecord | null> {
  const clean = sondaje.trim();
  if (!clean || !runKey || !hasIndexedDb()) return null;
  const record: PhotoDraftRecord = {
    id: makePhotoDraftId(clean, runKey),
    sondaje: clean,
    runKey,
    action: 'upsert',
    caption,
    blob: file,
    filename: filename || (file instanceof File ? file.name : 'caja.jpg'),
    mimeType: file.type || 'image/jpeg',
    updatedAt: Date.now(),
  };
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    await txDone(tx);
    return record;
  } finally {
    db.close();
  }
}

export async function updatePhotoCaptionDraft(
  sondaje: string,
  runKey: string,
  caption: string
): Promise<PhotoDraftRecord | null> {
  const clean = sondaje.trim();
  if (!clean || !runKey || !hasIndexedDb()) return null;
  const id = makePhotoDraftId(clean, runKey);
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const existing = await new Promise<PhotoDraftRecord | undefined>((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as PhotoDraftRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    if (existing?.action === 'delete') {
      await txDone(tx);
      return existing;
    }
    const nextRecord: PhotoDraftRecord =
      existing && existing.action === 'upsert'
        ? { ...existing, caption, updatedAt: Date.now() }
        : {
            id,
            sondaje: clean,
            runKey,
            action: 'caption',
            caption,
            updatedAt: Date.now(),
          };
    store.put(nextRecord);
    await txDone(tx);
    return nextRecord;
  } finally {
    db.close();
  }
}

export async function markPhotoDeletedDraft(
  sondaje: string,
  runKey: string,
  serverHasPhoto: boolean
): Promise<void> {
  const clean = sondaje.trim();
  if (!clean || !runKey || !hasIndexedDb()) return;
  const id = makePhotoDraftId(clean, runKey);
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    if (!serverHasPhoto) {
      store.delete(id);
    } else {
      store.put({
        id,
        sondaje: clean,
        runKey,
        action: 'delete',
        caption: '',
        updatedAt: Date.now(),
      } satisfies PhotoDraftRecord);
    }
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function clearSinglePhotoDraft(sondaje: string, runKey: string): Promise<void> {
  const clean = sondaje.trim();
  if (!clean || !runKey || !hasIndexedDb()) return;
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(makePhotoDraftId(clean, runKey));
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function moveSondajePhotoDrafts(
  oldSondaje: string,
  newSondaje: string
): Promise<void> {
  const oldClean = oldSondaje.trim();
  const newClean = newSondaje.trim();
  if (!oldClean || !newClean || oldClean === newClean || !hasIndexedDb()) return;
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const items = await getAllBySondaje(store, oldClean);
    for (const item of items) {
      store.delete(item.id);
      store.put({
        ...item,
        id: makePhotoDraftId(newClean, item.runKey),
        sondaje: newClean,
      });
    }
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function clearSondajePhotoDrafts(sondaje: string): Promise<void> {
  const clean = sondaje.trim();
  if (!clean || !hasIndexedDb()) return;
  const db = await openPhotoDraftDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const items = await getAllBySondaje(store, clean);
    for (const item of items) {
      store.delete(item.id);
    }
    await txDone(tx);
  } finally {
    db.close();
  }
}

export function mergeServerAndDraftPhotos(
  serverPhotos: Record<string, RunPhotoInfo>,
  drafts: readonly PhotoDraftRecord[],
  createBlobUrl: (blob: Blob) => string = (blob) => URL.createObjectURL(blob)
): {
  merged: Record<string, RunPhotoInfo>;
  createdBlobUrls: string[];
} {
  const merged: Record<string, RunPhotoInfo> = { ...serverPhotos };
  const createdBlobUrls: string[] = [];

  for (const draft of drafts) {
    if (draft.action === 'delete') {
      delete merged[draft.runKey];
      continue;
    }
    if (draft.action === 'caption') {
      const existing = merged[draft.runKey];
      if (existing) {
        merged[draft.runKey] = {
          ...existing,
          caption: draft.caption,
          pendingSync: true,
        };
      }
      continue;
    }
    if (draft.action === 'upsert' && draft.blob) {
      const url = createBlobUrl(draft.blob);
      createdBlobUrls.push(url);
      merged[draft.runKey] = {
        url,
        caption: draft.caption,
        pendingSync: true,
      };
    }
  }

  return { merged, createdBlobUrls };
}
