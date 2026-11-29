'use client';

import { Check, RotateCcw, Trash2, X } from 'lucide-react';
import { NOTE_COLORS, palette, type Note, type NoteColor } from '@/lib/theme';

type NoteEditorProps = {
  note: Note | null;
  onChange: (id: string, patch: Partial<Omit<Note, 'id'>>) => void;
  onDelete: (id: string) => void;
  onRestore: (id: string) => void;
  onDeletePermanently: (id: string) => void;
  onClose: () => void;
};

const swatches: Record<NoteColor, string> = {
  none: palette.surface,
  pink: palette.pink,
  blue: palette.blue,
  green: palette.green,
  yellow: palette.yellow,
  purple: palette.purple,
  texture: '#232327',
};

export function NoteEditor({ note, onChange, onDelete, onRestore, onDeletePermanently, onClose }: NoteEditorProps) {
  if (!note) return null;
  const dark = note.color !== 'none' && note.color !== 'texture';
  const trashed = Boolean(note.deletedAt);

  return (
    <div className="note-editor" role="dialog" aria-modal="true" aria-label="Qeyd redaktoru" style={{ backgroundColor: dark ? swatches[note.color] : palette.background }}>
      <div className="note-editor-bar">
        <button type="button" className="circle-button" onClick={onClose} aria-label="Bağla"><X size={20}/></button>
        <div className="note-editor-actions">
          {trashed ? (
            <>
              <button type="button" className="circle-button" onClick={() => { onRestore(note.id); onClose(); }} aria-label="Bərpa et"><RotateCcw size={19}/></button>
              <button type="button" className="circle-button" onClick={() => { onDeletePermanently(note.id); onClose(); }} aria-label="Tamamilə sil"><Trash2 size={19}/></button>
            </>
          ) : (
            <>
              <button type="button" className="circle-button" onClick={() => { onDelete(note.id); onClose(); }} aria-label="Qeydi sil"><Trash2 size={19}/></button>
              <button type="button" className="circle-button editor-save" onClick={onClose} aria-label="Yadda saxla"><Check size={20}/></button>
            </>
          )}
        </div>
      </div>
      <div className="note-editor-body" style={{ backgroundColor: dark ? swatches[note.color] : palette.background }}>
        <input
          className="editor-title"
          value={note.title}
          onChange={(event) => onChange(note.id, { title: event.target.value })}
          placeholder="Başlıq"
          aria-label="Qeyd başlığı"
          disabled={trashed}
          autoFocus
        />
        <textarea
          className="editor-text"
          value={note.body}
          onChange={(event) => onChange(note.id, { body: event.target.value })}
          placeholder="Fikrini yaz..."
          aria-label="Qeyd mətni"
          disabled={trashed}
        />
      </div>
      {!trashed && <div className="editor-swatches" aria-label="Qeyd rəngi">
        {NOTE_COLORS.map((color) => (
          <button
            type="button"
            key={color}
            className={`editor-swatch ${note.color === color ? 'is-active' : ''} ${color === 'texture' ? 'swatch-texture' : ''}`}
            style={{ backgroundColor: swatches[color] }}
            onClick={() => onChange(note.id, { color })}
            aria-label={`Rəng: ${color}`}
            aria-pressed={note.color === color}
          />
        ))}
      </div>}
    </div>
  );
}
