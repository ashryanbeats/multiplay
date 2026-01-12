import * as progress from "./progress";
import type { ProgressData } from "./types";

const DB_NAME = "multiplay";
const DB_VERSION = 1;
const STORE_NAME = "progress";
const STORE_KEY = "progress";

let memoryCache: ProgressData | null = null;

const normalizeProgressSafe = (data: ProgressData): ProgressData =>
  typeof progress.normalizeProgress === "function"
    ? progress.normalizeProgress(data)
    : data;

function canUseIndexedDb(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readProgressFromDb(): Promise<ProgressData | null> {
  const db = await openDb();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(STORE_KEY);

    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
  });
}

async function writeProgressToDb(progress: ProgressData): Promise<void> {
  const db = await openDb();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(progress, STORE_KEY);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getProgress(): Promise<ProgressData> {
  if (!canUseIndexedDb()) {
    if (!memoryCache) {
      memoryCache = normalizeProgressSafe(progress.createDefaultProgress());
    }
    return memoryCache;
  }

  try {
    const stored = await readProgressFromDb();
    if (stored) {
      const normalized = normalizeProgressSafe(stored);
      memoryCache = normalized;
      return normalized;
    }
  } catch {
    // Fall back to memory cache if IndexedDB is unavailable.
  }

  const fallback = normalizeProgressSafe(progress.createDefaultProgress());
  memoryCache = fallback;
  return fallback;
}

async function setProgress(progress: ProgressData): Promise<void> {
  memoryCache = progress;
  if (!canUseIndexedDb()) {
    return;
  }

  try {
    await writeProgressToDb(progress);
  } catch {
    // Keep memory cache only when IndexedDB writes fail.
  }
}

export async function updateProgress(
  updater: (current: ProgressData) => ProgressData,
): Promise<ProgressData> {
  const current = await getProgress();
  const next = normalizeProgressSafe(updater(current));
  await setProgress(next);
  return next;
}
