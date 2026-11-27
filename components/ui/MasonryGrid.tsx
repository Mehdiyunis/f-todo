import type { ReactNode } from 'react';

export function MasonryGrid({ children, listView = false }: { children: ReactNode; listView?: boolean }) {
  return <div className={listView ? 'notes-list' : 'masonry-grid'}>{children}</div>;
}
