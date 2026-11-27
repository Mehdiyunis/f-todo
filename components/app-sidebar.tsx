'use client';

import { LogOut, StickyNote } from 'lucide-react';
import { NOTE_COLORS, palette, type NoteColor } from '@/lib/theme';

type AppSidebarProps = {
  user: { email?: string | null } | null;
  folder: string;
  onFolder: (folder: string) => void;
  onOpenAuth: (mode: 'signup' | 'login') => void;
  onSignOut: () => void;
  onClose: () => void;
};

const folderLabels: Record<NoteColor, string> = {
  none: 'Without color',
  pink: 'Pink',
  blue: 'Blue',
  green: 'Green',
  yellow: 'Yellow',
  purple: 'Purple',
  texture: 'Lines',
};

export function AppSidebar({ user, folder, onFolder, onOpenAuth, onSignOut, onClose }: AppSidebarProps) {
  return (
    <aside className="sidebar" aria-label="Qovluqlar">
      <div className="sidebar-brand"><span className="sidebar-logo">f</span><span>f-todo</span></div>
      <div className="sidebar-section">QOVLUQLAR</div>
      <button type="button" className={`folder-item ${folder === 'All' ? 'active' : ''}`} onClick={() => { onFolder('All'); onClose(); }}>
        <StickyNote size={18} strokeWidth={1.6}/><span>All</span>
      </button>
      {NOTE_COLORS.filter((color) => color !== 'none').map((color) => (
        <button type="button" key={color} className={`folder-item ${folder === folderLabels[color] ? 'active' : ''}`} onClick={() => { onFolder(folderLabels[color]); onClose(); }}>
          <span className="folder-dot" style={{ backgroundColor: palette[color] }}/><span>{folderLabels[color]}</span>
        </button>
      ))}
      <div className="sidebar-account">
        {user ? (
          <>
            <span className="sidebar-email">{user.email}</span>
            <button type="button" className="sidebar-auth" onClick={onSignOut}><LogOut size={16} strokeWidth={1.6}/> Hesabdan çıx</button>
          </>
        ) : (
          <>
            <button type="button" className="sidebar-auth" onClick={() => { onOpenAuth('login'); onClose(); }}>Daxil ol</button>
            <button type="button" className="sidebar-auth primary" onClick={() => { onOpenAuth('signup'); onClose(); }}>Hesab yarat</button>
          </>
        )}
      </div>
    </aside>
  );
}
