'use client';

import type { LucideIcon } from 'lucide-react';

export type DrawerFooterAction = {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
};

export function DrawerFooter({ actions }: { actions: DrawerFooterAction[] }) {
  return (
    <footer className="drawer-footer">
      {actions.map(({ label, icon: Icon, onPress }) => (
        <button type="button" key={label} className="drawer-footer-action" aria-label={label} onClick={onPress}>
          <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </footer>
  );
}
