'use client';

import { useCallback, useEffect, useState } from 'react';
import { NOTES_STORAGE_KEY, type Note } from '@/lib/theme';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      setNotes(Array.isArray(parsed) ? (parsed as Note[]) : []);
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

  const addNote = useCallback(() => {
    const note: Note = {
      id: crypto.randomUUID(),
      title: '',
      body: '',
      color: 'none',
      updatedAt: new Date().toISOString(),
    };
    commit([note, ...notes]);
    return note;
  }, [notes, commit]);

  const updateNote = useCallback((id: string, patch: Partial<Omit<Note, 'id'>>) => {
    commit(notes.map((note) => note.id === id ? { ...note, ...patch, updatedAt: new Date().toISOString() } : note));
  }, [notes, commit]);

  const deleteNote = useCallback((id: string) => {
    commit(notes.filter((note) => note.id !== id));
  }, [notes, commit]);

  return {
    notes: [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    ready,
    addNote,
    updateNote,
    deleteNote,
  };
}
