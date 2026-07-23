import { createPortal } from 'react-dom';
import { useToastStore, type ToastKind } from './toastStore';
import styles from '../ui.module.css';

const KIND_CLASS: Record<ToastKind, string> = {
  success: styles.toastSuccess!,
  error: styles.toastError!,
  info: styles.toastInfo!,
};
const KIND_ICON: Record<ToastKind, string> = {
  success: '✅',
  error: '⚠️',
  info: 'ℹ️',
};

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return createPortal(
    <div className={styles.toastHost}>
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`${styles.toast} ${KIND_CLASS[t.kind]}`}
          onClick={() => dismiss(t.id)}
          role="alert"
        >
          <span className={styles.toastIcon}>{KIND_ICON[t.kind]}</span>
          <span className={styles.toastMsg}>{t.message}</span>
        </div>
      ))}
    </div>,
    document.body,
  );
}
