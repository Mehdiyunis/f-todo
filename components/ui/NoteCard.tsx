import type { Note } from '@/lib/theme';
import { DatePill } from './DatePill';

type NoteCardProps = {
  note: Note;
  onOpen: (note: Note) => void;
};

export function NoteCard({ note, onOpen }: NoteCardProps) {
  return (
    <button type="button" className={`note-card note-color-${note.color}`} onClick={() => onOpen(note)} aria-label={`Qeyd: ${note.title || 'Yeni qeyd'}`}>
      <span className="note-card-title">{note.title || 'Yeni qeyd'}</span>
      {note.body && <span className="note-card-preview">{note.body}</span>}
      <span className="note-card-date"><DatePill updatedAt={note.updatedAt}/></span>
    </button>
  );
}
