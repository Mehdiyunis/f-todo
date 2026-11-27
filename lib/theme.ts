export const palette = {
  background: '#000000',
  surface: '#1C1C1E',
  surfaceElevated: '#2C2C2E',
  border: '#2C2C2E',
  textPrimary: '#FFFFFF',
  textSecondary: '#8E8E93',
  onColor: '#1A1A1A',
  accent: '#C9A5AE',
  pink: '#C9A5AE',
  texture: '#232327',
  blue: '#A8C6DB',
  green: '#A9C7A3',
  yellow: '#DAC99B',
  purple: '#BBA9D6',
} as const;

export const theme = {
  colors: palette,
  radius: { card: 24, task: 20, circle: 999, datePill: 10 },
  spacing: { screen: 16, gap: 12, card: 20 },
  font: {
    pageTitle: 36,
    cardTitle: 19,
    preview: 15,
    section: 16,
    datePill: 12,
    task: 18,
  },
} as const;

export const NOTE_COLORS = [
  'none',
  'pink',
  'blue',
  'green',
  'yellow',
  'purple',
  'texture',
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number];

export type Note = {
  id: string;
  title: string;
  body: string;
  color: NoteColor;
  updatedAt: string;
};

export const NOTES_STORAGE_KEY = 'f-todo-notes-v2';

export function formatNoteDate(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() === new Date().getFullYear()
    ? `${month}/${day}`
    : `${month}/${day}/${date.getFullYear()}`;
}
