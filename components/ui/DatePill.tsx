import { formatNoteDate } from '@/lib/theme';

export function DatePill({ updatedAt }: { updatedAt: string }) {
  return <span className="date-pill">{formatNoteDate(updatedAt)}</span>;
}
