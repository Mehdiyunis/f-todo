import type { Note } from '@/lib/theme';

const LEADING_LETTERS = /^[\p{L}\p{M}]+/u;

/**
 * Content-in əvvəlindən ilk boşluğa və ya hərf olmayan simvola qədər olan hissə.
 * Əgər content hərflə başlamırsa, ilk boşluqsuz hissə götürülür.
 */
export function deriveNoteTitle(body: string): string {
  const text = body.trimStart();
  const letters = text.match(LEADING_LETTERS)?.[0];
  if (letters) return letters;
  return text.split(/\s+/, 1)[0] ?? '';
}

/** Title və ya content-dən ən azı biri varsa, note saxlanılmalıdır. */
export function hasNoteContent(note: Pick<Note, 'title' | 'body'>): boolean {
  return note.title.trim().length > 0 || note.body.trim().length > 0;
}

/** Title boşdursa content-in ilk sözünü title kimi qaytarır. */
export function withDerivedNoteTitle(note: Note): Note {
  if (note.title.trim() || !note.body.trim()) return note;
  const title = deriveNoteTitle(note.body);
  return title ? { ...note, title } : note;
}
