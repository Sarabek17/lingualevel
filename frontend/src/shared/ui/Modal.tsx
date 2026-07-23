import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './ui.module.css';

interface ModalProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number;
}

export function Modal({ open, title, onClose, children, footer, maxWidth }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className={styles.overlay} onMouseDown={onClose}>
      <div
        className={styles.modal}
        style={maxWidth ? { maxWidth } : undefined}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {title && (
          <div className={styles.modalHeader}>
            <span className={styles.modalTitle}>{title}</span>
            <button className={styles.iconBtn} onClick={onClose} aria-label="Yopish">
              ×
            </button>
          </div>
        )}
        <div className={styles.modalBody}>{children}</div>
        {footer && (
          <div className={styles.modalHeader} style={{ borderBottom: 'none', borderTop: '1px solid var(--border)' }}>
            <div className="spacer" />
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
