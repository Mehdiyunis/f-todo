'use client';

import { useCallback, useEffect, useState } from 'react';
import { FOLDERS_STORAGE_KEY } from '@/lib/theme';

export function useFolders(noteFolders: string[] = []) {
  const [storedFolders, setStoredFolders] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FOLDERS_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      setStoredFolders(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : []);
    } catch {
      setStoredFolders([]);
    }
  }, []);

  // Başqa cihazdan sinxronlaşan notların qovluqları da siyahıda görünməlidir.
  const folders = [...storedFolders];
  for (const name of noteFolders) {
    if (name && name.trim() && !folders.includes(name)) folders.push(name);
  }

  const addFolder = useCallback(
    (raw: string) => {
      const name = raw.trim();
      if (!name || storedFolders.includes(name)) return false;
      const next = [...storedFolders, name];
      setStoredFolders(next);
      try {
        window.localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage may be unavailable; keep in-memory state.
      }
      return true;
    },
    [storedFolders],
  );

  const clear = useCallback(() => {
    setStoredFolders([]);
    try {
      window.localStorage.removeItem(FOLDERS_STORAGE_KEY);
    } catch {
      // Storage may be unavailable; keep in-memory state.
    }
  }, []);

  return { folders, addFolder, clear };
}
