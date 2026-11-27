'use client';

import { useMemo } from 'react';
import type { Note } from '@/lib/theme';
import { MasonryGrid } from './ui/MasonryGrid';
import { NoteCard } from './ui/NoteCard';

type NotesViewProps = {
  notes: Note[];
  query: string;
  folder: string;
  gridView: boolean;
  onOpen: (note: Note) => void;
};

export function NotesView({ notes, query, folder, gridView, onOpen }: NotesViewProps) {
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return needle ? notes.filter((note) => `${note.title} ${note.body}`.toLocaleLowerCase().includes(needle)) : notes;
  }, [notes, query]);

  return (
    <section className="page-content">
      <h1 className="page-title">{folder}</h1>
      <MasonryGrid listView={!gridView}>
        {filtered.map((note) => <NoteCard key={note.id} note={note} onOpen={onOpen}/>)}
      </MasonryGrid>
    </section>
  );
}
