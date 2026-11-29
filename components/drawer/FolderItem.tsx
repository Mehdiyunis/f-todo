'use client';

import type { LucideIcon } from 'lucide-react';

type FolderItemProps = {
  label: string;
  count: number;
  icon: LucideIcon;
  iconColor: string;
  iconBackground?: string;
  outlined?: boolean;
  active: boolean;
  onPress: () => void;
};

export function FolderItem({ label, count, icon: Icon, iconColor, iconBackground, outlined, active, onPress }: FolderItemProps) {
  return (
    <button
      type="button"
      className={`drawer-folder-row${active ? ' active' : ''}`}
      aria-label={`${label}, ${count} qeyd`}
      aria-current={active ? 'true' : undefined}
      onClick={onPress}
    >
      <span className={`drawer-folder-icon${outlined ? ' outlined' : ''}`} style={{ color: iconColor, backgroundColor: iconBackground ?? 'transparent' }}>
        <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <span className="drawer-row-label">{label}</span>
      <span className="drawer-row-count">{count}</span>
    </button>
  );
}
