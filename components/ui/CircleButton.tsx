import type { ReactNode } from 'react';

type CircleButtonProps = {
  label: string;
  onClick: () => void;
  children: ReactNode;
  size?: number;
  className?: string;
  disabled?: boolean;
};

export function CircleButton({ label, onClick, children, size = 48, className = '', disabled }: CircleButtonProps) {
  return (
    <button type="button" className={`circle-button ${className}`} style={{ width: size, height: size }} onClick={onClick} aria-label={label} disabled={disabled}>
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
