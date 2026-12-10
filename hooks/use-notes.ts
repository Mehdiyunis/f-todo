'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DELETED_RETENTION_DAYS, purgeExpiredNotes } from '@/lib/folders';
import {
  deriveNoteTitle,
  hasNoteContent,
  withDerivedNoteTitle,
} from '@/lib/notes';
import { supabase } from '@/lib/supabase';
import { isUuid, newUuid } from '@/lib/todos';
import { NOTES_DELETED_STORAGE_KEY, NOTES_STORAGE_KEY, type Note, type NoteColor } from '@/lib/theme';

const SYNC_INTERVAL_MS = 15_000;
const SYNC_DEBOUNCE_MS = 800;

type NoteRow = {
  id: string;
  user_id: string;
  title: string | null;
  body: string | null;
  color: string | null;
  folder: string | null;
  deleted_at: string | null;
  updated_at: string | null;
};

function noteTime(note: Note) {
  const time = Date.parse(note.updatedAt);
  return Number.isNaN(time) ? 0 : time;
}

function isExpired(note: Note) {
  if (!note.deletedAt) return false;
  const time = Date.parse(note.deletedAt);
  if (Number.isNaN(time)) return false;
  return time < Date.now() - DELETED_RETENTION_DAYS * 24 * 60 * 60 * 1000;
}

/** Supabase `id` sütunu UUID-dir; köhnə ID-ləri çevirir. */
function withUuids(notes: Note[]): Note[] {
  const used = new Set(notes.map((note) => note.id).filter(isUuid));
  return notes.map((note) => {
    if (isUuid(note.id)) return note;
    let id = newUuid();
    while (used.has(id)) id = newUuid();
    used.add(id);
    return { ...note, id };
  });
}

function fromRow(row: NoteRow, userId: string): Note {
  return {
    id: row.id,
    title: row.title ?? '',
    body: row.body ?? '',
    color: (row.color ?? 'none') as NoteColor,
    folder: row.folder ?? undefined,
    deletedAt: row.deleted_at ?? undefined,
    updatedAt: row.updated_at ?? new Date().toISOString(),
    owner: userId,
    pendingSync: false,
  };
}

function toRow(note: Note, userId: string) {
  return {
    id: note.id,
    user_id: userId,
    title: note.title,
    body: note.body,
    color: note.color,
    folder: note.folder ?? null,
    deleted_at: note.deletedAt ?? null,
    updated_at: note.updatedAt,
  };
}

function readDeletedIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(NOTES_DELETED_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeDeletedIds(ids: string[]) {
  try {
    window.localStorage.setItem(NOTES_DELETED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage may be unavailable in private mode.
  }
}

function readStoredNotes(): Note[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(NOTES_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    const now = new Date().toISOString();
    return withUuids(parsed as Note[]).map((note) => {
      const titled = withDerivedNoteTitle(note);
      return {
        ...titled,
        updatedAt: titled.updatedAt ?? now,
        // Əvvəl sinxronlaşmış (owner-i olan) note buluddan silinibsə,
        // geri qaytarılmır. Yalnız lokal note yüklənməlidir.
        pendingSync: titled.pendingSync ?? (titled === note ? !note.owner : true),
      };
    });
  } catch {
    return [];
  }
}

export function useNotes(userId?: string) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);
  const notesRef = useRef<Note[]>([]);
  const deletedRef = useRef<string[]>([]);
  const revisionRef = useRef(0);
  const syncingRef = useRef(false);
  const rerunRef = useRef(false);
  const syncRef = useRef<() => Promise<void>>(async () => {});
  const debounceRef = useRef<number | null>(null);

  const persist = useCallback((next: Note[]) => {
    notesRef.current = next;
    revisionRef.current += 1;
    setNotes(next);
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage may be unavailable in private mode; keep in-memory state.
    }
  }, []);

  useEffect(() => {
    deletedRef.current = readDeletedIds();
    const deletedIds = new Set(deletedRef.current);
    const loaded = readStoredNotes();
    const kept = purgeExpiredNotes(loaded).filter((note) => !deletedIds.has(note.id));
    persist(kept);
    setReady(true);
  }, [persist]);

  const runSync = useCallback(async () => {
    const client = supabase;
    if (!ready || !client || !userId) return;
    if (syncingRef.current) {
      rerunRef.current = true;
      return;
    }

    const ownerId = userId;
    const revision = revisionRef.current;
    syncingRef.current = true;

    try {
      const { data, error } = await client
        .from('notes')
        .select('*')
        .eq('user_id', ownerId);
      if (error) return;

      const tombstones = new Set(deletedRef.current);
      const local = notesRef.current;
      const otherOwner = local.filter((note) => note.owner && note.owner !== ownerId);
      const owned = local.filter((note) => !note.owner || note.owner === ownerId);

      const merged = new Map<string, Note>();
      const derivedIds = new Set<string>();
      for (const row of (data ?? []) as NoteRow[]) {
        const raw = fromRow(row, ownerId);
        const note = withDerivedNoteTitle(raw);
        if (note !== raw) derivedIds.add(note.id);
        if (!tombstones.has(note.id)) merged.set(note.id, note);
      }

      const pushIds = new Set<string>();
      for (const note of owned) {
        if (tombstones.has(note.id)) continue;
        const current = merged.get(note.id);
        if (!current) {
          // Offline yaradılmış note yüklənir; əvvəl sinxronlaşmış və buluddan
          // silinmiş note isə geri qaytarılmır.
          if (note.pendingSync === false) continue;
          merged.set(note.id, { ...note, owner: ownerId });
          pushIds.add(note.id);
          continue;
        }
        const localTime = noteTime(note);
        const cloudTime = noteTime(current);
        if (localTime > cloudTime || (note.pendingSync && localTime === cloudTime)) {
          merged.set(note.id, { ...note, owner: ownerId });
          pushIds.add(note.id);
        }
      }

      // Buluddakı title-sız noteların avtomatik title-ı geri yazılsın.
      for (const id of derivedIds) {
        if (merged.has(id) && !tombstones.has(id)) pushIds.add(id);
      }

      const expiredIds = [...merged.values()].filter(isExpired).map((note) => note.id);
      for (const id of expiredIds) merged.delete(id);

      const deleteIds = [...new Set([...deletedRef.current, ...expiredIds])].filter(isUuid);
      if (deleteIds.length) {
        const { error: deleteError } = await client.from('notes').delete().in('id', deleteIds);
        if (!deleteError) {
          const remaining = deletedRef.current.filter((id) => !deleteIds.includes(id));
          deletedRef.current = remaining;
          writeDeletedIds(remaining);
        }
      } else if (deletedRef.current.length) {
        deletedRef.current = [];
        writeDeletedIds([]);
      }

      const rows = [...merged.values()]
        .filter((note) => pushIds.has(note.id) && hasNoteContent(note))
        .map((note) => toRow(note, ownerId));
      if (rows.length) {
        const { error: upsertError } = await client.from('notes').upsert(rows);
        if (upsertError) return;
      }

      if (revisionRef.current !== revision) {
        rerunRef.current = true;
        return;
      }

      const pushedIds = new Set(rows.map((row) => row.id));
      const synced = [...merged.values()].map((note) =>
        pushedIds.has(note.id) ? { ...note, pendingSync: false } : note,
      );
      persist([...otherOwner, ...synced]);
    } finally {
      syncingRef.current = false;
      if (rerunRef.current) {
        rerunRef.current = false;
        void syncRef.current();
      }
    }
  }, [persist, ready, userId]);

  useEffect(() => {
    syncRef.current = runSync;
  }, [runSync]);

  const requestSync = useCallback(() => {
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      void syncRef.current();
    }, SYNC_DEBOUNCE_MS);
  }, []);

  useEffect(() => {
    if (!ready || !userId || !supabase) return;
    void runSync();
    const interval = window.setInterval(() => { void runSync(); }, SYNC_INTERVAL_MS);
    const onOnline = () => { void runSync(); };
    const onFocus = () => { void runSync(); };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void runSync();
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ready, userId, runSync]);

  useEffect(() => () => {
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
  }, []);

  const commit = useCallback((next: Note[]) => {
    persist(next);
    requestSync();
  }, [persist, requestSync]);

  const addNote = useCallback(
    (folder?: string) => {
      const note: Note = {
        id: crypto.randomUUID(),
        title: '',
        body: '',
        color: 'none',
        folder,
        updatedAt: new Date().toISOString(),
        owner: userId,
        pendingSync: true,
      };
      commit([note, ...notesRef.current]);
      return note;
    },
    [commit, userId],
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<Omit<Note, 'id'>>) => {
      const now = new Date().toISOString();
      commit(
        notesRef.current.map((note) => {
          if (note.id !== id) return note;
          const nextBody = patch.body ?? note.body;
          const previousAuto = note.title === deriveNoteTitle(note.body);
          let nextTitle = patch.title ?? note.title;
          if (nextTitle.trim().length === 0 || (patch.title === undefined && previousAuto)) {
            nextTitle = deriveNoteTitle(nextBody);
          }
          return {
            ...note,
            ...patch,
            title: nextTitle,
            updatedAt: now,
            pendingSync: true,
          };
        }),
      );
    },
    [commit],
  );

  const deleteNote = useCallback(
    (id: string) => {
      commit(
        notesRef.current.map((note) =>
          note.id === id
            ? { ...note, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString(), pendingSync: true }
            : note,
        ),
      );
    },
    [commit],
  );

  const restoreNote = useCallback(
    (id: string) => {
      commit(
        notesRef.current.map((note) =>
          note.id === id
            ? { ...note, deletedAt: undefined, updatedAt: new Date().toISOString(), pendingSync: true }
            : note,
        ),
      );
    },
    [commit],
  );

  const deleteNotePermanently = useCallback(
    (id: string) => {
      const deleted = [...new Set([...deletedRef.current, id])];
      deletedRef.current = deleted;
      writeDeletedIds(deleted);
      commit(notesRef.current.filter((note) => note.id !== id));
    },
    [commit],
  );

  const clear = useCallback(() => {
    deletedRef.current = [];
    writeDeletedIds([]);
    commit([]);
  }, [commit]);

  const visibleNotes = userId
    ? notes.filter((note) => !note.owner || note.owner === userId)
    : notes.filter((note) => !note.owner);

  return {
    notes: [...visibleNotes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    ready,
    addNote,
    updateNote,
    deleteNote,
    restoreNote,
    deleteNotePermanently,
    clear,
  };
}
