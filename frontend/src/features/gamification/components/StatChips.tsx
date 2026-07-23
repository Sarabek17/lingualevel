import styles from './gamification.module.css';

/** Header uchun ixcham XP + streak chiplari. */
export function XpChip({ xp }: { xp: number }) {
  return (
    <span className={`${styles.stat} ${styles.xp}`} title="Umumiy XP">
      <span className={styles.statIcon}>⚡</span>
      {xp.toLocaleString('uz-UZ')}
    </span>
  );
}

export function StreakChip({ days }: { days: number }) {
  return (
    <span className={`${styles.stat} ${styles.streak}`} title="Ketma-ket faol kunlar">
      <span className={`${styles.statIcon} ${styles.flame}`}>🔥</span>
      {days}
    </span>
  );
}
