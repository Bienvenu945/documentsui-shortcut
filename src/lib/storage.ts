import { resolveLocale } from './i18n';
import type { RecentFolder, ShortcutItem, UserPreferences } from '../types/folda';

const KEYS = {
  preferences: 'folda.preferences.v2',
  shortcuts: 'folda.shortcuts.v2',
  recents: 'folda.recents.v2',
} as const;

const DB_NAME = 'folda-local-handles';
const STORE_NAME = 'directories';
const DB_VERSION = 1;

export const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  { id: 'sys-download', label: 'Download', target: 'Download', type: 'system', pinned: true, icon: 'download' },
  { id: 'sys-documents', label: 'Documents', target: 'Documents', type: 'system', pinned: true, icon: 'documents' },
  { id: 'sys-dcim', label: 'DCIM', target: 'DCIM', type: 'system', pinned: true, icon: 'dcim' },
  { id: 'sys-data', label: 'Android/data', target: 'Android/data', type: 'system', pinned: true, icon: 'data' },
];

export function getDefaultPreferences(): UserPreferences {
  return {
    locale: resolveLocale(),
    sortField: 'name',
    sortDirection: 'asc',
    viewMode: 'list',
    activeFilter: 'all',
  };
}

export function loadPreferences(): UserPreferences {
  const defaults = getDefaultPreferences();
  try {
    const raw = window.localStorage.getItem(KEYS.preferences);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...defaults,
      ...parsed,
      locale: parsed.locale ? resolveLocale(parsed.locale) : defaults.locale,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(KEYS.preferences, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadShortcuts(): ShortcutItem[] {
  try {
    const raw = window.localStorage.getItem(KEYS.shortcuts);
    if (!raw) return DEFAULT_SHORTCUTS;
    const parsed = JSON.parse(raw) as ShortcutItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SHORTCUTS;
    return parsed;
  } catch {
    return DEFAULT_SHORTCUTS;
  }
}

export function saveShortcuts(items: ShortcutItem[]): void {
  try {
    window.localStorage.setItem(KEYS.shortcuts, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRecents(): RecentFolder[] {
  try {
    const raw = window.localStorage.getItem(KEYS.recents);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentFolder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecents(items: RecentFolder[]): void {
  try {
    window.localStorage.setItem(KEYS.recents, JSON.stringify(items.slice(0, 12)));
  } catch {
    // Ignore storage quota errors
  }
}

// --- IndexedDB persistence for FileSystemDirectoryHandle ---

function openHandleDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveDirectoryHandle(
  id: string,
  handle: FileSystemDirectoryHandle
): Promise<boolean> {
  const db = await openHandleDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(handle, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getDirectoryHandle(
  id: string
): Promise<FileSystemDirectoryHandle | null> {
  const db = await openHandleDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteDirectoryHandle(id: string): Promise<void> {
  const db = await openHandleDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
