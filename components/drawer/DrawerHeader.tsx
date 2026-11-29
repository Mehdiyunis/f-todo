'use client';

import type { RefObject } from 'react';
import { PanelLeftClose } from 'lucide-react';

type DrawerHeaderProps = {
  closeRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onNew: () => void;
};

export function DrawerHeader({ closeRef, onClose, onNew }: DrawerHeaderProps) {
  return (
    <div className="drawer-header">
      <button ref={closeRef} type="button" className="drawer-close" aria-label="Paneli bağla" onClick={onClose}>
        <PanelLeftClose size={22} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <div className="drawer-folder-heading">
        <h2 className="drawer-section-label" id="drawer-folders-title">Folders</h2>
        <button type="button" className="drawer-new" aria-label="Yeni qovluq yarat" onClick={onNew}>New</button>
      </div>
    </div>
  );
}
