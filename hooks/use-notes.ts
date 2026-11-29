'use client';

import { useCallback, useEffect, useState } from 'react';
import { purgeExpiredNotes } from '@/lib/folders';
import { NOTES_STORAGE_KEY, type Note } from '@/lib/theme';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      const loaded = Array.isArray(parsed) ? (parsed as Note[]) : [];
      const kept = purgeExpiredNotes(loaded);
      setNotes(kept);
      if (kept.length !== loaded.length) window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(kept));
    } catch {
      setNotes([]);
    }
    setReady(true);
  }, []);

  const commit = useCallback((next: Note[]) => {
    setNotes(next);
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable in private mode; keep in-memory state.
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNotes((current) => {
        const kept = purgeExpiredNotes(current);
        if (kept.length !== current.length) {
          try {
            window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(kept));
          } catch {
            // Ignore unavailable storage.
          }
        }
        return kept;
      });
    }, 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const addNote = useCallback(
    (folder?: string) => {
      const note: Note = {
        id: crypto.randomUUID(),
        title: '',
        body: '',
        color: 'none',
        folder,
        updatedAt: new Date().toISOString(),
      };
      commit([note, ...notes]);
      return note;
    },
    [notes, commit],
  );

  const updateNote = useCallback((id: string, patch: Partial<Omit<Note, 'id'>>) => {
    commit(notes.map((note) => note.id === id ? { ...note, ...patch, updatedAt: new Date().toISOString() } : note));
  }, [notes, commit]);

  const deleteNote = useCallback((id: string) => {
    commit(notes.map((note) => note.id === id ? { ...note, deletedAt: new Date().toISOString() } : note));
  }, [notes, commit]);

  const restoreNote = useCallback((id: string) => {
    commit(notes.map((note) => note.id === id ? { ...note, deletedAt: undefined, updatedAt: new Date().toISOString() } : note));
  }, [notes, commit]);

  const deleteNotePermanently = useCallback((id: string) => {
    commit(notes.filter((note) => note.id !== id));
  }, [notes, commit]);

  const clear = useCallback(() => commit([]), [commit]);

  return {
    notes: [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    ready,
    addNote,
    updateNote,
    deleteNote,
    restoreNote,
    deleteNotePermanently,
    clear,
  };
}
