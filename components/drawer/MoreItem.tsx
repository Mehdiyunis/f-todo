'use client';

import { ChevronRight } from 'lucide-react';

type MoreItemProps = {
  label: string;
  onPress: () => void;
  highlighted?: boolean;
};

export function MoreItem({ label, onPress, highlighted }: MoreItemProps) {
  return (
    <button type="button" className="drawer-more-row" onClick={onPress}>
      <span className={`drawer-row-label${highlighted ? ' highlighted' : ''}`}>{label}</span>
      <ChevronRight size={16} strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}
