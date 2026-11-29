'use client';

import { useCallback, useEffect, useState } from 'react';
import { FOLDERS_STORAGE_KEY } from '@/lib/theme';

export function useFolders() {
  const [folders, setFolders] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FOLDERS_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      setFolders(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : []);
    } catch {
      setFolders([]);
    }
  }, []);

  const addFolder = useCallback(
    (raw: string) => {
      const name = raw.trim();
      if (!name || folders.includes(name)) return false;
      const next = [...folders, name];
      setFolders(next);
      try {
        window.localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage may be unavailable; keep in-memory state.
      }
      return true;
    },
    [folders],
  );

  const clear = useCallback(() => {
    setFolders([]);
    try {
      window.localStorage.removeItem(FOLDERS_STORAGE_KEY);
    } catch {
      // Storage may be unavailable; keep in-memory state.
    }
  }, []);

  return { folders, addFolder, clear };
}
