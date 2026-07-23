import styles from './ui.module.css';

export function Spinner() {
  return <span className="spinner" role="status" aria-label="Yuklanmoqda" />;
}

export function CenteredSpinner({ label }: { label?: string }) {
  return (
    <div className={styles.center}>
      <span className="spinner" role="status" aria-label="Yuklanmoqda" />
      {label && <p className="muted">{label}</p>}
    </div>
  );
}
