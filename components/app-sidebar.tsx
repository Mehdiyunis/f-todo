'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FolderClosed, Inbox, LayoutGrid, ListFilter, Lock, Trash2, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { DrawerFooter, type DrawerFooterAction } from '@/components/drawer/DrawerFooter';
import { DrawerHeader } from '@/components/drawer/DrawerHeader';
import { FolderItem } from '@/components/drawer/FolderItem';
import { MoreItem } from '@/components/drawer/MoreItem';
import { palette } from '@/lib/theme';

type AppSidebarProps = {
  visible: boolean;
  user: { email?: string | null } | null;
  folders: string[];
  counts: Record<string, number>;
  folder: string;
  onFolder: (folder: string) => void;
  onNewFolder: () => void;
  onOpenAuth: (mode: 'signup' | 'login') => void;
  onSignOut: () => void;
  onAccount: () => void;
  onSort: () => void;
  onToggleView: () => void;
  onClose: () => void;
};

type FolderIcon = { icon: LucideIcon; color: string; background?: string; outlined?: boolean };

const FOLDER_ICONS: Record<string, FolderIcon> = {
  All: { icon: Inbox, color: palette.drawerAll, background: palette.drawerActive },
  Uncategorized: { icon: FolderClosed, color: palette.drawerAll },
  Locked: { icon: Lock, color: palette.accent },
  'Recently Deleted': { icon: Trash2, color: palette.textSecondary },
};

const CUSTOM_FOLDER_ICON: FolderIcon = { icon: FolderClosed, color: palette.accent, background: palette.drawerActive };

export function AppSidebar({ visible, user, folders, counts, folder, onFolder, onNewFolder, onOpenAuth, onSignOut, onAccount, onSort, onToggleView, onClose }: AppSidebarProps) {
  const router = useRouter();
  const panelRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;

  useEffect(() => {
    if (!visible) return;
    const trigger = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 0);
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHandler.current();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled])'));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
      requestAnimationFrame(() => trigger?.focus());
    };
  }, [visible]);

  const footerActions: DrawerFooterAction[] = [
    { label: 'Sırala', icon: ListFilter, onPress: onSort },
    { label: 'Hesab', icon: UserRound, onPress: onAccount },
    { label: 'Görünüş', icon: LayoutGrid, onPress: onToggleView },
    {
      label: 'Endir',
      icon: Download,
      onPress: () => {
        onClose();
        router.push('/download');
      },
    },
  ];

  return (
    <div className={`drawer-layer${visible ? ' open' : ''}`} aria-hidden={!visible}>
      <button type="button" className="drawer-scrim" aria-label="Paneli bağla" tabIndex={-1} onClick={onClose} />
      <aside ref={panelRef} className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-folders-title">
        <DrawerHeader closeRef={closeRef} onClose={onClose} onNew={onNewFolder} />
        <div className="drawer-scroll">
          {folders.map((name) => {
            const meta = FOLDER_ICONS[name] ?? CUSTOM_FOLDER_ICON;
            return (
              <FolderItem
                key={name}
                label={name}
                count={counts[name] ?? 0}
                icon={meta.icon}
                iconColor={meta.color}
                iconBackground={meta.background}
                outlined={meta.outlined}
                active={folder === name}
                onPress={() => onFolder(name)}
              />
            );
          })}
          <div className="drawer-divider" />
          <h2 className="drawer-section-title">More</h2>
          {user ? (
            <>
              <MoreItem label={user.email ?? ''} onPress={onAccount} />
              <MoreItem label="Çıxış" onPress={onSignOut} />
            </>
          ) : (
            <>
              <MoreItem label="Daxil ol" onPress={() => onOpenAuth('login')} />
              <MoreItem label="Hesab yarat" highlighted onPress={() => onOpenAuth('signup')} />
            </>
          )}
        </div>
        <DrawerFooter actions={footerActions} />
      </aside>
    </div>
  );
}
