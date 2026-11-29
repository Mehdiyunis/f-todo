'use client';

import { useEffect, useState } from 'react';
import { LogOut, Trash2, X } from 'lucide-react';

type AccountModalProps = {
  open: boolean;
  email?: string | null;
  signedIn: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<string | null>;
};

export function AccountModal({ open, email, signedIn, onClose, onSignOut, onDeleteAccount }: AccountModalProps) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirming(false);
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  async function removeAccount() {
    setBusy(true);
    const message = await onDeleteAccount();
    setBusy(false);
    if (message) {
      setError(message);
      return;
    }
    setConfirming(false);
    onClose();
  }

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
        <button className="modal-close" onClick={onClose} aria-label="Bağla"><X size={18} /></button>
        <div className="modal-kicker">HESAB</div>
        <h2 id="account-title">Hesabın</h2>
        <p className="drawer-email">{email ?? 'Qonaq hesab'}</p>
        <button type="button" className="submit-button" onClick={onSignOut}><LogOut size={16} /> Çıxış</button>
        {signedIn ? (
          <div className="account-danger-zone">
            <div className="account-danger-label">TƏHLÜKƏLİ ZONA</div>
            <button type="button" className="account-danger-button" onClick={() => setConfirming(true)}>
              <Trash2 size={16} /> Hesabımı sil
            </button>
            {confirming ? (
              <div className="account-confirm">
                <p className="account-warning">Bu əməliyyat geri qaytarıla bilməz. Hesabın və bütün məlumatların silinəcək.</p>
                <button type="button" className="account-danger-button solid" disabled={busy} onClick={removeAccount}>
                  {busy ? 'Silinir…' : 'Bəli, hesabımı sil'}
                </button>
                <button type="button" className="account-cancel" disabled={busy} onClick={() => setConfirming(false)}>Ləğv et</button>
              </div>
            ) : null}
            {error ? <p className="account-error" role="alert">{error}</p> : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
